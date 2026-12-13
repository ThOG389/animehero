import { useCallback, useEffect, useRef, useState } from "react";
import { ArenaGame } from "@/game/engine";
import { getFighter, type Announcement, type Difficulty, type FighterId, type HudSnapshot, type MatchResult } from "@/game/data";
import { sfx } from "@/game/audio";
import { HUD, TouchControls } from "./HUD";
import { ArrowRight, Bolt, Check, Close, Home, Pause, Play, Rotate, Shield, Sparkles, Swords, Trophy } from "./Icons";

interface FightScreenProps {
  playerId: FighterId;
  opponentId: FighterId;
  difficulty: Difficulty;
  onQuit: () => void;
  onHome: () => void;
  onRematch: () => void;
}

const emptyHud = (): HudSnapshot => ({
  player: { hp: 100, maxHp: 100, ki: 34, combo: 0, roundsWon: 0, buffed: false, cooldowns: [0, 0, 0, 0], hpGhost: 100 },
  opponent: { hp: 100, maxHp: 100, ki: 34, combo: 0, roundsWon: 0, buffed: false, cooldowns: [0, 0, 0, 0], hpGhost: 100 },
  timer: 99,
  round: 1,
  maxRounds: 3,
  phase: "intro",
  paused: false,
  muted: false,
});

const toneMap: Record<string, { color: string; glow: string }> = {
  teal: { color: "#3df2cf", glow: "rgba(61,242,207,0.55)" },
  amber: { color: "#ffc15e", glow: "rgba(255,193,94,0.5)" },
  red: { color: "#ff5c6d", glow: "rgba(255,92,109,0.5)" },
  white: { color: "#f4fbfc", glow: "rgba(255,255,255,0.35)" },
};

function AnnouncementLayer({ announce }: { announce: Announcement | null }) {
  if (!announce) return null;
  const tone = toneMap[announce.tone ?? "white"];
  return (
    <div key={announce.id} className="announce pointer-events-none absolute inset-x-0 top-[26%] z-40 flex flex-col items-center px-4 text-center">
      <div className="relative px-5 py-2">
        <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        <span
          className="display-title relative block whitespace-nowrap text-[3.4rem] leading-[0.9] tracking-[-0.01em] sm:text-[5.5rem] lg:text-[6.6rem]"
          style={{ color: tone.color, textShadow: `0 0 44px ${tone.glow}, 0 6px 28px rgba(0,0,0,0.75)` }}
        >
          {announce.text}
        </span>
      </div>
      {announce.sub && (
        <span className="mt-1 border-t border-white/20 pt-1.5 font-display text-[9px] font-semibold uppercase tracking-[0.38em] text-white/75 sm:text-[11px]">
          {announce.sub}
        </span>
      )}
    </div>
  );
}

function ControlsGrid() {
  const controls: [string, string, React.ReactNode][] = [
    ["W A S D", "Move & strafe", <ArrowRight key="a" size={13} />],
    ["J", "Light strike", <Swords key="b" size={13} />],
    ["K", "Heavy strike", <Bolt key="c" size={13} />],
    ["L", "Guard", <Shield key="d" size={13} />],
    ["SPACE", "Jump", <ArrowRight key="e" size={13} className="-rotate-90" />],
    ["SHIFT", "Dash", <Sparkles key="f" size={13} />],
    ["1 – 4", "Signature move", <FlameIcon key="g" />],
    ["ESC", "Pause", <Pause key="h" size={12} />],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
      {controls.map(([key, label, icon]) => (
        <div key={key} className="flex items-center gap-2.5">
          <span className="flex min-w-11 items-center justify-center gap-1 border border-white/15 bg-white/[0.04] px-1.5 py-1 font-display text-[10px] font-bold tracking-wider text-white/85">
            {icon}
            {key}
          </span>
          <span className="text-[11px] text-white/50">{label}</span>
        </div>
      ))}
    </div>
  );
}

const FlameIcon = () => (
  <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M12 2c1.5 4.5 5.5 5.5 5.5 10a5.5 5.5 0 0 1-11 0c0-2.4 1.3-3.7 2.6-5.2C10.6 5 12 2 12 2Z" />
  </svg>
);

