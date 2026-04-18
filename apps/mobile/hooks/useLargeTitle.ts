import { useRef } from 'react';
import { Animated } from 'react-native';

const COLLAPSE_START = 50;
const COLLAPSE_END   = 90;

export function useLargeTitle() {
  const scrollY = useRef(new Animated.Value(0)).current;

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: true },
  );

  // Large title fades out and moves up
  const largeTitleOpacity = scrollY.interpolate({
    inputRange:  [COLLAPSE_START, COLLAPSE_END],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const largeTitleTranslateY = scrollY.interpolate({
    inputRange:  [COLLAPSE_START, COLLAPSE_END],
    outputRange: [0, -16],
    extrapolate: 'clamp',
  });

  // Small inline title fades in
  const smallTitleOpacity = scrollY.interpolate({
    inputRange:  [COLLAPSE_END - 10, COLLAPSE_END + 20],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // Progressive blur: weak layer 0→40px, strong layer 40→100px
  const weakBlurOpacity = scrollY.interpolate({
    inputRange:  [0, 40],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const strongBlurOpacity = scrollY.interpolate({
    inputRange:  [30, 90],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return {
    scrollY,
    onScroll,
    largeTitleOpacity,
    largeTitleTranslateY,
    smallTitleOpacity,
    weakBlurOpacity,
    strongBlurOpacity,
  };
}
