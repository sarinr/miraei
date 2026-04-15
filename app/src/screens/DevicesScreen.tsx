import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../hooks/useTheme';
import type { Device } from '../types';

function DeviceCard({ device, colors, onPress }: {
  device: Device;
  colors: any;
  onPress: () => void;
}) {
  const modeIcons: Record<string, string> = {
    cool: '❄️', heat: '🔥', dry: '💧', fan: '🌀', auto: '🔄',
  };

  return (
    <TouchableOpacity
      style={[styles.card, {
        backgroundColor: colors.card,
        borderColor: device.online ? colors.statusOnline : colors.cardBorder,
        borderLeftWidth: 4,
      }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardTitle}>
          <Text style={[styles.deviceName, { color: colors.text }]}>
            {device.name}
          </Text>
          <View style={[styles.statusBadge, {
            backgroundColor: device.online
              ? colors.statusOnline + '20'
              : colors.surfaceVariant,
          }]}>
            <View style={[styles.statusDot, {
              backgroundColor: device.online ? colors.statusOnline : colors.statusOffline,
            }]} />
            <Text style={[styles.statusText, {
              color: device.online ? colors.statusOnline : colors.textTertiary,
            }]}>
              {device.online ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statBox, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Power</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {device.state.power === 'on' ? '● ON' : '○ OFF'}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Target</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {device.state.targetTemperature}°C
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Room</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {device.state.currentTemperature ?? '--'}°C
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Mode</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {modeIcons[device.state.mode] ?? ''} {device.state.mode}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function DevicesScreen() {
  const { devices, isMqttConnected, fetchDevices, discoverDevices, connectMqtt, disconnectMqtt } = useApp();
  const { colors } = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDevices();
    setRefreshing(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Connection bar */}
      <View style={[styles.connectionBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.connectionStatus}>
          <View style={[styles.statusDot, {
            backgroundColor: isMqttConnected ? colors.statusOnline : colors.error,
          }]} />
          <Text style={[styles.connectionText, { color: colors.textSecondary }]}>
            MQTT {isMqttConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>
        <View style={styles.connectionActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
            onPress={isMqttConnected ? disconnectMqtt : connectMqtt}
          >
            <Ionicons
              name={isMqttConnected ? 'cloud-done' : 'cloud-outline'}
              size={16}
              color={colors.text}
            />
            <Text style={[styles.actionBtnText, { color: colors.text }]}>
              {isMqttConnected ? 'Disconnect' : 'Connect'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surfaceVariant }]}
            onPress={discoverDevices}
          >
            <Ionicons name="search" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.text}
          />
        }
      >
        {devices.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="snow-outline" size={64} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
              No devices found
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textTertiary }]}>
              Tap the search icon to discover your ACs
            </Text>
          </View>
        ) : (
          devices.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              colors={colors}
              onPress={() => router.push(`/device/${device.id}`)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  connectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  connectionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  connectionActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitle: {
    flex: 1,
    gap: 6,
  },
  deviceName: {
    fontSize: 17,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 14,
  },
});
