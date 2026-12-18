# Nimbus: a React Native self-care app

**Live demo: https://muzz56.github.io/nimbus-app/**

Nimbus is the mobile app for **Nimbus Mobile**, a made-up prepaid carrier. It covers the whole customer journey, from first launch through activation to day-to-day self-care. One Expo codebase runs on iOS and Android (try it in Expo Go) and on the web through react-native-web. It talks to the live [Nimbus GraphQL API](https://github.com/muzz56/nimbus-api), the same API that serves the Activate web app, and falls back to an on-device demo when the API can't be reached. On a wide screen the web build shows the app inside a phone frame; on a phone it fills the screen.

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

Nimbus has its own brand: **Flare** coral (`#FF5A36`) as the one brand colour, a deep ink secondary, warm **Ash** neutrals (warm charcoal in dark mode, warm white in light), and semantic colours tuned for AA contrast in both themes. Dark and light are designed separately rather than inverted. Text uses the platform's own system font (San Francisco on iOS, Roboto on Android, the system UI font on the web) with heavy, tightly tracked large titles and tabular figures for money and data, and icons are **Lucide** at a 1.75 stroke. The logo is a geometric "signal cloud": a cloud cut into four signal bars. All tokens live in one place (`src/theme/tokens.ts`).

The component language is "native-feeling mobile": the app should feel like a polished iOS or Android app, not a website.

- **Navigation:** each screen opens with a large title that collapses into a compact header as you scroll, with a hairline that appears once content slides under it. The bottom tab bar has a soft pill behind the active tab that springs between tabs.
- **Sheets:** top-up, change plan and add-ons open as bottom sheets with a drag handle. They snap between a tall and a medium height, close with a downward drag or flick, and the handle is also a button that switches height. Smaller pickers use a sheet that fits its content.
- **Lists:** settings-style groups in 20 px rounded cards, with inset hairlines between rows. Items in the cart swipe left to reveal Remove (a long swipe removes straight away, and every removal can be undone). The Plan screen has pull to refresh.
- **Press feedback:** buttons, choices, chips and tabs scale down slightly while pressed, with haptics on a device.
- **Motion:** stiff, short springs with no long bounces, run by Reanimated on the UI thread. Every spring respects Reduce Motion.

Every gesture has an alternative: the sheet handle and Close button, the swipe row's Remove button (reached by Tab, or through the row's actions menu with a screen reader), and Escape to close a sheet on the web.

Every screen has its states designed: loading skeletons, empty states, inline errors, success, disabled and offline. Every list action can be undone from a toast. Each screen has one primary action, and every touch target is at least 44 pt.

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
- Sign in or create an account with just an email, then a 6-digit code sent by email (the live API shows the demo code on screen), with optional SMS alerts
- Biometric sign-in opt-in: Face ID or fingerprint on a device (`expo-local-authentication`), simulated on the web
- Plan picker: Drizzle, Breeze, Gale and Storm
- SIM choice: eSIM, order a physical SIM, or link a SIM you already have. Linking scans the SIM card's barcode with `expo-camera` on a device; on the web you type the number
- Phone number: pick one of four suggested numbers by area code (the line activates on the one you pick), or bring your own number. Mobile and landline numbers each have their own multi-step transfer flow, with number checks
- Payment and shipping with a test card, an order review priced by the server's quote, and an order summary
- Order tracking: a live timeline (packing, shipped, out for delivery, eSIM installed, line active) streamed over server-sent events, with a polling fallback, then an animated celebration

**Self-care tabs**

- **Plan:** balance, a data ring and usage meters, renewal date, manage subscription (auto-renew, auto-pay), change plan with an order summary, shop add-ons with filters, a cart and checkout, and promo codes
- **Payment:** add funds by card or voucher (each with an order summary), upcoming payment details, payment history, update card, validate a promo code
- **Rewards:** points balance, tier progress, and rewards to redeem
- **Account:** profile, change SIM or buy an eSIM, biometrics and notifications toggles, English/French, dark/light/system appearance, app version, log out, and **Reset demo**
- **Support:** help topics, a "contact us" sheet, referrals with a share link, and a short in-app survey

