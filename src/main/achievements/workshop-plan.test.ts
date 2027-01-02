import { describe, expect, it } from 'vitest';
import { planWorkshopAchievements, type WorkshopCatalogGame } from './workshop-plan';

const workshop: WorkshopCatalogGame = {
  id: 'w1',
  kind: 'workshop',
  steam_app_id: 400,
  achievements_archive_path: 'w1/achievements.zip',
  achievements_archive_hash: 'new',
};
const regular: WorkshopCatalogGame = { ...workshop, id: 'r1', kind: 'regular' };
const second: WorkshopCatalogGame = { ...workshop, id: 'w2' };
const strings = (gameId: string, archiveHash: string | null) => ({
  appid: 400,
  gameId,
  archiveHash,
});

describe('planWorkshopAchievements', () => {
  it.each([
    ['a subscription without strings', ['w1'], [workshop], [], ['w1'], []],
    [
      'strings of an older archive',
      ['w1'],
      [workshop],
      [strings('w1', 'old')],
      ['w1'],
      [],
    ],
    ['strings of this archive', ['w1'], [workshop], [strings('w1', 'new')], [], []],
    [
      'an archive without a hash that has strings',
      ['w1'],
      [{ ...workshop, achievements_archive_hash: null }],
      [strings('w1', null)],
      [],
      [],
    ],
    [
      'a translation without an achievements archive',
      ['w1'],
      [{ ...workshop, achievements_archive_path: null }],
      [],
      [],
      [],
    ],
    [
      'strings another translation of the app owns',
      ['w1'],
      [workshop, regular],
      [strings('r1', 'new')],
      ['w1'],
      [],
    ],
    [
      'strings another wanted Workshop translation of the app holds',
      ['w1', 'w2'],
      [workshop, second],
      [strings('w2', 'new')],
      [],
      [],
    ],
    [
      'its own older strings beside another translation of the app',
      ['w1', 'w2'],
      [workshop, second],
      [strings('w1', 'old')],
      ['w1'],
      [],
    ],
    [
      'strings a cancelled Workshop translation of the app leaves',
      ['w1'],
      [workshop, second],
      [strings('w2', 'new')],
      ['w1'],
      ['w2'],
    ],
    [
      'a cancelled subscription or a declined box',
      [],
      [workshop],
      [strings('w1', 'new')],
      [],
      ['w1'],
    ],
    ['a translation never subscribed to', [], [workshop], [], [], []],
    ['strings of a regular translation', [], [regular], [strings('r1', 'old')], [], []],
  ])('%s', (_, wanted, games, stored, install, remove) => {
    const plan = planWorkshopAchievements({ wanted: new Set(wanted), games, stored });

    expect(plan.install.map((game) => game.id)).toEqual(install);
    expect(plan.remove).toEqual(remove);
  });
});
