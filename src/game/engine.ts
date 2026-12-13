import * as THREE from "three";
import { ARENA_BOUNDS, ARENA_OBSTACLES, buildArena, type Arena } from "./arena";
import { createFighter, type FighterRig } from "./characters";
import {
  getFighter,
  type Announcement,
  type CombatSnapshot,
  type Difficulty,
  type Fighter,
  type FighterId,
  type HudSnapshot,
  type MatchResult,
} from "./data";
import { makeNumberTexture, makeRadialTexture, makeSoftShadowTexture, makeSparkTexture } from "./textures";
import { sfx } from "./audio";

type ActionKind = "light" | "heavy" | "beam" | "buff" | "rush" | "bomb";
type Side = "player" | "opponent";
type Phase = "intro" | "fight" | "ko" | "end";

interface Action {
  kind: ActionKind;
  t: number;
  dur: number;
  done: boolean;
  skillIndex: number;
}

interface Combatant {
  side: Side;
  def: Fighter;
  rig: FighterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number;
  hp: number;
  maxHp: number;
  ki: number;
  action: Action | null;
  hitStun: number;
  blocking: boolean;
  buffTime: number;
  cooldowns: number[];
  combo: number;
  comboT: number;
  lastLight: number;
  comboStep: number;
  aura: THREE.Group | null;
  aiTick: number;
  aiBlock: number;
  aiStrafe: number;
  dashT: number;
  jumpY: number;
  vy: number;
  animMoving: number;
  shadow: THREE.Mesh;
}

interface Projectile {
  group: THREE.Group;
  owner: Combatant;
  dir: THREE.Vector3;
  speed: number;
  life: number;
  damage: number;
  radius: number;
  kind: "beam" | "bomb";
  color: string;
  trail: number;
}

interface Burst {
  points: THREE.Points;
  velocities: Float32Array;
  life: number;
  maxLife: number;
  gravity: number;
}

interface Wave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  grow: number;
}

interface FloatNum {
  sprite: THREE.Sprite;
  life: number;
  maxLife: number;
  vy: number;
}

interface GlowLight {
  light: THREE.PointLight;
  life: number;
  maxLife: number;
  base: number;
}

export interface GameOptions {
  canvas: HTMLCanvasElement;
  playerId: FighterId;
  opponentId: FighterId;
  difficulty: Difficulty;
  onHud: (h: HudSnapshot) => void;
  onAnnounce: (a: Announcement) => void;
  onEnd: (r: MatchResult) => void;
}

const MAX_HP = 100;
const MAX_KI = 100;
const ROUND_TIME = 99;
const MAX_ROUNDS = 3;
const SKILL_ACTIONS: ActionKind[] = ["beam", "buff", "rush", "bomb"];

