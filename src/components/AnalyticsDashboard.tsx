import React from 'react';
import { Flame, Clock, Wind, Activity, Sparkles } from 'lucide-react';
import type { AnalyticsState } from '../types';
import { calculateStreakDays, getLast7DaysHeatmap } from '../engines/storage';

interface AnalyticsDashboardProps {
  analytics: AnalyticsState;
}

const MOOD_LABELS = ['Drained', 'Tense', 'Steady', 'Calm', 'Radiant'];

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ analytics }) => {
  const streak = calculateStreakDays(analytics.sessions);
  const heatmap = getLast7DaysHeatmap(analytics.sessions);
  const totalMinutes = Math.round(analytics.totalMindfulSeconds / 60);
  const maxDayMin = Math.max(15, ...heatmap.map((d) => d.minutes));

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Clock className="w-5 h-5 text-teal-400" />}
          label="Mindful Minutes"
          value={`${totalMinutes}`}
          sub="Total Sanctuary Time"
        />
        <StatCard
          icon={<Flame className="w-5 h-5 text-amber-400" />}
          label="Daily Streak"
          value={`${streak}d`}
          sub="Consecutive Days"
        />
        <StatCard
          icon={<Wind className="w-5 h-5 text-sky-400" />}
          label="Longest Retention"
          value={`${analytics.longestBreathHoldSeconds.toFixed(1)}s`}
          sub="CO2 Tolerance Peak"
        />
        <StatCard
          icon={<Activity className="w-5 h-5 text-violet-400" />}
          label="Completed Sessions"
          value={`${analytics.sessions.length}`}
          sub="Pranayama & Reiki"
        />
      </div>

      {/* 7-Day Consistency Heatmap */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800/80">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-semibold text-white">7-Day Prana Consistency</h3>
            <p className="text-xs text-slate-400">Daily mindful practice minutes</p>
          </div>
          <span className="text-xs text-teal-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Live Local Analytics
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-32">
          {heatmap.map((day) => {
            const pct = Math.min(100, Math.round((day.minutes / maxDayMin) * 100));
            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {day.minutes > 0 ? `${day.minutes}m` : '·'}
                </div>
                <div className="w-full max-w-[44px] flex-1 bg-slate-900/90 rounded-xl border border-slate-800/80 flex items-end overflow-hidden p-1">
                  <div
                    className="w-full rounded-lg transition-all duration-500"
                    style={{
                      height: `${day.minutes > 0 ? Math.max(14, pct) : 0}%`,
                      background:
                        day.minutes > 0
                          ? 'linear-gradient(180deg, #2DD4BF 0%, #0D9488 100%)'
                          : 'transparent',
                      boxShadow: day.minutes > 0 ? '0 0 14px rgba(45, 212, 191, 0.35)' : 'none',
                    }}
                  />
                </div>
                <div className="text-xs font-medium text-slate-400">{day.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800/80">
        <h3 className="text-base font-semibold text-white mb-4">Recent Practice & Mood Shifts</h3>
        {analytics.sessions.length === 0 ? (
          <p className="text-sm text-slate-400">
            No sessions recorded yet. Start any Pranayama, Reiki, or Meditation session to track your progress.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {analytics.sessions.slice(0, 12).map((s) => {
              const dt = new Date(s.dateISO);
              const mins = Math.max(1, Math.round(s.durationSeconds / 60));
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80 text-sm"
                >
                  <div>
                    <div className="font-medium text-white">{s.title}</div>
                    <div className="text-xs text-slate-400">
                      {dt.toLocaleDateString()} • {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {s.moodBefore && s.moodAfter && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-teal-500/10 border border-teal-400/20 text-teal-300">
                        {MOOD_LABELS[s.moodBefore - 1]} → {MOOD_LABELS[s.moodAfter - 1]}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-amber-300 tabular-nums">
                      {s.breathHoldSeconds ? `${s.breathHoldSeconds.toFixed(1)}s hold` : `${mins} min`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}> = ({ icon, label, value, sub }) => (
  <div className="glass-card rounded-2xl p-4 border border-slate-800/80">
    <div className="flex items-center justify-between">
      <span className="text-xs text-slate-400">{label}</span>
      {icon}
    </div>
    <div className="mt-2 text-2xl sm:text-3xl font-light text-white tabular-nums">{value}</div>
    <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>
  </div>
);
