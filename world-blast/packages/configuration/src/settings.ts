import { clamp } from '@wb/shared';

export type WindMode = 'off' | 'light' | 'normal' | 'strong' | 'extreme';
export type GravityMode = 'low' | 'normal' | 'high' | 'random';
export type Weather =
  | 'clear' | 'light_wind' | 'strong_wind' | 'changing_wind' | 'rain' | 'snow' | 'fog' | 'thunderstorm' | 'sandstorm' | 'low_gravity' | 'meteors' | 'auto';
export type Freq = 'off' | 'low' | 'normal' | 'high';
export type MapSize = 'small' | 'medium' | 'large' | 'xl';
export type ModeId =
  | 'quick' | 'private' | 'online' | 'ai' | 'local' | 'campaign' | 'training' | 'ranked' | 'chaos' | 'sudden_death'
  | 'survival' | 'randomizer' | 'sniper' | 'rockets' | 'custom' | 'tournament';
export type Objective =
  | { type: 'eliminate' }
  | { type: 'survive'; turns: number }
  | { type: 'crates'; count: number }
  | { type: 'targets'; count: number }
  | { type: 'within'; turns: number }
  | { type: 'untouched'; minAlive: number };

export interface MatchSettings {
  mode: ModeId;
  preset: string;
  soldiers: number;
  health: number;
  turnTime: number;
  matchTime: number; // minutes, 0 = unlimited
  retreatTime: number;
  wind: WindMode;
  gravity: GravityMode;
  weather: Weather;
  friendlyFire: boolean;
  fallDamage: boolean;
  waterLevel: number; // 0..100 extra percent-of-band
  risingWater: boolean;
  destructible: boolean;
  ammoMultiplier: number;
  unlimitedAmmo: boolean;
  cooldowns: boolean;
  /** Weapon ids that may not be used. */
  banned: number[];
  crates: Freq;
  healthCrates: Freq;
  randomSpawn: boolean;
  manualPlacement: boolean;
  moveLimit: number; // px per turn, 0 = unlimited
  hazards: boolean;
  mines: number;
  barrels: number;
  suddenDeath: boolean;
  teamChat: boolean;
  spectators: boolean;
  trajectory: boolean;
  extraMoveTime: number;
  aiTakeover: boolean;
  chaosEvents: boolean;
  randomWeapon: boolean;
  waves: number;
  objective: Objective;
}

export const DEFAULTS: MatchSettings = {
  mode: 'custom', preset: 'CLASSIC', soldiers: 4, health: 100, turnTime: 45, matchTime: 20, retreatTime: 5,
  wind: 'normal', gravity: 'normal', weather: 'auto', friendlyFire: true, fallDamage: true, waterLevel: 0, risingWater: false,
  destructible: true, ammoMultiplier: 1, unlimitedAmmo: false, cooldowns: true, banned: [], crates: 'normal', healthCrates: 'normal',
  randomSpawn: true, manualPlacement: false, moveLimit: 0, hazards: true, mines: 4, barrels: 4, suddenDeath: true, teamChat: true,
  spectators: true, trajectory: false, extraMoveTime: 0, aiTakeover: true, chaosEvents: false, randomWeapon: false, waves: 0,
  objective: { type: 'eliminate' },
};

export const PRESETS: Record<string, Partial<MatchSettings>> = {
  CLASSIC: {},
  'QUICK BATTLE': { soldiers: 2, health: 75, turnTime: 25, matchTime: 8, retreatTime: 3, crates: 'high' },
  'PRO RULES': { turnTime: 30, retreatTime: 3, mines: 0, barrels: 2, crates: 'low', wind: 'strong', randomSpawn: true, trajectory: false },
  'TOTAL CHAOS': { chaosEvents: true, wind: 'extreme', gravity: 'random', crates: 'high', mines: 12, barrels: 12, weather: 'meteors', turnTime: 30 },
  'BEGINNER FRIENDLY': { health: 150, turnTime: 60, wind: 'light', trajectory: true, mines: 0, friendlyFire: false, retreatTime: 8 },
  'HEAVY WEAPONS': { health: 200, ammoMultiplier: 3, cooldowns: false, barrels: 10 },
  'ONE SHOT': { health: 25, turnTime: 30, healthCrates: 'off', soldiers: 4 },
  CUSTOM: {},
};

