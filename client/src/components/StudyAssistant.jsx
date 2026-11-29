import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Compass,
  Headphones,
  History,
  Keyboard,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const quickLinks = [
  { id: 'create', label: 'Create a room', icon: Plus, prompt: 'How do I create a study room?' },
  { id: 'join', label: 'Join with a code', icon: Users, prompt: 'How do I join a private room?' },
  { id: 'timer', label: 'How timers work', icon: Timer, prompt: 'How does the shared Pomodoro timer work?' },
  { id: 'history', label: 'Understand my stats', icon: History, prompt: 'How are weekly focus, streaks, and history calculated?' },
];

const routes = [
  {
    label: 'Create a private room',
    icon: Plus,
    to: '/?create=1&private=1',
  },
  {
    label: 'Open room setup',
    icon: Compass,
    to: '/?create=1',
  },
  {
    label: 'Join with an invite code',
    icon: Users,
    to: '/?join=1',
  },
  {
    label: 'View my focus history',
    icon: History,
    to: '/history',
  },
];

function findRoute(...ids) {
  return ids.map((id) => routes.find((route) => route.label.toLowerCase().includes(id))).find(Boolean) || null;
}

function answerFor(input) {
  const text = input.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

  if (/\b(create|private|solo|my own room)\b/.test(text)) {
    return {
      text: 'For solo focus, create a private room. It becomes your quiet space: set a subject, start the timer, and your completed blocks still appear in History. You can invite someone later if you want company.',
      action: findRoute('private'),
    };
  }
  if (/\b(join|invite|code)\b/.test(text)) {
    return {
      text: 'Open Join from the dashboard, enter the room’s invite code, and you’re in. Private rooms require the code; public rooms can also be joined directly from Your spaces.',
      action: findRoute('invite'),
    };
  }
  if (/\b(timer|pomodoro|host|pause|start|stop|break)\b/.test(text)) {
    return {
      text: 'The host starts focus or break sessions for everyone. The countdown uses the server’s end time, so every member stays synchronized. Only the host can start or stop the timer, and the current timer supports Start and Stop rather than Pause.',
    };
  }
  if (/\b(chat|message|online|presence|member|check in)\b/.test(text)) {
    return {
      text: 'Inside a room, open Chat for saved live messages and quick check-ins. People shows who is currently online and what each member is studying. Presence updates automatically while your connection is live.',
    };
  }
  if (/\b(sound|audio|music|piano|rain|noise|space|volume)\b/.test(text)) {
    return {
      text: 'Use the Soundscape button in a room to choose rain, brown noise, or hum. Press Space to toggle it, or M as an alternate. The music control handles the generative piano, and all volume preferences are saved in this browser.',
    };
  }
  if (/\b(shortcut|keyboard|key|focus mode)\b/.test(text)) {
    return {
      text: 'In a room: F toggles Focus mode, Space or M toggles ambience, B toggles piano, C focuses chat, P opens People, R opens Rankings, Shift+F toggles fullscreen, and ? opens the toolkit. Shortcuts stay out of text fields and dialogs.',
    };
  }
  if (/\b(history|week|weekly|streak|stat|minutes|hours|csv|export|leaderboard|ranking)\b/.test(text)) {
    return {
      text: 'This week uses Monday–Sunday. Completed and stopped sessions both count once, active timers are excluded, and your streak counts consecutive days with positive finalized focus. History can export a CSV; room rankings aggregate weekly member totals.',
      action: findRoute('history'),
    };
  }
  if (/\b(theme|colour|color|dark|light|profile|subject)\b/.test(text)) {
    return {
      text: 'Use the header’s theme button for dark or light mode. Open your profile menu to edit your display name, subject, and accent color. Your current subject appears beside your presence in a room.',
    };
  }
  if (/\b(error|offline|connection|refresh|not working|loading|live)\b/.test(text)) {
    return {
      text: 'If Live shows Offline, wait a moment and refresh the page. The app reconnects automatically. If a room looks stale, use its refresh button; your account, messages, and finalized history remain on the server.',
    };
  }
  if (/\b(leave|exit|delete)\b/.test(text)) {
    return {
      text: 'Leave opens from the room header or the focus dock. Leaving does not delete your history. If you own the room, StudyRoom transfers ownership or closes an empty room according to the server’s rules.',
    };
  }
  if (/\b(haptic|vibrat|sensitivity)\b/.test(text)) {
    return {
      text: 'Haptics live in the focus toolkit. They are off by default; opt in, choose low, medium, or high sensitivity, and use Test pulse to confirm what your device supports. Visual feedback still appears when vibration is unavailable.',
    };
  }
  if (/\b(note|reflect|tag)\b/.test(text)) {
    return {
      text: 'Open History to reflect on your sessions. Notes and tags are saved privately in this browser by session, so you can capture what worked without changing the shared room record.',
      action: findRoute('history'),
    };
  }
  if (/\b(hi|hello|hey|help|start|new|guide)\b/.test(text) || !text) {
    return {
      text: 'Welcome to StudyRoom. A good first session is simple: create or join a room, set your current subject, and follow the host’s shared timer. Try a 25-minute block, then check your progress in History.',
      action: findRoute('open room'),
    };
  }

  return {
    text: 'I can help with rooms, invite codes, shared timers, chat, soundscapes, keyboard shortcuts, themes, history, streaks, exports, and focus settings. Pick a topic below or tell me what you’re trying to do.',
  };
}

