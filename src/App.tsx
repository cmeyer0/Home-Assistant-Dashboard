import { useCallback, useEffect, useRef, useState } from 'react';
import { HassEntities } from 'home-assistant-js-websocket';
import { Menu } from 'lucide-react';
import { AppliancesView } from './components/AppliancesView';
import { AudioView } from './components/AudioView';
import { CameraModal } from './components/CameraModal';
import { CamerasView } from './components/CamerasView';
import { ClimateView } from './components/ClimateView';
import { HaExportView } from './components/HaExportView';
import { LightingView } from './components/LightingView';
import { OverviewView } from './components/OverviewView';
import { SecurityView } from './components/SecurityView';
import { Sidebar } from './components/Sidebar';
import { VideoMatrixView } from './components/VideoMatrixView';
import { INITIAL_HOME_STATE, TRACKS } from './data/initialState';
import {
  HaConnectionConfig,
  HaConnectionStatus,
  applyHaEntitiesToState,
  callHaService,
  clearHaConfig,
  connectToHomeAssistant,
  countMatchedEntities,
  disconnectFromHomeAssistant,
  getMatrixOptionForSource,
  isHaConnected,
  loadHaConfig,
  saveHaConfig,
} from './services/haClient';
import {
  ActivityEvent,
  AlarmMode,
  AudioSource,
  CameraFeed,
  FanMode,
  HomeState,
  HvacMode,
  RoomId,
  ViewId,
} from './types/home';

const STORAGE_KEY = 'twin_ridge_home_v3';

const VIEW_LABELS: Record<ViewId, string> = {
  overview: 'Overview',
  lighting: 'Lighting',
  audio: 'Audio',
  video: 'Video Matrix',
  security: 'Security',
  cameras: 'Cameras',
  climate: 'Climate & Shades',
  appliances: 'Appliances & Misc',
  export: 'Home Assistant Setup',
};

function loadInitialState(): HomeState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_HOME_STATE;
    const parsed = JSON.parse(raw) as HomeState;
    if (
      !parsed ||
      !Array.isArray(parsed.rooms) ||
      !Array.isArray(parsed.lights) ||
      !Array.isArray(parsed.videoZones) ||
      !Array.isArray(parsed.appliances)
    ) {
      return INITIAL_HOME_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_HOME_STATE;
  }
}

function nowTimeStamp(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function prependEvent(
  events: ActivityEvent[],
  category: ActivityEvent['category'],
  message: string
): ActivityEvent[] {
  const next: ActivityEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowTimeStamp(),
    category,
    message,
  };
  return [next, ...events].slice(0, 24);
}

