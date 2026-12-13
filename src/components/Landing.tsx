import { useEffect, useState } from "react";
import { ARENA_ART, FIGHTERS, type FighterId } from "@/game/data";
import { sfx } from "@/game/audio";
import {
  ArrowRight,
  Bolt,
  ChevronLeft,
  ChevronRight,
  Close,
  Flame,
  Keyboard,
  Play,
  Shield,
  Sparkles,
  Swords,
  Target,
} from "./Icons";

const Logo = ({ small = false }: { small?: boolean }) => (
  <div className="flex items-center gap-3">
    <div className={`relative ${small ? "h-7 w-7" : "h-9 w-9"}`}>
      <div className="absolute inset-y-0 left-0 w-[7px] -skew-x-[20deg] bg-teal shadow-[0_0_18px_rgba(61,242,207,0.45)]" />
      <div className="absolute inset-y-[7px] left-[13px] right-0 -skew-x-[20deg] border border-white/70" />
      <div className="absolute bottom-0 right-0 h-[7px] w-[7px] bg-white/80" />
    </div>
    <div>
      <div className={`font-display font-extrabold italic leading-none tracking-[0.03em] ${small ? "text-lg" : "text-xl sm:text-2xl"}`}>
        SHONEN <span className="text-teal">CLASH</span>
      </div>
      <div className="mt-1 font-display text-[7px] font-semibold uppercase tracking-[0.42em] text-white/40 sm:text-[8px]">
        Three.js Arena Fighter
      </div>
    </div>
  </div>
);

const StatRow = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="flex items-center gap-2.5">
    <span className="w-14 font-display text-[9px] font-semibold uppercase tracking-[0.22em] text-white/45">{label}</span>
    <span className="flex flex-1 gap-1">
      {Array.from({ length: 10 }).map((_, i) => (
        <span
          key={i}
          className="h-[3px] flex-1"
          style={{ background: i < value ? color : "rgba(255,255,255,0.12)", boxShadow: i < value ? `0 0 8px ${color}66` : undefined }}
        />
      ))}
    </span>
    <span className="w-4 font-display text-[10px] font-bold tabular-nums text-white/50">{value}</span>
  </div>
);

