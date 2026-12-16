/**
 * Offline demo: the original on-device mocks behind the NimbusSource interface.
 * Nothing leaves the device. Used when the API is unreachable, with ?mock=1, or when
 * Account → Demo data source is set to "Offline demo".
 */
import * as mock from '@/lib/api';
import { onlyDigits, uid } from '@/lib/format';
import { cardBrand } from '@/lib/validate';
import type { AppState, SimChoice } from '@/store/app';

import { type NimbusSource, type OrderView, SourceError } from './source';

/** Mocks throw ApiError; the UI expects SourceError. */
async function wrap<T>(fn: () => Promise<T>, kind: SourceError['kind'] = 'invalid'): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof mock.ApiError) throw new SourceError(kind, e.message);
    throw e;
  }
}

const quote = (id = uid('Q'), phoneNumber: string | null = null) => ({ id, expiresAt: null, lines: null, phoneNumber });

/** The steps a mock order walks through, with the delay before each one, in ms. */
function script(sim: SimChoice | null): [number, Partial<OrderView>][] {
  const now = () => new Date().toISOString();
  if (sim === 'physical') {
    return [
      [600, { status: 'PROCESSING', events: [{ status: 'PROCESSING', note: 'We are getting your order ready', at: now() }] }],
      [2500, { status: 'SHIPPED', tracking: { carrier: 'Nimbus Post', trackingNumber: null, status: 'IN_TRANSIT' } }],
      [2500, { status: 'DELIVERED', tracking: { carrier: 'Nimbus Post', trackingNumber: null, status: 'DELIVERED' } }],
      [1200, { status: 'COMPLETED', isTerminal: true }],
    ];
  }
  if (sim === 'link') {
    return [
      [600, { status: 'PROCESSING' }],
      [1800, { status: 'COMPLETED', isTerminal: true }],
    ];
  }
  return [
    [600, { status: 'PROCESSING', esim: { id: 'esim', status: 'REQUESTED', progress: 10, failureReason: null, isTerminal: false } }],
    [1500, { esim: { id: 'esim', status: 'DOWNLOADING', progress: 55, failureReason: null, isTerminal: false } }],
    [2200, { esim: { id: 'esim', status: 'DOWNLOADING', progress: 85, failureReason: null, isTerminal: false } }],
    [1400, { status: 'COMPLETED', isTerminal: true, esim: { id: 'esim', status: 'INSTALLED', progress: 100, failureReason: null, isTerminal: true } }],
  ];
}

const NOTES: Record<string, string> = {
  PROCESSING: 'Preparing your order',
  SHIPPED: 'On its way',
  DELIVERED: 'Delivered',
  COMPLETED: 'All done',
};

const orders = new Map<string, { sim: SimChoice | null; number: string }>();

export function mockSource(get: () => AppState): NimbusSource {
  const getSim = () => get().sim;
  return {
    kind: 'mock',

    async requestSignInCode(email) {
      await mock.sendOtp();
      return { sentTo: email.trim(), demoCode: '123456' };
    },
    async verifySignInCode(email, code, name) {
      await wrap(() => mock.verifyOtp(code));
      const res = await mock.signIn(email);
      return { name: name?.trim() || res.name, email: email.trim(), isNewCustomer: !!name, hasLine: false };
    },
    async signOut() {},

    availableNumbers: (areaCode) => mock.suggestNumbers(areaCode),
    async checkPortEligibility(phoneNumber) {
      await wrap(() => mock.checkPortEligibility(phoneNumber), 'not_eligible');
    },
    async checkSim() {
      await mock.generic(900);
    },

    async startActivation() {
      await mock.generic(500);
      return quote();
    },
    async selectSim(quoteId) {
      await mock.generic(400);
      return quote(quoteId);
    },
    async selectNumber(quoteId, phoneNumber) {
      await mock.generic(300);
      return quote(quoteId, phoneNumber);
    },
    async setShipping(quoteId) {
      return quote(quoteId);
    },
    async setCard(quoteId, card) {
      await mock.generic(500);
      const d = onlyDigits(card.number);
      return {
        quote: quote(quoteId),
        card: { last4: d.slice(-4), brand: cardBrand(card.number), name: card.holder.trim(), expiry: card.expiry },
      };
    },
    async submitActivation() {
      const sim = getSim();
      await wrap(() => mock.chargeCard(get().card?.last4 ?? '', 0), 'declined');
      const { orderId } = await mock.placeOrder();
      orders.set(orderId, { sim, number: '' });
      return {
        id: orderId,
        number: orderId,
        status: 'PLACED',
        isTerminal: false,
        events: [{ status: 'PLACED', note: 'Order placed', at: new Date().toISOString() }],
        esim: null,
        tracking: null,
      };
    },
    watchOrder(orderId, onUpdate) {
      const meta = orders.get(orderId);
      let order: OrderView = {
        id: orderId,
        number: orderId,
        status: 'PLACED',
        isTerminal: false,
        events: [{ status: 'PLACED', note: 'Order placed', at: new Date().toISOString() }],
        esim: null,
        tracking: null,
      };
      onUpdate(order);
      const timers: ReturnType<typeof setTimeout>[] = [];
      let at = 0;
      for (const [delay, patch] of script(meta?.sim ?? getSim())) {
        at += delay;
        timers.push(
          setTimeout(() => {
            const status = patch.status ?? order.status;
            const events =
              patch.status && patch.status !== order.status
                ? [...order.events, { status, note: NOTES[status] ?? status, at: new Date().toISOString() }]
                : order.events;
            order = { ...order, ...patch, status, events };
            onUpdate(order);
          }, at),
        );
      }
      return () => timers.forEach(clearTimeout);
    },
    async retryEsim() {
      await mock.generic(600);
    },
    async submitPort() {
      await mock.generic(700);
    },

    async account() {
      return null;
    },
    async addFunds(amount, card) {
      await wrap(() => mock.chargeCard(card?.last4 ?? '', amount), 'declined');
    },
    async redeemVoucher(code) {
      const r = await wrap(() => mock.redeemVoucher(code));
      return { amount: r.amount, applied: false };
    },
    async checkPromo(code) {
      const p = await wrap(() => mock.validatePromo(code));
      return { code: p.code, label: p.label };
    },
    async applyAccountPromo() {
      // The offline demo applies codes on the device (see the promo screen).
      throw new SourceError('unknown', 'Promo codes are applied on this device in the offline demo.');
    },
    async setAutopay() {},
    async resetDemo() {},
  };
}
