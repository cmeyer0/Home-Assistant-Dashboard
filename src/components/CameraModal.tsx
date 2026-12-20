import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Mic,
  MicOff,
  Radio,
  ShieldAlert,
  Video,
  X,
} from 'lucide-react';
import { CameraFeed } from '../types/home';

interface CameraModalProps {
  camera: CameraFeed;
  onClose: () => void;
  onToggleRecording: (id: string) => void;
  onToggleMotionAlerts: (id: string) => void;
  onSnapshot: (name: string) => void;
}

export function CameraModal({
  camera,
  onClose,
  onToggleRecording,
  onToggleMotionAlerts,
  onSnapshot,
}: CameraModalProps) {
  const [clock, setClock] = useState(() => new Date());
  const [talkActive, setTalkActive] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [ptzStatus, setPtzStatus] = useState('Centered');

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleSnapshot = () => {
    setFlashing(true);
    onSnapshot(camera.name);
    window.setTimeout(() => setFlashing(false), 220);
  };

  const handlePtz = (dir: string) => {
    setPtzStatus(`Stepped ${dir}`);
    window.setTimeout(() => setPtzStatus('Centered'), 1600);
  };

  const timeString = clock.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${camera.name} camera view`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-2xl bg-[#131519] border border-white/[0.1] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/[0.08]">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF] truncate">
              {camera.name}
            </h2>
            <p className="text-xs text-[#969AA3] truncate">
              {camera.location} · {camera.resolution} · Last motion {camera.lastMotion}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera modal"
            className="p-2 rounded-xl text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative aspect-video bg-[#0B0C0E] overflow-hidden">
          <img
            src={camera.image}
            alt={camera.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {flashing && (
            <div className="absolute inset-0 bg-white/70 pointer-events-none transition-opacity" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35 pointer-events-none" />

          {/* Live timecode overlay */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums text-[#F4F3EF]">
            <span className="bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-md">
              {camera.entityId}
            </span>
            <span className="bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-md">
              {timeString} · {camera.recording ? 'Recording' : 'Standby'}
            </span>
          </div>

          {/* Bottom overlay controls */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSnapshot}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md text-xs font-medium text-[#F4F3EF] border border-white/[0.12] transition-colors whitespace-nowrap shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span>Snapshot</span>
              </button>
              <button
                type="button"
                onClick={() => setTalkActive((prev) => !prev)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl backdrop-blur-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  talkActive
                    ? 'bg-[#E2B96F] text-[#0B0C0E] border-[#E2B96F]'
                    : 'bg-black/60 hover:bg-black/80 text-[#F4F3EF] border-white/[0.12]'
                }`}
              >
                {talkActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                <span>{talkActive ? 'Mic Open' : 'Two-Way Talk'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleRecording(camera.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl backdrop-blur-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  camera.recording
                    ? 'bg-red-600/85 text-white border-red-500/60'
                    : 'bg-black/60 hover:bg-black/80 text-[#F4F3EF] border-white/[0.12]'
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>{camera.recording ? 'Stop Recording' : 'Record'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleMotionAlerts(camera.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl backdrop-blur-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  camera.motionAlerts
                    ? 'bg-[#1D2027]/90 text-[#E2B96F] border-[#E2B96F]/40'
                    : 'bg-black/60 hover:bg-black/80 text-[#F4F3EF] border-white/[0.12]'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{camera.motionAlerts ? 'Motion On' : 'Motion Off'}</span>
              </button>
            </div>

            {camera.supportsPtz && (
              <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md rounded-xl p-2 border border-white/[0.12]">
                <div className="grid grid-cols-3 gap-1">
                  <div />
                  <button
                    type="button"
                    onClick={() => handlePtz('up')}
                    aria-label="Tilt camera up"
                    className="p-1.5 rounded-lg hover:bg-white/15 text-[#F4F3EF] transition-colors"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => handlePtz('left')}
                    aria-label="Pan camera left"
                    className="p-1.5 rounded-lg hover:bg-white/15 text-[#F4F3EF] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center justify-center">
                    <Video className="w-3.5 h-3.5 text-[#969AA3]" />
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePtz('right')}
                    aria-label="Pan camera right"
                    className="p-1.5 rounded-lg hover:bg-white/15 text-[#F4F3EF] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onClick={() => handlePtz('down')}
                    aria-label="Tilt camera down"
                    className="p-1.5 rounded-lg hover:bg-white/15 text-[#F4F3EF] transition-colors"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <div />
                </div>
                <span className="text-xs text-[#969AA3] pr-1.5 whitespace-nowrap">
                  {ptzStatus}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
