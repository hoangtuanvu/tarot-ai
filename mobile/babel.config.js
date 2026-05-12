module.exports = function (api) {
  api.cache(false);
  return {
    presets: ['babel-preset-expo'],
    // react-native-worklets/plugin MUST be last – required by react-native-reanimated v4
    // to transpile worklet functions so the JS runtime can serialize them correctly.
    // Without this plugin, reanimated throws "runtime not ready: property is not writable"
    // at startup because worklet closures can't be captured by the worklet runtime.
    plugins: ['react-native-worklets/plugin'],
  };
};
