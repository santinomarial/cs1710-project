import { useSyncExternalStore } from "react";

// The reader's opening guesses, kept so the closing section can return to them.
let guesses = { groups: null, approvals: null };
const listeners = new Set();

export function setGuess(key, value) {
  guesses = { ...guesses, [key]: value };
  listeners.forEach(listener => listener());
}

export function useGuesses() {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => listeners.delete(listener); },
    () => guesses,
    () => guesses,
  );
}