function ManualModal({ onClose, onStart }: { onClose: () => void; onStart: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const moves: [string, string, string][] = [
    ["W A S D", "Move / approach / strafe", "WASD"],
    ["J", "Light strike — chain up to 3 hits", "J"],
    ["K", "Heavy strike — slower, hits hard", "K"],
    ["L", "Guard — cuts incoming damage", "L"],
    ["SPACE", "Jump", "SPACE"],
    ["SHIFT", "Dash — close distance fast", "SHIFT"],
    ["1 – 4", "Fire your signature specials", "1"],
    ["ESC", "Pause the match", "ESC"],
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-md" onClick={onClose}>
      <div
        className="float-in hud-glass relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto p-6 sm:p-9"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute right-0 top-0 h-32 w-32 bg-gradient-to-bl from-teal/15 to-transparent" />
        <button className="icon-btn absolute right-4 top-4" onClick={onClose} aria-label="Close manual">
          <Close size={16} />
        </button>
        <div className="eyebrow">Combat manual</div>
        <h2 className="display-title mt-1 text-5xl text-white sm:text-6xl">
          Fight<span className="text-teal">.</span> Adapt<span className="text-teal">.</span> Win<span className="text-teal">.</span>
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/55">
          Every fighter shares a core moveset, but their signature specials define the match. Build ki by connecting
          strikes, read your rival&apos;s timing, and take two of three rounds to claim the temple.
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-3 flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
              <Keyboard size={13} /> Inputs
            </div>
            <div className="space-y-1.5">
              {moves.map(([key, desc]) => (
                <div key={key} className="flex items-center gap-3 border-b border-white/[0.06] pb-1.5">
                  <span className="w-[72px] shrink-0 border border-white/15 bg-white/[0.04] px-1.5 py-1 text-center font-display text-[10px] font-bold tracking-wider text-white/85">
                    {key}
                  </span>
                  <span className="text-[12px] text-white/55">{desc}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-3 flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-white/40">
              <Target size={13} /> Battle flow
            </div>
            <div className="space-y-3">
              {[
                ["01", "Pressure", "Approach behind a guard or dash in after a whiffed strike."],
                ["02", "Build ki", "Landing hits and blocking both generate ki. Specials cost ki."],
                ["03", "Finish", "The Spirit Bomb–class finisher needs a full meter. Save it for the kill."],
              ].map(([n, t, d]) => (
                <div key={n} className="flex gap-3">
                  <span className="font-display text-base font-bold italic text-teal/70">{n}</span>
                  <div>
                    <div className="font-display text-sm font-bold uppercase tracking-wider text-white/80">{t}</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-white/45">{d}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 border border-teal/25 bg-teal/[0.06] p-3">
              <div className="flex items-center gap-2 font-display text-[9px] font-bold uppercase tracking-[0.24em] text-teal">
                <Sparkles size={12} /> Pro tip
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-white/50">
                Buff specials are active for 7 seconds. Activate, rush in, and unload your heaviest combo.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <button className="btn-primary flex-1" onClick={onStart}>
            <Play size={15} /> Enter the arena
          </button>
          <button className="btn-ghost flex-1" onClick={onClose}>
            Back to briefing
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Landing({ onStart }: { onStart: (id?: FighterId) => void }) {
  const [featured, setFeatured] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);
  const fighter = FIGHTERS[featured];
  const accent = fighter.colors.gi;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (manualOpen) return;
      if (e.key === "Enter") {
        sfx.select();
        onStart(fighter.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fighter.id, manualOpen, onStart]);

  const cycle = (dir: number) => {
    sfx.ui();
    setFeatured((f) => (f + dir + FIGHTERS.length) % FIGHTERS.length);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ink text-frost">
      {/* ---------------------------------------------------------- hero */}
      <section className="relative flex min-h-[100dvh] flex-col overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${ARENA_ART})` }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/20" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/70" aria-hidden />
        <div className="tech-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="noise-overlay pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute -right-32 top-1/4 h-[36rem] w-[36rem] rounded-full opacity-25 blur-[120px] transition-colors duration-700"
          style={{ background: accent }}
          aria-hidden
        />

        <header className="relative z-30 border-b border-white/10">
          <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
            <Logo />
            <nav className="hidden items-center gap-8 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50 lg:flex">
              <a href="#fighters" className="transition hover:text-teal">
                Fighters
              </a>
              <a href="#manual" className="transition hover:text-teal">
                Combat manual
              </a>
              <a href="#arena" className="transition hover:text-teal">
                The arena
              </a>
            </nav>
            <div className="flex items-center gap-3">
              <span className="hidden border border-white/15 px-2.5 py-1 font-display text-[9px] uppercase tracking-[0.22em] text-white/40 sm:block">
                v1.0 · WebGL
              </span>
              <button
                onClick={() => {
                  sfx.unlock();
                  sfx.select();
                  onStart(fighter.id);
                }}
                className="btn-primary !px-4 !py-2.5 !text-[12px]"
              >
                <Play size={13} /> Play now
              </button>
            </div>
          </div>
        </header>

        <div className="relative z-20 mx-auto grid w-full max-w-[1520px] flex-1 items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-12 lg:py-8">
          <div className="float-in max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-10 bg-teal/70" />
              <span className="eyebrow">A real-time 3D arena fighter</span>
            </div>
            <h1 className="mt-4">
              <span className="block font-display text-[clamp(4.2rem,10vw,8.6rem)] font-extrabold italic leading-[0.78] tracking-[-0.035em] text-white">
                SHONEN
              </span>
              <span className="flex items-center gap-3">
                <span
                  className="block font-display text-[clamp(4.2rem,10vw,8.6rem)] font-extrabold italic leading-[0.78] tracking-[-0.035em] text-transparent"
                  style={{ WebkitTextStroke: "2px rgba(238,248,250,0.72)" }}
                >
                  CLASH
                </span>
                <span className="mb-2 hidden h-[3px] flex-1 -skew-x-[30deg] bg-gradient-to-r from-teal to-teal/0 sm:block" />
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-sm leading-relaxed text-white/60 sm:text-[15px]">
              Four legends. One crumbling temple above the clouds. Pick your fighter, build your ki, and
              settle it with signature specials in a hand-built Three.js brawler.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                className="btn-primary sweep overflow-hidden"
                onClick={() => {
                  sfx.unlock();
                  sfx.select();
                  onStart(fighter.id);
                }}
              >
                <Swords size={17} /> Enter the arena <ArrowRight size={16} />
              </button>
              <button
                className="btn-ghost"
                onClick={() => {
                  sfx.ui();
                  setManualOpen(true);
                }}
              >
                <Keyboard size={15} /> How to play
              </button>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-px overflow-hidden border border-white/10 bg-white/10">
              {[
                ["04", "Fighters"],
                ["01", "Sacred arena"],
                ["∞", "Rematches"],
              ].map(([v, l]) => (
                <div key={l} className="bg-ink/70 px-3 py-2.5 backdrop-blur-sm">
                  <div className="font-display text-xl font-bold italic leading-none text-white">{v}</div>
                  <div className="mt-1 font-display text-[8px] uppercase tracking-[0.24em] text-white/35">{l}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex -space-x-2">
                {FIGHTERS.map((f, i) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      sfx.ui();
                      setFeatured(i);
                    }}
                    className={`relative h-8 w-8 overflow-hidden rounded-full border-2 transition ${
                      i === featured ? "z-10 scale-110 border-teal" : "border-ink hover:border-white/50"
                    }`}
                    aria-label={`Preview ${f.name}`}
                  >
                    <img src={f.portrait} alt="" className="h-full w-full object-cover object-top" />
                  </button>
                ))}
              </div>
              <span className="font-display text-[9px] uppercase tracking-[0.24em] text-white/35">
                Press <span className="text-teal">Enter</span> to fight
              </span>
            </div>
          </div>

          {/* featured fighter card */}
          <div className="relative mx-auto w-full max-w-[430px] lg:mr-0">
            <div className="absolute -inset-3 border border-white/10" aria-hidden />
            <div className="absolute -left-4 top-6 z-20 hidden font-display text-[9px] uppercase tracking-[0.32em] text-white/40 sm:block [writing-mode:vertical-rl]">
              Select your legend
            </div>
            <div
              className="relative aspect-[4/5] overflow-hidden border border-white/15"
              style={{ clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 34px), calc(100% - 34px) 100%, 0 100%)" }}
            >
              <img key={fighter.id} src={fighter.portrait} alt={fighter.name} className="float-in h-full w-full object-cover object-top" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
                <span className="border border-white/20 bg-ink/60 px-2 py-1 font-display text-[9px] font-bold uppercase tracking-[0.24em] text-white/70 backdrop-blur">
                  {String(featured + 1).padStart(2, "0")} / 04
                </span>
                <span className="flex items-center gap-1.5 border border-teal/30 bg-ink/60 px-2 py-1 font-display text-[9px] font-bold uppercase tracking-[0.2em] text-teal backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal" /> Ready
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <div className="font-display text-[9px] font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>
                  {fighter.universe}
                </div>
                <div className="mt-1 flex items-end justify-between gap-2">
                  <div>
                    <div className="font-display text-5xl font-extrabold italic uppercase leading-none text-white sm:text-6xl">
                      {fighter.name}
                    </div>
                    <div className="mt-1 font-display text-[10px] uppercase tracking-[0.26em] text-white/50">{fighter.epithet}</div>
                  </div>
                  <div className="flex gap-1.5 pb-1">
                    <button className="icon-btn !h-8 !w-8" onClick={() => cycle(-1)} aria-label="Previous fighter">
                      <ChevronLeft size={14} />
                    </button>
                    <button className="icon-btn !h-8 !w-8" onClick={() => cycle(1)} aria-label="Next fighter">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <StatRow label="Power" value={fighter.stats.power} color={accent} />
                  <StatRow label="Speed" value={fighter.stats.speed} color={accent} />
                  <StatRow label="Skill" value={fighter.stats.technique} color={accent} />
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {FIGHTERS.map((f, i) => (
                <button
                  key={f.id}
                  onClick={() => {
                    sfx.ui();
                    setFeatured(i);
                  }}
                  className={`group relative overflow-hidden border text-left transition ${
                    featured === i ? "border-teal/70 bg-teal/[0.08]" : "border-white/10 bg-ink/60 hover:border-white/30"
                  }`}
                >
                  <div className="flex items-center gap-2 p-1.5">
                    <div className="h-7 w-7 shrink-0 overflow-hidden">
                      <img src={f.portrait} alt="" className="h-full w-full object-cover object-top" />
                    </div>
                    <span className="truncate font-display text-[9px] font-bold uppercase tracking-[0.12em] text-white/70">{f.name}</span>
                  </div>
                  {featured === i && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-teal" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-20 border-y border-white/10 bg-ink/60 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 font-display text-[9px] font-semibold uppercase tracking-[0.28em] text-white/35 sm:px-8 lg:px-12">
            <span className="flex items-center gap-2">
              <span className="h-1 w-1 rotate-45 bg-teal" /> Temple of the Fallen Sun
            </span>
            <span className="hidden items-center gap-8 md:flex">
              <span>Real-time 3D combat</span>
              <span>Signature specials</span>
              <span>Adaptive rival A.I.</span>
            </span>
            <span className="text-white/25">Built with Three.js</span>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- roster */}
      <section id="fighters" className="relative mx-auto max-w-[1520px] px-5 py-20 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="eyebrow">The roster</div>
            <h2 className="display-title mt-2 text-5xl text-white sm:text-6xl">
              Choose your <span className="text-teal">legend</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-white/45">
            Four distinct fighters, four signature move sets. Every matchup plays differently — find the one that
            fits your hands.
          </p>
        </div>

        <div className="mt-9 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FIGHTERS.map((f, i) => (
            <button
              key={f.id}
              onClick={() => {
                sfx.unlock();
                sfx.select();
                onStart(f.id);
              }}
              className="group relative overflow-hidden border border-white/10 bg-panel/60 text-left transition duration-300 hover:-translate-y-1 hover:border-white/30"
            >
              <div className="relative h-60 overflow-hidden">
                <img
                  src={f.portrait}
                  alt={f.name}
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/20 to-transparent" />
                <div className="absolute left-3 top-3 font-display text-[9px] font-bold uppercase tracking-[0.28em] text-white/50">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="absolute right-3 top-3 h-2 w-2 rotate-45" style={{ background: f.colors.gi }} />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="font-display text-[8px] uppercase tracking-[0.3em] text-white/50">{f.universe}</div>
                  <div className="mt-0.5 font-display text-3xl font-extrabold italic uppercase leading-none text-white">{f.name}</div>
                  <div className="mt-1 font-display text-[9px] uppercase tracking-[0.2em] text-white/40">{f.epithet}</div>
                </div>
              </div>
              <div className="space-y-1.5 px-4 pb-4 pt-3">
                <StatRow label="Power" value={f.stats.power} color={f.colors.gi} />
                <StatRow label="Speed" value={f.stats.speed} color={f.colors.gi} />
                <StatRow label="Skill" value={f.stats.technique} color={f.colors.gi} />
                <div className="flex items-center justify-between pt-2">
                  <div className="flex gap-1">
                    {f.skills.map((s) => (
                      <span
                        key={s.name}
                        title={s.name}
                        className="grid h-5 w-5 place-items-center rounded-full border text-[8px]"
                        style={{ borderColor: `${s.color}99`, color: s.color }}
                      >
                        {s.glyph}
                      </span>
                    ))}
                  </div>
                  <span className="flex items-center gap-1 font-display text-[9px] font-bold uppercase tracking-[0.2em] text-teal opacity-60 transition group-hover:opacity-100">
                    Fight <ArrowRight size={11} />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- arena */}
      <section id="arena" className="relative overflow-hidden border-y border-white/10">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${ARENA_ART})` }} aria-hidden />
        <div className="absolute inset-0 bg-ink/80" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/50 to-transparent" aria-hidden />
        <div className="relative mx-auto grid max-w-[1520px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-12">
          <div>
            <div className="eyebrow">The stage</div>
            <h2 className="display-title mt-2 text-5xl text-white sm:text-6xl">
              Temple of the
              <br />
              <span className="text-amber">fallen sun</span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/55">
              A forgotten courtyard suspended above a sea of clouds. Sun-baked stone, broken guardians, and nothing
              between you and the drop. Each duel is rendered live in Three.js, with dynamic shadows, drifting embers,
              and cinematic impact effects.
            </p>
            <div className="mt-6 grid max-w-md grid-cols-2 gap-px overflow-hidden border border-white/10 bg-white/10">
              {[
                ["Golden hour", "Lighting"],
                ["Best of 3", "Rounds"],
                ["99 sec", "Round clock"],
                ["Adaptive", "Rival A.I."],
              ].map(([v, l]) => (
                <div key={l} className="bg-ink/70 px-4 py-3">
                  <div className="font-display text-sm font-bold uppercase tracking-wider text-white/85">{v}</div>
                  <div className="mt-0.5 font-display text-[8px] uppercase tracking-[0.25em] text-white/35">{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div id="manual" className="hud-glass self-center p-5 sm:p-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-teal">
                <Keyboard size={14} /> Combat manual
              </div>
              <span className="font-display text-[9px] uppercase tracking-[0.2em] text-white/30">Keys</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-1.5">
              {[
                ["WASD", "Move"],
                ["J", "Light attack"],
                ["K", "Heavy attack"],
                ["L", "Guard"],
                ["SPACE", "Jump"],
                ["SHIFT", "Dash"],
                ["1 – 4", "Special"],
                ["ESC", "Pause"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="min-w-[52px] border border-white/15 bg-white/[0.05] px-1.5 py-0.5 text-center font-display text-[10px] font-bold tracking-wider text-white/80">
                    {k}
                  </span>
                  <span className="text-[11px] text-white/45">{v}</span>
                </div>
              ))}
            </div>
            <div className="my-4 h-px bg-white/10" />
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: <Bolt size={14} />, t: "Build ki", d: "Every landed strike charges your meter." },
                { icon: <Shield size={14} />, t: "Guard smart", d: "Blocking reduces damage and builds ki." },
                { icon: <Flame size={14} />, t: "Buff up", d: "Power-up specials last seven seconds." },
                { icon: <Target size={14} />, t: "Finish it", d: "Save your finisher for a full ki bar." },
              ].map((c) => (
                <div key={c.t} className="border border-white/10 bg-ink/40 p-2.5">
                  <div className="mb-1 text-teal">{c.icon}</div>
                  <div className="font-display text-[11px] font-bold uppercase tracking-wider text-white/80">{c.t}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-white/40">{c.d}</div>
                </div>
              ))}
            </div>
            <button
              className="btn-ghost mt-4 w-full !py-2.5 !text-[11px]"
              onClick={() => {
                sfx.ui();
                setManualOpen(true);
              }}
            >
              Full briefing <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- CTA */}
      <section className="relative mx-auto max-w-[1520px] px-5 py-20 sm:px-8 lg:px-12">
        <div className="relative overflow-hidden border border-white/10 bg-gradient-to-br from-panel to-ink px-6 py-14 text-center sm:px-12">
          <div className="tech-grid absolute inset-0 opacity-50" />
          <div className="absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-teal/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-center gap-2">
              <span className="h-1 w-1 rotate-45 bg-teal" />
              <span className="eyebrow">No downloads · Runs in your browser</span>
              <span className="h-1 w-1 rotate-45 bg-teal" />
            </div>
            <h2 className="display-title mx-auto mt-4 max-w-3xl text-5xl text-white sm:text-7xl">
              The temple is <span className="text-teal">waiting</span>
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/50">
              Pick a fighter, set the difficulty, and step onto the stone. A complete 3D duel is one click away.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button className="btn-primary" onClick={() => onStart(fighter.id)}>
                <Swords size={17} /> Choose your fighter
              </button>
              <button className="btn-ghost" onClick={() => setManualOpen(true)}>
                <Keyboard size={15} /> Read the manual
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1520px] flex-col items-center justify-between gap-4 px-5 py-6 sm:flex-row sm:px-8 lg:px-12">
          <Logo small />
          <p className="max-w-md text-center font-display text-[9px] uppercase tracking-[0.2em] text-white/25 sm:text-right">
            Fan-made showcase · Rendered in real time with Three.js · Not affiliated with any rights holders
          </p>
        </div>
      </footer>

      {manualOpen && <ManualModal onClose={() => setManualOpen(false)} onStart={() => onStart(fighter.id)} />}
    </div>
  );
}
