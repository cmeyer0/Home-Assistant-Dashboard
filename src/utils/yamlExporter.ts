import { HomeState } from '../types/home';

const OBSIDIAN_CARD_STYLE = `background: #15181D;
                  border: 1px solid rgba(255, 255, 255, 0.08);
                  border-radius: 16px;
                  box-shadow: none;`;

function cardModStyle(activeExpr?: string, compact = false): string {
  const pad = compact ? 'padding: 10px 12px;' : 'padding: 14px;';
  if (!activeExpr) {
    return `            card_mod:
              style: |
                ha-card {
                  ${OBSIDIAN_CARD_STYLE}
                  ${pad}
                }`;
  }
  return `            card_mod:
              style: |
                ha-card {
                  background: {{ 'linear-gradient(145deg, rgba(226,185,111,0.20) 0%, #15181D 72%)' if (${activeExpr}) else '#15181D' }};
                  border: 1px solid {{ 'rgba(226,185,111,0.45)' if (${activeExpr}) else 'rgba(255,255,255,0.08)' }};
                  border-radius: 16px;
                  box-shadow: none;
                  ${pad}
                }`;
}

function buildSidebarSection(
  state: HomeState,
  activePath: 'overview' | 'lighting' | 'audio' | 'video-matrix' | 'cameras'
): string {
  const navItems: { path: typeof activePath; label: string; icon: string }[] = [
    { path: 'overview', label: 'Overview', icon: 'mdi:home-outline' },
    { path: 'lighting', label: 'Lighting', icon: 'mdi:lightbulb-group-outline' },
    { path: 'audio', label: 'Audio', icon: 'mdi:speaker-multiple' },
    { path: 'video-matrix', label: 'Video Matrix', icon: 'mdi:video-switch-outline' },
    { path: 'cameras', label: 'Cameras', icon: 'mdi:cctv' },
  ];

  const allLightIds = state.lights.map((l) => l.entityId);
  const allLightList = allLightIds.map((id) => `'${id}'`).join(', ');
  const targets = allLightIds.map((id) => `                  - ${id}`).join('\n');

  const navCards = navItems
    .map((item) => {
      const isActive = item.path === activePath;
      return `          - type: custom:mushroom-template-card
            primary: ${item.label}
            icon: ${item.icon}
            icon_color: ${isActive ? 'amber' : 'grey'}
            layout: horizontal
            grid_options:
              columns: 12
            tap_action:
              action: navigate
              navigation_path: ${item.path}
            card_mod:
              style: |
                ha-card {
                  background: ${isActive ? '#1D2129' : 'transparent'};
                  border: 1px solid ${isActive ? 'rgba(226,185,111,0.35)' : 'rgba(255,255,255,0.04)'};
                  border-radius: 12px;
                  box-shadow: none;
                  padding: 10px 12px;
                }
                ha-card .primary {
                  color: ${isActive ? '#E2B96F' : '#C8C6BF'} !important;
                  font-weight: ${isActive ? '600' : '500'} !important;
                }`;
    })
    .join('\n');

  return `      - type: grid
        column_span: 1
        cards:
          - type: custom:mushroom-template-card
            primary: ${state.residenceName}
            secondary: >-
              {% set on = [${allLightList}] | select('is_state', 'on') | list | count %}
              {{ now().strftime('%I:%M %p').lstrip('0') }} · {{ on }}/${allLightIds.length} on
            icon: mdi:home-variant-outline
            icon_color: amber
            layout: horizontal
            grid_options:
              columns: 12
            card_mod:
              style: |
                ha-card {
                  background: linear-gradient(145deg, rgba(226,185,111,0.18) 0%, #15181D 70%);
                  border: 1px solid rgba(226, 185, 111, 0.35);
                  border-radius: 16px;
                  box-shadow: none;
                  padding: 14px;
                }
                ha-card .primary {
                  font-size: 18px !important;
                  font-weight: 500 !important;
                }
          - type: heading
            heading: Menu
            heading_style: subtitle
            grid_options:
              columns: 12
${navCards}
          - type: heading
            heading: Scenes
            heading_style: subtitle
            grid_options:
              columns: 12
          - type: custom:mushroom-template-card
            primary: Evening
            icon: mdi:weather-sunset
            icon_color: amber
            layout: vertical
            grid_options:
              columns: 4
            tap_action:
              action: call-service
              service: light.turn_on
              data:
                brightness_pct: 60
              target:
                entity_id:
${targets}
            card_mod:
              style: |
                ha-card {
                  background: rgba(226,185,111,0.14);
                  border: 1px solid rgba(226,185,111,0.35);
                  border-radius: 12px;
                  box-shadow: none;
                  padding: 8px 4px;
                }
          - type: custom:mushroom-template-card
            primary: Bright
            icon: mdi:white-balance-sunny
            icon_color: amber
            layout: vertical
            grid_options:
              columns: 4
            tap_action:
              action: call-service
              service: light.turn_on
              data:
                brightness_pct: 100
              target:
                entity_id:
${targets}
            card_mod:
              style: |
                ha-card {
                  background: #15181D;
                  border: 1px solid rgba(255,255,255,0.08);
                  border-radius: 12px;
                  box-shadow: none;
                  padding: 8px 4px;
                }
          - type: custom:mushroom-template-card
            primary: Off
            icon: mdi:power
            icon_color: grey
            layout: vertical
            grid_options:
              columns: 4
            tap_action:
              action: call-service
              service: light.turn_off
              target:
                entity_id:
${targets}
            card_mod:
              style: |
                ha-card {
                  background: #15181D;
                  border: 1px solid rgba(255,255,255,0.08);
                  border-radius: 12px;
                  box-shadow: none;
                  padding: 8px 4px;
                }`;
}

