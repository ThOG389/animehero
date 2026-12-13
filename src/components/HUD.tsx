import { useMemo, useRef, useState, type CSSProperties } from "react";
import type { Fighter, HudSnapshot } from "@/game/data";
import { Bolt, Keyboard, Pause, Shield, Volume, VolumeOff } from "./Icons";

interface HUDProps {
  hud: HudSnapshot;
  player: Fighter;
  opponent: Fighter;
  stage: string;
  onSkill: (index: number) => void;
  onPause: () => void;
  onMute: () => void;
}

function ScorePips({ won, reverse }: { won: number; reverse?: boolean }) {
  return (
    <div className={`flex items-center gap-1 ${reverse ? "flex-row-reverse" : ""}`} aria-label={`${won} rounds won`}>
      {[0, 1].map((i) => (
        <span
          key={i}
          className={`h-1.5 w-4 -skew-x-[20deg] border ${
            i < won ? "border-teal bg-teal shadow-[0_0_10px_rgba(61,242,207,0.8)]" : "border-white/25 bg-white/5"
          }`}
        />
      ))}
    </div>
  );
}

function NamePlate({
  fighter,
  side,
  hud,
}: {
  fighter: Fighter;
  side: "player" | "opponent";
  hud: HudSnapshot;
}) {
  const stats = side === "player" ? hud.player : hud.opponent;
  const reverse = side === "opponent";
  const pct = Math.max(0, Math.min(100, (stats.hp / stats.maxHp) * 100));
  const ki = Math.max(0, Math.min(100, stats.ki));
  const accent = fighter.colors.gi;

  return (
    <div className={`flex items-start gap-2.5 sm:gap-3 ${reverse ? "flex-row-reverse" : ""}`}>
      <div className="relative shrink-0">
        <div className="portrait-frame h-[68px] w-[62px] sm:h-[86px] sm:w-[80px]">
          <img
            src={fighter.portrait}
            alt={fighter.name}
            className="h-full w-full object-cover object-top"
            style={{ objectPosition: "50% 18%" }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: `linear-gradient(200deg, transparent 45%, ${accent}33)` }}
          />
        </div>
        <span
          className={`absolute -bottom-1 ${reverse ? "right-0" : "left-0"} bg-ink/95 px-1.5 font-display text-[9px] font-bold tracking-[0.2em] text-teal`}
        >
          {side === "player" ? "P1" : "CPU"}
        </span>
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className={`flex items-end justify-between gap-3 ${reverse ? "flex-row-reverse" : ""}`}>
          <div className={`flex min-w-0 items-baseline gap-2 ${reverse ? "flex-row-reverse" : ""}`}>
            <span className="hud-player-name truncate text-[1.45rem] leading-none text-white sm:text-[2rem]">
              {fighter.name}
            </span>
            {stats.buffed && (
              <span className="shrink-0 border border-amber/50 bg-amber/15 px-1.5 py-0.5 font-display text-[8px] font-bold tracking-[0.16em] text-amber">
                POWERED
              </span>
            )}
          </div>
          <ScorePips won={stats.roundsWon} reverse={reverse} />
        </div>
        <div
          className={`mb-1 mt-0.5 truncate font-display text-[9px] font-semibold uppercase tracking-[0.28em] text-white/55 sm:text-[10px] ${
            reverse ? "text-right" : ""
          }`}
        >
          {fighter.epithet}
        </div>

        <div style={{ transform: reverse ? "scaleX(-1)" : undefined }}>
          <div className="hp-frame">
            <div className="hp-track">
              <div className="hp-ghost" style={{ width: `${pct}%` }} />
              <div className="hp-value" style={{ width: `${pct}%` }} />
              <div className="hp-ticks" />
            </div>
          </div>
        </div>

        <div className={`mt-1.5 flex items-center gap-2 ${reverse ? "flex-row-reverse" : ""}`}>
          <span className="font-display text-[9px] font-bold tracking-[0.2em] text-cyan/80">KI</span>
          <div className="ki-track flex-1">
            <div className={`ki-value ${ki > 79 ? "hot" : ""}`} style={{ width: `${ki}%` }} />
          </div>
          <span className="font-display text-[9px] tracking-wider text-white/35 tabular-nums">
            {Math.round(stats.hp)}
          </span>
        </div>
      </div>
    </div>
  );
}

