import { useEffect, useState } from 'react';
import { Grid2x2, Maximize2, Radio, ShieldAlert, Square } from 'lucide-react';
import { CameraFeed, HomeState } from '../types/home';

interface CamerasViewProps {
  state: HomeState;
  onInspectCamera: (camera: CameraFeed) => void;
  onToggleRecording: (id: string) => void;
  onToggleMotionAlerts: (id: string) => void;
}

const GROUPS = ['All', 'Entry', 'Exterior', 'Backyard'] as const;

export function CamerasView({
  state,
  onInspectCamera,
  onToggleRecording,
  onToggleMotionAlerts,
}: CamerasViewProps) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('All');
  const [layout, setLayout] = useState<'grid' | 'focus'>('grid');
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filtered =
    group === 'All' ? state.cameras : state.cameras.filter((c) => c.group === group);

  const timeStr = clock.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const recCount = state.cameras.filter((c) => c.recording).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-[#969AA3] tabular-nums">
            {recCount} of {state.cameras.length} recording · Local NVR
          </p>
          <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
            Cameras
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#15181D] rounded-xl border border-white/[0.06]">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  group === g
                    ? 'bg-[#E2B96F] text-[#0B0C0E]'
                    : 'text-[#969AA3] hover:text-[#F4F3EF]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#15181D] rounded-xl border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid layout"
              className={`p-1.5 rounded-lg transition-colors ${
                layout === 'grid'
                  ? 'bg-white/[0.12] text-[#F4F3EF]'
                  : 'text-[#969AA3] hover:text-[#F4F3EF]'
              }`}
            >
              <Grid2x2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('focus')}
              aria-label="Single column layout"
              className={`p-1.5 rounded-lg transition-colors ${
                layout === 'focus'
                  ? 'bg-white/[0.12] text-[#F4F3EF]'
                  : 'text-[#969AA3] hover:text-[#F4F3EF]'
              }`}
            >
              <Square className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        className={`grid gap-5 ${
          layout === 'grid' && filtered.length > 1
            ? 'grid-cols-1 lg:grid-cols-2'
            : 'grid-cols-1 max-w-4xl'
        }`}
      >
        {filtered.map((cam) => (
          <article
            key={cam.id}
            className="rounded-2xl overflow-hidden bg-[#15181D] border border-white/[0.08]"
          >
            <button
              type="button"
              onClick={() => onInspectCamera(cam)}
              className="group relative block w-full aspect-video bg-[#0B0C0E] overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E2B96F]"
            >
              <img
                src={cam.image}
                alt={cam.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35"
                aria-hidden="true"
              />
              <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums text-[#F4F3EF]">
                <span className="bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded">
                  {cam.resolution}
                </span>
                <span className="bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded">
                  {timeStr}
                </span>
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-medium text-[#F4F3EF]">{cam.name}</h2>
                  <p className="text-xs text-[#C8C6BF]">
                    {cam.location} · Last motion {cam.lastMotion}
                  </p>
                </div>
                <span className="p-2 rounded-lg bg-black/55 text-[#F4F3EF] opacity-85 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" />
                </span>
              </div>
            </button>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#70757F] truncate">{cam.entityId}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleMotionAlerts(cam.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    cam.motionAlerts
                      ? 'bg-[#E2B96F]/15 text-[#E2B96F]'
                      : 'bg-white/[0.05] text-[#969AA3] hover:text-[#F4F3EF]'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{cam.motionAlerts ? 'Alerts On' : 'Muted'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleRecording(cam.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    cam.recording
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-white/[0.05] text-[#969AA3] hover:text-[#F4F3EF]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{cam.recording ? 'Recording' : 'Standby'}</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
