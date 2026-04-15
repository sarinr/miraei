import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAcStore } from '../store/useAcStore';
import type { Profile, ProfileStep } from '../store/useAcStore';
import { ChevronLeft, Plus, ChevronRight } from 'lucide-react';
import StepModal from '../components/StepModal';
import Switch from '../components/Switch';

export default function Profiles() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const deviceContextId = searchParams.get('device');

  const profiles = useAcStore(state => state.profiles);
  const devices = useAcStore(state => state.devices);
  const createProfile = useAcStore(state => state.createProfile);
  const updateProfile = useAcStore(state => state.updateProfile);
  const deleteProfile = useAcStore(state => state.deleteProfile);
  const startProfile = useAcStore(state => state.startProfile);
  const stopProfile = useAcStore(state => state.stopProfile);
  const fetchProfiles = useAcStore(state => state.fetchProfiles);
  const isMqttConnected = useAcStore(state => state.isMqttConnected);
  const storeError = useAcStore(state => state.error);
  const clearError = useAcStore(state => state.clearError);

  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingStep, setEditingStep] = useState<ProfileStep | null>(null);
  const [isStepModalOpen, setIsStepModalOpen] = useState(false);

  const listHasRunningProfile = profiles.some((p) => p.active);
  useEffect(() => {
    if (editingProfileId || !listHasRunningProfile) return;
    const id = setInterval(() => {
      void fetchProfiles();
    }, 12000);
    return () => clearInterval(id);
  }, [editingProfileId, listHasRunningProfile, fetchProfiles]);

  const formatTime = (mins: number) => {
    if (!Number.isFinite(mins) || mins < 0) return '0h 00m';
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h}h ${m > 0 ? m + 'm' : '00m'}`;
  };

  const currentProfile = editingProfileId 
    ? profiles.find(p => p.id === editingProfileId) 
    : null;

  const totalDuration =
    currentProfile?.steps.reduce(
      (acc, step) => acc + (step.duration ?? step.durationMinutes ?? 0),
      0
    ) || 0;
  const progressPercent = Math.min((totalDuration / 480) * 100, 100);

  const handleCreateProfile = async () => {
    const deviceId = deviceContextId ?? devices[0]?.id ?? '';
    const newId = await createProfile('New Profile', deviceId);
    if (newId) setEditingProfileId(newId);
  };

  const handleDeleteProfile = async () => {
    if (!editingProfileId) return;
    await deleteProfile(editingProfileId);
    setEditingProfileId(null);
  };

  const handleUpdateProfileName = (name: string) => {
    if (editingProfileId && !currentProfile?.active) {
      void updateProfile(editingProfileId, { name });
    }
  };

  const handleSaveStep = (step: ProfileStep) => {
    if (!editingProfileId || !currentProfile || currentProfile.active) return;

    const stepExists = currentProfile.steps.some((s: ProfileStep) => s.id === step.id);
    const updatedSteps = stepExists 
      ? currentProfile.steps.map((s: ProfileStep) => s.id === step.id ? step : s) 
      : [...currentProfile.steps, step];

    void updateProfile(editingProfileId, { steps: updatedSteps });
  };

  const handleDeleteStep = (stepId: string | number) => {
    if (!editingProfileId || !currentProfile || currentProfile.active) return;
    const updatedSteps = currentProfile.steps.filter((s) => s.id !== stepId);
    void updateProfile(editingProfileId, { steps: updatedSteps });
  };

  const openStepForEdit = (step: ProfileStep) => {
    if (currentProfile?.active) return;
    setEditingStep(step);
    setIsStepModalOpen(true);
  };

  const openNewStep = () => {
    if (currentProfile?.active) return;
    setEditingStep(null);
    setIsStepModalOpen(true);
  };

  const visibleProfiles = deviceContextId
    ? profiles.filter(p => p.deviceId === deviceContextId)
    : profiles;

  const renderProfileList = () => (
    <div className="flex flex-col h-full w-full absolute inset-0 z-30 bg-gray-50 dark:bg-gray-900 transition-transform duration-300">
      <div className="flex items-center px-6 pt-6 pb-4 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700/50 shadow-sm z-10">
        <button onClick={() => { clearError(); navigate(deviceContextId ? `/device?id=${encodeURIComponent(deviceContextId)}` : '/home'); }} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <span className="font-bold text-lg text-gray-900 dark:text-white ml-2">AC Profiles</span>
        <div className="ml-auto">
          <button onClick={handleCreateProfile} className="p-2 rounded-full bg-brand-500 text-white shadow-md shadow-brand-500/30 hover:bg-brand-600">
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {storeError && (
        <div className="mx-6 mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold">
          {storeError}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {visibleProfiles.length === 0 ? (
          <div className="text-center text-gray-500 py-10">No profiles created yet.<br/>Click the + icon to create one.</div>
        ) : (
          visibleProfiles.map((p: Profile) => {
            const durationMins = p.steps.reduce(
              (acc: number, step: ProfileStep) => acc + (step.duration ?? step.durationMinutes ?? 0),
              0
            );
            const deviceName = !deviceContextId ? devices.find(d => d.id === p.deviceId)?.name : null;
            return (
              <div key={p.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm transition-all">
                <div className="flex-1 cursor-pointer" onClick={() => setEditingProfileId(p.id)}>
                  <h3 className="font-bold text-gray-900 dark:text-white text-base">{p.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {deviceName && <span className="mr-2">{deviceName} •</span>}
                    {p.steps.length} Steps • {formatTime(durationMins)}
                  </p>
                </div>
                <div className="ml-4 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={p.active}
                    disabled={!isMqttConnected || p.steps.length === 0}
                    onChange={(next) => {
                      if (next) void startProfile(p.id);
                      else void stopProfile(p.id);
                    }}
                    aria-label={
                      !isMqttConnected
                        ? 'Connect MQTT to run profiles'
                        : p.steps.length === 0
                          ? 'Add steps before running this profile'
                          : `${p.active ? 'Stop' : 'Run'} profile ${p.name}`
                    }
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderProfileEditor = () => (
    <div className="flex flex-col h-full w-full absolute inset-0 z-40 bg-gray-50 dark:bg-gray-900 transition-transform duration-300">
      <div className="flex items-center px-6 pt-6 pb-4 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700/50 shadow-sm z-10">
        <button onClick={() => { clearError(); setEditingProfileId(null); }} className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <span className="font-bold text-lg text-gray-900 dark:text-white ml-2">Edit Profile</span>
        <button onClick={() => { clearError(); setEditingProfileId(null); }} className="ml-auto text-brand-500 font-bold text-sm uppercase tracking-wider">Done</button>
      </div>

      {storeError && (
        <div className="mx-6 mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold">
          {storeError}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 flex flex-col no-scrollbar">
        <div className="mb-6">
          <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Profile Name</label>
          <input 
            type="text" 
            value={currentProfile?.name || ''}
            onChange={(e) => handleUpdateProfileName(e.target.value)}
            disabled={!!currentProfile?.active}
            className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 text-gray-900 dark:text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50 disabled:cursor-not-allowed" 
            placeholder="e.g. Night Sleep"
          />
        </div>

        <div className="mb-4 flex justify-between items-end">
          <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Timeline Steps</label>
          <span className="text-xs font-bold text-brand-500">{formatTime(totalDuration)} / 8h</span>
        </div>
        
        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full mb-6 overflow-hidden">
          <div className="h-full bg-brand-500 rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
        </div>

        {currentProfile?.active && (
          <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mb-4">
            This profile is running. Stop it from the list to edit steps or the name.
          </p>
        )}

        <div className="space-y-3 mb-6">
          {currentProfile?.steps.map((step: ProfileStep, index: number) => (
            <button
              key={step.id}
              type="button"
              onClick={() => openStepForEdit(step)}
              disabled={!!currentProfile?.active}
              className="flex w-full items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm text-left transition-colors hover:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${step.power ? 'bg-brand-50 text-brand-500 dark:bg-brand-900/30' : 'bg-gray-100 text-gray-400 dark:bg-gray-700'}`}>
                  <span className="font-bold text-xs">{step.duration ?? step.durationMinutes ?? 0}m</span>
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-gray-900 dark:text-white text-sm truncate">
                    {step.power ? `${step.temp}°C • ${step.mode.charAt(0).toUpperCase() + step.mode.slice(1)}` : 'Power OFF'}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Step {index + 1}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 shrink-0 text-gray-300 dark:text-gray-600" />
            </button>
          ))}
        </div>

        <button 
          type="button"
          onClick={openNewStep}
          disabled={!!currentProfile?.active}
          className="w-full py-4 rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 font-bold hover:bg-gray-100 dark:hover:bg-gray-800 hover:border-brand-500 hover:text-brand-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
        >
          <Plus className="w-5 h-5" />
          Add Next Step
        </button>
        
        {totalDuration >= 480 && (
          <p className="text-center text-xs text-red-500 font-semibold mt-4">Maximum 8 hours reached.</p>
        )}
        
        <button 
          onClick={handleDeleteProfile}
          className="mt-auto pt-6 text-red-500 font-bold text-sm text-center w-full uppercase tracking-wider"
        >
          Delete Profile
        </button>
      </div>

      <StepModal 
        isOpen={isStepModalOpen} 
        onClose={() => {
          setIsStepModalOpen(false);
          setEditingStep(null);
        }} 
        onSave={handleSaveStep} 
        initialData={editingStep}
        onDelete={
          editingStep && !currentProfile?.active
            ? () => {
                handleDeleteStep(editingStep.id);
                setIsStepModalOpen(false);
                setEditingStep(null);
              }
            : undefined
        }
      />
    </div>
  );

  return editingProfileId ? renderProfileEditor() : renderProfileList();
}
