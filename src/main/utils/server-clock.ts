const clock = { offsetMs: 0 };

export function noteServerDate(date: string | null): void {
  const serverTime = Date.parse(date ?? '');
  if (!Number.isNaN(serverTime)) {
    clock.offsetMs = serverTime - Date.now();
  }
}

// The time by the last server answer, since the player's own clock may be hours off
export function serverNow(): number {
  return Date.now() + clock.offsetMs;
}
