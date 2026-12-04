/* MUSEUM 2046 — configuration.
 * Change VILLAGE_URL to point at the village home page.
 * Change REQUIRED_ANOMALIES to make the Forbidden Archive easier/harder to unlock (1–8). */
window.M46 = window.M46 || {};

M46.config = {
  VILLAGE_URL: '/',
  // Where the "← Village" link opens. '_top' leaves an embedding iframe; use '_self' to stay inside it.
  VILLAGE_TARGET: '_top',
  REQUIRED_ANOMALIES: 8,
  REQUIRED_YEARS: 5, // distinct timeline years before the investigation starts
  STORAGE_KEY: 'm46-state',
  BADGE: '0412'
};
