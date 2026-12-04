const test = require('node:test');
const assert = require('node:assert/strict');
const { NinjaWorld, NinjaExpedition } = require('../expedition.js');
const { NinjaCartography: maps } = require('../cartography.js');

test('the cavern survey follows the generated terrain and finds arches on the matching page', () => {
  const level = NinjaWorld.generate(501).gate;
  const shaft = level.climbs.find(climb => climb.to === 'surface');
  const arch = level.exits.find(exit => exit.to === shaft.to);
  const section = Math.floor(arch.x / maps.pageWidth);
  const left = section * maps.pageWidth;
  const page = maps.survey(level, left, left + maps.pageWidth);
  assert.ok(page.arches.includes(arch));
  assert.ok(page.ground.every(box => level.terrain.includes(box)));
  assert.ok(page.fixtures.some(box => box.material === 'rough'));
  assert.ok(page.shafts.some(shape => shape.y === shaft.top && shape.h === shaft.y - shaft.top));
  assert.ok(page.hazards.length);
  assert.ok(page.top < arch.y && page.bottom > shaft.y);
  assert.ok(!maps.survey(level, 0, maps.pageWidth).arches.includes(arch));
});

test('world maps put Daybreak Shaft above Hush Grotto and only identify traveled arches', () => {
  for (const levels of [NinjaWorld.generate(501), NinjaExpedition]) {
    assert.ok(maps.place('gate', levels.gate).y < maps.place('hush', levels.hush).y);
    const exit = levels.hush.exits[0];
    const progress = { routes: new Set(), finished: false };
    assert.equal(maps.discovered(progress, 'hush', exit), false);
    progress.routes.add(['hush', exit.to].sort().join(':'));
    assert.equal(maps.discovered(progress, 'hush', exit), true);
    const surface = levels.gate.exits.find(arch => arch.to === 'surface');
    assert.equal(maps.discovered(progress, 'gate', surface), false);
    progress.finished = true;
    assert.equal(maps.discovered(progress, 'gate', surface), true);
  }
});

test('vertical maps page by height and place a high arch in its actual section', () => {
  const level = NinjaWorld.generate(501, 4).gate;
  const arch = level.exits.find(exit => exit.to === 'surface');
  assert.ok(maps.pages(level) >= 3);
  assert.equal(maps.pageAt(level, [arch.x, arch.y]), 0);
  assert.equal(maps.pageAt(level, level.camp), maps.pages(level) - 1);
  assert.ok(maps.survey(level, 0, level.width, 0, 870).arches.includes(arch));
  assert.ok(!maps.survey(level, 0, level.width, 870, 1740).arches.includes(arch));
});
