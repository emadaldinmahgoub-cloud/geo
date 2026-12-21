import { useState } from 'react';
import {
  Check,
  Edit3,
  Flag,
  Lock,
  Map as MapIcon,
  Play,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildLeaderboard,
  getRankForPoints,
  LEVELS,
  TOTAL_LEVELS,
} from '../data/levels';
import { COUNTRY_BY_CODE } from '../data/countries';
import { GameMode, PlayerState } from '../types/game';
import {
  formatCountdown,
  getCompletedLevelCount,
  getModeTotalScore,
  getNextPlayableLevel,
  getTotalPlayerScore,
} from '../engine/storage';
import { HeartsBar } from './HeartsBar';
import { FlagDisplay } from './FlagDisplay';
import { CountryMap } from './CountryMap';

interface HomeViewProps {
  player: PlayerState;
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onPlayLevel: (mode: GameMode, level: number) => void;
  onUpdateName: (name: string) => void;
  onToggleMute: () => void;
  msUntilNextHeart: number;
}

export function HomeView({
  player,
  selectedMode,
  onSelectMode,
  onPlayLevel,
  onUpdateName,
  onToggleMute,
  msUntilNextHeart,
}: HomeViewProps) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(player.playerName);

  const totalPoints = getTotalPlayerScore(player);
  const flagsScore = getModeTotalScore(player.modes.flags);
  const mapsScore = getModeTotalScore(player.modes.maps);
  const rankInfo = getRankForPoints(totalPoints);
  const { topTen, playerRank } = buildLeaderboard(player.playerName, totalPoints);

  const activeProgress = player.modes[selectedMode];
  const nextLevel = getNextPlayableLevel(activeProgress);
  const canPlay = player.hearts > 0;

  const progressToNext =
    rankInfo.nextMinPoints !== null
      ? Math.min(
          100,
          Math.max(
            0,
            ((totalPoints - rankInfo.minPoints) /
              Math.max(1, rankInfo.nextMinPoints - rankInfo.minPoints)) *
              100
          )
        )
      : 100;

  const handleSaveName = () => {
    const trimmed = nameDraft.trim().slice(0, 24);
    if (trimmed) {
      onUpdateName(trimmed);
    } else {
      setNameDraft(player.playerName);
    }
    setEditingName(false);
  };

  const egyptPreview = COUNTRY_BY_CODE['eg'];

  return (
    <div className="min-h-dvh atlas-bg flex flex-col">
      {/* Compact single-row top bar */}
      <header className="sticky top-0 z-30 bg-white/88 backdrop-blur-md border-b border-atlas-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle cx="16" cy="16" r="14" fill="#0D7A6E" />
              <circle cx="16" cy="16" r="10.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
              <path d="M16 6L19.4 15.2L16 14L12.6 15.2L16 6Z" fill="#FFFFFF" />
              <path d="M16 26L12.6 16.8L16 18L19.4 16.8L16 26Z" fill="#D95D39" />
              <circle cx="16" cy="16" r="1.8" fill="#FFFFFF" />
            </svg>
            <h1 className="text-lg sm:text-xl font-display font-extrabold text-atlas-ink whitespace-nowrap shrink-0">
              علم مين ده؟
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <HeartsBar hearts={player.hearts} msUntilNext={msUntilNextHeart} compact />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={player.muted ? 'تشغيل الموسيقى' : 'كتم الموسيقى'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-atlas-border bg-white text-atlas-ink hover:bg-slate-50 active:scale-[0.96] transition-transform cursor-pointer"
            >
              {player.muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7">
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 items-start">
          {/* Primary Column: Profile + Mode Picker + Play + 14 Levels */}
          <div className="space-y-6">
            {/* Player Hero Card */}
            <section className="bg-white rounded-3xl border border-atlas-border p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  {editingName ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveName();
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        maxLength={24}
                        autoFocus
                        aria-label="اسم اللاعب"
                        className="px-3 py-1.5 rounded-xl border border-atlas-teal text-lg font-display font-bold text-atlas-ink bg-slate-50 outline-none focus:ring-2 focus:ring-atlas-teal/30 w-full max-w-[220px]"
                      />
                      <button
                        type="submit"
                        aria-label="حفظ الاسم"
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-atlas-teal text-white flex items-center justify-center hover:bg-atlas-teal-dark cursor-pointer"
                      >
                        <Check size={18} />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl sm:text-[26px] font-display font-extrabold text-atlas-ink truncate">
                        {player.playerName}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setNameDraft(player.playerName);
                          setEditingName(true);
                        }}
                        aria-label="تعديل اسم اللاعب"
                        className="min-h-[36px] min-w-[36px] rounded-lg text-atlas-muted hover:text-atlas-ink hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Edit3 size={16} />
                      </button>
                    </div>
                  )}

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-atlas-muted">
                    <span className="font-semibold text-atlas-teal">{rankInfo.title}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">الترتيب #{playerRank}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">195 دولة</span>
                  </div>
                </div>

                <div className="flex sm:flex-col items-baseline sm:items-end justify-between border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0 shrink-0">
                  <div className="text-3xl sm:text-4xl font-display font-extrabold text-atlas-ink tabular-nums leading-none">
                    {totalPoints}
                  </div>
                  <div className="text-xs text-atlas-muted mt-1 whitespace-nowrap">
                    إجمالي النقاط · أعلام {flagsScore} · خرائط {mapsScore}
                  </div>
                </div>
              </div>

              {/* Subtle Rank Progress */}
              {rankInfo.nextTitle && rankInfo.nextMinPoints !== null && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-atlas-muted mb-1.5">
                    <span>اللقب التالي: {rankInfo.nextTitle}</span>
                    <span className="tabular-nums">
                      {Math.max(0, totalPoints)} / {rankInfo.nextMinPoints}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-atlas-teal rounded-full transition-all duration-300"
                      style={{ width: `${progressToNext}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Primary Play Action */}
              <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  disabled={!canPlay}
                  onClick={() => onPlayLevel(selectedMode, nextLevel)}
                  className={`flex-1 min-h-[52px] px-6 py-3 rounded-2xl font-display font-bold text-lg flex items-center justify-center gap-2.5 transition-all whitespace-nowrap cursor-pointer ${
                    canPlay
                      ? 'bg-atlas-teal text-white hover:bg-atlas-teal-dark active:scale-[0.98] shadow-sm'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Play size={20} className="fill-current rotate-180" />
                  <span>
                    {canPlay
                      ? `العب ${selectedMode === 'flags' ? 'الأعلام' : 'الخرائط'} · مستوى ${nextLevel}`
                      : `انتظر قلب جديد (${formatCountdown(msUntilNextHeart)})`}
                  </span>
                </button>
              </div>
            </section>

            {/* Two Modes Selector */}
            <section aria-label="اختيار وضع اللعب" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Flags Mode Card */}
              <button
                type="button"
                onClick={() => onSelectMode('flags')}
                className={`text-right rounded-3xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                  selectedMode === 'flags'
                    ? 'bg-white border-atlas-teal ring-2 ring-atlas-teal/15 shadow-sm'
                    : 'bg-white/80 border-atlas-border hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Flag size={18} className="text-atlas-teal shrink-0" />
                      <span className="font-display font-extrabold text-xl text-atlas-ink">
                        أعلام العالم
                      </span>
                    </div>
                    <p className="text-xs text-atlas-muted mt-1 tabular-nums">
                      المستوى {player.modes.flags.unlockedLevel} / {TOTAL_LEVELS} ·{' '}
                      {getCompletedLevelCount(player.modes.flags)} مكتمل · {flagsScore} نقطة
                    </p>
                  </div>
                </div>

                {/* Live crisp mini flag collage */}
                <div className="flex items-center gap-2 pt-1">
                  <FlagDisplay code="eg" size="sm" alt="علم مصر" />
                  <FlagDisplay code="ps" size="sm" alt="علم فلسطين" />
                  <FlagDisplay code="jp" size="sm" alt="علم اليابان" />
                  <FlagDisplay code="br" size="sm" alt="علم البرازيل" />
                </div>
              </button>

              {/* Maps Mode Card */}
              <button
                type="button"
                onClick={() => onSelectMode('maps')}
                className={`text-right rounded-3xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                  selectedMode === 'maps'
                    ? 'bg-white border-atlas-coral ring-2 ring-atlas-coral/15 shadow-sm'
                    : 'bg-white/80 border-atlas-border hover:bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <MapIcon size={18} className="text-atlas-coral shrink-0" />
                    <span className="font-display font-extrabold text-xl text-atlas-ink">
                      خرائط العالم
                    </span>
                  </div>
                  <p className="text-xs text-atlas-muted mt-1 tabular-nums">
                    المستوى {player.modes.maps.unlockedLevel} / {TOTAL_LEVELS} ·{' '}
                    {getCompletedLevelCount(player.modes.maps)} مكتمل · {mapsScore} نقطة
                  </p>
                </div>

                {egyptPreview && (
                  <div className="h-[68px] w-full overflow-hidden rounded-xl">
                    <CountryMap country={egyptPreview} compact className="h-full border-atlas-border/80" />
                  </div>
                )}
              </button>
            </section>

            {/* 14-Level Grid (Unlocked separately per mode) */}
            <section className="bg-white rounded-3xl border border-atlas-border p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <h3 className="font-display font-bold text-lg text-atlas-ink">
                  مراحل {selectedMode === 'flags' ? 'الأعلام' : 'الخرائط'}
                </h3>
                <span className="text-xs text-atlas-muted tabular-nums">
                  {activeProgress.seenCodes.length} / 195 دولة تم عرضها
                  {activeProgress.missedCodes.length > 0
                    ? ` · ${activeProgress.missedCodes.length} للمراجعة`
                    : ''}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                {LEVELS.map((cfg) => {
                  const isUnlocked = cfg.level <= activeProgress.unlockedLevel;
                  const bestScore = activeProgress.bestScores[cfg.level];
                  const isCompleted = bestScore !== undefined;
                  const isPerfect = activeProgress.perfectLevels.includes(cfg.level);
                  const isCurrent = cfg.level === activeProgress.unlockedLevel && !isCompleted;

                  return (
                    <button
                      key={cfg.level}
                      type="button"
                      disabled={!isUnlocked || !canPlay}
                      onClick={() => onPlayLevel(selectedMode, cfg.level)}
                      className={`relative min-h-[82px] p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all tabular-nums ${
                        !isUnlocked
                          ? 'bg-slate-50 border-slate-200/80 text-slate-400 cursor-not-allowed'
                          : !canPlay
                            ? 'bg-white border-atlas-border text-atlas-muted cursor-not-allowed opacity-70'
                            : isCurrent
                              ? selectedMode === 'flags'
                                ? 'bg-atlas-teal text-white border-atlas-teal shadow-xs hover:bg-atlas-teal-dark cursor-pointer active:scale-[0.96]'
                                : 'bg-atlas-coral text-white border-atlas-coral shadow-xs hover:bg-atlas-coral-dark cursor-pointer active:scale-[0.96]'
                              : isCompleted
                                ? 'bg-white border-atlas-teal/35 text-atlas-ink hover:border-atlas-teal cursor-pointer active:scale-[0.96]'
                                : 'bg-white border-atlas-border text-atlas-ink hover:border-atlas-ink/40 cursor-pointer active:scale-[0.96]'
                      }`}
                    >
                      {!isUnlocked ? (
                        <Lock size={15} className="opacity-65" />
                      ) : isPerfect ? (
                        <Star
                          size={14}
                          className="text-atlas-amber fill-atlas-amber absolute top-2 left-2"
                        />
                      ) : null}

                      <span className="font-display font-extrabold text-xl leading-none">
                        {cfg.level}
                      </span>

                      <span
                        className={`text-[11px] leading-tight whitespace-nowrap ${
                          isCurrent ? 'text-white/85' : 'text-atlas-muted'
                        }`}
                      >
                        {cfg.timeLimitSec}ث
                      </span>

                      {isCompleted && (
                        <span
                          className={`text-[11px] font-bold leading-none ${
                            bestScore >= 0 ? 'text-atlas-teal' : 'text-atlas-danger'
                          }`}
                        >
                          {bestScore > 0 ? `+${bestScore}` : bestScore}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-atlas-muted">
                1–3: 12 سهل / 2 متوسط · 4–7: 5 / 7 / 2 (نفس المنطقة) · 8–11: 2 / 6 / 6 (متشابهة أو مجاورة) · 12–14: 0 / 4 / 10 (أقرب تطابق)
              </p>
            </section>
          </div>

          {/* Secondary Column: Top 10 Leaderboard */}
          <aside className="bg-white rounded-3xl border border-atlas-border p-5 sm:p-6 shadow-xs lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Trophy size={20} className="text-atlas-amber shrink-0" />
                <h3 className="font-display font-extrabold text-lg text-atlas-ink">
                  أفضل 10 متصدرين
                </h3>
              </div>
              <span className="text-xs text-atlas-muted whitespace-nowrap">
                ترتيبك #{playerRank}
              </span>
            </div>

            <ol className="divide-y divide-slate-100 mt-1">
              {topTen.map((entry, idx) => {
                const pos = idx + 1;
                return (
                  <li
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl transition-colors ${
                      entry.isPlayer ? 'bg-atlas-teal/8' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-display font-extrabold tabular-nums shrink-0 ${
                          pos === 1
                            ? 'bg-atlas-amber/18 text-amber-800'
                            : pos === 2
                              ? 'bg-slate-200/80 text-slate-700'
                              : pos === 3
                                ? 'bg-orange-100 text-orange-800'
                                : 'text-atlas-muted'
                        }`}
                      >
                        {pos}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-atlas-ink truncate">
                          {entry.name}
                          {entry.isPlayer ? ' (أنت)' : ''}
                        </div>
                        <div className="text-xs text-atlas-muted truncate">
                          {entry.title}
                        </div>
                      </div>
                    </div>

                    <div className="font-display font-bold text-base text-atlas-ink tabular-nums shrink-0">
                      {entry.points}
                    </div>
                  </li>
                );
              })}
            </ol>

            {playerRank > 10 && (
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-sm bg-atlas-teal/8 px-3 py-2.5 rounded-xl">
                <div className="min-w-0">
                  <span className="font-bold text-atlas-ink tabular-nums">#{playerRank}</span>{' '}
                  <span className="font-semibold text-atlas-ink">{player.playerName}</span>
                  <div className="text-xs text-atlas-muted">{rankInfo.title}</div>
                </div>
                <span className="font-display font-bold text-atlas-ink tabular-nums">
                  {totalPoints}
                </span>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
