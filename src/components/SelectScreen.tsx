import type { CSSProperties } from "react";
import { ARENA_ART, DIFFICULTIES, FIGHTERS, type Difficulty, type Fighter, type FighterId } from "@/game/data";
import { sfx } from "@/game/audio";
import { ArrowLeft, ArrowRight, Bolt, Check, Shield, Sparkles, Swords, Target, Users } from "./Icons";

interface SelectScreenProps {
  playerId: FighterId;
  opponentId: FighterId;
  difficulty: Difficulty;
  onPlayer: (id: FighterId) => void;
  onOpponent: (id: FighterId) => void;
  onDifficulty: (d: Difficulty) => void;
  onBack: () => void;
  onFight: () => void;
}

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="relative h-7 w-7">
      <div className="absolute inset-y-0 left-0 w-[6px] -skew-x-[20deg] bg-teal" />
      <div className="absolute inset-y-[6px] left-3 right-0 -skew-x-[20deg] border border-white/70" />
    </div>
    <div className="font-display text-base font-extrabold italic leading-none tracking-wider">
      SHONEN <span className="text-teal">CLASH</span>
    </div>
  </div>
);

function StatLine({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 font-display text-[8px] font-semibold uppercase tracking-[0.2em] text-white/35">{label}</span>
      <span className="flex h-[3px] flex-1 gap-[3px]">
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className="flex-1"
            style={{
              background: i < value ? color : "rgba(255,255,255,0.1)",
              boxShadow: i < value ? `0 0 7px ${color}55` : undefined,
            }}
          />
        ))}
      </span>
      <span className="w-3 text-right font-display text-[9px] font-bold tabular-nums text-white/35">{value}</span>
    </div>
  );
}