function Timer({ hud, player, opponent, onPause, onMute }: {
  hud: HudSnapshot;
  player: Fighter;
  opponent: Fighter;
  onPause: () => void;
  onMute: () => void;
}) {
  const time = String(Math.max(0, hud.timer)).padStart(2, "0");
  const urgent = hud.timer <= 10 && hud.phase === "fight";
  return (
    <div className="flex w-[84px] shrink-0 flex-col items-center sm:w-[112px]">
      <div className="mb-0.5 flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[0.25em] text-white/45 sm:text-[9px]">
        <span className="text-teal">Round {hud.round}</span>
        <span className="text-white/20">/</span>
        <span>{hud.maxRounds}</span>
      </div>
      <div
        className={`relative flex h-[56px] w-full items-center justify-center border border-white/15 bg-ink/60 backdrop-blur-md sm:h-[76px] ${
          urgent ? "border-crimson/50" : ""
        }`}
        style={{ clipPath: "polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))" }}
      >
        <span className="absolute left-1 top-1 h-1 w-1 bg-teal/70" />
        <span className="absolute bottom-1 right-1 h-1 w-1 bg-teal/70" />
        <span
          className={`display-title bg-gradient-to-b from-white via-white to-white/50 bg-clip-text text-[2.6rem] text-transparent drop-shadow-[0_3px_14px_rgba(0,0,0,0.7)] tabular-nums sm:text-[4rem] ${
            urgent ? "from-crimson via-crimson to-crimson/60" : ""
          }`}
        >
          {time}
        </span>
      </div>
      <div className="mt-1 flex w-full items-center justify-between gap-1">
        <button className="icon-btn !h-6 !w-6" onClick={onPause} aria-label="Pause match" title="Pause (Esc)">
          <Pause size={11} />
        </button>
        <span className="font-display text-[7px] font-semibold uppercase tracking-[0.22em] text-white/35">
          Best of 3
        </span>
        <button className="icon-btn !h-6 !w-6" onClick={onMute} aria-label={hud.muted ? "Unmute" : "Mute"} title="Toggle sound">
          {hud.muted ? <VolumeOff size={11} /> : <Volume size={11} />}
        </button>
      </div>
      <div className="mt-1 hidden items-center gap-1.5 font-display text-[8px] font-bold uppercase tracking-[0.16em] sm:flex">
        <span style={{ color: player.colors.gi }}>{player.first}</span>
        <span className="text-white/20">vs</span>
        <span style={{ color: opponent.colors.gi }}>{opponent.first}</span>
      </div>
    </div>
  );
}