export function generateHacsLovelaceYaml(state: HomeState): string {
  // Room navigation tiles in a crisp symmetrical 4-per-row (columns: 3) or 2-per-row grid
  const roomNavTiles = state.rooms
    .map((room) => {
      const roomLights = state.lights.filter((l) => l.roomId === room.id);
      const primaryIcon =
        room.id === 'living'
          ? 'mdi:sofa-outline'
          : room.id === 'kitchen'
            ? 'mdi:countertop-outline'
            : room.id === 'primary'
              ? 'mdi:bed-king-outline'
              : room.id === 'loft'
                ? 'mdi:television-classic'
                : room.id === 'office'
                  ? 'mdi:desk'
                  : room.id === 'foyer'
                    ? 'mdi:door-open'
                    : 'mdi:bed-outline';

      const lightIds = roomLights.map((l) => `'${l.entityId}'`).join(', ');
      const activeExpr =
        roomLights.length > 0
          ? `[${lightIds}] | select('is_state', 'on') | list | count > 0`
          : `false`;
      const secondaryTpl =
        roomLights.length > 0
          ? `{% set on = [${lightIds}] | select('is_state', 'on') | list | count %}{{ on ~ '/${roomLights.length} on' if on > 0 else 'Off' }}`
          : room.floor;

      return `          - type: custom:mushroom-template-card
            primary: ${room.name}
            secondary: "${secondaryTpl}"
            icon: ${primaryIcon}
            icon_color: "{{ 'amber' if (${activeExpr}) else 'grey' }}"
            layout: horizontal
            grid_options:
              columns: 6
            tap_action:
              action: navigate
              navigation_path: lighting
${cardModStyle(activeExpr, true)}`;
    })
    .join('\n');

  const quickLightsCards = state.lights
    .filter((l) =>
      ['l-living-chandelier', 'l-kitchen-cans', 'l-foyer-main', 'l-office-main'].includes(l.id)
    )
    .map(
      (l) => `          - type: custom:mushroom-light-card
            entity: ${l.entityId}
            name: ${l.name}
            show_brightness_control: true
            use_light_color: true
            collapsible_controls: false
            grid_options:
              columns: 6
${cardModStyle(`is_state('${l.entityId}', 'on')`, true)}`
    )
    .join('\n');

  const allLightingCards = state.rooms
    .map((room) => {
      const roomLights = state.lights.filter((l) => l.roomId === room.id);
      if (roomLights.length === 0) return '';
      const cards = roomLights
        .map(
          (l) => `          - type: custom:mushroom-light-card
            entity: ${l.entityId}
            name: ${l.name}
            show_brightness_control: true
            show_color_temp_control: ${l.supportsColorTemp ? 'true' : 'false'}
            use_light_color: true
            collapsible_controls: false
            grid_options:
              columns: 6
${cardModStyle(`is_state('${l.entityId}', 'on')`, true)}`
        )
        .join('\n');
      return `          - type: heading
            heading: ${room.name}
            heading_style: title
            grid_options:
              columns: 12
${cards}`;
    })
    .filter(Boolean)
    .join('\n');

  const audioCards = state.audioZones
    .map(
      (z) => `          - type: custom:mushroom-media-player-card
            entity: ${z.entityId}
            name: ${z.name}
            use_media_info: true
            use_media_artwork: true
            show_volume_level: true
            grid_options:
              columns: 6
            volume_controls:
              - volume_set
              - volume_mute
            media_controls:
              - play_pause_stop
              - previous
              - next
${cardModStyle(`is_state('${z.entityId}', 'playing')`)}`
    )
    .join('\n');

  const matrixCards = state.videoZones
    .map(
      (vz) => `          - type: custom:mushroom-select-card
            entity: ${vz.outputEntityId}
            name: ${vz.name} (${vz.outputLabel})
            icon: mdi:television
            fill_container: true
            grid_options:
              columns: 6
${cardModStyle(undefined, true)}`
    )
    .join('\n');

  const realVideoPlayers = state.videoZones.filter((vz) => Boolean(vz.entityId));
  const videoPowerCards = realVideoPlayers
    .map(
      (vz) => `          - type: custom:mushroom-media-player-card
            entity: ${vz.entityId}
            name: ${vz.name}
            grid_options:
              columns: 12
            volume_controls:
              - volume_set
              - volume_mute
            media_controls:
              - on_off
${cardModStyle(`is_state('${vz.entityId}', 'on') or is_state('${vz.entityId}', 'playing')`)}`
    )
    .join('\n');

  const cameraCards = state.cameras
    .map(
      (c) => `          - type: picture-entity
            entity: ${c.entityId}
            name: ${c.name}
            camera_view: live
            show_state: false
            show_name: true
            grid_options:
              columns: 12
            card_mod:
              style: |
                ha-card {
                  border: 1px solid rgba(255, 255, 255, 0.1);
                  border-radius: 16px;
                  overflow: hidden;
                  box-shadow: none;
                }`
    )
    .join('\n');

  const lockCards = state.locks
    .map(
      (l) => `          - type: custom:mushroom-lock-card
            entity: ${l.entityId}
            name: ${l.name}
            grid_options:
              columns: 12
${cardModStyle(`is_state('${l.entityId}', 'unlocked')`, true)}`
    )
    .join('\n');

  const overviewAudioCard = state.audioZones[0]
    ? `          - type: custom:mushroom-media-player-card
            entity: ${state.audioZones[0].entityId}
            name: ${state.audioZones[0].name}
            use_media_info: true
            use_media_artwork: true
            show_volume_level: true
            grid_options:
              columns: 12
            volume_controls:
              - volume_set
              - volume_mute
            media_controls:
              - play_pause_stop
              - previous
              - next
${cardModStyle(`is_state('${state.audioZones[0].entityId}', 'playing')`)}`
    : '';

  return `# ${state.residenceName} — Control4-Style HACS Dashboard with Left Sidebar
# Required HACS Frontend plugins:
#   1. Mushroom (piitaya/lovelace-mushroom)
#   2. card-mod (thomasloven/lovelace-card-mod)
# Theme: oakridge_obsidian (select it in your HA Profile > Theme too!)

title: ${state.residenceName}
views:
  - title: Overview
    path: overview
    type: sections
    max_columns: 4
    icon: mdi:home-outline
    theme: oakridge_obsidian
    sections:
${buildSidebarSection(state, 'overview')}
      - type: grid
        column_span: 2
        cards:
          - type: heading
            heading: Rooms
            heading_style: title
            grid_options:
              columns: 12
${roomNavTiles}
          - type: heading
            heading: Quick Lighting
            heading_style: title
            grid_options:
              columns: 12
${quickLightsCards}
      - type: grid
        column_span: 1
        cards:
          - type: heading
            heading: Live Camera
            heading_style: subtitle
            grid_options:
              columns: 12
${cameraCards}
          - type: heading
            heading: Security & Access
            heading_style: subtitle
            grid_options:
              columns: 12
          - type: custom:mushroom-alarm-control-panel-card
            entity: ${state.alarmEntityId}
            name: Alarm Manager
            grid_options:
              columns: 12
            states:
              - armed_home
              - armed_away
${cardModStyle(undefined, true)}
${lockCards}
          - type: heading
            heading: Audio
            heading_style: subtitle
            grid_options:
              columns: 12
${overviewAudioCard}

  - title: Lighting
    path: lighting
    type: sections
    max_columns: 4
    icon: mdi:lightbulb-group-outline
    theme: oakridge_obsidian
    sections:
${buildSidebarSection(state, 'lighting')}
      - type: grid
        column_span: 3
        cards:
${allLightingCards}

  - title: Audio
    path: audio
    type: sections
    max_columns: 4
    icon: mdi:speaker-multiple
    theme: oakridge_obsidian
    sections:
${buildSidebarSection(state, 'audio')}
      - type: grid
        column_span: 3
        cards:
          - type: heading
            heading: Speaker Zones
            heading_style: title
            grid_options:
              columns: 12
${audioCards}

  - title: Video Matrix
    path: video-matrix
    type: sections
    max_columns: 4
    icon: mdi:video-switch-outline
    theme: oakridge_obsidian
    sections:
${buildSidebarSection(state, 'video-matrix')}
      - type: grid
        column_span: 3
        cards:
          - type: heading
            heading: HDBT 8x8 Matrix Routing
            heading_style: title
            grid_options:
              columns: 12
${matrixCards}
${
  videoPowerCards
    ? `          - type: heading
            heading: Connected Displays
            heading_style: title
            grid_options:
              columns: 12
${videoPowerCards}`
    : ''
}

  - title: Cameras
    path: cameras
    type: sections
    max_columns: 4
    icon: mdi:cctv
    theme: oakridge_obsidian
    sections:
${buildSidebarSection(state, 'cameras')}
      - type: grid
        column_span: 3
        cards:
          - type: heading
            heading: Cameras
            heading_style: title
            grid_options:
              columns: 12
${cameraCards}
`;
}

