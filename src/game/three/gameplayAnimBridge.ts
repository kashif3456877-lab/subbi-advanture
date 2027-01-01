export type BoboAnimState =
  | 'idle'
  | 'fly'
  | 'fly_fast'
  | 'fly_up'
  | 'fly_down'
  | 'turn_left'
  | 'turn_right'
  | 'takeoff'
  | 'land'
  | 'happy_dance'
  | 'excited'
  | 'laugh'
  | 'wave'
  | 'surprised'
  | 'worried'
  | 'sad'
  | 'cry'
  | 'angry'
  | 'celebrate'
  | 'follow'
  | 'danger_look'
  | 'react_attack'
  | 'react_jump'
  | 'react_hurt'
  | 'boss_defeated'
  | 'player_died';

export type TungTungAnimState =
  | 'idle'
  | 'bat_pose'
  | 'look_bobo'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'turn_left'
  | 'turn_right'
  | 'crouch'
  | 'dodge'
  | 'climb'
  | 'swim'
  | 'attack_normal'
  | 'attack_fast'
  | 'attack_heavy'
  | 'attack_spin'
  | 'hit_react'
  | 'victory'
  | 'defeat';

export interface GameplayAnimSnapshot {
  source: 'menu' | 'gameplay' | 'cutscene' | 'photo';
  boboState: BoboAnimState;
  tungState: TungTungAnimState;
  /** Optional world-relative facing hint (-1 left, +1 right) for turn banking */
  facing: -1 | 1;
  updatedAt: number;
}

type Listener = (snap: GameplayAnimSnapshot) => void;

const state: GameplayAnimSnapshot = {
  source: 'menu',
  boboState: 'idle',
  tungState: 'idle',
  facing: 1,
  updatedAt: 0,
};

const listeners = new Set<Listener>();

function emit(): void {
  state.updatedAt = Date.now();
  const snap = { ...state };
  listeners.forEach((fn) => fn(snap));
}

/**
 * Lightweight bridge allowing gameplay, cutscenes, and Photo Mode to drive the
 * exact same Bobo & Tung Tung 3D animation state machines without letting
 * Main Menu showcase choreography bleed into gameplay.
 */
export const GameplayAnimBridge = {
  getSnapshot(): GameplayAnimSnapshot {
    return { ...state };
  },

  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  setStates(patch: Partial<Omit<GameplayAnimSnapshot, 'updatedAt'>>): void {
    let changed = false;
    if (patch.source !== undefined && patch.source !== state.source) {
      state.source = patch.source;
      changed = true;
    }
    if (patch.boboState !== undefined && patch.boboState !== state.boboState) {
      state.boboState = patch.boboState;
      changed = true;
    }
    if (patch.tungState !== undefined && patch.tungState !== state.tungState) {
      state.tungState = patch.tungState;
      changed = true;
    }
    if (patch.facing !== undefined && patch.facing !== state.facing) {
      state.facing = patch.facing;
      changed = true;
    }
    if (changed) emit();
  },

  /** Maps cutscene speaker & emotion directly to expressive Bobo & Tung Tung animation states. */
  applyCutsceneMood(speaker: string, mood: string): void {
    const m = (mood || 'talk').toLowerCase();
    let boboState: BoboAnimState = 'idle';
    let tungState: TungTungAnimState = 'idle';

    if (m === 'happy' || m === 'excited') {
      boboState = speaker === 'bobo' ? 'excited' : 'happy_dance';
      tungState = speaker === 'subbi' || speaker === 'npc' ? 'victory' : 'bat_pose';
    } else if (m === 'laugh') {
      boboState = 'laugh';
      tungState = 'idle';
    } else if (m === 'surprised') {
      boboState = 'surprised';
      tungState = 'look_bobo';
    } else if (m === 'worried' || m === 'scared' || m === 'suspense') {
      boboState = 'worried';
      tungState = 'crouch';
    } else if (m === 'sad') {
      boboState = 'sad';
      tungState = 'idle';
    } else if (m === 'cry') {
      boboState = 'cry';
      tungState = 'defeat';
    } else if (m === 'angry' || m === 'determined') {
      boboState = 'angry';
      tungState = 'bat_pose';
    } else if (m === 'hurt') {
      boboState = 'react_hurt';
      tungState = 'hit_react';
    } else if (m === 'celebrate' || m === 'victory') {
      boboState = 'celebrate';
      tungState = 'victory';
    } else if (speaker === 'bobo') {
      boboState = 'wave';
      tungState = 'look_bobo';
    } else if (speaker === 'shadow_king') {
      boboState = 'danger_look';
      tungState = 'bat_pose';
    }

    this.setStates({ source: 'cutscene', boboState, tungState });
  },
};
