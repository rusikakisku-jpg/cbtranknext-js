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
  DEFAULT_SLOT: process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT || '4303457411', // cbtrank_display_ads_square

  // Per-placement slot IDs (optional — empty = DEFAULT_SLOT is used)
  // Available units: square 4303457411 | horizontal 2800558075 | vertical 8138760649 (sidebar only, unused)
  PLACEMENTS: {
    home_after_exams: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_1 || '2800558075', // horizontal
    home_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_2 || '4303457411', // square
    home_top_mobile: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_TOP || '2800558075', // horizontal (mobile/tablet, below calculator button)
    calculator_after_form: process.env.NEXT_PUBLIC_ADSENSE_SLOT_CALC_1 || '2800558075', // horizontal
    calculator_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_CALC_2 || '4303457411', // square
    calculator_middle: process.env.NEXT_PUBLIC_ADSENSE_SLOT_CALC_3 || '4303457411', // square (between info cards)
    calculator_sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_CALC_SIDEBAR || '4303457411', // square (calculator right sidebar)
    result_after_scorecard: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULT || '4303457411', // square
    result_left_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULT_LEFT || '8138760649', // vertical (desktop left rail)
    result_right_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULT_RIGHT || '8138760649', // vertical (desktop right rail)
    review_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REVIEW_TOP || '2800558075', // horizontal (review page top banner)
    review_sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REVIEW_SIDEBAR || '4303457411', // square (review right sidebar)
    review_infeed_1: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REVIEW_INFEED_1 || '2800558075', // horizontal (list mode after Q8)
    review_infeed_2: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REVIEW_INFEED_2 || '2800558075', // horizontal (list mode after Q18)
    review_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REVIEW || '4303457411', // square
    blog_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_1 || '2800558075', // horizontal
    blog_mid_content: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_MID || '4303457411', // square/auto (mid-article)
    blog_after_content: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_2 || '4303457411', // square
    blog_sidebar_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_SIDEBAR_TOP || '4303457411', // square (article sidebar above-the-fold)
    blog_sidebar_sticky: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_SIDEBAR || '8138760649', // vertical (article sidebar sticky)
    blog_list: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_LIST || '2800558075', // horizontal
    blog_list_infeed: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_LIST_INFEED || '2800558075', // horizontal (between posts)
    blog_list_sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_LIST_SIDEBAR || '4303457411', // square (blog index sidebar)
    blog_list_sidebar_sticky: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG_LIST_SIDEBAR_STICKY || '8138760649', // vertical (blog index sidebar sticky)
    results_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_TOP || '2800558075', // horizontal (/results top)
    results_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_BOTTOM || '4303457411', // square (/results bottom)
    results_left_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_LEFT || '8138760649', // vertical (/results desktop left rail)
    results_right_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_RIGHT || '8138760649', // vertical (/results desktop right rail)
    results_state_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_STATE_TOP || '2800558075', // horizontal (/results/[state] top)
    results_state_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_STATE_BOTTOM || '4303457411', // square (/results/[state] bottom)
    results_state_left_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_STATE_LEFT || '8138760649', // vertical (/results/[state] desktop left rail)
    results_state_right_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_STATE_RIGHT || '8138760649', // vertical (/results/[state] desktop right rail)
    results_detail_top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_DETAIL_TOP || '2800558075', // horizontal (/results/[exam] top)
    results_detail_bottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_DETAIL_BOTTOM || '4303457411', // square (/results/[exam] bottom)
    results_detail_left_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_DETAIL_LEFT || '8138760649', // vertical (/results/[exam] desktop left rail)
    results_detail_right_rail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RESULTS_DETAIL_RIGHT || '8138760649', // vertical (/results/[exam] desktop right rail)
  },
};

export type AdPlacement = keyof typeof ADSENSE_SLOTS_CONFIG.PLACEMENTS;

export function getAdSlotId(placement: AdPlacement): string {
  const own = ADSENSE_SLOTS_CONFIG.PLACEMENTS[placement];
  return (own || ADSENSE_SLOTS_CONFIG.DEFAULT_SLOT || '').trim();
}
