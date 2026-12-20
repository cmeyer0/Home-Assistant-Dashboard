import { useState } from 'react';
import { Lightbulb, Power } from 'lucide-react';
import { SCENES } from '../data/initialState';
import { HomeState, RoomId } from '../types/home';

interface LightingViewProps {
  state: HomeState;
  onToggleLight: (lightId: string) => void;
  onSetLightBrightness: (lightId: string, brightness: number) => void;
  onSetLightTemp: (lightId: string, colorTemp: number) => void;
  onApplyScene: (sceneId: string, roomId?: RoomId) => void;
  onAllLightsOff: () => void;
}

export function LightingView({
  state,
  onToggleLight,
  onSetLightBrightness,
  onSetLightTemp,
  onApplyScene,
  onAllLightsOff,
}: LightingViewProps) {
  const [filterRoom, setFilterRoom] = useState<'all' | RoomId>('all');

  const filteredRooms =
    filterRoom === 'all' ? state.rooms : state.rooms.filter((r) => r.id === filterRoom);

  const totalOn = state.lights.filter((l) => l.isOn).length;

  return (
    <div className="space-y-6">
      {/* Header summary & global scenes */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-[#969AA3] tabular-nums">
            {totalOn} of {state.lights.length} circuits illuminated
          </p>
          <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
            Lighting
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {SCENES.filter((s) => s.id !== 'all_off').map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() =>
                onApplyScene(scene.id, filterRoom === 'all' ? undefined : filterRoom)
              }
              className="px-4 py-2 rounded-xl text-sm font-medium bg-[#181B20] border border-white/[0.08] text-[#F4F3EF] hover:border-[#E2B96F]/50 hover:text-[#E2B96F] transition-colors whitespace-nowrap shrink-0"
            >
              {scene.name}
            </button>
          ))}
          <button
            type="button"
            onClick={onAllLightsOff}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-white/[0.06] text-[#F4F3EF] hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0"
          >
            <Power className="w-4 h-4" />
            <span>All Off</span>
          </button>
        </div>
      </div>

      {/* Room filter segmented bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterRoom('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            filterRoom === 'all'
              ? 'bg-[#E2B96F] text-[#0B0C0E]'
              : 'bg-[#15181D] text-[#969AA3] hover:text-[#F4F3EF]'
          }`}
        >
          All Rooms
        </button>
        {state.rooms.map((room) => (
          <button
            key={room.id}
            type="button"
            onClick={() => setFilterRoom(room.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filterRoom === room.id
                ? 'bg-[#E2B96F] text-[#0B0C0E]'
                : 'bg-[#15181D] text-[#969AA3] hover:text-[#F4F3EF]'
            }`}
          >
            {room.name}
          </button>
        ))}
      </div>

      {/* Room lighting groups */}
      <div className="space-y-8">
        {filteredRooms.map((room) => {
          const lights = state.lights.filter((l) => l.roomId === room.id);
          if (lights.length === 0) return null;
          const activeCount = lights.filter((l) => l.isOn).length;

          return (
            <section key={room.id} className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-normal text-[#F4F3EF]">{room.name}</h2>
                <span className="text-xs text-[#969AA3] tabular-nums">
                  {room.floor} · {activeCount} of {lights.length} on
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {lights.map((light) => {
                  const glowOpacity = light.isOn ? (light.brightness / 100) * 0.14 : 0;
                  return (
                    <div
                      key={light.id}
                      className="rounded-2xl border border-white/[0.08] p-5 space-y-4 transition-colors"
                      style={{
                        background: light.isOn
                          ? `linear-gradient(160deg, rgba(226, 185, 111, ${glowOpacity.toFixed(
                              3
                            )}) 0%, #15181D 62%)`
                          : '#131519',
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              light.isOn
                                ? 'bg-[#E2B96F]/20 text-[#E2B96F]'
                                : 'bg-white/[0.05] text-[#70757F]'
                            }`}
                          >
                            <Lightbulb className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-[#F4F3EF] truncate">
                              {light.name}
                            </p>
                            <p className="text-xs font-mono text-[#70757F] truncate">
                              {light.entityId}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={light.isOn}
                          aria-label={`Toggle ${light.name}`}
                          onClick={() => onToggleLight(light.id)}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                            light.isOn ? 'bg-[#E2B96F]' : 'bg-white/[0.12]'
                          }`}
                        >
                          <span
                            className={`block w-4 h-4 rounded-full bg-[#0B0C0E] shadow transition-transform duration-150 ${
                              light.isOn ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Brightness slider */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#969AA3]">Brightness</span>
                          <span className="font-mono tabular-nums text-[#F4F3EF]">
                            {light.isOn ? `${light.brightness}%` : 'Off'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={light.isOn ? light.brightness : 0}
                          aria-label={`${light.name} brightness`}
                          onChange={(e) => onSetLightBrightness(light.id, Number(e.target.value))}
                          className="control-slider"
                          style={{
                            background: `linear-gradient(to right, #E2B96F ${
                              light.isOn ? light.brightness : 0
                            }%, rgba(255,255,255,0.12) ${light.isOn ? light.brightness : 0}%)`,
                          }}
                        />
                      </div>

                      {/* Color temperature slider */}
                      {light.supportsColorTemp && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#969AA3]">Color warmth</span>
                            <span className="font-mono tabular-nums text-[#969AA3]">
                              {light.colorTemp}K
                            </span>
                          </div>
                          <input
                            type="range"
                            min={2200}
                            max={5000}
                            step={100}
                            disabled={!light.isOn}
                            value={light.colorTemp}
                            aria-label={`${light.name} color temperature`}
                            onChange={(e) => onSetLightTemp(light.id, Number(e.target.value))}
                            className="control-slider"
                            style={{
                              background:
                                'linear-gradient(to right, #E2A258 0%, #F4E4C8 50%, #BFD6F6 100%)',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
