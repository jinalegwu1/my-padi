import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  color: string;
  opacity: number;
  size: number;
  style?: StyleProp<ViewStyle>;
};

/** Soft radial glow. Web uses a real CSS radial gradient; native approximates with layered rings. */
export function RadialGlow({ color, opacity, size, style }: Props) {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[
          styles.base,
          { width: size, height: size, borderRadius: size / 2, opacity },
          { backgroundImage: `radial-gradient(circle, ${color} 0%, transparent 70%)` } as never,
          style,
        ]}
      />
    );
  }

  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, style]}>
      {[1, 0.78, 0.56, 0.34].map((ring, index) => (
        <View
          key={ring}
          style={{
            position: 'absolute',
            left: (size * (1 - ring)) / 2,
            top: (size * (1 - ring)) / 2,
            width: size * ring,
            height: size * ring,
            borderRadius: (size * ring) / 2,
            backgroundColor: color,
            opacity: opacity * (index === 0 ? 0.28 : 0.2),
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute' },
});
