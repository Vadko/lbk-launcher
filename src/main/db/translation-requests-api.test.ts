import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, type Invoke, MACHINE_ID, refused } from './review-functions.fixture';

const state = vi.hoisted(() => ({
  invoke: vi.fn<Invoke>(),
  machineId: 'machine-1' as string | null,
  e2e: false,
}));

vi.mock('@/main/db/supabase-client', () => ({
  getSupabaseClient: () => ({ functions: { invoke: state.invoke } }),
}));
vi.mock('@/main/tracking', () => ({
  get IS_E2E() {
    return state.e2e;
  },
  getMachineId: () => state.machineId,
}));
const {
  fetchLikedRequestIds,
  fetchRequestStats,
  fetchTranslationRequests,
  setRequestLike,
  submitTranslationRequest,
} = await import('./translation-requests-api');

vi.spyOn(console, 'warn').mockImplementation(() => undefined);
const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

const ITEM = {
  id: 'r1',
  number: 7,
  name: 'Celeste',
  steamAppId: 504230,
  storeUrl: 'https://store.steampowered.com/app/504230',
  iconPath: 'translation-requests/r1/icon.webp',
  stage: 'queued',
  likes: 3,
  createdAt: '2026-12-16T16:22:35.777491+00:00',
  translation: null,
};

const LIST = { search: '', stage: null, sort: 'popular', page: 1, limit: 8 } as const;
const FORM = { name: 'Celeste', storeUrl: '', email: '' };

const listAnswer = (items: unknown[], total = items.length) =>
  answered({ items, pagination: { page: 1, limit: 8, total, hasMore: false } });

beforeEach(() => {
  state.invoke.mockReset();
  state.machineId = MACHINE_ID;
  state.e2e = false;
  error.mockClear();
});

describe('fetchTranslationRequests', () => {
  it('returns the page with the total, without a machine id in the request', async () => {
    state.invoke.mockResolvedValue(listAnswer([{ ...ITEM, requestsCount: 4 }], 12));

    expect(await fetchTranslationRequests(LIST)).toEqual({
      ok: true,
      data: { items: [ITEM], total: 12 },
    });
    expect(state.invoke.mock.calls).toEqual([
      ['translation-requests?action=list', { body: LIST, timeout: 15_000 }],
    ]);
  });

  it('drops a row of a stage newer than this build and keeps the rest', async () => {
    state.invoke.mockResolvedValue(
      listAnswer([ITEM, { ...ITEM, id: 'r2', stage: 'new' }])
    );

    expect(await fetchTranslationRequests(LIST)).toMatchObject({
      ok: true,
      data: { items: [{ id: 'r1' }] },
    });
    expect(error).toHaveBeenCalledOnce();
  });
});

describe('fetchRequestStats', () => {
  it.each([
    ['with every stage', { queued: 1, fundraising: 1, in_progress: 0, done: 3 }],
    ['of a server without the stages', undefined],
  ])('reads the stats %s', async (_label, stages) => {
    const stats = { active: 2, raised: 150, done: 3, ...(stages && { stages }) };
    state.invoke.mockResolvedValue(answered(stats));

    expect(await fetchRequestStats()).toEqual({ ok: true, data: stats });
  });

  it.each([
    ['a stage newer than this build', { queued: 1, testing: 2 }],
    ['no count of some stages', { queued: 1 }],
  ])('keeps the stats with %s', async (_label, stages) => {
    const totals = { active: 2, raised: 150, done: 3 };
    state.invoke.mockResolvedValue(answered({ ...totals, stages }));

    expect(await fetchRequestStats()).toEqual({
      ok: true,
      data: { ...totals, stages: { queued: 1 } },
    });
  });
});

describe('fetchLikedRequestIds', () => {
  it("asks for this machine's likes", async () => {
    state.invoke.mockResolvedValue(answered({ requestIds: ['r1'] }));

    expect(await fetchLikedRequestIds()).toEqual({ ok: true, data: ['r1'] });
    expect(state.invoke.mock.calls).toEqual([
      [
        'translation-requests?action=liked',
        { body: { userIdentifier: MACHINE_ID }, timeout: 15_000 },
      ],
    ]);
  });

  it('has no likes without a machine id', async () => {
    state.machineId = null;

    expect(await fetchLikedRequestIds()).toEqual({ ok: true, data: [] });
    expect(state.invoke).not.toHaveBeenCalled();
  });
});

describe('setRequestLike', () => {
  it('sends the like of this machine', async () => {
    state.invoke.mockResolvedValue(answered({ liked: true, likes: 4 }));

    expect(await setRequestLike({ requestId: 'r1', liked: true })).toEqual({
      ok: true,
      data: null,
    });
    expect(state.invoke.mock.calls).toEqual([
      [
        'translation-requests?action=like',
        {
          body: { requestId: 'r1', liked: true, userIdentifier: MACHINE_ID },
          timeout: 30_000,
        },
      ],
    ]);
  });

  it('fails without a machine id', async () => {
    state.machineId = null;

    expect(await setRequestLike({ requestId: 'r1', liked: true })).toMatchObject({
      ok: false,
    });
    expect(state.invoke).not.toHaveBeenCalled();
  });
});

describe('submitTranslationRequest', () => {
  it('sends the form as the launcher, without a machine id beside the email', async () => {
    state.invoke.mockResolvedValue(answered({ id: 'r1', number: 9, published: false }));
    const form = { ...FORM, email: 'me@example.com' };

    expect(await submitTranslationRequest(form)).toEqual({
      ok: true,
      data: { number: 9, published: false },
    });
    expect(state.invoke.mock.calls).toEqual([
      [
        'translation-requests?action=submit',
        { body: { ...form, source: 'launcher' }, timeout: 30_000 },
      ],
    ]);
  });

  it('reports the daily limit', async () => {
    state.invoke.mockResolvedValue(refused('rate_limit', 429));

    expect(await submitTranslationRequest(FORM)).toEqual({
      ok: false,
      failure: { code: 'rate_limit', kind: 'retry' },
    });
  });
});

it.each([
  ['a like', () => setRequestLike({ requestId: 'r1', liked: true })],
  ['a form', () => submitTranslationRequest(FORM)],
])('never sends %s in an E2E run', async (_label, write) => {
  state.e2e = true;

  expect(await write()).toMatchObject({ ok: false, failure: { code: 'e2e_mode' } });
  expect(state.invoke).not.toHaveBeenCalled();
});
