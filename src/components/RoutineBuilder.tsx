import React, { useState } from 'react';
import { Plus, Trash2, Play, Layers } from 'lucide-react';
import type { CustomRoutine, RoutineStage } from '../types';
import { PRANAYAMA_PROTOCOLS } from '../data/protocols';

interface RoutineBuilderProps {
  routines: CustomRoutine[];
  onSaveRoutines: (next: CustomRoutine[]) => void;
  onStartRoutine: (routine: CustomRoutine) => void;
}

export const RoutineBuilder: React.FC<RoutineBuilderProps> = ({
  routines,
  onSaveRoutines,
  onStartRoutine,
}) => {
  const [name, setName] = useState('');
  const [stages, setStages] = useState<RoutineStage[]>([
    { id: 's1', type: 'pranayama', protocolId: 'anulom-vilom', label: 'Anulom Vilom', durationMinutes: 5 },
    { id: 's2', type: 'pranayama', protocolId: '4-7-8-relax', label: '4-7-8 Deep Relaxation', durationMinutes: 5 },
    { id: 's3', type: 'reiki', protocolId: 'reiki-15', label: 'Reiki Chakra Healing', durationMinutes: 10 },
  ]);

  const addStage = () => {
    setStages((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        type: 'meditation',
        protocolId: 'silent-meditation',
        label: 'Deep Meditation',
        durationMinutes: 5,
      },
    ]);
  };

  const updateStage = (idx: number, patch: Partial<RoutineStage>) => {
    setStages((prev) => prev.map((st, i) => (i === idx ? { ...st, ...patch } : st)));
  };

  const removeStage = (idx: number) => {
    setStages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || stages.length === 0) return;
    const totalMin = stages.reduce((acc, s) => acc + s.durationMinutes, 0);
    const created: CustomRoutine = {
      id: `routine-${Date.now()}`,
      name: name.trim(),
      description: `${stages.length} stages • ${totalMin} min total`,
      stages,
      createdAt: new Date().toISOString(),
    };
    onSaveRoutines([created, ...routines]);
    setName('');
  };

  const handleDelete = (id: string) => {
    onSaveRoutines(routines.filter((r) => r.id !== id));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Builder Form */}
      <form onSubmit={handleSave} className="glass-panel rounded-3xl p-6 border border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-teal-400" />
              Multi-Stage Routine Builder
            </h3>
            <p className="text-xs text-slate-400">
              Chain Pranayama, Reiki, and Meditation into a seamless guided flow
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Routine Name</label>
          <input
            type="text"
            required
            placeholder="e.g., Morning Prana Awakening"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400/50"
          />
        </div>

        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {stages.map((st, idx) => (
            <div
              key={st.id}
              className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-3 rounded-2xl bg-slate-900/70 border border-slate-800"
            >
              <span className="text-xs font-semibold text-amber-300 w-5">{idx + 1}.</span>
              <select
                value={`${st.type}:${st.protocolId}`}
                onChange={(e) => {
                  const [type, protocolId] = e.target.value.split(':') as [
                    RoutineStage['type'],
                    string
                  ];
                  const proto = PRANAYAMA_PROTOCOLS.find((p) => p.id === protocolId);
                  const label =
                    proto?.name ||
                    (type === 'reiki' ? 'Reiki Chakra Healing' : 'Deep Meditation');
                  updateStage(idx, { type, protocolId, label });
                }}
                className="flex-1 min-w-[160px] rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
              >
                {PRANAYAMA_PROTOCOLS.map((p) => (
                  <option key={p.id} value={`pranayama:${p.id}`}>
                    Pranayama: {p.name}
                  </option>
                ))}
                <option value="reiki:reiki-flow">Reiki: 7-Chakra Healing</option>
                <option value="meditation:silent-meditation">Meditation: Silent / Ambient</option>
              </select>

              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={st.durationMinutes}
                  onChange={(e) =>
                    updateStage(idx, { durationMinutes: Math.max(1, parseInt(e.target.value) || 1) })
                  }
                  className="w-16 rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs text-center text-white"
                />
                <span className="text-xs text-slate-400">min</span>
              </div>

              {stages.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeStage(idx)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                  aria-label="Remove stage"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={addStage}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4 text-teal-400" />
            Add Stage
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold text-sm transition"
          >
            Save Routine
          </button>
        </div>
      </form>

      {/* Saved Routines */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800/80 space-y-4">
        <h3 className="text-lg font-semibold text-white">Saved Sanctuary Routines</h3>
        {routines.length === 0 ? (
          <p className="text-sm text-slate-400">No saved routines yet. Build one on the left.</p>
        ) : (
          <div className="space-y-3">
            {routines.map((r) => {
              const totalMin = r.stages.reduce((acc, s) => acc + s.durationMinutes, 0);
              return (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-white">{r.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{totalMin} min • {r.stages.length} stages</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartRoutine(r)}
                        className="px-3.5 py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Begin
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 transition"
                        aria-label="Delete routine"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {r.stages.map((st, idx) => (
                      <span
                        key={st.id}
                        className="px-2.5 py-1 rounded-full text-[11px] bg-slate-950 border border-slate-800 text-slate-300"
                      >
                        {idx + 1}. {st.label} ({st.durationMinutes}m)
                      </span>
                    ))}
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
