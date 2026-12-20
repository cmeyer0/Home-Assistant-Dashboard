import { useState } from 'react';
import { Delete, Lock, Shield, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { AlarmMode, HomeState } from '../types/home';

interface SecurityViewProps {
  state: HomeState;
  onSetAlarmMode: (mode: AlarmMode) => void;
  onToggleLock: (lockId: string) => void;
  onToggleSensorDemo: (sensorId: string) => void;
}

const ALARM_MODES: { mode: AlarmMode; label: string }[] = [
  { mode: 'disarmed', label: 'Disarm' },
  { mode: 'armed_home', label: 'Arm Home' },
  { mode: 'armed_night', label: 'Arm Night' },
  { mode: 'armed_away', label: 'Arm Away' },
];

export function SecurityView({
  state,
  onSetAlarmMode,
  onToggleLock,
  onToggleSensorDemo,
}: SecurityViewProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinMessage, setPinMessage] = useState<string | null>(null);

  const handleDigit = (digit: string) => {
    setPinMessage(null);
    if (pinInput.length < 4) {
      setPinInput((prev) => prev + digit);
    }
  };

  const handleClear = () => {
    setPinInput('');
    setPinMessage(null);
  };

  const handleModeAction = (targetMode: AlarmMode) => {
    if (targetMode === 'disarmed' && pinInput !== state.alarmPin) {
      setPinMessage('Enter code 1234 to disarm');
      return;
    }
    if (pinInput.length > 0 && pinInput !== state.alarmPin) {
      setPinMessage('Incorrect keypad code');
      setPinInput('');
      return;
    }
    onSetAlarmMode(targetMode);
    setPinInput('');
    setPinMessage(null);
  };

  const currentLabel =
    state.alarmMode === 'disarmed'
      ? 'Disarmed'
      : state.alarmMode === 'armed_home'
        ? 'Armed Home'
        : state.alarmMode === 'armed_night'
          ? 'Armed Night'
          : 'Armed Away';

  const openSensors = state.sensors.filter((s) => s.open).length;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-white/[0.08]">
        <p className="text-xs text-[#969AA3]">
          {state.alarmEntityId} · {openSensors} sensor{openSensors === 1 ? '' : 's'} open
        </p>
        <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F3EF]">
          Security
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Keypad partition panel */}
        <section className="xl:col-span-5 rounded-2xl bg-[#15181D] border border-white/[0.08] p-6 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  state.alarmMode === 'disarmed'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : state.alarmMode === 'armed_away'
                      ? 'bg-red-500/15 text-red-400'
                      : 'bg-[#E2B96F]/15 text-[#E2B96F]'
                }`}
              >
                {state.alarmMode === 'disarmed' ? (
                  <Shield className="w-5 h-5" />
                ) : state.alarmMode === 'armed_away' ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="font-display text-2xl font-normal text-[#F4F3EF]">
                  {currentLabel}
                </p>
                <p className="text-xs text-[#969AA3]">Main partition</p>
              </div>
            </div>
          </div>

          {/* PIN display */}
          <div className="rounded-xl bg-[#0D0F12] border border-white/[0.07] py-4 px-5 flex flex-col items-center justify-center gap-2">
            <div className="flex items-center gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`w-3 h-3 rounded-full transition-colors ${
                    idx < pinInput.length ? 'bg-[#E2B96F]' : 'bg-white/[0.15]'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-[#969AA3]">
              {pinMessage ?? 'Preview keypad code: 1234'}
            </p>
          </div>

          {/* Numeric grid */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-14 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.06] font-display text-xl font-normal text-[#F4F3EF] transition-colors"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="h-14 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-xs font-medium text-[#969AA3] hover:text-[#F4F3EF] transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-14 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.06] font-display text-xl font-normal text-[#F4F3EF] transition-colors"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPinInput((p) => p.slice(0, -1))}
              aria-label="Backspace digit"
              className="h-14 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-center text-[#969AA3] hover:text-[#F4F3EF] transition-colors"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Mode actions */}
          <div className="grid grid-cols-2 gap-2.5">
            {ALARM_MODES.map(({ mode, label }) => {
              const isActive = state.alarmMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeAction(mode)}
                  className={`py-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? mode === 'armed_away'
                        ? 'bg-red-600 text-white'
                        : mode === 'disarmed'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#E2B96F] text-[#0B0C0E]'
                      : 'bg-white/[0.06] text-[#F4F3EF] hover:bg-white/[0.12]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Locks, sensors, and recent log */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-3">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">
              Locks & Garage Doors
            </h2>
            <div className="divide-y divide-white/[0.06]">
              {state.locks.map((lock) => (
                <div
                  key={lock.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F3EF] truncate">{lock.name}</p>
                    <p className="text-xs text-[#969AA3]">
                      {lock.location} ·{' '}
                      {lock.locked
                        ? lock.type === 'garage'
                          ? 'Closed'
                          : 'Locked'
                        : lock.type === 'garage'
                          ? 'Open'
                          : 'Unlocked'}{' '}
                      · <span className="font-mono tabular-nums">{lock.battery}%</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleLock(lock.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      lock.locked
                        ? 'bg-white/[0.06] text-[#F4F3EF] hover:bg-white/[0.12]'
                        : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                    }`}
                  >
                    {lock.locked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {lock.locked
                        ? lock.type === 'garage'
                          ? 'Open'
                          : 'Unlock'
                        : lock.type === 'garage'
                          ? 'Close'
                          : 'Lock'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Perimeter Sensors</h2>
              <p className="text-xs text-[#969AA3]">Click a row to test state</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-[#969AA3]">
                    <th className="py-2 pr-4">Zone</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">State</th>
                    <th className="py-2 text-right">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-sm">
                  {state.sensors.map((sensor) => (
                    <tr
                      key={sensor.id}
                      onClick={() => onToggleSensorDemo(sensor.id)}
                      className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-2.5 pr-4 text-[#F4F3EF] whitespace-nowrap">
                        {sensor.name}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-[#969AA3] whitespace-nowrap">
                        {sensor.zoneType}
                      </td>
                      <td
                        className={`py-2.5 pr-4 text-xs font-medium whitespace-nowrap ${
                          sensor.open ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        {sensor.open ? 'Open' : 'Closed'}
                      </td>
                      <td className="py-2.5 text-right text-xs font-mono tabular-nums text-[#969AA3] whitespace-nowrap">
                        {sensor.lastChanged}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl bg-[#15181D] border border-white/[0.08] p-5 space-y-3">
            <h2 className="font-display text-lg font-medium text-[#F4F3EF]">Activity Log</h2>
            <div className="divide-y divide-white/[0.06]">
              {state.events.slice(0, 6).map((evt) => (
                <div key={evt.id} className="py-2.5 flex items-baseline gap-4 text-sm">
                  <span className="text-xs font-mono tabular-nums text-[#70757F] shrink-0">
                    {evt.timestamp}
                  </span>
                  <span className="text-xs text-[#969AA3] w-16 shrink-0">{evt.category}</span>
                  <span className="text-[#F4F3EF]">{evt.message}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
