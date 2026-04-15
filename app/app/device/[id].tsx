import { useLocalSearchParams } from 'expo-router';
import DeviceDetailScreen from '../../src/screens/DeviceDetailScreen';

export default function DeviceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DeviceDetailScreen deviceId={id!} />;
}