function SkillDeck({
  player,
  hud,
  onSkill,
}: {
  player: Fighter;
  hud: HudSnapshot;
  onSkill: (index: number) => void;
}) {
  return (
    <div className="pointer-events-auto flex w-max flex-col gap-1.5">
      <div className="flex items-center gap-2 pl-1">
        <span className="h-px w-6 bg-teal/60" />
        <span className="eyebrow !text-[9px] !tracking-[0.3em]">Signature moves</span>
      </div>
      {player.skills.map((skill, i) => {
        const cd = hud.player.cooldowns[i] ?? 0;
        const ready = cd <= 0 && hud.player.ki >= skill.cost && hud.phase === "fight";
        const recharge = ready ? 100 : Math.max(0, 100 - (cd / skill.cooldown) * 100);
        return (
          <button
            key={skill.name}
            onClick={() => onSkill(i)}
            className={`skill-chip ${ready ? "ready" : ""} ${cd > 0 ? "cooling" : ""}`}
            style={{ "--skill-color": skill.color } as CSSProperties}
            aria-label={`Use ${skill.name}`}
          >
            <span className="skill-key font-display">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="shrink-0 text-[10px] leading-none" style={{ color: skill.color }}>
                  {skill.glyph}
                </span>
                <span className="block truncate font-display text-[13px] font-bold uppercase leading-tight tracking-[0.08em] text-white">
                  {skill.name}
                </span>
              </span>
              <span className="block font-display text-[8px] uppercase tracking-[0.18em] text-white/40">
                {skill.cost} KI <span className="text-white/20">·</span> {skill.type}
              </span>
            </span>
            <span
              className="shrink-0 font-display text-[10px] font-semibold tabular-nums"
              style={{ color: cd > 0 ? "rgba(255,255,255,0.45)" : skill.color }}
            >
              {cd > 0 ? `${cd.toFixed(1)}s` : "READY"}
            </span>
            <span className="skill-meter">
              <i style={{ width: `${recharge}%` }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ControlLegend() {
  const rows = [
    ["WASD", "Move / strafe"],
    ["J · K", "Light · Heavy"],
    ["L", "Guard"],
    ["SPACE", "Jump"],
    ["SHIFT", "Dash"],
    ["1 – 4", "Signature move"],
  ];
  return (
    <div className="hidden items-end gap-3 lg:flex">
      <div className="hud-glass clip-notch-sm px-4 py-3">
        <div className="mb-2 flex items-center gap-2 text-teal/80">
          <Keyboard size={13} />
          <span className="font-display text-[9px] font-bold uppercase tracking-[0.26em]">Combat controls</span>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-1">
          {rows.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-3 text-[10px]">
              <span className="rounded-sm border border-white/15 bg-white/5 px-1.5 py-0.5 font-display font-semibold tracking-wider text-white/80">
                {key}
              </span>
              <span className="text-white/40">{label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex h-10 w-10 items-center justify-center border border-teal/30 bg-ink/60 text-teal clip-notch-sm" title="Guard">
          <Shield size={16} />
        </div>
        <div className="flex h-10 w-10 items-center justify-center border border-amber/30 bg-ink/60 text-amber clip-notch-sm" title="Special moves charged by striking">
          <Bolt size={16} />
        </div>
      </div>
    </div>
  );
}

export function HUD({ hud, player, opponent, onSkill, onPause, onMute }: HUDProps) {
  const combo = hud.player.combo;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* Legibility gradients */}
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-ink/80 via-ink/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent" />

      <div className="absolute inset-x-0 top-0 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="mx-auto flex max-w-[1460px] items-start gap-2 sm:gap-4">
          <div className="min-w-0 flex-1">
            <NamePlate fighter={player} side="player" hud={hud} />
          </div>
          <Timer hud={hud} player={player} opponent={opponent} onPause={onPause} onMute={onMute} />
          <div className="min-w-0 flex-1">
            <NamePlate fighter={opponent} side="opponent" hud={hud} />
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-3 pb-3 sm:px-5 sm:pb-4">
        <SkillDeck player={player} hud={hud} onSkill={onSkill} />
        <div className="flex flex-col items-end gap-3">
          {combo >= 2 && (
            <div key={combo} className="float-in mr-1 text-right">
              <div className="display-title text-[2.6rem] leading-none text-white drop-shadow-[0_2px_16px_rgba(61,242,207,0.5)] sm:text-[3.6rem]">
                {combo}
                <span className="ml-1 font-display text-base not-italic tracking-[0.18em] text-teal sm:text-xl">HITS</span>
              </div>
              <div className="font-display text-[9px] uppercase tracking-[0.35em] text-white/50">Combo</div>
            </div>
          )}
          <ControlLegend />
        </div>
      </div>

      <div className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 items-center gap-3 text-white/30 md:flex">
        <span className="font-display text-[9px] uppercase tracking-[0.3em]">Temple of the Fallen Sun</span>
        <span className="h-1 w-1 rotate-45 bg-teal/60" />
        <span className="font-display text-[9px] uppercase tracking-[0.3em]">{hud.phase === "fight" ? "Battle live" : "Cinematic"}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ touch deck */

const PadButton = ({
  children,
  onDown,
  onUp,
  className = "",
  label,
}: {
  children: React.ReactNode;
  onDown: () => void;
  onUp?: () => void;
  className?: string;
  label: string;
}) => (
  <button
    aria-label={label}
    className={`pointer-events-auto grid touch-none place-items-center border border-white/20 bg-ink/70 font-display text-xs font-bold uppercase text-white/80 backdrop-blur-md active:border-teal active:bg-teal/25 active:text-teal ${className}`}
    onPointerDown={(e) => {
      e.preventDefault();
      onDown();
    }}
    onPointerUp={() => onUp?.()}
    onPointerLeave={() => onUp?.()}
    onPointerCancel={() => onUp?.()}
  >
    {children}
  </button>
);

export function TouchControls({
  onMove,
  onAttack,
  onSkill,
  onJump,
  onDash,
  onBlock,
  player,
  hud,
}: {
  onMove: (x: number, y: number) => void;
  onAttack: (kind: "light" | "heavy") => void;
  onSkill: (i: number) => void;
  onJump: () => void;
  onDash: () => void;
  onBlock: (v: boolean) => void;
  player: Fighter;
  hud: HudSnapshot;
}) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeId = useRef<number | null>(null);

  const update = (e: React.PointerEvent) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (e.clientX - cx) / (rect.width / 2);
    let dy = (e.clientY - cy) / (rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx, -dy);
  };

  const skills = useMemo(
    () =>
      player.skills.map((skill, i) => ({
        ...skill,
        i,
        ready: (hud.player.cooldowns[i] ?? 0) <= 0 && hud.player.ki >= skill.cost,
      })),
    [player, hud.player.cooldowns, hud.player.ki]
  );

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 md:hidden">
      <div className="mb-2 flex justify-center gap-1.5 px-3">
        {skills.map((skill) => (
          <button
            key={skill.name}
            onPointerDown={(e) => {
              e.preventDefault();
              if (skill.ready) onSkill(skill.i);
            }}
            className={`pointer-events-auto flex h-12 flex-1 max-w-[88px] flex-col items-center justify-center gap-0.5 border bg-ink/80 backdrop-blur-md ${
              skill.ready ? "border-white/25 text-white" : "border-white/10 text-white/30"
            }`}
            style={skill.ready ? { borderColor: `${skill.color}88`, boxShadow: `inset 0 0 16px -8px ${skill.color}` } : undefined}
            aria-label={skill.name}
          >
            <span className="font-display text-base font-bold" style={{ color: skill.ready ? skill.color : undefined }}>
              {skill.glyph}
            </span>
            <span className="font-display text-[8px] font-semibold uppercase tracking-wider">
              {skill.short}
            </span>
          </button>
        ))}
      </div>
      <div className="flex items-end justify-between px-4 pb-4">
        <div
          ref={padRef}
          className="pointer-events-auto relative flex h-[104px] w-[104px] touch-none items-center justify-center rounded-full border border-white/15 bg-ink/45 backdrop-blur-sm"
          onPointerDown={(e) => {
            activeId.current = e.pointerId;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            update(e);
          }}
          onPointerMove={(e) => {
            if (activeId.current === e.pointerId) update(e);
          }}
          onPointerUp={() => {
            activeId.current = null;
            setKnob({ x: 0, y: 0 });
            onMove(0, 0);
          }}
          onPointerCancel={() => {
            activeId.current = null;
            setKnob({ x: 0, y: 0 });
            onMove(0, 0);
          }}
        >
          <div className="absolute inset-3 rounded-full border border-white/10" />
          <div className="absolute left-1/2 top-1 h-4 w-px -translate-x-1/2 bg-teal/35" />
          <div className="absolute bottom-1 left-1/2 h-4 w-px -translate-x-1/2 bg-teal/35" />
          <div className="absolute left-1 top-1/2 h-px w-4 -translate-y-1/2 bg-teal/35" />
          <div className="absolute right-1 top-1/2 h-px w-4 -translate-y-1/2 bg-teal/35" />
          <div
            className="h-10 w-10 rounded-full border border-teal/50 bg-teal/20 shadow-[0_0_18px_rgba(61,242,207,0.25)]"
            style={{ transform: `translate(${knob.x * 24}px, ${knob.y * 24}px)` }}
          />
        </div>

        <div className="grid grid-cols-3 grid-rows-2 gap-1.5">
          <PadButton label="Jump" onDown={onJump} className="col-start-2 row-start-1 h-10 w-10 !rounded-full">
            ↑
          </PadButton>
          <PadButton label="Dash" onDown={onDash} className="col-start-1 row-start-2 h-10 w-10 !rounded-full">
            ⇧
          </PadButton>
          <PadButton
            label="Light attack"
            onDown={() => onAttack("light")}
            className="col-start-2 row-start-2 h-14 w-14 !rounded-full !border-teal/60 !bg-teal/20 text-base !text-teal"
          >
            J
          </PadButton>
          <PadButton
            label="Heavy attack"
            onDown={() => onAttack("heavy")}
            className="col-start-3 row-start-2 h-14 w-14 !rounded-full !border-crimson/60 !bg-crimson/20 text-base !text-crimson"
          >
            K
          </PadButton>
          <PadButton
            label="Guard"
            onDown={() => onBlock(true)}
            onUp={() => onBlock(false)}
            className="col-start-3 row-start-1 h-10 w-10 !rounded-full"
          >
            L
          </PadButton>
        </div>
      </div>
    </div>
  );
}
