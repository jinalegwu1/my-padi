import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { PadiLogo } from '@/components/padi-logo';
import { RadialGlow } from '@/components/chat/radial-glow';
import { useChatDesign } from '@/constants/theme';

/**
 * Approved PADI chat backdrop: warm canvas, two soft glows, the complete
 * original PADI emblem watermark and the thin gold top accent.
 */
export function ChatBackground() {
  const design = useChatDesign();
  const { width, height } = useWindowDimensions();
  const column = Math.min(width, 430);
  const offset = Math.max(0, (width - column) / 2);
  const scale = column / 390;
  const verticalScale = height / 844;

  const warmSize = Math.round(258 * scale);
  const warmLeft = Math.round(offset + 116 * scale);
  const warmTop = Math.round(44 * verticalScale);
  const burgundySize = Math.round(240 * scale);
  const burgundyLeft = Math.round(offset - 70 * scale);
  const burgundyTop = Math.round(520 * verticalScale);
  const markSize = Math.round(292 * scale);
  const markLeft = Math.round(offset + 49 * scale);
  const markTop = Math.round(294 * verticalScale);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: design.background }]}>
      <RadialGlow
        color={design.warmGlow}
        opacity={design.warmGlowOpacity}
        size={warmSize}
        style={{ left: warmLeft, top: warmTop }}
      />
      <RadialGlow
        color={design.burgundyGlow}
        opacity={design.burgundyGlowOpacity}
        size={burgundySize}
        style={{ left: burgundyLeft, top: burgundyTop }}
      />
      <View
        testID="padi-watermark"
        style={[styles.watermark, { left: markLeft, top: markTop }]}>
        <PadiLogo size={markSize} opacity={design.watermarkOpacity} />
      </View>
      <View style={[styles.topAccent, { backgroundColor: design.topAccent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  watermark: { position: 'absolute' },
  topAccent: { position: 'absolute', left: 0, right: 0, top: 0, height: 4 },
});
