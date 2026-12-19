import { describe, expect, it } from 'vitest';
import { type RequestLikeWrite, requestVote } from './requestVote';

const REQUEST = { id: 'r1', likes: 4 };

const write = (changes: Partial<RequestLikeWrite>): RequestLikeWrite => ({
  requestId: 'r1',
  liked: true,
  votes: 5,
  isPending: true,
  failure: null,
  ...changes,
});

const refused = write({ isPending: false, failure: 'rate_limit' });

describe('requestVote', () => {
  it.each([
    ['not voted', [], { isVoted: false, votes: 4, failure: null }],
    ['voted', ['r1'], { isVoted: true, votes: 4, failure: null }],
  ])('shows what the server holds: %s', (_label, likedIds, vote) => {
    expect(requestVote(REQUEST, likedIds, [])).toEqual(vote);
  });

  it('shows the newest unsent click over the server', () => {
    const writes = [
      write({}),
      write({ liked: false, votes: 4 }),
      write({ requestId: 'r2', votes: 9 }),
    ];

    expect(requestVote(REQUEST, ['r1'], writes)).toEqual({
      isVoted: false,
      votes: 4,
      failure: null,
    });
  });

  it('goes back to the server with the reason when the click was refused', () => {
    const writes = [refused, write({ requestId: 'r2' })];

    expect(requestVote(REQUEST, [], writes)).toEqual({
      isVoted: false,
      votes: 4,
      failure: 'rate_limit',
    });
  });

  it.each([
    ['sent', write({})],
    ['taken', write({ isPending: false })],
  ])('drops the reason once a newer click is %s', (_label, newer) => {
    expect(requestVote(REQUEST, ['r1'], [refused, newer]).failure).toBeNull();
  });
});
