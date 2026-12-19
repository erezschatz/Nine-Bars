// The entries of a game's log, as docs/SPEC.md §2.1–§2.4 has them. Nothing here is
// derived: an entry holds only what the scorer entered. Everything else is a fold.

import type { Pitch } from './count.ts';

export type { Pitch, PitchOutcome } from './count.ts';

export type EventId = string;
export type PlayerId = string;
export const SIDES = ['away', 'home'] as const;
export type Side = (typeof SIDES)[number];
export type Base = 0 | 1 | 2 | 3 | 4; // 0 = not on the field yet; 4 = home as a destination (a run)
export type OUT = 'OUT';

export type GameEvent =
  | LineupEvent
  | PlateAppearanceEvent
  | BaserunningEvent
  | SubstitutionEvent
  | PitchingChangeEvent;

export interface EventBase {
  id: EventId;
  seq: number; // position in the log; the fold reads entries in this order
}

// ── who is playing ──────────────────────────────────────────────

export interface LineupEvent extends EventBase {
  kind: 'LINEUP'; // always the first entry of the log
  away: TeamLineup;
  home: TeamLineup;
}

export interface TeamLineup {
  batting: LineupSlot[]; // exactly nine, in batting order
  pitcher: PlayerId; // the starting pitcher, named here whether or not he bats
}

export interface LineupSlot {
  player: PlayerId;
  position: Position;
  uniform?: number;
}

export type Position = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 'DH';

export interface SubstitutionEvent extends EventBase {
  kind: 'SUB';
  side: Side;
  slot: number; // 1–9
  player: PlayerId;
  position: Position;
  uniform?: number;
}

export interface PitchingChangeEvent extends EventBase {
  kind: 'PITCHER';
  side: Side;
  pitcher: PlayerId;
}

// ── what happened ───────────────────────────────────────────────

export interface PlayEvent extends EventBase {
  advances: Advance[]; // every chip that moved
}

export interface PlateAppearanceEvent extends PlayEvent {
  kind: 'PA';
  pitches: Pitch[];
}

export interface BaserunningEvent extends PlayEvent {
  kind: 'BR';
  timing: BrTiming;
}

export interface BrTiming {
  pitchesThrown: number; // pitches of the current plate appearance complete when this began
  onPitch: boolean; // true: during pitch pitchesThrown + 1; false: between pitches
}

export interface Advance {
  runner: PlayerId;
  from: Base;
  to: Base | OUT;
  cause: AdvanceCause;
  origin: Origin;
  credit?: FieldingCredit;
  flags?: AdvanceFlag[];
}

// Each list below is the one source of its type, so the shape check of a stored entry
// (engine/src/shape.ts) accepts exactly what the type allows, and a new member is added
// in one place.

export const ORIGINS = ['human', 'auto'] as const;
export type Origin = (typeof ORIGINS)[number];

export const ADVANCE_CAUSES = [
  'forced',
  'batted',
  'stolen',
  'caught',
  'error',
  'fielderschoice',
  'discretionary',
  'defensive-miscue',
  'wildpitch',
  'passedball',
] as const;
export type AdvanceCause = (typeof ADVANCE_CAUSES)[number];

export const ADVANCE_FLAGS = ['hbp', 'no-rbi'] as const;
export type AdvanceFlag = (typeof ADVANCE_FLAGS)[number];

// The pad that fills this is not phase 1 (§6.7). Until it is built the credit is the
// position sequence as written on paper, "6-4-3"; its shape is settled with the pad.
export type FieldingCredit = string;
