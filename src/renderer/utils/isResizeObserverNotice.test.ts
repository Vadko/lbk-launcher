import { describe, expect, it } from 'vitest';
import { isResizeObserverNotice } from './isResizeObserverNotice';

const NOTICE = 'ResizeObserver loop completed with undelivered notifications.';

describe('isResizeObserverNotice', () => {
  it.each([
    ['the Chromium notice', null, NOTICE, true],
    ['an exception with the same text', new Error(NOTICE), NOTICE, false],
    ['another error event without an exception', null, 'Script error.', false],
    ['an ordinary exception', new Error('boom'), 'Uncaught Error: boom', false],
  ])('%s', (_label, error, message, expected) => {
    expect(isResizeObserverNotice({ error, message })).toBe(expected);
  });
});
