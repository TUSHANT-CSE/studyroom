import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock3,
  Copy,
  Crown,
  DoorOpen,
  Eye,
  Flame,
  Globe2,
  Headphones,
  LockKeyhole,
  LogOut,
  Maximize2,
  Medal,
  MessageCircle,
  Minimize2,
  Pencil,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  Timer,
  Trophy,
  UserRound,
  Users,
  WifiOff,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/api';
import { FocusToolkitModal } from '../components/FocusToolkitModal';
import { NebulaCanvas } from '../components/NebulaCanvas';
import { Avatar, AvatarStack, Button, EmptyState, ErrorState, Input, Modal, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { useFocusTools } from '../context/FocusToolsContext';
import { useAmbientSound } from '../hooks/useAmbientSound';
import { formatClock, formatDateTime, formatDuration, formatRelativeTime, getId, isRoomMember, isTimerRunning, pluralize } from '../utils/format';

function clientId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function messageContent(message) {
  if (typeof message?.message === 'string') return message.message;
  return message?.content ?? message?.text ?? '';
}

function normalizeIncomingMessage(payload) {
  if (!payload) return null;
  if (payload.message && typeof payload.message === 'object') return payload.message;
  if (payload.data?.message && typeof payload.data.message === 'object') return payload.data.message;
  if (payload.data && typeof payload.data === 'object' && (payload.data.content || payload.data.text)) return payload.data;
  if (payload.content || payload.text || payload._id || payload.clientId) return payload;
  return null;
}

function mergeMessage(current, incoming) {
  if (!incoming) return current;
  const incomingId = getId(incoming);
  const index = current.findIndex((message) =>
    (incoming.clientId && message.clientId === incoming.clientId)
    || (incomingId && getId(message) === incomingId),
  );
  if (index >= 0) {
    return current.map((message, messageIndex) => messageIndex === index
      ? { ...message, ...incoming, status: 'sent' }
      : message);
  }
  return [...current, { ...incoming, status: incoming.status || 'sent' }];
}

function useServerTimer(room) {
  const timer = room?.timer;
  const running = isTimerRunning(timer);
  const endsAt = timer?.endsAt || null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    if (!running || !endsAt) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [running, endsAt]);

  const mode = timer?.mode === 'break' ? 'break' : 'focus';
  const configuredMinutes = Number(timer?.durationMinutes ?? timer?.duration ?? timer?.totalMinutes ?? timer?.minutes)
    || (mode === 'break' ? Number(room?.breakMinutes) || 5 : Number(room?.focusMinutes) || 25);
  const totalSeconds = Math.max(1, configuredMinutes * 60);
  const remaining = running && endsAt
    ? Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / 1000))
    : Math.max(0, Number(timer?.remaining ?? timer?.remainingSeconds ?? totalSeconds));
  const progress = Math.min(1, Math.max(0, remaining / totalSeconds));
  return { running, mode, totalSeconds, remaining, progress };
}

function useSessionIntention(roomId, userId) {
  const key = `studyroom:session-intention:${roomId}:${userId || 'guest'}`;
  const [intention, setIntention] = useState('');

  useEffect(() => {
    try {
      setIntention(window.localStorage.getItem(key) || '');
    } catch {
      setIntention('');
    }
  }, [key]);

  const updateIntention = useCallback((value) => {
    const next = value.slice(0, 120);
    setIntention(next);
    try {
      window.localStorage.setItem(key, next);
    } catch {
      return;
    }
  }, [key]);

  return { intention, updateIntention };
}

async function copyText(value) {
  if (!value) throw new Error('No invite code is available.');
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Clipboard access is unavailable.');
}

