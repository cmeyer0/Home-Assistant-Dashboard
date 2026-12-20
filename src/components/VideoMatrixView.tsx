import { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CornerUpLeft,
  Home,
  Pause,
  Play,
  Power,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HomeState } from '../types/home';

interface VideoMatrixViewProps {
  state: HomeState;
  onRouteSource: (zoneId: string, sourceId: string) => void;
  onRouteSourceToAll: (sourceId: string) => void;
  onToggleZonePower: (zoneId: string) => void;
  onAllTvsOff: () => void;
  onSetZoneVolume: (zoneId: string, volume: number) => void;
  onToggleZoneMute: (zoneId: string) => void;
  onRemoteCommand: (zoneName: string, command: string) => void;
}

export function VideoMatrixView({
  state,
  onRouteSource,
  onRouteSourceToAll,
  onToggleZonePower,
  onAllTvsOff,
  onSetZoneVolume,
  onToggleZoneMute,
  onRemoteCommand,
}: VideoMatrixViewProps) {
  const [selectedSourceId, setSelectedSourceId] = useState(
    state.videoSources[0]?.id ?? 'vs-atv-main'
  );
  const [activeRemoteZoneId, setActiveRemoteZoneId] = useState(
    state.videoZones[0]?.id ?? 'vz-living'
  );
  const [remotePlaying, setRemotePlaying] = useState(true);

  const activeTvsCount = state.videoZones.filter((z) => z.isOn).length;
  const activeRemoteZone =
    state.videoZones.find((z) => z.id === activeRemoteZoneId) ?? state.videoZones[0];
  const activeRemoteSource = state.videoSources.find(
    (s) => s.id === activeRemoteZone?.sourceId
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-[#969AA3] tabular-nums">
            {activeTvsCount} of {state.videoZones.length} displays active · {state.videoSources.length}×{state.videoZones.length} matrix
          </p>
          <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
            Video Matrix
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onRouteSourceToAll(selectedSourceId)}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-[#E2B96F] text-[#0B0C0E] hover:bg-[#ecd097] transition-colors whitespace-nowrap shrink-0"
          >
            Send {state.videoSources.find((s) => s.id === selectedSourceId)?.name} to All TVs
          </button>
          <button
            type="button"
            onClick={onAllTvsOff}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-white/[0.06] text-[#F4F3EF] hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0"
          >
            <Power className="w-3.5 h-3.5" />
            <span>All TVs Off</span>
          </button>
        </div>
      </div>

      {/* Interactive Crosspoint Routing Matrix */}
      <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Routing Grid</h2>
            <p className="text-xs text-[#969AA3]">
              Tap any cell to route an input source straight to a TV display
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {state.videoSources.map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setSelectedSourceId(src.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedSourceId === src.id
                    ? 'bg-white/[0.14] text-[#F4F3EF]'
                    : 'text-[#969AA3] hover:text-[#F4F3EF]'
                }`}
              >
                {src.inputLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.07] text-xs text-[#969AA3]">
                <th className="py-3 px-5 font-medium whitespace-nowrap sticky left-0 bg-[#15181D] z-10">
                  Display Output
                </th>
                {state.videoSources.map((src) => (
                  <th
                    key={src.id}
                    className="py-3 px-3 font-medium text-center whitespace-nowrap min-w-[116px]"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSourceId(src.id)}
                      className={`inline-flex flex-col items-center gap-0.5 transition-colors ${
                        selectedSourceId === src.id ? 'text-[#E2B96F]' : 'text-[#969AA3] hover:text-[#F4F3EF]'
                      }`}
                    >
                      <span className="font-mono text-[10px]">{src.inputLabel}</span>
                      <span className="text-xs font-medium">{src.name}</span>
                    </button>
                  </th>
                ))}
                <th className="py-3 px-5 font-medium text-right whitespace-nowrap">Power</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {state.videoZones.map((zone) => (
                <tr key={zone.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-5 whitespace-nowrap sticky left-0 bg-[#15181D] z-10">
                    <button
                      type="button"
                      onClick={() => setActiveRemoteZoneId(zone.id)}
                      className="text-left group"
                    >
                      <p
                        className={`font-medium transition-colors ${
                          activeRemoteZoneId === zone.id
                            ? 'text-[#E2B96F]'
                            : 'text-[#F4F3EF] group-hover:text-[#E2B96F]'
                        }`}
                      >
                        {zone.name}
                      </p>
                      <p className="text-[11px] font-mono text-[#70757F]">
                        {zone.outputLabel} · {zone.isOn ? 'On' : 'Standby'}
                      </p>
                    </button>
                  </td>

                  {state.videoSources.map((src) => {
                    const isRouted = zone.isOn && zone.sourceId === src.id;
                    return (
                      <td key={src.id} className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            onRouteSource(zone.id, src.id);
                            setActiveRemoteZoneId(zone.id);
                          }}
                          className={`w-full py-2 px-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                            isRouted
                              ? 'bg-[#E2B96F] text-[#0B0C0E]'
                              : 'bg-white/[0.04] text-[#969AA3] hover:bg-white/[0.1] hover:text-[#F4F3EF]'
                          }`}
                        >
                          {isRouted ? 'Active' : 'Route'}
                        </button>
                      </td>
                    );
                  })}

                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleZonePower(zone.id)}
                      aria-label={`Toggle power for ${zone.name}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        zone.isOn
                          ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                          : 'bg-white/[0.05] text-[#969AA3] hover:text-[#F4F3EF]'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{zone.isOn ? 'On' : 'Off'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom split: Display Zone cards + Control4-style Source Remote */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.videoZones.map((zone) => {
            const routedSrc = state.videoSources.find((s) => s.id === zone.sourceId);
            const isSelected = activeRemoteZoneId === zone.id;
            return (
              <div
                key={zone.id}
                className={`rounded-2xl bg-[#15181D] border p-5 space-y-4 transition-colors ${
                  isSelected ? 'border-[#E2B96F]/50' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveRemoteZoneId(zone.id)}
                    className="flex items-center gap-3 text-left min-w-0"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        zone.isOn
                          ? 'bg-[#E2B96F]/20 text-[#E2B96F]'
                          : 'bg-white/[0.05] text-[#70757F]'
                      }`}
                    >
                      <Tv className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F3EF] truncate">{zone.name}</p>
                      <p className="text-xs text-[#969AA3] truncate">
                        {zone.isOn ? routedSrc?.name ?? 'Active' : 'Display off'} ·{' '}
                        <span className="font-mono">{zone.outputLabel}</span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={zone.isOn}
                    aria-label={`Toggle ${zone.name}`}
                    onClick={() => onToggleZonePower(zone.id)}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                      zone.isOn ? 'bg-[#E2B96F]' : 'bg-white/[0.12]'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-[#0B0C0E] shadow transition-transform duration-150 ${
                        zone.isOn ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Source selector dropdown */}
                <label className="block space-y-1.5">
                  <span className="text-xs text-[#969AA3]">Input Source</span>
                  <select
                    value={zone.sourceId}
                    onChange={(e) => onRouteSource(zone.id, e.target.value)}
                    className="w-full rounded-xl bg-[#0D0F12] border border-white/[0.1] px-3 py-2 text-xs text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                  >
                    {state.videoSources.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.inputLabel} — {src.name}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Zone volume */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleZoneMute(zone.id)}
                    aria-label={zone.isMuted ? `Unmute ${zone.name}` : `Mute ${zone.name}`}
                    className="text-[#969AA3] hover:text-[#F4F3EF] transition-colors shrink-0"
                  >
                    {zone.isMuted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={zone.isMuted ? 0 : zone.volume}
                    disabled={!zone.isOn}
                    aria-label={`${zone.name} volume`}
                    onChange={(e) => onSetZoneVolume(zone.id, Number(e.target.value))}
                    className="control-slider"
                    style={{
                      background: `linear-gradient(to right, #E2B96F ${
                        zone.isMuted || !zone.isOn ? 0 : zone.volume
                      }%, rgba(255,255,255,0.12) ${
                        zone.isMuted || !zone.isOn ? 0 : zone.volume
                      }%)`,
                    }}
                  />
                  <span className="text-xs font-mono tabular-nums text-[#969AA3] w-7 text-right shrink-0">
                    {zone.isMuted || !zone.isOn ? '0' : zone.volume}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active TV Remote Control */}
        {activeRemoteZone && (
          <aside className="xl:col-span-4 rounded-2xl bg-[#15181D] border border-white/[0.08] p-6 space-y-5 sticky top-24">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-[#E2B96F]">Active Remote</p>
                <h2 className="font-display text-xl font-medium text-[#F4F3EF]">
                  {activeRemoteZone.name}
                </h2>
                <p className="text-xs text-[#969AA3]">
                  {activeRemoteSource?.name ?? 'No source'} ·{' '}
                  <span className="font-mono">{activeRemoteZone.outputLabel}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleZonePower(activeRemoteZone.id)}
                aria-label="Power remote TV"
                className={`p-2.5 rounded-xl transition-colors ${
                  activeRemoteZone.isOn
                    ? 'bg-red-500/15 text-red-300 hover:bg-red-500/25'
                    : 'bg-white/[0.06] text-[#969AA3] hover:text-[#F4F3EF]'
                }`}
              >
                <Power className="w-4 h-4" />
              </button>
            </div>

            {/* D-Pad */}
            <div className="grid grid-cols-3 gap-2 max-w-[220px] mx-auto py-2">
              <div />
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Up')}
                aria-label="Navigate up"
                className="h-14 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-[#F4F3EF] transition-colors"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Left')}
                aria-label="Navigate left"
                className="h-14 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-[#F4F3EF] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Select')}
                className="h-14 rounded-2xl bg-[#E2B96F] hover:bg-[#ecd097] text-[#0B0C0E] text-xs font-semibold transition-colors"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Right')}
                aria-label="Navigate right"
                className="h-14 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-[#F4F3EF] transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Down')}
                aria-label="Navigate down"
                className="h-14 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-[#F4F3EF] transition-colors"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <div />
            </div>

            {/* Quick transport & navigation */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Back')}
                className="py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F3EF] transition-colors"
              >
                <CornerUpLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => onRemoteCommand(activeRemoteZone.name, 'Home')}
                className="py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F3EF] transition-colors"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRemotePlaying((p) => !p);
                  onRemoteCommand(activeRemoteZone.name, remotePlaying ? 'Pause' : 'Play');
                }}
                className="py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F3EF] transition-colors"
              >
                {remotePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{remotePlaying ? 'Pause' : 'Play'}</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
