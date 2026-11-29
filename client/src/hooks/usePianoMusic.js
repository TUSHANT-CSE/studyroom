import { useCallback, useEffect, useRef, useState } from 'react';

const VOLUME_KEY = 'studyroom:piano-volume';
const MOOD_KEY = 'studyroom:piano-mood';
const MAX_GAIN = 0.36;

export const PIANO_MOODS = {
  midnight: {
    label: 'Midnight',
    detail: 'Slow, deep keys',
    bpm: 64,
    chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    melody: [72, 76, 79, 83, 81, 79, 76, 74],
  },
  cloud: {
    label: 'Cloud',
    detail: 'Airy and unhurried',
    bpm: 72,
    chords: [[50, 57, 62, 65], [47, 54, 59, 62], [45, 52, 57, 60], [41, 48, 53, 57]],
    melody: [74, 77, 81, 84, 82, 79, 77, 76],
  },
  sunrise: {
    label: 'Sunrise',
    detail: 'Warm, gentle motion',
    bpm: 84,
    chords: [[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 61], [41, 48, 53, 57]],
    melody: [72, 76, 79, 84, 83, 79, 76, 74],
  },
};

function readStored(key, fallback) {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function storeValue(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    return;
  }
}

function midiFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function createPianoVoice(context, note, startsAt, duration, velocity, destination) {
  const frequency = midiFrequency(note);
  const envelope = context.createGain();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(5600, frequency * 9), startsAt);
  filter.frequency.exponentialRampToValueAtTime(Math.max(900, frequency * 3), startsAt + duration);
  filter.Q.value = 0.45;
  envelope.connect(filter);
  filter.connect(destination);

  [1, 2, 3].forEach((partial, index) => {
    const oscillator = context.createOscillator();
    const partialGain = context.createGain();
    oscillator.type = index === 0 ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency * partial;
    oscillator.detune.value = index === 2 ? 3 : 0;
    partialGain.gain.value = [0.72, 0.18, 0.055][index];
    oscillator.connect(partialGain);
    partialGain.connect(envelope);
    oscillator.start(startsAt);
    oscillator.stop(startsAt + duration + 0.08);
  });

  const peak = Math.max(0.0002, 0.15 * velocity);
  envelope.gain.setValueAtTime(0.0001, startsAt);
  envelope.gain.exponentialRampToValueAtTime(peak, startsAt + 0.012);
  envelope.gain.exponentialRampToValueAtTime(peak * 0.42, startsAt + 0.32);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startsAt + duration);
}

function createAudioGraph(context, volume) {
  const master = context.createGain();
  const tone = context.createBiquadFilter();
  const compressor = context.createDynamicsCompressor();
  const delay = context.createDelay(1);
  const feedback = context.createGain();
  const wet = context.createGain();

  master.gain.value = volume * MAX_GAIN;
  tone.type = 'lowpass';
  tone.frequency.value = 4600;
  tone.Q.value = 0.35;
  compressor.threshold.value = -20;
  compressor.knee.value = 18;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.3;
  delay.delayTime.value = 0.31;
  feedback.gain.value = 0.16;
  wet.gain.value = 0.17;

  master.connect(tone);
  tone.connect(compressor);
  tone.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(compressor);
  compressor.connect(context.destination);

  return { master, tone, compressor, delay, feedback, wet };
}

function disconnectGraph(graph) {
  Object.values(graph).forEach((node) => {
    try {
      node.disconnect?.();
    } catch {
      return;
    }
  });
}

