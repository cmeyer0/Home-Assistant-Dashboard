import { useState } from 'react';
import { ApplianceCategory, HomeState } from '../types/home';

interface AppliancesViewProps {
  state: HomeState;
  onToggleAppliance: (id: string) => void;
  onSetApplianceMode: (id: string, mode: string) => void;
}

const CATEGORIES: ('All' | ApplianceCategory)[] = [
  'All',
  'Laundry',
  'Kitchen',
  'Utility',
  'Comfort',
];

export function AppliancesView({
  state,
  onToggleAppliance,
  onSetApplianceMode,
}: AppliancesViewProps) {
  const [category, setCategory] = useState<'All' | ApplianceCategory>('All');

  const filtered =
    category === 'All'
      ? state.appliances
      : state.appliances.filter((a) => a.category === category);

  const runningCount = state.appliances.filter((a) => a.isOn).length;
  const totalWatts = state.appliances.reduce(
    (sum, a) => sum + (a.isOn ? a.powerWatts ?? 0 : 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-[#969AA3] tabular-nums">
            {runningCount} of {state.appliances.length} active ·{' '}
            <span className="font-mono">{(totalWatts / 1000).toFixed(2)} kW</span> draw
          </p>
          <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
            Appliances & Misc
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#15181D] rounded-xl border border-white/[0.06] overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#E2B96F] text-[#0B0C0E]'
                  : 'text-[#969AA3] hover:text-[#F4F3EF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((app) => (
          <div
            key={app.id}
            className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#969AA3]">
                  {app.location} · {app.category}
                </p>
                <h2 className="font-display text-lg font-medium text-[#F4F3EF] truncate">
                  {app.name}
                </h2>
                <p className="text-xs font-mono text-[#70757F] truncate">{app.entityId}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={app.isOn}
                aria-label={`Toggle ${app.name}`}
                onClick={() => onToggleAppliance(app.id)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  app.isOn ? 'bg-[#E2B96F]' : 'bg-white/[0.12]'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-[#0B0C0E] shadow transition-transform duration-150 ${
                    app.isOn ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-white/[0.06]">
              <div>
                <p
                  className={`text-sm font-medium ${
                    app.isOn ? 'text-[#E2B96F]' : 'text-[#969AA3]'
                  }`}
                >
                  {app.statusText}
                </p>
                <p className="text-xs text-[#969AA3]">{app.detailText}</p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#F4F3EF] shrink-0">
                {app.isOn ? `${app.powerWatts ?? 0} W` : '0 W'}
              </span>
            </div>

            {app.supportsMode && app.modes && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {app.modes.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSetApplianceMode(app.id, mode)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      app.activeMode === mode
                        ? 'bg-white/[0.16] text-[#F4F3EF]'
                        : 'bg-white/[0.04] text-[#969AA3] hover:text-[#F4F3EF]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
