import { forwardRef, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Layers3,
  LoaderCircle,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { initials } from '../utils/format';

export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}) {
  const isButton = Component === 'button';
  return (
    <Component
      type={isButton ? type : undefined}
      className={`button button-${variant} button-${size} ${className}`.trim()}
      disabled={isButton ? disabled || loading : undefined}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle className="spin" size={17} aria-hidden="true" /> : null}
      <span>{children}</span>
    </Component>
  );
}

export const Input = forwardRef(function Input({
  label,
  hint,
  error,
  icon: Icon,
  className = '',
  id,
  required,
  ...props
}, ref) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const describedBy = [hint ? `${inputId}-hint` : null, error ? `${inputId}-error` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${className}`.trim()}>
      {label ? <label htmlFor={inputId}>{label}{required ? <span className="required-mark" aria-hidden="true"> *</span> : null}</label> : null}
      <div className={`input-shell ${error ? 'has-error' : ''} ${Icon ? 'has-icon' : ''}`}>
        {Icon ? <Icon size={18} aria-hidden="true" /> : null}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error || undefined}
          aria-describedby={describedBy}
          {...props}
        />
      </div>
      {hint && !error ? <p className="field-hint" id={`${inputId}-hint`}>{hint}</p> : null}
      {error ? <p className="field-error" id={`${inputId}-error`}><AlertCircle size={14} aria-hidden="true" />{error}</p> : null}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea({ label, hint, error, className = '', id, required, ...props }, ref) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <div className={`field ${className}`.trim()}>
      {label ? <label htmlFor={inputId}>{label}{required ? <span className="required-mark" aria-hidden="true"> *</span> : null}</label> : null}
      <div className={`input-shell ${error ? 'has-error' : ''}`}>
        <textarea ref={ref} id={inputId} required={required} aria-invalid={error || undefined} {...props} />
      </div>
      {hint && !error ? <p className="field-hint">{hint}</p> : null}
      {error ? <p className="field-error"><AlertCircle size={14} aria-hidden="true" />{error}</p> : null}
    </div>
  );
});

export const Select = forwardRef(function Select({ label, hint, className = '', id, children, ...props }, ref) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <div className={`field ${className}`.trim()}>
      {label ? <label htmlFor={inputId}>{label}</label> : null}
      <div className="input-shell select-shell">
        <select ref={ref} id={inputId} {...props}>{children}</select>
      </div>
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
});

export function Spinner({ size = 22, label = 'Loading' }) {
  return <span className="spinner-wrap" role="status"><LoaderCircle className="spin" size={size} aria-hidden="true" /><span className="sr-only">{label}</span></span>;
}

export function Skeleton({ className = '', style }) {
  return <span className={`skeleton ${className}`.trim()} style={style} aria-hidden="true" />;
}

export function Logo({ compact = false, className = '' }) {
  return (
    <span className={`logo ${compact ? 'logo-compact' : ''} ${className}`.trim()} aria-label="StudyRoom">
      <span className="logo-mark"><Layers3 size={22} strokeWidth={1.8} aria-hidden="true" /></span>
      {!compact ? <span className="logo-type">Study<span>Room</span></span> : null}
    </span>
  );
}

export function Avatar({ user, name, color, size = 'md', online = false, className = '' }) {
  const displayName = user?.name || name || 'StudyRoom member';
  const avatarColor = user?.color || color || '#a78bfa';
  return (
    <span
      className={`avatar avatar-${size} ${online ? 'is-online' : ''} ${className}`.trim()}
      style={{ '--avatar-color': avatarColor }}
      title={displayName}
      aria-label={displayName}
    >
      <span aria-hidden="true">{initials(displayName)}</span>
      {online ? <span className="presence-dot" aria-hidden="true" /> : null}
    </span>
  );
}

export function AvatarStack({ users = [], limit = 4, size = 'sm' }) {
  const visible = users.slice(0, limit);
  const extra = users.length - visible.length;
  return (
    <span className="avatar-stack" aria-label={`${users.length} members`}>
      {visible.map((user, index) => <Avatar key={user._id || user.id || index} user={typeof user === 'string' ? { name: 'Member' } : user} size={size} />)}
      {extra > 0 ? <span className={`avatar avatar-${size} avatar-extra`}>+{extra}</span> : null}
    </span>
  );
}

export function EmptyState({ icon: Icon = Layers3, title, description, action, className = '' }) {
  return (
    <div className={`empty-state ${className}`.trim()}>
      <span className="empty-icon"><Icon size={28} strokeWidth={1.6} aria-hidden="true" /></span>
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'We could not load this', description = 'Check your connection and try again.', onRetry }) {
  return (
    <div className="error-state" role="alert">
      <span className="error-state-icon"><AlertTriangle size={26} aria-hidden="true" /></span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}><RefreshCw size={15} aria-hidden="true" />Try again</Button> : null}
    </div>
  );
}

export function StatCard({ label, value, detail, icon: Icon, tone = 'accent', loading = false, className = '' }) {
  return (
    <article className={`stat-card stat-${tone} ${className}`.trim()}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon ? <span className="stat-icon"><Icon size={18} aria-hidden="true" /></span> : null}
      </div>
      {loading ? <Skeleton className="stat-value-skeleton" /> : <strong className="stat-value">{value}</strong>}
      {detail ? <p className="stat-detail">{detail}</p> : loading ? <Skeleton className="stat-detail-skeleton" /> : null}
    </article>
  );
}

export function ThemePicker({ compact = false, className = '' }) {
  const { theme, resolvedTheme, accent, palettes, setTheme, setAccent } = useTheme();
  const themes = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];
  return (
    <div className={`theme-picker ${compact ? 'theme-picker-compact' : ''} ${className}`.trim()} aria-label="Appearance settings">
      <div className="theme-picker-heading">
        <span>Appearance</span>
        {!compact ? <small>{resolvedTheme} mode</small> : null}
      </div>
      <div className="theme-mode-switch" role="group" aria-label="Color theme">
        {themes.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className={theme === value ? 'is-active' : ''}
            aria-pressed={theme === value}
            aria-label={`${label} theme`}
            title={`${label} theme`}
            onClick={() => setTheme(value)}
          >
            <Icon size={15} aria-hidden="true" />
            {!compact ? <span>{label}</span> : null}
          </button>
        ))}
      </div>
      <div className="palette-row" role="group" aria-label="Accent palette">
        {!compact ? <span className="palette-label">Accent</span> : null}
        {Object.entries(palettes).map(([key, palette]) => (
          <button
            key={key}
            type="button"
            className={`palette-swatch ${accent === key ? 'is-active' : ''}`}
            style={{ '--swatch-a': palette.accent, '--swatch-b': palette.accent2 }}
            aria-label={`${palette.name} accent`}
            aria-pressed={accent === key}
            title={`${palette.name} accent`}
            onClick={() => setAccent(key)}
          >
            {accent === key ? <Check size={13} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, description, children, size = 'md', className = '' }) {
  const panelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const focusable = () => Array.from(panel?.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || []);
    const initial = focusable()[0];
    const timer = setTimeout(() => (initial || panel)?.focus(), 20);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        ref={panelRef}
        className={`modal-panel modal-${size} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <header className="modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description ? <p id={descriptionId}>{description}</p> : null}
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog" title="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

export function OnlineDot({ connected, label }) {
  return <span className={`connection-pill ${connected ? 'is-connected' : ''}`}><span className="presence-dot" aria-hidden="true" />{label}</span>;
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function InlineLink({ children, ...props }) {
  return <button type="button" className="inline-link" {...props}>{children}<ArrowUpRight size={14} aria-hidden="true" /></button>;
}