## Stack

- **Expo SDK 58** with **Expo Router** (file-based routes in `src/app`) and **TypeScript**
- **React Native 0.88** and **react-native-web** for the browser build
- **Reanimated 4** for the collapsing headers, tab indicator, sheets, swipe rows, press feedback, carousel, data ring and the activation celebration (all of which respect Reduce Motion)
- **Gesture Handler** as the gesture root on iOS and Android (the web uses a plain view)
- **Apollo Client** with **graphql-sse** for the live API, and typed operations from **GraphQL Code Generator** (`src/graphql` → `src/gql`)
- **expo-secure-store** for API tokens on a device (local storage on the web), **expo-crypto** for idempotency keys
- **Zustand** with `persist` and **AsyncStorage**, so the demo state survives reloads
- **expo-haptics**, **expo-local-authentication**, **expo-camera** and **expo-clipboard**, each with a web fallback
- **react-native-svg** for the logo and data ring; the system font stack, so there are no font files to load; **Lucide** icons (`lucide-react-native`, one import per icon)
- A small i18n layer, with English and French (`src/i18n`)

Every native API has a web fallback: haptics do nothing on the web, the biometric prompt is simulated, the SIM scanner becomes a text field (`SimScanner.web.tsx`), and the phone frame exists only on the web (`DeviceFrame.web.tsx`). Sheets and toasts render through a small portal so they stay inside the phone frame.

Accessibility: every control has a label and role, touch targets are at least 44 px, the theme is dark by default, and the onboarding progress bar is exposed to screen readers as "Step n of 8".

Performance on the web:

