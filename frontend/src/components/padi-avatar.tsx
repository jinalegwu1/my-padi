import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { brand } from '@/constants/theme';

export function PadiAvatar({ size = 40, framed = false, style }: {
  size?: number;
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[
      { width: size, height: size },
      framed && { backgroundColor: brand.panel, borderRadius: size * 0.3, padding: size * 0.14 },
      style,
    ]}>
      <Image accessible={false} source={require('../../assets/images/onboarding/gold-knot.png')}
        resizeMode="contain" style={styles.knot} />
    </View>
  );
}

const styles = StyleSheet.create({ knot: { width: '100%', height: '100%' } });
