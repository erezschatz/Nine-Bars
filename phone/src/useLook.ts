// Light or dark, as the phone is set, and changing with it while the app is open.

import { useColorScheme } from 'react-native';
import type { Look } from './look.ts';

export function useLook(): Look {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}
