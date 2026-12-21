import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  productAnalytics: true,
  invoke: vi.fn(),
  setTag: vi.fn(),
}));

vi.mock('electron', () => ({ app: { getPath: () => '', isPackaged: false } }));
vi.mock('@sentry/electron/main', () => ({ setTag: state.setTag }));
vi.mock('node-machine-id', () => ({ machineIdSync: () => 'machine-1' }));
vi.mock('./db/supabase-client', () => ({
  getSupabaseClient: () => ({ functions: { invoke: state.invoke } }),
}));
vi.mock('./utils/logger', () => ({ getLogFileDirectory: () => '' }));
vi.mock('./utils/store-storage', () => ({
  isProductAnalyticsEnabled: () => state.productAnalytics,
  isLocalizationAnalyticsEnabled: () => true,
}));

const { currentRolloutArm, flushAdEvents, joinRolloutArm, queueAdEvent } = await import(
  './ad-events'
);
const { trackSessionEnd, trackSessionStart } = await import('./tracking');

const sentBodies = () => state.invoke.mock.calls.map(([, { body }]) => body);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-17T10:00:00.000Z') });
  state.productAnalytics = true;
  state.setTag.mockReset();
  state.invoke.mockReset().mockResolvedValue({
    data: { success: true, sessionId: 'session-1' },
    error: null,
  });
});

afterEach(async () => {
  await flushAdEvents();
  vi.useRealTimers();
});

describe('ad events', () => {
  it('sends the events of a banner in one request', async () => {
    queueAdEvent('serve-1', 'view');
    await vi.advanceTimersByTimeAsync(1000);
    queueAdEvent('serve-1', 'viewable');
    expect(state.invoke).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(3000);

    expect(sentBodies()).toEqual([
      {
        type: 'ad_events',
        userIdentifier: 'machine-1',
        events: [
          {
            event_id: expect.any(String),
            serve_id: 'serve-1',
            type: 'view',
            occurred_at: '2026-12-17T10:00:00.000Z',
          },
          {
            event_id: expect.any(String),
            serve_id: 'serve-1',
            type: 'viewable',
            occurred_at: '2026-12-17T10:00:01.000Z',
          },
        ],
      },
    ]);
  });

  it('sends waiting events at once on quit, and only once', async () => {
    queueAdEvent('serve-1', 'click');
    await flushAdEvents();
    await vi.advanceTimersByTimeAsync(10_000);

    expect(state.invoke).toHaveBeenCalledTimes(1);
  });

  it('sends nothing with product analytics off', async () => {
    state.productAnalytics = false;
    queueAdEvent('serve-1', 'view');
    await flushAdEvents();

    expect(state.invoke).not.toHaveBeenCalled();
  });
});

it('marks crashes and the session with the side of the rollout', async () => {
  expect(currentRolloutArm()).toBeUndefined();
  joinRolloutArm('out');
  expect(state.setTag).toHaveBeenCalledWith('ad_rollout_arm', 'out');

  await trackSessionStart('2.27.0');
  await trackSessionEnd(currentRolloutArm());

  expect(sentBodies().at(-1)).toEqual({
    type: 'session_end',
    userIdentifier: 'machine-1',
    sessionId: 'session-1',
    adRolloutArm: 'out',
  });
});
