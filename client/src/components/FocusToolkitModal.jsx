import { useState } from 'react';
import {
  Activity,
  Check,
  CloudRain,
  Focus,
  Keyboard,
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  Play,
  Vibrate,
  Volume2,
  Waves,
} from 'lucide-react';
import { Button, Modal } from './ui';
import { useFocusTools } from '../context/FocusToolsContext';
import { PIANO_MOODS } from '../hooks/usePianoMusic';

const soundscapes = [
  { id: 'rain', label: 'Soft rain', detail: 'Filtered rainfall', icon: CloudRain },
  { id: 'brown', label: 'Brown noise', detail: 'Deep, steady texture', icon: Waves },
  { id: 'hum', label: 'Soft hum', detail: 'Warm low-frequency tone', icon: Activity },
];

export function FocusToolkitModal({
  open,
  onClose,
  sound,
  focusMode,
  onToggleFocus,
  fullscreen,
  fullscreenSupported,
  onToggleFullscreen,
}) {
  const selectedSound = soundscapes.find((item) => item.id === sound.selected) || soundscapes[0];
  const { music, haptics } = useFocusTools();
  const selectedMood = PIANO_MOODS[music.mood];
  const [pulseMessage, setPulseMessage] = useState('');

  const testPulse = () => {
    const sent = haptics.test();
    setPulseMessage(sent ? 'Test pulse sent to this device.' : 'No pulse was felt. Your timer still shows every focus moment visually.');
  };

  return (
    <Modal open={open} onClose={onClose} title="Focus toolkit" description="Shape a calmer room around your shared timer." size="md" className="focus-toolkit-modal">
      <section className="toolkit-section" aria-labelledby="soundscape-title">
        <div className="toolkit-section-heading">
          <div><span className="panel-kicker"><Volume2 size={14} aria-hidden="true" />Ambient sound</span><h3 id="soundscape-title">Choose your focus texture</h3></div>
          <span className="local-badge"><span className="presence-dot" aria-hidden="true" />Local audio</span>
        </div>
        <div className="soundscape-grid" role="group" aria-label="Ambient soundscape">
          {soundscapes.map(({ id, label, detail, icon: Icon }) => (
            <button key={id} type="button" className={sound.selected === id ? 'is-active' : ''} aria-pressed={sound.selected === id} onClick={() => sound.selectSound(id)} disabled={!sound.supported}>
              <span className="soundscape-icon"><Icon size={21} aria-hidden="true" /></span>
              <strong>{label}</strong>
              <small>{detail}</small>
              {sound.selected === id ? <Check className="soundscape-check" size={15} aria-label="Selected" /> : null}
            </button>
          ))}
        </div>
        <div className="soundscape-player">
          <Button variant={sound.playing ? 'secondary' : 'primary'} onClick={sound.toggle} loading={sound.busy} disabled={!sound.supported} aria-label={sound.playing ? 'Pause ambient sound' : 'Play ambient sound'}>
            {sound.playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            {sound.playing ? 'Pause' : 'Play'} {selectedSound.label.toLowerCase()}
          </Button>
          <label htmlFor="soundscape-volume"><span>Volume</span><strong>{sound.volume}%</strong></label>
          <input id="soundscape-volume" type="range" min="0" max="100" step="5" value={sound.volume} onChange={(event) => sound.setVolume(event.target.value)} aria-valuetext={`${sound.volume} percent`} />
        </div>
        {sound.error ? <p className="form-error" role="alert">{sound.error}</p> : null}
        <p className="toolkit-note">Generated in your browser with Web Audio. No downloads, streaming, or tracking. Sound keeps playing when this panel closes.</p>
      </section>

      <div className="toolkit-divider" />

      <section className="toolkit-section" aria-labelledby="piano-title">
        <div className="toolkit-section-heading">
          <div><span className="panel-kicker"><Music2 size={14} aria-hidden="true" />Focus music</span><h3 id="piano-title">A softer soundtrack</h3></div>
          <span className="local-badge"><span className="presence-dot" aria-hidden="true" />Generated live</span>
        </div>
        <div className="piano-mood-grid" role="group" aria-label="Piano mood">
          {Object.entries(PIANO_MOODS).map(([id, mood]) => (
            <button key={id} type="button" className={music.mood === id ? 'is-active' : ''} aria-pressed={music.mood === id} onClick={() => music.selectMood(id)}>
              <span className="piano-mood-icon" aria-hidden="true"><i /><i /><i /></span>
              <strong>{mood.label}</strong>
              <small>{mood.detail}</small>
              {music.mood === id ? <Check size={14} className="soundscape-check" aria-label="Selected" /> : null}
            </button>
          ))}
        </div>
        <div className="piano-player">
          <Button variant={music.playing ? 'secondary' : 'primary'} onClick={music.toggle} loading={music.busy} disabled={!music.supported} aria-label={music.playing ? 'Pause focus music' : 'Play focus music'}>
            {music.playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            {music.playing ? 'Pause' : 'Play'} {selectedMood.label.toLowerCase()}
          </Button>
          <label htmlFor="piano-volume"><span>Music volume</span><strong>{music.volume}%</strong></label>
          <input id="piano-volume" type="range" min="0" max="100" step="1" value={music.volume} onChange={(event) => music.setVolume(event.target.value)} aria-valuetext={`${music.volume} percent`} />
        </div>
        {music.error ? <p className="form-error" role="alert">{music.error}</p> : null}
        <p className="toolkit-note">Original piano patterns are synthesized in your browser. The header music button works across every page and never autoplays after a reload.</p>
      </section>

      <div className="toolkit-divider" />

      <section className="toolkit-section" aria-labelledby="room-mode-title">
        <div className="toolkit-section-heading"><div><span className="panel-kicker"><Focus size={14} aria-hidden="true" />Room mode</span><h3 id="room-mode-title">Make space for deep work</h3></div></div>
        <div className="toolkit-mode-grid">
          <button type="button" className={focusMode ? 'is-active' : ''} aria-pressed={focusMode} onClick={onToggleFocus}>
            <span className="toolkit-mode-icon"><Focus size={21} aria-hidden="true" /></span>
            <span><strong>Focus mode</strong><small>{focusMode ? 'Distractions hidden' : 'Hide chat and community panels'}</small></span>
            <kbd>F</kbd>
          </button>
          <button type="button" className={fullscreen ? 'is-active' : ''} aria-pressed={fullscreen} onClick={onToggleFullscreen} disabled={!fullscreenSupported}>
            <span className="toolkit-mode-icon">{fullscreen ? <Minimize2 size={21} aria-hidden="true" /> : <Maximize2 size={21} aria-hidden="true" />}</span>
            <span><strong>{fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}</strong><small>{fullscreenSupported ? 'Give the timer the whole screen' : 'Fullscreen is unavailable in this browser'}</small></span>
            <kbd>⇧ F</kbd>
          </button>
        </div>
      </section>

      <div className="toolkit-divider" />

      <section className="toolkit-section" aria-labelledby="haptics-title">
        <div className="toolkit-section-heading">
          <div><span className="panel-kicker"><Vibrate size={14} aria-hidden="true" />Haptic feedback</span><h3 id="haptics-title">Feel the focus moments</h3></div>
          <span className="local-badge"><span className="presence-dot" aria-hidden="true" />Opt in</span>
        </div>
        <div className="haptic-panel">
          <label className="haptic-switch-row">
            <span className="haptic-switch-copy"><strong>Haptic feedback</strong><small>{haptics.enabled ? 'Gentle pulses for timer moments' : 'Off by default for comfort'}</small></span>
            <span className="switch-control">
              <input type="checkbox" checked={haptics.enabled} onChange={(event) => haptics.setEnabled(event.target.checked)} disabled={!haptics.supported} aria-label="Enable haptic feedback" />
              <span className="switch-track" aria-hidden="true"><span /></span>
            </span>
          </label>
          <div className="haptic-sensitivity">
            <span>Sensitivity</span>
            <div className="sensitivity-control" role="group" aria-label="Haptic sensitivity">
              {['low', 'medium', 'high'].map((level) => (
                <button key={level} type="button" className={haptics.level === level ? 'is-active' : ''} aria-pressed={haptics.level === level} onClick={() => haptics.setLevel(level)} disabled={!haptics.supported || !haptics.enabled}>{level}</button>
              ))}
            </div>
          </div>
          <div className="haptic-actions">
            <Button variant="secondary" size="sm" onClick={testPulse} disabled={!haptics.supported || !haptics.enabled}><Vibrate size={15} aria-hidden="true" />Test pulse</Button>
            {pulseMessage ? <p role="status">{pulseMessage}</p> : <p>{haptics.supported ? 'Vibration support detected. Pulses stay on this device.' : 'Vibration is unavailable here. Try Android Chrome; desktop and iOS Safari do not expose it.'}</p>}
          </div>
        </div>
      </section>

      <div className="toolkit-divider" />

      <section className="toolkit-section shortcut-section" aria-labelledby="shortcuts-title">
        <div className="toolkit-section-heading"><div><span className="panel-kicker"><Keyboard size={14} aria-hidden="true" />Power controls</span><h3 id="shortcuts-title">Keyboard shortcuts</h3></div></div>
        <div className="shortcut-grid">
          <span>Toggle focus mode<kbd>F</kbd></span>
          <span>Sound on / off<kbd>Space</kbd></span>
          <span>Music on / off<kbd>B</kbd></span>
          <span>Open room chat<kbd>C</kbd></span>
          <span>Show people<kbd>P</kbd></span>
          <span>Show rankings<kbd>R</kbd></span>
          <span>Fullscreen<kbd>⇧ F</kbd></span>
          <span>Open this toolkit<kbd>?</kbd></span>
          <span>Close a dialog<kbd>Esc</kbd></span>
        </div>
      </section>
    </Modal>
  );
}
