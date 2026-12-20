import {
  Home,
  Lightbulb,
  Music,
  Tv,
  Video,
  Thermometer,
  Code2,
  X,
} from 'lucide-react';
import { Room, RoomId, ViewId } from '../types/home';

interface SidebarProps {
  activeView: ViewId;
  selectedRoomId: RoomId;
  rooms: Room[];
  residenceName: string;
  outdoorTemp: number;
  outdoorCondition: string;
  lightsOnCount: number;
  mobileOpen: boolean;
  onSelectView: (view: ViewId) => void;
  onSelectRoom: (roomId: RoomId) => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string; icon: typeof Home }[] = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'lighting', label: 'Lighting', icon: Lightbulb },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'video', label: 'Video Matrix', icon: Tv },
  { id: 'cameras', label: 'Cameras', icon: Video },
  { id: 'climate', label: 'Climate', icon: Thermometer },
  { id: 'export', label: 'HA Setup', icon: Code2 },
];

export function Sidebar({
  activeView,
  selectedRoomId,
  rooms,
  residenceName,
  outdoorTemp,
  outdoorCondition,
  lightsOnCount,
  mobileOpen,
  onSelectView,
  onSelectRoom,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (view: ViewId) => {
    onSelectView(view);
    onCloseMobile();
  };

  const handleRoom = (roomId: RoomId) => {
    onSelectRoom(roomId);
    if (activeView !== 'overview' && activeView !== 'lighting') {
      onSelectView('overview');
    }
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-[#0F1115] border-r border-white/[0.07]">
      {/* Brand header — single wordmark element */}
      <div className="flex items-center justify-between px-6 h-16 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="font-display text-xl font-medium tracking-tight text-[#F4F3EF] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B96F]/60 rounded"
        >
          {residenceName}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 -mr-2 text-[#969AA3] hover:text-[#F4F3EF] transition-colors rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary system navigation */}
      <nav aria-label="Primary" className="px-3 pt-2 space-y-0.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B96F]/60 ${
                isActive
                  ? 'bg-[#1D2027] text-[#E2B96F]'
                  : 'text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2 : 1.75} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Hairline divider */}
      <div className="mx-6 my-5 border-t border-white/[0.07]" />

      {/* Rooms quick switcher */}
      <div className="px-3 flex-1 overflow-y-auto">
        <p className="px-3.5 pb-2 text-xs font-medium text-[#70757F]">Rooms</p>
        <div className="space-y-0.5">
          {rooms.map((room) => {
            const isSelected = selectedRoomId === room.id && activeView === 'overview';
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => handleRoom(room.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B96F]/60 ${
                  isSelected
                    ? 'bg-white/[0.06] text-[#F4F3EF] font-medium'
                    : 'text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.03]'
                }`}
              >
                <span className="truncate">{room.name}</span>
                <span className="text-xs font-mono tabular-nums text-[#70757F]">
                  {room.temperature.toFixed(0)}°
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet ambient weather & lighting summary */}
      <div className="px-6 py-4 border-t border-white/[0.07] text-xs text-[#969AA3] flex items-center justify-between gap-2 whitespace-nowrap shrink-0">
        <span className="font-mono tabular-nums text-[#F4F3EF]">{outdoorTemp}°F</span>
        <span aria-hidden="true">·</span>
        <span className="truncate">{outdoorCondition}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{lightsOnCount} on</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
