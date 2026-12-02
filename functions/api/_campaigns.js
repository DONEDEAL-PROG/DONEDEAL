export const salePrice = (alias='v') => `COALESCE((SELECT MIN(ci.sale_centavos) FROM dd_campaign_items ci JOIN dd_campaigns c ON c.id=ci.campaign_id WHERE ci.sku=${alias}.sku AND c.kind='flash' AND c.status='active' AND c.starts_at<=unixepoch() AND c.ends_at>unixepoch() AND ci.sale_centavos>=100 AND ci.sale_centavos<${alias}.price_centavos),${alias}.price_centavos)`;
export const activeCampaigns = "status='active' AND starts_at<=unixepoch() AND ends_at>unixepoch()";
export const missingCampaignTables = e => /no such table:\s*(dd_campaigns|dd_campaign_items)\b/i.test(String(e?.message||e));
