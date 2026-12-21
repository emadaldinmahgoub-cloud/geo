import { useCallback, useEffect, useState } from 'react';
import {
  PERFECT_BONUS,
  TOTAL_LEVELS,
} from './data/levels';
import {
  AnswerOutcome,
  GameMode,
  LevelSummary,
  PlayerState,
  QuestionResult,
  QuizQuestion,
} from './types/game';
import {
  applyHeartRefill,
  getMsUntilNextHeart,
  loadPlayerState,
  recordHeartLoss,
  savePlayerState,
  updateModeAfterAnswer,
} from './engine/storage';
import { generateLevelQuestions, getLevelConfig } from './engine/quizEngine';
import { gameAudio } from './engine/audio';
import { HomeView } from './components/HomeView';
import { QuizView } from './components/QuizView';
import { ResultModal } from './components/ResultModal';

type Screen = 'home' | 'playing' | 'result';

export default function App() {
  const [player, setPlayer] = useState<PlayerState>(() => loadPlayerState());
  const [screen, setScreen] = useState<Screen>('home');
  const [selectedMode, setSelectedMode] = useState<GameMode>('flags');
  const [activeLevel, setActiveLevel] = useState(1);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [summary, setSummary] = useState<LevelSummary | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [sessionId, setSessionId] = useState(0);

  // Keep audio mute state synced
  useEffect(() => {
    gameAudio.setMuted(player.muted);
  }, [player.muted]);

  // Persist player state automatically
  useEffect(() => {
    savePlayerState(player);
  }, [player]);

  // Tick every second to update heart refill countdown & grant earned hearts
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      setPlayer((prev) => {
        const refreshed = applyHeartRefill(prev, t);
        if (refreshed.hearts !== prev.hearts || refreshed.lastHeartUpdateAt !== prev.lastHeartUpdateAt) {
          return refreshed;
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const msUntilNextHeart = getMsUntilNextHeart(player, now);

  const handleToggleMute = useCallback(() => {
    setPlayer((prev) => {
      const nextMuted = !prev.muted;
      gameAudio.setMuted(nextMuted);
      if (!nextMuted) gameAudio.playClick();
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleUpdateName = useCallback((name: string) => {
    setPlayer((prev) => ({ ...prev, playerName: name }));
  }, []);

  const startLevel = useCallback(
    (mode: GameMode, level: number) => {
      const refreshed = applyHeartRefill(player, Date.now());
      if (refreshed.hearts <= 0) {
        setPlayer(refreshed);
        return;
      }
      gameAudio.playClick();
      setSelectedMode(mode);
      setActiveLevel(level);
      setQuestions(generateLevelQuestions(mode, level, refreshed.modes[mode]));
      setSummary(null);
      setSessionId((s) => s + 1);
      setScreen('playing');
    },
    [player]
  );

  const handleAnswerRecorded = useCallback(
    (countryCode: string, outcome: AnswerOutcome): number => {
      const refreshed = applyHeartRefill(player, Date.now());
      const projectedHearts =
        outcome === 'correct'
          ? refreshed.hearts
          : Math.max(0, refreshed.hearts - 1);

      setPlayer((prev) => {
        const withMode = updateModeAfterAnswer(
          prev,
          selectedMode,
          countryCode,
          outcome === 'correct'
        );
        return outcome === 'correct'
          ? withMode
          : recordHeartLoss(withMode, Date.now());
      });
      return projectedHearts;
    },
    [player, selectedMode]
  );

  const handleFinishLevel = useCallback(
    (results: QuestionResult[], outOfHearts: boolean, finalScore: number) => {
      const correctCount = results.filter((r) => r.outcome === 'correct').length;
      const wrongCount = results.filter((r) => r.outcome === 'wrong').length;
      const timeoutCount = results.filter((r) => r.outcome === 'timeout').length;
      const completedAll = !outOfHearts;
      const isPerfect = completedAll && correctCount === results.length && results.length > 0;
      const perfectBonus = isPerfect ? PERFECT_BONUS : 0;
      const baseScore = finalScore - perfectBonus;

      if (completedAll) {
        gameAudio.playLevelComplete(isPerfect);
      }

      const modeProgSnapshot = player.modes[selectedMode];
      const previousBest: number | null =
        modeProgSnapshot.bestScores[activeLevel] !== undefined
          ? modeProgSnapshot.bestScores[activeLevel]
          : null;
      const isNewBest =
        completedAll && (previousBest === null || finalScore > previousBest);
      const nextUnlocked = completedAll
        ? Math.min(TOTAL_LEVELS, Math.max(modeProgSnapshot.unlockedLevel, activeLevel + 1))
        : modeProgSnapshot.unlockedLevel;
      const unlockedNext = completedAll && nextUnlocked > modeProgSnapshot.unlockedLevel;

      if (completedAll) {
        setPlayer((prev) => {
          const modeProg = prev.modes[selectedMode];
          const prevBest = modeProg.bestScores[activeLevel];
          const nextBest =
            prevBest === undefined ? finalScore : Math.max(prevBest, finalScore);
          const updatedUnlocked = Math.min(
            TOTAL_LEVELS,
            Math.max(modeProg.unlockedLevel, activeLevel + 1)
          );
          const perfectSet = new Set(modeProg.perfectLevels);
          if (isPerfect) perfectSet.add(activeLevel);

          return {
            ...prev,
            modes: {
              ...prev.modes,
              [selectedMode]: {
                ...modeProg,
                unlockedLevel: updatedUnlocked,
                bestScores: {
                  ...modeProg.bestScores,
                  [activeLevel]: nextBest,
                },
                perfectLevels: Array.from(perfectSet),
              },
            },
          };
        });
      }

      setSummary({
        mode: selectedMode,
        level: activeLevel,
        correctCount,
        wrongCount,
        timeoutCount,
        baseScore,
        perfectBonus,
        finalScore,
        previousBest,
        isNewBest,
        unlockedNext,
        completedAll,
        outOfHearts,
        results,
      });
      setScreen('result');
    },
    [activeLevel, player.modes, selectedMode]
  );

  if (screen === 'playing') {
    return (
      <QuizView
        key={sessionId}
        mode={selectedMode}
        config={getLevelConfig(activeLevel)}
        questions={questions}
        hearts={player.hearts}
        msUntilNextHeart={msUntilNextHeart}
        muted={player.muted}
        onToggleMute={handleToggleMute}
        onAnswerRecorded={handleAnswerRecorded}
        onExit={() => {
          gameAudio.stopMusic();
          setScreen('home');
        }}
        onFinishLevel={handleFinishLevel}
      />
    );
  }

  if (screen === 'result' && summary) {
    return (
      <ResultModal
        summary={summary}
        hearts={player.hearts}
        msUntilNextHeart={msUntilNextHeart}
        onRetry={() => startLevel(summary.mode, summary.level)}
        onNextLevel={() =>
          startLevel(summary.mode, Math.min(TOTAL_LEVELS, summary.level + 1))
        }
        onHome={() => setScreen('home')}
      />
    );
  }

  return (
    <HomeView
      player={player}
      selectedMode={selectedMode}
      onSelectMode={(mode) => {
        gameAudio.playClick();
        setSelectedMode(mode);
      }}
      onPlayLevel={startLevel}
      onUpdateName={handleUpdateName}
      onToggleMute={handleToggleMute}
      msUntilNextHeart={msUntilNextHeart}
    />
  );
}
