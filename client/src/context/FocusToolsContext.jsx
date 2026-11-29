import { createContext, useContext, useMemo } from 'react';
import { useHaptics } from '../hooks/useHaptics';
import { usePianoMusic } from '../hooks/usePianoMusic';

const FocusToolsContext = createContext(null);

export function FocusToolsProvider({ children }) {
  const music = usePianoMusic();
  const haptics = useHaptics();
  const value = useMemo(() => ({ music, haptics }), [music, haptics]);
  return <FocusToolsContext.Provider value={value}>{children}</FocusToolsContext.Provider>;
}

export function useFocusTools() {
  const value = useContext(FocusToolsContext);
  if (!value) throw new Error('useFocusTools must be used inside FocusToolsProvider.');
  return value;
}
