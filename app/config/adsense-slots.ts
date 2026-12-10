/**
 * Google AdSense — Manual Ad Unit (Slot) Configuration
 *
 * ==============================================================================
 * MANUAL ADS KAISE ON KAREIN:
 * ==============================================================================
 * 1. AdSense Dashboard → Ads → By ad unit → "Display ads" → Responsive → Create.
 * 2. Generated code me `data-ad-slot="1234567890"` wala number copy karein.
 * 3. Neeche DEFAULT_SLOT me paste karein (ek hi slot sab jagah use ho sakta hai),
 *    ya har placement ke liye alag slot ID paste karein (better reporting ke liye).
 *    Environment variable se bhi set kar sakte hain:
 *    NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT=1234567890
 *
 * Slot ID khali ho to us jagah koi ad box render nahi hota (no blank space, no error).
 * Auto Ads (layout.tsx <head> script) iske saath-saath chalte rehte hain.
 * ==============================================================================
 */

export const ADSENSE_SLOTS_CONFIG = {
  // Manual ads ON/OFF master toggle (true = Active, false = Disabled)
  MANUAL_ADS_ENABLED: process.env.NEXT_PUBLIC_ADSENSE_MANUAL_ENABLED !== undefined
    ? process.env.NEXT_PUBLIC_ADSENSE_MANUAL_ENABLED === 'true'
    : true,

  // Fallback slot used by every placement that has no slot of its own
  DEFAULT_SLOT: process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT || '',

  // Per-placement slot IDs (optional — empty = DEFAULT_SLOT is used)
  PLACEMENTS: {
    home_after_exams: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_1 || '',
    home_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_2 || '',
    calculator_after_form: process.env.NEXT_PUBLIC_ADSENSE_SLOT_CALC_1 || '',
    calculator_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_CALC_2 || '',
    result_after_scorecard: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULT || '',
    review_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REVIEW || '',
    blog_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_1 || '',
    blog_after_content: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_2 || '',
    blog_list: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_LIST || '',
  },
};

export type AdPlacement = keyof typeof ADSENSE_SLOTS_CONFIG.PLACEMENTS;

export function getAdSlotId(placement: AdPlacement): string {
  const own = ADSENSE_SLOTS_CONFIG.PLACEMENTS[placement];
  return (own || ADSENSE_SLOTS_CONFIG.DEFAULT_SLOT || '').trim();
}
