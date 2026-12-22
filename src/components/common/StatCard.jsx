import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconTone = 'indigo',
  trend,
  trendLabel,
  invertTrend = false,
  featured = false,
}) {
  const toneClasses = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  };

  const hasTrend = typeof trend === 'number' && Number.isFinite(trend);
  const isZero = hasTrend && Math.abs(trend) < 0.05;
  const isPositive = hasTrend && trend > 0;
  const isGood = isZero ? null : invertTrend ? !isPositive : isPositive;

  if (featured) {
    return (
      <div className="mesh-indigo relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-lg shadow-indigo-500/15 transition-transform duration-200 hover:-translate-y-0.5">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100/90">
              {label}
            </p>
            <p className="tabular-nums mt-2 text-2xl font-bold leading-tight tracking-tight xl:text-[23px] 2xl:text-[26px]">
              {value}
            </p>
          </div>
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
              <Icon className="h-5 w-5 text-white" strokeWidth={1.9} />
            </div>
          )}
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {hasTrend && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/15 px-2 py-0.5 font-semibold text-white backdrop-blur-sm">
              {isZero ? (
                <Minus className="h-3 w-3" />
              ) : isPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {Math.abs(trend).toFixed(1)}%
            </span>
          )}
          <span className="leading-snug text-indigo-100/90">
            {trendLabel || subtext}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="fintech-card fintech-card-hover flex h-full flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white xl:text-[23px] 2xl:text-[26px]">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClasses[iconTone] || toneClasses.indigo}`}
          >
            <Icon className="h-5 w-5" strokeWidth={1.9} />
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {hasTrend && (
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold ${
              isZero
                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                : isGood
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
            }`}
          >
            {isZero ? (
              <Minus className="h-3 w-3" />
            ) : isPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
        <span className="leading-snug text-slate-500 dark:text-slate-400">
          {trendLabel || subtext}
        </span>
      </div>
    </div>
  );
}