function PauseOverlay({
  player,
  onResume,
  onRestart,
  onQuit,
  onHome,
}: {
  player: ReturnType<typeof getFighter>;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onHome: () => void;
}) {
  return (
    <div className="pause-grid absolute inset-0 z-50 flex items-center justify-center bg-ink/80 px-4 backdrop-blur-md">
      <div className="hud-glass float-in relative w-full max-w-2xl overflow-hidden p-6 sm:p-8">
        <div className="absolute right-0 top-0 h-24 w-24 bg-gradient-to-bl from-teal/15 to-transparent" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="eyebrow">Match suspended</div>
            <h2 className="display-title mt-1 text-5xl text-white sm:text-6xl">
              Paused<span className="text-teal">.</span>
            </h2>
          </div>
          <button className="icon-btn" onClick={onResume} aria-label="Resume">
            <Close size={16} />
          </button>
        </div>

        <div className="my-5 h-px w-full bg-gradient-to-r from-teal/50 via-white/10 to-transparent" />

        <div className="grid gap-6 sm:grid-cols-[1fr_190px]">
          <div>
            <div className="mb-3 flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-white/45">
              <KeyboardGlyph /> Combat manual
            </div>
            <ControlsGrid />
          </div>
          <div className="border-l-0 border-white/10 sm:border-l sm:pl-5">
            <div className="mb-2 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-white/45">
              Your arsenal
            </div>
            <div className="space-y-1.5">
              {player.skills.map((s, i) => (
                <div key={s.name} className="flex items-center gap-2">
                  <span
                    className="grid h-6 w-6 place-items-center rounded-full border font-display text-[10px]"
                    style={{ borderColor: s.color, color: s.color }}
                  >
                    {s.glyph}
                  </span>
                  <span className="flex-1 font-display text-[11px] font-semibold uppercase tracking-wider text-white/75">
                    {s.name}
                  </span>
                  <span className="font-display text-[9px] text-white/30">KEY {i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-2 sm:flex">
          <button className="btn-primary flex-1 !px-4 !py-3 !text-sm" onClick={onResume}>
            <Play size={15} /> Resume
          </button>
          <button className="btn-ghost flex-1 !px-4 !py-3 !text-sm" onClick={onRestart}>
            <Rotate size={15} /> Restart
          </button>
          <button className="btn-ghost flex-1 !px-4 !py-3 !text-sm" onClick={onQuit}>
            <Swords size={15} /> Fighters
          </button>
          <button className="btn-ghost !px-4 !py-3 !text-sm" onClick={onHome} aria-label="Main menu">
            <Home size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

const KeyboardGlyph = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M7 16h10" />
  </svg>
);

function ResultsOverlay({
  result,
  player,
  opponent,
  onRematch,
  onQuit,
  onHome,
}: {
  result: MatchResult;
  player: ReturnType<typeof getFighter>;
  opponent: ReturnType<typeof getFighter>;
  onRematch: () => void;
  onQuit: () => void;
  onHome: () => void;
}) {
  const win = result.winner === "player";
  const accent = win ? "#3df2cf" : "#ff5c6d";
  const minutes = Math.floor(result.duration / 60);
  const seconds = result.duration % 60;
  const stats = [
    { label: "Rounds", value: `${result.playerScore} — ${result.opponentScore}` },
    { label: "Max combo", value: `${result.maxCombo}` },
    { label: "Damage dealt", value: `${result.damageDealt}` },
    { label: "Fight time", value: `${minutes}:${String(seconds).padStart(2, "0")}` },
  ];
  return (
    <div className="absolute inset-0 z-50 overflow-y-auto bg-ink/85 px-4 py-8 backdrop-blur-lg">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center">
        <div className="float-in relative overflow-hidden border border-white/10 bg-gradient-to-br from-panel/95 via-deep/95 to-ink/95 shadow-[0_40px_120px_-40px_rgba(0,0,0,1)]">
          <div className="tech-grid absolute inset-0 opacity-60" />
          <div
            className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[46rem] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
            style={{ background: accent }}
          />
          <div className="relative p-6 sm:p-10">
            <div className="flex items-center justify-between">
              <div className="eyebrow">{win ? "Tournament won" : "Match complete"}</div>
              <div className="flex items-center gap-2 font-display text-[10px] uppercase tracking-[0.3em] text-white/35">
                <span className="h-1.5 w-1.5 rotate-45" style={{ background: accent }} />
                Temple of the Fallen Sun
              </div>
            </div>

            <div className="mt-6 grid items-center gap-6 sm:grid-cols-[170px_1fr_170px]">
              <div className={`relative ${win ? "" : "opacity-55 grayscale-[0.4]"}`}>
                <div className="portrait-frame mx-auto h-40 w-36 sm:h-48 sm:w-40">
                  <img src={player.portrait} alt={player.name} className="h-full w-full object-cover object-top" />
                </div>
                <div className="mt-2 text-center font-display text-xs uppercase tracking-[0.3em] text-white/45">You</div>
                <div className="text-center font-display text-xl font-bold uppercase italic text-white">{player.name}</div>
              </div>

              <div className="text-center">
                <div className="flex items-center justify-center gap-3">
                  {win ? <Trophy size={26} style={{ color: accent }} /> : <Swords size={26} className="text-white/50" />}
                  <span className="display-title text-6xl sm:text-7xl" style={{ color: accent, textShadow: `0 0 50px ${accent}66` }}>
                    {win ? "Victory" : "Defeat"}
                  </span>
                  {win ? <Sparkles size={22} style={{ color: accent }} /> : <Swords size={26} className="text-white/50" />}
                </div>
                <p className="mx-auto mt-2 max-w-sm text-sm text-white/50">
                  {win
                    ? `${result.perfect ? "Flawless. " : ""}${player.name} stands alone at the summit. The temple remembers.`
                    : `${opponent.name} proved stronger this day. Rebuild your ki, sharpen your timing, and return.`}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {[0, 1].map((i) => (
                    <span
                      key={i}
                      className="grid h-7 w-7 place-items-center border font-display text-[11px]"
                      style={{
                        borderColor: i < result.playerScore ? accent : "rgba(255,255,255,0.18)",
                        color: i < result.playerScore ? accent : "rgba(255,255,255,0.3)",
                        background: i < result.playerScore ? `${accent}18` : "transparent",
                      }}
                    >
                      <Check size={12} />
                    </span>
                  ))}
                  <span className="mx-1 font-display text-xs text-white/25">VS</span>
                  {[0, 1].map((i) => (
                    <span
                      key={`o-${i}`}
                      className="grid h-7 w-7 place-items-center border font-display text-[11px]"
                      style={{
                        borderColor: i < result.opponentScore ? "#ff5c6d" : "rgba(255,255,255,0.18)",
                        color: i < result.opponentScore ? "#ff5c6d" : "rgba(255,255,255,0.3)",
                        background: i < result.opponentScore ? "#ff5c6d18" : "transparent",
                      }}
                    >
                      <Check size={12} />
                    </span>
                  ))}
                </div>
                {result.perfect && (
                  <div className="mt-3 inline-flex items-center gap-1.5 border border-amber/40 bg-amber/10 px-2.5 py-1 font-display text-[9px] font-bold uppercase tracking-[0.25em] text-amber">
                    <Sparkles size={11} /> Flawless victory
                  </div>
                )}
              </div>

              <div className={`relative ${win ? "opacity-55 grayscale-[0.4]" : ""}`}>
                <div className="portrait-frame mx-auto h-40 w-36 sm:h-48 sm:w-40">
                  <img src={opponent.portrait} alt={opponent.name} className="h-full w-full object-cover object-top" />
                </div>
                <div className="mt-2 text-center font-display text-xs uppercase tracking-[0.3em] text-white/45">Rival AI</div>
                <div className="text-center font-display text-xl font-bold uppercase italic text-white">{opponent.name}</div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="bg-deep/90 px-4 py-3 text-center">
                  <div className="font-display text-[9px] uppercase tracking-[0.24em] text-white/35">{s.label}</div>
                  <div className="mt-1 font-display text-xl font-bold italic tabular-nums text-white">{s.value}</div>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-col gap-2 sm:flex-row">
              <button className="btn-primary flex-1" onClick={onRematch}>
                <Rotate size={16} /> Run it back
              </button>
              <button className="btn-ghost flex-1" onClick={onQuit}>
                <Swords size={16} /> Change fighter
              </button>
              <button className="btn-ghost !px-5" onClick={onHome}>
                <Home size={16} /> <span className="sm:hidden">Menu</span>
              </button>
            </div>
          </div>
        </div>
        <p className="mt-4 text-center font-display text-[10px] uppercase tracking-[0.3em] text-white/25">
          Shonen Clash · Built with Three.js
        </p>
      </div>
    </div>
  );
}

export default function FightScreen({ playerId, opponentId, difficulty, onQuit, onHome, onRematch }: FightScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ArenaGame | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(emptyHud);
  const [announce, setAnnounce] = useState<Announcement | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [ready, setReady] = useState(false);

  const player = getFighter(playerId);
  const opponent = getFighter(opponentId);

  useEffect(() => {
    if (!canvasRef.current) return;
    sfx.unlock();
    const game = new ArenaGame({
      canvas: canvasRef.current,
      playerId,
      opponentId,
      difficulty,
      onHud: setHud,
      onAnnounce: (a) => setAnnounce(a),
      onEnd: (r) => setResult(r),
    });
    gameRef.current = game;
    setReady(true);
    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, [playerId, opponentId, difficulty]);

  useEffect(() => {
    if (!announce) return;
    const t = window.setTimeout(() => setAnnounce(null), 2150);
    return () => window.clearTimeout(t);
  }, [announce]);

  const resume = useCallback(() => {
    sfx.ui();
    gameRef.current?.setPaused(false);
  }, []);

  const handleSkill = useCallback((i: number) => {
    gameRef.current?.triggerSkill(i);
  }, []);

  const handleMute = useCallback(() => {
    gameRef.current?.setMuted(!hud.muted);
  }, [hud.muted]);

  const lowHealth = hud.player.hp / hud.player.maxHp < 0.28 && hud.phase === "fight";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-ink">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none" />

      {/* cinematic finishing */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_52%,rgba(2,8,11,0.62)_100%)]" />
      <div
        className="noise-overlay pointer-events-none absolute inset-0 z-10"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)" }}
      />
      {lowHealth && (
        <div className="pointer-events-none absolute inset-0 z-10 animate-pulse bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(255,50,70,0.28)_100%)]" />
      )}

      <HUD
        hud={hud}
        player={player}
        opponent={opponent}
        stage="Temple of the Fallen Sun"
        onSkill={handleSkill}
        onPause={() => {
          sfx.ui();
          gameRef.current?.setPaused(true);
        }}
        onMute={handleMute}
      />

      <AnnouncementLayer announce={announce} />

      <div className="absolute left-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-start gap-2 lg:flex">
        <span className="font-display text-[9px] uppercase tracking-[0.3em] text-white/30 [writing-mode:vertical-rl]">
          Exhibition · Best of 3
        </span>
        <span className="h-14 w-px bg-gradient-to-b from-teal/60 to-transparent" />
      </div>

      <TouchControls
        onMove={(x, y) => gameRef.current?.setVirtualMove(x, y)}
        onAttack={(kind) => gameRef.current?.requestAttack(kind)}
        onSkill={handleSkill}
        onJump={() => gameRef.current?.jump()}
        onDash={() => gameRef.current?.dash()}
        onBlock={(v) => gameRef.current?.setBlocking(v)}
        player={player}
        hud={hud}
      />

      {hud.paused && !result && (
        <PauseOverlay
          player={player}
          onResume={resume}
          onRestart={() => {
            sfx.ui();
            onRematch();
          }}
          onQuit={() => {
            sfx.ui();
            onQuit();
          }}
          onHome={() => {
            sfx.ui();
            onHome();
          }}
        />
      )}

      {result && (
        <ResultsOverlay
          result={result}
          player={player}
          opponent={opponent}
          onRematch={() => {
            sfx.ui();
            onRematch();
          }}
          onQuit={() => {
            sfx.ui();
            onQuit();
          }}
          onHome={() => {
            sfx.ui();
            onHome();
          }}
        />
      )}

      {!ready && (
        <div className="absolute inset-0 z-[60] grid place-items-center bg-ink">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-teal" />
            <div className="eyebrow">Entering the temple</div>
            <div className="mt-1 font-display text-xl font-bold italic tracking-wider text-white/70">
              Preparing the arena…
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
