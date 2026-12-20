import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Plug,
  RotateCcw,
  ShieldCheck,
  Unplug,
} from 'lucide-react';
import { HaConnectionConfig, HaConnectionStatus } from '../services/haClient';
import { HomeState } from '../types/home';
import {
  generateHacsLovelaceYaml,
  generateLovelaceYaml,
  generateThemeYaml,
} from '../utils/yamlExporter';

interface HaExportViewProps {
  state: HomeState;
  haConfig: HaConnectionConfig;
  haStatus: HaConnectionStatus;
  haMessage: string | null;
  matchedCount: number;
  totalEntityCount: number;
  onConnectHa: (config: HaConnectionConfig) => Promise<void>;
  onDisconnectHa: () => void;
  onUpdateResidenceName: (name: string) => void;
  onUpdateEntityId: (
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
  ) => void;
  onResetDefaults: () => void;
}

type ExportTab = 'live' | 'hacs' | 'standard' | 'theme' | 'entities';

export function HaExportView({
  state,
  haConfig,
  haStatus,
  haMessage,
  matchedCount,
  totalEntityCount,
  onConnectHa,
  onDisconnectHa,
  onUpdateResidenceName,
  onUpdateEntityId,
  onResetDefaults,
}: HaExportViewProps) {
  const [tab, setTab] = useState<ExportTab>('live');
  const [copied, setCopied] = useState(false);

  const [hassUrl, setHassUrl] = useState(haConfig.hassUrl);
  const [authMode, setAuthMode] = useState<'token' | 'oauth'>(haConfig.authMode);
  const [token, setToken] = useState(haConfig.token ?? '');
  const [autoConnect, setAutoConnect] = useState(haConfig.autoConnect);
  const [formError, setFormError] = useState<string | null>(null);

  const hacsYaml = useMemo(() => generateHacsLovelaceYaml(state), [state]);
  const standardYaml = useMemo(() => generateLovelaceYaml(state), [state]);
  const themeYaml = useMemo(() => generateThemeYaml(), []);

  const activeYaml =
    tab === 'theme' ? themeYaml : tab === 'standard' ? standardYaml : hacsYaml;
  const activeFilename =
    tab === 'theme'
      ? 'oakridge_obsidian.yaml'
      : tab === 'standard'
        ? 'lovelace_standard.yaml'
        : 'lovelace_hacs_mushroom.yaml';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeYaml);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeYaml], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFilename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await onConnectHa({
        hassUrl,
        authMode,
        token: authMode === 'token' ? token : '',
        autoConnect,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to connect to Home Assistant.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-[#969AA3]">
            Connect this exact dashboard live via Home Assistant WebSocket or export YAML
          </p>
          <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
            Home Assistant Setup
          </h1>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/[0.05] text-[#969AA3] hover:text-[#F4F3EF] hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo State</span>
        </button>
      </div>

      {/* Mode tabs + export actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#15181D] rounded-xl border border-white/[0.06] overflow-x-auto">
          {[
            { id: 'live', label: 'Live Connection' },
            { id: 'hacs', label: 'HACS YAML' },
            { id: 'standard', label: 'Standard YAML' },
            { id: 'theme', label: 'Theme YAML' },
            { id: 'entities', label: 'Entity IDs' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ExportTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-[#E2B96F] text-[#0B0C0E]'
                  : 'text-[#969AA3] hover:text-[#F4F3EF]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {(tab === 'hacs' || tab === 'standard' || tab === 'theme') && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-white/[0.08] text-[#F4F3EF] hover:bg-white/[0.14] transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy YAML'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[#E2B96F] text-[#0B0C0E] hover:bg-[#ecd097] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        )}
      </div>

      {/* Live WebSocket Connection Tab */}
      {tab === 'live' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleConnectSubmit}
            className="xl:col-span-7 rounded-2xl bg-[#15181D] border border-white/[0.08] p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    haStatus === 'connected'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : haStatus === 'error'
                        ? 'bg-red-500/15 text-red-400'
                        : 'bg-[#E2B96F]/15 text-[#E2B96F]'
                  }`}
                >
                  {haStatus === 'connected' ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <Plug className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
                    {haStatus === 'connected'
                      ? 'Connected to Home Assistant'
                      : haStatus === 'connecting'
                        ? 'Connecting...'
                        : 'Connect Live Instance'}
                  </h2>
                  <p className="text-xs text-[#969AA3]">
                    {haStatus === 'connected'
                      ? `${matchedCount} of ${totalEntityCount} mapped entities live`
                      : haMessage ?? 'Currently running in interactive preview mode'}
                  </p>
                </div>
              </div>

              {haStatus === 'connected' && (
                <button
                  type="button"
                  onClick={onDisconnectHa}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/[0.06] text-[#F4F3EF] hover:bg-red-500/20 hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <Unplug className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              )}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#C8C6BF]">Home Assistant URL</span>
              <input
                type="text"
                placeholder="http://homeassistant.local:8123"
                value={hassUrl}
                onChange={(e) => setHassUrl(e.target.value)}
                className="w-full rounded-xl bg-[#0D0F12] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono text-[#F4F3EF] placeholder:text-[#5C6069] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
              />
            </label>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[#C8C6BF] block">Sign-In Method</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode('token')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    authMode === 'token'
                      ? 'bg-[#E2B96F]/15 text-[#E2B96F] border-[#E2B96F]/50'
                      : 'bg-[#0D0F12] text-[#969AA3] border-white/[0.08] hover:text-[#F4F3EF]'
                  }`}
                >
                  Access Token (Best for Tablets)
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('oauth')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    authMode === 'oauth'
                      ? 'bg-[#E2B96F]/15 text-[#E2B96F] border-[#E2B96F]/50'
                      : 'bg-[#0D0F12] text-[#969AA3] border-white/[0.08] hover:text-[#F4F3EF]'
                  }`}
                >
                  HA Login Popup (OAuth)
                </button>
              </div>
            </div>

            {authMode === 'token' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#C8C6BF]">
                  Long-Lived Access Token (stored only in this browser)
                </span>
                <input
                  type="password"
                  placeholder="Paste from HA Profile → Security → Long-lived access tokens"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-xl bg-[#0D0F12] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono text-[#F4F3EF] placeholder:text-[#5C6069] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                />
              </label>
            )}

            <label className="flex items-center gap-2.5 text-xs text-[#C8C6BF] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoConnect}
                onChange={(e) => setAutoConnect(e.target.checked)}
                className="rounded border-white/20 bg-[#0D0F12] accent-[#E2B96F]"
              />
              <span>Reconnect automatically when opening this dashboard</span>
            </label>

            {(formError || haStatus === 'error') && (
              <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/25 rounded-xl px-3.5 py-2.5">
                {formError ?? haMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={haStatus === 'connecting'}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#E2B96F] text-[#0B0C0E] hover:bg-[#ecd097] disabled:opacity-60 transition-colors"
            >
              {haStatus === 'connecting'
                ? 'Connecting...'
                : haStatus === 'connected'
                  ? 'Reconnect'
                  : 'Connect Live'}
            </button>
          </form>

          <aside className="xl:col-span-5 rounded-2xl bg-[#15181D] border border-white/[0.08] p-6 space-y-4">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
              Put This Exact App in Home Assistant
            </h2>
            <ol className="space-y-3 text-sm text-[#C8C6BF]">
              <li>
                <span className="font-medium text-[#F4F3EF]">1. Export the app code.</span> Push or
                download this project to your computer (using the Share / GitHub export menu).
              </li>
              <li>
                <span className="font-medium text-[#F4F3EF]">2. Build for Home Assistant.</span>{' '}
                Run{' '}
                <code className="text-xs font-mono text-[#E2B96F]">
                  npm install && npx vite build --base=/local/twin-ridge/
                </code>{' '}
                and copy the generated <code className="text-xs font-mono">dist/</code> contents
                into <code className="text-xs font-mono text-[#E2B96F]">/homeassistant/www/twin-ridge/</code>.
              </li>
              <li>
                <span className="font-medium text-[#F4F3EF]">3. Add to your HA sidebar.</span>{' '}
                Go to <strong className="text-[#F4F3EF]">Settings → Dashboards → Add Dashboard → Webpage</strong>{' '}
                and set the URL to{' '}
                <code className="text-xs font-mono text-[#E2B96F]">
                  /local/twin-ridge/index.html
                </code>
                .
              </li>
              <li>
                <span className="font-medium text-[#F4F3EF]">4. Connect once.</span> Open the new
                sidebar dashboard, come to <strong className="text-[#F4F3EF]">HA Setup → Live Connection</strong>,
                enter your HA URL and token, and every light, speaker, lock, alarm, camera, and
                HDBT 8×8 matrix output goes live immediately.
              </li>
            </ol>
          </aside>
        </div>
      )}

      {/* Entity Mapping Tab */}
      {tab === 'entities' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#969AA3]">Residence Name</span>
              <input
                type="text"
                value={state.residenceName}
                onChange={(e) => onUpdateResidenceName(e.target.value)}
                className="w-full rounded-xl bg-[#0D0F12] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-[#969AA3]">Alarm Panel Entity</span>
              <input
                type="text"
                value={state.alarmEntityId}
                onChange={(e) => onUpdateEntityId('alarm', 'main', e.target.value)}
                className="w-full rounded-xl bg-[#0D0F12] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
              />
            </label>
          </div>

          <div className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-4">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
              HDBT 8×8 Video Matrix Outputs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.videoZones.map((vz) => (
                <div key={vz.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1 block">
                    <span className="text-xs text-[#969AA3]">
                      {vz.name} ({vz.outputLabel}) Selector
                    </span>
                    <input
                      type="text"
                      value={vz.outputEntityId}
                      onChange={(e) => onUpdateEntityId('video_output', vz.id, e.target.value)}
                      className="w-full rounded-lg bg-[#0D0F12] border border-white/[0.08] px-3 py-2 text-xs font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs text-[#969AA3]">Display (Optional)</span>
                    <input
                      type="text"
                      value={vz.entityId}
                      onChange={(e) => onUpdateEntityId('video', vz.id, e.target.value)}
                      className="w-full rounded-lg bg-[#0D0F12] border border-white/[0.08] px-3 py-2 text-xs font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-4">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Lighting Entities</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.lights.map((l) => (
                <label key={l.id} className="space-y-1 block">
                  <span className="text-xs text-[#969AA3]">{l.name}</span>
                  <input
                    type="text"
                    value={l.entityId}
                    onChange={(e) => onUpdateEntityId('light', l.id, e.target.value)}
                    className="w-full rounded-lg bg-[#0D0F12] border border-white/[0.08] px-3 py-2 text-xs font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-4">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
              Audio, Camera & Lock Entities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.audioZones.map((z) => (
                <label key={z.id} className="space-y-1 block">
                  <span className="text-xs text-[#969AA3]">Speaker · {z.name}</span>
                  <input
                    type="text"
                    value={z.entityId}
                    onChange={(e) => onUpdateEntityId('audio', z.id, e.target.value)}
                    className="w-full rounded-lg bg-[#0D0F12] border border-white/[0.08] px-3 py-2 text-xs font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                  />
                </label>
              ))}
              {state.cameras.map((c) => (
                <label key={c.id} className="space-y-1 block">
                  <span className="text-xs text-[#969AA3]">Camera · {c.name}</span>
                  <input
                    type="text"
                    value={c.entityId}
                    onChange={(e) => onUpdateEntityId('camera', c.id, e.target.value)}
                    className="w-full rounded-lg bg-[#0D0F12] border border-white/[0.08] px-3 py-2 text-xs font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                  />
                </label>
              ))}
              {state.locks.map((l) => (
                <label key={l.id} className="space-y-1 block">
                  <span className="text-xs text-[#969AA3]">Lock · {l.name}</span>
                  <input
                    type="text"
                    value={l.entityId}
                    onChange={(e) => onUpdateEntityId('lock', l.id, e.target.value)}
                    className="w-full rounded-lg bg-[#0D0F12] border border-white/[0.08] px-3 py-2 text-xs font-mono text-[#F4F3EF] focus:outline-none focus:ring-2 focus:ring-[#E2B96F]/60"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* YAML Tabs */}
      {(tab === 'hacs' || tab === 'standard' || tab === 'theme') && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 rounded-2xl bg-[#0E1014] border border-white/[0.08] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between text-xs text-[#969AA3]">
              <span className="font-mono">{activeFilename}</span>
              <span className="tabular-nums">{activeYaml.split('\n').length} lines</span>
            </div>
            <pre className="p-5 overflow-x-auto max-h-[600px] overflow-y-auto text-xs leading-relaxed font-mono text-[#D6D4CD]">
              {activeYaml}
            </pre>
          </div>

          <aside className="xl:col-span-4 rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-4">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
              Native HA YAML Option
            </h2>
            <p className="text-sm text-[#C8C6BF]">
              Use this if you prefer native HA cards instead of hosting the React app. Make sure{' '}
              <strong className="text-[#F4F3EF]">Mushroom</strong> and{' '}
              <strong className="text-[#F4F3EF]">card-mod</strong> are installed via HACS, and
              select <code className="text-xs font-mono text-[#E2B96F]">oakridge_obsidian</code>{' '}
              in your HA Profile → Theme.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
