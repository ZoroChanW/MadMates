import type React from 'react';

export type GameProps = {
  /** Shared player list, edited once and reused by every game. */
  players: string[];
  setPlayers: React.Dispatch<React.SetStateAction<string[]>>;
  onExit: () => void;
};
