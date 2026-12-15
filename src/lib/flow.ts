import { type Href, router } from 'expo-router';

import { useApp } from '@/store/app';

/** Onboarding progress, shown as "Step n of TOTAL". */
export const TOTAL_STEPS = 8;

/** Move forward in onboarding and remember where to resume after a reload. */
export function advance(route: string) {
  useApp.getState().set({ resumeRoute: route });
  router.push(route as Href);
}

/** Go back, or to a sensible screen when there is no history (deep link or reload). */
export function goBack(fallback: string) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as Href);
}
