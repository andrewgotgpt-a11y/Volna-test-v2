export const YANDEX_METRIKA_ID = 113172700;

const COOKIE_CONSENT_STORAGE_KEY = 'volna_lounge_cookie_consent_v1';

export type MetrikaGoalName =
  | 'banquet_mode_open'
  | 'banquet_estimate_submit'
  | 'banquet_booking_complete'
  | 'banquet_quick_estimate_open'
  | 'banquet_quick_estimate_submit'
  | 'banquet_quick_to_brief_upgrade'
  | 'event_brief_open'
  | 'event_brief_submit'
  | 'event_brief_ai_plan'
  | 'review_submit'
  | 'phone_click'
  | 'vk_click';

type YmFunction = (
  counterId: number,
  method: string,
  ...args: unknown[]
) => void;

declare global {
  interface Window {
    ym?: YmFunction;
  }
}

function isAnalyticsConsentAllowed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const choice = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    // Respect explicit opt-out ("essential"); allow when "all" or before opt-out
    return choice !== 'essential';
  } catch {
    return true;
  }
}

export function trackMetrikaGoal(
  goal: MetrikaGoalName,
  params?: Record<string, string | number | boolean>,
): void {
  if (!isAnalyticsConsentAllowed()) {
    return;
  }
  try {
    if (typeof window !== 'undefined' && typeof window.ym === 'function') {
      if (params) {
        window.ym(YANDEX_METRIKA_ID, 'reachGoal', goal, params);
      } else {
        window.ym(YANDEX_METRIKA_ID, 'reachGoal', goal);
      }
    }
  } catch {
    // Never break UX if ad-blocker blocks Metrika
  }
}
