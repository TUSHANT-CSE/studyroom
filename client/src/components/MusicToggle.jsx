import { LoaderCircle, Music2 } from 'lucide-react';
import { useFocusTools } from '../context/FocusToolsContext';
import { PIANO_MOODS } from '../hooks/usePianoMusic';

export function MusicToggle({ compact = false }) {
  const { music } = useFocusTools();
  const mood = PIANO_MOODS[music.mood];
  const label = music.playing ? 'Music on' : 'Focus music';

  return (
    <button
      type="button"
      className={`music-toggle ${music.playing ? 'is-playing' : ''} ${compact ? 'is-compact' : ''}`}
      onClick={music.toggle}
      aria-pressed={music.playing}
      aria-busy={music.busy || undefined}
      aria-label={music.playing ? 'Turn off focus music' : 'Turn on focus music'}
      title={`${mood.label} piano · ${music.volume}% volume`}
      disabled={!music.supported || music.busy}
    >
      <span className="music-toggle-icon" aria-hidden="true">
        {music.busy ? <LoaderCircle className="spin" size={17} /> : <Music2 size={17} />}
      </span>
      <span className="music-toggle-label">{compact && music.playing ? 'On' : label}</span>
      <span className="music-equalizer" aria-hidden="true"><i /><i /><i /></span>
    </button>
  );
}
