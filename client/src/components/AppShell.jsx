import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  Home,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Sun,
  UserRound,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../hooks/useTheme';
import { Avatar, Button, Input, Logo, Modal, ThemePicker } from './ui';
import { MusicToggle } from './MusicToggle';
import { StudyAssistant } from './StudyAssistant';

function ProfileEditor({ open, onClose }) {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const { palettes } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [currentSubject, setCurrentSubject] = useState(user?.currentSubject || '');
  const [color, setColor] = useState(user?.color || palettes.emerald?.accent || palettes.champagne.accent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(user?.name || '');
    setCurrentSubject(user?.currentSubject || '');
    setColor(user?.color || palettes.emerald?.accent || palettes.champagne.accent);
    setError('');
  }, [open, user, palettes]);

  const submit = async (event) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter at least 2 characters for your name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateProfile({ name: name.trim(), currentSubject: currentSubject.trim(), color });
      toast.success('Profile updated.');
      onClose();
    } catch (err) {
      setError(err.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit your profile" description="Make your study space feel like you.">
      <form className="stack-form" onSubmit={submit}>
        <div className="profile-color-preview">
          <Avatar user={{ name, color }} size="xl" />
          <div><strong>{name || 'Your name'}</strong><span>Visible to your study room</span></div>
        </div>
        <Input label="Display name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={50} autoComplete="name" />
        <Input label="Current subject" value={currentSubject} onChange={(event) => setCurrentSubject(event.target.value)} maxLength={60} placeholder="e.g. Data Structures" hint="Shown beside your presence in a room." />
        <fieldset className="color-fieldset">
          <legend>Profile color</legend>
          <div className="profile-colors">
            {Object.values(palettes).map((palette) => (
              <button
                type="button"
                key={palette.name}
                className={`profile-color ${color === palette.accent ? 'is-active' : ''}`}
                style={{ '--swatch': palette.accent }}
                onClick={() => setColor(palette.accent)}
                aria-label={`${palette.name} profile color`}
                aria-pressed={color === palette.accent}
              />
            ))}
          </div>
        </fieldset>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save changes</Button>
        </div>
      </form>
    </Modal>
  );
}

function ProfileMenu({ mobile = false }) {
  const { user, logout } = useAuth();
  const { status } = useSocket();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const rootRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.success('Signed out. See you at the next session.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Could not sign out. Please try again.');
    } finally {
      setLoggingOut(false);
      setOpen(false);
    }
  };

  return (
    <div className={`profile-menu ${mobile ? 'profile-menu-mobile' : ''}`} ref={rootRef}>
      <button
        type="button"
        className="profile-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={mobile ? 'Open profile menu' : `Open profile menu for ${user?.name || 'your account'}`}
      >
        <Avatar user={user} size={mobile ? 'md' : 'sm'} online={status === 'connected'} />
        {!mobile ? <span className="profile-trigger-copy"><strong>{user?.name}</strong><small>{user?.projectId}</small></span> : null}
        {!mobile ? <ChevronDown size={15} className={open ? 'rotate' : ''} aria-hidden="true" /> : null}
      </button>
      {open ? (
        <div className={`profile-dropdown ${mobile ? 'is-mobile' : ''}`} id={menuId}>
          <div className="profile-dropdown-head">
            <Avatar user={user} size="lg" online={status === 'connected'} />
            <div><strong>{user?.name}</strong><span>Project ID · {user?.projectId}</span></div>
          </div>
          <ThemePicker />
          <div className="profile-dropdown-actions">
            <button type="button" onClick={() => { setEditing(true); setOpen(false); }}><Pencil size={16} aria-hidden="true" />Edit profile</button>
            <button type="button" className="danger-text" onClick={handleLogout} disabled={loggingOut}><LogOut size={16} aria-hidden="true" />{loggingOut ? 'Signing out…' : 'Sign out'}</button>
          </div>
        </div>
      ) : null}
      <ProfileEditor open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}

export function AppShell() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { status } = useSocket();
  const location = useLocation();
  const navRef = useRef(null);
  const [navIndicator, setNavIndicator] = useState({ x: 0, width: 0, visible: false });

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const active = nav.querySelector('a.active');
        if (!active) {
          setNavIndicator((current) => ({ ...current, visible: false }));
          return;
        }
        const navRect = nav.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        setNavIndicator({
          x: activeRect.left - navRect.left - nav.clientLeft,
          width: activeRect.width,
          visible: true,
        });
      });
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(nav);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand-link"><Logo /></Link>
          <nav className="desktop-nav" aria-label="Main navigation" ref={navRef}>
            <span
              className="nav-indicator"
              aria-hidden="true"
              style={{
                width: navIndicator.width,
                transform: `translate3d(${navIndicator.x}px, 0, 0)`,
                opacity: navIndicator.visible ? 1 : 0,
              }}
            />
            <NavLink to="/" end><Home size={17} aria-hidden="true" />Dashboard</NavLink>
            <NavLink to="/history"><BarChart3 size={17} aria-hidden="true" />History</NavLink>
          </nav>
          <div className="header-actions">
            <MusicToggle compact />
            <span className={`header-live ${status === 'connected' ? 'is-connected' : ''}`} title={`Realtime status: ${status}`}>
              <span className="presence-dot" aria-hidden="true" />
              <span>{status === 'connected' ? 'Live' : status === 'connecting' ? 'Connecting' : 'Offline'}</span>
            </span>
            <button type="button" className="icon-button header-theme" onClick={toggleTheme} aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}>
              {resolvedTheme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <ProfileMenu />
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}><Outlet /></main>
      <StudyAssistant />
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/" end><Home size={21} aria-hidden="true" /><span>Home</span></NavLink>
        <Link to="/?create=1" className="mobile-create" aria-label="Create a new room"><span className="mobile-create-icon"><Plus size={22} aria-hidden="true" /></span><span>New room</span></Link>
        <NavLink to="/history"><BarChart3 size={21} aria-hidden="true" /><span>History</span></NavLink>
        <ProfileMenu mobile />
      </nav>
    </div>
  );
}
