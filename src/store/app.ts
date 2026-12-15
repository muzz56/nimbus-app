import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { planById } from '@/data/catalog';
import type { Promo } from '@/lib/api';
import { addDays, uid } from '@/lib/format';

export type SimChoice = 'esim' | 'physical' | 'link';
export type NumberChoice =
  { mode: 'new'; value: string } | { mode: 'port'; kind: 'mobile' | 'landline'; value: string; provider: string; account: string };
export type Card = { last4: string; brand: string; name: string; expiry: string };
export type Shipping = { name: string; street: string; city: string; region: string; postal: string };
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
};

type Data = {
  seenWelcome: boolean;
  resumeRoute: string | null;
  signedIn: boolean;
  user: { name: string; email: string } | null;
  smsConsent: boolean;
  planId: string | null;
  sim: SimChoice | null;
  iccid: string | null;
  number: NumberChoice | null;
  card: Card | null;
  shipping: Shipping | null;
  orderId: string | null;
  activated: boolean;
  balance: number;
  points: number;
  renewalDate: string;
  cycleStart: string;
  usage: { dataUsed: number; bonusData: number; hotspotUsed: number };
  addOns: { id: string; name: string; at: string }[];
  txs: Tx[];
  promo: Promo | null;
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
  signOut: () => void;
  resetDemo: () => void;
};

export type AppState = Data & Actions;

const initial = (): Data => ({
  seenWelcome: false,
  resumeRoute: null,
  signedIn: false,
  user: null,
  smsConsent: false,
  planId: null,
  sim: null,
  iccid: null,
  number: null,
  card: null,
  shipping: null,
  orderId: null,
  activated: false,
  balance: 0,
  points: 0,
  renewalDate: addDays(30),
  cycleStart: new Date().toISOString(),
  usage: { dataUsed: 0, bonusData: 0, hotspotUsed: 0 },
  addOns: [],
  txs: [],
  promo: null,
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
      signOut: () => set({ signedIn: false }),
      resetDemo: () => set({ ...initial(), seenWelcome: false }),
    }),
    {
      name: 'nimbus-app-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ set: _s, setSettings: _ss, addTx: _a, activate: _ac, signOut: _so, resetDemo: _r, ...data }) => data,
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
