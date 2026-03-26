/**
 * Expo / Metro / layihə keşlərini silir (Windows/macOS/Linux).
 * İstifadə: node scripts/clean-cache.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

const dirsToRemove = [
  '.expo',
  path.join('node_modules', '.cache'),
  '.metro-cache',
];

function rmrf(p) {
  const full = path.join(root, p);
  try {
    if (fs.existsSync(full)) {
      fs.rmSync(full, { recursive: true, force: true });
      console.log('Silindi:', p);
    }
  } catch (e) {
    console.warn('Keçildi (xəta):', p, e.message);
  }
}

console.log('Keş təmizlənir:', root);
for (const d of dirsToRemove) {
  rmrf(d);
}

console.log('\nBitdi. İndi işə sal:');
console.log('  yarn start:clear');
console.log('və ya: npx expo start --clear\n');
console.log('Telefon/emulator: Tətbiq məlumatlarını təmizlə (Cache və ya Data) — köhnə tur vəziyyəti üçün.');
console.log('AsyncStorage açarı: product_tour_v3_done (tur bitib sayılır).\n');
