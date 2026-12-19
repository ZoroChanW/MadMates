import React, { createContext, useContext, useMemo } from 'react';
import { Vibration } from 'react-native';
import { useAudioPlayer } from 'expo-audio';

type Player = ReturnType<typeof useAudioPlayer>;

export type Sfx = {
  tap: () => void;
  correct: () => void;
  wrong: () => void;
  buzz: (pattern?: number | number[]) => void;
};

const noop = () => {};
const SfxContext = createContext<Sfx>({ tap: noop, correct: noop, wrong: noop, buzz: noop });

export const useSfx = () => useContext(SfxContext);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const tapP = useAudioPlayer(require('../assets/sfx/tap.wav'));
  const correctP = useAudioPlayer(require('../assets/sfx/correct.wav'));
  const wrongP = useAudioPlayer(require('../assets/sfx/wrong.wav'));

  const value = useMemo<Sfx>(() => {
    const play = (p: Player) => {
      try {
        p.seekTo(0);
        p.play();
      } catch {}
    };
    return {
      tap: () => play(tapP),
      correct: () => play(correctP),
      wrong: () => play(wrongP),
      buzz: (pattern = 200) => {
        try {
          Vibration.vibrate(pattern);
        } catch {}
      },
    };
  }, [tapP, correctP, wrongP]);

  return <SfxContext.Provider value={value}>{children}</SfxContext.Provider>;
}