const xzDist = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  let diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class ArenaGame {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private arena: Arena;
  private player: Combatant;
  private enemy: Combatant;
  private raf = 0;
  private last = 0;
  private disposed = false;
  private paused = false;
  private muted = false;

  private phase: Phase = "intro";
  private phaseT = 0;
  private round = 1;
  private scores = { player: 0, opponent: 0 };
  private timer = ROUND_TIME;
  private fightDuration = 0;
  private maxCombo = 0;
  private damageDealt = 0;
  private roundResolved = false;
  private fightAnnounced = false;
  private roundWinner: Combatant | null = null;
  private winShown = false;
  private snapCamera = true;
  private hudTimer = 0;
  private announceId = 0;

  private keys = new Set<string>();
  private virtualMove = { x: 0, y: 0 };
  private buffer: { kind: "light" | "heavy"; t: number } | null = null;
  private dashCooldown = 0;

  private projectiles: Projectile[] = [];
  private bursts: Burst[] = [];
  private waves: Wave[] = [];
  private floats: FloatNum[] = [];
  private lights: GlowLight[] = [];
  private shake = 0;
  private hitStop = 0;
  private cameraLook = new THREE.Vector3(0, 1.4, 0);
  private resizeObserver: ResizeObserver | null = null;

  private sparkTex = makeSparkTexture("#9ff8ff");
  private glowTex = makeRadialTexture("#ffffff", "rgba(255,255,255,0)");

  constructor(private opts: GameOptions) {
    this.renderer = new THREE.WebGLRenderer({
      canvas: opts.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(56, 1, 0.1, 420);
    this.camera.position.set(-1.5, 2.9, 7.5);
    this.scene.add(this.camera);

    this.arena = buildArena(this.scene);
    this.player = this.makeCombatant("player", getFighter(opts.playerId), new THREE.Vector3(-2.7, 0, 2.5));
    this.enemy = this.makeCombatant("opponent", getFighter(opts.opponentId), new THREE.Vector3(2.7, 0, -2.5));
    this.scene.add(this.player.rig.root, this.enemy.rig.root);

    this.beginRound();
    this.resize();
    window.addEventListener("resize", this.resize);
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(this.resize);
      if (opts.canvas.parentElement) this.resizeObserver.observe(opts.canvas.parentElement);
    }
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);

    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    this.emitHud();
    // Expose for debugging in the browser console (inspection / modding).
    (window as unknown as { __scGame?: ArenaGame }).__scGame = this;
  }

  /* ------------------------------------------------------------------ setup */

  private makeCombatant(side: Side, def: Fighter, pos: THREE.Vector3): Combatant {
    const rig = createFighter(def);
    rig.root.position.copy(pos);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({
        map: makeSoftShadowTexture(),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(pos.x, 0.022, pos.z);
    this.scene.add(shadow);
    return {
      side,
      def,
      rig,
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      facing: 0,
      hp: MAX_HP,
      maxHp: MAX_HP,
      ki: 34,
      action: null,
      hitStun: 0,
      blocking: false,
      buffTime: 0,
      cooldowns: [0, 0, 0, 0],
      combo: 0,
      comboT: 0,
      lastLight: 0,
      comboStep: 0,
      aura: null,
      aiTick: 0.7,
      aiBlock: 0,
      aiStrafe: 1,
      dashT: 0,
      jumpY: 0,
      vy: 0,
      animMoving: 0,
      shadow,
    };
  }

  private beginRound() {
    this.phase = "intro";
    this.phaseT = 0;
    this.fightAnnounced = false;
    this.roundResolved = false;
    this.winShown = false;
    this.roundWinner = null;
    this.timer = ROUND_TIME;
    this.clearCombatFx();

    this.resetFighter(this.player, -2.7, 2.5);
    this.resetFighter(this.enemy, 2.7, -2.5);
    this.player.facing = Math.atan2(this.enemy.pos.x - this.player.pos.x, this.enemy.pos.z - this.player.pos.z);
    this.enemy.facing = Math.atan2(this.player.pos.x - this.enemy.pos.x, this.player.pos.z - this.enemy.pos.z);
    this.player.rig.root.rotation.y = this.player.facing;
    this.enemy.rig.root.rotation.y = this.enemy.facing;
    this.player.rig.root.position.copy(this.player.pos);
    this.enemy.rig.root.position.copy(this.enemy.pos);
    this.snapCamera = true;

    const finalRound = this.round === MAX_ROUNDS && this.scores.player === 1 && this.scores.opponent === 1;
    this.announce(finalRound ? "FINAL ROUND" : `ROUND ${this.round}`, "Temple of the Fallen Sun", "white");
    sfx.announce();
    this.emitHud();
  }

  private resetFighter(c: Combatant, x: number, z: number) {
    c.hp = c.maxHp;
    c.ki = 34;
    c.pos.set(x, 0, z);
    c.vel.set(0, 0, 0);
    c.action = null;
    c.hitStun = 0;
    c.blocking = false;
    c.buffTime = 0;
    c.cooldowns = [0, 0, 0, 0];
    c.combo = 0;
    c.comboT = 0;
    c.lastLight = 0;
    c.comboStep = 0;
    c.dashT = 0;
    c.jumpY = 0;
    c.vy = 0;
    c.animMoving = 0;
    c.aiTick = 0.8;
    c.aiBlock = 0;
    this.removeAura(c);
    c.rig.respawnReset();
    c.rig.play("idle");
    c.rig.root.position.set(x, 0, z);
    c.rig.root.rotation.set(0, c.facing, 0);
    c.shadow.position.set(x, 0.022, z);
  }

  /* ------------------------------------------------------------------- loop */

  private loop = (now: number) => {
    if (this.disposed) return;
    const raw = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    const dt = Math.min(0.05, raw);
    if (!this.paused) this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    let sim = dt;
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      sim = dt * 0.12;
    }

    this.arena.update(dt, this.last / 1000);
    this.tickTimers(sim);
    this.phaseT += dt;

    if (this.phase === "intro") {
      if (!this.fightAnnounced && this.phaseT > 0.95) {
        this.fightAnnounced = true;
        this.announce("FIGHT!", undefined, "teal");
        sfx.announce();
      }
      if (this.phaseT > 1.5) {
        this.phase = "fight";
        this.phaseT = 0;
      }
    } else if (this.phase === "fight") {
      this.fightDuration += dt;
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer <= 0) this.timeUp();
      this.handlePlayerInput(sim);
      this.updateAI(sim);
      this.updateFighter(this.player, this.enemy, sim);
      this.updateFighter(this.enemy, this.player, sim);
      this.separate();
    } else if (this.phase === "ko") {
      this.updateFighter(this.player, this.enemy, sim);
      this.updateFighter(this.enemy, this.player, sim);
      if (!this.winShown && this.phaseT > 1.1) {
        this.winShown = true;
        const winner = this.roundWinner;
        if (winner) winner.rig.play("win");
        sfx.victory();
      }
      if (!this.roundResolved && this.phaseT > 3.35) {
        this.roundResolved = true;
        const finished = this.scores.player >= 2 || this.scores.opponent >= 2;
        if (finished) {
          this.finishMatch();
        } else {
          this.round += 1;
          this.beginRound();
        }
      }
    } else if (this.phase === "end") {
      this.updateFighter(this.player, this.enemy, sim);
      this.updateFighter(this.enemy, this.player, sim);
    }

    this.updateProjectiles(sim);
    this.updateFx(dt);
    this.updateCamera(dt);
    this.updateShadows();

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.emitHud();
      this.hudTimer = 0.09;
    }
  }

  private tickTimers(dt: number) {
    for (const c of [this.player, this.enemy]) {
      c.hitStun = Math.max(0, c.hitStun - dt);
      c.lastLight = Math.max(0, c.lastLight - dt);
      c.comboT = Math.max(0, c.comboT - dt);
      if (c.comboT === 0) c.combo = 0;
      c.ki = Math.min(MAX_KI, c.ki + (this.phase === "fight" ? 6.5 : 0) * dt);
      for (let i = 0; i < 4; i++) c.cooldowns[i] = Math.max(0, c.cooldowns[i] - dt);
      c.dashT = Math.max(0, c.dashT - dt);
      if (c.buffTime > 0) {
        c.buffTime = Math.max(0, c.buffTime - dt);
        if (c.buffTime === 0) this.removeAura(c);
      }
      if (c.action) this.updateAction(c, c === this.player ? this.enemy : this.player, dt);
    }
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.buffer) {
      this.buffer.t -= dt;
      if (this.buffer.t <= 0) this.buffer = null;
    }
    if (
      this.buffer &&
      !this.player.action &&
      this.phase === "fight" &&
      this.player.hitStun === 0
    ) {
      const kind = this.buffer.kind;
      this.buffer = null;
      this.startAction(this.player, kind);
    }
  }

  /* ----------------------------------------------------------------- input */

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.code === "Escape") {
      e.preventDefault();
      this.setPaused(!this.paused);
      return;
    }
    if (this.paused) return;
    const gameplay = [
      "KeyW", "KeyA", "KeyS", "KeyD", "Space", "ShiftLeft", "ShiftRight",
      "KeyJ", "KeyK", "KeyL", "Digit1", "Digit2", "Digit3", "Digit4",
    ];
    if (gameplay.includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    if (e.repeat) return;
    if (e.code === "KeyJ") this.requestAttack("light");
    if (e.code === "KeyK") this.requestAttack("heavy");
    if (e.code === "Space") this.jump();
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.dash();
    if (e.code === "KeyL") this.setBlocking(true);
    if (e.code.startsWith("Digit")) {
      const i = Number(e.code.slice(5)) - 1;
      if (i >= 0 && i < 4) this.triggerSkill(i);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === "KeyL") this.setBlocking(false);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.setBlocking(false);
  };

  private handlePlayerInput(dt: number) {
    const c = this.player;
    if (c.hitStun > 0) {
      c.blocking = false;
      c.animMoving = 0;
      c.rig.setBlocking(false);
      return;
    }
    const forward = new THREE.Vector3(this.enemy.pos.x - c.pos.x, 0, this.enemy.pos.z - c.pos.z);
    if (forward.lengthSq() < 0.001) forward.set(0, 0, 1);
    forward.normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    let ix = 0;
    let iz = 0;
    if (this.keys.has("KeyW")) iz += 1;
    if (this.keys.has("KeyS")) iz -= 1;
    if (this.keys.has("KeyD")) ix += 1;
    if (this.keys.has("KeyA")) ix -= 1;
    ix += this.virtualMove.x;
    iz += this.virtualMove.y;
    const move = new THREE.Vector3().addScaledVector(forward, iz).addScaledVector(right, ix);
    const mag = Math.min(1, move.length());
    if (move.lengthSq() > 0.0001) move.normalize();

    c.blocking = this.keys.has("KeyL") && !c.action;
    c.rig.setBlocking(c.blocking);

    if (c.action || c.hitStun > 0) {
      c.animMoving = 0;
      return;
    }

    if (c.dashT > 0) {
      c.pos.addScaledVector(forward, 13.5 * dt);
      c.animMoving = 0;
      return;
    }

    const speed = (4.55 * (c.buffTime > 0 ? 1.38 : 1)) * (c.blocking ? 0.24 : 1);
    c.facing = dampAngle(c.facing, Math.atan2(forward.x, forward.z), 12, dt);
    if (mag > 0.05 && !c.blocking) {
      c.pos.addScaledVector(move, speed * mag * dt);
      c.animMoving = mag;
    } else {
      c.animMoving = 0;
    }
  }

  requestAttack(kind: "light" | "heavy") {
    if (this.paused || this.phase !== "fight") return;
    if (this.player.hitStun > 0) return;
    if (this.player.action) {
      this.buffer = { kind, t: 0.34 };
      return;
    }
    this.startAction(this.player, kind);
  }

  triggerSkill(index: number) {
    if (this.paused || this.phase !== "fight") return;
    if (this.player.hitStun > 0) return;
    if (this.player.action) return;
    this.startAction(this.player, SKILL_ACTIONS[index], index);
  }

  /** Test hook: shove both fighters into the action phase immediately. */
  startNow() {
    this.phase = "fight";
    this.phaseT = 0;
    this.timer = ROUND_TIME;
  }

  setBlocking(value: boolean) {
    if (this.phase !== "fight") return;
    this.keys.delete("KeyL");
    if (value) this.keys.add("KeyL");
    if (!value) {
      this.player.blocking = false;
      this.player.rig.setBlocking(false);
    }
  }

  jump() {
    if (this.paused || this.phase !== "fight") return;
    const c = this.player;
    if (c.jumpY > 0.01 || c.action || c.hitStun > 0) return;
    c.vy = 7.4;
    sfx.dash();
  }

  dash() {
    if (this.paused || this.phase !== "fight") return;
    const c = this.player;
    if (this.dashCooldown > 0 || c.action || c.hitStun > 0) return;
    c.dashT = 0.22;
    this.dashCooldown = 0.85;
    c.rig.play("dash", 0.3);
    sfx.dash();
    this.spawnBurst(new THREE.Vector3(c.pos.x, 0.2, c.pos.z), c.def.colors.gi, 10, 2.4);
  }

  setVirtualMove(x: number, y: number) {
    this.virtualMove.x = clamp(x, -1, 1);
    this.virtualMove.y = clamp(y, -1, 1);
  }

  /* --------------------------------------------------------------- actions */

  private startAction(c: Combatant, kind: ActionKind, skillIndex = -1): boolean {
    if (this.phase !== "fight" || c.action || c.hitStun > 0) return false;
    let duration = kind === "light" ? 0.4 : kind === "heavy" ? 0.62 : kind === "beam" ? 0.82 : kind === "buff" ? 0.6 : kind === "rush" ? 0.56 : 1.0;
    let index = skillIndex;
    if (SKILL_ACTIONS.includes(kind)) {
      index = index >= 0 ? index : SKILL_ACTIONS.indexOf(kind);
      const skill = c.def.skills[index];
      if (c.cooldowns[index] > 0 || c.ki < skill.cost) return false;
      c.ki -= skill.cost;
      c.cooldowns[index] = skill.cooldown;
      duration = kind === "beam" ? 0.82 : kind === "buff" ? 0.6 : kind === "rush" ? 0.56 : 1.02;
      sfx.special();
    } else if (kind === "light") {
      if (c.lastLight > 0) c.comboStep = (c.comboStep + 1) % 3;
      else c.comboStep = 0;
      c.lastLight = 1.15;
      sfx.swing();
    } else {
      if (c.lastLight > 0) c.comboStep = (c.comboStep + 1) % 3;
      else c.comboStep = 0;
      c.lastLight = 1.15;
      sfx.swing();
    }

    c.action = { kind, t: 0, dur: duration, done: false, skillIndex: index };
    c.blocking = false;
    c.rig.setBlocking(false);
    c.rig.play(kind === "light" || kind === "heavy" ? kind : kind, duration);

    // Face the rival on action start
    const other = c === this.player ? this.enemy : this.player;
    c.facing = Math.atan2(other.pos.x - c.pos.x, other.pos.z - c.pos.z);
    return true;
  }

  private updateAction(c: Combatant, other: Combatant, dt: number) {
    const a = c.action;
    if (!a) return;
    a.t += dt;
    const forward = new THREE.Vector3(other.pos.x - c.pos.x, 0, other.pos.z - c.pos.z).normalize();

    if (a.kind === "light") {
      if (a.t < 0.14) c.pos.addScaledVector(forward, 1.5 * dt);
      if (!a.done && a.t >= 0.16) {
        a.done = true;
        const damages = [4, 5, 7];
        this.meleeHit(c, other, 2.15, damages[c.comboStep], 1.8, false, c.def.skills[0].color);
      }
    } else if (a.kind === "heavy") {
      if (a.t < 0.2) c.pos.addScaledVector(forward, 1.1 * dt);
      if (!a.done && a.t >= 0.28) {
        a.done = true;
        this.meleeHit(c, other, 2.45, 11, 4.6, true, c.def.colors.accent);
      }
    } else if (a.kind === "beam") {
      if (!a.done && a.t >= 0.36) {
        a.done = true;
        this.spawnProjectile(c, a.skillIndex);
      }
    } else if (a.kind === "buff") {
      if (!a.done && a.t >= 0.2) {
        a.done = true;
        this.applyBuff(c);
      }
    } else if (a.kind === "rush") {
      if (a.t < 0.34) {
        c.pos.addScaledVector(forward, 16 * dt);
        if (Math.random() > 0.55) {
          this.spawnBurst(
            new THREE.Vector3(c.pos.x, 0.9 + Math.random() * 0.7, c.pos.z),
            c.def.skills[a.skillIndex].color,
            2,
            1.2
          );
        }
      }
      if (!a.done && a.t >= 0.18 && xzDist(c.pos, other.pos) < 2.25) {
        a.done = true;
        this.meleeHit(c, other, 2.6, 20, 6.5, true, c.def.skills[a.skillIndex].color);
        this.spawnWave(new THREE.Vector3(other.pos.x, 1.2, other.pos.z), c.def.skills[a.skillIndex].color, 4.5);
      }
      if (!a.done && a.t > 0.36) a.done = true;
    } else if (a.kind === "bomb") {
      if (!a.done && a.t >= 0.54) {
        a.done = true;
        this.spawnBomb(c);
      }
    }

    if (a.t >= a.dur) {
      c.action = null;
      c.rig.play("idle");
      if (c === this.player && this.buffer) {
        const kind = this.buffer.kind;
        this.buffer = null;
        this.startAction(c, kind);
      }
    }
  }

  private updateFighter(c: Combatant, other: Combatant, dt: number) {
    this.clampToArena(c);
    c.pos.addScaledVector(c.vel, dt);
    c.vel.multiplyScalar(Math.exp(-7 * dt));
    c.pos.y = 0;
    this.applyJumpPhysics(c, dt);
    this.clampToArena(c);

    if (c.hitStun <= 0 && !c.action) {
      c.facing = dampAngle(
        c.facing,
        Math.atan2(other.pos.x - c.pos.x, other.pos.z - c.pos.z),
        6,
        dt
      );
    }
    if (this.phase !== "fight") c.animMoving = 0;
    if (c.hitStun > 0) c.animMoving = 0;
    c.rig.update(dt, c.animMoving, c.blocking);
    c.rig.root.position.set(c.pos.x, c.jumpY, c.pos.z);
    c.rig.root.rotation.y = c.facing;
  }

  private applyJumpPhysics(c: Combatant, dt: number) {
    if (c.jumpY > 0 || c.vy > 0) {
      c.vy -= 23 * dt;
      c.jumpY += c.vy * dt;
      if (c.jumpY <= 0) {
        c.jumpY = 0;
        c.vy = 0;
      }
    }
  }

  private clampToArena(c: Combatant) {
    const x = clamp(c.pos.x, -ARENA_BOUNDS.x, ARENA_BOUNDS.x);
    const z = clamp(c.pos.z, -ARENA_BOUNDS.z, ARENA_BOUNDS.z);
    if (x !== c.pos.x || z !== c.pos.z) {
      c.vel.multiplyScalar(0.35);
      c.pos.x = x;
      c.pos.z = z;
    }
  }

  private separate() {
    const a = this.player.pos;
    const b = this.enemy.pos;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dz);
    const min = 1.05;
    if (dist > 0.0001 && dist < min) {
      const push = (min - dist) / 2;
      const nx = dx / dist;
      const nz = dz / dist;
      a.x -= nx * push;
      a.z -= nz * push;
      b.x += nx * push;
      b.z += nz * push;
    }
  }

  /* ------------------------------------------------------------------- AI */

  private updateAI(dt: number) {
    const ai = this.enemy;
    const player = this.player;
    if (this.phase !== "fight") return;
    if (ai.hitStun > 0) {
      ai.action = null;
      ai.animMoving = 0;
      ai.blocking = false;
      ai.rig.setBlocking(false);
      return;
    }
    const diff = this.opts.difficulty;
    const tuning =
      diff === "rookie"
        ? { tick: [0.8, 1.35], block: 0.2, aggression: 0.52, beam: 0.14, speed: 2.9 }
        : diff === "master"
          ? { tick: [0.34, 0.66], block: 0.64, aggression: 0.88, beam: 0.4, speed: 3.9 }
          : { tick: [0.52, 0.92], block: 0.4, aggression: 0.7, beam: 0.26, speed: 3.4 };

    ai.aiTick -= dt;
    ai.aiBlock = Math.max(0, ai.aiBlock - dt);
    ai.aiStrafe = ai.aiStrafe || 1;

    const forward = new THREE.Vector3(player.pos.x - ai.pos.x, 0, player.pos.z - ai.pos.z);
    const dist = forward.length();
    if (forward.lengthSq() < 0.001) forward.set(0, 0, 1);
    forward.normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);

    if (ai.blocking && ai.aiBlock <= 0) {
      ai.blocking = false;
      ai.rig.setBlocking(false);
    }

    if (ai.action) {
      ai.animMoving = 0;
      return;
    }

    if (ai.aiBlock > 0) {
      ai.animMoving = 0;
      ai.blocking = true;
      ai.rig.setBlocking(true);
      return;
    }

    if (ai.aiTick <= 0) {
      ai.aiTick = tuning.tick[0] + Math.random() * (tuning.tick[1] - tuning.tick[0]);
      ai.aiStrafe = Math.random() > 0.5 ? 1 : -1;
      const ready = (i: number) => ai.cooldowns[i] <= 0 && ai.ki >= ai.def.skills[i].cost;
      const roll = Math.random();

      // Defensive reaction
      if (player.action && dist < 3.1 && roll < tuning.block) {
        ai.aiBlock = 0.38 + Math.random() * 0.35;
        ai.blocking = true;
        ai.rig.setBlocking(true);
        return;
      }

      if (dist < 2.65) {
        if (ready(3) && player.hp < 45 && roll < 0.32) {
          this.startAction(ai, "bomb", 3);
          return;
        }
        if (roll < tuning.aggression) {
          if (ready(2) && roll < 0.22) this.startAction(ai, "rush", 2);
          else this.startAction(ai, Math.random() < 0.72 ? "light" : "heavy");
        } else if (roll < tuning.aggression + 0.16) {
          ai.aiBlock = 0.34;
          ai.blocking = true;
          ai.rig.setBlocking(true);
        }
        return;
      }

      if (dist < 9.5 && ready(0) && roll < tuning.beam) {
        this.startAction(ai, "beam", 0);
        return;
      }
      if (dist < 8 && dist > 2.8 && ready(2) && roll < 0.3) {
        this.startAction(ai, "rush", 2);
        return;
      }
      if (!ai.buffTime && ai.ki >= 55 && roll > 0.82) {
        this.startAction(ai, "buff", 1);
        return;
      }
      if (ready(3) && ai.ki >= 75 && dist < 11 && roll > 0.9) {
        this.startAction(ai, "bomb", 3);
      }
    }

    if (ai.action) return;

    // Locomotion
    let moveDir: THREE.Vector3;
    let pace = tuning.speed * (ai.buffTime > 0 ? 1.34 : 1);
    if (dist > 2.2) {
      moveDir = forward;
    } else if (dist < 1.45) {
      moveDir = forward.clone().multiplyScalar(-1);
      pace *= 0.7;
    } else {
      moveDir = right.clone().multiplyScalar(ai.aiStrafe);
      pace *= 0.65;
      if (Math.random() > 0.985) ai.aiStrafe *= -1;
    }
    ai.pos.addScaledVector(moveDir, pace * dt);
    ai.animMoving = 1;
    this.clampToArena(ai);
  }

  /* -------------------------------------------------------------- combat */

  private meleeHit(
    attacker: Combatant,
    defender: Combatant,
    range: number,
    damage: number,
    knockback: number,
    heavy: boolean,
    color: string
  ) {
    if (xzDist(attacker.pos, defender.pos) > range) {
      const whiff = new THREE.Vector3(attacker.pos.x, 1.3, attacker.pos.z);
      const dir = new THREE.Vector3(defender.pos.x - attacker.pos.x, 0, defender.pos.z - attacker.pos.z).normalize();
      whiff.addScaledVector(dir, 1.2);
      this.spawnBurst(whiff, color, 4, 1.4);
      return;
    }
    const dir = new THREE.Vector3(defender.pos.x - attacker.pos.x, 0, defender.pos.z - attacker.pos.z).normalize();
    this.damage(defender, attacker, damage, {
      knockback,
      heavy,
      color,
      hitPos: new THREE.Vector3(defender.pos.x, 1.3, defender.pos.z),
      direction: dir,
    });
  }

  private damage(
    target: Combatant,
    source: Combatant,
    amount: number,
    opts: {
      knockback: number;
      heavy: boolean;
      color: string;
      hitPos: THREE.Vector3;
      direction: THREE.Vector3;
    }
  ) {
    if (this.phase !== "fight" || target.hp <= 0) return;

    const toSource = new THREE.Vector3(source.pos.x - target.pos.x, 0, source.pos.z - target.pos.z).normalize();
    const facingDir = new THREE.Vector3(Math.sin(target.facing), 0, Math.cos(target.facing));
    const blocking = target.blocking && facingDir.dot(toSource) > 0.25;
    let dmg = amount * (source.buffTime > 0 ? 1.35 : 1);
    if (source.side === "opponent") {
      dmg *= opts.heavy ? 1.08 : 0.98;
    }
    if (blocking) dmg *= 0.13;
    const finalDmg = Math.max(1, Math.round(dmg * 10) / 10);

    target.hp = Math.max(0, target.hp - finalDmg);
    if (source.side === "player") this.damageDealt += finalDmg;
    source.ki = Math.min(MAX_KI, source.ki + (source.buffTime > 0 ? 8 : 6));
    target.ki = Math.min(MAX_KI, target.ki + (blocking ? 6 : 4));

    target.rig.hitFlash(blocking ? "#8be9ff" : "#ffffff");
    if (blocking) {
      target.rig.setBlocking(true);
      source.combo = 0;
      sfx.block();
      this.spawnBurst(opts.hitPos, "#8be9ff", 12, 2.4);
      this.spawnWave(opts.hitPos, "#8be9ff", 1.9);
      this.shake = Math.max(this.shake, 0.16);
      this.spawnNumber("BLOCK", opts.hitPos, "#a8f4ff", 0.55, true);
    } else {
      target.hitStun = opts.heavy ? 0.5 : 0.3;
      target.action = null;
      target.blocking = false;
      target.rig.setBlocking(false);
      target.rig.play("hurt", target.hitStun + 0.1);
      target.vel.addScaledVector(opts.direction, opts.knockback);
      source.combo += 1;
      source.comboT = 1.5;
      if (source === this.player) this.maxCombo = Math.max(this.maxCombo, source.combo);
      this.spawnBurst(opts.hitPos, opts.color, opts.heavy ? 26 : 16, opts.heavy ? 6 : 4);
      this.spawnBurst(opts.hitPos, "#fff7dc", 8, 3);
      this.spawnWave(opts.hitPos, opts.color, opts.heavy ? 3.6 : 2.4);
      this.shake = Math.max(this.shake, opts.heavy ? 0.55 : 0.3);
      this.hitStop = opts.heavy ? 0.075 : 0.042;
      sfx.hit(opts.heavy);
      this.spawnNumber(
        String(Math.round(finalDmg)),
        opts.hitPos.clone().add(new THREE.Vector3(0, 0.35, 0)),
        source.side === "player" ? "#fff7d6" : "#ffc0b0",
        1
      );
    }

    if (target.hp <= 0) this.ko(target);
    this.emitHud();
  }

  private ko(loser: Combatant) {
    if (this.phase !== "fight") return;
    this.phase = "ko";
    this.phaseT = 0;
    this.winShown = false;
    this.roundResolved = false;
    const winnerSide = loser === this.player ? "opponent" : "player";
    this.roundWinner = loser === this.player ? this.enemy : this.player;
    this.scores[winnerSide] += 1;
    loser.action = null;
    loser.vel.multiplyScalar(0.2);
    loser.animMoving = 0;
    loser.rig.play("ko");
    this.announce("K.O.", `${loser.def.name} is down`, "red");
    this.shake = 0.9;
    sfx.ko();
    this.spawnWave(new THREE.Vector3(loser.pos.x, 1.1, loser.pos.z), "#ffd8a3", 8);
    this.spawnBurst(new THREE.Vector3(loser.pos.x, 1.2, loser.pos.z), "#ffd08a", 34, 7);
    this.emitHud();
  }

  private timeUp() {
    if (this.phase !== "fight") return;
    const pRatio = this.player.hp / this.player.maxHp;
    const eRatio = this.enemy.hp / this.enemy.maxHp;
    if (Math.abs(pRatio - eRatio) < 0.001) {
      this.announce("DRAW!", "Round replayed", "amber");
      this.phase = "ko";
      this.phaseT = 2.6;
      this.winShown = true;
      this.roundWinner = null;
      this.timer = 0;
      this.emitHud();
      return;
    }
    const loser = pRatio < eRatio ? this.player : this.enemy;
    const winner = loser === this.player ? "opponent" : "player";
    this.roundWinner = winner === "player" ? this.player : this.enemy;
    this.scores[winner]++;
    this.phase = "ko";
    this.phaseT = 1.6;
    this.winShown = false;
    this.timer = 0;
    loser.animMoving = 0;
    loser.rig.play("ko");
    this.announce("TIME!", `${winner === "player" ? this.player.def.name : this.enemy.def.name} wins the round`, "amber");
    sfx.ko();
    this.emitHud();
  }

  private finishMatch() {
    this.phase = "end";
    this.phaseT = 0;
    this.timer = 0;
    const playerWon = this.scores.player > this.scores.opponent;
    this.player.rig.play(playerWon ? "win" : "ko");
    this.enemy.rig.play(playerWon ? "ko" : "win");
    this.announce(playerWon ? "VICTORY" : "DEFEAT", playerWon ? this.player.def.name + " owns the temple" : this.enemy.def.name + " takes the temple", playerWon ? "teal" : "red");
    const result: MatchResult = {
      winner: playerWon ? "player" : "opponent",
      playerName: this.player.def.name,
      opponentName: this.enemy.def.name,
      playerScore: this.scores.player,
      opponentScore: this.scores.opponent,
      maxCombo: this.maxCombo,
      damageDealt: Math.round(this.damageDealt),
      duration: Math.round(this.fightDuration),
      perfect: playerWon && this.scores.opponent === 0,
    };
    this.opts.onEnd(result);
    this.emitHud();
  }

  /* ---------------------------------------------------------- skills & fx */

  private applyBuff(c: Combatant) {
    c.buffTime = 7;
    if (!c.aura) this.createAura(c);
    const color = c.def.skills[1].color;
    this.spawnBurst(new THREE.Vector3(c.pos.x, 1.2, c.pos.z), color, 30, 4);
    this.spawnWave(new THREE.Vector3(c.pos.x, 1.1, c.pos.z), color, 5);
    this.shake = Math.max(this.shake, 0.22);
    this.opts.onAnnounce({
      id: ++this.announceId,
      text: c.def.skills[1].name.toUpperCase(),
      sub: c.side === "player" ? "Power overwhelming" : c.def.name + " powers up",
      tone: "teal",
    });
    this.emitHud();
  }

  private createAura(c: Combatant) {
    const color = new THREE.Color(c.def.skills[1].color);
    const group = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.85 + i * 0.13, 0.028, 6, 40),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.55 - i * 0.1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2 + i * 0.14;
      ring.position.y = 0.35 + i * 0.56;
      group.add(ring);
    }
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(3.4, 3.4, 1);
    glow.position.y = 1.1;
    group.add(glow);
    c.rig.root.add(group);
    c.aura = group;
  }

  private removeAura(c: Combatant) {
    if (!c.aura) return;
    c.rig.root.remove(c.aura);
    c.aura.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
      if (obj instanceof THREE.Sprite) obj.material.dispose();
    });
    c.aura = null;
  }

  private spawnProjectile(c: Combatant, skillIndex: number) {
    const skill = c.def.skills[skillIndex];
    const other = c === this.player ? this.enemy : this.player;
    const origin = new THREE.Vector3(c.pos.x, 1.28 + c.jumpY, c.pos.z);
    const dir = new THREE.Vector3(
      other.pos.x - origin.x,
      0.04,
      other.pos.z - origin.z
    ).normalize();
    origin.addScaledVector(dir, 0.85);

    const group = new THREE.Group();
    const color = new THREE.Color(skill.color);
    const core = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.2, 1.15, 4, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    core.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    group.add(core);
    const shell = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.36, 1.5, 4, 12),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shell.quaternion.copy(core.quaternion);
    group.add(shell);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(2.4, 2.4, 1);
    group.add(glow);
    group.position.copy(origin);
    this.scene.add(group);

    this.projectiles.push({
      group,
      owner: c,
      dir,
      speed: 26,
      life: 2.4,
      damage: skill.damage,
      radius: 1.15,
      kind: "beam",
      color: skill.color,
      trail: 0,
    });
    this.spawnBurst(origin, skill.color, 16, 3);
    this.spawnWave(origin, skill.color, 2.6);
    this.shake = Math.max(this.shake, 0.2);
    sfx.beam();
  }

  private spawnBomb(c: Combatant) {
    const skill = c.def.skills[3];
    const other = c === this.player ? this.enemy : this.player;
    const origin = new THREE.Vector3(c.pos.x, 3.15 + c.jumpY, c.pos.z);
    const dir = new THREE.Vector3(other.pos.x - origin.x, 0.02, other.pos.z - origin.z).normalize();
    const group = new THREE.Group();
    const color = new THREE.Color(skill.color);
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.58, 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    group.add(core);
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.85, 2),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        wireframe: true,
      })
    );
    group.add(shell);
    for (const rot of [0, Math.PI / 2]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.04, 6, 44),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = rot;
      group.add(ring);
    }
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(5.5, 5.5, 1);
    group.add(glow);
    group.position.copy(origin);
    this.scene.add(group);
    this.projectiles.push({
      group,
      owner: c,
      dir,
      speed: 9.5,
      life: 3.2,
      damage: skill.damage,
      radius: 1.4,
      kind: "bomb",
      color: skill.color,
      trail: 0,
    });
    this.spawnBurst(origin, skill.color, 26, 4);
    this.shake = Math.max(this.shake, 0.25);
    sfx.beam();
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.group.position.addScaledVector(p.dir, p.speed * dt);
      if (p.kind === "bomb") {
        p.group.rotation.y += dt * 2.2;
        p.group.children.forEach((child, idx) => {
          if (idx > 0 && child instanceof THREE.Mesh) child.rotation.z += dt * (idx % 2 ? 1.4 : -1.1);
        });
      }
      p.trail -= dt;
      if (p.trail <= 0) {
        p.trail = 0.05;
        this.spawnBurst(p.group.position.clone(), p.color, 2, 0.9);
      }

      const target = p.owner === this.player ? this.enemy : this.player;
      const distance = xzDist(p.group.position, target.pos);
      const targetY = 1.1 + target.jumpY;
      const closeY = Math.abs(p.group.position.y - targetY) < 2;
      if (distance < p.radius + 0.55 && closeY) {
        if (p.kind === "bomb") {
          this.explode(p.group.position.clone(), p.color, p.owner, p.damage, 4.8);
        } else {
          const direction = p.dir.clone().setY(0).normalize();
          this.damage(target, p.owner, p.damage, {
            knockback: 3.2,
            heavy: true,
            color: p.color,
            hitPos: p.group.position.clone(),
            direction,
          });
          this.spawnBurst(p.group.position.clone(), p.color, 22, 5);
          this.spawnWave(p.group.position.clone(), p.color, 4);
          this.shake = Math.max(this.shake, 0.35);
        }
        this.disposeProjectile(p);
        this.projectiles.splice(i, 1);
        continue;
      }
      const bounds = Math.abs(p.group.position.x) > 30 || Math.abs(p.group.position.z) > 26;
      if (p.life <= 0 || bounds) {
        if (p.kind === "bomb") this.explode(p.group.position.clone(), p.color, p.owner, p.damage * 0.8, 4.2);
        this.disposeProjectile(p);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private explode(pos: THREE.Vector3, color: string, owner: Combatant, damage: number, radius: number) {
    const target = owner === this.player ? this.enemy : this.player;
    const dist = xzDist(pos, target.pos);
    if (dist < radius) {
      const direction = new THREE.Vector3(target.pos.x - pos.x, 0, target.pos.z - pos.z).normalize();
      const falloff = 1 - Math.min(1, dist / radius) * 0.35;
      this.damage(target, owner, damage * falloff, {
        knockback: 7.5,
        heavy: true,
        color,
        hitPos: new THREE.Vector3(target.pos.x, 1.4, target.pos.z),
        direction,
      });
    }
    this.spawnBurst(pos, color, 52, 9);
    this.spawnBurst(pos, "#fff4d8", 18, 5);
    this.spawnWave(pos, color, 9);
    this.spawnWave(pos.clone().setY(0.1), "#ffe6b8", 12);
    this.shake = Math.max(this.shake, 0.9);
    this.hitStop = Math.max(this.hitStop, 0.06);
    sfx.explode();

    const light = new THREE.PointLight(new THREE.Color(color), 120, 26, 2);
    light.position.copy(pos);
    this.scene.add(light);
    this.lights.push({ light, life: 0.36, maxLife: 0.36, base: 120 });
  }

  private disposeProjectile(p: Projectile) {
    this.scene.remove(p.group);
    p.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
      if (obj instanceof THREE.Sprite) obj.material.dispose();
    });
  }

  private spawnBurst(pos: THREE.Vector3, color: string, count: number, power: number) {
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = power * (0.45 + Math.random() * 0.9);
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed * 0.85 + 0.8;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: new THREE.Color(color),
      map: this.sparkTex,
      size: 0.26 + power * 0.025,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    points.position.copy(pos);
    this.scene.add(points);
    this.bursts.push({ points, velocities, life: 0.62, maxLife: 0.62, gravity: 11 });
  }

  private spawnWave(pos: THREE.Vector3, color: string, grow: number, horizontal = false) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 40), mat);
    mesh.position.copy(pos);
    if (horizontal) mesh.rotation.x = -Math.PI / 2;
    else mesh.lookAt(this.camera.position);
    this.scene.add(mesh);
    this.waves.push({ mesh, mat, life: 0.36, maxLife: 0.36, grow });
  }

  private spawnNumber(text: string, pos: THREE.Vector3, color: string, scale = 1, small = false) {
    const texture = makeNumberTexture(text, color);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(pos);
    const s = (small ? 1.1 : 1.7) * scale;
    sprite.scale.set(s, s * 0.6, 1);
    this.scene.add(sprite);
    this.floats.push({ sprite, life: 0.85, maxLife: 0.85, vy: 1.5 });
  }

  private updateFx(dt: number) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      const attr = b.points.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let j = 0; j < arr.length / 3; j++) {
        b.velocities[j * 3 + 1] -= b.gravity * dt;
        arr[j * 3] += b.velocities[j * 3] * dt;
        arr[j * 3 + 1] += b.velocities[j * 3 + 1] * dt;
        arr[j * 3 + 2] += b.velocities[j * 3 + 2] * dt;
      }
      attr.needsUpdate = true;
      const mat = b.points.material as THREE.PointsMaterial;
      mat.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        mat.dispose();
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      const k = 1 - w.life / w.maxLife;
      w.mesh.scale.setScalar(1 + k * w.grow);
      w.mat.opacity = Math.max(0, 1 - k) * 0.9;
      if (w.life <= 0) {
        this.scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mat.dispose();
        this.waves.splice(i, 1);
      }
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.sprite.position.y += f.vy * dt;
      const k = f.life / f.maxLife;
      f.sprite.material.opacity = clamp(k * 1.8, 0, 1);
      if (f.life <= 0) {
        this.scene.remove(f.sprite);
        f.sprite.material.map?.dispose();
        f.sprite.material.dispose();
        this.floats.splice(i, 1);
      }
    }

    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i];
      l.life -= dt;
      l.light.intensity = Math.max(0, l.life / l.maxLife) * l.base;
      if (l.life <= 0) {
        this.scene.remove(l.light);
        l.light.dispose();
        this.lights.splice(i, 1);
      }
    }

    for (const c of [this.player, this.enemy]) {
      if (c.aura) {
        c.aura.rotation.y += dt * 2.4;
        c.aura.children.forEach((child, idx) => {
          if (idx < 3) child.rotation.z += dt * (idx % 2 ? 1.2 : -1.6);
          child.scale.setScalar(1 + Math.sin(this.last / 140 + idx) * 0.045);
        });
      }
    }
  }

  private clearCombatFx() {
    for (const p of this.projectiles) this.disposeProjectile(p);
    this.projectiles = [];
    for (const b of this.bursts) {
      this.scene.remove(b.points);
      b.points.geometry.dispose();
      (b.points.material as THREE.Material).dispose();
    }
    this.bursts = [];
    for (const w of this.waves) {
      this.scene.remove(w.mesh);
      w.mesh.geometry.dispose();
      w.mat.dispose();
    }
    this.waves = [];
    for (const f of this.floats) {
      this.scene.remove(f.sprite);
      f.sprite.material.map?.dispose();
      f.sprite.material.dispose();
    }
    this.floats = [];
    for (const l of this.lights) {
      this.scene.remove(l.light);
      l.light.dispose();
    }
    this.lights = [];
    this.buffer = null;
  }

  /* ---------------------------------------------------------------- camera */

  private updateCamera(dt: number) {
    const p = this.player;
    const e = this.enemy;
    const forward = new THREE.Vector3(e.pos.x - p.pos.x, 0, e.pos.z - p.pos.z);
    const distance = Math.max(0.001, forward.length());
    forward.normalize();
    const mid = new THREE.Vector3(
      (p.pos.x + e.pos.x) / 2,
      1.25 + (p.jumpY + e.jumpY) * 0.22,
      (p.pos.z + e.pos.z) / 2
    );

    // A side-on duel lens, perpendicular to the line between the fighters.
    const perp = new THREE.Vector3(forward.z, 0, -forward.x).normalize();
    const duelDist = clamp(5.2 + distance * 0.62, 7.4, 12.2);
    const height = 3.15 + clamp(distance - 4, 0, 10) * 0.05 + (p.jumpY + e.jumpY) * 0.18;
    const candidates = [mid.clone().addScaledVector(perp, duelDist), mid.clone().addScaledVector(perp, -duelDist)];

    const compliance = (pos: THREE.Vector3) => {
      let score = 0;
      for (const o of ARENA_OBSTACLES) score += Math.max(0, o.r + 1.4 - Math.hypot(pos.x - o.x, pos.z - o.z));
      // Prefer the lens that keeps more of the temple in the background.
      score += Math.abs(pos.z + 4) * 0.02;
      score += Math.max(0, Math.abs(pos.x) - 18) * 0.4;
      return score;
    };
    const fightCam = compliance(candidates[0]) <= compliance(candidates[1]) ? candidates[0] : candidates[1];
    fightCam.y = height;

    let desired: THREE.Vector3;
    let look: THREE.Vector3;

    if (this.phase === "end") {
      const angle = this.last / 4200;
      desired = new THREE.Vector3(mid.x + Math.cos(angle) * 6.6, 3.1, mid.z + Math.sin(angle) * 6.6);
      look = mid.clone().setY(1.15);
    } else if (this.phase === "intro") {
      const settleRaw = clamp(this.phaseT / 1.45, 0, 1);
      const settle = 1 - Math.pow(1 - settleRaw, 2.2);
      const hero = fightCam.clone().sub(mid).multiplyScalar(1.34).add(mid).setY(height + 2.1);
      // swing the camera around the fighters as it settles into its mark
      const swing = (1 - settle) * 0.5;
      const rotated = new THREE.Vector3(
        hero.x * Math.cos(swing) - hero.z * Math.sin(swing),
        hero.y,
        hero.x * Math.sin(swing) + hero.z * Math.cos(swing)
      );
      desired = (settle > 0.999 ? hero : rotated).lerp(fightCam, settle);
      look = mid.clone().setY(1.15 + (1 - settle) * 0.7);
    } else {
      desired = fightCam.clone();
      look = mid.clone().setY(1.22);
    }

    if (this.phase === "ko") {
      desired.y += 0.35;
      look.y += 0.18;
    }

    // Never intersect a ruin or leave the platform footprint.
    for (const o of ARENA_OBSTACLES) {
      const dx = desired.x - o.x;
      const dz = desired.z - o.z;
      const d = Math.hypot(dx, dz);
      const clear = o.r + 1.1;
      if (d < clear && d > 0.001) {
        desired.x = o.x + (dx / d) * clear;
        desired.z = o.z + (dz / d) * clear;
      }
    }
    desired.x = clamp(desired.x, -20.4, 20.4);
    desired.z = clamp(desired.z, -15.6, 15.6);
    desired.y = clamp(desired.y, 1.7, 8);

    if (this.snapCamera) {
      this.camera.position.copy(desired);
      this.cameraLook.copy(look);
      this.snapCamera = false;
    } else {
      const lambda = this.phase === "end" ? 2.6 : this.phase === "intro" ? 5.2 : 6;
      this.camera.position.lerp(desired, 1 - Math.exp(-lambda * dt));
      this.cameraLook.lerp(look, 1 - Math.exp(-7 * dt));
    }

    this.shake = Math.max(0, this.shake - dt * 2.4);
    const shakeAmt = this.shake * 0.26;
    this.camera.position.x += (Math.random() - 0.5) * shakeAmt;
    this.camera.position.y += (Math.random() - 0.5) * shakeAmt;
    this.camera.position.z += (Math.random() - 0.5) * shakeAmt;
    this.camera.lookAt(this.cameraLook);
    const targetFov = this.phase === "intro" ? 50 : 51 + clamp(distance - 5, 0, 10) * 0.35;
    this.camera.fov = damp(this.camera.fov, targetFov, 3, dt);
    this.camera.updateProjectionMatrix();
  }

  private updateShadows() {
    for (const c of [this.player, this.enemy]) {
      c.shadow.position.set(c.pos.x, 0.024, c.pos.z);
      const scale = 1 - clamp(c.jumpY / 5, 0, 0.5);
      c.shadow.scale.setScalar(scale);
      const mat = c.shadow.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.5 * scale;
    }
  }

  /* ------------------------------------------------------------------ meta */

  setPaused(v: boolean) {
    this.paused = v;
    this.emitHud();
    if (!v) this.last = performance.now();
  }

  setMuted(v: boolean) {
    this.muted = v;
    sfx.setMuted(v);
    this.emitHud();
  }

  private announce(text: string, sub: string | undefined, tone: Announcement["tone"]) {
    this.opts.onAnnounce({ id: ++this.announceId, text, sub, tone });
  }

  private combatSnapshot(c: Combatant): CombatSnapshot {
    return {
      hp: c.hp,
      maxHp: c.maxHp,
      ki: c.ki,
      combo: c.combo,
      roundsWon: c === this.player ? this.scores.player : this.scores.opponent,
      buffed: c.buffTime > 0,
      cooldowns: c.cooldowns.map((v) => Math.max(0, v)),
      hpGhost: c.hp,
    };
  }

  private snapshot(): HudSnapshot {
    return {
      player: this.combatSnapshot(this.player),
      opponent: this.combatSnapshot(this.enemy),
      timer: Math.ceil(this.timer),
      round: this.round,
      maxRounds: MAX_ROUNDS,
      phase: this.phase,
      paused: this.paused,
      muted: this.muted,
    };
  }

  private emitHud() {
    if (this.disposed) return;
    this.opts.onHud(this.snapshot());
  }

  private resize = () => {
    const canvas = this.opts.canvas;
    const w = canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || canvas.parentElement?.clientHeight || window.innerHeight;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.resizeObserver?.disconnect();
    this.clearCombatFx();
    this.removeAura(this.player);
    this.removeAura(this.enemy);
    this.player.rig.dispose();
    this.enemy.rig.dispose();
    (this.player.shadow.material as THREE.Material).dispose();
    (this.enemy.shadow.material as THREE.Material).dispose();
    this.player.shadow.geometry.dispose();
    this.enemy.shadow.geometry.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else if (obj.material !== undefined) obj.material.dispose();
      }
      if (obj instanceof THREE.Sprite) obj.material.dispose();
      if (obj instanceof THREE.Points) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });
    this.renderer.dispose();
  }
}
