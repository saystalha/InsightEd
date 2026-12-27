import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import {
    saveClassroomSnapshot,
} from '@/lib/classroom/saveClassroomSnapshot';

import connectDB from '@/lib/db';
import User from '@/models/User';
import Meeting from '@/models/Meeting';
import StudentActivity from '@/models/StudentActivity';

import {
    ACTIVITY_INTERVAL_MS,
    calculateStudentActivity,
    getActivityInterval,
} from '@/lib/drowsiness/activityVoting';

import { DROWSINESS_CONFIG as C } from '@/lib/drowsiness/config';

export async function POST(request, { params }) {
    try {
        const { sessionId } = await params;

        const cookieStore = await cookies();
        const session = cookieStore.get('insighted_session');

        if (
            !session?.value ||
            !/^[a-f0-9]{24}$/i.test(session.value)
        ) {
            return NextResponse.json(
                { error: 'Authentication required' },
                { status: 401 }
            );
        }

        await connectDB();

        const user = await User.findById(
            session.value
        ).select('_id role');

        if (!user || user.role !== 'student') {
            return NextResponse.json(
                { error: 'Only students can submit activity results' },
                { status: 403 }
            );
        }

        const body = await request.json().catch(() => null);

        if (!body) {
            return NextResponse.json(
                { error: 'Invalid request body' },
                { status: 400 }
            );
        }

        const {
            intervalIndex,
            activePredictions,
            notActivePredictions,
        } = body;

        const values = [
            intervalIndex,
            activePredictions,
            notActivePredictions,
        ];

        if (
            values.some(
                value =>
                    !Number.isSafeInteger(value) || value < 0
            )
        ) {
            return NextResponse.json(
                { error: 'Invalid prediction data' },
                { status: 400 }
            );
        }

        const maxPredictions =
            Math.ceil(
                ACTIVITY_INTERVAL_MS /
                (C.PREDICT_EVERY_SEC * 1000)
            ) + 1;

        if (
            activePredictions + notActivePredictions >
            maxPredictions
        ) {
            return NextResponse.json(
                { error: 'Prediction count exceeds interval limit' },
                { status: 400 }
            );
        }

        const meeting = await Meeting.findOne({
            code: sessionId.toUpperCase(),
            active: true,
        }).select('_id startedAt participants teacherId threshold');

        if (!meeting || !meeting.startedAt) {
            return NextResponse.json(
                { error: 'Classroom is not active' },
                { status: 404 }
            );
        }

        const isParticipant = meeting.participants.some(
            participant =>
                String(participant.userId) === String(user._id) &&
                participant.role === 'student'
        );

        if (
            !isParticipant ||
            String(meeting.teacherId) === String(user._id)
        ) {
            return NextResponse.json(
                { error: 'Not a student participant in this classroom' },
                { status: 403 }
            );
        }
        // Handle early classroom snapshots separately.
        if (body.type === 'classroom-snapshot') {
            const snapshot = await saveClassroomSnapshot({
                meeting,
                studentId: user._id,
                intervalIndex,
                activePredictions,
                notActivePredictions,
            });

            return NextResponse.json({
                success: true,
                accepted: snapshot.accepted,
            });
        }
        const current = getActivityInterval(
            meeting.startedAt,
            Date.now()
        );

        if (!current || intervalIndex >= current.intervalIndex) {
            return NextResponse.json(
                {
                    error: 'Activity interval has not completed',
                    code: 'INTERVAL_NOT_COMPLETE',
                },
                { status: 409 }
            );
        }

        // Calculate interval timing using the server's meeting clock.
        const intervalStart = new Date(
            new Date(meeting.startedAt).getTime() +
            intervalIndex * ACTIVITY_INTERVAL_MS
        );

        const intervalEnd = new Date(
            intervalStart.getTime() + ACTIVITY_INTERVAL_MS
        );

        // Calculate the final status on the server.
        const result = calculateStudentActivity(
            activePredictions,
            notActivePredictions
        );

        const filter = {
            meetingId: meeting._id,
            studentId: user._id,
            intervalIndex,
        };

        await StudentActivity.init();

        // Idempotent storage: retries must not create duplicates.
        let saved;

        try {
            saved = await StudentActivity.findOneAndUpdate(
                filter,
                {
                    $setOnInsert: {
                        ...filter,
                        intervalStart,
                        intervalEnd,
                        ...result,
                    },
                },
                {
                    upsert: true,
                    new: true,
                    runValidators: true,
                }
            );
        } catch (err) {
            if (err.code !== 11000) throw err;

            saved = await StudentActivity.findOne(filter);

            if (!saved) throw err;
        }

       

        return NextResponse.json({
            success: true,
            report: saved,
        });
    } catch (err) {
        console.error('Activity submission failed:', err);

        return NextResponse.json(
            { error: 'Unable to save student activity' },
            { status: 500 }
        );
    }
}