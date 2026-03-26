// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const fs = require('fs');
const path = require('path');
const { FileStore } = require('metro-cache');

const config = getDefaultConfig(__dirname);

// Use a stable on-disk store (shared across web/android).
// METRO_CACHE_ROOT bəzən yalnız Docker-da mövcud olur; Windows-da yoxdursa default.
function resolveMetroCacheRoot() {
  const fallback = path.join(__dirname, '.metro-cache');
  const fromEnv = process.env.METRO_CACHE_ROOT;
  if (!fromEnv || !String(fromEnv).trim()) return fallback;
  const resolved = path.resolve(fromEnv);
  try {
    if (fs.existsSync(resolved)) return resolved;
  } catch {
    /* ignore */
  }
  return fallback;
}
const root = resolveMetroCacheRoot();
config.cacheStores = [
  new FileStore({ root: path.join(root, 'cache') }),
];


// // Exclude unnecessary directories from file watching
// config.watchFolders = [__dirname];
// config.resolver.blacklistRE = /(.*)\/(__tests__|android|ios|build|dist|.git|node_modules\/.*\/android|node_modules\/.*\/ios|node_modules\/.*\/windows|node_modules\/.*\/macos)(\/.*)?$/;

// // Alternative: use a more aggressive exclusion pattern
// config.resolver.blacklistRE = /node_modules\/.*\/(android|ios|windows|macos|__tests__|\.git|.*\.android\.js|.*\.ios\.js)$/;

// Reduce the number of workers to decrease resource usage
config.maxWorkers = 2;

module.exports = config;