function SubjectEditor() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const [subject, setSubject] = useState(user?.currentSubject || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => setSubject(user?.currentSubject || ''), [user?.currentSubject]);

  const save = async (event) => {
    event.preventDefault();
    const next = subject.trim();
    if (next === (user?.currentSubject || '')) return;
    setSaving(true);
    try {
      await updateProfile({ currentSubject: next });
      toast.success(next ? `Now focusing on ${next}.` : 'Current subject cleared.');
    } catch (err) {
      toast.error(err.message || 'Could not update your subject.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="subject-editor" onSubmit={save}>
      <label htmlFor="current-subject"><Pencil size={14} aria-hidden="true" />Current subject</label>
      <div>
        <input id="current-subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="What are you focusing on?" maxLength={60} />
        <Button type="submit" variant="ghost" size="sm" loading={saving} disabled={subject.trim() === (user?.currentSubject || '')}>Save</Button>
      </div>
    </form>
  );
}

function TimerPanel({ room, isHost, onlineCount, selectedMode, setSelectedMode, intention, onIntentionChange }) {
  const { running, mode, remaining, progress, totalSeconds } = useServerTimer(room);
  const intentionId = `session-intention-${room._id || room.id || 'room'}`;
  return (
    <section className="room-panel timer-panel room-focus-stage" aria-labelledby="timer-panel-title">
      <NebulaCanvas className="room-nebula" density={0.58} />
      <header className="focus-stage-header">
        <div className="focus-stage-heading">
          <span className="panel-kicker"><Radio size={15} aria-hidden="true" />{running ? 'Live shared session' : 'Shared focus space'}</span>
          <h1 id="timer-panel-title">{room.name}</h1>
          <p>{room.description || 'A quiet place to make progress, together.'}</p>
        </div>
        {isHost ? <span className="owner-badge"><Crown size={13} aria-hidden="true" />Room owner</span> : null}
      </header>

      <div className="focus-stage-meta">
        <span>{room.isPublic ? <Globe2 size={13} aria-hidden="true" /> : <LockKeyhole size={13} aria-hidden="true" />}{room.isPublic ? 'Public room' : 'Private room'}</span>
        <span><Users size={13} aria-hidden="true" />{pluralize(onlineCount, 'member')} online</span>
        <span className={`timer-status ${running ? 'is-running' : ''}`}><span className="presence-dot" aria-hidden="true" />{running ? 'In progress' : 'Ready'}</span>
      </div>

      <div className="session-intention">
        <span className="session-intention-icon"><Target size={17} aria-hidden="true" /></span>
        <div>
          <label className="sr-only" htmlFor={intentionId}>Session intention</label>
          <input id={intentionId} value={intention} onChange={(event) => onIntentionChange(event.target.value)} placeholder="One clear outcome for this session…" maxLength={120} autoComplete="off" />
          <span>{intention ? 'Saved on this device' : 'Optional · set a clear outcome'}</span>
        </div>
        <Check size={15} className={intention ? 'is-saved' : ''} aria-hidden="true" />
      </div>

      <div className="timer-mode-chips" role="group" aria-label="Timer mode">
        <button type="button" className={selectedMode === 'focus' ? 'is-active' : ''} aria-pressed={selectedMode === 'focus'} onClick={() => setSelectedMode('focus')}><Sparkles size={15} aria-hidden="true" />Focus · {room.focusMinutes || 25}m</button>
        <button type="button" className={selectedMode === 'break' ? 'is-active' : ''} aria-pressed={selectedMode === 'break'} onClick={() => setSelectedMode('break')}><Flame size={15} aria-hidden="true" />Break · {room.breakMinutes || 5}m</button>
      </div>

      <div className={`large-timer ${running ? `is-${mode}` : ''}`}>
        <div className="timer-orbit timer-orbit-outer" aria-hidden="true" />
        <div className="timer-orbit timer-orbit-inner" aria-hidden="true" />
        <svg className="timer-ring" viewBox="0 0 320 320" aria-hidden="true">
          <defs>
            <linearGradient id="timer-progress-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="55%" stopColor="var(--accent-2)" />
              <stop offset="100%" stopColor="var(--accent-3)" />
            </linearGradient>
          </defs>
          <circle className="timer-ring-track" cx="160" cy="160" r="146" pathLength="100" />
          <circle className="timer-ring-progress" cx="160" cy="160" r="146" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - progress * 100} />
        </svg>
        <div className="timer-face">
          <span className="timer-mode-label">{running ? mode === 'break' ? 'Rest & reset' : 'Deep focus' : selectedMode === 'break' ? 'Break ready' : 'Focus ready'}</span>
          <div className="timer-time" aria-live="polite" aria-atomic="true">{formatClock(remaining)}</div>
          <span className="timer-caption">{running ? `of ${formatClock(totalSeconds)} ${mode} · ${pluralize(onlineCount, 'member')} in sync` : selectedMode === 'break' ? 'A little rest goes a long way' : 'Set by your room host'}</span>
        </div>
      </div>

      <div className="timer-progress-copy"><span style={{ width: `${progress * 100}%` }} aria-hidden="true" /></div>

      <p className="server-sync-note"><ShieldCheck size={14} aria-hidden="true" />Server-synced timing · no local countdown authority</p>
      <SubjectEditor />
    </section>
  );
}

