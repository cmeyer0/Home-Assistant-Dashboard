import {
  Auth,
  Connection,
  HassEntities,
  HassEntity,
  callService,
  createConnection,
  createLongLivedTokenAuth,
  getAuth,
  subscribeEntities,
} from 'home-assistant-js-websocket';
import { AlarmMode, HomeState } from '../types/home';

export type HaConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface HaConnectionConfig {
  hassUrl: string;
  authMode: 'token' | 'oauth';
  token?: string;
  autoConnect: boolean;
}

export const HA_CONN_STORAGE_KEY = 'twin_ridge_ha_conn_v1';

let activeConnection: Connection | null = null;
let unsubscribeEntities: (() => void) | null = null;
let latestMatrixOptions: Record<string, string[]> = {};
let activeHassUrl = '';

export function normalizeHassUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export function loadHaConfig(): HaConnectionConfig {
  try {
    const raw = window.localStorage.getItem(HA_CONN_STORAGE_KEY);
    if (!raw) {
      return {
        hassUrl: '',
        authMode: 'token',
        token: '',
        autoConnect: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<HaConnectionConfig>;
    return {
      hassUrl: typeof parsed.hassUrl === 'string' ? parsed.hassUrl : '',
      authMode: parsed.authMode === 'oauth' ? 'oauth' : 'token',
      token: typeof parsed.token === 'string' ? parsed.token : '',
      autoConnect: parsed.autoConnect !== false,
    };
  } catch {
    return {
      hassUrl: '',
      authMode: 'token',
      token: '',
      autoConnect: true,
    };
  }
}

export function saveHaConfig(config: HaConnectionConfig): void {
  try {
    window.localStorage.setItem(HA_CONN_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearHaConfig(): void {
  try {
    window.localStorage.removeItem(HA_CONN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function isHaConnected(): boolean {
  return activeConnection !== null && activeConnection.connected;
}

export function getMatrixOptionForSource(
  outputEntityId: string,
  sourceName: string,
  sourceIndex: number
): string {
  const opts = latestMatrixOptions[outputEntityId];
  if (opts && opts.length > 0) {
    const lower = sourceName.toLowerCase();
    const exact = opts.find((o) => o.toLowerCase() === lower);
    if (exact) return exact;
    const partial = opts.find(
      (o) => o.toLowerCase().includes(lower) || lower.includes(o.toLowerCase())
    );
    if (partial) return partial;
    if (opts[sourceIndex]) return opts[sourceIndex];
    return opts[0];
  }
  return sourceName;
}

export async function connectToHomeAssistant(
  config: HaConnectionConfig,
  handlers: {
    onStatus: (status: HaConnectionStatus, message?: string) => void;
    onEntities: (entities: HassEntities) => void;
  }
): Promise<Connection> {
  disconnectFromHomeAssistant();

  const hassUrl = normalizeHassUrl(config.hassUrl);
  if (!hassUrl) {
    throw new Error('Enter your Home Assistant URL (for example http://homeassistant.local:8123).');
  }

  handlers.onStatus('connecting', `Connecting to ${hassUrl}...`);

  let auth: Auth;
  if (config.authMode === 'token') {
    const token = (config.token ?? '').trim();
    if (!token) {
      throw new Error('Paste a Home Assistant Long-Lived Access Token or choose OAuth Sign-In.');
    }
    auth = createLongLivedTokenAuth(hassUrl, token);
  } else {
    auth = await getAuth({ hassUrl });
  }

  const connection = await createConnection({ auth });
  activeConnection = connection;
  activeHassUrl = hassUrl;

  connection.addEventListener('ready', () => {
    handlers.onStatus('connected', `Connected to ${hassUrl}`);
  });
  connection.addEventListener('disconnected', () => {
    handlers.onStatus('connecting', 'Reconnecting to Home Assistant...');
  });
  connection.addEventListener('reconnect-error', () => {
    handlers.onStatus('error', 'Lost connection to Home Assistant.');
  });

  unsubscribeEntities = subscribeEntities(connection, (entities) => {
    // Capture live HDBT matrix option names for routing
    const nextOpts: Record<string, string[]> = {};
    for (const [id, ent] of Object.entries(entities)) {
      if (id.startsWith('select.') && Array.isArray(ent.attributes?.options)) {
        nextOpts[id] = ent.attributes.options as string[];
      }
    }
    latestMatrixOptions = nextOpts;
    handlers.onEntities(entities);
  });

  handlers.onStatus('connected', `Connected to ${hassUrl}`);
  return connection;
}

export function disconnectFromHomeAssistant(): void {
  if (unsubscribeEntities) {
    try {
      unsubscribeEntities();
    } catch {
      // Ignore unsubscribe errors
    }
    unsubscribeEntities = null;
  }
  if (activeConnection) {
    try {
      activeConnection.close();
    } catch {
      // Ignore close errors
    }
    activeConnection = null;
  }
  activeHassUrl = '';
}

export async function callHaService(
  domain: string,
  service: string,
  serviceData?: Record<string, unknown>,
  target?: { entity_id: string | string[] }
): Promise<boolean> {
  if (!activeConnection || !activeConnection.connected) {
    return false;
  }
  await callService(activeConnection, domain, service, serviceData, target);
  return true;
}

function mapAlarmState(entity: HassEntity | undefined, fallback: AlarmMode): AlarmMode {
  if (!entity) return fallback;
  if (entity.state === 'disarmed') return 'disarmed';
  if (entity.state === 'armed_away') return 'armed_away';
  if (entity.state === 'armed_night') return 'armed_night';
  if (entity.state === 'armed_home') return 'armed_home';
  return fallback;
}

export function applyHaEntitiesToState(prev: HomeState, entities: HassEntities): HomeState {
  // Lights
  const lights = prev.lights.map((light) => {
    const ent = entities[light.entityId];
    if (!ent || ent.state === 'unavailable' || ent.state === 'unknown') return light;
    const isOn = ent.state === 'on';
    const rawBri = ent.attributes?.brightness;
    const brightness =
      typeof rawBri === 'number'
        ? Math.max(0, Math.min(100, Math.round((rawBri / 255) * 100)))
        : isOn
          ? light.brightness || 100
          : light.brightness;
    const rawKelvin = ent.attributes?.color_temp_kelvin;
    const supportsColorTemp =
      typeof rawKelvin === 'number' ||
      (Array.isArray(ent.attributes?.supported_color_modes) &&
        (ent.attributes.supported_color_modes as string[]).includes('color_temp'));
    return {
      ...light,
      isOn,
      brightness,
      colorTemp: typeof rawKelvin === 'number' ? rawKelvin : light.colorTemp,
      supportsColorTemp,
    };
  });

  // Audio zones
  const audioZones = prev.audioZones.map((zone) => {
    const ent = entities[zone.entityId];
    if (!ent || ent.state === 'unavailable' || ent.state === 'unknown') return zone;
    const rawVol = ent.attributes?.volume_level;
    const volume =
      typeof rawVol === 'number' ? Math.max(0, Math.min(100, Math.round(rawVol * 100))) : zone.volume;
    const isMuted =
      typeof ent.attributes?.is_volume_muted === 'boolean'
        ? ent.attributes.is_volume_muted
        : zone.isMuted;
    const isActive = ent.state === 'playing' || ent.state === 'on';
    return {
      ...zone,
      volume,
      isMuted,
      isActive,
    };
  });

  // Video matrix outputs & displays
  const videoZones = prev.videoZones.map((vz) => {
    const selEnt = entities[vz.outputEntityId];
    const tvEnt = vz.entityId ? entities[vz.entityId] : undefined;

    let nextSourceId = vz.sourceId;
    if (selEnt && typeof selEnt.state === 'string' && selEnt.state !== 'unavailable') {
      const options = latestMatrixOptions[vz.outputEntityId] ?? [];
      const optIdx = options.findIndex((o) => o === selEnt.state);
      const lower = selEnt.state.toLowerCase();
      const matched =
        prev.videoSources.find(
          (s) =>
            s.name.toLowerCase() === lower ||
            lower.includes(s.name.toLowerCase()) ||
            s.name.toLowerCase().includes(lower)
        ) ?? (optIdx >= 0 ? prev.videoSources[optIdx] : undefined);
      if (matched) {
        nextSourceId = matched.id;
      }
    }

    let isOn = vz.isOn;
    let volume = vz.volume;
    let isMuted = vz.isMuted;
    if (tvEnt && tvEnt.state !== 'unavailable' && tvEnt.state !== 'unknown') {
      isOn = tvEnt.state !== 'off' && tvEnt.state !== 'standby';
      if (typeof tvEnt.attributes?.volume_level === 'number') {
        volume = Math.max(0, Math.min(100, Math.round(tvEnt.attributes.volume_level * 100)));
      }
      if (typeof tvEnt.attributes?.is_volume_muted === 'boolean') {
        isMuted = tvEnt.attributes.is_volume_muted;
      }
    }

    return {
      ...vz,
      sourceId: nextSourceId,
      isOn,
      volume,
      isMuted,
    };
  });

  // Locks
  const locks = prev.locks.map((lock) => {
    const ent = entities[lock.entityId];
    if (!ent || ent.state === 'unavailable' || ent.state === 'unknown') return lock;
    return {
      ...lock,
      locked: lock.type === 'garage' ? ent.state === 'closed' : ent.state === 'locked',
    };
  });

  // Cameras — swap to live entity_picture URL from Home Assistant if present
  const cameras = prev.cameras.map((cam) => {
    const ent = entities[cam.entityId];
    if (!ent) return cam;
    const pic = ent.attributes?.entity_picture;
    const liveUrl =
      typeof pic === 'string' && activeHassUrl
        ? pic.startsWith('http')
          ? pic
          : `${activeHassUrl}${pic}`
        : cam.image;
    return {
      ...cam,
      image: liveUrl,
      recording: ent.state === 'recording' ? true : cam.recording,
    };
  });

  // Alarm panel
  const alarmMode = mapAlarmState(entities[prev.alarmEntityId], prev.alarmMode);

  // Sync audioPlayer playing indicator from primary active zone
  const firstZoneEnt = prev.audioZones[0] ? entities[prev.audioZones[0].entityId] : undefined;
  const isPlaying =
    firstZoneEnt && firstZoneEnt.state !== 'unavailable'
      ? firstZoneEnt.state === 'playing'
      : prev.audioPlayer.isPlaying;

  return {
    ...prev,
    lights,
    audioZones,
    videoZones,
    locks,
    cameras,
    alarmMode,
    audioPlayer: {
      ...prev.audioPlayer,
      isPlaying,
    },
  };
}

export function countMatchedEntities(state: HomeState, entities: HassEntities | null): {
  matched: number;
  total: number;
} {
  const ids: string[] = [
    state.alarmEntityId,
    ...state.lights.map((l) => l.entityId),
    ...state.audioZones.map((a) => a.entityId),
    ...state.videoZones.map((v) => v.outputEntityId),
    ...state.videoZones.map((v) => v.entityId).filter(Boolean),
    ...state.locks.map((l) => l.entityId),
    ...state.cameras.map((c) => c.entityId),
  ];
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!entities) return { matched: 0, total: unique.length };
  const matched = unique.filter((id) => Boolean(entities[id])).length;
  return { matched, total: unique.length };
}
