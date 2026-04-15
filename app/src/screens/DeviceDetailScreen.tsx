import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../hooks/useTheme';
import type { Device, Profile } from '../types';

// ── Picker button (replaces <select>) ──
function OptionPicker({
  label,
  value,
  options,
  onChange,
  disabled,
  colors,
}: {
  label: string;
  value: string | number;
  options: { label: string; value: string | number }[];
  onChange: (v: any) => void;
  disabled?: boolean;
  colors: any;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: colors.textTertiary }]}>{label}</Text>
      <TouchableOpacity
        style={[styles.picker, {
          backgroundColor: colors.inputBg,
          borderColor: colors.inputBorder,
          opacity: disabled ? 0.5 : 1,
        }]}
        onPress={() => !disabled && setOpen(!open)}
        activeOpacity={0.7}
      >
        <Text style={[styles.pickerText, { color: colors.text }]}>
          {options.find(o => String(o.value) === String(value))?.label ?? String(value)}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={colors.textTertiary} />
      </TouchableOpacity>
      {open && (
        <View style={[styles.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {options.map(opt => (
            <TouchableOpacity
              key={String(opt.value)}
              style={[styles.dropdownItem, {
                backgroundColor: String(opt.value) === String(value) ? colors.surfaceVariant : 'transparent',
              }]}
              onPress={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              <Text style={[styles.dropdownText, {
                color: colors.text,
                fontWeight: String(opt.value) === String(value) ? '700' : '400',
              }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Toggle button ──
function ToggleButton({
  label,
  active,
  onPress,
  disabled,
  colors,
  activeIcon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
  colors: any;
  activeIcon?: string;
}) {
  return (
    <View style={styles.toggleGroup}>
      <Text style={[styles.fieldLabel, { color: colors.textTertiary }]}>{label}</Text>
      <TouchableOpacity
        style={[styles.toggleBtn, {
          backgroundColor: active ? colors.toggleActive : colors.toggleInactive,
          opacity: disabled ? 0.5 : 1,
        }]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Text style={[styles.toggleText, {
          color: active ? colors.primaryText : colors.textSecondary,
        }]}>
          {active ? `${activeIcon ?? '●'} ON` : 'OFF'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function DeviceDetailScreen({ deviceId }: { deviceId: string }) {
  const { devices, profiles, isMqttConnected, sendCommand, fetchDevices, startProfile, stopProfile } = useApp();
  const { colors } = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const device = devices.find(d => d.id === deviceId);
  const deviceProfiles = profiles.filter(p => p.deviceId === deviceId);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDevices();
    setRefreshing(false);
  };

  // Auto-refresh on mount
  useEffect(() => {
    fetchDevices();
  }, []);

  if (!device) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.textSecondary }}>Device not found</Text>
      </View>
    );
  }

  const cmd = (command: Record<string, unknown>) => sendCommand(deviceId, command);

  const tempOptions = Array.from({ length: 15 }, (_, i) => ({
    label: `${16 + i}°C`,
    value: 16 + i,
  }));

  const modeOptions = ['auto', 'cool', 'heat', 'dry', 'fan'].map(m => ({
    label: m.charAt(0).toUpperCase() + m.slice(1),
    value: m,
  }));

  const fanOptions = ['auto', 'low', 'medium', 'high', 'quiet'].map(f => ({
    label: f.charAt(0).toUpperCase() + f.slice(1),
    value: f,
  }));

  const converti7Options = [
    { label: 'Off', value: 0 },
    { label: '40%', value: 40 },
    { label: '55%', value: 55 },
    { label: '70%', value: 70 },
    { label: '80%', value: 80 },
    { label: '90%', value: 90 },
    { label: 'FC', value: 100 },
    { label: 'HC', value: 110 },
  ];

  const modeIcons: Record<string, string> = {
    cool: '❄️', heat: '🔥', dry: '💧', fan: '🌀', auto: '🔄',
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />
      }
    >
      {/* Status header */}
      <View style={[styles.statusCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.statusHeader}>
          <View>
            <Text style={[styles.deviceName, { color: colors.text }]}>{device.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <View style={[styles.dot, {
                backgroundColor: device.online ? colors.statusOnline : colors.statusOffline,
              }]} />
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {device.online ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>
          <View style={styles.tempDisplay}>
            <Text style={[styles.currentTemp, { color: colors.text }]}>
              {device.state.currentTemperature ?? '--'}°
            </Text>
            <Text style={[styles.tempLabel, { color: colors.textTertiary }]}>Room</Text>
          </View>
        </View>

        {/* Quick stats */}
        <View style={styles.quickStats}>
          <View style={[styles.quickStat, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.quickStatLabel, { color: colors.textTertiary }]}>Power</Text>
            <Text style={[styles.quickStatValue, { color: colors.text }]}>
              {device.state.power === 'on' ? '● ON' : '○ OFF'}
            </Text>
          </View>
          <View style={[styles.quickStat, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.quickStatLabel, { color: colors.textTertiary }]}>Target</Text>
            <Text style={[styles.quickStatValue, { color: colors.text }]}>
              {device.state.targetTemperature}°C
            </Text>
          </View>
          <View style={[styles.quickStat, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.quickStatLabel, { color: colors.textTertiary }]}>Mode</Text>
            <Text style={[styles.quickStatValue, { color: colors.text }]}>
              {modeIcons[device.state.mode]} {device.state.mode}
            </Text>
          </View>
          <View style={[styles.quickStat, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.quickStatLabel, { color: colors.textTertiary }]}>Fan</Text>
            <Text style={[styles.quickStatValue, { color: colors.text }]}>
              {device.state.fanSpeed}
            </Text>
          </View>
        </View>
      </View>

      {/* Power control */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Power</Text>
        <View style={styles.powerRow}>
          <TouchableOpacity
            style={[styles.powerBtn, {
              backgroundColor: device.state.power === 'on' ? colors.toggleActive : colors.toggleInactive,
              flex: 1,
            }]}
            onPress={() => cmd({ power: 'on' })}
            disabled={!isMqttConnected}
          >
            <Text style={{
              color: device.state.power === 'on' ? colors.primaryText : colors.textSecondary,
              fontWeight: '700', fontSize: 15,
            }}>ON</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.powerBtn, {
              backgroundColor: device.state.power === 'off' ? colors.error : colors.toggleInactive,
              flex: 1,
            }]}
            onPress={() => cmd({ power: 'off' })}
            disabled={!isMqttConnected}
          >
            <Text style={{
              color: device.state.power === 'off' ? '#FFFFFF' : colors.textSecondary,
              fontWeight: '700', fontSize: 15,
            }}>OFF</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main controls */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Controls</Text>

        <OptionPicker
          label="Temperature"
          value={device.state.targetTemperature}
          options={tempOptions}
          onChange={(v: number) => cmd({ temperature: v })}
          disabled={!isMqttConnected}
          colors={colors}
        />

        <OptionPicker
          label="Mode"
          value={device.state.mode}
          options={modeOptions}
          onChange={(v: string) => cmd({ mode: v })}
          disabled={!isMqttConnected}
          colors={colors}
        />

        <OptionPicker
          label="Fan Speed"
          value={device.state.fanSpeed}
          options={fanOptions}
          onChange={(v: string) => cmd({ fanSpeed: v })}
          disabled={!isMqttConnected}
          colors={colors}
        />

        <OptionPicker
          label="Converti7"
          value={device.state.converti7 ?? 0}
          options={converti7Options}
          onChange={(v: number) => cmd({ converti7: v })}
          disabled={!isMqttConnected || device.state.mode !== 'cool'}
          colors={colors}
        />
      </View>

      {/* Advanced toggles */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Advanced</Text>
        <View style={styles.toggleGrid}>
          <ToggleButton label="Nanoe" active={device.state.nanoe} onPress={() => cmd({ nanoe: !device.state.nanoe })} disabled={!isMqttConnected} colors={colors} activeIcon="✨" />
          <ToggleButton label="Powerful" active={device.state.powerful} onPress={() => cmd({ powerful: !device.state.powerful })} disabled={!isMqttConnected} colors={colors} activeIcon="💪" />
          <ToggleButton label="Economy" active={device.state.economy} onPress={() => cmd({ economy: !device.state.economy })} disabled={!isMqttConnected} colors={colors} activeIcon="🌿" />
          <ToggleButton label="Clean" active={device.state.clean} onPress={() => cmd({ clean: !device.state.clean })} disabled={!isMqttConnected} colors={colors} activeIcon="🧹" />
          <ToggleButton label="Display" active={device.state.acDisplay} onPress={() => cmd({ acDisplay: !device.state.acDisplay })} disabled={!isMqttConnected} colors={colors} activeIcon="💡" />
        </View>
      </View>

      {/* Profiles for this device */}
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Profiles</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/profiles')}>
            <Text style={{ color: colors.textTertiary, fontSize: 13 }}>Manage →</Text>
          </TouchableOpacity>
        </View>

        {deviceProfiles.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
            No profiles for this device
          </Text>
        ) : (
          deviceProfiles.map(profile => {
            const isRunning = profile.execution?.status === 'running';
            return (
              <View key={profile.id} style={[styles.profileRow, { borderColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.profileName, { color: colors.text }]}>{profile.name}</Text>
                  <Text style={{ color: colors.textTertiary, fontSize: 11 }}>
                    {profile.steps.length} step(s) • {profile.steps.reduce((s, st) => s + st.durationMinutes, 0)} min
                  </Text>
                  {isRunning && (
                    <Text style={{ color: colors.success, fontSize: 11, fontWeight: '600', marginTop: 2 }}>
                      ▶ Running — Step {(profile.execution!.currentStepIndex + 1)}/{profile.steps.length}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.profileAction, {
                    backgroundColor: isRunning ? colors.error : colors.toggleActive,
                  }]}
                  onPress={() => isRunning ? stopProfile(profile.id) : startProfile(profile.id)}
                  disabled={!isMqttConnected && !isRunning}
                >
                  <Text style={{ color: isRunning ? '#FFF' : colors.primaryText, fontWeight: '700', fontSize: 12 }}>
                    {isRunning ? 'Stop' : 'Start'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  statusCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  deviceName: {
    fontSize: 22,
    fontWeight: '800',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tempDisplay: {
    alignItems: 'center',
  },
  currentTemp: {
    fontSize: 36,
    fontWeight: '200',
  },
  tempLabel: {
    fontSize: 11,
    marginTop: -2,
  },
  quickStats: {
    flexDirection: 'row',
    gap: 8,
  },
  quickStat: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  quickStatLabel: {
    fontSize: 10,
    fontWeight: '500',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  quickStatValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  powerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  powerBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  fieldGroup: {
    marginBottom: 12,
    zIndex: 1,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pickerText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dropdownText: {
    fontSize: 14,
  },
  toggleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toggleGroup: {
    width: '30%',
    minWidth: 90,
  },
  toggleBtn: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  profileName: {
    fontSize: 14,
    fontWeight: '600',
  },
  profileAction: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
