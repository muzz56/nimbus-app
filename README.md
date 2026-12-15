# Nimbus: a React Native self-care app

**Live demo: https://muzz56.github.io/nimbus-app/**

Nimbus is the mobile app for **Nimbus Mobile**, a made-up prepaid carrier. It covers the whole customer journey, from first launch through activation to day-to-day self-care. One Expo codebase runs on iOS and Android (try it in Expo Go) and on the web through react-native-web. On a wide screen the web build shows the app inside a phone frame; on a phone it fills the screen.

Fictional brand and data. Built with AI-assisted engineering (Claude Code).

![Nimbus running in the browser inside a phone frame](docs/screenshots/11-desktop.png)

## Screens

| Welcome | Pick a plan | Choose a number | Install eSIM | Activated |
| --- | --- | --- | --- | --- |
| ![Welcome carousel](docs/screenshots/01-welcome.png) | ![Plan picker](docs/screenshots/02-plan.png) | ![Number picker](docs/screenshots/03-number.png) | ![eSIM install](docs/screenshots/04-esim.png) | ![Activation celebration](docs/screenshots/05-activated.png) |

| Subscription | Payment | Rewards | Account | Shop add-ons |
| --- | --- | --- | --- | --- |
| ![Plan tab with balance and usage](docs/screenshots/06-subscription.png) | ![Payment tab](docs/screenshots/07-payment.png) | ![Rewards tab](docs/screenshots/08-rewards.png) | ![Account tab](docs/screenshots/09-account.png) | ![Shop add-ons](docs/screenshots/10-shop.png) |

| Plan (light) | Payment (light) | Tablet |
| --- | --- | --- |
| ![Plan tab in the light theme](docs/screenshots/12-light-subscription.png) | ![Payment tab in the light theme](docs/screenshots/13-light-payment.png) | ![Plan picker at tablet width](docs/screenshots/15-tablet.png) |

## Design

Nimbus has its own brand: **Flare** coral (`#FF5A36`) as the one brand colour, a deep ink secondary, warm **Ash** neutrals (warm charcoal in dark mode, warm white in light), and semantic colours tuned for AA contrast in both themes. Dark and light are designed separately rather than inverted. Headings use **Schibsted Grotesk** with tight tracking, body text uses **Instrument Sans** with tabular figures for money and data, and icons are **Lucide** at a 1.75 stroke. The logo is a geometric "signal cloud": a cloud cut into four signal bars. All tokens live in one place (`src/theme/tokens.ts`).

Every screen has its states designed: loading skeletons, empty states, inline errors, success, disabled and offline. Every list action can be undone from a toast. Motion runs 120–250 ms and respects Reduce Motion. Each screen has one primary action, and every touch target is at least 44 pt.

![Nimbus brand sheet: colours, type, logo and components](docs/brand-sheet.png)

### Before and after the redesign

| | Welcome | Plan | Payment | Rewards | Shop |
| --- | --- | --- | --- | --- | --- |
| Before | ![Welcome, before](docs/screenshots/before/01-welcome.png) | ![Plan tab, before](docs/screenshots/before/06-subscription.png) | ![Payment, before](docs/screenshots/before/07-payment.png) | ![Rewards, before](docs/screenshots/before/08-rewards.png) | ![Shop, before](docs/screenshots/before/10-shop.png) |
| After | ![Welcome, after](docs/screenshots/01-welcome.png) | ![Plan tab, after](docs/screenshots/06-subscription.png) | ![Payment, after](docs/screenshots/07-payment.png) | ![Rewards, after](docs/screenshots/08-rewards.png) | ![Shop, after](docs/screenshots/10-shop.png) |

The full before set is in `docs/screenshots/before/`.

## What's in it

**Onboarding** (8 steps with a progress bar; if you close the app it picks up where you left off)

- Welcome carousel with swipe paging (Reanimated + Gesture Handler)
- Sign in or create an account, then a 6-digit one-time code with an SMS consent step
- Biometric sign-in opt-in: Face ID or fingerprint on a device (`expo-local-authentication`), simulated on the web
- Plan picker: Drizzle, Breeze, Gale and Storm
- SIM choice: eSIM, order a physical SIM, or link a SIM you already have. Linking scans the SIM card's barcode with `expo-camera` on a device; on the web you type the number
- Phone number: pick one of four suggested numbers by area code, or bring your own number. Mobile and landline numbers each have their own multi-step transfer flow, with number checks
- Payment and shipping with a test card, an order review and an order summary
- eSIM install with a status check ("not installed yet", then check again, then activated), followed by an animated celebration

