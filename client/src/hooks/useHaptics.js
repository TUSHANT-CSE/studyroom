import { useCallback, useState } from 'react';

const ENABLED_KEY = 'studyroom:haptics-enabled';
const LEVEL_KEY = 'studyroom:haptics-level';

const LEVEL_PATTERNS = {
  low: [8],
  medium: [16],
  high: [28],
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

export function useHaptics() {
  const supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const [enabled, setEnabledState] = useState(() => readStored(ENABLED_KEY, 'false') === 'true');
  const [level, setLevelState] = useState(() => {
    const stored = readStored(LEVEL_KEY, 'medium');
    return Object.hasOwn(LEVEL_PATTERNS, stored) ? stored : 'medium';
  });

  const pulse = useCallback((kind = 'tap') => {
    if (!enabled || !supported) return false;
    let pattern = LEVEL_PATTERNS[level];
    if (kind === 'start') pattern = level === 'low' ? [10, 35, 10] : level === 'high' ? [22, 45, 22] : [14, 40, 14];
    if (kind === 'complete') pattern = level === 'low' ? [18, 45, 18] : level === 'high' ? [35, 55, 35, 55, 55] : [24, 50, 24, 50, 40];
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }, [enabled, level, supported]);

  const setEnabled = useCallback((next) => {
    const value = Boolean(next);
    setEnabledState(value);
    storeValue(ENABLED_KEY, value);
    if (value && supported) {
      try {
        navigator.vibrate(LEVEL_PATTERNS[level]);
      } catch {
        return;
      }
    }
  }, [level, supported]);

  const setLevel = useCallback((next) => {
    if (!Object.hasOwn(LEVEL_PATTERNS, next)) return;
    setLevelState(next);
    storeValue(LEVEL_KEY, next);
    if (enabled && supported) {
      try {
        navigator.vibrate(LEVEL_PATTERNS[next]);
      } catch {
        return;
      }
    }
  }, [enabled, supported]);

  return {
    enabled,
    level,
    supported,
    pulse,
    setEnabled,
    setLevel,
    test: () => pulse('tap'),
  };
}
