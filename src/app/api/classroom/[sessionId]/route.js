import { changePresence } from '@/lib/classroom/presence';
import { closeHostedMeeting, hostSummary, registerStudent } from '@/lib/classroom/aggregateClassroomActivity';
import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Meeting from '@/models/Meeting';
import AuditLog from '@/models/AuditLog';
import Signal from '@/models/Signal';
import { cookies } from 'next/headers';

async function resolveUser() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('insighted_session');

    if (sessionCookie && sessionCookie.value) {
      const user = await User.findById(sessionCookie.value);
      if (user) return user;
    }
  } catch (err) {
    // Cookie read failed
  }
  return null;
}

/**
 * Verifies whether the current caller is the creator/owner of the meeting
 */
function isSessionCreator(meeting, user, userName) {
  if(user?.role!=='teacher')return false;
  if (meeting.teacherId && user?._id) {
    return String(meeting.teacherId) === String(user._id);
  }
  if (meeting.teacherName && userName) {
    return (
      meeting.teacherName.trim().toLowerCase() === userName.trim().toLowerCase() &&
      user?.role === 'teacher'
    );
  }
  return false;
}

/**
 * GET /api/classroom/[sessionId]
 */
export async function GET(request, { params }) {
  try {
    const { sessionId } = await params;
    const uppercaseCode = sessionId.toUpperCase();

    await connectDB();
    const meeting = await Meeting.findOne({
      code: uppercaseCode,
    }).lean();

    if (!meeting) {
      return NextResponse.json(
        { error: 'Classroom not found' },
        { status: 404 }
      );
    }

    if (!meeting.active) {
      return NextResponse.json(
        { error: 'Classroom session has ended', active: false },
        { status: 410 }
      );
    }

    // Prune stale participants (inactive for more than 25 seconds)
    const now = Date.now();
    const staleLimit = 25000;


    const seenKeys = new Set();
    const uniqueParticipants = [];
    const sorted = [...meeting.participants].sort(
      (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    );

    for (const p of sorted) {
      const key = p.userId ? `uid:${p.userId.toString()}` : `name:${p.name}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        uniqueParticipants.push(p);
      }
    }

    meeting.participants = uniqueParticipants.filter(
      (p) => now - new Date(p.lastSeen).getTime() < staleLimit
    );

    // Filter stale entries without rewriting the meeting document.
    meeting.waitingRoom = (meeting.waitingRoom || []).filter(
      w =>
        w.status === 'admitted' ||
        now - new Date(
          w.lastSeen || w.requestedAt
        ).getTime() < 90000
    );
    return NextResponse.json({
      success: true,
      meeting,
    });
  } catch (err) {
    console.error('Error fetching classroom state:', err);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/classroom/[sessionId]
 */
export async function POST(request, { params }) {
  try {
    const { sessionId } = await params;
    const uppercaseCode = sessionId.toUpperCase();

    let body = {};
    try {
      body = await request.json();
    } catch (e) {
      try {
        const raw = await request.text();
        if (raw) body = JSON.parse(raw);
      } catch (err2) { }
    }

    const { action, guestName } = body;

    await connectDB();
    const meeting = await Meeting.findOne({ code: uppercaseCode, active: true });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Active classroom not found' },
        { status: 404 }
      );
    }

    const user = await resolveUser();
    const userId = user
      ? user._id.toString()
      : body.peerId || 'guest_' + Math.random().toString(36).substring(2, 9);
    const userName = user
      ? `${user.firstName} ${user.lastName}`
      : guestName || body.userName || 'Student';
    const userInitials = user
      ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
      : userName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'ST';

    const creator = isSessionCreator(meeting, user, userName);
    const userRole = creator
      ? 'teacher'
      : user
        ? user.role === 'admin'
          ? 'observer'
          : user.role
        : 'student';

    if (action === 'pin-for-everyone') {
      if (!creator) {
        return NextResponse.json(
          { error: 'Forbidden. Only the host can pin content for everyone.' },
          { status: 403 }
        );
      }

      const { pin } = body;
      if (
        pin !== null &&
        (!pin ||
          !['participant', 'screen'].includes(pin.type) ||
          typeof pin.id !== 'string' ||
          !pin.id)
      ) {
        return NextResponse.json({ error: 'A valid shared pin target is required.' }, { status: 400 });
      }

      meeting.globalPin = pin;
      await meeting.save();

      try {
        await Signal.create({
          sessionId: uppercaseCode,
          from: userId,
          to: 'all',
          type: 'pin-state',
          senderName: userName,
          senderRole: 'teacher',
          data: { pin },
          timestamp: Date.now() + 10,
          createdAt: new Date(),
        });
      } catch (err) {
        console.error('Failed to broadcast classroom pin state:', err);
      }

      return NextResponse.json({ success: true, globalPin: meeting.globalPin });
    }

    const clientPeerId = body.peerId || userId;
    const actor = {
      tab: body.attendanceTab,
      key: user ? 'id:' + userId : 'guest:' + String(clientPeerId),
      userId: user?._id, name: userName, initials: userInitials, role: userRole,
      studentId: user?.role === 'student' && !creator ? user._id : undefined,
      rollNumber: user?.rollNumber,
    };
    if (['join', 'leave', 'heartbeat'].includes(action) &&
        (typeof actor.tab !== 'string' || !/^[0-9-]{7,64}$/.test(actor.tab))) {
      return NextResponse.json({ error: 'Reload classroom' }, { status: 400 });
    }

    // ── ACTION: REQUEST JOIN (Knock / Enter Waiting Room) ──
    if (user?.role==='admin' && ['request-join','check-admission'].includes(action)) {
      return NextResponse.json({success:true,status:'admitted',isCreator:false});
    }
    if (action === 'request-join') {
      if (creator) {
        return NextResponse.json({ success: true, status: 'admitted', isCreator: true });
      }

      if (!meeting.waitingRoom) meeting.waitingRoom = [];

      const existingWIdx = meeting.waitingRoom.findIndex(
        (w) => w.peerId === clientPeerId || (user && w.userId && String(w.userId) === String(user._id))
      );

      if (existingWIdx > -1) {
        const item = meeting.waitingRoom[existingWIdx];
        const refreshed = await Meeting.findOneAndUpdate(
          { _id: meeting._id, active: true, 'waitingRoom._id': item._id },
          { $set: { 'waitingRoom.$.lastSeen': new Date(), 'waitingRoom.$.peerId': clientPeerId } },
          { returnDocument: 'after', projection: { waitingRoom: { $elemMatch: { _id: item._id } } } }
        ).lean();
        const status = refreshed?.waitingRoom?.[0]?.status ?? 'not-requested';
        if (status === 'denied') {
          return NextResponse.json({ success: false, status, error: 'Host declined your request to join this session.' });
        }
        return NextResponse.json({ success: true, status });
      }

      meeting.waitingRoom.push({
        userId: user ? user._id : undefined,
        peerId: clientPeerId,
        name: userName,
        initials: userInitials,
        role: userRole,
        status: 'waiting',
        requestedAt: new Date(),
        lastSeen: new Date(),
      });

      await meeting.save();

      // Emit real-time knock signal to alert host immediately
      try {
        await Signal.create({
          sessionId: uppercaseCode,
          from: clientPeerId,
          to: 'all',
          type: 'knock',
          senderName: userName,
          senderRole: userRole,
          data: {
            peerId: clientPeerId,
            name: userName,
            initials: userInitials,
            role: userRole,
          },
          timestamp: Date.now() + 10,
          createdAt: new Date(),
        });
      } catch (sigErr) { }

      return NextResponse.json({ success: true, status: 'waiting' });
    }

    // ── ACTION: CHECK ADMISSION (Waiting room polling) ──
    if (action === 'check-admission') {
      if (creator) {
        return NextResponse.json({ success: true, status: 'admitted', isCreator: true });
      }

      if (!meeting.waitingRoom) meeting.waitingRoom = [];
      const item = meeting.waitingRoom.find(
        (w) => w.peerId === clientPeerId || (user && w.userId && String(w.userId) === String(user._id))
      );

      if (!item) {
        return NextResponse.json({ success: true, status: 'not-requested' });
      }

      const refreshed = await Meeting.findOneAndUpdate(
        { _id: meeting._id, active: true, 'waitingRoom._id': item._id },
        { $set: { 'waitingRoom.$.lastSeen': new Date() } },
        { returnDocument: 'after', projection: { waitingRoom: { $elemMatch: { _id: item._id } } } }
      ).lean();
      const status = refreshed?.waitingRoom?.[0]?.status ?? 'not-requested';
      return NextResponse.json({ success: true, status });
    }

    // ── ACTION: ADMIT PARTICIPANT(S) (Host Only) ──
    if (action === 'admit') {
      if (!creator) {
        return NextResponse.json(
          { error: 'Forbidden. Only the host can admit participants.' },
          { status: 403 }
        );
      }

      const { peerId, admitAll } = body;
      if (!meeting.waitingRoom) meeting.waitingRoom = [];
      const admittedIds = [];

      if (admitAll) {
        meeting.waitingRoom.forEach((w) => {
          if (w.status === 'waiting') {
            w.status = 'admitted';
            admittedIds.push(w.peerId);
          }
        });
      } else if (peerId) {
        const item = meeting.waitingRoom.find((w) => w.peerId === peerId);
        if (item) {
          item.status = 'admitted';
          admittedIds.push(item.peerId);
        }
      }

      await meeting.save();

      try {
        for (const targetPeer of admittedIds) {
          await Signal.create({
            sessionId: uppercaseCode,
            from: userId || 'host',
            to: targetPeer,
            type: 'admission-granted',
            senderName: userName,
            senderRole: 'teacher',
            data: { peerId: targetPeer },
            timestamp: Date.now() + 10,
            createdAt: new Date(),
          });
        }
      } catch (e) { }

      return NextResponse.json({
        success: true,
        waitingRoom: meeting.waitingRoom.filter((w) => w.status === 'waiting'),
      });
    }

    // ── ACTION: DENY PARTICIPANT (Host Only) ──
    if (action === 'deny') {
      if (!creator) {
        return NextResponse.json(
          { error: 'Forbidden. Only the host can deny participants.' },
          { status: 403 }
        );
      }

      const { peerId } = body;
      if (!meeting.waitingRoom) meeting.waitingRoom = [];

      const item = meeting.waitingRoom.find((w) => w.peerId === peerId);
      if (item) {
        item.status = 'denied';
      }

      await meeting.save();

      try {
        if (peerId) {
          await Signal.create({
            sessionId: uppercaseCode,
            from: userId || 'host',
            to: peerId,
            type: 'admission-denied',
            senderName: userName,
            senderRole: 'teacher',
            data: { peerId },
            timestamp: Date.now() + 10,
            createdAt: new Date(),
          });
        }
      } catch (e) { }

      return NextResponse.json({
        success: true,
        waitingRoom: meeting.waitingRoom.filter((w) => w.status === 'waiting'),
      });
    }

    // ── ACTION: CANCEL KNOCK (Participant Leaves Waiting Room) ──
    if (action === 'cancel-knock') {
      if (meeting.waitingRoom) {
        meeting.waitingRoom = meeting.waitingRoom.filter(
          (w) => w.peerId !== clientPeerId && (!user || String(w.userId) !== String(user._id))
        );
        await meeting.save();
      }
      return NextResponse.json({ success: true });
    }

    // ── ACTION: JOIN ──
    if (action === 'join') {
      // Security Enforcement: Non-hosts must be admitted by the host
      if (!creator && user?.role!=='admin') {
        const isAdmitted = (meeting.waitingRoom || []).some(
          (w) =>
            (w.peerId === clientPeerId || (user && w.userId && String(w.userId) === String(user._id))) &&
            w.status === 'admitted'
        );

        if (!isAdmitted) {
          return NextResponse.json(
            {
              error: 'Host permission is required to enter this classroom.',
              status: 'waiting',
              requiresPermission: true,
            },
            { status: 403 }
          );
        }
      }

      const joined = await changePresence(meeting._id, actor, 'join');
      if (!joined) return NextResponse.json({ error: 'Class ended' }, { status: 410 });
      if (joined.first && user) {
        await AuditLog.create({
          action: 'CLASSROOM_JOINED',
          details: (userRole==='observer'?'Admin observer ':'') + userName + ' joined live classroom ' + uppercaseCode,
          performedBy: user.email,
        });
      }
      const current = await Meeting.findOne({ _id: meeting._id, active: true }).lean();
      if (!current) return NextResponse.json({ error: 'Class ended' }, { status: 410 });
      if (!creator && user?.role === 'student') {
        await registerStudent(current, user._id).catch(error => {
          console.error('Class registration failed:', error);
        });
      }
      return NextResponse.json({ success: true, meeting: current, isCreator: creator });
    }

    if (action === 'heartbeat') {
      const changes = {};

      for (const field of [
        'handRaised',
        'camOff',
        'muted',
        'isSpeaking',
      ]) {
        if (typeof body[field] === 'boolean') {
          changes['participants.$[p].' + field] = body[field];
        }
      }

      if (
        Number.isFinite(body.score) &&
        body.score >= 0 &&
        body.score <= 100
      ) {
        changes['participants.$[p].score'] = body.score;
      }

      const result = await changePresence(meeting._id, actor, 'heartbeat', changes);
      if (!result) {
        return NextResponse.json(
          { error: 'Rejoin required' },
          { status: 409 }
        );
      }

      let classResult = null;
      try {
        if (creator && user && String(user._id) === String(meeting.teacherId)) {
          classResult = await hostSummary(meeting);
        } else if (user?.role === 'student' && !creator && meeting.startedAt) {
          await registerStudent(meeting, user._id);
        }
      } catch (error) {
        console.error('Class activity sync failed:', error);
      }
      return NextResponse.json({ success: true, classResult });
    }

    // ACTION: SEND CHAT
    if (action === 'chat') {
      const { msg, clientMsgId } = body;
      if (!msg || !msg.trim()) {
        return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
      }

      const timeStr = new Date().toLocaleTimeString('en', {
        hour: '2-digit',
        minute: '2-digit',
      });

      // Prevent duplicate insertion if same sender + text was just saved
      const recentDuplicate = meeting.messages
        .slice(-5)
        .find((m) => m.sender === userName && m.msg === msg.trim() && m.time === timeStr);

      if (recentDuplicate) {
        return NextResponse.json({
          success: true,
          message: recentDuplicate,
          messages: meeting.messages,
        });
      }

      meeting.messages.push({
        sender: userName,
        msg: msg.trim(),
        time: timeStr,
        role: userRole,
        ...(clientMsgId ? { clientMsgId } : {}),
      });

      await meeting.save();
      const savedMessage = meeting.messages[meeting.messages.length - 1];

      return NextResponse.json({
        success: true,
        message: savedMessage,
        messages: meeting.messages,
      });
    }

    // ── ACTION: MARK TOPIC ──
    if (action === 'marker') {
      if (!creator) {
        return NextResponse.json(
          { error: 'Forbidden. Only the session host can mark classroom topics.' },
          { status: 403 }
        );
      }
      const { label, time, cfi } = body;
      if (!label || !time) {
        return NextResponse.json({ error: 'Marker label and time required' }, { status: 400 });
      }

      meeting.topicMarkers.push({
        label,
        time,
        cfi: cfi ?? meeting.cfi,
      });

      await meeting.save();
      return NextResponse.json({ success: true, topicMarkers: meeting.topicMarkers });
    }

    // ── ACTION: LEAVE (Never ends the session — safe for page reloads & free join/leave) ──
    if (action === 'leave') {
      const left = await changePresence(meeting._id, actor, 'leave');
      if (!left || left.connected) return NextResponse.json({ success: true });

      try {
        await Signal.create({
          sessionId: uppercaseCode,
          from: body.peerId || userId,
          to: 'all',
          type: 'leave',
          senderName: userName,
          senderRole: userRole,
          timestamp: Date.now() + 10,
          createdAt: new Date(),
        });
      } catch (sigErr) { }

      return NextResponse.json({ success: true, message: 'Participant left call' });
    }

    // ── ACTION: END SESSION (Strictly Creator-Only) ──
    if (action === 'end') {
      if (!creator) {
        return NextResponse.json(
          { error: 'Forbidden. Only the creator of this meeting can end the session.' },
          { status: 403 }
        );
      }

      const closed = await closeHostedMeeting(meeting._id);
      if (!closed) {
        return NextResponse.json({ success: true, message: 'Meeting already ended' });
      }

      try {
        await Signal.create({
          sessionId: uppercaseCode,
          from: body.peerId || userId || 'host',
          to: 'all',
          type: 'session-ended',
          senderName: userName || 'Instructor',
          senderRole: 'teacher',
          timestamp: Date.now() + 10,
          createdAt: new Date(),
        });
      } catch (sigErr) { }

      if (user) {
        await AuditLog.create({
          action: 'CLASSROOM_ENDED',
          details: `Live classroom ${uppercaseCode} was ended by creator ${userName}`,
          performedBy: user.email,
        });
      }

      return NextResponse.json({ success: true, message: 'Meeting session ended successfully' });
    }

    return NextResponse.json(
      { error: 'Invalid action parameter' },
      { status: 400 }
    );
  } catch (err) {
    console.error('Error handling classroom action:', err);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}