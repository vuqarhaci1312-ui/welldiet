import React, { useCallback, useEffect, useRef } from 'react';
import { View, ViewStyle, type LayoutChangeEvent } from 'react-native';
import { useProductTour } from '../context/ProductTourContext';

type Props = {
  tourKey: string;
  children: React.ReactNode;
  style?: ViewStyle;
};

/** Spotlight üçün ölçülən zona — Android-də `collapsable={false}` */
export function ProductTourAnchor({ tourKey, children, style }: Props) {
  const ref = useRef<View>(null);
  const {
    registerAnchor,
    unregisterAnchor,
    isActive,
    currentStep,
    refreshLayout,
    registerAnchorContentOffset,
  } = useProductTour();

  useEffect(() => {
    registerAnchor(tourKey, ref);
    return () => unregisterAnchor(tourKey);
  }, [tourKey, registerAnchor, unregisterAnchor]);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const y = e.nativeEvent.layout.y;
      registerAnchorContentOffset(tourKey, y);
      /** Yalnız cari addımın anchor-u — əks halda hər kartın layout-u ölçüm fırtınası yaradır */
      if (isActive && currentStep?.anchor === tourKey) {
        requestAnimationFrame(() => refreshLayout());
      }
    },
    [isActive, currentStep?.anchor, refreshLayout, registerAnchorContentOffset, tourKey],
  );

  return (
    <View ref={ref} collapsable={false} style={style} onLayout={onLayout}>
      {children}
    </View>
  );
}
