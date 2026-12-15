import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export type BiometricSupport = { available: boolean; simulated: boolean; label: string };

/** On the web there is no biometric API we can rely on, so the app simulates one. */
export async function getBiometricSupport(): Promise<BiometricSupport> {
  if (Platform.OS === 'web') return { available: true, simulated: true, label: 'Face ID (simulated)' };
  try {
    const [hw, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const label = Platform.OS === 'ios' ? (face ? 'Face ID' : 'Touch ID') : face ? 'Face unlock' : 'Fingerprint';
    return { available: hw && enrolled, simulated: false, label };
  } catch {
    return { available: false, simulated: false, label: 'Biometrics' };
  }
}

/** Native prompt on device. Web callers show the simulated sheet instead. */
export async function authenticate(prompt: string) {
  if (Platform.OS === 'web') return true;
  const res = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: 'Cancel' });
  return res.success;
}