function RoomChat({ roomId, enabled, className = '' }) {
  const { user } = useAuth();
  const { socket, status } = useSocket();
  const { toast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const [showJump, setShowJump] = useState(false);
  const scrollRef = useRef(null);
  const nearBottomRef = useRef(true);
  const pendingRef = useRef(new Map());
  const typingActiveRef = useRef(false);
  const typingTimeoutRef = useRef(null);
  const typingUserTimersRef = useRef(new Map());

  const loadMessages = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.messages.list(roomId);
      const unique = (Array.isArray(data) ? data : []).reduce((list, message) => mergeMessage(list, message), []);
      setMessages(unique);
      nearBottomRef.current = true;
    } catch (err) {
      setError(err.message || 'Could not load room messages.');
    } finally {
      setLoading(false);
    }
  }, [roomId, enabled]);

  useEffect(() => {
    setMessages([]);
    setDraft('');
    setTypingUsers({});
    pendingRef.current.forEach((item) => clearTimeout(item.timer));
    pendingRef.current.clear();
    loadMessages();
  }, [loadMessages]);

  const stopTyping = useCallback(() => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = null;
    if (typingActiveRef.current && socket?.connected) socket.emit('chat:typing', { roomId, isTyping: false });
    typingActiveRef.current = false;
  }, [socket, roomId]);

  useEffect(() => {
    if (!enabled || !socket) return undefined;
    const receiveMessage = (payload) => {
      const incoming = normalizeIncomingMessage(payload);
      if (!incoming) return;
      setMessages((current) => mergeMessage(current, incoming));
      if (incoming.clientId && pendingRef.current.has(incoming.clientId)) {
        const pending = pendingRef.current.get(incoming.clientId);
        clearTimeout(pending.timer);
        pendingRef.current.delete(incoming.clientId);
      }
      if (getId(incoming.user || incoming.sender) !== getId(user) && !nearBottomRef.current) setShowJump(true);
    };
    const receiveTyping = (payload) => {
      if (!payload || payload.isTyping === false || payload.typing === false) {
        const id = getId(payload?.user || payload?.userId);
        if (id) setTypingUsers((current) => { const next = { ...current }; delete next[id]; return next; });
        return;
      }
      const person = payload.user || payload.member || { _id: payload.userId, name: payload.name || 'A member', color: payload.color };
      const id = getId(person);
      if (!id || id === getId(user)) return;
      setTypingUsers((current) => ({ ...current, [id]: person }));
      const existing = typingUserTimersRef.current.get(id);
      if (existing) clearTimeout(existing);
      typingUserTimersRef.current.set(id, setTimeout(() => {
        setTypingUsers((current) => { const next = { ...current }; delete next[id]; return next; });
        typingUserTimersRef.current.delete(id);
      }, 3500));
    };

    ['chat:message', 'newMessage', 'message:new', 'message:created'].forEach((event) => socket.on(event, receiveMessage));
    ['chat:typing', 'typing', 'typing:update'].forEach((event) => socket.on(event, receiveTyping));
    return () => {
      ['chat:message', 'newMessage', 'message:new', 'message:created'].forEach((event) => socket.off(event, receiveMessage));
      ['chat:typing', 'typing', 'typing:update'].forEach((event) => socket.off(event, receiveTyping));
      typingUserTimersRef.current.forEach((timer) => clearTimeout(timer));
      typingUserTimersRef.current.clear();
      if (typingActiveRef.current) socket.emit('typing', { roomId, isTyping: false });
      typingActiveRef.current = false;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      pendingRef.current.forEach((item) => clearTimeout(item.timer));
      pendingRef.current.clear();
    };
  }, [socket, roomId, enabled, user]);

  useEffect(() => {
    if (!nearBottomRef.current) return;
    const frame = requestAnimationFrame(() => {
      const element = scrollRef.current;
      if (!element) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      element.scrollTo({ top: element.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, typingUsers, loading]);

  const rollbackMessage = useCallback((id, content) => {
    const pending = pendingRef.current.get(id);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingRef.current.delete(id);
    setMessages((current) => current.filter((message) => message.clientId !== id));
    setDraft((current) => current || content);
    toast.error('Message was not sent. Your text has been restored.');
  }, [toast]);

  const handleDraft = (event) => {
    setDraft(event.target.value);
    if (!socket?.connected) return;
    if (!typingActiveRef.current) {
      socket.emit('chat:typing', { roomId, isTyping: true });
      typingActiveRef.current = true;
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 1300);
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    if (!socket?.connected) {
      toast.error('You are offline. Reconnect before sending a message.');
      return;
    }
    const id = clientId();
    const optimistic = {
      _id: `temp-${id}`,
      clientId: id,
      user,
      content,
      createdAt: new Date().toISOString(),
      status: 'sending',
    };
    nearBottomRef.current = true;
    setShowJump(false);
    setMessages((current) => [...current, optimistic]);
    setDraft('');
    stopTyping();
    const timer = setTimeout(() => rollbackMessage(id, content), 12000);
    pendingRef.current.set(id, { content, timer });
    socket.timeout(12000).emit('chat:message', { roomId, text: content, clientId: id }, (err, response) => {
      if (err) {
        rollbackMessage(id, content);
        return;
      }
      if (response?.success === false || response?.error) {
        rollbackMessage(id, content);
        return;
      }
      const confirmed = response?.message || response?.data?.message || response?.data;
      if (confirmed && typeof confirmed === 'object' && (confirmed.content || confirmed._id || confirmed.clientId)) {
        setMessages((current) => mergeMessage(current, { ...confirmed, clientId: confirmed.clientId || id }));
      } else {
        setMessages((current) => current.map((message) => message.clientId === id ? { ...message, status: 'sent' } : message));
      }
      const pending = pendingRef.current.get(id);
      if (pending) clearTimeout(pending.timer);
      pendingRef.current.delete(id);
    });
  };

  const onScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const nearBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 90;
    nearBottomRef.current = nearBottom;
    setShowJump(!nearBottom);
  };

  const jumpToLatest = () => {
    nearBottomRef.current = true;
    setShowJump(false);
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const typingNames = Object.values(typingUsers);

  return (
    <section className={`room-panel chat-panel glass-card ${className}`.trim()} aria-labelledby="chat-panel-title">
      <header className="panel-header chat-panel-header">
        <div><span className="panel-kicker"><MessageCircle size={15} aria-hidden="true" />Room chat</span><h2 id="chat-panel-title">Keep it light</h2></div>
        <span className={`chat-connection ${status === 'connected' ? 'is-connected' : ''}`} title={`Realtime ${status}`}><span className="presence-dot" aria-hidden="true" />{status === 'connected' ? 'Live' : 'Reconnecting'}</span>
      </header>

      <div className="chat-messages-wrap">
        <div className="chat-messages" ref={scrollRef} onScroll={onScroll} role="log" aria-live="polite" aria-relevant="additions text" aria-label="Room messages">
          {loading ? <div className="chat-skeletons">{[1, 2, 3, 4].map((item) => <Skeleton key={item} className={`chat-skeleton ${item % 2 ? '' : 'is-own'}`} />)}</div> : null}
          {error ? <ErrorState title="Chat is taking a break" description={error} onRetry={loadMessages} /> : null}
          {!loading && !error && !messages.length ? <EmptyState icon={MessageCircle} title="Start the conversation" description="Share your goal, celebrate a win, or simply say hello." /> : null}
          {!loading && !error ? messages.map((message) => {
            const own = getId(message.user || message.sender) === getId(user);
            const person = message.user || message.sender || {};
            return (
              <article key={message._id || message.clientId || `${message.createdAt}-${messageContent(message)}`} className={`chat-message ${own ? 'is-own' : ''} ${message.status === 'sending' ? 'is-sending' : ''}`}>
                {!own ? <Avatar user={person} size="xs" /> : null}
                <div className="chat-message-content">
                  {!own ? <span className="chat-message-author">{person.name || 'StudyRoom member'}</span> : null}
                  <div className="chat-bubble">{messageContent(message)}</div>
                  <span className="chat-message-time">{formatRelativeTime(message.createdAt)}{message.status === 'sending' ? <span className="sr-only"> · Sending</span> : null}</span>
                </div>
              </article>
            );
          }) : null}
        </div>
        {showJump ? <button type="button" className="jump-latest" onClick={jumpToLatest}>Latest messages<ArrowLeft size={14} aria-hidden="true" /></button> : null}
      </div>

      <div className="chat-composer-area">
        <div className="typing-indicator" aria-live="polite">
          {typingNames.length ? <><span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>{typingNames.length === 1 ? `${typingNames[0].name?.split(' ')[0] || 'Someone'} is typing` : `${typingNames.length} people are typing`}</> : <span>&nbsp;</span>}
        </div>
        {enabled ? (
          <form className="chat-composer" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="chat-message-input">Message the room</label>
            <textarea id="chat-message-input" value={draft} onChange={handleDraft} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(event); } }} placeholder="Share a thought…" rows={1} maxLength={500} disabled={!socket} />
            <Button type="submit" aria-label="Send message" title="Send message" disabled={!draft.trim() || !socket}><Send size={17} aria-hidden="true" /></Button>
          </form>
        ) : (
          <div className="chat-locked"><LockKeyhole size={16} aria-hidden="true" />Join this room to chat with members.</div>
        )}
        <p className="chat-shortcut">Enter to send · Shift + Enter for a new line</p>
      </div>
    </section>
  );
}

