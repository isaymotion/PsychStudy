/* What's new. Newest entry FIRST. version = semver string (also the key for the unseen badge),
   date = ISO YYYY-MM-DD. Item type: feature | update | correction | content.
   Optional per item: href (an in-app '#/...' link) shown as "Open". Add an entry for every release,
   then bump APP_META.version, VERSION in sw.js, and "Latest version" in the footer / README. */
window.APP_CHANGELOG = [
  {
    version: '{{VERSION}}',
    date: '{{DATE}}',
    title: 'First release',
    items: [
      { type: 'feature', text: 'Starter app: home, search, What’s new, About, text size, light and dark theme, and backup of anything saved on this device.' }
    ]
  }
];
