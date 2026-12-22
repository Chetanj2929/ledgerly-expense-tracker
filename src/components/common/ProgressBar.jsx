import React from 'react';

export default function ProgressBar({
  value = 0,
  status,
  color,
  height = 'h-2',
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));

  let barClass = 'bg-gradient-to-r from-indigo-500 to-violet-500';
  if (status === 'over') {
    barClass = 'bg-gradient-to-r from-rose-500 to-red-500';
  } else if (status === 'warning') {
    barClass = 'bg-gradient-to-r from-amber-400 to-orange-500';
  } else if (status === 'success') {
    barClass = 'bg-gradient-to-r from-emerald-500 to-teal-500';
  }

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${height} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${!color ? barClass : ''}`}
        style={{
          width: `${clamped}%`,
          ...(color ? { backgroundColor: color } : {}),
        }}
      />
    </div>
  );
}