function PeoplePanel({ room, onlineMembers }) {
  const { user } = useAuth();
  const { status } = useSocket();
  const members = useMemo(() => {
    const map = new Map();
    const add = (person) => {
      if (!person) return;
      if (typeof person === 'string') {
        if (!map.has(person)) map.set(person, { _id: person, name: 'StudyRoom member' });
        return;
      }
      const id = getId(person);
      if (id) map.set(id, { ...map.get(id), ...person });
    };
    if (room.host) add(room.host);
    (room.members || []).forEach(add);
    (onlineMembers || []).forEach(add);
    return Array.from(map.values());
  }, [room.host, room.members, onlineMembers]);
  const onlineIds = new Set((onlineMembers || []).map(getId).filter(Boolean));
  if (status === 'connected' && isRoomMember(room, user)) onlineIds.add(getId(user));
  const hostId = getId(room.host);
  const sorted = [...members].sort((a, b) => Number(onlineIds.has(getId(b))) - Number(onlineIds.has(getId(a))) || Number(getId(b) === hostId) - Number(getId(a) === hostId));

  return (
    <div className="people-content">
      <div className="presence-summary">
        <AvatarStack users={sorted.filter((member) => onlineIds.has(getId(member)))} limit={5} size="sm" />
        <div><strong>{onlineIds.size || room.onlineCount || 0} online</strong><span>{pluralize(members.length, 'member')} in this room</span></div>
      </div>
      {sorted.length ? <ul className="member-list">
        {sorted.map((member) => {
          const online = onlineIds.has(getId(member));
          const host = getId(member) === hostId;
          const you = getId(member) === getId(user);
          const activity = !online ? 'Away' : isTimerRunning(room.timer) ? (room.timer?.mode === 'break' ? 'Short break' : member.currentSubject || 'Deep focus') : member.currentSubject || 'Ready to focus';
          return (
            <li key={getId(member)}>
              <Avatar user={member} size="md" online={online} />
              <div className="member-copy"><strong>{member.name || 'StudyRoom member'}{you ? <span className="you-badge">You</span> : null}</strong><span>{host ? 'Room owner' : you ? user?.currentSubject || 'Ready to focus' : member.currentSubject || (online ? 'In the room' : 'Offline')}</span></div>
              <span className={`member-status-pill ${online ? 'is-online' : 'is-away'}`} title={activity}><i aria-hidden="true" />{activity}</span>
            </li>
          );
        })}
      </ul> : <EmptyState icon={Users} title="No members yet" description="Members will appear here as they join." />}
    </div>
  );
}

