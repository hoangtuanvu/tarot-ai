import React from 'react';
import { Redirect } from 'expo-router';

export default function ReflectScreen() {
  return <Redirect href="/(tabs)/journal" />;
}
