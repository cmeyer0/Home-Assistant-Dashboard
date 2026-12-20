import {
  Link2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TRACKS } from '../data/initialState';
import { AudioSource, HomeState } from '../types/home';

interface AudioViewProps {
  state: HomeState;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onSelectSource: (source: AudioSource) => void;
  onToggleZoneGroup: (zoneId: string) => void;
  onSetZoneVolume: (zoneId: string, volume: number) => void;
  onToggleZoneMute: (zoneId: string) => void;
}

const SOURCES: AudioSource[] = ['Spotify', 'AirPlay 2', 'Apple Music', 'Turntable', 'TV Audio'];

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AudioView({
  state,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onToggleShuffle,
  onToggleRepeat,
  onSelectSource,
  onToggleZoneGroup,
  onSetZoneVolume,
  onToggleZoneMute,
}: AudioViewProps) {
  const track = TRACKS[state.audioPlayer.trackIndex] ?? TRACKS[0];
  const progressPct = Math.min(100, (state.audioPlayer.progressSec / track.durationSec) * 100);
  const activeZonesCount = state.audioZones.filter((z) => z.grouped).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-[#969AA3] tabular-nums">
            {activeZonesCount} zone{activeZonesCount === 1 ? '' : 's'} linked · {state.audioPlayer.source}
          </p>
          <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
            Audio
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {SOURCES.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => onSelectSource(src)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                state.audioPlayer.source === src
                  ? 'bg-[#E2B96F] text-[#0B0C0E]'
                  : 'bg-[#15181D] text-[#969AA3] hover:text-[#F4F3EF]'
              }`}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      {/* Main Listen stage */}
      <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 lg:col-span-3">
            <div
              className="aspect-square w-full max-w-[260px] mx-auto rounded-2xl overflow-hidden border border-white/[0.1] shadow-2xl"
              style={{ background: track.coverGradient }}
            >
              {track.coverImage && (
                <img
                  src={track.coverImage}
                  alt={track.album}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>

          <div className="md:col-span-8 lg:col-span-9 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#E2B96F]">
                Now playing · {state.audioPlayer.source}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-light text-[#F4F3EF]">
                {track.title}
              </h2>
              <p className="text-sm text-[#969AA3]">
                {track.artist} · {track.album}
              </p>
            </div>

            {/* Scrubber */}
            <div className="space-y-2">
              <input
                type="range"
                min={0}
                max={track.durationSec}
                value={state.audioPlayer.progressSec}
                aria-label="Track playback position"
                onChange={(e) => onSeek(Number(e.target.value))}
                className="control-slider"
                style={{
                  background: `linear-gradient(to right, #E2B96F ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                }}
              />
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#969AA3]">
                <span>{formatSeconds(state.audioPlayer.progressSec)}</span>
                <span>{formatSeconds(track.durationSec)}</span>
              </div>
            </div>

            {/* Transport controls */}
            <div className="flex items-center justify-between sm:justify-start gap-4">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle shuffle"
                className={`p-2.5 rounded-xl transition-colors ${
                  state.audioPlayer.shuffle
                    ? 'text-[#E2B96F] bg-[#E2B96F]/15'
                    : 'text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06]'
                }`}
              >
                <Shuffle className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onPrevTrack}
                aria-label="Previous track"
                className="p-2.5 rounded-xl text-[#F4F3EF] hover:bg-white/[0.06] transition-colors"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={state.audioPlayer.isPlaying ? 'Pause' : 'Play'}
                className="w-14 h-14 rounded-full bg-[#F4F3EF] text-[#0B0C0E] hover:bg-[#E2B96F] flex items-center justify-center transition-colors shrink-0"
              >
                {state.audioPlayer.isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6 ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onNextTrack}
                aria-label="Next track"
                className="p-2.5 rounded-xl text-[#F4F3EF] hover:bg-white/[0.06] transition-colors"
              >
                <SkipForward className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onToggleRepeat}
                aria-label="Toggle repeat"
                className={`p-2.5 rounded-xl transition-colors ${
                  state.audioPlayer.repeat
                    ? 'text-[#E2B96F] bg-[#E2B96F]/15'
                    : 'text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06]'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-room speaker matrix */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-normal text-[#F4F3EF]">Speaker Zones</h2>
          <p className="text-xs text-[#969AA3]">Link rooms to share the active stream</p>
        </div>

        <div className="rounded-2xl bg-[#15181D] border border-white/[0.08] divide-y divide-white/[0.07]">
          {state.audioZones.map((zone) => (
            <div
              key={zone.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleZoneGroup(zone.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    zone.grouped
                      ? 'bg-[#E2B96F] text-[#0B0C0E]'
                      : 'bg-white/[0.06] text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.12]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{zone.grouped ? 'Linked' : 'Join'}</span>
                </button>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F3EF] truncate">{zone.name}</p>
                  <p className="text-xs font-mono text-[#70757F] truncate">{zone.entityId}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-64 shrink-0">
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
                  aria-label={`${zone.name} volume`}
                  onChange={(e) => onSetZoneVolume(zone.id, Number(e.target.value))}
                  className="control-slider"
                  style={{
                    background: `linear-gradient(to right, ${
                      zone.grouped ? '#E2B96F' : '#F4F3EF'
                    } ${zone.isMuted ? 0 : zone.volume}%, rgba(255,255,255,0.12) ${
                      zone.isMuted ? 0 : zone.volume
                    }%)`,
                  }}
                />
                <span className="text-xs font-mono tabular-nums text-[#F4F3EF] w-8 text-right shrink-0">
                  {zone.isMuted ? '0' : zone.volume}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