function routePrompts(pathname) {
  if (pathname.startsWith('/rooms/')) {
    return [
      { label: 'Who controls the timer?', prompt: 'How does the shared timer work?' },
      { label: 'How do I check in?', prompt: 'How does room chat and presence work?' },
      { label: 'Show me shortcuts', prompt: 'What keyboard shortcuts can I use?' },
      { label: 'Set up sound', prompt: 'How do soundscapes and music work?' },
    ];
  }
  if (pathname.startsWith('/history')) {
    return [
      { label: 'Explain my stats', prompt: 'How are weekly focus, streaks, and history calculated?' },
      { label: 'Export my sessions', prompt: 'How do I export history as CSV?' },
      { label: 'Add a reflection', prompt: 'How do session notes and tags work?' },
      { label: 'How rankings work', prompt: 'How does the weekly leaderboard work?' },
    ];
  }
  return quickLinks;
}

export function StudyAssistant() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);
  const [messages, setMessages] = useState(() => [{
    id: 'welcome',
    sender: 'guide',
    text: `Hi${user?.name ? ` ${user.name.split(' ')[0]}` : ''}. I’m Nova, your built-in StudyRoom guide. Ask me anything about getting started, or choose a quick start below.`,
  }]);
  const launcherRef = useRef(null);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const replyTimerRef = useRef(null);

  useEffect(() => {
    try {
      setShowWelcome(!window.localStorage.getItem('studyroom:assistant-seen'));
    } catch {
      setShowWelcome(true);
    }
    return () => window.clearTimeout(replyTimerRef.current);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const toggleOpen = () => {
    setOpen((current) => !current);
    setShowWelcome(false);
    try {
      window.localStorage.setItem('studyroom:assistant-seen', '1');
    } catch { /* Storage can be unavailable in private browsing. */ }
  };

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  const sendMessage = (raw) => {
    const text = raw.trim();
    if (!text || busy) return;
    const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    setMessages((current) => [...current, { id: `${id}-user`, sender: 'user', text }]);
    setValue('');
    setBusy(true);
    replyTimerRef.current = window.setTimeout(() => {
      const reply = answerFor(text);
      setMessages((current) => [...current, { id: `${id}-guide`, sender: 'guide', ...reply }]);
      setBusy(false);
    }, 380);
  };

  const resetChat = () => {
    window.clearTimeout(replyTimerRef.current);
    setBusy(false);
    setMessages([{
      id: 'welcome-reset',
      sender: 'guide',
      text: 'Fresh start. Tell me what you’d like to do, or choose a quick start below.',
    }]);
  };

  const followLink = (to) => {
    setOpen(false);
    navigate(to);
  };

  const prompts = routePrompts(location.pathname);

  return (
    <div className={`study-assistant ${location.pathname.startsWith('/rooms/') ? 'is-room' : ''}`}>
      {open ? (
        <aside id="study-assistant-panel" className="assistant-panel" role="dialog" aria-label="Nova, StudyRoom guide">
          <header className="assistant-header">
            <span className="assistant-avatar"><Sparkles size={19} aria-hidden="true" /></span>
            <div><strong>Nova</strong><span><i aria-hidden="true" />StudyRoom guide</span></div>
            <button type="button" className="assistant-icon-button" onClick={resetChat} aria-label="Restart assistant conversation" title="Restart conversation"><RotateCcw size={16} aria-hidden="true" /></button>
            <button type="button" className="assistant-icon-button" onClick={toggleOpen} aria-label="Close StudyRoom guide" title="Close"><X size={18} aria-hidden="true" /></button>
          </header>

          <div className="assistant-messages" ref={scrollRef} role="log" aria-live="polite" aria-label="Assistant conversation">
            {messages.map((message) => (
              <div key={message.id} className={`assistant-message is-${message.sender}`}>
                {message.sender === 'guide' ? <span className="assistant-message-icon"><Bot size={14} aria-hidden="true" /></span> : null}
                <div className="assistant-message-content">
                  <p>{message.text}</p>
                  {message.action ? (
                    <button type="button" className="assistant-action" onClick={() => followLink(message.action.to)}>
                      {message.action.label}<ArrowRight size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
            {busy ? <div className="assistant-message is-guide"><span className="assistant-message-icon"><Bot size={14} aria-hidden="true" /></span><div className="assistant-typing" aria-label="Nova is typing"><i /><i /><i /></div></div> : null}
          </div>

          <div className="assistant-prompts" aria-label="Suggested questions">
            {prompts.map((prompt) => {
              const Icon = quickLinks.find((item) => item.prompt === prompt.prompt)?.icon || (prompt.label.toLowerCase().includes('sound') ? Headphones : prompt.label.toLowerCase().includes('shortcut') ? Keyboard : prompt.label.toLowerCase().includes('chat') || prompt.label.toLowerCase().includes('check') ? MessageCircle : Compass);
              return <button key={prompt.label} type="button" onClick={() => sendMessage(prompt.prompt)} disabled={busy}><Icon size={13} aria-hidden="true" />{prompt.label}</button>;
            })}
          </div>

          <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(value); }}>
            <label className="sr-only" htmlFor="assistant-input">Ask the StudyRoom guide</label>
            <input ref={inputRef} id="assistant-input" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Ask me about StudyRoom…" maxLength={240} autoComplete="off" />
            <button type="submit" disabled={!value.trim() || busy} aria-label="Send message"><Send size={16} aria-hidden="true" /></button>
          </form>
          <p className="assistant-disclaimer">Built-in guide · your questions stay in this browser</p>
        </aside>
      ) : null}

      {showWelcome && !open ? (
        <button type="button" className="assistant-welcome" onClick={toggleOpen}>
          <span><strong>New to StudyRoom?</strong><small>I can help you get started.</small></span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className={`assistant-launcher ${open ? 'is-open' : ''}`}
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls="study-assistant-panel"
        aria-label={open ? 'Close StudyRoom guide' : 'Open Nova, StudyRoom guide'}
        title={open ? 'Close StudyRoom guide' : 'Ask Nova, your StudyRoom guide'}
      >
        {open ? <X size={22} aria-hidden="true" /> : <><Sparkles size={21} aria-hidden="true" /><span className="assistant-launcher-label">Ask Nova</span></>}
      </button>
    </div>
  );
}
