import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../hooks/useTheme';
import type { Profile, ProfileStep } from '../types';

// ── Step Editor ──
function StepEditor({
  step,
  index,
  total,
  onChange,
  onRemove,
  colors,
}: {
  step: ProfileStep;
  index: number;
  total: number;
  onChange: (s: ProfileStep) => void;
  onRemove: () => void;
  colors: any;
}) {
  return (
    <View style={[stepStyles.container, { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
      <View style={stepStyles.header}>
        <Text style={[stepStyles.stepLabel, { color: colors.textSecondary }]}>Step {index + 1}</Text>
        {total > 1 && (
          <TouchableOpacity onPress={onRemove}>
            <Text style={{ color: colors.error, fontSize: 13 }}>✕ Remove</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Power Off toggle */}
      <TouchableOpacity
        style={stepStyles.checkboxRow}
        onPress={() => onChange({ ...step, powerOff: !step.powerOff })}
      >
        <Ionicons
          name={step.powerOff ? 'checkbox' : 'square-outline'}
          size={20}
          color={colors.text}
        />
        <Text style={[stepStyles.checkboxLabel, { color: colors.text }]}>
          Turn AC OFF for this step
        </Text>
      </TouchableOpacity>

      {!step.powerOff && (
        <View style={stepStyles.fieldsRow}>
          <View style={stepStyles.fieldCol}>
            <Text style={[stepStyles.fieldLabel, { color: colors.textTertiary }]}>Temp</Text>
            <DropdownMini
              value={step.temperature ?? 24}
              options={Array.from({ length: 15 }, (_, i) => ({ label: `${16 + i}°`, value: 16 + i }))}
              onChange={(v) => onChange({ ...step, temperature: v as number })}
              colors={colors}
            />
          </View>
          <View style={stepStyles.fieldCol}>
            <Text style={[stepStyles.fieldLabel, { color: colors.textTertiary }]}>Mode</Text>
            <DropdownMini
              value={step.mode ?? 'cool'}
              options={['auto', 'cool', 'heat', 'dry', 'fan'].map(m => ({ label: m.charAt(0).toUpperCase() + m.slice(1), value: m }))}
              onChange={(v) => onChange({ ...step, mode: v as string })}
              colors={colors}
            />
          </View>
          <View style={stepStyles.fieldCol}>
            <Text style={[stepStyles.fieldLabel, { color: colors.textTertiary }]}>Conv.</Text>
            <DropdownMini
              value={step.converti7 ?? 0}
              options={[
                { label: 'Off', value: 0 }, { label: '40%', value: 40 },
                { label: '55%', value: 55 }, { label: '70%', value: 70 },
                { label: '80%', value: 80 }, { label: '90%', value: 90 },
                { label: 'FC', value: 100 }, { label: 'HC', value: 110 },
              ]}
              onChange={(v) => onChange({ ...step, converti7: v as number })}
              colors={colors}
            />
          </View>
          <View style={stepStyles.fieldCol}>
            <Text style={[stepStyles.fieldLabel, { color: colors.textTertiary }]}>Fan</Text>
            <DropdownMini
              value={step.fanSpeed ?? 'auto'}
              options={['auto', 'low', 'medium', 'high', 'quiet'].map(f => ({ label: f.charAt(0).toUpperCase() + f.slice(1), value: f }))}
              onChange={(v) => onChange({ ...step, fanSpeed: v as string })}
              colors={colors}
            />
          </View>
        </View>
      )}

      {/* Duration */}
      <View style={stepStyles.durationRow}>
        <Text style={[stepStyles.fieldLabel, { color: colors.textTertiary }]}>Duration:</Text>
        <TextInput
          style={[stepStyles.durationInput, {
            backgroundColor: colors.inputBg,
            borderColor: colors.inputBorder,
            color: colors.text,
          }]}
          value={String(step.durationMinutes)}
          onChangeText={(t) => onChange({ ...step, durationMinutes: Math.max(1, parseInt(t) || 1) })}
          keyboardType="numeric"
        />
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>min</Text>
      </View>
    </View>
  );
}

// ── Mini dropdown ──
function DropdownMini({
  value,
  options,
  onChange,
  colors,
}: {
  value: string | number;
  options: { label: string; value: string | number }[];
  onChange: (v: string | number) => void;
  colors: any;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <TouchableOpacity
        style={[stepStyles.miniPicker, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
        onPress={() => setOpen(!open)}
      >
        <Text style={[stepStyles.miniPickerText, { color: colors.text }]}>
          {options.find(o => String(o.value) === String(value))?.label ?? String(value)}
        </Text>
      </TouchableOpacity>
      {open && (
        <View style={[stepStyles.miniDropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled>
            {options.map(opt => (
              <TouchableOpacity
                key={String(opt.value)}
                style={[stepStyles.miniDropdownItem, {
                  backgroundColor: String(opt.value) === String(value) ? colors.surfaceVariant : 'transparent',
                }]}
                onPress={() => { onChange(opt.value); setOpen(false); }}
              >
                <Text style={[{ fontSize: 13, color: colors.text, fontWeight: String(opt.value) === String(value) ? '700' : '400' }]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// ── Profile Editor Form ──
function ProfileEditorForm({
  devices,
  editProfile,
  onSave,
  onCancel,
  colors,
}: {
  devices: { id: string; name: string }[];
  editProfile?: Profile | null;
  onSave: (data: { name: string; deviceId: string; steps: ProfileStep[] }) => void;
  onCancel: () => void;
  colors: any;
}) {
  const [name, setName] = useState(editProfile?.name ?? '');
  const [deviceId, setDeviceId] = useState(editProfile?.deviceId ?? devices[0]?.id ?? '');
  const [steps, setSteps] = useState<ProfileStep[]>(
    editProfile?.steps?.length
      ? editProfile.steps
      : [{ stepNumber: 1, powerOff: false, temperature: 24, mode: 'cool', converti7: 0, fanSpeed: 'auto', durationMinutes: 30 }]
  );
  const [devicePickerOpen, setDevicePickerOpen] = useState(false);

  const addStep = () => {
    setSteps([...steps, {
      stepNumber: steps.length + 1,
      powerOff: false,
      temperature: 24,
      mode: 'cool',
      converti7: 0,
      fanSpeed: 'auto',
      durationMinutes: 30,
    }]);
  };

  const totalMinutes = steps.reduce((s, st) => s + st.durationMinutes, 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  return (
    <View style={[formStyles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[formStyles.title, { color: colors.text }]}>
        {editProfile ? '✏️ Edit Profile' : '✨ New Profile'}
      </Text>

      <View style={formStyles.row}>
        <View style={{ flex: 1 }}>
          <Text style={[formStyles.label, { color: colors.textSecondary }]}>Name</Text>
          <TextInput
            style={[formStyles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, color: colors.text }]}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Night Sleep"
            placeholderTextColor={colors.textTertiary}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[formStyles.label, { color: colors.textSecondary }]}>Device</Text>
          <TouchableOpacity
            style={[formStyles.input, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder, justifyContent: 'center' }]}
            onPress={() => setDevicePickerOpen(!devicePickerOpen)}
          >
            <Text style={{ color: colors.text, fontSize: 14 }}>
              {devices.find(d => d.id === deviceId)?.name ?? 'Select'}
            </Text>
          </TouchableOpacity>
          {devicePickerOpen && (
            <View style={[stepStyles.miniDropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {devices.map(d => (
                <TouchableOpacity
                  key={d.id}
                  style={[stepStyles.miniDropdownItem, { backgroundColor: d.id === deviceId ? colors.surfaceVariant : 'transparent' }]}
                  onPress={() => { setDeviceId(d.id); setDevicePickerOpen(false); }}
                >
                  <Text style={{ color: colors.text, fontSize: 13, fontWeight: d.id === deviceId ? '700' : '400' }}>{d.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Steps header */}
      <View style={formStyles.stepsHeader}>
        <Text style={[formStyles.label, { color: colors.textSecondary }]}>
          Steps ({steps.length}) • {hours > 0 ? `${hours}h ` : ''}{mins}m total
        </Text>
        <TouchableOpacity onPress={addStep}>
          <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>+ Add Step</Text>
        </TouchableOpacity>
      </View>

      {steps.map((step, i) => (
        <StepEditor
          key={i}
          step={step}
          index={i}
          total={steps.length}
          onChange={(s) => {
            const u = [...steps];
            u[i] = s;
            setSteps(u);
          }}
          onRemove={() => setSteps(steps.filter((_, idx) => idx !== i))}
          colors={colors}
        />
      ))}

      {/* Actions */}
      <View style={formStyles.actions}>
        <TouchableOpacity
          style={[formStyles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            if (!name.trim() || !deviceId || steps.length === 0) return;
            onSave({ name: name.trim(), deviceId, steps });
          }}
        >
          <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: 15 }}>
            {editProfile ? 'Save Changes' : 'Create Profile'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[formStyles.cancelBtn, { backgroundColor: colors.surfaceVariant }]}
          onPress={onCancel}
        >
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Profile Card ──
function ProfileCard({
  profile,
  devices,
  mqttConnected,
  onStart,
  onStop,
  onEdit,
  onDelete,
  colors,
}: {
  profile: Profile;
  devices: { id: string; name: string }[];
  mqttConnected: boolean;
  onStart: () => void;
  onStop: () => void;
  onEdit: () => void;
  onDelete: () => void;
  colors: any;
}) {
  const device = devices.find(d => d.id === profile.deviceId);
  const isRunning = profile.execution?.status === 'running';
  const exec = profile.execution;
  const totalMinutes = profile.steps.reduce((s, st) => s + st.durationMinutes, 0);

  const [elapsed, setElapsed] = useState('');

  React.useEffect(() => {
    if (!isRunning || !exec) return;
    const tick = () => {
      const start = new Date(exec.stepStartedAt).getTime();
      const diff = Math.floor((Date.now() - start) / 1000);
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      setElapsed(`${m}:${s.toString().padStart(2, '0')}`);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [isRunning, exec?.stepStartedAt]);

  return (
    <View style={[cardStyles.container, {
      backgroundColor: isRunning ? (colors.success + '10') : colors.card,
      borderColor: isRunning ? colors.success : colors.cardBorder,
    }]}>
      <View style={cardStyles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[cardStyles.name, { color: colors.text }]}>{profile.name}</Text>
          <Text style={{ color: colors.textTertiary, fontSize: 11 }}>
            {device?.name ?? 'Unknown'} • {profile.steps.length} step(s) • {totalMinutes}min
          </Text>
        </View>
        {isRunning && (
          <View style={[cardStyles.badge, { backgroundColor: colors.success + '20' }]}>
            <Text style={{ color: colors.success, fontSize: 11, fontWeight: '700' }}>▶ Running</Text>
          </View>
        )}
        {exec?.status === 'completed' && (
          <View style={[cardStyles.badge, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 11 }}>✓ Done</Text>
          </View>
        )}
        {exec?.status === 'stopped' && (
          <View style={[cardStyles.badge, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={{ color: colors.textTertiary, fontSize: 11 }}>⏹ Stopped</Text>
          </View>
        )}
      </View>

      {/* Steps preview */}
      <View style={cardStyles.stepsRow}>
        {profile.steps.map((step, i) => (
          <View key={i} style={[cardStyles.stepChip, {
            backgroundColor: isRunning && exec?.currentStepIndex === i
              ? colors.success + '30'
              : colors.surfaceVariant,
            borderColor: isRunning && exec?.currentStepIndex === i
              ? colors.success
              : colors.border,
          }]}>
            <Text style={[cardStyles.stepChipText, {
              color: colors.text,
              textDecorationLine: isRunning && exec && i < exec.currentStepIndex ? 'line-through' : 'none',
            }]}>
              {step.powerOff ? `⏸ OFF ${step.durationMinutes}m` : `${step.temperature}° ${step.durationMinutes}m`}
            </Text>
          </View>
        ))}
      </View>

      {/* Running info */}
      {isRunning && exec && (
        <View style={[cardStyles.runningInfo, { backgroundColor: colors.success + '15' }]}>
          <Text style={{ color: colors.success, fontSize: 12, fontWeight: '600' }}>
            Step {exec.currentStepIndex + 1}/{profile.steps.length} — Elapsed: {elapsed} / {profile.steps[exec.currentStepIndex]?.durationMinutes}:00
          </Text>
        </View>
      )}

      {/* Actions */}
      <View style={cardStyles.actions}>
        {!isRunning ? (
          <TouchableOpacity
            style={[cardStyles.actionBtn, { backgroundColor: colors.toggleActive }]}
            onPress={onStart}
            disabled={!mqttConnected}
          >
            <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: 12 }}>▶ Start</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[cardStyles.actionBtn, { backgroundColor: colors.error }]}
            onPress={onStop}
          >
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>⏹ Stop</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[cardStyles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
          onPress={onEdit}
          disabled={isRunning}
        >
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 12 }}>✏️ Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[cardStyles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
          onPress={onDelete}
          disabled={isRunning}
        >
          <Text style={{ color: colors.error, fontWeight: '600', fontSize: 12 }}>🗑 Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ══════════════════════════════════════════
// Main Profiles Screen
// ══════════════════════════════════════════
export default function ProfilesScreen() {
  const {
    devices, profiles, isMqttConnected,
    createProfile, updateProfile, deleteProfile,
    startProfile, stopProfile, fetchProfiles,
  } = useApp();
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProfiles();
    setRefreshing(false);
  };

  const handleSave = async (data: { name: string; deviceId: string; steps: ProfileStep[] }) => {
    let ok: boolean;
    if (editingProfile) {
      ok = await updateProfile(editingProfile.id, { name: data.name, steps: data.steps });
    } else {
      ok = await createProfile(data);
    }
    if (ok) {
      setShowEditor(false);
      setEditingProfile(null);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Profile', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteProfile(id) },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header bar */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerText, { color: colors.textSecondary }]}>
          {profiles.length} profile(s)
        </Text>
        <TouchableOpacity
          style={[styles.newBtn, { backgroundColor: colors.primary }]}
          onPress={() => { setEditingProfile(null); setShowEditor(true); }}
        >
          <Ionicons name="add" size={16} color={colors.primaryText} />
          <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: 13 }}>New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />
        }
      >
        {/* Editor */}
        {showEditor && devices.length > 0 && (
          <ProfileEditorForm
            devices={devices}
            editProfile={editingProfile}
            onSave={handleSave}
            onCancel={() => { setShowEditor(false); setEditingProfile(null); }}
            colors={colors}
          />
        )}

        {/* List */}
        {profiles.length === 0 && !showEditor ? (
          <View style={styles.empty}>
            <Ionicons name="list-outline" size={56} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>No profiles yet</Text>
            <Text style={{ color: colors.textTertiary, fontSize: 13, textAlign: 'center' }}>
              Create a profile to automate your AC with scheduled steps
            </Text>
          </View>
        ) : (
          profiles.map(p => (
            <ProfileCard
              key={p.id}
              profile={p}
              devices={devices}
              mqttConnected={isMqttConnected}
              onStart={() => startProfile(p.id)}
              onStop={() => stopProfile(p.id)}
              onEdit={() => { setEditingProfile(p); setShowEditor(true); }}
              onDelete={() => handleDelete(p.id)}
              colors={colors}
            />
          ))
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ══ Styles ══
const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerText: { fontSize: 13, fontWeight: '500' },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  scrollContent: { padding: 16, gap: 12 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '600' },
});

const stepStyles = StyleSheet.create({
  container: { borderRadius: 12, padding: 12, borderWidth: 1, marginBottom: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  stepLabel: { fontSize: 13, fontWeight: '700' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  checkboxLabel: { fontSize: 13 },
  fieldsRow: { flexDirection: 'row', gap: 8 },
  fieldCol: { flex: 1 },
  fieldLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  durationInput: { width: 60, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 13, textAlign: 'center' },
  miniPicker: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 8 },
  miniPickerText: { fontSize: 12, fontWeight: '500', textAlign: 'center' },
  miniDropdown: { borderWidth: 1, borderRadius: 8, marginTop: 2, overflow: 'hidden', zIndex: 10 },
  miniDropdownItem: { paddingHorizontal: 10, paddingVertical: 8 },
});

const formStyles = StyleSheet.create({
  container: { borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '500', marginBottom: 4 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  input: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  stepsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
});

const cardStyles = StyleSheet.create({
  container: { borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 4 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
  name: { fontSize: 15, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  stepsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  stepChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  stepChipText: { fontSize: 11, fontWeight: '500' },
  runningInfo: { borderRadius: 8, padding: 8, marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
});
