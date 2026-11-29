import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  Sparkles,
  TimerReset,
  UserRound,
  Users,
} from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../hooks/useTheme';
import { Button, Input, Logo, Spinner, ThemePicker } from '../components/ui';

function AuthTabs({ mode, onChange }) {
  const onKeyDown = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'login' : event.key === 'End' ? 'register' : mode === 'login' ? 'register' : 'login';
    onChange(next);
    const tabs = event.currentTarget.parentElement.querySelectorAll('[role="tab"]');
    tabs[next === 'login' ? 0 : 1]?.focus();
  };
  return (
    <div className="auth-tabs" role="tablist" aria-label="Account access">
      <button type="button" role="tab" id="login-tab" aria-selected={mode === 'login'} aria-controls="auth-panel" tabIndex={mode === 'login' ? 0 : -1} className={mode === 'login' ? 'is-active' : ''} onClick={() => onChange('login')} onKeyDown={onKeyDown}>Sign in</button>
      <button type="button" role="tab" id="register-tab" aria-selected={mode === 'register'} aria-controls="auth-panel" tabIndex={mode === 'register' ? 0 : -1} className={mode === 'register' ? 'is-active' : ''} onClick={() => onChange('register')} onKeyDown={onKeyDown}>Create account</button>
    </div>
  );
}

function FocusOrb() {
  return (
    <div className="focus-orb-scene" aria-hidden="true">
      <div className="orb-halo orb-halo-one" />
      <div className="orb-halo orb-halo-two" />
      <div className="focus-orb">
        <div className="orb-ring orb-ring-one" />
        <div className="orb-ring orb-ring-two" />
        <div className="orb-ring orb-ring-three" />
        <div className="orb-core">
          <TimerReset size={24} />
          <strong>25:00</strong>
          <span>deep focus</span>
        </div>
      </div>
      <div className="floating-note floating-note-one"><span className="presence-dot" /><span><strong>Focus mode</strong><small>Notifications paused</small></span></div>
      <div className="floating-note floating-note-two"><Users size={17} /><span><strong>Better together</strong><small>Your room is ready</small></span></div>
      <div className="floating-note floating-note-three"><Sparkles size={16} /><span>Small steps. Real progress.</span></div>
    </div>
  );
}

