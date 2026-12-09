import { useAudioPlayer } from 'expo-audio';
import React, { createContext, useCallback, useContext, useMemo } from 'react';

const MusicContext = createContext<{ play: () => Promise<void>; stop: () => Promise<void> } | undefined>(undefined);
const musicSource = require('../assets/audio/cinematic-sci-fi-trailer-music-414667.mp3');

export function MusicProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const player = useAudioPlayer(musicSource);

  const play = useCallback(async () => {
    player.volume = 0.5;
    await player.seekTo(0);
    player.play();
  }, [player]);

  const stop = useCallback(async () => {
    player.pause();
    await player.seekTo(0);
  }, [player]);

  const value = useMemo(() => ({ play, stop }), [play, stop]);

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used within MusicProvider');
  return ctx;
}
