import { Minus, Plus } from 'lucide-react';
import { FanMode, HomeState, HvacMode } from '../types/home';

interface ClimateViewProps {
  state: HomeState;
  onAdjustTarget: (zoneId: string, delta: number) => void;
  onSetHvacMode: (zoneId: string, mode: HvacMode) => void;
  onSetFanMode: (zoneId: string, fan: FanMode) => void;
  onSetShadePosition: (shadeId: string, position: number) => void;
}

const HVAC_MODES: { id: HvacMode; label: string }[] = [
  { id: 'heat', label: 'Heat' },
  { id: 'cool', label: 'Cool' },
  { id: 'auto', label: 'Auto' },
  { id: 'off', label: 'Off' },
];

const FAN_MODES: { id: FanMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'on', label: 'On' },
  { id: 'circulate', label: 'Circulate' },
];

export function ClimateView({
  state,
  onAdjustTarget,
  onSetHvacMode,
  onSetFanMode,
  onSetShadePosition,
}: ClimateViewProps) {
  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-white/[0.08]">
        <p className="text-xs text-[#969AA3] tabular-nums">
          Outdoor {state.outdoorTemp}°F · {state.outdoorCondition}
        </p>
        <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
          Climate & Shades
        </h1>
      </div>

      {state.climateZones.length === 0 && state.shades.length === 0 && (
        <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-8 space-y-2 max-w-2xl">
          <h2 className="font-display text-xl font-medium text-[#F4F3EF]">
            No thermostats or shades imported yet
          </h2>
          <p className="text-sm text-[#969AA3]">
            Your Home Assistant export didn&apos;t include any <code className="font-mono text-xs text-[#E2B96F]">climate.*</code> or <code className="font-mono text-xs text-[#E2B96F]">cover.*</code> entities, so they were automatically omitted from your exported YAML to avoid missing-entity warnings. Share their entity IDs anytime and they&apos;ll appear right here.
          </p>
        </section>
      )}

      {/* Thermostats */}
      {state.climateZones.length > 0 && (
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {state.climateZones.map((zone) => {
          const accent =
            zone.mode === 'cool'
              ? '#60A5FA'
              : zone.mode === 'heat'
                ? '#F59E0B'
                : zone.mode === 'auto'
                  ? '#E2B96F'
                  : '#70757F';

          return (
            <div
              key={zone.id}
              className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-6 space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-medium text-[#F4F3EF]">
                    {zone.name}
                  </h2>
                  <p className="text-xs text-[#969AA3]">
                    {zone.statusLabel} · {zone.humidity}% humidity
                  </p>
                </div>
                <span className="text-xs font-mono text-[#70757F]">{zone.entityId}</span>
              </div>

              {/* Setpoint dial row */}
              <div className="flex items-center justify-between gap-6 py-2">
                <button
                  type="button"
                  onClick={() => onAdjustTarget(zone.id, -0.5)}
                  disabled={zone.mode === 'off'}
                  aria-label={`Decrease ${zone.name} setpoint`}
                  className="w-14 h-14 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-35 flex items-center justify-center text-[#F4F3EF] transition-colors shrink-0"
                >
                  <Minus className="w-5 h-5" />
                </button>

                <div className="text-center">
                  <p
                    className="font-display text-6xl font-light tabular-nums tracking-tight leading-none"
                    style={{ color: zone.mode === 'off' ? '#70757F' : '#F4F3EF' }}
                  >
                    {zone.mode === 'off' ? 'Off' : `${zone.targetTemp.toFixed(1)}°`}
                  </p>
                  <p className="text-xs text-[#969AA3] mt-2 tabular-nums">
                    Currently {zone.currentTemp.toFixed(1)}°F
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onAdjustTarget(zone.id, 0.5)}
                  disabled={zone.mode === 'off'}
                  aria-label={`Increase ${zone.name} setpoint`}
                  className="w-14 h-14 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-35 flex items-center justify-center text-[#F4F3EF] transition-colors shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* HVAC mode selector */}
              <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                <div className="flex items-center justify-between text-xs text-[#969AA3]">
                  <span>Mode</span>
                  <span style={{ color: accent }} className="capitalize font-medium">
                    {zone.mode}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {HVAC_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSetHvacMode(zone.id, m.id)}
                      className={`py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                        zone.mode === m.id
                          ? 'bg-[#E2B96F] text-[#0B0C0E]'
                          : 'bg-white/[0.05] text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.1]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fan mode selector */}
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-[#969AA3]">Fan</span>
                <div className="flex items-center gap-1.5">
                  {FAN_MODES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSetFanMode(zone.id, f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        zone.fan === f.id
                          ? 'bg-white/[0.16] text-[#F4F3EF]'
                          : 'text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </section>
      )}

      {/* Motorized Shades */}
      {state.shades.length > 0 && (
      <section className="space-y-4">
        <h2 className="font-display text-xl font-normal text-[#F4F3EF]">Motorized Shades</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {state.shades.map((shade) => {
            const closedPct = 100 - shade.position;
            return (
              <div
                key={shade.id}
                className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#F4F3EF] truncate">{shade.name}</p>
                  <p className="text-xs font-mono tabular-nums text-[#969AA3]">
                    {shade.position}% open
                  </p>
                </div>

                {/* Minimal architectural shade height visualizer */}
                <div className="relative h-24 rounded-xl bg-[#0D0F12] border border-white/[0.07] overflow-hidden">
                  <div
                    className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#2A2F3A] to-[#1B1E25] border-b border-[#E2B96F]/40 transition-all duration-300"
                    style={{ height: `${closedPct}%` }}
                  />
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={shade.position}
                  aria-label={`${shade.name} position`}
                  onChange={(e) => onSetShadePosition(shade.id, Number(e.target.value))}
                  className="control-slider"
                  style={{
                    background: `linear-gradient(to right, #E2B96F ${shade.position}%, rgba(255,255,255,0.12) ${shade.position}%)`,
                  }}
                />

                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Close', value: 0 },
                    { label: '50%', value: 50 },
                    { label: 'Open', value: 100 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => onSetShadePosition(shade.id, p.value)}
                      className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        shade.position === p.value
                          ? 'bg-white/[0.14] text-[#F4F3EF]'
                          : 'bg-white/[0.04] text-[#969AA3] hover:text-[#F4F3EF]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
}
