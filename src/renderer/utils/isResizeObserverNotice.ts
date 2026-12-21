// Chromium reports resize notifications put off to the next frame as an error event with no exception
export function isResizeObserverNotice({
  error,
  message,
}: Pick<ErrorEvent, 'error' | 'message'>): boolean {
  return !error && message.startsWith('ResizeObserver loop');
}
