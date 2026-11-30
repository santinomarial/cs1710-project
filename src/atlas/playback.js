// A frame timestamp may precede the effect that starts playback within that frame.
export function playbackPosition(startPosition, elapsedMilliseconds, lastIndex) {
  return Math.min(lastIndex, startPosition + Math.max(0, elapsedMilliseconds) / 1600);
}