export default function App() {
  const [state, setState] = useState<HomeState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId>('living');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [inspectedCameraId, setInspectedCameraId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [haConfig, setHaConfig] = useState<HaConnectionConfig>(loadHaConfig);
  const [haStatus, setHaStatus] = useState<HaConnectionStatus>('disconnected');
  const [haMessage, setHaMessage] = useState<string | null>(null);
  const [haEntities, setHaEntities] = useState<HassEntities | null>(null);
  const didAutoConnect = useRef(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const sendService = useCallback(
    (
      domain: string,
      service: string,
      data?: Record<string, unknown>,
      target?: { entity_id: string | string[] }
    ) => {
      if (!isHaConnected()) return;
      callHaService(domain, service, data, target).catch((err) => {
        showToast(err instanceof Error ? `HA error: ${err.message}` : 'Home Assistant command failed');
      });
    },
    [showToast]
  );

  const handleConnectHa = useCallback(
    async (config: HaConnectionConfig) => {
      saveHaConfig(config);
      setHaConfig(config);
      setHaMessage(null);
      try {
        await connectToHomeAssistant(config, {
          onStatus: (status, message) => {
            setHaStatus(status);
            if (message) setHaMessage(message);
          },
          onEntities: (entities) => {
            setHaEntities(entities);
            setState((prev) => applyHaEntitiesToState(prev, entities));
          },
        });
        showToast('Connected live to Home Assistant');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to connect to Home Assistant.';
        setHaStatus('error');
        setHaMessage(msg);
        throw err;
      }
    },
    [showToast]
  );

  const handleDisconnectHa = useCallback(() => {
    disconnectFromHomeAssistant();
    setHaStatus('disconnected');
    setHaMessage('Disconnected — running in preview mode');
    setHaEntities(null);
    const updated = { ...haConfig, autoConnect: false };
    saveHaConfig(updated);
    setHaConfig(updated);
    showToast('Disconnected from Home Assistant');
  }, [haConfig, showToast]);

  // Auto-connect once on mount if user previously saved a live connection
  useEffect(() => {
    if (didAutoConnect.current) return;
    didAutoConnect.current = true;
    if (haConfig.autoConnect && haConfig.hassUrl && (haConfig.authMode === 'oauth' || haConfig.token)) {
      handleConnectHa(haConfig).catch(() => {
        // Error surfaced in haStatus/haMessage
      });
    }
    return () => {
      disconnectFromHomeAssistant();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist state in localStorage (only for preview/mappings)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing contexts
    }
  }, [state]);

  // Advance audio playback timer when playing in preview mode
  useEffect(() => {
    if (!state.audioPlayer.isPlaying || haStatus === 'connected') return;
    const id = window.setInterval(() => {
      setState((prev) => {
        const track = TRACKS[prev.audioPlayer.trackIndex] ?? TRACKS[0];
        const nextProgress = prev.audioPlayer.progressSec + 1;
        if (nextProgress >= track.durationSec) {
          const nextIndex = prev.audioPlayer.repeat
            ? prev.audioPlayer.trackIndex
            : prev.audioPlayer.shuffle
              ? (prev.audioPlayer.trackIndex + 1 + Math.floor(Math.random() * (TRACKS.length - 1))) %
                TRACKS.length
              : (prev.audioPlayer.trackIndex + 1) % TRACKS.length;
          return {
            ...prev,
            audioPlayer: {
              ...prev.audioPlayer,
              trackIndex: nextIndex,
              progressSec: 0,
            },
          };
        }
        return {
          ...prev,
          audioPlayer: {
            ...prev.audioPlayer,
            progressSec: nextProgress,
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.audioPlayer.isPlaying, haStatus]);

  const handleToggleLight = (lightId: string) => {
    const target = state.lights.find((l) => l.id === lightId);
    if (target) {
      sendService(
        'light',
        target.isOn ? 'turn_off' : 'turn_on',
        undefined,
        { entity_id: target.entityId }
      );
    }
    setState((prev) => ({
      ...prev,
      lights: prev.lights.map((l) =>
        l.id === lightId
          ? { ...l, isOn: !l.isOn, brightness: !l.isOn && l.brightness === 0 ? 60 : l.brightness }
          : l
      ),
    }));
  };

  const handleSetLightBrightness = (lightId: string, brightness: number) => {
    const target = state.lights.find((l) => l.id === lightId);
    if (target) {
      if (brightness <= 0) {
        sendService('light', 'turn_off', undefined, { entity_id: target.entityId });
      } else {
        sendService(
          'light',
          'turn_on',
          { brightness_pct: brightness },
          { entity_id: target.entityId }
        );
      }
    }
    setState((prev) => ({
      ...prev,
      lights: prev.lights.map((l) =>
        l.id === lightId ? { ...l, brightness, isOn: brightness > 0 } : l
      ),
    }));
  };

  const handleSetLightTemp = (lightId: string, colorTemp: number) => {
    const target = state.lights.find((l) => l.id === lightId);
    if (target) {
      sendService(
        'light',
        'turn_on',
        { color_temp_kelvin: colorTemp },
        { entity_id: target.entityId }
      );
    }
    setState((prev) => ({
      ...prev,
      lights: prev.lights.map((l) => (l.id === lightId ? { ...l, colorTemp } : l)),
    }));
  };

  const handleSetRoomBrightness = (roomId: RoomId, value: number) => {
    const ids = state.lights.filter((l) => l.roomId === roomId).map((l) => l.entityId);
    if (ids.length > 0) {
      if (value <= 0) {
        sendService('light', 'turn_off', undefined, { entity_id: ids });
      } else {
        sendService('light', 'turn_on', { brightness_pct: value }, { entity_id: ids });
      }
    }
    setState((prev) => ({
      ...prev,
      lights: prev.lights.map((l) =>
        l.roomId === roomId ? { ...l, brightness: value, isOn: value > 0 } : l
      ),
    }));
  };

  const handleApplyScene = (sceneId: string, roomId?: RoomId) => {
    const presetConfig: Record<
      string,
      { isOn: boolean; brightness: number; colorTemp: number; shade?: number }
    > = {
      bright: { isOn: true, brightness: 95, colorTemp: 3400, shade: 90 },
      relax: { isOn: true, brightness: 35, colorTemp: 2400, shade: 20 },
      movie: { isOn: true, brightness: 14, colorTemp: 2300, shade: 0 },
      evening: { isOn: true, brightness: 62, colorTemp: 2700, shade: 35 },
      all_off: { isOn: false, brightness: 0, colorTemp: 2700 },
    };
    const cfg = presetConfig[sceneId] ?? presetConfig.evening;
    const scopeLabel = roomId
      ? state.rooms.find((r) => r.id === roomId)?.name ?? 'Room'
      : 'Whole home';

    const targetIds = state.lights
      .filter((l) => !roomId || l.roomId === roomId)
      .map((l) => l.entityId);
    if (targetIds.length > 0) {
      if (!cfg.isOn) {
        sendService('light', 'turn_off', undefined, { entity_id: targetIds });
      } else {
        sendService(
          'light',
          'turn_on',
          { brightness_pct: cfg.brightness },
          { entity_id: targetIds }
        );
      }
    }

    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        !roomId || r.id === roomId ? { ...r, activeSceneId: sceneId } : r
      ),
      lights: prev.lights.map((l) =>
        !roomId || l.roomId === roomId
          ? {
              ...l,
              isOn: cfg.isOn,
              brightness: cfg.isOn ? cfg.brightness : l.brightness,
              colorTemp: l.supportsColorTemp ? cfg.colorTemp : l.colorTemp,
            }
          : l
      ),
      shades:
        cfg.shade === undefined
          ? prev.shades
          : prev.shades.map((s) =>
              !roomId || s.roomId === roomId ? { ...s, position: cfg.shade as number } : s
            ),
      events: prependEvent(
        prev.events,
        'Lighting',
        `${sceneId.replace('_', ' ')} scene applied to ${scopeLabel}`
      ),
    }));
    showToast(`${scopeLabel}: ${sceneId.replace('_', ' ')}`);
  };

  const handleAllLightsOff = () => {
    handleApplyScene('all_off');
  };

  const handleTogglePlay = () => {
    const activeEntityIds = state.audioZones.filter((z) => z.grouped).map((z) => z.entityId);
    if (activeEntityIds.length > 0) {
      sendService('media_player', 'media_play_pause', undefined, {
        entity_id: activeEntityIds,
      });
    }
    setState((prev) => ({
      ...prev,
      audioPlayer: { ...prev.audioPlayer, isPlaying: !prev.audioPlayer.isPlaying },
    }));
  };

  const handlePrevTrack = () => {
    const activeEntityIds = state.audioZones.filter((z) => z.grouped).map((z) => z.entityId);
    if (activeEntityIds.length > 0) {
      sendService('media_player', 'media_previous_track', undefined, {
        entity_id: activeEntityIds,
      });
    }
    setState((prev) => ({
      ...prev,
      audioPlayer: {
        ...prev.audioPlayer,
        trackIndex: (prev.audioPlayer.trackIndex - 1 + TRACKS.length) % TRACKS.length,
        progressSec: 0,
      },
    }));
  };

  const handleNextTrack = () => {
    const activeEntityIds = state.audioZones.filter((z) => z.grouped).map((z) => z.entityId);
    if (activeEntityIds.length > 0) {
      sendService('media_player', 'media_next_track', undefined, {
        entity_id: activeEntityIds,
      });
    }
    setState((prev) => ({
      ...prev,
      audioPlayer: {
        ...prev.audioPlayer,
        trackIndex: (prev.audioPlayer.trackIndex + 1) % TRACKS.length,
        progressSec: 0,
      },
    }));
  };

  const handleSeek = (sec: number) => {
    setState((prev) => ({
      ...prev,
      audioPlayer: { ...prev.audioPlayer, progressSec: sec },
    }));
  };

  const handleToggleShuffle = () => {
    setState((prev) => ({
      ...prev,
      audioPlayer: { ...prev.audioPlayer, shuffle: !prev.audioPlayer.shuffle },
    }));
  };

  const handleToggleRepeat = () => {
    setState((prev) => ({
      ...prev,
      audioPlayer: { ...prev.audioPlayer, repeat: !prev.audioPlayer.repeat },
    }));
  };

  const handleSelectSource = (source: AudioSource) => {
    setState((prev) => ({
      ...prev,
      audioPlayer: { ...prev.audioPlayer, source },
      audioZones: prev.audioZones.map((z) => (z.grouped ? { ...z, source } : z)),
      events: prependEvent(prev.events, 'Audio', `Switched active source to ${source}`),
    }));
  };

  const handleToggleZoneGroup = (zoneId: string) => {
    setState((prev) => ({
      ...prev,
      audioZones: prev.audioZones.map((z) =>
        z.id === zoneId ? { ...z, grouped: !z.grouped, isActive: !z.grouped } : z
      ),
    }));
  };

  const handleSetZoneVolume = (zoneId: string, volume: number) => {
    const target = state.audioZones.find((z) => z.id === zoneId);
    if (target) {
      sendService(
        'media_player',
        'volume_set',
        { volume_level: volume / 100 },
        { entity_id: target.entityId }
      );
    }
    setState((prev) => ({
      ...prev,
      audioZones: prev.audioZones.map((z) =>
        z.id === zoneId ? { ...z, volume, isMuted: volume === 0 } : z
      ),
    }));
  };

  const handleToggleZoneMute = (zoneId: string) => {
    const target = state.audioZones.find((z) => z.id === zoneId);
    if (target) {
      sendService(
        'media_player',
        'volume_mute',
        { is_volume_muted: !target.isMuted },
        { entity_id: target.entityId }
      );
    }
    setState((prev) => ({
      ...prev,
      audioZones: prev.audioZones.map((z) =>
        z.id === zoneId ? { ...z, isMuted: !z.isMuted } : z
      ),
    }));
  };

  // Video Matrix handlers — routes real HDBT Matrix select.* options!
  const handleRouteVideo = (zoneId: string, sourceId: string) => {
    const zone = state.videoZones.find((z) => z.id === zoneId);
    const srcIndex = state.videoSources.findIndex((s) => s.id === sourceId);
    const src = srcIndex >= 0 ? state.videoSources[srcIndex] : undefined;
    if (!zone || !src) return;

    const optionName = getMatrixOptionForSource(zone.outputEntityId, src.name, srcIndex);
    sendService(
      'select',
      'select_option',
      { option: optionName },
      { entity_id: zone.outputEntityId }
    );
    if (zone.entityId && !zone.isOn) {
      sendService('media_player', 'turn_on', undefined, { entity_id: zone.entityId });
    }

    showToast(`${zone.name} → ${src.name}`);
    setState((prev) => ({
      ...prev,
      videoZones: prev.videoZones.map((z) =>
        z.id === zoneId ? { ...z, sourceId, isOn: true } : z
      ),
      events: prependEvent(prev.events, 'Video', `Routed ${src.name} to ${zone.name}`),
    }));
  };

  const handleRouteSourceToAll = (sourceId: string) => {
    const srcIndex = state.videoSources.findIndex((s) => s.id === sourceId);
    const src = srcIndex >= 0 ? state.videoSources[srcIndex] : undefined;
    if (!src) return;

    state.videoZones.forEach((z) => {
      const optionName = getMatrixOptionForSource(z.outputEntityId, src.name, srcIndex);
      sendService(
        'select',
        'select_option',
        { option: optionName },
        { entity_id: z.outputEntityId }
      );
    });

    showToast(`Sent ${src.name} to all TVs`);
    setState((prev) => ({
      ...prev,
      videoZones: prev.videoZones.map((z) => ({ ...z, sourceId, isOn: true })),
      events: prependEvent(prev.events, 'Video', `Routed ${src.name} to all displays`),
    }));
  };

  const handleToggleVideoPower = (zoneId: string) => {
    const zone = state.videoZones.find((z) => z.id === zoneId);
    if (zone?.entityId) {
      sendService('media_player', zone.isOn ? 'turn_off' : 'turn_on', undefined, {
        entity_id: zone.entityId,
      });
    }
    setState((prev) => ({
      ...prev,
      videoZones: prev.videoZones.map((z) => (z.id === zoneId ? { ...z, isOn: !z.isOn } : z)),
    }));
  };

  const handleAllTvsOff = () => {
    const playerIds = state.videoZones.map((z) => z.entityId).filter(Boolean);
    if (playerIds.length > 0) {
      sendService('media_player', 'turn_off', undefined, { entity_id: playerIds });
    }
    setState((prev) => ({
      ...prev,
      videoZones: prev.videoZones.map((z) => ({ ...z, isOn: false })),
      events: prependEvent(prev.events, 'Video', 'Powered off all TV displays'),
    }));
    showToast('All TVs powered off');
  };

  const handleSetVideoVolume = (zoneId: string, volume: number) => {
    const zone = state.videoZones.find((z) => z.id === zoneId);
    if (zone?.entityId) {
      sendService(
        'media_player',
        'volume_set',
        { volume_level: volume / 100 },
        { entity_id: zone.entityId }
      );
    }
    setState((prev) => ({
      ...prev,
      videoZones: prev.videoZones.map((z) =>
        z.id === zoneId ? { ...z, volume, isMuted: volume === 0 } : z
      ),
    }));
  };

  const handleToggleVideoMute = (zoneId: string) => {
    const zone = state.videoZones.find((z) => z.id === zoneId);
    if (zone?.entityId) {
      sendService(
        'media_player',
        'volume_mute',
        { is_volume_muted: !zone.isMuted },
        { entity_id: zone.entityId }
      );
    }
    setState((prev) => ({
      ...prev,
      videoZones: prev.videoZones.map((z) =>
        z.id === zoneId ? { ...z, isMuted: !z.isMuted } : z
      ),
    }));
  };

  const handleRemoteCommand = (zoneName: string, command: string) => {
    showToast(`${zoneName}: ${command}`);
  };

  // Appliances handlers
  const handleToggleAppliance = (id: string) => {
    setState((prev) => {
      const target = prev.appliances.find((a) => a.id === id);
      if (!target) return prev;
      const nextOn = !target.isOn;
      showToast(`${target.name} turned ${nextOn ? 'on' : 'off'}`);
      return {
        ...prev,
        appliances: prev.appliances.map((a) =>
          a.id === id
            ? {
                ...a,
                isOn: nextOn,
                statusText: nextOn
                  ? a.id === 'app-water'
                    ? 'Open'
                    : 'Running'
                  : a.id === 'app-water'
                    ? 'Closed'
                    : 'Off',
              }
            : a
        ),
        events: prependEvent(
          prev.events,
          'Appliances',
          `${target.name} turned ${nextOn ? 'on' : 'off'}`
        ),
      };
    });
  };

  const handleSetApplianceMode = (id: string, mode: string) => {
    setState((prev) => ({
      ...prev,
      appliances: prev.appliances.map((a) => (a.id === id ? { ...a, activeMode: mode } : a)),
    }));
  };

  const handleSetAlarmMode = (mode: AlarmMode) => {
    const svc =
      mode === 'disarmed'
        ? 'alarm_disarm'
        : mode === 'armed_home'
          ? 'alarm_arm_home'
          : mode === 'armed_night'
            ? 'alarm_arm_night'
            : 'alarm_arm_away';
    sendService('alarm_control_panel', svc, undefined, { entity_id: state.alarmEntityId });

    const label =
      mode === 'disarmed'
        ? 'System disarmed'
        : mode === 'armed_home'
          ? 'Armed Home'
          : mode === 'armed_night'
            ? 'Armed Night'
            : 'Armed Away';

    setState((prev) => ({
      ...prev,
      alarmMode: mode,
      events: prependEvent(prev.events, 'Security', `${label} via keypad`),
    }));
    showToast(label);
  };

  const handleToggleLock = (lockId: string) => {
    const target = state.locks.find((l) => l.id === lockId);
    if (!target) return;
    const nextLocked = !target.locked;
    if (target.type === 'garage') {
      sendService('cover', nextLocked ? 'close_cover' : 'open_cover', undefined, {
        entity_id: target.entityId,
      });
    } else {
      sendService('lock', nextLocked ? 'lock' : 'unlock', undefined, {
        entity_id: target.entityId,
      });
    }
    const action =
      target.type === 'garage'
        ? nextLocked
          ? 'closed'
          : 'opened'
        : nextLocked
          ? 'locked'
          : 'unlocked';
    showToast(`${target.name} ${action}`);
    setState((prev) => ({
      ...prev,
      locks: prev.locks.map((l) => (l.id === lockId ? { ...l, locked: nextLocked } : l)),
      events: prependEvent(prev.events, 'Security', `${target.name} ${action}`),
    }));
  };

  const handleToggleSensorDemo = (sensorId: string) => {
    setState((prev) => ({
      ...prev,
      sensors: prev.sensors.map((s) =>
        s.id === sensorId ? { ...s, open: !s.open, lastChanged: nowTimeStamp() } : s
      ),
    }));
  };

  const handleToggleRecording = (camId: string) => {
    setState((prev) => ({
      ...prev,
      cameras: prev.cameras.map((c) => (c.id === camId ? { ...c, recording: !c.recording } : c)),
    }));
  };

  const handleToggleMotionAlerts = (camId: string) => {
    setState((prev) => ({
      ...prev,
      cameras: prev.cameras.map((c) =>
        c.id === camId ? { ...c, motionAlerts: !c.motionAlerts } : c
      ),
    }));
  };

  const handleSnapshot = (camName: string) => {
    setState((prev) => ({
      ...prev,
      events: prependEvent(prev.events, 'Camera', `Snapshot captured from ${camName}`),
    }));
    showToast(`Saved snapshot from ${camName}`);
  };

  const handleAdjustTarget = (zoneId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      climateZones: prev.climateZones.map((cz) => {
        if (cz.id !== zoneId) return cz;
        const next = Math.max(58, Math.min(82, cz.targetTemp + delta));
        sendService('climate', 'set_temperature', { temperature: next }, { entity_id: cz.entityId });
        const statusLabel =
          cz.mode === 'off'
            ? 'System off'
            : next > cz.currentTemp + 0.2
              ? 'Heating to target'
              : next < cz.currentTemp - 0.2
                ? 'Cooling to target'
                : 'Holding setpoint';
        return { ...cz, targetTemp: next, statusLabel };
      }),
    }));
  };

  const handleSetHvacMode = (zoneId: string, mode: HvacMode) => {
    const cz = state.climateZones.find((c) => c.id === zoneId);
    if (cz) {
      sendService('climate', 'set_hvac_mode', { hvac_mode: mode }, { entity_id: cz.entityId });
    }
    setState((prev) => ({
      ...prev,
      climateZones: prev.climateZones.map((c) =>
        c.id === zoneId
          ? {
              ...c,
              mode,
              statusLabel: mode === 'off' ? 'System off' : 'Holding setpoint',
            }
          : c
      ),
    }));
  };

  const handleSetFanMode = (zoneId: string, fan: FanMode) => {
    const cz = state.climateZones.find((c) => c.id === zoneId);
    if (cz) {
      sendService('climate', 'set_fan_mode', { fan_mode: fan }, { entity_id: cz.entityId });
    }
    setState((prev) => ({
      ...prev,
      climateZones: prev.climateZones.map((c) => (c.id === zoneId ? { ...c, fan } : c)),
    }));
  };

  const handleSetShadePosition = (shadeId: string, position: number) => {
    const sh = state.shades.find((s) => s.id === shadeId);
    if (sh) {
      sendService('cover', 'set_cover_position', { position }, { entity_id: sh.entityId });
    }
    setState((prev) => ({
      ...prev,
      shades: prev.shades.map((s) => (s.id === shadeId ? { ...s, position } : s)),
    }));
  };

  const handleUpdateResidenceName = (residenceName: string) => {
    setState((prev) => ({ ...prev, residenceName }));
  };

  const handleUpdateEntityId = (
    kind:
      | 'light'
      | 'audio'
      | 'video'
      | 'video_output'
      | 'appliance'
      | 'camera'
      | 'lock'
      | 'climate'
      | 'shade'
      | 'alarm',
    id: string,
    newEntityId: string
  ) => {
    setState((prev) => {
      if (kind === 'alarm') return { ...prev, alarmEntityId: newEntityId };
      if (kind === 'light')
        return {
          ...prev,
          lights: prev.lights.map((l) => (l.id === id ? { ...l, entityId: newEntityId } : l)),
        };
      if (kind === 'audio')
        return {
          ...prev,
          audioZones: prev.audioZones.map((z) =>
            z.id === id ? { ...z, entityId: newEntityId } : z
          ),
        };
      if (kind === 'video')
        return {
          ...prev,
          videoZones: prev.videoZones.map((z) =>
            z.id === id ? { ...z, entityId: newEntityId } : z
          ),
        };
      if (kind === 'video_output')
        return {
          ...prev,
          videoZones: prev.videoZones.map((z) =>
            z.id === id ? { ...z, outputEntityId: newEntityId } : z
          ),
        };
      if (kind === 'appliance')
        return {
          ...prev,
          appliances: prev.appliances.map((a) =>
            a.id === id ? { ...a, entityId: newEntityId } : a
          ),
        };
      if (kind === 'camera')
        return {
          ...prev,
          cameras: prev.cameras.map((c) => (c.id === id ? { ...c, entityId: newEntityId } : c)),
        };
      if (kind === 'lock')
        return {
          ...prev,
          locks: prev.locks.map((l) => (l.id === id ? { ...l, entityId: newEntityId } : l)),
        };
      if (kind === 'climate')
        return {
          ...prev,
          climateZones: prev.climateZones.map((cz) =>
            cz.id === id ? { ...cz, entityId: newEntityId } : cz
          ),
        };
      return {
        ...prev,
        shades: prev.shades.map((s) => (s.id === id ? { ...s, entityId: newEntityId } : s)),
      };
    });
  };

  const handleResetDefaults = () => {
    disconnectFromHomeAssistant();
    clearHaConfig();
    setHaStatus('disconnected');
    setHaMessage(null);
    setHaEntities(null);
    setState(INITIAL_HOME_STATE);
    window.localStorage.removeItem(STORAGE_KEY);
    showToast('Dashboard reset to default preview');
  };

  const inspectedCamera: CameraFeed | undefined = state.cameras.find(
    (c) => c.id === inspectedCameraId
  );
  const lightsOnCount = state.lights.filter((l) => l.isOn).length;
  const currentRoomName =
    state.rooms.find((r) => r.id === selectedRoomId)?.name ?? 'Living Room';
  const entityCounts = countMatchedEntities(state, haEntities);

  return (
    <div className="min-h-screen flex bg-[#0B0C0E] text-[#F4F3EF]">
      <Sidebar
        activeView={activeView}
        selectedRoomId={selectedRoomId}
        rooms={state.rooms}
        residenceName={state.residenceName}
        outdoorTemp={state.outdoorTemp}
        outdoorCondition={state.outdoorCondition}
        lightsOnCount={lightsOnCount}
        mobileOpen={mobileMenuOpen}
        onSelectView={setActiveView}
        onSelectRoom={setSelectedRoomId}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 bg-[#0B0C0E]/90 backdrop-blur-md border-b border-white/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.06] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <span className="text-[#969AA3] hidden sm:inline">{state.residenceName}</span>
              <span className="text-[#5C6069] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-[#F4F3EF] font-medium truncate">
                {activeView === 'overview' ? currentRoomName : VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveView(activeView === 'export' ? 'overview' : 'export')}
            className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              haStatus === 'connected'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-[#181B20] border-white/[0.1] text-[#F4F3EF] hover:border-[#E2B96F]/60 hover:text-[#E2B96F]'
            }`}
          >
            {activeView === 'export'
              ? 'Back to Home'
              : haStatus === 'connected'
                ? 'HA Connected'
                : 'Connect HA'}
          </button>
        </header>

        {/* Main viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeView === 'overview' && (
            <OverviewView
              state={state}
              selectedRoomId={selectedRoomId}
              onSelectView={setActiveView}
              onApplyScene={handleApplyScene}
              onToggleLight={handleToggleLight}
              onSetRoomBrightness={handleSetRoomBrightness}
              onTogglePlay={handleTogglePlay}
              onPrevTrack={handlePrevTrack}
              onNextTrack={handleNextTrack}
              onSetZoneVolume={handleSetZoneVolume}
              onToggleZoneMute={handleToggleZoneMute}
              onToggleLock={handleToggleLock}
              onInspectCamera={(cam) => setInspectedCameraId(cam.id)}
              onSetShadePosition={handleSetShadePosition}
              onRouteVideo={handleRouteVideo}
              onToggleVideoPower={handleToggleVideoPower}
            />
          )}

          {activeView === 'lighting' && (
            <LightingView
              state={state}
              onToggleLight={handleToggleLight}
              onSetLightBrightness={handleSetLightBrightness}
              onSetLightTemp={handleSetLightTemp}
              onApplyScene={handleApplyScene}
              onAllLightsOff={handleAllLightsOff}
            />
          )}

          {activeView === 'audio' && (
            <AudioView
              state={state}
              onTogglePlay={handleTogglePlay}
              onPrevTrack={handlePrevTrack}
              onNextTrack={handleNextTrack}
              onSeek={handleSeek}
              onToggleShuffle={handleToggleShuffle}
              onToggleRepeat={handleToggleRepeat}
              onSelectSource={handleSelectSource}
              onToggleZoneGroup={handleToggleZoneGroup}
              onSetZoneVolume={handleSetZoneVolume}
              onToggleZoneMute={handleToggleZoneMute}
            />
          )}

          {activeView === 'video' && (
            <VideoMatrixView
              state={state}
              onRouteSource={handleRouteVideo}
              onRouteSourceToAll={handleRouteSourceToAll}
              onToggleZonePower={handleToggleVideoPower}
              onAllTvsOff={handleAllTvsOff}
              onSetZoneVolume={handleSetVideoVolume}
              onToggleZoneMute={handleToggleVideoMute}
              onRemoteCommand={handleRemoteCommand}
            />
          )}

          {activeView === 'security' && (
            <SecurityView
              state={state}
              onSetAlarmMode={handleSetAlarmMode}
              onToggleLock={handleToggleLock}
              onToggleSensorDemo={handleToggleSensorDemo}
            />
          )}

          {activeView === 'cameras' && (
            <CamerasView
              state={state}
              onInspectCamera={(cam) => setInspectedCameraId(cam.id)}
              onToggleRecording={handleToggleRecording}
              onToggleMotionAlerts={handleToggleMotionAlerts}
            />
          )}

          {activeView === 'climate' && (
            <ClimateView
              state={state}
              onAdjustTarget={handleAdjustTarget}
              onSetHvacMode={handleSetHvacMode}
              onSetFanMode={handleSetFanMode}
              onSetShadePosition={handleSetShadePosition}
            />
          )}

          {activeView === 'appliances' && (
            <AppliancesView
              state={state}
              onToggleAppliance={handleToggleAppliance}
              onSetApplianceMode={handleSetApplianceMode}
            />
          )}

          {activeView === 'export' && (
            <HaExportView
              state={state}
              haConfig={haConfig}
              haStatus={haStatus}
              haMessage={haMessage}
              matchedCount={entityCounts.matched}
              totalEntityCount={entityCounts.total}
              onConnectHa={handleConnectHa}
              onDisconnectHa={handleDisconnectHa}
              onUpdateResidenceName={handleUpdateResidenceName}
              onUpdateEntityId={handleUpdateEntityId}
              onResetDefaults={handleResetDefaults}
            />
          )}
        </main>
      </div>

      {/* Fullscreen camera modal */}
      {inspectedCamera && (
        <CameraModal
          camera={inspectedCamera}
          onClose={() => setInspectedCameraId(null)}
          onToggleRecording={handleToggleRecording}
          onToggleMotionAlerts={handleToggleMotionAlerts}
          onSnapshot={handleSnapshot}
        />
      )}

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#1E2229] border border-white/[0.12] text-sm text-[#F4F3EF] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
