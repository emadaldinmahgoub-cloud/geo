import { HeartCrack, Home, RotateCcw, ArrowLeft, Trophy, Star } from 'lucide-react';
import { TOTAL_LEVELS } from '../data/levels';
import { LevelSummary } from '../types/game';
import { formatCountdown } from '../engine/storage';
import { FlagDisplay } from './FlagDisplay';

interface ResultModalProps {
  summary: LevelSummary;
  hearts: number;
  msUntilNextHeart: number;
  onRetry: () => void;
  onNextLevel: () => void;
  onHome: () => void;
}

export function ResultModal({
  summary,
  hearts,
  msUntilNextHeart,
  onRetry,
  onNextLevel,
  onHome,
}: ResultModalProps) {
  const isPerfect = summary.completedAll && summary.perfectBonus > 0;
  const canProceed =
    summary.completedAll && summary.level < TOTAL_LEVELS && hearts > 0;
  const canRetry = hearts > 0;
  const missed = summary.results.filter((r) => r.outcome !== 'correct');

  return (
    <div className="min-h-dvh atlas-bg flex items-center justify-center p-4 sm:p-6">
      <div className="animate-pop w-full max-w-lg bg-white rounded-3xl border border-atlas-border p-6 sm:p-8 shadow-md">
        <div className="text-center">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${
              summary.outOfHearts
                ? 'bg-atlas-danger/12 text-atlas-danger'
                : isPerfect
                  ? 'bg-atlas-amber/18 text-amber-700'
                  : 'bg-atlas-teal/12 text-atlas-teal'
            }`}
          >
            {summary.outOfHearts ? (
              <HeartCrack size={32} />
            ) : isPerfect ? (
              <Star size={32} className="fill-current" />
            ) : (
              <Trophy size={32} />
            )}
          </div>

          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-atlas-ink">
            {summary.outOfHearts
              ? 'انتهت القلوب'
              : isPerfect
                ? 'مستوى مثالي!'
                : 'أحسنت! أنهيت المستوى'}
          </h2>
          <p className="text-sm text-atlas-muted mt-1">
            {summary.mode === 'flags' ? 'وضع الأعلام' : 'وضع الخرائط'} · مستوى{' '}
            {summary.level}
          </p>
        </div>

        {/* Score Total */}
        <div className="mt-6 py-5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
          <div className="text-4xl sm:text-5xl font-display font-extrabold text-atlas-ink tabular-nums">
            {summary.finalScore > 0 ? `+${summary.finalScore}` : summary.finalScore}
          </div>
          <div className="text-xs text-atlas-muted mt-1.5 tabular-nums">
            {summary.isNewBest
              ? 'رقم قياسي جديد لهذا المستوى'
              : summary.previousBest !== null
                ? `أفضل نتيجة سابقة: ${summary.previousBest > 0 ? `+${summary.previousBest}` : summary.previousBest}`
                : 'نتيجة المستوى'}
          </div>
        </div>

        {/* Breakdown Rows */}
        <div className="mt-5 divide-y divide-slate-100 text-sm">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-atlas-muted">إجابات صحيحة</span>
            <span className="font-bold text-atlas-teal tabular-nums">
              {summary.correctCount} (+{summary.correctCount})
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-atlas-muted">أخطاء وانتهاء وقت</span>
            <span className="font-bold text-atlas-danger tabular-nums">
              {summary.wrongCount + summary.timeoutCount} (
              {(summary.wrongCount + summary.timeoutCount) * -2})
            </span>
          </div>
          {summary.perfectBonus > 0 && (
            <div className="flex items-center justify-between py-2.5">
              <span className="text-atlas-muted">مكافأة المستوى المثالي</span>
              <span className="font-bold text-amber-700 tabular-nums">
                +{summary.perfectBonus}
              </span>
            </div>
          )}
        </div>

        {/* Missed Countries Review List */}
        {missed.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-atlas-muted mb-2.5">
              دول ستعود لك لاحقاً للمراجعة:
            </h3>
            <div className="flex flex-wrap gap-2">
              {missed.slice(0, 6).map((item, i) => (
                <div
                  key={`${item.question.target.code}-${i}`}
                  className="flex items-center gap-2 text-xs font-semibold text-atlas-ink bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5"
                >
                  <FlagDisplay
                    code={item.question.target.code}
                    size="sm"
                    className="!w-6 !h-[18px]"
                  />
                  <span>{item.question.target.nameAr}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Heart Refill Notice when empty */}
        {hearts <= 0 && (
          <div className="mt-5 text-center text-sm font-semibold text-atlas-danger tabular-nums">
            القلب التالي خلال {formatCountdown(msUntilNextHeart)}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          {canProceed && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex-1 min-h-[50px] px-5 py-3 rounded-2xl bg-atlas-teal text-white font-display font-bold text-base flex items-center justify-center gap-2 hover:bg-atlas-teal-dark active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>المستوى التالي</span>
              <ArrowLeft size={18} />
            </button>
          )}

          {canRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={`flex-1 min-h-[50px] px-5 py-3 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                canProceed
                  ? 'bg-slate-100 text-atlas-ink hover:bg-slate-200'
                  : 'bg-atlas-teal text-white hover:bg-atlas-teal-dark'
              }`}
            >
              <RotateCcw size={18} />
              <span>إعادة المستوى</span>
            </button>
          )}

          <button
            type="button"
            onClick={onHome}
            className={`min-h-[50px] px-5 py-3 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
              !canProceed && !canRetry
                ? 'flex-1 bg-atlas-teal text-white hover:bg-atlas-teal-dark'
                : 'border border-atlas-border bg-white text-atlas-ink hover:bg-slate-50'
            }`}
          >
            <Home size={18} />
            <span>الرئيسية</span>
          </button>
        </div>
      </div>
    </div>
  );
}