**Self-care tabs**

- **Plan:** balance, a data ring and usage meters, renewal date, manage subscription (auto-renew, auto-pay), change plan with an order summary, shop add-ons with filters, a cart and checkout, and promo codes
- **Payment:** add funds by card or voucher (each with an order summary), upcoming payment details, payment history, update card, validate a promo code
- **Rewards:** points balance, tier progress, and rewards to redeem
- **Account:** profile, change SIM or buy an eSIM, biometrics and notifications toggles, English/French, dark/light/system appearance, app version, log out, and **Reset demo**
- **Support:** help topics, a "contact us" sheet, referrals with a share link, and a short in-app survey

## Stack

- **Expo SDK 58** with **Expo Router** (file-based routes in `src/app`) and **TypeScript**
- **React Native 0.88** and **react-native-web** for the browser build
- **Reanimated 4** for the carousel, data ring, sheets and the activation celebration (which respects Reduce Motion)
- **Gesture Handler** for the swipeable carousel
- **Zustand** with `persist` and **AsyncStorage**, so the demo state survives reloads
- **expo-haptics**, **expo-local-authentication**, **expo-camera** and **expo-clipboard**, each with a web fallback
- **react-native-svg** for the logo and data ring; **Schibsted Grotesk** and **Instrument Sans** via `@expo-google-fonts`; **Lucide** icons (`lucide-react-native`)
- A small i18n layer, with English and French (`src/i18n`)

Every native API has a web fallback: haptics do nothing on the web, the biometric prompt is simulated, the SIM scanner becomes a text field (`SimScanner.web.tsx`), and the phone frame exists only on the web (`DeviceFrame.web.tsx`). Sheets and toasts render through a small portal so they stay inside the phone frame.

Accessibility: every control has a label and role, touch targets are at least 48 pt, the theme is dark by default, and the onboarding progress bar is exposed to screen readers as "Step n of 8".

## Demo data

The backend is fake: `src/lib/api.ts` adds some random latency, and nothing leaves the device.

| What | Value |
| --- | --- |
| One-time code | any 6 digits (the hint shows `123456`) |
| Test card | `4242 4242 4242 4242`, any future expiry and CVC. Cards ending `0002` are declined |
| Number transfer | any valid 10-digit North American number; numbers ending `0000` are not eligible |
| SIM card number | the "Use a sample SIM number" button fills `8901260123456789012` |
| Voucher PIN | any 16 digits gives $20; `1111222233334444` gives $25, `5555666677778888` gives $50 |
| Promo codes | `CLOUD9` ($9 credit), `WELCOME10` (10% off renewal), `SKYHIGH` (20% off add-ons) |

To start over, use **Account → Reset demo**.

## Run it on your phone with Expo Go

You'll need Node 20 or later and the [Expo Go](https://expo.dev/go) app on your phone.

```bash
git clone https://github.com/muzz56/nimbus-app.git
cd nimbus-app
npm install
npx expo start
```

Scan the QR code in the terminal: on iOS with the Camera app, on Android from inside Expo Go. Your phone and computer need to be on the same Wi-Fi network; if they can't be, run `npx expo start --tunnel` instead. Press `w` in the same terminal to open the web version.

Every native module the app uses is included in Expo Go, so you don't need a development build.

## Scripts

```bash
npm run web          # dev server in the browser
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint
npm run build:web    # static export to dist/ (base URL /nimbus-app)
npm run deploy       # build, then force-push dist/ to the gh-pages branch
```

The web build is a static export (`npx expo export -p web`) with `experiments.baseUrl` set to `/nimbus-app`. GitHub Pages serves it from the `gh-pages` branch. The build script adds `.nojekyll` (so `_expo/` is served) and a copy of the app shell for every route (`payment.html`, `onboarding/otp.html` and so on), so deep links and reloads load cleanly. `404.html` catches anything else.

## Project layout

```
src/
  app/          routes: welcome, onboarding/*, (tabs)/*, sub/*, pay/*, me/*, help/*
  components/   UI kit, sheet, toast, rings, celebration, phone frame, SIM scanner
  data/         plans, add-ons, rewards, help topics (all fictional)
  i18n/         English keys and the French map
  lib/          fake API, formatting, validation, haptics, biometrics
  store/        Zustand store, persisted to AsyncStorage
  theme/        colour tokens and the light/dark hook
```

## About

This app follows the mobile self-care journeys I've built at TELUS for Public Mobile and Koodo; the brand, data and code here are fictional and original.

More of my work: [portfolio](https://muzz56.github.io/portfolio/).

## License

MIT
