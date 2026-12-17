import { describe, expect, it } from 'vitest';
import { requestVote } from './requestVote';

const REQUEST = { id: 'r1', likes: 4 };

describe('requestVote', () => {
  it.each([
    ['not voted', [], { isVoted: false, votes: 4 }],
    ['voted', ['r1'], { isVoted: true, votes: 4 }],
  ])('shows what the server holds: %s', (_label, likedIds, vote) => {
    expect(requestVote(REQUEST, likedIds, [])).toEqual(vote);
  });

  it('shows the newest unsent click over the server', () => {
    const writes = [
      { requestId: 'r1', liked: true, votes: 5 },
      { requestId: 'r1', liked: false, votes: 4 },
      { requestId: 'r2', liked: true, votes: 9 },
    ];

    expect(requestVote(REQUEST, ['r1'], writes)).toEqual({ isVoted: false, votes: 4 });
  });
});
