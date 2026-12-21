import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CORRECT_POINTS,
  PERFECT_BONUS,
  QUESTIONS_PER_LEVEL,
  WRONG_PENALTY,
} from '../data/levels';
import {
  AnswerOutcome,
  GameMode,
  LevelConfig,
  QuestionResult,
  QuizQuestion,
} from '../types/game';
import { gameAudio } from '../engine/audio';
import { FlagDisplay } from './FlagDisplay';
import { CountryMap } from './CountryMap';
import { HeartsBar } from './HeartsBar';

interface QuizViewProps {
  mode: GameMode;
  config: LevelConfig;
  questions: QuizQuestion[];
  hearts: number;
  msUntilNextHeart: number;
  muted: boolean;
  onToggleMute: () => void;
  onAnswerRecorded: (countryCode: string, outcome: AnswerOutcome) => number;
  onExit: () => void;
  onFinishLevel: (results: QuestionResult[], outOfHearts: boolean, finalScore: number) => void;
}

export function QuizView({
  mode,
  config,
  questions,
  hearts,
  msUntilNextHeart,
  muted,
  onToggleMute,
  onAnswerRecorded,
  onExit,
  onFinishLevel,
}: QuizViewProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(config.timeLimitSec * 1000);
  const [locked, setLocked] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);

  const lastTickSecondRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const lockedRef = useRef(false);
  const resultsRef = useRef<QuestionResult[]>([]);
  const scoreRef = useRef(0);

  const currentQuestion = questions[currentIdx];
  const totalTimeMs = config.timeLimitSec * 1000;

  // Start / stop adaptive level music
  useEffect(() => {
    gameAudio.startMusic(config.level);
    return () => {
      gameAudio.stopMusic();
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, [config.level]);

  const finishQuestion = useCallback(
    (pickedCode: string | null, qOutcome: AnswerOutcome) => {
      if (lockedRef.current || !currentQuestion) return;
      lockedRef.current = true;
      setLocked(true);
      setSelectedCode(pickedCode);
      setOutcome(qOutcome);
      gameAudio.setUrgency(0);

      const delta = qOutcome === 'correct' ? CORRECT_POINTS : WRONG_PENALTY;
      const nextScore = scoreRef.current + delta;
      scoreRef.current = nextScore;
      setScore(nextScore);

      if (qOutcome === 'correct') {
        gameAudio.playCorrect();
      } else {
        gameAudio.playWrong();
      }

      const remainingHearts = onAnswerRecorded(currentQuestion.target.code, qOutcome);

      const entry: QuestionResult = {
        question: currentQuestion,
        selectedCode: pickedCode,
        outcome: qOutcome,
        delta,
      };
      const updatedResults = [...resultsRef.current, entry];
      resultsRef.current = updatedResults;
      setResults(updatedResults);

      const isLastQuestion = currentIdx + 1 >= questions.length;
      const ranOutOfHearts = remainingHearts <= 0 && qOutcome !== 'correct';

      advanceTimerRef.current = window.setTimeout(() => {
        if (ranOutOfHearts) {
          onFinishLevel(updatedResults, true, nextScore);
        } else if (isLastQuestion) {
          const allCorrect = updatedResults.every((r) => r.outcome === 'correct');
          const total = allCorrect ? nextScore + PERFECT_BONUS : nextScore;
          onFinishLevel(updatedResults, false, total);
        } else {
          lockedRef.current = false;
          setLocked(false);
          setSelectedCode(null);
          setOutcome(null);
          setCurrentIdx((prev) => prev + 1);
          startedAtRef.current = Date.now();
          lastTickSecondRef.current = null;
          setTimeLeftMs(totalTimeMs);
        }
      }, qOutcome === 'correct' ? 680 : 1050);
    },
    [currentIdx, currentQuestion, onAnswerRecorded, onFinishLevel, questions.length, totalTimeMs]
  );

  // Smooth countdown timer + dynamic music tempo acceleration
  useEffect(() => {
    if (locked || !currentQuestion) return;
    startedAtRef.current = Date.now();
    lastTickSecondRef.current = null;
    setTimeLeftMs(totalTimeMs);

    const interval = window.setInterval(() => {
      if (lockedRef.current) return;
      const elapsed = Date.now() - startedAtRef.current;
      const remaining = Math.max(0, totalTimeMs - elapsed);
      setTimeLeftMs(remaining);

      const ratioElapsed = 1 - remaining / totalTimeMs;
      gameAudio.setUrgency(ratioElapsed);

      const secsLeft = Math.ceil(remaining / 1000);
      if (secsLeft <= 3 && secsLeft > 0 && lastTickSecondRef.current !== secsLeft) {
        lastTickSecondRef.current = secsLeft;
        gameAudio.playTickUrgent();
      }

      if (remaining <= 0) {
        finishQuestion(null, 'timeout');
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [currentIdx, currentQuestion, finishQuestion, locked, totalTimeMs]);

  if (!currentQuestion) return null;

  const timeFraction = Math.max(0, Math.min(1, timeLeftMs / totalTimeMs));
  const secondsDisplay = Math.ceil(timeLeftMs / 1000);
  const timerUrgent = secondsDisplay <= 3;
  const timerWarning = secondsDisplay <= Math.ceil(config.timeLimitSec * 0.5) && !timerUrgent;

  return (
    <div className="min-h-dvh atlas-bg flex flex-col">
      {/* Compact Sticky Quiz HUD */}
      <header className="sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b border-atlas-border">
        <div className="max-w-3xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExit}
              aria-label="العودة للرئيسية"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-atlas-border bg-white text-atlas-ink hover:bg-slate-50 flex items-center justify-center cursor-pointer"
            >
              <ArrowRight size={19} />
            </button>
            <div className="text-sm font-semibold text-atlas-ink whitespace-nowrap tabular-nums">
              <span>مستوى {config.level}</span>
              <span className="text-atlas-muted mx-1.5" aria-hidden="true">·</span>
              <span>
                {currentIdx + 1}/{QUESTIONS_PER_LEVEL}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <div className="font-display font-extrabold text-base text-atlas-ink tabular-nums whitespace-nowrap">
              {score > 0 ? `+${score}` : score}
            </div>
            <HeartsBar hearts={hearts} msUntilNext={msUntilNextHeart} compact />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'تشغيل الموسيقى' : 'كتم الموسيقى'}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-atlas-border bg-white text-atlas-ink hover:bg-slate-50 flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1.5 w-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full transition-[background-color] duration-150 ${
              timerUrgent
                ? 'bg-atlas-danger'
                : timerWarning
                  ? 'bg-atlas-amber'
                  : mode === 'flags'
                    ? 'bg-atlas-teal'
                    : 'bg-atlas-coral'
            }`}
            style={{
              width: `${timeFraction * 100}%`,
              transition: locked ? 'none' : 'width 60ms linear',
            }}
          />
        </div>
      </header>

      {/* Main Play Surface */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 flex flex-col justify-between gap-5">
        {/* Question Header + Visual Anchor */}
        <section
          key={`${currentQuestion.target.code}-${currentIdx}`}
          className="animate-pop bg-white rounded-3xl border border-atlas-border p-4 sm:p-6 shadow-xs"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-atlas-ink">
                {mode === 'flags' ? 'علم مين ده؟' : 'الدولة المحددة دي إيه؟'}
              </h2>
              <p className="text-xs text-atlas-muted mt-0.5">
                {config.strategyLabelAr}
                {currentQuestion.isReview ? ' · مراجعة' : ''}
              </p>
            </div>

            <div
              className={`flex items-center gap-1.5 font-display font-extrabold text-xl tabular-nums shrink-0 ${
                timerUrgent
                  ? 'text-atlas-danger'
                  : timerWarning
                    ? 'text-amber-700'
                    : 'text-atlas-ink'
              }`}
              aria-label={`الوقت المتبقي: ${secondsDisplay} ثانية`}
            >
              <Clock size={18} />
              <span>{secondsDisplay}ث</span>
            </div>
          </div>

          {mode === 'flags' ? (
            <FlagDisplay
              code={currentQuestion.target.code}
              alt="علم الدولة المطلوب معرفتها"
              size="lg"
              className={
                outcome === 'correct'
                  ? 'ring-3 ring-atlas-teal'
                  : outcome === 'wrong' || outcome === 'timeout'
                    ? 'ring-3 ring-atlas-danger animate-shake'
                    : ''
              }
            />
          ) : (
            <CountryMap
              country={currentQuestion.target}
              state={
                outcome === 'correct'
                  ? 'correct'
                  : outcome === 'wrong' || outcome === 'timeout'
                    ? 'wrong'
                    : 'neutral'
              }
            />
          )}

          {/* Instant Feedback Line */}
          <div className="min-h-[24px] mt-3.5 text-center text-sm font-semibold">
            {outcome === 'correct' && (
              <span className="text-atlas-teal">إجابة صحيحة · +{CORRECT_POINTS}</span>
            )}
            {outcome === 'wrong' && (
              <span className="text-atlas-danger">
                خطأ · الإجابة: {currentQuestion.target.nameAr} ({WRONG_PENALTY})
              </span>
            )}
            {outcome === 'timeout' && (
              <span className="text-atlas-danger">
                انتهى الوقت · الإجابة: {currentQuestion.target.nameAr} ({WRONG_PENALTY})
              </span>
            )}
          </div>
        </section>

        {/* 4 Choice Buttons (Thumb-zone friendly) */}
        <section
          aria-label="الاختيارات"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2"
        >
          {currentQuestion.choices.map((choice) => {
            const isCorrect = choice.code === currentQuestion.correctCode;
            const isSelected = choice.code === selectedCode;

            let classes =
              'bg-white border-atlas-border text-atlas-ink hover:border-atlas-ink/40 hover:bg-slate-50 active:scale-[0.98] cursor-pointer';
            if (locked) {
              if (isCorrect) {
                classes =
                  'bg-atlas-teal border-atlas-teal text-white shadow-sm';
              } else if (isSelected && !isCorrect) {
                classes =
                  'bg-atlas-danger border-atlas-danger text-white shadow-sm animate-shake';
              } else {
                classes =
                  'bg-white/60 border-atlas-border/60 text-atlas-muted opacity-65';
              }
            }

            return (
              <button
                key={choice.code}
                type="button"
                disabled={locked}
                onClick={() =>
                  finishQuestion(choice.code, isCorrect ? 'correct' : 'wrong')
                }
                className={`min-h-[58px] px-5 py-3 rounded-2xl border font-display font-bold text-lg flex items-center justify-between gap-3 transition-all ${classes}`}
              >
                <span className="truncate">{choice.nameAr}</span>
                {locked && isCorrect && <Check size={20} className="shrink-0" />}
                {locked && isSelected && !isCorrect && <X size={20} className="shrink-0" />}
              </button>
            );
          })}
        </section>
      </main>
    </div>
  );
}
