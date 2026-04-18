import React from 'react';
import { Text, TextProps } from 'react-native';

type LoraWeight = '400' | '500' | '600' | '700';

const FONT_FAMILIES: Record<LoraWeight, string> = {
  '400': 'Lora_400Regular',
  '500': 'Lora_500Medium',
  '600': 'Lora_600SemiBold',
  '700': 'Lora_700Bold',
};

interface LoraTextProps extends TextProps {
  weight?: LoraWeight;
}

export function LoraText({ weight = '400', style, ...props }: LoraTextProps) {
  return (
    <Text
      style={[{ fontFamily: FONT_FAMILIES[weight] }, style]}
      {...props}
    />
  );
}
