import { useState, useEffect } from 'react';
import { X, Power, Plus, Minus, Sparkles, Zap, Leaf, Wind, Monitor } from 'lucide-react';
import type { ProfileStep } from '../store/useAcStore';
import Switch from './Switch';
import {
  TEMP_MIN,
  TEMP_MAX,
  MODE_OPTIONS,
  FAN_OPTIONS,
  CAPACITY_OPTIONS,
  STEP_DURATION_MIN_MINS,
  STEP_DURATION_MAX_MINS,
  STEP_DURATION_STEP_MINS,
  type FanId,
} from '../config/deviceControls';

type StepModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (step: ProfileStep) => void;
  initialData?: ProfileStep | null;
  /** Shown below Save when editing an existing step */
  onDelete?: () => void;
};

function clampStepDuration(mins: number): number {
  const s = STEP_DURATION_STEP_MINS;
  const raw = Math.round(mins / s) * s;
  return Math.min(STEP_DURATION_MAX_MINS, Math.max(STEP_DURATION_MIN_MINS, raw));
}

function normalizeFanForUi(fan: string): FanId {
  if (fan === 'med') return 'medium';
  const allowed = new Set(FAN_OPTIONS.map((f) => f.id));
  return (allowed.has(fan as FanId) ? fan : 'auto') as FanId;
}

export default function StepModal({ isOpen, onClose, onSave, initialData, onDelete }: StepModalProps) {
  const [power, setPower] = useState(true);
  const [duration, setDuration] = useState(60);
  const [temp, setTemp] = useState(24);
  const [mode, setMode] = useState('cool');
  const [fan, setFan] = useState<FanId>('auto');
  const [cap, setCap] = useState('off');
  const [nanoe, setNanoe] = useState(false);
  const [powerful, setPowerful] = useState(false);
  const [economy, setEconomy] = useState(false);
  const [clean, setClean] = useState(false);
  const [acDisplay, setAcDisplay] = useState(false);

  useEffect(() => {
    if (initialData) {
      setPower(initialData.power);
      setDuration(clampStepDuration(initialData.duration ?? initialData.durationMinutes ?? 60));
      setTemp(
        Math.min(TEMP_MAX, Math.max(TEMP_MIN, initialData.temp ?? initialData.temperature ?? 24))
      );
      setMode(initialData.mode);
      setFan(normalizeFanForUi(initialData.fan));
      setCap(initialData.cap);
      setNanoe(initialData.nanoe ?? false);
      setPowerful(initialData.powerful ?? false);
      setEconomy(initialData.economy ?? false);
      setClean(initialData.clean ?? false);
      setAcDisplay(initialData.acDisplay ?? false);
    } else {
      setPower(true);
      setDuration(60);
      setTemp(24);
      setMode('cool');
      setFan('auto');
      setCap('off');
      setNanoe(false);
      setPowerful(false);
      setEconomy(false);
      setClean(false);
      setAcDisplay(false);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m > 0 ? m + 'm' : '00m'}`;
  };

  const handleSave = () => {
    onSave({
      id: initialData?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      duration: clampStepDuration(duration),
      power,
      temp,
      mode,
      fan,
      cap,
      nanoe,
      powerful,
      economy,
      clean,
      acDisplay,
    });
    onClose();
  };

  return (
    <div className="absolute inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex flex-col justify-end modal-enter">
      <div className="bg-white dark:bg-gray-800 rounded-t-[2.5rem] p-6 pb-10 w-full shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-xl text-gray-900 dark:text-white">Configure Step</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-2xl border border-gray-100 dark:border-gray-600">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-200 ${
                  power
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30'
                    : 'bg-gray-300 dark:bg-gray-600 text-gray-500'
                }`}
              >
                <Power className="w-5 h-5" />
              </div>
              <span className="font-bold text-gray-900 dark:text-white">AC Power</span>
            </div>
            <Switch checked={power} onChange={setPower} aria-label="AC power for this step" />
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">
                Run for how long?
              </label>
              <span className="text-sm font-black text-brand-500">{formatTime(duration)}</span>
            </div>
            <input
              type="range"
              min={STEP_DURATION_MIN_MINS}
              max={STEP_DURATION_MAX_MINS}
              step={STEP_DURATION_STEP_MINS}
              value={duration}
              onChange={(e) => setDuration(clampStepDuration(parseInt(e.target.value, 10)))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-brand-500"
            />
          </div>

          <div
            className={`space-y-6 pt-4 border-t border-gray-100 dark:border-gray-700 transition-opacity duration-200 ${
              !power ? 'opacity-30 pointer-events-none' : 'opacity-100'
            }`}
          >
            <div>
              <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                Target (°C)
              </h4>
              <div className="flex items-center justify-center gap-8 py-2">
                <button
                  type="button"
                  onClick={() => setTemp((t) => Math.max(TEMP_MIN, t - 1))}
                  className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 active:scale-95 transition-transform duration-200"
                >
                  <Minus className="w-6 h-6" />
                </button>
                <div className="text-center min-w-20">
                  <span className="text-4xl font-black text-gray-900 dark:text-white">{temp}</span>
                  <span className="text-lg font-bold text-gray-500 dark:text-gray-400 ml-1">°C</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTemp((t) => Math.min(TEMP_MAX, t + 1))}
                  className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 active:scale-95 transition-transform duration-200"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                Mode
              </h4>
              <div className="grid grid-cols-5 gap-2">
                {MODE_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                      mode === m.id
                        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    <m.Icon className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-bold">{m.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                Fan Speed
              </h4>
              <div className="grid grid-cols-5 gap-2">
                {FAN_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFan(f.id)}
                    className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                      fan === f.id
                        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    <f.Icon className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-bold">{f.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                Capacity
              </h4>
              <div className="grid grid-cols-5 gap-2">
                {CAPACITY_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCap(c.id)}
                    className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                      cap === c.id
                        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    <c.Icon className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-bold">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                Features
              </h4>
              <div className="grid grid-cols-5 gap-2">
                {([
                  { id: 'acDisplay', label: 'Display', icon: Monitor, value: acDisplay, set: setAcDisplay },
                  { id: 'powerful', label: 'Powerful', icon: Zap, value: powerful, set: setPowerful },
                  { id: 'economy', label: 'Economy', icon: Leaf, value: economy, set: setEconomy },
                  { id: 'nanoe', label: 'Nanoe', icon: Sparkles, value: nanoe, set: setNanoe },
                  { id: 'clean', label: 'Clean', icon: Wind, value: clean, set: setClean },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => f.set(!f.value)}
                    className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                      f.value
                        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    <f.icon className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-bold">{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full py-4 rounded-2xl bg-brand-500 text-white font-bold text-lg shadow-lg shadow-brand-500/40 hover:bg-brand-600 active:scale-[0.98] transition-all duration-200 mt-4"
          >
            Save Step
          </button>

          {onDelete && initialData && (
            <button
              type="button"
              onClick={() => onDelete()}
              className="w-full pt-6 text-red-500 font-bold text-sm text-center uppercase tracking-wider"
            >
              Delete Step
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
