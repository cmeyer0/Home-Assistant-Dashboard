export type ViewId =
  | 'overview'
  | 'lighting'
  | 'audio'
  | 'video'
  | 'security'
  | 'cameras'
  | 'climate'
  | 'appliances'
  | 'export';

export type RoomId =
  | 'living'
  | 'kitchen'
  | 'primary'
  | 'loft'
  | 'downstairs_bed'
  | 'upstairs_bed'
  | 'office'
  | 'foyer';

export interface Room {
  id: RoomId;
  name: string;
  floor: string;
  image?: string;
  gradientFallback: string;
  temperature: number;
  humidity: number;
  activeSceneId: string;
}

export interface LightEntity {
  id: string;
  entityId: string;
  name: string;
  roomId: RoomId;
  isOn: boolean;
  brightness: number; // 0-100
  colorTemp: number; // 2200-5000 Kelvin
  supportsColorTemp: boolean;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  coverImage?: string;
  coverGradient: string;
}

export type AudioSource = 'Spotify' | 'AirPlay 2' | 'Apple Music' | 'Turntable' | 'TV Audio';

export interface AudioZone {
  id: string;
  entityId: string;
  name: string;
  roomId: RoomId;
  volume: number; // 0-100
  isMuted: boolean;
  isActive: boolean;
  grouped: boolean;
  source: AudioSource;
}

export interface AudioPlayerState {
  isPlaying: boolean;
  trackIndex: number;
  progressSec: number;
  shuffle: boolean;
  repeat: boolean;
  source: AudioSource;
  activeRoomId: RoomId;
}

export interface VideoSource {
  id: string;
  name: string;
  subtitle: string;
  inputLabel: string;
  entityId: string;
}

export interface VideoZone {
  id: string;
  entityId: string;
  outputEntityId: string;
  name: string;
  roomId?: RoomId;
  outputLabel: string;
  isOn: boolean;
  sourceId: string;
  volume: number;
  isMuted: boolean;
}

export type ApplianceCategory = 'Laundry' | 'Kitchen' | 'Utility' | 'Comfort';

export interface ApplianceEntity {
  id: string;
  entityId: string;
  name: string;
  location: string;
  category: ApplianceCategory;
  isOn: boolean;
  statusText: string;
  detailText: string;
  supportsMode?: boolean;
  modes?: string[];
  activeMode?: string;
  powerWatts?: number;
}

export type AlarmMode = 'disarmed' | 'armed_home' | 'armed_away' | 'armed_night';

export interface LockEntity {
  id: string;
  entityId: string;
  name: string;
  location: string;
  type: 'lock' | 'garage';
  locked: boolean; // for garage: true = closed, false = open
  battery: number;
}

export interface ContactSensor {
  id: string;
  entityId: string;
  name: string;
  roomId: RoomId;
  zoneType: 'Door' | 'Window' | 'Motion' | 'Glass Break';
  open: boolean;
  lastChanged: string;
}

export interface CameraFeed {
  id: string;
  entityId: string;
  name: string;
  location: string;
  group: 'Exterior' | 'Entry' | 'Backyard';
  image: string;
  recording: boolean;
  motionAlerts: boolean;
  resolution: string;
  lastMotion: string;
  supportsPtz: boolean;
}

export type HvacMode = 'heat' | 'cool' | 'auto' | 'off';
export type FanMode = 'auto' | 'on' | 'circulate';

export interface ClimateZone {
  id: string;
  entityId: string;
  name: string;
  currentTemp: number;
  targetTemp: number;
  humidity: number;
  mode: HvacMode;
  fan: FanMode;
  statusLabel: string;
}

export interface ShadeEntity {
  id: string;
  entityId: string;
  name: string;
  roomId: RoomId;
  position: number; // 0 = closed, 100 = open
}

export interface ScenePreset {
  id: string;
  name: string;
  description: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  category: 'Security' | 'Lighting' | 'Audio' | 'Video' | 'Climate' | 'Camera' | 'Appliances';
  message: string;
}

export interface HomeState {
  residenceName: string;
  outdoorTemp: number;
  outdoorCondition: string;
  rooms: Room[];
  lights: LightEntity[];
  audioZones: AudioZone[];
  audioPlayer: AudioPlayerState;
  videoSources: VideoSource[];
  videoZones: VideoZone[];
  appliances: ApplianceEntity[];
  alarmMode: AlarmMode;
  alarmEntityId: string;
  alarmPin: string;
  locks: LockEntity[];
  sensors: ContactSensor[];
  cameras: CameraFeed[];
  climateZones: ClimateZone[];
  shades: ShadeEntity[];
  events: ActivityEvent[];
}
