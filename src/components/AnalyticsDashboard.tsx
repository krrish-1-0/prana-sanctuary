import React from 'react';
import { Flame, Clock, Wind, Activity, Leaf } from 'lucide-react';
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
          icon={<Clock className="w-4 h-4" style={{ color: 'var(--sage)' }} />}
          label="Mindful Minutes"
          value={`${totalMinutes}`}
          sub="Total Sanctuary Time"
        />
        <StatCard
          icon={<Flame className="w-4 h-4" style={{ color: 'var(--turmeric)' }} />}
          label="Daily Streak"
          value={`${streak}d`}
          sub="Consecutive Days"
        />
        <StatCard
          icon={<Wind className="w-4 h-4" style={{ color: 'var(--sage)' }} />}
          label="Longest Retention"
          value={`${analytics.longestBreathHoldSeconds.toFixed(1)}s`}
          sub="Kumbhaka Peak"
        />
        <StatCard
          icon={<Activity className="w-4 h-4" style={{ color: 'var(--turmeric)' }} />}
          label="Completed Sessions"
          value={`${analytics.sessions.length}`}
          sub="Pranayama & Reiki"
        />
      </div>

      {/* 7-Day Consistency Bar Chart */}
      <div className="sanctuary-panel rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <h3
              className="font-serif-editorial text-xl font-normal"
              style={{ color: 'var(--ink)' }}
            >
              7-Day Prana Consistency
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              Daily mindful practice minutes
            </p>
          </div>
          <span
            className="text-[11px] uppercase tracking-[0.16em] flex items-center gap-1.5"
            style={{ color: 'var(--sage-ink)' }}
          >
            <Leaf className="w-3.5 h-3.5" />
            Stored Locally
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2.5 sm:gap-4 items-end h-36">
          {heatmap.map((day) => {
            const pct = Math.min(100, Math.round((day.minutes / maxDayMin) * 100));
            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-2 h-full justify-end">
                <div
                  className="text-[11px] tabular-nums"
                  style={{ color: day.minutes > 0 ? 'var(--ink-muted)' : 'var(--ink-subtle)' }}
                >
                  {day.minutes > 0 ? `${day.minutes}m` : '·'}
                </div>
                <div
                  className="w-full max-w-[44px] flex-1 rounded-xl border flex items-end overflow-hidden p-1"
                  style={{
                    backgroundColor: 'var(--surface-inset)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div
                    className="w-full rounded-lg transition-all duration-700"
                    style={{
                      height: `${day.minutes > 0 ? Math.max(14, pct) : 0}%`,
                      backgroundColor: day.minutes > 0 ? 'var(--sage)' : 'transparent',
                      opacity: day.minutes > 0 ? 0.85 : 0,
                    }}
                  />
                </div>
                <div
                  className="text-[11px] uppercase tracking-[0.08em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {day.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="sanctuary-panel rounded-3xl p-6 sm:p-7">
        <h3
          className="font-serif-editorial text-xl font-normal mb-5"
          style={{ color: 'var(--ink)' }}
        >
          Recent Practice &amp; Mood Shifts
        </h3>
        {analytics.sessions.length === 0 ? (
          <p className="text-sm reading-prose" style={{ color: 'var(--ink-muted)' }}>
            No sessions recorded yet. Begin any Pranayama, Reiki, or Meditation practice to observe your quiet rhythm over time.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {analytics.sessions.slice(0, 12).map((s) => {
              const dt = new Date(s.dateISO);
              const mins = Math.max(1, Math.round(s.durationSeconds / 60));
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl sanctuary-inset text-sm"
                >
                  <div>
                    <div
                      className="font-serif-editorial text-base font-normal"
                      style={{ color: 'var(--ink)' }}
                    >
                      {s.title}
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--ink-subtle)' }}>
                      {dt.toLocaleDateString()} ·{' '}
                      {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {s.moodBefore && s.moodAfter && (
                      <span
                        className="text-[11px] px-2.5 py-1 rounded-full border"
                        style={{
                          backgroundColor: 'var(--sage-soft)',
                          borderColor: 'var(--sage-border)',
                          color: 'var(--sage-ink)',
                        }}
                      >
                        {MOOD_LABELS[s.moodBefore - 1]} → {MOOD_LABELS[s.moodAfter - 1]}
                      </span>
                    )}
                    <span
                      className="text-xs font-medium tabular-nums"
                      style={{ color: 'var(--turmeric-ink)' }}
                    >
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
  <div className="sanctuary-card rounded-2xl p-5">
    <div className="flex items-center justify-between">
      <span
        className="text-[11px] uppercase tracking-[0.14em]"
        style={{ color: 'var(--ink-muted)' }}
      >
        {label}
      </span>
      {icon}
    </div>
    <div
      className="mt-3 font-serif-editorial text-3xl sm:text-4xl font-light tabular-nums leading-none"
      style={{ color: 'var(--ink)' }}
    >
      {value}
    </div>
    <div className="mt-1.5 text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
      {sub}
    </div>
  </div>
);
