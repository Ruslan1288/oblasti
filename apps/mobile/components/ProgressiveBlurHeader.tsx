import { Animated, View, Text, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useIsDark } from '@/hooks/useIsDark';
import { Space } from '@/constants/spacing';

const TITLE_ROW_H = 44;
const BOTTOM_FEATHER = 20;   // дуже м'яке затухання нижнього краю

interface Props {
  title: string;
  weakBlurOpacity:   Animated.AnimatedInterpolation<number>;
  strongBlurOpacity: Animated.AnimatedInterpolation<number>;
  smallTitleOpacity: Animated.AnimatedInterpolation<number>;
  right?: React.ReactNode;
}

export function ProgressiveBlurHeader({
  title,
  weakBlurOpacity,
  strongBlurOpacity,
  smallTitleOpacity,
  right,
}: Props) {
  const C      = useTheme();
  const isDark = useIsDark();
  const insets = useSafeAreaInsets();
  const HEADER_H = insets.top + TITLE_ROW_H;

  // Нативний патерн iOS: blur рівно висоти навбару, чиста нижня грань.
  // Дрібний feather (~20px) на самому дні — прибирає пиксельний edge.
  const featherColor = isDark
    ? 'rgba(10,10,10,0.18)'
    : 'rgba(242,242,247,0.18)';

  return (
    <View style={[styles.wrapper, { height: HEADER_H }]} pointerEvents="box-none">

      {/* ── Blur шар: точно висота навбару ── */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: weakBlurOpacity }]}
        pointerEvents="none"
      >
        <BlurView
          tint={isDark ? 'dark' : 'light'}
          intensity={80}
          style={StyleSheet.absoluteFill}
        />
        {/* М'який feather на нижньому краї — прибирає жорстку лінію */}
        <LinearGradient
          colors={['transparent', featherColor]}
          style={[styles.feather, { height: BOTTOM_FEATHER }]}
          pointerEvents="none"
        />
      </Animated.View>

      {/* ── Title row ── */}
      <View
        style={[styles.titleRow, { height: HEADER_H, paddingTop: insets.top }]}
        pointerEvents="box-none"
      >
        <Animated.Text style={[styles.title, { color: C.textPrimary, opacity: smallTitleOpacity }]}>
          {title}
        </Animated.Text>
        {right && (
          <Animated.View style={{ opacity: smallTitleOpacity }}>
            {right}
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top:   0,
    left:  0,
    right: 0,
    zIndex: 10,
  },
  feather: {
    position: 'absolute',
    bottom: 0,
    left:   0,
    right:  0,
  },
  titleRow: {
    position:          'absolute',
    top:               0,
    left:              0,
    right:             0,
    flexDirection:     'row',
    alignItems:        'flex-end',
    justifyContent:    'center',
    paddingBottom:     13,
    paddingHorizontal: Space.xl,
  },
  title: {
    fontSize:      17,
    fontWeight:    '600',
    letterSpacing: -0.3,
    flex:          1,
    textAlign:     'center',
  },
});
