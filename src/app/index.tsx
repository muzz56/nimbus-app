import { type Href, Redirect } from 'expo-router';

import { useApp } from '@/store/app';

/** Decides where a returning user lands: welcome, the step they left off at, or the tabs. */
export default function Entry() {
  const { seenWelcome, signedIn, activated, resumeRoute } = useApp();
  if (!seenWelcome) return <Redirect href="/welcome" />;
  if (!signedIn) return <Redirect href="/onboarding/auth" />;
  if (activated) return <Redirect href="/subscription" />;
  return <Redirect href={(resumeRoute ?? '/onboarding/biometrics') as Href} />;
}
