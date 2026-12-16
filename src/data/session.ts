/**
 * Session helpers that sit between screens and the data source: syncing the account
 * into the store, signing out everywhere, idempotency keys and the transfer PIN.
 */
import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { useApp } from '@/store/app';

import { getSource, markSessionEnded, useSessionEnd } from './index';
import { type QuoteView, SourceError } from './source';

/** Client-generated idempotency key (Hermes has no crypto.randomUUID). */
export const newIdempotencyKey = () => randomUUID();

/**
 * Live API only: pull usage, balance, card and payments into the store. Mock mode keeps
 * the store as the source of truth, so this is a no-op there. Returns false when the API
 * answered but the customer has no line yet.
 */
export async function syncAccount(): Promise<boolean> {
  const source = await getSource();
  if (source.kind !== 'api') return useApp.getState().activated;
  const snap = await source.account();
  if (!snap) return false;
  useApp.getState().applySnapshot(snap);
  return !!snap.planId;
}

/** Ends the API session (when there is one) and the local one. */
export async function signOutEverywhere() {
  const source = await getSource();
  await source.signOut().catch(() => undefined);
  useApp.getState().signOut();
}

/**
 * The transfer PIN is needed once the new line exists, after the order completes. It is
 * kept in memory only, never in the persisted store, and dropped once it has been used.
 */
let portPin: string | null = null;
export const holdPortPin = (pin: string) => {
  portPin = pin;
};
export const takePortPin = () => {
  const pin = portPin;
  portPin = null;
  return pin;
};

/** Forgets a half-finished activation, so nothing from one source leaks into the other. */
export function resetJourney() {
  useApp.getState().set({ quote: null, submitKey: null, order: null, orderId: null });
}

/**
 * A sign-in made on the offline demo has no account on the API. When the live API is in
 * use and the saved session isn't from it, start clean (keeping the email to prefill).
 * Returns true when it reset the session, so the caller can explain why.
 */
/**
 * A live session that can't be renewed: sign out on this device, drop the half-built order
 * and keep the email so the sign-in screen can prefill it. Returns false if already signed out.
 */
export function endLiveSession(): boolean {
  const s = useApp.getState();
  if (!s.signedIn || s.sessionSource !== 'api') return false;
  s.signOut();
  resetJourney();
  return true;
}

export function guardSession(kind: 'api' | 'mock'): boolean {
  const s = useApp.getState();
  if (kind !== 'api' || !s.signedIn || s.sessionSource === 'api') return false;
  const user = s.user;
  s.resetDemo();
  useApp.getState().set({ seenWelcome: true, user });
  return true;
}

/** The demo code from the last sign-in request, in memory only, so the code screen can show it. */
let signInCode: string | null = null;
export const holdSignInCode = (code: string | null) => {
  signInCode = code;
};
export const peekSignInCode = () => signInCode;

/** Clears account data before a different customer's data is loaded. Settings are kept. */
export function clearAccountData() {
  useApp.getState().set({
    activated: false,
    resumeRoute: null,
    planId: null,
    pendingPlanId: null,
    sim: null,
    iccid: null,
    number: null,
    card: null,
    shipping: null,
    orderId: null,
    quote: null,
    submitKey: null,
    order: null,
    balance: 0,
    points: 0,
    txs: [],
    addOns: [],
    promo: null,
    cart: [],
  });
}

/** The quote for this activation; starts one if a reload or deep link arrived without it. */
export async function ensureQuote(): Promise<QuoteView> {
  const s = useApp.getState();
  if (s.quote) return s.quote;
  const source = await getSource();
  const quote = await source.startActivation(s.planId ?? 'breeze');
  useApp.getState().set({ quote, submitKey: null });
  return quote;
}

type SyncState = { status: 'idle' | 'syncing' | 'error'; error: SourceError | null; at: string | null };
/** Status of the last account refresh, for the tabs' retry notice. */
export const useSync = create<SyncState>(() => ({ status: 'idle', error: null, at: null }));

/**
 * Refreshes usage, balance and payments from the API (live sessions only). An expired
 * session signs out locally, which sends the user back to sign in.
 */
export async function refreshAccount() {
  if (useApp.getState().sessionSource !== 'api' || useSync.getState().status === 'syncing') return;
  useSync.setState({ status: 'syncing', error: null });
  try {
    await syncAccount();
    useSync.setState({ status: 'idle', at: new Date().toISOString() });
  } catch (e) {
    const err = e instanceof SourceError ? e : new SourceError('unknown', 'Something went wrong. Try again.');
    useSync.setState({ status: 'error', error: err });
    if (err.kind === 'signed_out') markSessionEnded(useSessionEnd.getState().reason);
  }
}
