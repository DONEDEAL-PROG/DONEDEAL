const fields = {
  condition: 24, battery: 100, camera: 120, display: 120,
  warranty_provider: 100, warranty_term: 100, warranty_claim: 500,
  delivery: 140, pickup: 140
};
const conditions = ['Brand new', 'Open box', 'Pre-owned', 'Refurbished'];
const uses = ['gaming', 'photos', 'everyday', 'work'];

export function gadgetProfile(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid gadget profile');
  const profile = {};
  for (const [key, limit] of Object.entries(fields)) {
    const text = value[key] ?? '';
    if (typeof text !== 'string' || text.length > limit) throw Error('Invalid ' + key.replaceAll('_', ' '));
    if (text.trim()) profile[key] = text.trim();
  }
  if (profile.condition && !conditions.includes(profile.condition)) throw Error('Choose a valid condition');
  if (value.uses !== undefined) {
    if (!Array.isArray(value.uses) || value.uses.length > uses.length || value.uses.some(use => !uses.includes(use))) {
      throw Error('Choose valid shopping categories');
    }
    if (value.uses.length) profile.uses = [...new Set(value.uses)];
  }
  return profile;
}

export function ensureGadgetProfiles(db) {
  return db.prepare(`CREATE TABLE IF NOT EXISTS store_gadget_profiles (
    product_id TEXT PRIMARY KEY,
    profile_json TEXT NOT NULL
  )`).run();
}

export function saveGadgetProfile(db, id, profile) {
  return db.prepare(`INSERT INTO store_gadget_profiles (product_id, profile_json) VALUES (?, ?)
    ON CONFLICT(product_id) DO UPDATE SET profile_json=excluded.profile_json`)
    .bind(id, JSON.stringify(profile));
}

export async function readGadgetProfiles(db, ids) {
  const profiles = Object.create(null);
  if (!ids.size) return profiles;
  try {
    const result = await db.prepare('SELECT product_id, profile_json FROM store_gadget_profiles').all();
    for (const row of result.results || []) {
      if (ids.has(row.product_id)) profiles[row.product_id] = gadgetProfile(JSON.parse(row.profile_json));
    }
  } catch (error) {
    if (!/no such table:\s*store_gadget_profiles\b/i.test(String(error?.message || error))) throw error;
  }
  return profiles;
}
