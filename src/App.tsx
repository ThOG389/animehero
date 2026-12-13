import { useCallback, useEffect, useState } from "react";
import Landing from "@/components/Landing";
import SelectScreen from "@/components/SelectScreen";
import FightScreen from "@/components/FightScreen";
import { FIGHTERS, type Difficulty, type FighterId } from "@/game/data";
import { sfx } from "@/game/audio";

type Screen = "home" | "select" | "fight";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [playerId, setPlayerId] = useState<FighterId>("goku");
  const [opponentId, setOpponentId] = useState<FighterId>("luffy");
  const [difficulty, setDifficulty] = useState<Difficulty>("warrior");
  const [matchKey, setMatchKey] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [screen]);

  useEffect(() => {
    if (screen !== "select") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setScreen("home");
      if (e.key === "Enter") {
        sfx.select();
        setMatchKey((k) => k + 1);
        setScreen("fight");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  const openSelect = useCallback(
    (id?: FighterId) => {
      sfx.unlock();
      if (id) {
        sfx.select();
        setPlayerId(id);
        setOpponentId((current) => {
          if (current !== id) return current;
          const fallback = FIGHTERS.find((f) => f.id !== id);
          return fallback ? fallback.id : current;
        });
      }
      setScreen("select");
    },
    []
  );

  const startFight = useCallback(() => {
    sfx.unlock();
    setMatchKey((k) => k + 1);
    setScreen("fight");
  }, []);

  const rematch = useCallback(() => {
    setMatchKey((k) => k + 1);
  }, []);

  return (
    <div className="min-h-[100dvh] bg-ink text-frost">
      {screen === "home" && <Landing onStart={openSelect} />}

      {screen === "select" && (
        <SelectScreen
          playerId={playerId}
          opponentId={opponentId}
          difficulty={difficulty}
          onPlayer={(id) => setPlayerId(id)}
          onOpponent={(id) => setOpponentId(id)}
          onDifficulty={(d) => setDifficulty(d)}
          onBack={() => {
            sfx.ui();
            setScreen("home");
          }}
          onFight={startFight}
        />
      )}

      {screen === "fight" && (
        <FightScreen
          key={matchKey}
          playerId={playerId}
          opponentId={opponentId}
          difficulty={difficulty}
          onQuit={() => setScreen("select")}
          onHome={() => setScreen("home")}
          onRematch={rematch}
        />
      )}
    </div>
  );
}