const ROCKETS = [1, 2, 3, 4, 5];
const PRECISION = [11, 12, 15];
const MOVES = [36, 37, 38, 39, 45];
const ALL = Array.from({ length: 50 }, (_, i) => i + 1);
const only = (ids: number[]): number[] => ALL.filter((i) => !ids.includes(i));

export interface ModeInfo { id: ModeId; name: string; blurb: string; icon: string; patch: Partial<MatchSettings>; online: boolean; local: boolean }
export const MODES: ModeInfo[] = [
  { id: 'quick', name: 'Quick Match', blurb: 'Jump into an automatic matchup.', icon: '⚡', patch: { ...PRESETS['QUICK BATTLE'] }, online: true, local: false },
  { id: 'private', name: 'Private Match', blurb: 'Your room, your rules, your friends.', icon: '🔒', patch: {}, online: true, local: false },
  { id: 'online', name: 'Online Multiplayer', blurb: '1v1 to 4v4 and free-for-all.', icon: '🌐', patch: {}, online: true, local: false },
  { id: 'ai', name: 'VS Computer', blurb: 'Six difficulty levels of clever critters.', icon: '🤖', patch: { trajectory: true }, online: false, local: true },
  { id: 'local', name: 'Local Multiplayer', blurb: 'Pass the device, hold the grudge.', icon: '🛋️', patch: {}, online: false, local: true },
  { id: 'campaign', name: 'Campaign', blurb: '30 missions of escalating trouble.', icon: '🎖️', patch: {}, online: false, local: true },
  { id: 'training', name: 'Training', blurb: 'Lessons and an unlimited firing range.', icon: '🎯', patch: { unlimitedAmmo: true, cooldowns: false, turnTime: 120, matchTime: 0, trajectory: true, mines: 0, barrels: 0, wind: 'light', suddenDeath: false }, online: false, local: true },
  { id: 'ranked', name: 'Ranked', blurb: 'Seasonal rating. No training wheels.', icon: '🏆', patch: { ...PRESETS['PRO RULES'], trajectory: false }, online: true, local: false },
  { id: 'chaos', name: 'Chaos', blurb: 'The battlefield has opinions.', icon: '🌪️', patch: { ...PRESETS['TOTAL CHAOS'] }, online: true, local: true },
  { id: 'sudden_death', name: 'Sudden Death', blurb: 'Rising water, 25 health, no mercy.', icon: '💀', patch: { health: 25, risingWater: true, turnTime: 25, healthCrates: 'off' }, online: true, local: true },
  { id: 'survival', name: 'Survival', blurb: 'Hold out against endless waves.', icon: '🌊', patch: { waves: 99, matchTime: 0, suddenDeath: false, crates: 'high', healthCrates: 'high' }, online: true, local: true },
  { id: 'randomizer', name: 'Weapon Randomizer', blurb: 'A surprise weapon every turn.', icon: '🎲', patch: { randomWeapon: true, unlimitedAmmo: true, cooldowns: false }, online: true, local: true },
  { id: 'sniper', name: 'Sniper Challenge', blurb: 'Precision weapons only.', icon: '🔭', patch: { banned: only([...PRECISION, ...MOVES]), unlimitedAmmo: true, cooldowns: false, crates: 'off', healthCrates: 'low', mines: 0 }, online: true, local: true },
  { id: 'rockets', name: 'Rockets Only', blurb: 'If it flies straight, wrong mode.', icon: '🚀', patch: { banned: only([...ROCKETS, ...MOVES]), unlimitedAmmo: true, cooldowns: false }, online: true, local: true },
  { id: 'custom', name: 'Custom Match', blurb: 'Every rule under your control.', icon: '🛠️', patch: {}, online: true, local: true },
  { id: 'tournament', name: 'Tournament', blurb: 'Brackets for 4, 8 or 16 players.', icon: '👑', patch: { ...PRESETS['QUICK BATTLE'], aiTakeover: true }, online: true, local: false },
];
export const MODE = Object.fromEntries(MODES.map((m) => [m.id, m])) as Record<ModeId, ModeInfo>;

const oneOf = <T,>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);
const num = (v: unknown, lo: number, hi: number, d: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : d;
  return clamp(Math.round(n), lo, hi);
};
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);

