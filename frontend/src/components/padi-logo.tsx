import { Image } from 'expo-image';
import type { StyleProp, ImageStyle } from 'react-native';

const PADI_LOGO = require('../../assets/images/onboarding/padi-lion-transparent.png');

/** The original complete PADI lion emblem from Figma node 65:2. */
export function PadiLogo({ size = 40, opacity = 1, accessible = false, style }: {
  size?: number;
  opacity?: number;
  accessible?: boolean;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      source={PADI_LOGO}
      contentFit="contain"
      accessible={accessible}
      accessibilityRole={accessible ? 'image' : undefined}
      accessibilityLabel={accessible ? 'PADI lion emblem' : undefined}
      style={[{ width: size, height: size, opacity }, style]}
    />
  );
}
