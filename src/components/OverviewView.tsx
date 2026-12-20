import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Lock,
  Pause,
  Play,
  Shield,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SCENES, TRACKS } from '../data/initialState';
import {
  CameraFeed,
  HomeState,
  RoomId,
  ViewId,
} from '../types/home';

interface OverviewViewProps {
  state: HomeState;
  selectedRoomId: RoomId;
  onSelectView: (view: ViewId) => void;
  onApplyScene: (sceneId: string, roomId?: RoomId) => void;
  onToggleLight: (lightId: string) => void;
  onSetRoomBrightness: (roomId: RoomId, value: number) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSetZoneVolume: (zoneId: string, volume: number) => void;
  onToggleZoneMute: (zoneId: string) => void;
  onToggleLock: (lockId: string) => void;
  onInspectCamera: (camera: CameraFeed) => void;
  onSetShadePosition: (shadeId: string, position: number) => void;
  onRouteVideo: (zoneId: string, sourceId: string) => void;
  onToggleVideoPower: (zoneId: string) => void;
}

export function OverviewView({
  state,
  selectedRoomId,
  onSelectView,
  onApplyScene,
  onToggleLight,
  onSetRoomBrightness,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSetZoneVolume,
  onToggleZoneMute,
  onToggleLock,
  onInspectCamera,
  onSetShadePosition,
  onRouteVideo,
  onToggleVideoPower,
}: OverviewViewProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const room = state.rooms.find((r) => r.id === selectedRoomId) ?? state.rooms[0];
  const roomLights = state.lights.filter((l) => l.roomId === room.id);
  const lightsOn = roomLights.filter((l) => l.isOn);
  const avgBrightness =
    lightsOn.length > 0
      ? Math.round(lightsOn.reduce((sum, l) => sum + l.brightness, 0) / lightsOn.length)
      : 0;

  const roomShades = state.shades.filter((s) => s.roomId === room.id);
  const roomVideoZone = state.videoZones.find((vz) => vz.roomId === room.id);
  const activeZone =
    state.audioZones.find((z) => z.roomId === room.id) ??
    state.audioZones.find((z) => z.isActive) ??
    state.audioZones[0];
  const currentTrack = TRACKS[state.audioPlayer.trackIndex] ?? TRACKS[0];

  const alarmLabel =
    state.alarmMode === 'disarmed'
      ? 'Disarmed'
      : state.alarmMode === 'armed_home'
        ? 'Armed Home'
        : state.alarmMode === 'armed_away'
          ? 'Armed Away'
          : 'Armed Night';

  const clockDisplay = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateDisplay = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // Dynamically modulate hero brightness subtly with the room's active lighting
  const photoBrightness = lightsOn.length === 0 ? 0.42 : 0.58 + (avgBrightness / 100) * 0.42;

  return (
    <div className="space-y-6">
      {/* Control4 X4 atmospheric room hero */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] min-h-[340px] lg:min-h-[380px] flex flex-col justify-between p-6 sm:p-8">
        {/* Room photograph backdrop */}
        <div
          className="absolute inset-0 transition-[filter] duration-500"
          style={{
            background: room.gradientFallback,
            filter: `brightness(${photoBrightness.toFixed(2)})`,
          }}
        >
          {room.image && (
            <img
              src={room.image}
              alt={room.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          )}
        </div>
        {/* Measured scrim for crisp WCAG AA readability */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E]/92 via-[#0B0C0E]/42 to-[#0B0C0E]/20"
          aria-hidden="true"
        />

        {/* Top row inside hero: ambient clock & date */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm text-[#D6D4CD]">
              {room.floor} · {room.temperature.toFixed(1)}° · {room.humidity}% humidity
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-light tracking-tight text-[#F4F3EF] text-balance">
              {room.name}
            </h1>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display text-3xl sm:text-4xl font-light tabular-nums text-[#F4F3EF]">
              {clockDisplay}
            </p>
            <p className="text-xs sm:text-sm text-[#D6D4CD]">{dateDisplay}</p>
          </div>
        </div>

        {/* Bottom row inside hero: scene bar & room light summary */}
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-end justify-between gap-5 pt-12">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#C8C6BF]">
              Scenes · {lightsOn.length} of {roomLights.length} lights on
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {SCENES.map((scene) => {
                const isActive = room.activeSceneId === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => onApplyScene(scene.id, room.id)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B96F]/70 ${
                      isActive
                        ? 'bg-[#E2B96F] text-[#0B0C0E]'
                        : 'bg-[#0B0C0E]/55 backdrop-blur-md text-[#F4F3EF] border border-white/[0.14] hover:bg-[#0B0C0E]/80'
                    }`}
                  >
                    {scene.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline quick dimmer */}
          <div className="w-full xl:w-72 rounded-xl bg-[#0B0C0E]/58 backdrop-blur-md border border-white/[0.12] px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#D6D4CD] font-medium">Room Lighting</span>
              <span className="font-mono tabular-nums text-[#E2B96F]">
                {lightsOn.length === 0 ? 'Off' : `${avgBrightness}%`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={avgBrightness}
              aria-label={`${room.name} master lighting brightness`}
              onChange={(e) => onSetRoomBrightness(room.id, Number(e.target.value))}
              className="control-slider"
              style={{
                background: `linear-gradient(to right, #E2B96F ${avgBrightness}%, rgba(255,255,255,0.16) ${avgBrightness}%)`,
              }}
            />
          </div>
        </div>
      </section>

      {/* Primary Controls Trio — flat single-elevation hairline cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Room Circuits & Shades */}
        <div className="lg:col-span-4 rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Lighting</h2>
              <button
                type="button"
                onClick={() => onSelectView('lighting')}
                className="flex items-center gap-1 text-xs font-medium text-[#969AA3] hover:text-[#E2B96F] transition-colors whitespace-nowrap shrink-0"
              >
                <span>All lights</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {roomLights.length > 0 ? (
              <div className="divide-y divide-white/[0.06]">
                {roomLights.map((light) => (
                  <div
                    key={light.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F3EF] truncate">{light.name}</p>
                      <p className="text-xs font-mono tabular-nums text-[#969AA3]">
                        {light.isOn ? `${light.brightness}%` : 'Off'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={light.isOn}
                      aria-label={`Toggle ${light.name}`}
                      onClick={() => onToggleLight(light.id)}
                      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B96F]/60 ${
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
                ))}
              </div>
            ) : (
              <p className="py-6 text-sm text-[#969AA3]">
                No light entities assigned to {room.name} in Home Assistant yet.
              </p>
            )}
          </div>

          {roomShades.length > 0 && (
            <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#969AA3]">
                <span>{roomShades[0].name}</span>
                <span className="font-mono tabular-nums text-[#F4F3EF]">
                  {roomShades[0].position}% open
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Close', value: 0 },
                  { label: 'Half', value: 50 },
                  { label: 'Open', value: 100 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onSetShadePosition(roomShades[0].id, preset.value)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      roomShades[0].position === preset.value
                        ? 'bg-white/[0.14] text-[#F4F3EF]'
                        : 'bg-white/[0.04] text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.08]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Now Playing Audio */}
        <div className="lg:col-span-4 rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Audio</h2>
            <button
              type="button"
              onClick={() => onSelectView('audio')}
              className="flex items-center gap-1 text-xs font-medium text-[#969AA3] hover:text-[#E2B96F] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Zones</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div
              className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/[0.08]"
              style={{ background: currentTrack.coverGradient }}
            >
              {currentTrack.coverImage && (
                <img
                  src={currentTrack.coverImage}
                  alt={currentTrack.album}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs text-[#E2B96F] truncate">
                {activeZone.name} · {state.audioPlayer.source}
              </p>
              <p className="font-display text-lg font-medium text-[#F4F3EF] truncate">
                {currentTrack.title}
              </p>
              <p className="text-xs text-[#969AA3] truncate">{currentTrack.artist}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onPrevTrack}
                aria-label="Previous track"
                className="p-2.5 rounded-xl text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06] transition-colors"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={state.audioPlayer.isPlaying ? 'Pause audio' : 'Play audio'}
                className="w-12 h-12 rounded-full bg-[#F4F3EF] text-[#0B0C0E] hover:bg-[#E2B96F] flex items-center justify-center transition-colors"
              >
                {state.audioPlayer.isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onNextTrack}
                aria-label="Next track"
                className="p-2.5 rounded-xl text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06] transition-colors"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onToggleZoneMute(activeZone.id)}
                aria-label={activeZone.isMuted ? 'Unmute zone' : 'Mute zone'}
                className="text-[#969AA3] hover:text-[#F4F3EF] transition-colors shrink-0"
              >
                {activeZone.isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={activeZone.isMuted ? 0 : activeZone.volume}
                aria-label={`${activeZone.name} volume`}
                onChange={(e) => onSetZoneVolume(activeZone.id, Number(e.target.value))}
                className="control-slider"
                style={{
                  background: `linear-gradient(to right, #F4F3EF ${
                    activeZone.isMuted ? 0 : activeZone.volume
                  }%, rgba(255,255,255,0.14) ${activeZone.isMuted ? 0 : activeZone.volume}%)`,
                }}
              />
              <span className="text-xs font-mono tabular-nums text-[#969AA3] w-8 text-right shrink-0">
                {activeZone.isMuted ? '0' : activeZone.volume}
              </span>
            </div>
          </div>
        </div>

        {/* Security & Access Summary */}
        <div className="lg:col-span-4 rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Security</h2>
            <button
              type="button"
              onClick={() => onSelectView('security')}
              className="flex items-center gap-1 text-xs font-medium text-[#969AA3] hover:text-[#E2B96F] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Keypad</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectView('security')}
            className="w-full flex items-center justify-between gap-3 py-3 border-b border-white/[0.07] text-left group"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  state.alarmMode === 'disarmed'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : state.alarmMode === 'armed_away'
                      ? 'bg-red-500/15 text-red-400'
                      : 'bg-[#E2B96F]/15 text-[#E2B96F]'
                }`}
              >
                {state.alarmMode === 'disarmed' ? (
                  <Shield className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="font-display text-lg font-medium text-[#F4F3EF] group-hover:text-[#E2B96F] transition-colors">
                  {alarmLabel}
                </p>
                <p className="text-xs text-[#969AA3]">
                  {state.sensors.filter((s) => s.open).length} sensors open
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#70757F] group-hover:text-[#E2B96F] transition-colors shrink-0" />
          </button>

          <div className="divide-y divide-white/[0.06]">
            {state.locks.slice(0, 3).map((lock) => (
              <div
                key={lock.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F3EF] truncate">{lock.name}</p>
                  <p className="text-xs text-[#969AA3]">
                    {lock.locked ? (lock.type === 'garage' ? 'Closed' : 'Locked') : lock.type === 'garage' ? 'Open' : 'Unlocked'}
                    {' · '}
                    <span className="font-mono tabular-nums">{lock.battery}%</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleLock(lock.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    lock.locked
                      ? 'bg-white/[0.06] text-[#F4F3EF] hover:bg-white/[0.12]'
                      : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  }`}
                >
                  {lock.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  <span>{lock.locked ? 'Unlock' : 'Lock'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Room Video Matrix quick strip */}
      {roomVideoZone && (
        <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
                {roomVideoZone.name}
              </h2>
              <span className="text-xs font-mono text-[#70757F]">{roomVideoZone.outputLabel}</span>
            </div>
            <p className="text-xs text-[#969AA3]">
              {roomVideoZone.isOn
                ? `Showing ${state.videoSources.find((s) => s.id === roomVideoZone.sourceId)?.name ?? 'Input'}`
                : 'Display in standby — tap any source to route and power on'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {state.videoSources.slice(0, 5).map((src) => {
              const isRouted = roomVideoZone.isOn && roomVideoZone.sourceId === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onRouteVideo(roomVideoZone.id, src.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isRouted
                      ? 'bg-[#E2B96F] text-[#0B0C0E]'
                      : 'bg-white/[0.05] text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.1]'
                  }`}
                >
                  {src.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onToggleVideoPower(roomVideoZone.id)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white/[0.06] text-[#F4F3EF] hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0"
            >
              {roomVideoZone.isOn ? 'Turn Off' : 'Turn On'}
            </button>
            <button
              type="button"
              onClick={() => onSelectView('video')}
              className="flex items-center gap-1 px-2 py-2 text-xs font-medium text-[#969AA3] hover:text-[#E2B96F] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Live Cameras Preview Strip */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Cameras</h2>
          <button
            type="button"
            onClick={() => onSelectView('cameras')}
            className="flex items-center gap-1 text-xs font-medium text-[#969AA3] hover:text-[#E2B96F] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open wall</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          className={`grid gap-4 ${
            state.cameras.length === 1
              ? 'grid-cols-1 max-w-2xl'
              : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
          }`}
        >
          {state.cameras.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => onInspectCamera(cam)}
              className="group relative aspect-video overflow-hidden rounded-2xl border border-white/[0.08] bg-[#15181D] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B96F]/70"
            >
              <img
                src={cam.image}
                alt={cam.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F3EF] truncate">{cam.name}</p>
                  <p className="text-xs text-[#C8C6BF] truncate">
                    {cam.recording ? 'Recording' : 'Standby'} · {cam.lastMotion}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#D6D4CD] shrink-0">
                  {cam.resolution}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
