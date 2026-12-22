import { Flame, Beef, Droplet, Wheat } from 'lucide-react';
import { Card } from './ui/card';
import { macroColors, macroLabels } from '@/lib/constants';
import type { Macros } from '@/domain/nutrition';
const icons = { calories: Flame, protein: Beef, fat: Droplet, carbs: Wheat };
export function MacroCards({ totals, targets }: { totals: Macros; targets: Macros }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
      {(Object.keys(macroLabels) as (keyof Macros)[]).map((key) => {
        const Icon = icons[key],
          percent = Math.min(100, Math.round((totals[key] / Math.max(1, targets[key])) * 100)),
          color = macroColors[key];
        return (
          <Card key={key} className="p-4 md:p-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Icon size={16} style={{ color }} />
                {macroLabels[key]}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {key === 'calories' ? 'ккал' : 'г'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <strong className="text-2xl font-semibold tracking-tight">
                  {Math.round(totals[key]).toLocaleString('uk-UA')}
                </strong>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  із {Math.round(targets[key]).toLocaleString('uk-UA')}{' '}
                  {key === 'calories' ? 'ккал' : 'г'}
                </p>
              </div>
              <div className="relative h-13 w-13 shrink-0">
                <svg
                  viewBox="0 0 50 50"
                  className="h-full w-full -rotate-90"
                  aria-label={`${macroLabels[key]}: ${percent}%`}
                >
                  <circle
                    cx="25"
                    cy="25"
                    r="21"
                    fill="none"
                    stroke="currentColor"
                    className="text-muted"
                    strokeWidth="4"
                  />
                  <circle
                    cx="25"
                    cy="25"
                    r="21"
                    fill="none"
                    stroke={color}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${percent * 1.3195} 131.95`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold">
                  {percent}%
                </span>
              </div>
            </div>
            <div className="mt-4 border-t pt-3 text-[10px] text-muted-foreground">
              {totals[key] > targets[key]
                ? `Понад орієнтир на ${Math.round(totals[key] - targets[key])}`
                : `Залишилось ${Math.round(targets[key] - totals[key])}`}{' '}
              {key === 'calories' ? 'ккал' : 'г'}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
