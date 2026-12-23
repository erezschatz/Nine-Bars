// The bundler sees only the phone's own folder unless told otherwise; the engine is
// beside it, and is read from its source, with no build step and no copy.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...config.watchFolders, path.resolve(__dirname, '../engine/src')];

module.exports = config;
