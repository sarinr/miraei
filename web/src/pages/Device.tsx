import { useNavigate, useSearchParams } from 'react-router';
import { 
  ChevronLeft, Power,
  Monitor, Leaf, Sparkles, Wind, Zap, Clock, ChevronRight, Plus, Minus
} from 'lucide-react';
import { useAcStore } from '../store/useAcStore';
import {
  TEMP_MIN,
  TEMP_MAX,
  MODE_OPTIONS,
  FAN_OPTIONS,
  CAPACITY_OPTIONS,
  type CapacityId,
} from '../config/deviceControls';

export default function Device() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const deviceId = searchParams.get('id');

  const devices = useAcStore(state => state.devices);
  const sendCommand = useAcStore(state => state.sendCommand);
  const isMqttConnected = useAcStore(state => state.isMqttConnected);
  
  const device = devices.find(d => d.id === deviceId);
  const state = device?.state;

  if (!device || !state) {
    return (
      <div className="flex flex-col h-full items-center justify-center p-6 text-center">
        <p className="text-gray-500 mb-4">Device not found or offline.</p>
        <button onClick={() => navigate('/home')} className="text-brand-500 font-bold">Return Home</button>
      </div>
    );
  }

  const updateState = (command: Record<string, unknown>) => {
    if (!isMqttConnected) return; // Optional constraint, UI disabled generally on offline
    sendCommand(device.id, command);
  };

  const handleModeChange = (mode: string) => updateState({ mode });
  const handleFanChange = (fanSpeed: string) => updateState({ fanSpeed });
  const handleCapChange = (capacity: string) => {
    // Translate arbitrary cap IDs back to converti7 percentages for API model matching
    let converti7 = 0;
    if (capacity === '40') converti7 = 40;
    if (capacity === '70') converti7 = 70;
    if (capacity === 'fc') converti7 = 100;
    if (capacity === 'hc') converti7 = 110;
    updateState({ converti7 });
  };

  const getCapacityId = (converti7: number): CapacityId => {
    if (converti7 === 0) return 'off';
    if (converti7 === 40) return '40';
    if (converti7 === 70) return '70';
    if (converti7 === 100) return 'fc';
    if (converti7 === 110) return 'hc';
    return 'off';
  }

  const capacityId = getCapacityId(state.converti7);
  const powerBool = state.power === 'on';

  return (
    <div className="flex flex-col h-full w-full absolute inset-0 z-20 bg-white dark:bg-gray-800 transition-transform duration-300">
      
      {/* Navigation Header */}
      <div className="flex items-center px-6 pt-6 pb-2">
        <button 
          onClick={() => navigate('/home')}
          className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
          <span className="font-bold text-sm uppercase tracking-wider">{device.name}</span>
        </button>
      </div>

      {/* Main Power & Status Area */}
      <div className="flex justify-between items-center px-6 pt-2 pb-4 border-b border-gray-100 dark:border-gray-700/50">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => updateState({ power: powerBool ? 'off' : 'on' })}
            disabled={!isMqttConnected}
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-colors focus:outline-none focus:ring-4 disabled:opacity-50 ${
              powerBool 
                ? 'bg-brand-500 text-white shadow-brand-500/40 hover:bg-brand-600 focus:ring-brand-500/30' 
                : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 focus:ring-gray-400/30'
            }`}
          >
            <Power className="w-6 h-6" />
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-gray-900 dark:text-white font-bold text-lg leading-tight">
                Power {powerBool ? 'ON' : 'OFF'}
              </span>
            </div>
            <span className="text-brand-500 dark:text-brand-400 font-medium text-sm">
              {state.mode.charAt(0).toUpperCase() + state.mode.slice(1)} Mode
            </span>
          </div>
        </div>
        
        <div className="flex flex-col items-end justify-center bg-gray-50 dark:bg-gray-700/50 px-4 py-2 rounded-2xl border border-gray-100 dark:border-gray-700">
          <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-0.5">Room</span>
          <span className="text-2xl font-black text-gray-800 dark:text-white leading-none">{state.currentTemperature ?? '--'}°</span>
        </div>
      </div>

      {/* Scrollable Controls Area */}
      <div className={`flex-1 overflow-y-auto px-6 pb-8 space-y-8 no-scrollbar ${(!powerBool || !isMqttConnected) && 'ac-off-overlay'}`}>
        
        {/* Temperature Dial */}
        <div className="flex flex-col items-center justify-center mt-4">
          <div className="relative flex items-center justify-center w-64 h-64">
            <svg className="absolute inset-0 w-full h-full text-gray-100 dark:text-gray-700" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6"/>
            </svg>
            <div className="absolute inset-4 rounded-full bg-white dark:bg-gray-800 shadow-[0_0_40px_rgba(0,0,0,0.05)] dark:shadow-[0_0_40px_rgba(0,0,0,0.4)] border-4 border-brand-500 flex items-center justify-center">
              <div className="text-center">
                <span className="text-5xl font-black text-gray-900 dark:text-white tracking-tighter">{state.targetTemperature}</span>
                <span className="text-2xl font-bold text-gray-500 dark:text-gray-400 align-top">°C</span>
                <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-1">Target</div>
              </div>
            </div>
          </div>

          <div className="flex gap-8 mt-6">
            <button 
              onClick={() => state.targetTemperature > TEMP_MIN && updateState({ temperature: state.targetTemperature - 1 })}
              className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 active:scale-95 transition-all"
            >
              <Minus className="w-6 h-6" />
            </button>
            <button 
              onClick={() => state.targetTemperature < TEMP_MAX && updateState({ temperature: state.targetTemperature + 1 })}
              className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-600 active:scale-95 transition-all"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Mode Selection */}
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider">Mode</h3>
          <div className="grid grid-cols-5 gap-2">
            {MODE_OPTIONS.map((m) => (
              <button 
                key={m.id}
                onClick={() => handleModeChange(m.id)}
                className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                  state.mode === m.id 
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

        {/* Fan Speed */}
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider">Fan Speed</h3>
          <div className="grid grid-cols-5 gap-2">
            {FAN_OPTIONS.map((f) => (
              <button 
                key={f.id}
                onClick={() => handleFanChange(f.id)}
                className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                  state.fanSpeed === f.id 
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

        {/* Capacity (Converti7) */}
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider">Capacity</h3>
          <div className="grid grid-cols-5 gap-2">
            {CAPACITY_OPTIONS.map((c) => (
              <button 
                key={c.id}
                onClick={() => handleCapChange(c.id)}
                className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors duration-200 ${
                  capacityId === c.id 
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

        {/* Features */}
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider">Features</h3>
          <div className="grid grid-cols-5 gap-2">
            {[
              { id: 'acDisplay', name: 'Display', icon: Monitor },
              { id: 'powerful', name: 'Powerful', icon: Zap },
              { id: 'economy', name: 'Economy', icon: Leaf },
              { id: 'nanoe', name: 'Nanoe', icon: Sparkles },
              { id: 'clean', name: 'Clean', icon: Wind }
            ].map(f => (
              <button 
                key={f.id}
                onClick={() => updateState({ [f.id]: !state[f.id as keyof typeof state] })}
                className={`flex flex-col items-center justify-center py-3 rounded-2xl transition-colors ${
                  state[f.id as keyof typeof state]
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30' 
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <f.icon className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-bold truncate px-1 w-full text-center">{f.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Automations / Profiles Link */}
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 uppercase tracking-wider">Automations</h3>
          <button 
            onClick={() => navigate(`/profiles?device=${encodeURIComponent(device.id)}`)}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors pointer-events-auto"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="font-bold block text-sm">Manage Profiles</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">Up to 8h of custom steps</span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        </div>

      </div>
    </div>
  );
}
