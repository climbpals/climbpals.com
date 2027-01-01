// Facts the whole site shares. Change them here, then run: node tools/build.mjs
export const ORIGIN = 'https://climbpals.com';
export const APP_ID = '6845299582';
export const STORE = `https://apps.apple.com/app/id${APP_ID}`;
export const INSTAGRAM = 'https://www.instagram.com/climbpals.app/';
export const EMAIL = 'climbpalsapp@gmail.com';
export const YEAR = 2026;
export const TODAY = new Date().toLocaleDateString('en-CA'); // this computer's own date

// The menu at the top of every page.
export const NAV = [
  ['Features', '/#features'],
  ['Find a gym', '/gyms/'],
  ['Guides', '/guides/'],
  ['Plus', '/plus/'],
  ['Creators', '/creators/'],
  ['For gyms', '/for-gyms/'],
];
// The columns at the bottom of every page.
export const FOOT = [
  ['App', [['Features', '/#features'], ['Plans', '/#pricing'], ['ClimbPals Plus', '/plus/'], ['For hosts and clubs', '/hosts/']]],
  ['Explore', [['Climbing gyms', '/gyms/'], ['Climbing gym map', '/climbing-gym-map/'], ['Guides', '/guides/'], ['Grade converter', '/grade-converter/'], ['Climbing style test', '/climbing-style/'], ['Blog', '/blog/']]],
  ['Community', [['I want this at my gym', '/my-gym/'], ['For climbing gyms', '/for-gyms/'], ['Creators', '/creators/'], ['Instagram', INSTAGRAM], ['Help', '/support/']]],
  ['Legal', [['Privacy', '/privacy/'], ['Terms', '/terms/']]],
];

// Real numbers only, rounded down. Where each comes from is in docs/design/website-2026-12-29/log.md (app repo).
export const PROOF = { countries: '100+', followers: '20K+', views: '4M+' };

// Plans, as in the App Store listing for 1.3.
export const PLANS = {
  plus: { month: '$2.99', year: '$19.99' },
  host: { month: '$9.99', year: '$99.99' },
};

// The Apple logo on the download button, as the site has always drawn it.
export const APPLE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.8c-.02-2.2 1.8-3.27 1.88-3.32-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.6 2.18-1.53 2.66-.39 6.6 1.1 8.76.73 1.05 1.6 2.24 2.74 2.2 1.1-.05 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.3-3.52zM14.2 6.33c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.69-.92 2.69.97.07 1.96-.5 2.56-1.24z"/></svg>';
