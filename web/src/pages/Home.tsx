import { useNavigate } from 'react-router';
import { Sun, Moon, Wind, PowerSquare, Search, Wifi, RefreshCw, LogOut } from 'lucide-react';
import { useAcStore } from '../store/useAcStore';
import type { Device } from '../store/useAcStore';

export default function Home() {
  const navigate = useNavigate();
  
  // State from Zustand
  const devices = useAcStore(state => state.devices);
  const theme = useAcStore(state => state.theme);
  const toggleTheme = useAcStore(state => state.toggleTheme);
  const isMqttConnected = useAcStore(state => state.isMqttConnected);
  
  // Actions from Zustand
  const fetchDevices = useAcStore(state => state.fetchDevices);
  const discoverDevices = useAcStore(state => state.discoverDevices);
  const fetchProfiles = useAcStore(state => state.fetchProfiles);
  const connectMqtt = useAcStore(state => state.connectMqtt);
  const disconnectMqtt = useAcStore(state => state.disconnectMqtt);
  const logout = useAcStore(state => state.logout);

  const handleMqttToggle = () => {
    if (isMqttConnected) disconnectMqtt();
    else connectMqtt();
  };

  const handleRefresh = () => {
    fetchDevices();
    fetchProfiles();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getAcStatus = (device: Device) => {
    if (!device.online) return 'OFFLINE';
    return device.state.power === 'on' 
      ? `ON • ${device.state.mode.charAt(0).toUpperCase() + device.state.mode.slice(1)} • ${device.state.targetTemperature}°C` 
      : 'OFF';
  };

  return (
    <div className="flex flex-col h-full w-full absolute inset-0 z-10 bg-gray-50 dark:bg-gray-900 transition-transform duration-300">
      <header className="flex justify-between items-center p-6 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Home</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{devices.length} Devices Discovered</p>
        </div>
        <button 
          onClick={toggleTheme}
          className="p-3 rounded-full bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="w-6 h-6" />
          ) : (
            <Moon className="w-6 h-6" />
          )}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pb-8 space-y-6 no-scrollbar">
        
        {/* Actions Section */}
        <div>
          <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Actions</h2>
          <div className="grid grid-cols-4 gap-3">
            <button 
              onClick={discoverDevices} 
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 hover:ring-2 hover:ring-brand-500 transition-all text-brand-500 group"
            >
              <Search className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">Discover</span>
            </button>
            <button 
              onClick={handleMqttToggle}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border transition-all group ${isMqttConnected ? 'border-emerald-500 text-emerald-500 ring-2 ring-emerald-500/20' : 'border-gray-100 dark:border-gray-700 text-gray-400'}`}
            >
              <Wifi className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">MQTT</span>
            </button>
            <button 
              onClick={handleRefresh}
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 hover:ring-2 hover:ring-brand-500 transition-all text-blue-500 group"
            >
              <RefreshCw className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">Refresh</span>
            </button>
            <button 
              onClick={handleLogout}
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 hover:ring-2 hover:ring-red-500 transition-all text-red-500 group"
            >
              <LogOut className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">Logout</span>
            </button>
          </div>
        </div>

        {/* Climate Section */}
        <div>
          <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Climate</h2>
          
          <div className="space-y-3">
            {devices.map((device) => {
              const isOn = device.online && device.state.power === 'on';
              
              return (
                <button 
                  key={device.id}
                  onClick={() => navigate(`/device?id=${device.id}`)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border transition-all text-left group ${!device.online ? 'opacity-60' : 'hover:ring-2 hover:ring-brand-500 border-gray-100 dark:border-gray-700'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isOn ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/40' : 'bg-gray-100 dark:bg-gray-700 text-gray-400'}`}>
                      <Wind className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-base">{device.name}</h3>
                      <p className={`text-xs font-bold ${isOn ? 'text-brand-500' : 'text-gray-500 dark:text-gray-400'}`}>
                        {getAcStatus(device)}
                      </p>
                    </div>
                  </div>
                  <PowerSquare className={`w-5 h-5 transition-colors ${isOn ? 'text-brand-500' : 'text-gray-300 dark:text-gray-600 group-hover:text-brand-400'}`} />
                </button>
              );
            })}

            {devices.length === 0 && (
              <div className="text-center p-6 text-sm text-gray-500 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 border-dashed">
                No AC devices discovered yet.
              </div>
            )}
          </div>
        </div>

        
      </div>
    </div>
  );
}