function RankingsPanel({ entries, loading, error, onRetry }) {
  const { user } = useAuth();
  if (loading) return <div className="ranking-skeletons">{[1, 2, 3, 4].map((item) => <Skeleton key={item} className="ranking-skeleton" />)}</div>;
  if (error) return <ErrorState title="Rankings unavailable" description={error} onRetry={onRetry} />;
  if (!entries.length) return <EmptyState icon={Trophy} title="Rankings start with focus" description="Complete a session in this room to claim the first spot." />;
  return (
    <>
      <p className="ranking-week-note">This week · resets Monday · positive focus time</p>
      <ol className="ranking-list">
        {entries.map((entry, index) => {
          const person = entry.user && typeof entry.user === 'object' ? entry.user : { _id: entry.userId, name: entry.name || 'StudyRoom member', color: entry.color };
          const you = getId(person) === getId(user);
          const maxMinutes = Math.max(...entries.map((item) => Number(item.minutes) || 0), 1);
          return (
            <li key={getId(person) || index} className={you ? 'is-you' : ''} style={{ '--rank-progress': `${Math.max(3, ((entry.minutes || 0) / maxMinutes) * 100)}%` }}>
              <span className="ranking-bar" aria-hidden="true" />
              <span className={`rank-number rank-${index + 1}`}>{index < 3 ? <Medal size={17} aria-hidden="true" /> : index + 1}</span>
              <Avatar user={person} size="sm" />
              <div className="rank-person"><strong>{person.name}{you ? <span className="you-badge">You</span> : null}</strong><span>{pluralize(entry.sessions || 0, 'session')}</span></div>
              <div className="rank-score"><strong>{formatDuration(entry.minutes)}</strong><span>this week</span></div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function RoomSkeleton() {
  return (
    <div className="room-page page-container room-page-wide" aria-label="Loading study room">
      <Skeleton className="room-header-skeleton" />
      <div className="room-grid">
        <div className="room-panel-wrapper is-active"><Skeleton className="timer-panel-skeleton room-focus-stage-skeleton" /></div>
        <aside className="room-community-rail"><Skeleton className="side-panel-skeleton" /><Skeleton className="chat-panel-skeleton" /></aside>
      </div>
      <Skeleton className="room-dock-skeleton" />
    </div>
  );
}

export function RoomPage() {
  const { id: roomId } = useParams();
  const { user } = useAuth();
  const { socket, status } = useSocket();
  const { toast, notify } = useToast();
  const [room, setRoom] = useState(null);
  const [onlineMembers, setOnlineMembers] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileTab, setMobileTab] = useState('focus');
  const [sideTab, setSideTab] = useState('people');
  const [selectedMode, setSelectedMode] = useState('focus');
  const [actionLoading, setActionLoading] = useState('');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [joining, setJoining] = useState(false);
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const ambientSound = useAmbientSound();
  const { music, haptics } = useFocusTools();
  const pulseHaptic = haptics.pulse;
  const previousTimerRef = useRef(null);
  const { intention, updateIntention } = useSessionIntention(roomId, getId(user));

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const data = await api.leaderboard.get(roomId);
      setLeaderboard(Array.isArray(data) ? data : []);
    } catch (err) {
      setLeaderboardError(err.message || 'Could not load rankings.');
    } finally {
      setLeaderboardLoading(false);
    }
  }, [roomId]);

  const loadRoom = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.rooms.get(roomId);
      setRoom(data);
    } catch (err) {
      setError(err.message || 'This room could not be loaded.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    setRoom(null);
    setOnlineMembers([]);
    setLeaderboard([]);
    setMobileTab('focus');
    setSideTab('people');
    setSelectedMode('focus');
    setFocusMode(false);
    setToolkitOpen(false);
    previousTimerRef.current = null;
    loadRoom();
    loadLeaderboard();
  }, [loadRoom, loadLeaderboard]);

  useEffect(() => {
    setOnlineMembers(Array.isArray(room?.onlineMembers) ? room.onlineMembers : []);
  }, [room?._id]);

  useEffect(() => {
    if (room?.timer?.active && (room.timer.mode === 'focus' || room.timer.mode === 'break')) setSelectedMode(room.timer.mode);
  }, [room?.timer?.active, room?.timer?.mode]);

  useEffect(() => {
    const timer = room?.timer;
    if (!timer) {
      previousTimerRef.current = null;
      return;
    }
    const previous = previousTimerRef.current;
    if (previous?.active && !timer.active) {
      const endsAt = previous.endsAt ? new Date(previous.endsAt).getTime() : 0;
      const completed = Boolean(endsAt && Date.now() >= endsAt - 1500);
      pulseHaptic(completed ? 'complete' : 'stop');
      if (completed) notify(previous.mode === 'break' ? 'Break complete. Ready for another focused block?' : 'Focus block complete. Take a breath and reset.', 'success');
    }
    previousTimerRef.current = { active: Boolean(timer.active), endsAt: timer.endsAt || null, mode: timer.mode };
  }, [room?.timer, pulseHaptic, notify]);

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => document.removeEventListener('fullscreenchange', updateFullscreen);
  }, []);

  const member = isRoomMember(room, user);
  const host = getId(room?.host) === getId(user);

  useEffect(() => {
    if (!socket || !roomId || !member) return undefined;
    const join = () => socket.emit('room:join', { roomId });
    const updateTimer = (payload) => {
      const timer = payload?.timer || payload;
      if (!timer) return;
      setRoom((current) => current ? { ...current, timer } : current);
    };
    const updateRoom = (payload) => {
      const nextRoom = payload?.room || payload;
      if (!nextRoom?._id && !nextRoom?.name) return;
      setRoom((current) => current ? { ...current, ...nextRoom } : nextRoom);
    };
    const updatePresence = (payload) => {
      if (payload?.userId && payload?.subject !== undefined && !Array.isArray(payload.members) && !Array.isArray(payload.onlineMembers)) {
        setOnlineMembers((current) => current.map((person) => getId(person) === getId(payload.userId) ? { ...person, currentSubject: payload.subject } : person));
        return;
      }
      const list = Array.isArray(payload) ? payload : payload?.members || payload?.onlineMembers || payload?.users || [];
      setOnlineMembers(list);
      setRoom((current) => current ? { ...current, onlineCount: list.length } : current);
    };
    const memberJoined = (payload) => {
      const person = payload?.user || payload?.member || payload;
      if (!person) return;
      setOnlineMembers((current) => current.some((item) => getId(item) === getId(person)) ? current : [...current, person]);
    };
    const memberLeft = (payload) => {
      const id = getId(payload?.user || payload?.member || payload?.userId || payload);
      setOnlineMembers((current) => current.filter((item) => getId(item) !== id));
    };

    if (socket.connected) join();
    socket.on('connect', join);
    ['timerUpdate', 'timer:update', 'timer:started', 'timer:stopped'].forEach((event) => socket.on(event, updateTimer));
    ['roomUpdated', 'room:updated'].forEach((event) => socket.on(event, updateRoom));
    ['onlineMembers', 'room:presence', 'presence:update', 'presence'].forEach((event) => socket.on(event, updatePresence));
    ['userJoined', 'member:joined'].forEach((event) => socket.on(event, memberJoined));
    ['userLeft', 'member:left'].forEach((event) => socket.on(event, memberLeft));

    return () => {
      socket.emit('room:leave', { roomId });
      socket.off('connect', join);
      ['timerUpdate', 'timer:update', 'timer:started', 'timer:stopped'].forEach((event) => socket.off(event, updateTimer));
      ['roomUpdated', 'room:updated'].forEach((event) => socket.off(event, updateRoom));
      ['onlineMembers', 'room:presence', 'presence:update', 'presence'].forEach((event) => socket.off(event, updatePresence));
      ['userJoined', 'member:joined'].forEach((event) => socket.off(event, memberJoined));
      ['userLeft', 'member:left'].forEach((event) => socket.off(event, memberLeft));
    };
  }, [socket, roomId, member]);

  const startTimer = async (mode) => {
    setActionLoading(mode);
    try {
      const minutes = Number(mode === 'break' ? room.breakMinutes || 5 : room.focusMinutes || 25);
      const data = await api.timer.start(roomId, { mode, minutes });
      if (data?.room) setRoom(data.room);
      else if (data?._id) setRoom(data);
      else if (data?.timer) setRoom((current) => ({ ...current, timer: data.timer }));
      else await loadRoom(true);
      setSelectedMode(mode);
      haptics.pulse('start');
      toast.success(mode === 'break' ? 'Break started. Rest is productive too.' : 'Focus session started for everyone.');
    } catch (err) {
      toast.error(err.message || 'Could not start the timer.');
    } finally {
      setActionLoading('');
    }
  };

  const stopTimer = async () => {
    setActionLoading('stop');
    try {
      const data = await api.timer.stop(roomId);
      if (data?.room) setRoom(data.room);
      else if (data?._id) setRoom(data);
      else if (data?.timer) setRoom((current) => ({ ...current, timer: data.timer }));
      else await loadRoom(true);
      toast.success('Timer stopped for the room.');
    } catch (err) {
      toast.error(err.message || 'Could not stop the timer.');
    } finally {
      setActionLoading('');
    }
  };

  const joinRoom = async () => {
    setJoining(true);
    try {
      const code = room.code || room.inviteCode;
      if (!code) throw new Error('Ask the host for this room’s invite code.');
      await api.rooms.join({ code });
      toast.success(`Welcome to ${room.name}.`);
      await loadRoom(true);
    } catch (err) {
      toast.error(err.message || 'Could not join this room.');
    } finally {
      setJoining(false);
    }
  };

  const leaveRoom = async () => {
    setLeaving(true);
    try {
      await api.rooms.leave(roomId);
      toast.success(host ? 'You left the room. Ownership was handled by the server.' : 'You left the room.');
      setLeaveOpen(false);
      window.location.assign('/');
    } catch (err) {
      toast.error(err.message || 'Could not leave the room.');
    } finally {
      setLeaving(false);
    }
  };

  const copyInvite = async () => {
    try {
      await copyText(room.code || room.inviteCode || '');
      toast.success('Invite code copied to your clipboard.');
    } catch (err) {
      toast.error(err.message || 'Could not copy the invite code.');
    }
  };

  const selectMobileTab = (tab) => {
    setMobileTab(tab);
    if (tab === 'people' || tab === 'rankings') setSideTab(tab);
  };

  const toggleFocusMode = () => {
    const next = !focusMode;
    setFocusMode(next);
    if (next) setMobileTab('focus');
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else toast.error('Fullscreen is not available in this browser.');
    } catch {
      toast.error('Fullscreen could not be changed. Try using focus mode instead.');
    }
  };

  const toggleSound = () => {
    if (!ambientSound.supported) {
      toast.error('Ambient sound is not supported in this browser.');
      setToolkitOpen(true);
      return;
    }
    ambientSound.toggle();
  };

  const toggleMusic = () => {
    if (!music.supported) {
      toast.error('Focus music is not supported in this browser.');
      setToolkitOpen(true);
      return;
    }
    music.toggle();
  };

  const revealPanel = (tab) => {
    setFocusMode(false);
    setMobileTab(tab);
    if (tab === 'people' || tab === 'rankings') setSideTab(tab);
    if (tab === 'chat') {
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('chat-message-input')?.focus()));
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey || toolkitOpen || leaveOpen) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.matches('input, textarea, select, button, a, summary, [role="button"], [role="link"]') || target.isContentEditable)) return;
      const key = event.key.toLowerCase();
      if (event.shiftKey && key === 'f') {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }
      if (key === 'f') {
        event.preventDefault();
        toggleFocusMode();
      } else if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        toggleSound();
      } else if (key === 'm') {
        event.preventDefault();
        toggleSound();
      } else if (key === 'b') {
        event.preventDefault();
        toggleMusic();
      } else if (key === 'c') {
        event.preventDefault();
        revealPanel('chat');
      } else if (key === 'p') {
        event.preventDefault();
        revealPanel('people');
      } else if (key === 'r') {
        event.preventDefault();
        revealPanel('rankings');
      } else if (event.key === '?') {
        event.preventDefault();
        setToolkitOpen(true);
      } else if (event.key === 'Escape' && focusMode) {
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const fullscreenSupported = typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen);
  const mobileTabs = [
    { id: 'focus', label: 'Focus', icon: Timer },
    { id: 'chat', label: 'Chat', icon: MessageCircle },
    { id: 'people', label: 'People', icon: Users },
    { id: 'rankings', label: 'Rankings', icon: Trophy },
  ];

  if (loading) return <RoomSkeleton />;

  if (error || !room) {
    return (
      <div className="room-page page-container">
        <Button as={Link} to="/" variant="ghost"><ArrowLeft size={16} aria-hidden="true" />Back to dashboard</Button>
        <ErrorState title="Room unavailable" description={error || 'This room could not be found.'} onRetry={() => loadRoom()} />
      </div>
    );
  }

  const onlineCount = Math.max(onlineMembers.length, member && status === 'connected' ? 1 : 0, Number(room.onlineCount) || 0);

  return (
    <div className={`room-page page-container room-page-wide ${focusMode ? 'is-focus-mode' : ''}`}>
      <div className="room-cinematic-bg" aria-hidden="true">
        <div className="room-cinematic-word"><span>FOCUS TOGETHER&nbsp; · &nbsp;STUDY TOGETHER&nbsp; · &nbsp;</span><span>FOCUS TOGETHER&nbsp; · &nbsp;STUDY TOGETHER&nbsp; · &nbsp;</span></div>
        <div className="room-cinematic-beam room-cinematic-beam-one" />
        <div className="room-cinematic-beam room-cinematic-beam-two" />
        <div className="room-cinematic-vignette" />
      </div>
      <header className="room-header">
        <div className="room-header-main">
          <Button as={Link} to="/" variant="ghost" size="sm" className="room-back"><ArrowLeft size={17} aria-hidden="true" />Dashboard</Button>
          <div className="room-utility-copy">
            <span className="eyebrow">Room control</span>
            <div className="room-header-badges">
              <span>{room.isPublic ? <Globe2 size={13} aria-hidden="true" /> : <LockKeyhole size={13} aria-hidden="true" />}{room.isPublic ? 'Public room' : 'Private room'}</span>
              <span><Users size={13} aria-hidden="true" />{pluralize(onlineCount, 'member')} online</span>
              {isTimerRunning(room.timer) ? <span className="is-live"><Radio size={13} aria-hidden="true" />Timer live</span> : null}
            </div>
          </div>
        </div>
        <div className="room-header-actions">
          <Button variant="secondary" size="sm" className="room-tool-button" onClick={() => setToolkitOpen(true)} aria-label="Open focus toolkit and soundscapes" aria-keyshortcuts="?" title="Focus toolkit and soundscapes (?)">
            <Headphones size={15} aria-hidden="true" /><span>Soundscape</span>{ambientSound.playing ? <span className="sound-playing-dot" aria-hidden="true" /> : null}
          </Button>
          <Button variant="ghost" size="sm" className={`room-tool-button ${focusMode ? 'is-active' : ''}`} onClick={toggleFocusMode} aria-pressed={focusMode} aria-keyshortcuts="F" title={focusMode ? 'Exit focus mode (F)' : 'Enter focus mode (F)'}>
            {focusMode ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}<span>{focusMode ? 'Exit focus' : 'Focus mode'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={copyInvite} disabled={!room.code && !room.inviteCode}><Copy size={15} aria-hidden="true" /><span className="invite-button-label">Invite · {room.code || room.inviteCode || '—'}</span></Button>
          <Button variant="ghost" size="sm" onClick={() => { loadRoom(true); loadLeaderboard(); }} aria-label="Refresh room" title="Refresh room"><RefreshCw size={16} aria-hidden="true" /></Button>
          {member ? <Button variant="ghost" size="sm" className="leave-button" onClick={() => setLeaveOpen(true)}><LogOut size={15} aria-hidden="true" />Leave</Button> : null}
        </div>
      </header>

      {!member ? (
        <section className="join-room-banner glass-card">
          <span className="join-room-icon"><DoorOpen size={23} aria-hidden="true" /></span>
          <div><strong>You&apos;re previewing this room</strong><p>Join to unlock chat, live presence, and the shared timer.</p></div>
          <Button onClick={joinRoom} loading={joining}>Join room<ArrowLeft size={16} aria-hidden="true" /></Button>
        </section>
      ) : null}

      <div className="mobile-room-tabs" role="tablist" aria-label="Room panels" onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const current = mobileTabs.findIndex((tab) => tab.id === mobileTab);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? mobileTabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + mobileTabs.length) % mobileTabs.length;
        selectMobileTab(mobileTabs[next].id);
        event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
      }}>
        {mobileTabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" id={`mobile-tab-${id}`} data-tab={id} aria-selected={mobileTab === id} aria-controls={`room-panel-${id}`} tabIndex={mobileTab === id ? 0 : -1} className={mobileTab === id ? 'is-active' : ''} onClick={() => selectMobileTab(id)}><Icon size={17} aria-hidden="true" />{label}</button>)}
      </div>

      <div className="room-grid">
        <div id="room-panel-focus" role="tabpanel" aria-labelledby="mobile-tab-focus" className={`room-panel-wrapper focus-panel-wrapper ${mobileTab === 'focus' ? 'is-active' : ''}`}>
          <TimerPanel room={room} isHost={host} onlineCount={onlineCount} selectedMode={selectedMode} setSelectedMode={setSelectedMode} intention={intention} onIntentionChange={updateIntention} />
        </div>
        <aside className="room-community-rail" aria-label="Live room community">
          <div id="room-panel-people" role="tabpanel" aria-labelledby={`mobile-tab-${mobileTab === 'rankings' ? 'rankings' : 'people'}`} className={`room-panel-wrapper side-panel-wrapper ${mobileTab === 'people' || mobileTab === 'rankings' ? 'is-active' : ''}`}>
            <section className="room-panel side-panel glass-card" aria-label="Room members and rankings">
              <div className="side-panel-tabs" role="tablist" aria-label="Community panels">
                <button type="button" role="tab" aria-selected={sideTab === 'people'} className={sideTab === 'people' ? 'is-active' : ''} onClick={() => setSideTab('people')}><Users size={15} aria-hidden="true" />People</button>
                <button type="button" role="tab" aria-selected={sideTab === 'rankings'} className={sideTab === 'rankings' ? 'is-active' : ''} onClick={() => setSideTab('rankings')}><Trophy size={15} aria-hidden="true" />Rankings</button>
              </div>
              {sideTab === 'people' ? <PeoplePanel room={room} onlineMembers={onlineMembers} /> : <RankingsPanel entries={leaderboard} loading={leaderboardLoading} error={leaderboardError} onRetry={loadLeaderboard} />}
            </section>
          </div>
          <div id="room-panel-chat" role="tabpanel" aria-labelledby="mobile-tab-chat" className={`room-panel-wrapper chat-panel-wrapper ${mobileTab === 'chat' ? 'is-active' : ''}`}>
            <RoomChat roomId={roomId} enabled={member} />
          </div>
        </aside>
      </div>

      <div className="focus-mode-dock room-command-dock" aria-label="Room controls">
        {host ? (
          <button type="button" className="dock-primary" onClick={() => isTimerRunning(room.timer) ? stopTimer() : startTimer(selectedMode)} disabled={Boolean(actionLoading)} aria-label={isTimerRunning(room.timer) ? 'Stop the shared timer' : `Start ${selectedMode} timer`}>
            {isTimerRunning(room.timer) ? <Square size={15} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {actionLoading ? 'Working…' : isTimerRunning(room.timer) ? 'Stop timer' : `Start ${selectedMode}`}
          </button>
        ) : <span className="dock-host-note"><Eye size={15} aria-hidden="true" />Host-controlled</span>}
        <button type="button" onClick={toggleSound} aria-pressed={ambientSound.playing} aria-keyshortcuts="Space M" title="Toggle ambient sound (Space)" className={ambientSound.playing ? 'is-active' : ''}><Headphones size={16} aria-hidden="true" />{ambientSound.playing ? 'Sound on' : 'Sound off'}</button>
        <button type="button" onClick={toggleFocusMode} aria-pressed={focusMode} aria-keyshortcuts="F" title={focusMode ? 'Exit dim mode (F)' : 'Enter dim mode (F)'} className={focusMode ? 'is-active' : ''}>{focusMode ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}{focusMode ? 'Exit dim' : 'Dim mode'}</button>
        {member ? <button type="button" onClick={() => setLeaveOpen(true)} className="dock-leave"><LogOut size={16} aria-hidden="true" />Leave</button> : null}
      </div>

      <div className="room-footer-note"><ShieldCheck size={14} aria-hidden="true" />Be kind, stay focused, and make room for each other.</div>

      <FocusToolkitModal
        open={toolkitOpen}
        onClose={() => setToolkitOpen(false)}
        sound={ambientSound}
        focusMode={focusMode}
        onToggleFocus={toggleFocusMode}
        fullscreen={fullscreen}
        fullscreenSupported={fullscreenSupported}
        onToggleFullscreen={toggleFullscreen}
      />

      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title={host ? 'Leave your room?' : 'Leave this room?'} description={host ? 'You are the room owner. The server will handle ownership when you leave.' : 'You can rejoin later with the room code.'} size="sm">
        <div className="leave-room-summary"><Avatar user={room.host && typeof room.host === 'object' ? room.host : user} size="lg" /><div><strong>{room.name}</strong><span>{host ? 'Owner · ownership transfer required' : `${pluralize(room.members?.length || 0, 'member')} · invite code ${room.code || room.inviteCode || '—'}`}</span></div></div>
        {host ? <p className="form-warning"><Crown size={16} aria-hidden="true" />If you are the only member, the server may close this room. This action cannot be undone from the interface.</p> : null}
        <div className="modal-actions">
          <Button variant="ghost" onClick={() => setLeaveOpen(false)}>Stay in room</Button>
          <Button variant="danger" onClick={leaveRoom} loading={leaving}><LogOut size={16} aria-hidden="true" />Leave room</Button>
        </div>
      </Modal>
    </div>
  );
}
