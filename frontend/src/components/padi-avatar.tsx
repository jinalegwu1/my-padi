import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { PadiLogo } from '@/components/padi-logo';

export function PadiAvatar({ size = 40, framed = false, style }: {
  size?: number;
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[
      { width: size, height: size },
      framed && { borderRadius: size / 2, overflow: 'hidden' },
      style,
    ]}>
      <PadiLogo size={size} style={styles.knot} />
    </View>
  );
}

const styles = StyleSheet.create({ knot: { width: '100%', height: '100%' } });