function FighterPanel({
  fighter,
  role,
  onSelect,
}: {
  fighter: Fighter;
  role: "player" | "opponent";
  onSelect: (id: FighterId) => void;
}) {
  const accent = role === "player" ? fighter.colors.gi : "#ffc15e";
  const style = { "--accent": accent } as CSSProperties;
  return (
    <div className="flex flex-col" style={style}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="grid h-5 w-5 place-items-center font-display text-[9px] font-bold text-ink"
            style={{ background: accent, clipPath: "polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%)" }}
          >
            {role === "player" ? "1P" : "AI"}
          </span>
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-white/60">
            {role === "player" ? "Your fighter" : "Your rival"}
          </span>
        </div>
        <span className="flex items-center gap-1.5 font-display text-[8px] uppercase tracking-[0.2em] text-white/30">
          {role === "player" ? <><Shield size={10} /> Manual</> : <><Bolt size={10} /> Adaptive</>}
        </span>
      </div>

      <div className="relative overflow-hidden border border-white/15 bg-panel/70">
        <div className="relative h-[clamp(190px,34vh,330px)] overflow-hidden">
          <img key={fighter.id} src={fighter.portrait} alt={fighter.name} className="float-in h-full w-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/15 to-transparent" />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-30 mix-blend-screen"
            style={{ background: `linear-gradient(to top, ${accent}55, transparent)` }}
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
            <span className="border border-white/20 bg-ink/60 px-2 py-1 font-display text-[8px] font-semibold uppercase tracking-[0.24em] text-white/70 backdrop-blur">
              {fighter.universe}
            </span>
            <span
              className="flex items-center gap-1.5 border bg-ink/60 px-2 py-1 font-display text-[8px] font-bold uppercase tracking-[0.18em] backdrop-blur"
              style={{ borderColor: `${accent}66`, color: accent }}
            >
              <span className="h-1 w-1 rounded-full" style={{ background: accent }} />
              {role === "player" ? "Selected" : "CPU"}
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 p-3.5">
            <div className="font-display text-[8px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
              {fighter.epithet}
            </div>
            <div className="flex items-end justify-between">
              <div className="font-display text-5xl font-extrabold italic uppercase leading-[0.85] text-white sm:text-[3.6rem]">
                {fighter.name}
              </div>
              <div className="mb-1 text-right font-display text-[9px] uppercase tracking-[0.18em] text-white/40">
                {fighter.id === "goku" ? "Earth's Strongest" : fighter.id === "luffy" ? "Straw Hat" : fighter.id === "naruto" ? "Hokage path" : "Soul reaper"}
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-1.5 border-t border-white/10 px-3.5 py-3">
          <StatLine label="Power" value={fighter.stats.power} color={accent} />
          <StatLine label="Speed" value={fighter.stats.speed} color={accent} />
          <StatLine label="Skill" value={fighter.stats.technique} color={accent} />
        </div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {FIGHTERS.map((f) => {
          const active = f.id === fighter.id;
          return (
            <button
              key={f.id}
              onClick={() => {
                sfx.select();
                onSelect(f.id);
              }}
              className={`group relative overflow-hidden border transition ${
                active ? "border-white/60 bg-white/[0.08]" : "border-white/10 bg-ink/50 hover:border-white/30"
              }`}
              aria-pressed={active}
              title={`${f.name} — ${f.epithet}`}
            >
              <div className="relative h-14 w-full overflow-hidden">
                <img
                  src={f.portrait}
                  alt=""
                  className={`h-full w-full object-cover object-top transition duration-300 ${
                    active ? "" : "opacity-65 grayscale-[0.55] group-hover:opacity-100 group-hover:grayscale-0"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 to-transparent" />
                <span className="absolute inset-x-0 bottom-1 truncate px-1 text-center font-display text-[8px] font-bold uppercase tracking-[0.14em] text-white/80">
                  {f.name}
                </span>
                {active && <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: accent }} />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1">
        {fighter.skills.map((s, i) => (
          <div
            key={s.name}
            className="flex items-center gap-1.5 border border-white/10 bg-ink/40 px-1.5 py-1"
            title={s.description}
          >
            <span
              className="grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[7px]"
              style={{ borderColor: s.color, color: s.color }}
            >
              {s.glyph}
            </span>
            <span className="truncate font-display text-[8px] font-semibold uppercase tracking-wider text-white/50">
              {s.short}
            </span>
            <span className="ml-auto font-display text-[7px] text-white/20">{i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SelectScreen({
  playerId,
  opponentId,
  difficulty,
  onPlayer,
  onOpponent,
  onDifficulty,
  onBack,
  onFight,
}: SelectScreenProps) {
  const player = FIGHTERS.find((f) => f.id === playerId) ?? FIGHTERS[0];
  const opponent = FIGHTERS.find((f) => f.id === opponentId) ?? FIGHTERS[1];
  const diff = DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1];

  return (
    <div className="relative min-h-[100dvh] overflow-y-auto bg-ink">
      <div className="fixed inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: `url(${ARENA_ART})` }} aria-hidden />
      <div className="fixed inset-0 bg-gradient-to-br from-ink via-ink/92 to-deep/85" aria-hidden />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(61,242,207,0.08),transparent_60%)]" aria-hidden />
      <div className="tech-grid fixed inset-0 opacity-30" aria-hidden />

      <div className="relative mx-auto flex min-h-[100dvh] max-w-[1540px] flex-col px-4 pb-5 pt-3 sm:px-7 lg:px-10">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                sfx.ui();
                onBack();
              }}
              className="icon-btn"
              aria-label="Back to main menu"
            >
              <ArrowLeft size={15} />
            </button>
            <Logo />
          </div>
          <div className="hidden items-center gap-6 font-display text-[9px] font-semibold uppercase tracking-[0.26em] text-white/35 md:flex">
            <span className="flex items-center gap-1.5 text-teal">
              <span className="grid h-4 w-4 place-items-center rounded-full border border-teal/60 text-[8px] text-teal">1</span>
              Fighter
            </span>
            <span className="h-px w-8 bg-white/15" />
            <span className="flex items-center gap-1.5">
              <span className="grid h-4 w-4 place-items-center rounded-full border border-white/20 text-[8px]">2</span>
              Setup
            </span>
            <span className="h-px w-8 bg-white/15" />
            <span className="flex items-center gap-1.5">
              <span className="grid h-4 w-4 place-items-center rounded-full border border-white/20 text-[8px]">3</span>
              Fight
            </span>
          </div>
          <div className="flex items-center gap-2 font-display text-[9px] uppercase tracking-[0.2em] text-white/35">
            <Users size={13} /> Exhibition
          </div>
        </header>

        <div className="mb-2 mt-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="eyebrow">Match setup</div>
            <h1 className="display-title text-4xl text-white sm:text-5xl">
              Choose your <span className="text-teal">fighter</span>
            </h1>
          </div>
          <p className="max-w-sm font-display text-[10px] uppercase leading-relaxed tracking-[0.16em] text-white/35">
            Best of three · 99 seconds · No items, no mercy
          </p>
        </div>

        <div className="grid flex-1 gap-3 pt-2 lg:grid-cols-[minmax(0,1fr)_310px_minmax(0,1fr)] lg:gap-5">
          <div className="order-1">
            <FighterPanel
              fighter={player}
              role="player"
              onSelect={(id) => {
                sfx.unlock();
                onPlayer(id);
              }}
            />
          </div>

          <div className="order-3 flex flex-col gap-3 lg:order-2">
            <div className="hud-glass relative flex flex-col p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-display text-[9px] font-bold uppercase tracking-[0.28em] text-white/45">The stage</span>
                <span className="font-display text-[8px] uppercase tracking-[0.2em] text-teal">01 / 01</span>
              </div>
              <div className="relative h-28 overflow-hidden border border-white/15 sm:h-32">
                <img src={ARENA_ART} alt="Temple of the Fallen Sun" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
                <div className="absolute bottom-2 left-3 right-3">
                  <div className="font-display text-base font-bold italic uppercase leading-none text-white">Temple of the Fallen Sun</div>
                  <div className="mt-1 flex items-center gap-2 font-display text-[8px] uppercase tracking-[0.2em] text-white/50">
                    <span className="h-1 w-1 rotate-45 bg-amber" /> Golden hour · Floating ruins
                  </div>
                </div>
              </div>

              <div className="my-3 h-px bg-white/10" />

              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-[9px] font-bold uppercase tracking-[0.28em] text-white/45">Rival A.I.</span>
                <span className="flex items-center gap-1 font-display text-[8px] uppercase tracking-[0.2em] text-amber">
                  <Target size={10} /> {diff.label}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      sfx.ui();
                      onDifficulty(d.id);
                    }}
                    className={`flex items-center justify-between border px-3 py-2 text-left transition ${
                      d.id === difficulty
                        ? "border-teal/60 bg-teal/10"
                        : "border-white/10 bg-ink/30 hover:border-white/25"
                    }`}
                  >
                    <span>
                      <span className={`block font-display text-[12px] font-bold uppercase tracking-[0.16em] ${d.id === difficulty ? "text-teal" : "text-white/70"}`}>
                        {d.label}
                      </span>
                      <span className="block text-[9px] text-white/35">{d.blurb}</span>
                    </span>
                    {d.id === difficulty ? <Check size={13} className="text-teal" /> : <span className="h-3 w-3 rounded-full border border-white/20" />}
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-px border border-white/10 bg-white/10">
                <div className="bg-ink/60 px-2.5 py-2 text-center">
                  <div className="font-display text-lg font-bold italic leading-none text-white">2 / 3</div>
                  <div className="font-display text-[7px] uppercase tracking-[0.2em] text-white/30">Rounds</div>
                </div>
                <div className="bg-ink/60 px-2.5 py-2 text-center">
                  <div className="font-display text-lg font-bold italic leading-none text-white">99</div>
                  <div className="font-display text-[7px] uppercase tracking-[0.2em] text-white/30">Seconds</div>
                </div>
              </div>
            </div>

            <button
              className="btn-primary w-full !py-4 text-base"
              onClick={() => {
                sfx.unlock();
                sfx.select();
                onFight();
              }}
            >
              <Swords size={18} /> Fight <ArrowRight size={16} />
            </button>
            <div className="text-center font-display text-[8px] uppercase tracking-[0.24em] text-white/25">
              {player.name} <span className="text-white/15">vs</span> {opponent.name} · {diff.label} A.I.
            </div>
          </div>

          <div className="order-2 lg:order-3">
            <FighterPanel
              fighter={opponent}
              role="opponent"
              onSelect={(id) => {
                sfx.unlock();
                onOpponent(id);
              }}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
          <div className="flex items-center gap-4 font-display text-[8px] uppercase tracking-[0.2em] text-white/30">
            <span className="flex items-center gap-1"><Sparkles size={10} className="text-teal" /> Real-time 3D</span>
            <span className="flex items-center gap-1"><Shield size={10} className="text-teal" /> Guard system</span>
            <span className="hidden items-center gap-1 sm:flex"><Bolt size={10} className="text-teal" /> 16 signature moves</span>
          </div>
          <span className="font-display text-[8px] uppercase tracking-[0.2em] text-white/20">
            Click a portrait to swap · Esc to return
          </span>
        </div>
      </div>
    </div>
  );
}
