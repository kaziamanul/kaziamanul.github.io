/**
 * Kazi Aman – Mobile Games & Apps
 * Declarative Studio Catalog
 *
 * To add a new mobile game or app to https://kaziamanul.github.io/,
 * append an entry to `apps` below. Any new item renders automatically
 * inside #apps-grid and updates the All / Games / Apps filter counters.
 */
window.KAZI_STUDIO_DATA = {
  developer: {
    name: 'Kazi Aman',
    handle: 'kaziamanul',
    tagline: 'An optimistic nihilist.',
    email: 'kazi.aman@proton.me',
    githubUrl: 'https://github.com/kaziamanul',
    siteUrl: 'https://kaziamanul.github.io/'
  },
  apps: [
    {
      id: 'node-router',
      type: 'game',
      status: 'coming-soon',
      statusLabel: 'Closed Testing \u2022 Coming Soon',
      title: 'Node Router',
      subtitle: 'A Zen Path Puzzle',
      version: 'v1.0 \u2022 Android',
      summary:
        'Connect luminous nodes across smoked-glass grids with zero timers, zero rush, 135 handcrafted levels, 7 living biomes, and a reactive pentatonic soundscape.',
      tags: ['Puzzle', 'Zen', 'Offline-First', '135 Levels'],
      icon: './assets/images/node-router/icon.png',
      banner: './assets/images/node-router/key-art.jpg',
      pageUrl: './node-router/',
      playStoreUrl: null,
      privacyUrl: 'https://kaziamanul.github.io/node-router/privacy.html',
      metrics: ['135 Levels', '7 Living Biomes', 'Ad-Free Endless']
    }
    /*
    // Template for future releases:
    ,{
      id: 'my-next-app',
      type: 'app', // 'game' or 'app'
      status: 'live', // 'live' | 'coming-soon' | 'beta'
      statusLabel: 'Available on Google Play',
      title: 'App Title',
      subtitle: 'Short Crisp Subtitle',
      version: 'v1.0 \u2022 Android',
      summary: 'One concise paragraph explaining what this app does and why it respects the user.',
      tags: ['Utility', 'Offline-First', 'Zero Ads'],
      icon: './assets/images/my-next-app/icon.png',
      banner: './assets/images/my-next-app/banner.jpg',
      pageUrl: './my-next-app/',
      playStoreUrl: 'https://play.google.com/store/apps/details?id=com.kaziaman.example',
      privacyUrl: 'https://kaziamanul.github.io/my-next-app/privacy.html',
      metrics: ['Fast', 'Private', 'Lightweight']
    }
    */
  ]
};
