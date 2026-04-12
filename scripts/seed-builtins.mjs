/**
 * Generate SQL to seed BUILTIN_PRESETS into the tracks table.
 *
 * Usage:
 *   node scripts/seed-builtins.mjs > migrations/0002_seed_builtins.sql
 *
 * This script imports the sound library and drum recipes, resolves pick() calls
 * (since BUILTIN_PRESETS uses pick() at import time), and outputs INSERT statements.
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// We can't directly import browser ES modules (they use bare imports internally),
// so we parse and evaluate just what we need.

// 1. Load sound library
const slSrc = readFileSync(join(root, 'js/sound-library.js'), 'utf-8');
const slMatch = slSrc.match(/export const SOUND_LIBRARY\s*=\s*(\[[\s\S]*\]);/);
if (!slMatch) throw new Error('Could not parse SOUND_LIBRARY');
const SOUND_LIBRARY = eval(slMatch[1]);

// 2. pick() helper — same as drum-recipes.js
function pick(name, key, color) {
  const template = SOUND_LIBRARY.find(s => s.name === name);
  if (!template) throw new Error(`Sound not found: ${name}`);
  const d = JSON.parse(JSON.stringify(template));
  delete d.category;
  d.key = key;
  d.color = color;
  return d;
}

// 3. Load and eval BUILTIN_PRESETS
const drSrc = readFileSync(join(root, 'js/drum-recipes.js'), 'utf-8');
// Extract the BUILTIN_PRESETS object literal
const presetMatch = drSrc.match(/export const BUILTIN_PRESETS\s*=\s*(\{[\s\S]*\});/);
if (!presetMatch) throw new Error('Could not parse BUILTIN_PRESETS');
const BUILTIN_PRESETS = eval(`(${presetMatch[1]})`);

// 4. Generate SQL
const lines = [];
lines.push('-- Auto-generated: seed built-in presets');
lines.push('-- Run: node scripts/seed-builtins.mjs > migrations/0002_seed_builtins.sql');
lines.push('');

for (const [name, preset] of Object.entries(BUILTIN_PRESETS)) {
  const snapshot = {
    drums: preset.drums,
    pattern: preset.pattern,
    bpm: preset.bpm,
    swing: preset.swing || 0,
    barLength: preset.barLength || 16,
    stepCounts: preset.stepCounts || preset.drums.map(() => preset.barLength || 16),
    humanize: preset.humanize || { amount: 0, ghostProb: 0 },
    effects: preset.effects || { saturation: 1.5, reverb: 0.15 }
  };

  const escapedName = name.replace(/'/g, "''");
  const escapedPattern = JSON.stringify(snapshot).replace(/'/g, "''");

  lines.push(
    `INSERT INTO tracks (name, author, pattern, is_builtin) VALUES ('${escapedName}', 'stochastic.fm', '${escapedPattern}', 1);`
  );
}

console.log(lines.join('\n'));
