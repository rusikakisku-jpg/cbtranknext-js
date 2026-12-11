/**
 * Ads Consent Defaults (Google Consent Mode v2) — region-specific override
 *
 * Existing GoogleAnalytics.tsx sets ad_storage / ad_user_data / ad_personalization
 * = 'denied' for every visitor until they click "Accept All". That makes AdSense
 * serve lower-paying non-personalised ads to most users.
 *
 * Yahan jo countries (ISO codes) list hain, unke visitors ke liye default 'granted'
 * hoga. Google ke rules me region-specific default hamesha global default se
 * upar mana jata hai, isliye existing code chhede bina ye apply hota hai.
 * User agar cookie banner pe "Reject All" dabata hai to existing code ka
 * consent 'update' (denied) hi lagega — user ki choice respect hoti hai.
 *
 * ON/OFF: ENABLED true/false  ·  Countries: GRANTED_REGIONS me add/remove karein
 * (EU/UK/Switzerland kabhi add na karein — wahan GDPR consent zaroori hai).
 */
export const ADS_CONSENT_CONFIG = {
  ENABLED: true,
  GRANTED_REGIONS: ['IN'],
};

export function getAdsConsentDefaultScript(): string {
  if (!ADS_CONSENT_CONFIG.ENABLED || ADS_CONSENT_CONFIG.GRANTED_REGIONS.length === 0) return '';
  const regions = JSON.stringify(ADS_CONSENT_CONFIG.GRANTED_REGIONS);
  return `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',region:${regions}});`;
}