/** Clamp arbitrary (untrusted) input into a legal settings object. */
export function sanitizeSettings(raw: unknown, base: MatchSettings = DEFAULTS): MatchSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const b = base;
  const o = r.objective as Objective | undefined;
  let objective: Objective = b.objective;
  if (o && typeof o === 'object') {
    if (o.type === 'survive') objective = { type: 'survive', turns: num(o.turns, 1, 100, 10) };
    else if (o.type === 'crates') objective = { type: 'crates', count: num(o.count, 1, 20, 3) };
    else if (o.type === 'targets') objective = { type: 'targets', count: num(o.count, 1, 20, 3) };
    else if (o.type === 'within') objective = { type: 'within', turns: num(o.turns, 1, 100, 10) };
    else if (o.type === 'untouched') objective = { type: 'untouched', minAlive: num(o.minAlive, 1, 8, 1) };
    else objective = { type: 'eliminate' };
  }
  const freq = ['off', 'low', 'normal', 'high'] as const;
  return {
    mode: oneOf(r.mode, MODES.map((m) => m.id), b.mode),
    preset: typeof r.preset === 'string' && r.preset in PRESETS ? r.preset : b.preset,
    soldiers: num(r.soldiers, 1, 8, b.soldiers),
    health: num(r.health, 25, 500, b.health),
    turnTime: num(r.turnTime, 10, 120, b.turnTime),
    matchTime: r.matchTime === 0 ? 0 : num(r.matchTime, b.matchTime === 0 && r.matchTime === undefined ? 0 : 5, 60, b.matchTime),
    retreatTime: num(r.retreatTime, 0, 15, b.retreatTime),
    wind: oneOf(r.wind, ['off', 'light', 'normal', 'strong', 'extreme'] as const, b.wind),
    gravity: oneOf(r.gravity, ['low', 'normal', 'high', 'random'] as const, b.gravity),
    weather: oneOf(r.weather, ['clear', 'light_wind', 'strong_wind', 'changing_wind', 'rain', 'snow', 'fog', 'thunderstorm', 'sandstorm', 'low_gravity', 'meteors', 'auto'] as const, b.weather),
    friendlyFire: bool(r.friendlyFire, b.friendlyFire),
    fallDamage: bool(r.fallDamage, b.fallDamage),
    waterLevel: num(r.waterLevel, 0, 100, b.waterLevel),
    risingWater: bool(r.risingWater, b.risingWater),
    destructible: bool(r.destructible, b.destructible),
    ammoMultiplier: num(r.ammoMultiplier, 1, 5, b.ammoMultiplier),
    unlimitedAmmo: bool(r.unlimitedAmmo, b.unlimitedAmmo),
    cooldowns: bool(r.cooldowns, b.cooldowns),
    banned: Array.isArray(r.banned) ? [...new Set(r.banned.filter((x): x is number => Number.isInteger(x) && x >= 1 && x <= 50))].slice(0, 49) : b.banned,
    crates: oneOf(r.crates, freq, b.crates),
    healthCrates: oneOf(r.healthCrates, freq, b.healthCrates),
    randomSpawn: bool(r.randomSpawn, b.randomSpawn),
    manualPlacement: bool(r.manualPlacement, b.manualPlacement),
    moveLimit: num(r.moveLimit, 0, 2000, b.moveLimit),
    hazards: bool(r.hazards, b.hazards),
    mines: num(r.mines, 0, 20, b.mines),
    barrels: num(r.barrels, 0, 20, b.barrels),
    suddenDeath: bool(r.suddenDeath, b.suddenDeath),
    teamChat: bool(r.teamChat, b.teamChat),
    spectators: bool(r.spectators, b.spectators),
    trajectory: bool(r.trajectory, b.trajectory),
    extraMoveTime: num(r.extraMoveTime, 0, 15, b.extraMoveTime),
    aiTakeover: bool(r.aiTakeover, b.aiTakeover),
    chaosEvents: bool(r.chaosEvents, b.chaosEvents),
    randomWeapon: bool(r.randomWeapon, b.randomWeapon),
    waves: num(r.waves, 0, 99, b.waves),
    objective,
  };
}
export const settingsFor = (mode: ModeId, extra: Partial<MatchSettings> = {}): MatchSettings =>
  sanitizeSettings({ ...DEFAULTS, ...MODE[mode].patch, mode, ...extra });
