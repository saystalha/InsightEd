'use client';

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  buildNotificationItems,
  getNotificationStorageKey,
  storeReadIds,
  clearStoredReadIds,
} from '@/lib/notifications';

function SvgIcon({ paths, size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

function subscribeToReads(refresh) {
  window.addEventListener('insighted_notifs_updated', refresh);
  window.addEventListener('storage', refresh);
  return () => {
    window.removeEventListener('insighted_notifs_updated', refresh);
    window.removeEventListener('storage', refresh);
  };
}

function useNotificationReads(user) {
  const key = getNotificationStorageKey(user);
  const snapshot = useSyncExternalStore(
    subscribeToReads,
    () => {
      try {
        return window.localStorage.getItem(key) || '[]';
      } catch {
        return '[]';
      }
    },
    () => '[]'
  );

  return useMemo(() => {
    try {
      const ids = JSON.parse(snapshot);
      return Array.isArray(ids) ? ids : [];
    } catch {
      return [];
    }
  }, [snapshot]);
}

export default function NotificationCenter({
  user = null,
  role = null,
  activeMeetings = null,
  pastMeetings = null,
  teacherAlerts = null,
  auditLogs = null,
  onNavigateTab = null,
  preferences = null,
  studentCourses = null,
  variant = 'header', // 'header' | 'button-only'
}) {
  const router = useRouter();
  const dropdownRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [filterMode, setFilterMode] = useState('unread'); // 'unread' | 'all'

  const [fetchedUser, setFetchedUser] = useState(null);
  const [fetchedMeetings, setFetchedMeetings] = useState([]);
  const activeUser = user ?? fetchedUser;
  const currentMeetings = activeMeetings ?? fetchedMeetings;
  const readNotifIds = useNotificationReads(activeUser);

  // Fetch user session and active meetings if missing
  useEffect(() => {
    let isMounted = true;
    if (!user) {
      fetch('/api/auth/me')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (isMounted && data?.authenticated && data.user) {
            setFetchedUser(data.user);
          }
        })
        .catch(() => {});
    }

    if (!activeMeetings) {
      fetch('/api/classroom')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (isMounted && data?.success && Array.isArray(data.meetings)) {
            setFetchedMeetings(data.meetings);
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [user, activeMeetings]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const effectiveRole = role || activeUser?.role || 'student';

  // Compute notifications list
  const allNotifications = useMemo(() => {
    return buildNotificationItems({
      role: effectiveRole,
      studentCourses,
      user: activeUser,
      activeMeetings: currentMeetings,
      pastMeetings: pastMeetings || [],
      teacherAlerts: teacherAlerts || [],
      auditLogs: auditLogs || [],
    }).filter(n=>preferences?.[n.category]!==false);
  }, [
    preferences,
    studentCourses,
    effectiveRole,
    activeUser,
    currentMeetings,
    pastMeetings,
    teacherAlerts,
    auditLogs,
  ]);

  const unreadNotifications = useMemo(() => {
    return allNotifications.filter((n) => !readNotifIds.includes(n.id));
  }, [allNotifications, readNotifIds]);

  const displayedNotifications =
    filterMode === 'unread' ? unreadNotifications : allNotifications;

  const handleMarkAllRead = (e) => {
    e?.stopPropagation();
    const allIds = Array.from(
      new Set([...readNotifIds, ...allNotifications.map((n) => n.id)])
    );
    storeReadIds(activeUser, allIds);
  };

  const handleMarkSingleRead = (notifId, e) => {
    e?.stopPropagation();
    if (!readNotifIds.includes(notifId)) {
      const next = [...readNotifIds, notifId];
      storeReadIds(activeUser, next);
    }
  };

  const handleClearReadHistory = (e) => {
    e?.stopPropagation();
    clearStoredReadIds(activeUser);
  };

  const handleItemClick = (notif) => {
    handleMarkSingleRead(notif.id);
    setIsOpen(false);

    if (notif.href) {
      router.push(notif.href);
    } else if (notif.targetTab && onNavigateTab) {
      onNavigateTab(notif.targetTab, notif.meetingId);
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        id="notification-bell-btn"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-9 h-9 rounded-xl flex items-center justify-center text-mist hover:text-snow hover:bg-[rgba(59,130,246,0.12)] transition-all cursor-pointer focus:outline-none"
        style={{
          border: isOpen
            ? '1.5px solid #3B82F6'
            : '1px solid rgba(59, 130, 246, 0.26)',
          background: isOpen ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
        }}
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <SvgIcon
          paths={[
            'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9',
            'M13.73 21a2 2 0 0 1-3.46 0',
          ]}
          size={17}
        />
        {unreadNotifications.length > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-blue-600 text-white text-[9px] font-black tracking-tight shadow-md animate-pulse">
            {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2.5 w-80 sm:w-96 rounded-[20px] z-50 overflow-hidden shadow-2xl animate-modal-in border border-blue-500/25"
          style={{
            background: 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            boxShadow: '0 16px 40px -8px rgba(15, 23, 42, 0.20)',
          }}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-black/5 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[0.88rem] font-black text-snow">
                Notification Center
              </span>
              {unreadNotifications.length > 0 ? (
                <span className="text-[0.66rem] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
                  {unreadNotifications.length} new
                </span>
              ) : (
                <span className="text-[0.66rem] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                  Caught up
                </span>
              )}
            </div>

            {unreadNotifications.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[0.72rem] font-bold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* Sub-bar Filter Tabs */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-black/5 bg-white text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterMode('unread')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[0.72rem] transition-colors cursor-pointer ${
                  filterMode === 'unread'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-mist hover:text-snow hover:bg-slate-100'
                }`}
              >
                Unread ({unreadNotifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[0.72rem] transition-colors cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-mist hover:text-snow hover:bg-slate-100'
                }`}
              >
                All ({allNotifications.length})
              </button>
            </div>

            {filterMode === 'all' && readNotifIds.length > 0 && (
              <button
                type="button"
                onClick={handleClearReadHistory}
                className="text-[0.68rem] text-mist hover:text-rose-600 transition-colors"
                title="Reset read tracking"
              >
                Clear History
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-black/5">
            {displayedNotifications.length === 0 ? (
              <div className="px-6 py-10 text-center flex flex-col items-center justify-center gap-2">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-base border border-blue-100">
                  ✓
                </div>
                <p className="text-[0.84rem] font-bold text-snow">
                  {filterMode === 'unread'
                    ? "You're all caught up!"
                    : 'No notifications available'}
                </p>
                <p className="text-[0.72rem] text-mist max-w-[220px]">
                  {filterMode === 'unread'
                    ? 'All new notifications have been read. Switch to "All" to review activity history.'
                    : 'There are no active or recent alerts recorded for your account.'}
                </p>
              </div>
            ) : (
              displayedNotifications.map((notif) => {
                const isUnread = !readNotifIds.includes(notif.id);

                let badgeColor =
                  'bg-blue-500/10 text-blue-600 border-blue-500/20';
                if (notif.tone === 'danger') {
                  badgeColor = 'bg-red-500/10 text-red-600 border-red-500/20';
                } else if (notif.tone === 'warning') {
                  badgeColor =
                    'bg-amber-500/10 text-amber-600 border-amber-500/20';
                } else if (notif.tone === 'success') {
                  badgeColor =
                    'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
                }

                return (
                  <div
                    key={notif.id}
                    onClick={() => handleItemClick(notif)}
                    className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-all cursor-pointer hover:bg-blue-50/50 group ${
                      isUnread ? 'bg-blue-50/25' : 'bg-transparent'
                    }`}
                  >
                    {/* Unread dot */}
                    <div className="pt-1.5 flex-shrink-0">
                      <span
                        className={`block w-2 h-2 rounded-full transition-all ${
                          isUnread
                            ? 'bg-blue-600 shadow-[0_0_8px_rgba(59,130,246,0.6)]'
                            : 'bg-transparent border border-black/10'
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`text-[0.64rem] font-extrabold px-2 py-0.5 rounded border uppercase tracking-wider ${badgeColor}`}
                        >
                          {notif.category}
                        </span>
                        <span className="text-[0.66rem] text-mist font-mono whitespace-nowrap">
                          {notif.time}
                        </span>
                      </div>

                      <p
                        className={`text-[0.82rem] leading-snug truncate ${
                          isUnread
                            ? 'font-extrabold text-snow'
                            : 'font-semibold text-snow/80'
                        }`}
                      >
                        {notif.title}
                      </p>

                      <p className="text-[0.72rem] text-mist leading-relaxed line-clamp-2 mt-0.5">
                        {notif.description}
                      </p>

                      <div className="flex items-center justify-between mt-2 pt-1">
                        {notif.actionLabel && (
                          <span className="text-[0.7rem] font-bold text-blue-600 group-hover:underline">
                            {notif.actionLabel} →
                          </span>
                        )}

                        {isUnread && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkSingleRead(notif.id, e)}
                            className="text-[0.68rem] font-semibold text-mist hover:text-blue-600 px-1.5 py-0.5 rounded hover:bg-blue-100/50 transition-colors ml-auto"
                            title="Mark as read"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