export function generateLovelaceYaml(state: HomeState): string {
  const lightCards = state.rooms
    .map((room) => {
      const roomLights = state.lights.filter((l) => l.roomId === room.id);
      if (roomLights.length === 0) return '';
      const entities = roomLights
        .map((l) => `          - entity: ${l.entityId}\n            name: ${l.name}`)
        .join('\n');
      return `      - type: entities
        title: ${room.name}
        state_color: true
        entities:
${entities}`;
    })
    .filter(Boolean)
    .join('\n');

  const audioCards = state.audioZones
    .map(
      (z) => `      - type: media-control
        entity: ${z.entityId}
        name: ${z.name}`
    )
    .join('\n');

  const matrixEntities = state.videoZones
    .map(
      (vz) => `          - entity: ${vz.outputEntityId}\n            name: ${vz.name} (${vz.outputLabel})`
    )
    .join('\n');

  const cameraCards = state.cameras
    .map(
      (c) => `      - type: picture-entity
        entity: ${c.entityId}
        name: ${c.name}
        camera_view: live
        show_state: false
        show_name: true`
    )
    .join('\n');

  const lockEntities = state.locks
    .map((l) => `          - entity: ${l.entityId}\n            name: ${l.name}`)
    .join('\n');

  return `# ${state.residenceName} — Standard Built-In Lovelace YAML (Zero missing entities)
title: ${state.residenceName}
views:
  - title: Overview
    path: overview
    icon: mdi:home-outline
    theme: oakridge_obsidian
    cards:
      - type: alarm-panel
        entity: ${state.alarmEntityId}
        name: Alarm Manager
        states:
          - arm_home
          - arm_away
${cameraCards}
      - type: entities
        title: Doors & Access
        entities:
${lockEntities}

  - title: Lighting
    path: lighting
    icon: mdi:lightbulb-group-outline
    theme: oakridge_obsidian
    cards:
${lightCards}

  - title: Audio
    path: audio
    icon: mdi:speaker-multiple
    theme: oakridge_obsidian
    cards:
${audioCards}

  - title: Video Matrix
    path: video-matrix
    icon: mdi:video-switch-outline
    theme: oakridge_obsidian
    cards:
      - type: entities
        title: HDBT 8x8 Matrix Routing
        entities:
${matrixEntities}

  - title: Cameras
    path: cameras
    icon: mdi:cctv
    theme: oakridge_obsidian
    cards:
${cameraCards}
`;
}

