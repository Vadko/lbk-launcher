import { describe, expect, it } from 'vitest';
import { SANTA_HAT_TRIM_PATH } from './festiveLogoArt';
import { LOGO_B_PATH } from './lbkLogoArt';
import { PART_ART, SCENE_BACKDROP } from './snowmanArt';
import { partMarkup, sceneMarkup, withIdSuffix } from './snowmanMarkup';
import { ALL_PARTS, isBallSlot, type PartId, slotOf } from './snowmanParts';

describe('withIdSuffix', () => {
  it('rewrites ids and every reference to them', () => {
    const svg = '<linearGradient id="g1"/><path fill="url(#g1)"/><use href="#g1"/>';
    expect(withIdSuffix(svg, 'a')).toBe(
      '<linearGradient id="g1-a"/><path fill="url(#g1-a)"/><use href="#g1-a"/>'
    );
  });

  it('gives two instances of the same part different ids', () => {
    const ids = (s: string) => [...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const first = ids(partMarkup('ballMiddle_pearl', 'one'));
    const second = ids(partMarkup('ballMiddle_pearl', 'two'));
    expect(first.length).toBeGreaterThan(0);
    expect(first.filter((id) => second.includes(id))).toEqual([]);
  });
});

describe('partMarkup', () => {
  it('frames the part in its own box', () => {
    const [x, y, w, h] = PART_ART.hat_santa.box;
    expect(partMarkup('hat_santa', 's')).toContain(`viewBox="${x} ${y} ${w} ${h}"`);
  });

  it('draws every ball at one scale, so the bottom ball reads larger than the head', () => {
    const side = (partId: PartId) =>
      Number(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) /.exec(partMarkup(partId, 's'))?.[1]);
    const balls = ALL_PARTS.filter((part) => isBallSlot(slotOf(part)));
    expect(new Set(balls.map(side)).size).toBe(1);
  });

  it.each([
    ['a face over a ghost head', 'face_wink', 'ballHead_plain'],
    ['a torso decor over a ghost middle ball', 'torso_by', 'ballMiddle_plain'],
    ['arms around a ghost middle ball', 'arms_wave', 'ballMiddle_plain'],
  ] as const)('%s', (_label, partId, ghost) => {
    const markup = partMarkup(partId, 's');
    const ghostAt = markup.indexOf(withIdSuffix(PART_ART[ghost].svg, 's'));
    expect(ghostAt).toBeGreaterThan(-1);
    expect(ghostAt).toBeLessThan(markup.indexOf(withIdSuffix(PART_ART[partId].svg, 's')));
  });
});

describe('sceneMarkup', () => {
  it('draws the worn parts bottom layer first and skips empty slots', () => {
    const markup = sceneMarkup({ hat: 'hat_santa', ballBottom: 'ballBottom_plain' }, 's');
    const bottom = markup.indexOf(withIdSuffix(PART_ART.ballBottom_plain.svg, 's'));
    const hat = markup.indexOf(withIdSuffix(PART_ART.hat_santa.svg, 's'));
    expect(bottom).toBeGreaterThan(-1);
    expect(hat).toBeGreaterThan(bottom);
    expect(markup).not.toContain(withIdSuffix(PART_ART.face_wink.svg, 's'));
  });

  it('paints an opaque sky under the backdrop, so a saved picture is not transparent', () => {
    const markup = sceneMarkup({}, 's');
    const sky = markup.indexOf('<rect width="440" height="560" fill="url(#scene-sky-s)"');
    expect(sky).toBeGreaterThan(-1);
    expect(sky).toBeLessThan(markup.indexOf(withIdSuffix(SCENE_BACKDROP, 's')));
  });

  it("draws the launcher's own festive logo, so the picture matches the sidebar", () => {
    const scene = sceneMarkup({}, 'x');
    expect(scene).toContain(LOGO_B_PATH);
    expect(scene).toContain(SANTA_HAT_TRIM_PATH);
    expect(scene).toContain('url(#candy-x)');
    expect(scene).toContain('id="candy-x"');
  });

  it('declares every namespace prefix it uses, so it decodes as a standalone image', () => {
    const markup = sceneMarkup({ hat: 'hat_santa' }, 's');
    const prefixes = new Set(
      [...markup.matchAll(/\s([a-z]+):[a-z]+=/g)].map((m) => m[1])
    );
    prefixes.delete('xmlns');
    expect(
      [...prefixes].filter((prefix) => !markup.includes(`xmlns:${prefix}=`))
    ).toEqual([]);
  });

  it.each([
    [1, 'width="440" height="560"'],
    [2, 'width="880" height="1120"'],
  ])('scale %d sets the pixel size', (scale, size) => {
    expect(sceneMarkup({}, 's', scale)).toContain(size);
  });
});