export function usePianoMusic() {
  const [volume, setVolumeState] = useState(() => {
    const stored = Number(readStored(VOLUME_KEY, '32'));
    return Number.isFinite(stored) ? Math.min(100, Math.max(0, stored)) : 32;
  });
  const [mood, setMood] = useState(() => {
    const stored = readStored(MOOD_KEY, 'midnight');
    return Object.hasOwn(PIANO_MOODS, stored) ? stored : 'midnight';
  });
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const contextRef = useRef(null);
  const cleanupTimerRef = useRef(null);
  const busyRef = useRef(false);
  const volumeRef = useRef(volume);
  const moodRef = useRef(mood);

  const clearCleanupTimer = useCallback(() => {
    if (cleanupTimerRef.current) window.clearTimeout(cleanupTimerRef.current);
    cleanupTimerRef.current = null;
  }, []);

  const start = useCallback(async () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setError('This browser does not support Web Audio. Try a current version of Chrome, Edge, Firefox, or Safari.');
      return;
    }
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    clearCleanupTimer();

    try {
      const context = contextRef.current || new AudioContextClass();
      contextRef.current = context;
      await context.resume();
      if (audioRef.current) {
        window.clearInterval(audioRef.current.timer);
        disconnectGraph(audioRef.current.graph);
      }
      const graph = createAudioGraph(context, volumeRef.current);
      const audio = {
        context,
        graph,
        timer: null,
        nextNoteTime: context.currentTime + 0.08,
        step: 0,
        mood: moodRef.current,
      };

      const schedule = () => {
        const settings = PIANO_MOODS[audio.mood];
        const stepDuration = 60 / settings.bpm / 2;
        while (audio.nextNoteTime < context.currentTime + 0.35) {
          const step = audio.step;
          const chord = settings.chords[Math.floor(step / 16) % settings.chords.length];
          if (step % 16 === 0) {
            createPianoVoice(context, chord[0] - 12, audio.nextNoteTime, 4.2, 0.62, graph.master);
            chord.slice(1).forEach((note, index) => {
              createPianoVoice(context, note, audio.nextNoteTime + 0.045 + index * 0.055, 3.8, 0.42, graph.master);
            });
          }
          if (step % 8 === 4) {
            createPianoVoice(context, chord[2], audio.nextNoteTime, 2.8, 0.28, graph.master);
          }
          if (step % 2 === 0 && Math.random() > 0.22) {
            const melodyIndex = (Math.floor(step / 2) + Math.floor(Math.random() * 3)) % settings.melody.length;
            createPianoVoice(context, settings.melody[melodyIndex], audio.nextNoteTime + 0.02, 2.6, 0.34 + Math.random() * 0.12, graph.master);
          }
          audio.nextNoteTime += stepDuration;
          audio.step += 1;
        }
      };

      schedule();
      audio.timer = window.setInterval(schedule, 90);
      audioRef.current = audio;
      setPlaying(true);
    } catch {
      if (audioRef.current) {
        window.clearInterval(audioRef.current.timer);
        disconnectGraph(audioRef.current.graph);
        audioRef.current = null;
      }
      setPlaying(false);
      setError('The piano could not start. Check your browser audio permissions and try again.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [clearCleanupTimer]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    setPlaying(false);
    if (!audio) return;
    window.clearInterval(audio.timer);
    audioRef.current = null;
    const now = audio.context.currentTime;
    audio.graph.master.gain.cancelScheduledValues(now);
    audio.graph.master.gain.setTargetAtTime(0.0001, now, 0.07);
    cleanupTimerRef.current = window.setTimeout(() => disconnectGraph(audio.graph), 450);
  }, []);

  const toggle = useCallback(() => {
    if (playing) stop();
    else void start();
  }, [playing, start, stop]);

  const setVolume = useCallback((next) => {
    const value = Math.min(100, Math.max(0, Number(next) || 0));
    volumeRef.current = value;
    setVolumeState(value);
    storeValue(VOLUME_KEY, value);
    const audio = audioRef.current;
    if (audio) audio.graph.master.gain.setTargetAtTime(value * MAX_GAIN, audio.context.currentTime, 0.08);
  }, []);

  const selectMood = useCallback((next) => {
    if (!Object.hasOwn(PIANO_MOODS, next)) return;
    moodRef.current = next;
    setMood(next);
    storeValue(MOOD_KEY, next);
    const audio = audioRef.current;
    if (audio) {
      audio.mood = next;
      audio.step = 0;
      audio.nextNoteTime = audio.context.currentTime + 0.08;
    }
  }, []);

  useEffect(() => {
    volumeRef.current = volume;
    moodRef.current = mood;
  }, [volume, mood]);

  useEffect(() => {
    busyRef.current = false;
    return () => {
      busyRef.current = true;
      clearCleanupTimer();
      const audio = audioRef.current;
      if (audio) {
        window.clearInterval(audio.timer);
        disconnectGraph(audio.graph);
        audioRef.current = null;
      }
      const context = contextRef.current;
      contextRef.current = null;
      if (context && context.state !== 'closed') void context.close().catch(() => {});
    };
  }, [clearCleanupTimer]);

  return {
    volume,
    mood,
    playing,
    busy,
    error,
    supported: Boolean(window.AudioContext || window.webkitAudioContext),
    toggle,
    stop,
    setVolume,
    selectMood,
  };
}
