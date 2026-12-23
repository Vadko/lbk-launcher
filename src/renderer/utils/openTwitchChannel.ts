export function openTwitchChannel(login: string): void {
  void window.electronAPI.openExternal(
    `https://www.twitch.tv/${encodeURIComponent(login)}`
  );
}
