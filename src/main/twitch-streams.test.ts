import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchTwitchStreams, isSnapshotStale } from './twitch-streams';
import { noteServerDate } from './utils/server-clock';

const NOW = Date.parse('2026-12-20T12:00:00Z');

const state = vi.hoisted(() => ({
  rpc: vi.fn(),
  games: [] as {
    id: string;
    name: string;
    is_adult: boolean;
    ai: string | null;
  }[],
  requestedIds: [] as string[][],
}));

vi.mock('@/main/db/supabase-client', () => ({
  getSupabaseClient: () => ({ rpc: state.rpc }),
}));

vi.mock('@/main/db/games-repository', () => ({
  GamesRepository: {
    getInstance: () => ({
      getGamesByIds: (ids: string[]) => {
        state.requestedIds.push(ids);
        return state.games.filter((game) => ids.includes(game.id));
      },
    }),
  },
}));

const serverStream = (
  id: string,
  gameIds: string[],
  overrides: Record<string, unknown> = {}
) => ({
  streamId: id,
  userLogin: `login_${id}`,
  userName: `Login ${id}`,
  title: `Stream ${id}`,
  language: 'uk',
  tags: ['Ukrainian'],
  thumbnailUrl: `https://static-cdn.jtvnw.net/previews-ttv/live_user_${id}-{width}x{height}.jpg`,
  viewerCount: 10,
  startedAt: '2026-12-20T11:00:00Z',
  verified: false,
  gameIds,
  ...overrides,
});

const fresh = '2026-12-20T11:59:00Z';

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  noteServerDate(new Date(NOW).toUTCString());
  state.rpc.mockReset();
  state.requestedIds = [];
  // The repository answers in catalog order, best translation first: g2 before g1
  state.games = [
    { id: 'g2', name: 'Portal 2', is_adult: false, ai: null },
    { id: 'g1', name: 'Portal 2', is_adult: false, ai: null },
  ];
});

describe('isSnapshotStale', () => {
  it.each([
    ['a snapshot never written', null, true],
    ['a snapshot from a minute ago', '2026-12-20T11:59:00Z', false],
    ['a snapshot exactly 65 minutes old', '2026-12-20T10:55:00Z', false],
    ['a snapshot 66 minutes old', '2026-12-20T10:54:00Z', true],
    ['an unreadable timestamp', 'yesterday', true],
  ])('%s', (_, fetchedAt, expected) => {
    expect(isSnapshotStale(fetchedAt, NOW)).toBe(expected);
  });
});

describe('fetchTwitchStreams', () => {
  it('names a stream after its best visible translation and drops streams with none', async () => {
    state.rpc.mockResolvedValueOnce({
      data: {
        fetchedAt: fresh,
        ok: true,
        streams: [
          serverStream('a', ['g1', 'hidden-here', 'g2']),
          serverStream('b', ['hidden-here']),
        ],
      },
      error: null,
    });
    const result = await fetchTwitchStreams(null, false);

    expect(state.rpc).toHaveBeenCalledWith('get_twitch_streams', {});
    expect(state.requestedIds).toEqual([['g1', 'hidden-here', 'g2']]);
    expect(result?.fetchedAt).toBe(fresh);
    expect(result?.streams).toEqual([
      {
        ...serverStream('a', ['g2', 'g1']),
        game: { id: 'g2', name: 'Portal 2', isAdult: false },
      },
    ]);
  });

  it.each([
    ['its listed translation', 'g2', true],
    ['another visible translation', 'g1', true],
    ['no visible translation', 'hidden-here', false],
  ])('marks a stream adult by %s', async (_, adultId, expected) => {
    state.games = state.games.map((game) => ({ ...game, is_adult: game.id === adultId }));
    state.rpc.mockResolvedValueOnce({
      data: {
        fetchedAt: fresh,
        streams: [serverStream('a', ['g1', 'g2', 'hidden-here'])],
      },
      error: null,
    });

    const result = await fetchTwitchStreams(null, false);

    expect(result?.streams[0].game.isAdult).toBe(expected);
  });

  it.each([
    ['names the game by its human translation', ['g2'], 'g1'],
    ['drops a game with only AI translations', ['g1', 'g2'], undefined],
  ])('when AI translations are skipped, %s', async (_, aiIds, expected) => {
    state.games = state.games.map((game) => ({
      ...game,
      ai: aiIds.includes(game.id) ? 'full' : null,
    }));
    state.rpc.mockResolvedValueOnce({
      data: { fetchedAt: fresh, streams: [serverStream('a', ['g1', 'g2'])] },
      error: null,
    });

    const result = await fetchTwitchStreams(null, true);

    expect(result?.streams.at(0)?.game.id).toBe(expected);
  });

  it('reads a stale snapshot as nobody streaming', async () => {
    state.rpc.mockResolvedValueOnce({
      data: {
        fetchedAt: '2026-12-20T10:00:00Z',
        ok: false,
        streams: [serverStream('a', ['g1'])],
      },
      error: null,
    });
    expect(await fetchTwitchStreams(null, false)).toEqual({
      fetchedAt: '2026-12-20T10:00:00Z',
      streams: [],
    });
    expect(state.requestedIds).toEqual([]);
  });

  it.each([
    ['ahead', '2026-12-20T14:00:00Z', fresh, 1],
    ['behind', '2026-12-20T10:00:00Z', '2026-12-20T10:00:00Z', 0],
  ])(
    'ages the snapshot by the server when the local clock is %s',
    async (_, local, fetchedAt, expected) => {
      vi.setSystemTime(new Date(local));
      noteServerDate(new Date(NOW).toUTCString());
      state.rpc.mockResolvedValueOnce({
        data: { fetchedAt, streams: [serverStream('a', ['g1'])] },
        error: null,
      });

      const result = await fetchTwitchStreams(null, false);

      expect(result?.streams).toHaveLength(expected);
    }
  );

  it('asks only for one game when given its id', async () => {
    state.rpc.mockResolvedValueOnce({
      data: { fetchedAt: fresh, ok: true, streams: [] },
      error: null,
    });
    await fetchTwitchStreams('g1', false);

    expect(state.rpc).toHaveBeenCalledWith('get_twitch_streams', { p_game_id: 'g1' });
  });

  it('answers null and only warns when no HTTP answer came', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    state.rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'TypeError: fetch failed' },
      status: 0,
    });

    expect(await fetchTwitchStreams(null, false)).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      '[Twitch] get_twitch_streams got no answer:',
      'TypeError: fetch failed'
    );
    expect(error).not.toHaveBeenCalled();
  });

  it.each([
    ['a server error', { data: null, error: { message: 'boom' }, status: 500 }],
    ['a malformed answer', { data: { fetchedAt: fresh, streams: 'nope' }, error: null }],
  ])('rejects on %s', async (_, answer) => {
    state.rpc.mockResolvedValueOnce(answer);
    await expect(fetchTwitchStreams(null, false)).rejects.toBeDefined();
  });
});