- Each icon is imported on its own (`lucide-react-native/icons/<name>`): the package's barrel would add every icon, over 2 MB, to the bundle.
- The live API client (Apollo, graphql, the generated operations) is a separate chunk, loaded only when the health check says the API is up. The offline demo never downloads it.
- The root layout chunk is preloaded from `index.html`, so it downloads alongside the entry script, and Gesture Handler stays out of the web bundle.
- Text uses the system font, so no font files are downloaded and nothing shifts when fonts load.
- On the web, pull to refresh is driven by passive touch listeners and a transform, and the sheets and swipe rows use React Native's built-in responder system, so no gesture library ships in the web bundle.
- Animations move only transform and opacity (the welcome dots' width is the one exception: three 8 px dots). Repeating animations stop under Reduce Motion.
- Lists are short (at most a few dozen rows), so they render in a `ScrollView` rather than a virtualised list.

## Architecture

One API serves both apps. [nimbus-api](https://github.com/muzz56/nimbus-api) is a GraphQL server on Vercel with a database behind it. **Activate** ([activate-demo](https://github.com/muzz56/activate-demo)), the Vite + React web activation flow, and **Nimbus**, this Expo app, both call the same schema: the same plans, quotes, orders, accounts and demo users.

```
                    ┌────────────────────────────────────┐
                    │  nimbus-api  (Vercel, GraphQL)     │
                    │  /api/graphql   queries, mutations │
                    │                 order SSE stream   │
                    └───────▲─────────────────▲──────────┘
                            │                 │
            HTTPS + SSE     │                 │   HTTPS + SSE
                            │                 │
              ┌─────────────┴───┐     ┌───────┴─────────────────────┐
              │ Activate (web)  │     │ Nimbus (Expo: iOS, Android, │
              │ activation flow │     │ web)  onboarding+self-care  │
              └─────────────────┘     └───────┬─────────────────────┘
                                              │  NimbusSource
                                      ┌───────┴────────┐
                                      │ api  │  mock   │
                                      └────────────────┘
```

Inside Nimbus, every screen talks to one interface, `NimbusSource` (`src/data/source.ts`), which has two implementations:

- **`apiSource`** (`src/data/api-source.ts`): Apollo Client against the live API. It signs in with the emailed code, renews an expired quote, sends an idempotency key with every payment and order, and follows an order over SSE (`expo/fetch` streams on a device). If the stream stalls or drops, it falls back to polling the order every 2 seconds.
- **`mockSource`** (`src/data/mock-source.ts`): the original on-device demo, with scripted latency and order timelines. Nothing leaves the device.

The app picks a source at startup (`src/data/index.ts`):

1. `?mock=1` in the web URL, or **Account → Demo data → Offline demo**, uses the mock.
2. Otherwise it calls the API's health check (4 s timeout). If the API and its database answer, it uses the live API; if not, it falls back to the offline demo.

A small badge in the header always says which one you're on: **Live API** or **Offline demo**. Tap it to see why, and to check the API again. Errors from either source arrive as one typed `SourceError` (network, rate limited, declined, expired and so on), so every screen shows the same retry and error states.

Two things stay on the device even on the live API: rewards points, which the schema doesn't cover, and French versions of text the server writes (price-line labels, order notes).

To point the app at another deployment, set `EXPO_PUBLIC_NIMBUS_API_URL` (for example, a local `nimbus-api` at `http://localhost:3000/api/graphql`). Native builds send no `Origin` header, and the web origin is allowed by the API's CORS settings, so no keys are needed.

After changing an operation in `src/graphql`, run `npm run codegen` to regenerate the types.

## Demo data

**Live API.** Create an account with any email ending `@nimbus.example`; the code is shown on screen. Or sign in as a seeded customer: `alex@nimbus.example` (active Breeze line with a financed phone, account credit), `sam@nimbus.example` (payment due) or `jo@nimbus.example` (new customer, ready to activate). Each seeded sign-in gets its own private copy of that account for an hour, so you can change anything without affecting other visitors; when it ends, the app asks you to sign in again. The number you pick is the one your line activates on. Promo codes (`CLOUD9`, `SKYHIGH`, `WELCOME10`) are credited to your account balance, once per account, and a phone bought with the line shows on the Plan and Account tabs. A landline transfer also asks for the account PIN.

**Offline demo** (`?mock=1`, or when the API is down). `src/lib/api.ts` adds some random latency, and nothing leaves the device.

| What | Value |
| --- | --- |
| Email code | `123456` (the screen shows it) |
| Test card | `4242 4242 4242 4242`, any future expiry and CVC. Cards ending `0002` are declined |
| Number transfer | any valid 10-digit North American number; numbers ending `0000` are not eligible |
| SIM card number | the "Use a sample SIM number" button fills `8901260123456789011` |
| Voucher PIN | any 16 digits gives $20; `1111222233334444` gives $25, `5555666677778888` gives $50 |
| Promo codes | `CLOUD9` ($9 credit), `WELCOME10` (10% off renewal), `SKYHIGH` (20% off add-ons) |

Both modes accept the same test card and sample SIM number. To start over, use **Account → Reset demo**; on the live API this also resets a seeded customer (alex, sam) to their starting state.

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
npm run codegen      # regenerate typed GraphQL operations
npm run build:web    # static export to dist/ (base URL /nimbus-app)
npm run deploy       # build, then force-push dist/ to the gh-pages branch
```

The web build is a static export (`npx expo export -p web`) with `experiments.baseUrl` set to `/nimbus-app`. GitHub Pages serves it from the `gh-pages` branch. The build script adds `.nojekyll` (so `_expo/` is served) and a copy of the app shell for every route (`payment.html`, `onboarding/otp.html` and so on), so deep links and reloads load cleanly. `404.html` catches anything else.

## Project layout

```
src/
  app/          routes: welcome, onboarding/*, (tabs)/*, sub/*, pay/*, me/*, help/*
  components/   UI kit, sheet, toast, rings, celebration, phone frame, SIM scanner
  data/         NimbusSource (api + mock), Apollo client, session helpers;
                plans, add-ons, rewards, help topics (all fictional)
  graphql/      GraphQL operations, shared with nimbus-api's client package
  gql/          generated types (npm run codegen)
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
