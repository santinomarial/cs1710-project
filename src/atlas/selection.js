import { useSyncExternalStore } from "react";

// One selected state shared by the student map and the sponsor map,
// so a choice in one chapter carries into the next.
let selected = "";
const listeners = new Set();

export function setSelectedState(code) {
  if (code === selected) return;
  selected = code;
  listeners.forEach(listener => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSelectedState() {
  return useSyncExternalStore(subscribe, () => selected, () => "");
}
