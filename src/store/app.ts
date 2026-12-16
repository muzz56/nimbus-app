import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { planById } from '@/data/catalog';
import type { AccountSnapshot, OrderView, QuoteView } from '@/data/source';
import type { Promo } from '@/lib/api';
import { addDays, uid } from '@/lib/format';

export type SimChoice = 'esim' | 'physical' | 'link';
export type NumberChoice =
  { mode: 'new'; value: string } | { mode: 'port'; kind: 'mobile' | 'landline'; value: string; provider: string; account: string; holder?: string };
/** Only brand, last 4 and expiry are kept. `id` is the API's payment-method id when the card was saved there. */
export type Card = { id?: string; last4: string; brand: string; name: string; expiry: string };
export type Shipping = { name: string; street: string; city: string; region: string; postal: string };
/** A promo code credited to the account (live API). Credit is in dollars. */
export type AppliedPromo = { code: string; label: string; credit: number; appliedAt: string };

/** The phone on the line (live API). Money is in dollars. */
export type LineDevice = {
  name: string;
  color: string | null;
  hex: string | null;
  storage: string | null;
  since: string | null;
  financing: { monthly: number; monthsLeft: number; remaining: number } | null;
};

export type Tx = {
  id: string;
  date: string;
  label: string;
  /** Positive adds to the balance, negative spends it. */
  amount: number;
  method: string;
};
export type Settings = {
  biometrics: boolean;
  notifications: boolean;
  language: 'en' | 'fr';
  theme: 'dark' | 'light' | 'system';
  autoRenew: boolean;
  autoPay: boolean;
  /** 'auto' uses the live API when it answers; 'mock' always uses the offline demo. */
  dataSource?: 'auto' | 'mock';
};

type Data = {
  seenWelcome: boolean;
  resumeRoute: string | null;
  signedIn: boolean;
  /** Which data source the current sign-in belongs to. */
  sessionSource: 'api' | 'mock' | null;
  user: { name: string; email: string } | null;
  smsConsent: boolean;
  planId: string | null;
  sim: SimChoice | null;
  iccid: string | null;
  number: NumberChoice | null;
  card: Card | null;
  shipping: Shipping | null;
  orderId: string | null;
  /** The API quote for the activation in progress (mock mode uses a local id). */
  quote: QuoteView | null;
  /** Idempotency key for the current order attempt; reused on every retry of it. */
  submitKey: string | null;
  /** Last known state of the activation order, so a reload can resume tracking. */
  order: OrderView | null;
  activated: boolean;
  balance: number;
  points: number;
  renewalDate: string;
  cycleStart: string;
  usage: { dataUsed: number; bonusData: number; hotspotUsed: number };
  addOns: { id: string; name: string; at: string }[];
  txs: Tx[];
  promo: Promo | null;
  /** Live API: promo codes credited to the account, newest first. */
  appliedPromos: AppliedPromo[];
  /** Live API: the phone on the line, if one was bought or financed with it. */
  device: LineDevice | null;
  redeemed: string[];
  survey: Record<string, number> | null;
  pendingPlanId: string | null;
  cart: string[];
  settings: Settings;
};

type Actions = {
  set: (patch: Partial<Data>) => void;
  setSettings: (patch: Partial<Settings>) => void;
  addTx: (tx: Omit<Tx, 'id' | 'date'>) => void;
  activate: () => void;
  /** Replaces account data with what the API returned. */
  applySnapshot: (snap: AccountSnapshot) => void;
  signOut: () => void;
  resetDemo: () => void;
};

export type AppState = Data & Actions;

const initial = (): Data => ({
  seenWelcome: false,
  resumeRoute: null,
  signedIn: false,
  sessionSource: null,
  user: null,
  smsConsent: false,
  planId: null,
  sim: null,
  iccid: null,
  number: null,
  card: null,
  shipping: null,
  orderId: null,
  quote: null,
  submitKey: null,
  order: null,
  activated: false,
  balance: 0,
  points: 0,
  renewalDate: addDays(30),
  cycleStart: new Date().toISOString(),
  usage: { dataUsed: 0, bonusData: 0, hotspotUsed: 0 },
  addOns: [],
  txs: [],
  promo: null,
  appliedPromos: [],
  device: null,
  redeemed: [],
  survey: null,
  pendingPlanId: null,
  cart: [],
  settings: {
    biometrics: false,
    notifications: true,
    language: 'en',
    theme: 'dark',
    autoRenew: true,
    autoPay: false,
    dataSource: 'auto',
  },
});

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...initial(),
      set: (patch) => set(patch),
      setSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
      addTx: (tx) =>
        set({
          txs: [{ ...tx, id: uid('TX'), date: new Date().toISOString() }, ...get().txs],
          balance: Math.round((get().balance + tx.amount) * 100) / 100,
        }),
      /** Seeds a believable account so the self-care tabs have something to show. */
      activate: () => {
        const plan = planById(get().planId);
        const start = addDays(-12);
        const price = plan?.price ?? 35;
        set({
          activated: true,
          resumeRoute: null,
          cycleStart: start,
          renewalDate: addDays(18),
          balance: 12.5,
          points: 1250,
          usage: {
            dataUsed: plan?.dataGb ? Math.round(plan.dataGb * 0.38 * 10) / 10 : 31.4,
            bonusData: 0,
            hotspotUsed: 2.6,
          },
          txs: [
            { id: uid('TX'), date: addDays(-12), label: `${plan?.name ?? 'Plan'} plan, first 30 days`, amount: -price, method: 'Plan' },
            {
              id: uid('TX'),
              date: addDays(-12),
              label: 'Order payment',
              amount: price,
              method: get().card ? `${get().card!.brand} •••• ${get().card!.last4}` : 'Card',
            },
            { id: uid('TX'), date: addDays(-11), label: 'Welcome bonus', amount: 12.5, method: 'Credit' },
          ],
        });
      },
      applySnapshot: (snap) =>
        set({
          user: { name: snap.name, email: snap.email },
          signedIn: true,
          activated: !!snap.planId,
          resumeRoute: null,
          planId: snap.planId,
          pendingPlanId: snap.pendingPlanId,
          number: snap.number ?? get().number,
          sim: snap.sim ?? get().sim,
          balance: snap.balance,
          cycleStart: snap.cycleStart,
          renewalDate: snap.renewalDate,
          usage: snap.usage,
          card: snap.card,
          txs: snap.txs,
          appliedPromos: snap.appliedPromos,
          device: snap.device,
          settings: { ...get().settings, autoPay: snap.autoPay },
        }),
      signOut: () => set({ signedIn: false }),
      // Keeps the data-source choice: resetting the demo shouldn't silently switch sources.
      resetDemo: () => set({ ...initial(), seenWelcome: false, settings: { ...initial().settings, dataSource: get().settings.dataSource } }),
    }),
    {
      name: 'nimbus-app-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ set: _s, setSettings: _ss, addTx: _a, activate: _ac, applySnapshot: _ap, signOut: _so, resetDemo: _r, ...data }) => data,
    },
  ),
);

/** True once AsyncStorage has been read, so redirects don't flash the wrong screen. */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useApp.persist.onFinishHydration(cb),
    () => useApp.persist.hasHydrated(),
    () => false,
  );
}

export const usePlan = () => planById(useApp((s) => s.planId));
