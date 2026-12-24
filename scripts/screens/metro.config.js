// Copied next to the game code before the web build. compare.js sets the two folders.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const { APP_MODULES, SCREENS_DIR } = process.env;
const STUBS = {
  'react-native-google-mobile-ads': 'ads.js',
  'expo-secure-store': 'secure-store.js',
  'expo-audio': 'audio.js',
  'react-native-view-shot': 'view-shot.js',
};
const config = getDefaultConfig(__dirname);
config.watchFolders = [APP_MODULES, SCREENS_DIR];
config.resolver.nodeModulesPaths = [APP_MODULES, path.join(SCREENS_DIR, 'node_modules')];
config.resolver.resolveRequest = (context, name, platform) => STUBS[name]
  ? { type: 'sourceFile', filePath: path.join(SCREENS_DIR, 'stubs', STUBS[name]) }
  : context.resolveRequest(context, name, platform);
module.exports = config;
