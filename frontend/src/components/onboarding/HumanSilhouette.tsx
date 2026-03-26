import React from 'react';
import { View, Image, StyleSheet } from 'react-native';

type Props = {
  /** Boy seçimi şəklin ölçüsünə təsir etmir — sabit ölçü */
  gender?: 'female' | 'male';
};

const IMG_FEMALE = require('../../../assets/images/qadin.png');
const IMG_MALE = require('../../../assets/images/kisi.png');

/** Sabit ölçü — ruler ilə skrolldan asılı olmayaraq eyni qalır */
const FIXED_W = 132;
const FIXED_H = 278;

/**
 * Cinsiyyətə görə `qadin.png` / `kisi.png` — ölçü sabitdir.
 */
export function HumanSilhouette({ gender = 'male' }: Props) {
  return (
    <View style={styles.wrap}>
      <Image
        source={gender === 'female' ? IMG_FEMALE : IMG_MALE}
        style={styles.image}
        resizeMode="contain"
        accessibilityLabel={gender === 'female' ? 'Qadın silueti' : 'Kişi silueti'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: FIXED_W,
    height: FIXED_H,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  image: { width: '100%', height: '100%' },
});