export function AuthPage({ mode = 'login' }) {
  const { user, loading, login, register } = useAuth();
  const { toast } = useToast();
  const { palettes } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [loginForm, setLoginForm] = useState({ projectId: '2501730294', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', projectId: '', password: '', color: palettes.emerald?.accent || palettes.champagne.accent });

  if (loading) {
    return <main className="auth-loading"><Logo /><Spinner size={26} label="Restoring your session" /><p>Getting your study space ready…</p></main>;
  }
  if (user) return <Navigate to="/" replace />;

  const changeMode = (next) => {
    setError('');
    setShowPassword(false);
    navigate(next === 'login' ? '/login' : '/register', { replace: true, state: location.state });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const values = mode === 'login' ? loginForm : registerForm;
    if (!/^\d{10}$/.test(values.projectId.trim())) {
      setError('Project ID must contain exactly 10 digits.');
      return;
    }
    if (mode === 'register' && values.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (values.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const signedIn = await login({ projectId: values.projectId.trim(), password: values.password });
        toast.success(`Welcome back, ${signedIn.name.split(' ')[0]}.`);
      } else {
        const created = await register({ ...values, name: values.name.trim(), projectId: values.projectId.trim() });
        toast.success(`Your StudyRoom is ready, ${created.name.split(' ')[0]}.`);
      }
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'We could not sign you in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const useDemoId = (projectId) => {
    setLoginForm((current) => ({ ...current, projectId, password: import.meta.env.DEV ? 'StudyRoom@2026' : current.password }));
    setError('');
  };

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero-top"><Logo /><span className="capstone-badge">MERN Capstone · Project 15</span></div>
        <div className="auth-hero-copy">
          <span className="eyebrow"><Sparkles size={14} aria-hidden="true" />A calmer way to get more done</span>
          <h1>Find your focus.<br /><span>Keep your people.</span></h1>
          <p>One shared timer, one focused room, and a little momentum every day. StudyRoom turns solitary effort into shared progress.</p>
          <div className="hero-benefits">
            <span><CheckCircle2 size={17} aria-hidden="true" />Server-synced focus sessions</span>
            <span><CheckCircle2 size={17} aria-hidden="true" />Live rooms and study chat</span>
            <span><CheckCircle2 size={17} aria-hidden="true" />Progress you can actually see</span>
          </div>
        </div>
        <FocusOrb />
        <div className="project-signature">
          <span className="signature-avatar">TY</span>
          <div><strong>Tushant Yadav</strong><span>Project ID · 2501730294</span></div>
          <span className="signature-line" />
          <small>Built with the MERN stack</small>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-brand"><Logo /><ThemePicker compact /></div>
        <div className="auth-theme-desktop"><ThemePicker compact /></div>
        <div className="auth-form-wrap glass-card">
          <div className="auth-form-heading">
            <span className="auth-kicker"><Fingerprint size={17} aria-hidden="true" />Your study space awaits</span>
            <h2>{mode === 'login' ? 'Welcome back.' : 'Make room for focus.'}</h2>
            <p>{mode === 'login' ? 'Sign in with your project ID to rejoin your rooms.' : 'Create your profile and start your first focused session.'}</p>
          </div>

          <AuthTabs mode={mode} onChange={changeMode} />

          <form className="auth-form" onSubmit={submit} noValidate>
            <div id="auth-panel" role="tabpanel" aria-labelledby={mode === 'login' ? 'login-tab' : 'register-tab'}>
              {mode === 'register' ? (
                <Input label="Full name" icon={UserRound} value={registerForm.name} onChange={(event) => setRegisterForm((current) => ({ ...current, name: event.target.value }))} placeholder="Tushant Yadav" autoComplete="name" required maxLength={50} />
              ) : null}
              <Input
                label="Project ID"
                icon={Fingerprint}
                value={mode === 'login' ? loginForm.projectId : registerForm.projectId}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, '').slice(0, 10);
                  if (mode === 'login') setLoginForm((current) => ({ ...current, projectId: value }));
                  else setRegisterForm((current) => ({ ...current, projectId: value }));
                }}
                placeholder="2501730294"
                inputMode="numeric"
                autoComplete="username"
                required
                hint="Your unique 10-digit capstone project ID."
              />
              <div className="password-field">
                <Input
                  label="Password"
                  icon={LockKeyhole}
                  type={showPassword ? 'text' : 'password'}
                  value={mode === 'login' ? loginForm.password : registerForm.password}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (mode === 'login') setLoginForm((current) => ({ ...current, password: value }));
                    else setRegisterForm((current) => ({ ...current, password: value }));
                  }}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} title={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
              {mode === 'register' ? (
                <fieldset className="color-fieldset auth-color-fieldset">
                  <legend>Pick your presence color</legend>
                  <div className="profile-colors">
                    {Object.values(palettes).map((palette) => (
                      <button type="button" key={palette.name} className={`profile-color ${registerForm.color === palette.accent ? 'is-active' : ''}`} style={{ '--swatch': palette.accent }} onClick={() => setRegisterForm((current) => ({ ...current, color: palette.accent }))} aria-label={`${palette.name} profile color`} aria-pressed={registerForm.color === palette.accent} />
                    ))}
                  </div>
                </fieldset>
              ) : null}
            </div>
            {error ? <div className="form-error auth-form-error" role="alert">{error}</div> : null}
            <Button type="submit" size="lg" loading={submitting} className="auth-submit">
              {mode === 'login' ? 'Enter StudyRoom' : 'Create my account'}<ArrowRight size={18} aria-hidden="true" />
            </Button>
          </form>

          {mode === 'login' ? (
            <div className="demo-hints">
              <span className="demo-hints-title">Explore with a project ID</span>
              <button type="button" onClick={() => useDemoId('2501730294')}><span className="demo-avatar">TY</span><span><strong>Project owner</strong><small>2501730294</small></span><ArrowRight size={15} aria-hidden="true" /></button>
              <button type="button" onClick={() => useDemoId('2501730001')}><span className="demo-avatar demo-avatar-alt">DL</span><span><strong>Demo Learner</strong><small>2501730001</small></span><ArrowRight size={15} aria-hidden="true" /></button>
              <p>{import.meta.env.DEV ? 'Demo password: StudyRoom@2026 · selecting an ID fills the local demo login.' : 'Select an ID to fill the form. Use the password provided by your project administrator.'}</p>
            </div>
          ) : (
            <p className="auth-terms"><LockKeyhole size={14} aria-hidden="true" />Your password is securely hashed by the server. Refresh tokens stay in an HttpOnly cookie.</p>
          )}
        </div>
        <footer className="auth-footer"><span>StudyRoom · MERN Capstone · Project 15</span><span>Tushant Yadav · 2501730294</span></footer>
      </section>
    </main>
  );
}
