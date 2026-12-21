import { Heart } from 'lucide-react';
import { MAX_HEARTS } from '../data/levels';
import { formatCountdown } from '../engine/storage';

interface HeartsBarProps {
  hearts: number;
  msUntilNext: number;
  compact?: boolean;
}

export function HeartsBar({
  hearts,
  msUntilNext,
  compact = false,
}: HeartsBarProps) {
  return (
    <div
      className="flex items-center gap-2 shrink-0"
      aria-label={`القلوب المتبقية: ${hearts} من ${MAX_HEARTS}`}
    >
      <div className="flex items-center gap-1">
        {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
          const filled = idx < hearts;
          return (
            <Heart
              key={idx}
              size={compact ? 17 : 20}
              strokeWidth={2.2}
              className={
                filled
                  ? 'text-atlas-coral fill-atlas-coral transition-transform duration-150'
                  : 'text-atlas-border fill-transparent'
              }
            />
          );
        })}
      </div>
      {hearts < MAX_HEARTS && msUntilNext > 0 && (
        <span
          className="text-xs font-semibold text-atlas-muted tabular-nums whitespace-nowrap"
          dir="ltr"
          title="الوقت المتبقي لاستعادة قلب"
        >
          +{formatCountdown(msUntilNext)}
        </span>
      )}
    </div>
  );
}
