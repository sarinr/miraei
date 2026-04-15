import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../hooks/useTheme';

export default function SettingsScreen() {
  const {
    isAuthenticated, isMqttConnected, devices,
    logout, connectMqtt, disconnectMqtt, discoverDevices, fetchDevices,
  } = useApp();
  const { colors, isDark } = useTheme();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => { logout(); router.replace('/'); } },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Connection section */}
      <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>CONNECTION</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Ionicons name="cloud-outline" size={20} color={colors.text} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>MQTT</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textTertiary }]}>
                {isMqttConnected ? 'Connected' : 'Disconnected'}
              </Text>
            </View>
          </View>
          <View style={[styles.statusIndicator, {
            backgroundColor: isMqttConnected ? colors.statusOnline : colors.error,
          }]} />
        </View>

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.row}
          onPress={isMqttConnected ? disconnectMqtt : connectMqtt}
        >
          <View style={styles.rowLeft}>
            <Ionicons
              name={isMqttConnected ? 'cloud-done' : 'cloud-upload-outline'}
              size={20}
              color={colors.text}
            />
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {isMqttConnected ? 'Disconnect MQTT' : 'Connect MQTT'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {/* Devices section */}
      <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>DEVICES</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TouchableOpacity style={styles.row} onPress={discoverDevices}>
          <View style={styles.rowLeft}>
            <Ionicons name="search" size={20} color={colors.text} />
            <Text style={[styles.rowTitle, { color: colors.text }]}>Discover Devices</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.row} onPress={fetchDevices}>
          <View style={styles.rowLeft}>
            <Ionicons name="refresh" size={20} color={colors.text} />
            <Text style={[styles.rowTitle, { color: colors.text }]}>Refresh Devices</Text>
          </View>
          <Text style={[styles.rowValue, { color: colors.textTertiary }]}>
            {devices.length} found
          </Text>
        </TouchableOpacity>
      </View>

      {/* Appearance section */}
      <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>APPEARANCE</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Ionicons name={isDark ? 'moon' : 'sunny'} size={20} color={colors.text} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Theme</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textTertiary }]}>
                {isDark ? 'Dark' : 'Light'} (follows system)
              </Text>
            </View>
          </View>
          <View style={[styles.themePreview, { backgroundColor: isDark ? '#FFF' : '#000' }]}>
            <View style={[styles.themePreviewInner, { backgroundColor: isDark ? '#000' : '#FFF' }]} />
          </View>
        </View>
      </View>

      {/* Account section */}
      <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>ACCOUNT</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Ionicons name="person-outline" size={20} color={colors.text} />
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Status</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textTertiary }]}>
                {isAuthenticated ? 'Authenticated' : 'Not logged in'}
              </Text>
            </View>
          </View>
          <View style={[styles.statusIndicator, {
            backgroundColor: isAuthenticated ? colors.statusOnline : colors.error,
          }]} />
        </View>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.row} onPress={handleLogout}>
          <View style={styles.rowLeft}>
            <Ionicons name="log-out-outline" size={20} color={colors.error} />
            <Text style={[styles.rowTitle, { color: colors.error }]}>Logout</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {/* App info */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textTertiary }]}>MirAIe v1.0.0</Text>
        <Text style={[styles.footerText, { color: colors.textTertiary }]}>
          Panasonic AC Controller
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 20,
    marginLeft: 4,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  rowValue: {
    fontSize: 13,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(128,128,128,0.15)',
    marginLeft: 48,
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  themePreview: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themePreviewInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  footer: {
    alignItems: 'center',
    marginTop: 40,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
  },
});