export function generateThemeYaml(): string {
  return `# Save to /homeassistant/themes/oakridge_obsidian.yaml (or /config/themes/oakridge_obsidian.yaml)
# Enable frontend themes in configuration.yaml:
#   frontend:
#     themes: !include_dir_merge_named themes

oakridge_obsidian:
  primary-color: "#E2B96F"
  accent-color: "#E2B96F"
  primary-background-color: "#0B0C0E"
  secondary-background-color: "#131519"
  card-background-color: "#181B20"
  ha-card-background: "#181B20"
  ha-card-border-color: "rgba(255, 255, 255, 0.08)"
  ha-card-border-width: "1px"
  ha-card-border-radius: "16px"
  ha-card-box-shadow: "none"
  primary-text-color: "#F4F3EF"
  secondary-text-color: "#969AA3"
  disabled-text-color: "#5C6069"
  divider-color: "rgba(255, 255, 255, 0.08)"
  state-light-active-color: "#E2B96F"
  state-climate-heat-color: "#D97706"
  state-climate-cool-color: "#60A5FA"
  state-alarm_control_panel-armed_away-color: "#DC2626"
  state-alarm_control_panel-armed_home-color: "#E2B96F"
  state-alarm_control_panel-disarmed-color: "#16A34A"
  mush-rgb-amber: "226, 185, 111"
  mush-rgb-blue: "96, 165, 250"
  mush-rgb-green: "22, 163, 74"
  mush-rgb-red: "220, 38, 38"
  mush-card-primary-font-size: "14px"
  mush-card-secondary-font-size: "12px"
  mush-spacing: "12px"
  mush-control-border-radius: "12px"
  app-header-background-color: "#0B0C0E"
  app-header-text-color: "#F4F3EF"
  sidebar-background-color: "#0F1115"
  sidebar-selected-icon-color: "#E2B96F"
  sidebar-selected-text-color: "#F4F3EF"
  sidebar-text-color: "#969AA3"
`;
}
