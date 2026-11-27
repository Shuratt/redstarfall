import assert from 'node:assert/strict';
import { CHARACTER_TEMPLATES } from '../src/data/characters.js';
import { ITEMS, VILLAGE_SHOP_STOCK } from '../src/data/items.js';
import { SKILLS } from '../src/data/skills.js';
import { ENEMIES, ENCOUNTER_TABLES } from '../src/data/enemies.js';
import { QUESTS, SECRETS } from '../src/data/quests.js';
import { MAPS } from '../src/data/maps.js';
import { CUTSCENES } from '../src/data/cutscenes.js';
import { CHAR_SPRITES, ENEMY_SPRITES, TILE_SPRITES } from '../src/data/sprites.js';
import { CUTSCENE_IDS, MAP_IDS } from '../src/data/ids.js';

let checks = 0;
function ok(msg) {
  checks++;
}

// 1. Characters
for (const [cid, c] of Object.entries(CHARACTER_TEMPLATES)) {
  for (const eq of Object.values(c.startingEquipment)) {
    assert(ITEMS[eq], `Char ${cid} missing equip item ${eq}`);
  }
  for (const sk of c.startingSkills) {
    assert(SKILLS[sk], `Char ${cid} missing skill ${sk}`);
  }
  for (const sk of Object.values(c.unlockSkills || {})) {
    assert(SKILLS[sk], `Char ${cid} missing unlock skill ${sk}`);
  }
  ok();
}

// 2. Shop
for (const itemId of VILLAGE_SHOP_STOCK) {
  assert(ITEMS[itemId], `Shop item missing: ${itemId}`);
  assert(ITEMS[itemId].price > 0, `Shop item ${itemId} has zero price`);
  ok();
}

// 3. Enemies & Encounters
for (const [eid, e] of Object.entries(ENEMIES)) {
  if (e.drop) {
    assert(ITEMS[e.drop.itemId], `Enemy ${eid} drop missing: ${e.drop.itemId}`);
  }
  ok();
}
for (const [mid, groups] of Object.entries(ENCOUNTER_TABLES)) {
  assert(MAPS[mid], `Encounter table map missing: ${mid}`);
  for (const grp of groups) {
    assert(grp.length >= 1 && grp.length <= 3, `Invalid group size in ${mid}`);
    for (const eid of grp) {
      assert(ENEMIES[eid], `Encounter enemy missing: ${eid}`);
    }
  }
  ok();
}

// 4. Maps, Warps, Chests, Doors, Secrets
for (const [mid, map] of Object.entries(MAPS)) {
  assert.equal(map.grid.length, map.height, `Map ${mid} height mismatch`);
  for (const row of map.grid) {
    assert.equal(row.length, map.width, `Map ${mid} width mismatch`);
  }
  for (const w of map.warps || []) {
    const target = MAPS[w.targetMap];
    assert(target, `Warp target map missing: ${w.targetMap}`);
    const ch = target.grid[w.targetY]?.[w.targetX];
    assert(ch && !['#', '~', 'T', 'R', '-', '|', '='].includes(ch), `Warp target (${w.targetX},${w.targetY}) in ${w.targetMap} is solid: ${ch}`);
  }
  for (const c of map.chests || []) {
    if (c.itemId) assert(ITEMS[c.itemId], `Chest ${c.id} missing item ${c.itemId}`);
    if (c.bonusItemId) assert(ITEMS[c.bonusItemId], `Chest ${c.id} missing bonus ${c.bonusItemId}`);
    if (c.secretId) assert(SECRETS[c.secretId], `Chest ${c.id} missing secret ${c.secretId}`);
  }
  for (const d of map.doors || []) {
    assert(ITEMS[d.keyItem], `Door key missing: ${d.keyItem}`);
  }
  for (const sw of map.secretWalls || []) {
    assert(SECRETS[sw.secretId], `Secret wall secret missing: ${sw.secretId}`);
  }
  for (const npc of map.npcs || []) {
    if (npc.enemyId) assert(ENEMIES[npc.enemyId], `NPC ${npc.id} enemy missing: ${npc.enemyId}`);
  }
  ok();
}

assert(Object.keys(QUESTS).length >= 3, 'Expected at least 3 quests');
assert(Object.keys(MAP_IDS).length === Object.keys(MAPS).length, 'All MAP_IDS mapped');
for (const cid of Object.values(CUTSCENE_IDS)) {
  assert(CUTSCENES[cid] && Array.isArray(CUTSCENES[cid].steps) && CUTSCENES[cid].steps.length > 0, `Missing cutscene ${cid}`);
}
ok();

// 5. Pixel-Art Sprite Matrices
for (const group of [TILE_SPRITES, CHAR_SPRITES, ENEMY_SPRITES]) {
  for (const [name, mat] of Object.entries(group)) {
    assert(Array.isArray(mat) && mat.length > 0, `Empty sprite matrix ${name}`);
    const w = mat[0].length;
    for (const row of mat) {
      assert.equal(row.length, w, `Inconsistent row width in sprite ${name}`);
      assert(/^[0123A.]+$/.test(row), `Invalid pixel char in sprite ${name}: ${row}`);
    }
  }
}
ok();

console.log(`ALL DATA INTEGRITY CHECKS PASSED (${checks} groups verified).`);
