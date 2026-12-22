import { describe, expect, it } from 'vitest';
import { sanitizeProgress } from './snowmanProgress';

describe('sanitizeProgress', () => {
  it.each([
    ['nothing stored', undefined, { found: [], equipped: {}, lastFoundDay: null }],
    ['not an object', 'oops', { found: [], equipped: {}, lastFoundDay: null }],
    [
      'unknown and duplicate parts dropped',
      {
        found: ['face_wink', 'arms_broom', 'face_wink', 3],
        equipped: {},
        lastFoundDay: null,
      },
      { found: ['face_wink'], equipped: { face: 'face_wink' }, lastFoundDay: null },
    ],
    [
      'equipped part not found is dropped',
      {
        found: ['face_wink'],
        equipped: { face: 'face_wink', hat: 'hat_santa' },
        lastFoundDay: null,
      },
      { found: ['face_wink'], equipped: { face: 'face_wink' }, lastFoundDay: null },
    ],
    [
      'equipped part in the wrong slot moves to its own slot',
      { found: ['face_wink'], equipped: { hat: 'face_wink' }, lastFoundDay: null },
      { found: ['face_wink'], equipped: { face: 'face_wink' }, lastFoundDay: null },
    ],
    [
      'a slot left empty wears its first found part',
      { found: ['hat_santa', 'hat_beanie'], equipped: {}, lastFoundDay: null },
      {
        found: ['hat_santa', 'hat_beanie'],
        equipped: { hat: 'hat_santa' },
        lastFoundDay: null,
      },
    ],
    [
      'a malformed day is dropped',
      { found: [], equipped: {}, lastFoundDay: '21.12.2026' },
      { found: [], equipped: {}, lastFoundDay: null },
    ],
    [
      'a good record is kept',
      {
        found: ['hat_santa'],
        equipped: { hat: 'hat_santa' },
        lastFoundDay: '2026-12-21',
      },
      {
        found: ['hat_santa'],
        equipped: { hat: 'hat_santa' },
        lastFoundDay: '2026-12-21',
      },
    ],
  ])('%s', (_label, value, expected) => {
    expect(sanitizeProgress(value)).toEqual(expected);
  });
});
