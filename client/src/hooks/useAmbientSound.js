import { useCallback, useEffect, useRef, useState } from 'react';

const SOUND_KEY = 'studyroom:ambient-sound';
const VOLUME_KEY = 'studyroom:ambient-volume';
const MAX_GAIN = 0.42;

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

function createNoiseBuffer(context, brown = false) {
  const length = context.sampleRate * 3;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const channel = buffer.getChannelData(0);
  let last = 0;
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1;
    last = brown ? (last + 0.02 * white) / 1.02 : white;
    channel[index] = brown ? last * 3.5 : last;
  }
  return buffer;
}

export function useAmbientSound() {
  const [selected, setSelected] = useState(() => {
    const stored = readStored(SOUND_KEY, 'rain');
    return ['rain', 'brown', 'hum'].includes(stored) ? stored : 'rain';
  });
  const [volume, setVolumeState] = useState(() => {
    const stored = Number(readStored(VOLUME_KEY, '35'));
    return Number.isFinite(stored) ? Math.min(100, Math.max(0, stored)) : 35;
  });
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const volumeRef = useRef(volume);

  const stopGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.nodes.forEach((node) => {
      try {
        node.stop?.();
      } catch {
        return;
      }
      node.disconnect?.();
    });
    audio.master.disconnect?.();
    audioRef.current = null;
  }, []);

  const start = useCallback(async (type = selected) => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setError('This browser does not support Web Audio. Try a current version of Chrome, Edge, Firefox, or Safari.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const context = audioRef.current?.context || new AudioContextClass();
      await context.resume();
      stopGraph();
      const master = context.createGain();
      master.gain.value = (volumeRef.current / 100) * MAX_GAIN;
      master.connect(context.destination);
      const nodes = [];

      if (type === 'rain' || type === 'brown') {
        const source = context.createBufferSource();
        source.buffer = createNoiseBuffer(context, type === 'brown');
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = type === 'rain' ? 4200 : 850;
        filter.Q.value = type === 'rain' ? 0.35 : 0.7;
        const textureGain = context.createGain();
        textureGain.gain.value = type === 'rain' ? 0.34 : 0.72;
        source.connect(filter).connect(textureGain).connect(master);
        nodes.push(source);
        if (type === 'rain') {
          const highpass = context.createBiquadFilter();
          highpass.type = 'highpass';
          highpass.frequency.value = 280;
          source.disconnect();
          source.connect(highpass).connect(filter);
          nodes.push(highpass);
        }
        source.start();
      } else {
        const voiceGain = context.createGain();
        voiceGain.gain.value = 0.22;
        voiceGain.connect(master);
        nodes.push(voiceGain);
        [110, 165].forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          oscillator.type = 'sine';
          oscillator.frequency.value = frequency;
          const oscillatorGain = context.createGain();
          oscillatorGain.gain.value = index === 0 ? 0.65 : 0.22;
          oscillator.connect(oscillatorGain).connect(voiceGain);
          oscillator.start();
          nodes.push(oscillator, oscillatorGain);
        });
        const lfo = context.createOscillator();
        const lfoGain = context.createGain();
        lfo.frequency.value = 0.08;
        lfoGain.gain.value = 0.035;
        lfo.connect(lfoGain).connect(voiceGain.gain);
        lfo.start();
        nodes.push(lfo, lfoGain);
      }

      audioRef.current = { context, master, nodes };
      setPlaying(true);
    } catch {
      stopGraph();
      setPlaying(false);
      setError('The soundscape could not start. Check your browser audio permissions and try again.');
    } finally {
      setBusy(false);
    }
  }, [selected, stopGraph]);

  const stop = useCallback(() => {
    stopGraph();
    setPlaying(false);
  }, [stopGraph]);

  const toggle = useCallback(() => {
    if (playing) stop();
    else void start(selected);
  }, [playing, selected, start, stop]);

  const selectSound = useCallback((type) => {
    if (!['rain', 'brown', 'hum'].includes(type)) return;
    setSelected(type);
    storeValue(SOUND_KEY, type);
    if (playing) void start(type);
  }, [playing, start]);

  const setVolume = useCallback((next) => {
    const value = Math.min(100, Math.max(0, Number(next) || 0));
    setVolumeState(value);
    volumeRef.current = value;
    storeValue(VOLUME_KEY, value);
  }, []);

  useEffect(() => {
    volumeRef.current = volume;
    const audio = audioRef.current;
    if (audio) audio.master.gain.setTargetAtTime((volume / 100) * MAX_GAIN, audio.context.currentTime, 0.08);
  }, [volume]);

  useEffect(() => () => {
    const context = audioRef.current?.context;
    stopGraph();
    if (context && context.state !== 'closed') void context.close().catch(() => {});
  }, [stopGraph]);

  return {
    selected,
    volume,
    playing,
    busy,
    error,
    supported: Boolean(window.AudioContext || window.webkitAudioContext),
    toggle,
    stop,
    selectSound,
    setVolume,
  };
}
