/**
 * Live data: the Nimbus GraphQL API (muzz56/nimbus-api), the same API that serves the
 * Activate web flow. Business outcomes come back as union members (QuoteExpiredError,
 * PaymentDeclinedError…); everything else is a GraphQL error with extensions.code.
 * Both become a SourceError with a message written for people.
 */
import { ApolloError, type ApolloClient, type NormalizedCacheObject } from '@apollo/client';
import { fetch as expoFetch } from 'expo/fetch';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import {
  AddFundsDocument,
  AddPaymentMethodDocument,
  ApplyAccountPromoDocument,
  AvailableNumbersDocument,
  CheckPromoDocument,
  CheckSimDocument,
  MeDocument,
  type MeQuery,
  OrderDocument,
  type OrderFieldsFragment,
  OrderUpdatedDocument,
  PortEligibilityDocument,
  type QuoteFieldsFragment,
  RedeemVoucherDocument,
  RenewQuoteDocument,
  RequestSignInCodeDocument,
  ResetDemoDataDocument,
  RetryEsimInstallDocument,
  SelectPhoneNumberDocument,
  SelectSimDocument,
  SetAutopayDocument,
  SetQuotePaymentMethodDocument,
  SetShippingAddressDocument,
  SignOutDocument,
  StartActivationDocument,
  SubmitActivationDocument,
  SubmitPortRequestDocument,
  TransactionsDocument,
  VerifySignInCodeDocument,
} from '@/gql/graphql';
import { onlyDigits } from '@/lib/format';
import type { Card, SimChoice, Tx } from '@/store/app';

import { createNimbusApolloClient, localStorageTokens, type TokenStore, type Tokens } from './apollo';
import { type AccountSnapshot, type NimbusSource, type OrderView, type PriceLine, type QuoteView, sessionEndedMessage, SourceError } from './source';

const TOKEN_KEY = 'nimbus.tokens';

const secureTokens: TokenStore = {
  get: async () => {
    const raw = await SecureStore.getItemAsync(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  },
  set: (t) => SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(t)),
  clear: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};

/** expo-secure-store has no web implementation; the web build keeps tokens in localStorage. */
export const tokens: TokenStore = Platform.OS === 'web' ? localStorageTokens(TOKEN_KEY) : secureTokens;

type UserErrorLike = { __typename: string; message: string; retryAfterSeconds?: number | null };

const USER_ERROR_KIND: Record<string, SourceError['kind']> = {
  ValidationError: 'invalid',
  InvalidCodeError: 'invalid',
  InvalidSignInCodeError: 'invalid',
  PaymentDeclinedError: 'declined',
  QuoteExpiredError: 'expired',
  NotEligibleError: 'not_eligible',
  OutOfStockError: 'unavailable',
  ServiceUnavailableError: 'unavailable',
};

const CODE_KIND: Record<string, SourceError['kind']> = {
  UNAUTHENTICATED: 'signed_out',
  RATE_LIMITED: 'rate_limited',
  SERVICE_UNAVAILABLE: 'unavailable',
  BAD_USER_INPUT: 'invalid',
  NOT_FOUND: 'invalid',
  CONFLICT: 'invalid',
};

/** Why the last token refresh failed (e.g. DEMO_SESSION_EXPIRED), for the signed-out message. */
let endReason: string | null = null;

/** Turns Apollo and fetch failures into a SourceError. */
function toSourceError(e: unknown): SourceError {
  if (e instanceof SourceError) return e;
  if (e instanceof ApolloError) {
    const g = e.graphQLErrors[0];
    if (g) {
      const code = String(g.extensions?.code ?? '');
      const kind = CODE_KIND[code] ?? 'unknown';
      if (kind === 'signed_out') return new SourceError(kind, sessionEndedMessage(endReason));
      if (kind === 'rate_limited') return new SourceError(kind, 'Too many tries. Wait a minute, then try again.', 60);
      if (kind === 'unavailable') return new SourceError(kind, 'That service is busy right now. Try again in a moment.');
      return new SourceError(kind, kind === 'unknown' ? 'Something went wrong on our side. Try again.' : g.message);
    }
    return new SourceError('network', 'We couldn’t reach Nimbus. Check your connection and try again.');
  }
  if (e instanceof TypeError) return new SourceError('network', 'We couldn’t reach Nimbus. Check your connection and try again.');
  return new SourceError('unknown', 'Something went wrong on our side. Try again.');
}

/** Union results: return the success member, or throw the user error as a SourceError. */
function unwrap<T extends { __typename: string }, K extends T['__typename']>(
  result: T | null | undefined,
  success: K,
): Extract<T, { __typename: K }> {
  if (!result) throw new SourceError('unknown', 'Something went wrong on our side. Try again.');
  if (result.__typename === success) return result as Extract<T, { __typename: K }>;
  const err = result as unknown as UserErrorLike;
  throw new SourceError(USER_ERROR_KIND[err.__typename] ?? 'unknown', err.message, err.retryAfterSeconds ?? undefined);
}

const dollars = (cents: number) => Math.round(cents) / 100;

function toQuote(q: QuoteFieldsFragment): QuoteView {
  const p = q.pricing;
  const lines: PriceLine[] = p.lines.map((l) => ({ label: l.label, amount: dollars(l.amount.cents), note: l.detail ?? undefined }));
  if (p.discount.cents > 0) lines.push({ label: q.promoLabel ?? 'Discount', amount: -dollars(p.discount.cents) });
  if (p.balanceCredit && p.balanceCredit.cents > 0) lines.push({ label: 'Account credit', amount: -dollars(p.balanceCredit.cents) });
  if (p.tax.cents > 0) lines.push({ label: 'Tax', amount: dollars(p.tax.cents) });
  // Keep the visible total equal to what the API will charge.
  const shown = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100);
  if (shown !== p.dueToday.cents) lines.push({ label: 'Adjustment', amount: dollars(p.dueToday.cents - shown) });
  return { id: q.id, expiresAt: q.expiresAt, lines, phoneNumber: q.phoneNumber ?? null };
}

function toOrder(o: OrderFieldsFragment): OrderView {
  const e = o.esimProfile;
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    isTerminal: o.isTerminal,
    events: o.events.map((ev) => ({ status: ev.status, note: ev.note ?? '', at: ev.at })),
    esim: e
      ? { id: e.id, status: e.status, progress: e.progress, failureReason: e.failureReason ?? null, isTerminal: e.isTerminal }
      : null,
    tracking: o.tracking
      ? { carrier: o.tracking.carrier ?? null, trackingNumber: o.tracking.trackingNumber ?? null, status: o.tracking.status ?? null }
      : null,
  };
}

const SIM_OPTION = { esim: 'ESIM', physical: 'SHIP', link: 'HAVE_SIM' } as const;
const SIM_CHOICE: Record<string, SimChoice> = { ESIM: 'esim', SHIP: 'physical', HAVE_SIM: 'link' };
const BRAND: Record<string, string> = { VISA: 'Visa', MASTERCARD: 'Mastercard', AMEX: 'Amex', DISCOVER: 'Discover' };

type MeAccount = NonNullable<NonNullable<MeQuery['me']>['account']>;
type MeSub = MeAccount['subscriptions'][number];
type MePayment = NonNullable<MeQuery['me']>['paymentMethods'][number];

const toCard = (pm: MePayment): Card => ({
  id: pm.id,
  last4: pm.last4,
  brand: BRAND[pm.brand] ?? 'Card',
  name: pm.holderName ?? '',
  expiry: `${String(pm.expMonth).padStart(2, '0')}/${String(pm.expYear).slice(-2)}`,
});

const activeSub = (account: MeAccount | null | undefined): MeSub | null =>
  account?.subscriptions.find((s) => s.status === 'ACTIVE') ?? account?.subscriptions.find((s) => s.status !== 'CANCELLED') ?? null;

export function apiSource(uri: string, onSessionEnded?: (reason: string | null) => void): NimbusSource {
  const client: ApolloClient<NormalizedCacheObject> = createNimbusApolloClient({
    uri,
    tokens,
    onSignedOut: (reason) => {
      endReason = reason ?? null;
      onSessionEnded?.(endReason);
    },
    // expo/fetch streams response bodies on iOS and Android, which SSE needs.
    sseFetch: Platform.OS === 'web' ? undefined : (expoFetch as unknown as typeof fetch),
  });

  /** Runs a call and normalises its failure. */
  const call = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      throw toSourceError(e);
    }
  };

  const me = () => call(async () => (await client.query({ query: MeDocument, fetchPolicy: 'network-only' })).data.me);

  /** Quotes last 30 minutes. If one expired while the app was closed, renew it once and carry on. */
  const onQuote = async (quoteId: string, run: (id: string) => Promise<QuoteFieldsFragment>): Promise<QuoteView> => {
    try {
      return toQuote(await run(quoteId));
    } catch (e) {
      if (!(e instanceof SourceError) || e.kind !== 'expired') throw e;
      const renewed = await call(async () => (await client.mutate({ mutation: RenewQuoteDocument, variables: { quoteId } })).data?.renewQuote);
      const q = unwrap(renewed, 'Quote');
      return toQuote(await run(q.id));
    }
  };

  const fetchOrder = (orderId: string) =>
    call(async () => {
      const o = (await client.query({ query: OrderDocument, variables: { id: orderId }, fetchPolicy: 'network-only' })).data.order;
      if (!o) throw new SourceError('invalid', 'We couldn’t find that order.');
      return toOrder(o);
    });

  return {
    kind: 'api',

    async requestSignInCode(email) {
      const r = await call(async () => (await client.mutate({ mutation: RequestSignInCodeDocument, variables: { email: email.trim() } })).data);
      return { sentTo: r?.requestSignInCode.email ?? email.trim(), demoCode: r?.requestSignInCode.demoCode ?? null };
    },

    async verifySignInCode(email, code, name) {
      const r = await call(
        async () =>
          (await client.mutate({ mutation: VerifySignInCodeDocument, variables: { email: email.trim(), code, name: name?.trim() || null } })).data
            ?.verifySignInCode,
      );
      if (r?.__typename === 'InvalidSignInCodeError') {
        // The API's message already says how many tries are left.
        throw new SourceError('invalid', r.message);
      }
      if (r?.__typename === 'ValidationError') throw new SourceError('invalid', r.issues[0]?.message ?? r.message);
      if (r?.__typename !== 'AuthPayload') throw new SourceError('unknown', 'Something went wrong on our side. Try again.');
      await tokens.set({ accessToken: r.accessToken, refreshToken: r.refreshToken });
      endReason = null;
      await client.clearStore();
      const profile = await me();
      return {
        name: r.customer.name,
        email: r.customer.email,
        isNewCustomer: r.isNewCustomer,
        hasLine: !!activeSub(profile?.account),
      };
    },

    async signOut() {
      const t = await tokens.get();
      if (t) await client.mutate({ mutation: SignOutDocument, variables: { refreshToken: t.refreshToken } }).catch(() => undefined);
      await tokens.clear();
      await client.clearStore();
    },

    availableNumbers: (areaCode) =>
      call(async () => (await client.query({ query: AvailableNumbersDocument, variables: { areaCode }, fetchPolicy: 'network-only' })).data.availableNumbers),

    async checkPortEligibility(phoneNumber, kind) {
      const r = await call(
        async () =>
          (
            await client.query({
              query: PortEligibilityDocument,
              variables: { phoneNumber: onlyDigits(phoneNumber), kind: kind === 'landline' ? 'LANDLINE' : 'MOBILE' },
              fetchPolicy: 'network-only',
            })
          ).data.portEligibility,
      );
      if (!r.eligible) throw new SourceError('not_eligible', r.reason ?? 'This number is not eligible for transfer.');
    },

    async checkSim(iccid) {
      const r = await call(async () => (await client.query({ query: CheckSimDocument, variables: { iccid }, fetchPolicy: 'network-only' })).data.checkSim);
      if (!r.valid || !r.available) throw new SourceError('invalid', r.message ?? 'That SIM can’t be used. Check the number on the card.');
    },

    async startActivation(planId) {
      const r = await call(async () => (await client.mutate({ mutation: StartActivationDocument, variables: { input: { planId } } })).data?.startActivation);
      return toQuote(unwrap(r, 'Quote'));
    },

    selectSim: (quoteId, sim, iccid) =>
      onQuote(quoteId, async (id) => {
        const r = await call(
          async () =>
            (await client.mutate({ mutation: SelectSimDocument, variables: { input: { quoteId: id, option: SIM_OPTION[sim], iccid: iccid ?? null } } })).data
              ?.selectSim,
        );
        return unwrap(r, 'Quote');
      }),

    selectNumber: (quoteId, phoneNumber) =>
      onQuote(quoteId, async (id) => {
        const r = await call(
          async () =>
            (await client.mutate({ mutation: SelectPhoneNumberDocument, variables: { input: { quoteId: id, phoneNumber } } })).data?.selectPhoneNumber,
        );
        return unwrap(r, 'Quote');
      }),

    setShipping: (quoteId, s) =>
      onQuote(quoteId, async (id) => {
        const r = await call(
          async () =>
            (
              await client.mutate({
                mutation: SetShippingAddressDocument,
                variables: { input: { quoteId: id, address: { name: s.name, line1: s.street, city: s.city, state: s.region, zip: s.postal } } },
              })
            ).data?.setShippingAddress,
        );
        return unwrap(r, 'Quote');
      }),

    async setCard(quoteId, card) {
      const [mm, yy] = card.expiry.split('/');
      const added = await call(
        async () =>
          (
            await client.mutate({
              mutation: AddPaymentMethodDocument,
              variables: {
                input: {
                  card: { number: onlyDigits(card.number), expMonth: Number(mm), expYear: 2000 + Number(yy), cvc: card.cvc, holderName: card.holder.trim() },
                  makeDefault: true,
                },
              },
            })
          ).data?.addPaymentMethod,
      );
      const pm = unwrap(added, 'PaymentMethod');
      const quote = await onQuote(quoteId, async (id) => {
        const r = await call(
          async () =>
            (await client.mutate({ mutation: SetQuotePaymentMethodDocument, variables: { input: { quoteId: id, paymentMethodId: pm.id } } })).data
              ?.setQuotePaymentMethod,
        );
        return unwrap(r, 'Quote');
      });
      return { quote, card: toCard(pm) };
    },

    async submitActivation(quoteId, idempotencyKey) {
      const submit = async (id: string, key: string) => {
        const r = await call(
          async () => (await client.mutate({ mutation: SubmitActivationDocument, variables: { input: { quoteId: id, idempotencyKey: key } } })).data?.submitActivation,
        );
        return toOrder(unwrap(r, 'Order'));
      };
      try {
        return await submit(quoteId, idempotencyKey);
      } catch (e) {
        // Quotes last 30 minutes. Renew once; the renewed quote is a new attempt, so it gets its own key.
        if (!(e instanceof SourceError) || e.kind !== 'expired') throw e;
        const renewed = await call(async () => (await client.mutate({ mutation: RenewQuoteDocument, variables: { quoteId } })).data?.renewQuote);
        return submit(unwrap(renewed, 'Quote').id, `${idempotencyKey}-renewed`);
      }
    },

    watchOrder(orderId, onUpdate, onError) {
      let stopped = false;
      let terminal = false;
      let sub: { unsubscribe(): void } | null = null;
      let timer: ReturnType<typeof setTimeout> | null = null;
      let watchdog: ReturnType<typeof setTimeout> | null = null;

      const emit = (o: OrderView) => {
        terminal = o.isTerminal && (!o.esim || o.esim.isTerminal || o.esim.status === 'FAILED');
        onUpdate(o);
      };

      /** Polling fallback: every 2 s until the order is terminal. */
      const poll = async (failures = 0) => {
        if (stopped || terminal) return;
        try {
          emit(await fetchOrder(orderId));
          failures = 0;
        } catch (e) {
          failures += 1;
          if (failures >= 3) return onError(toSourceError(e));
        }
        if (!stopped && !terminal) timer = setTimeout(() => poll(failures), 2000);
      };

      const toPolling = () => {
        sub?.unsubscribe();
        sub = null;
        if (watchdog) clearTimeout(watchdog);
        if (!timer && !stopped && !terminal) poll();
      };

      /** SSE first. The server ends each stream after ~50 s or at a terminal state; resubscribe until terminal. */
      const stream = (round: number) => {
        if (stopped || terminal) return;
        if (round > 12) return toPolling();
        let got = false;
        // If no event arrives within 8 s (buffering proxy, no streaming support), poll instead.
        watchdog = setTimeout(() => !got && toPolling(), 8000);
        sub = client.subscribe({ query: OrderUpdatedDocument, variables: { orderId } }).subscribe({
          next: (res) => {
            got = true;
            if (watchdog) clearTimeout(watchdog);
            const o = res.data?.orderUpdated;
            if (o) emit(toOrder(o));
          },
          error: () => toPolling(),
          complete: () => {
            if (watchdog) clearTimeout(watchdog);
            if (!terminal && !stopped) stream(round + 1);
          },
        });
      };

      stream(0);
      return () => {
        stopped = true;
        sub?.unsubscribe();
        if (timer) clearTimeout(timer);
        if (watchdog) clearTimeout(watchdog);
      };
    },

    async retryEsim(orderId) {
      const r = await call(async () => (await client.mutate({ mutation: RetryEsimInstallDocument, variables: { orderId } })).data?.retryEsimInstall);
      unwrap(r, 'EsimProfile');
    },

    async submitPort(input) {
      const profile = await me();
      const sub = activeSub(profile?.account);
      const r = await call(
        async () =>
          (
            await client.mutate({
              mutation: SubmitPortRequestDocument,
              variables: {
                input: {
                  kind: input.kind === 'landline' ? 'LANDLINE' : 'MOBILE',
                  phoneNumber: onlyDigits(input.phoneNumber),
                  provider: input.provider,
                  accountNumber: input.accountNumber,
                  holderName: input.holderName,
                  pin: input.pin,
                  subscriptionId: sub?.id ?? null,
                  idempotencyKey: `port-${sub?.id ?? 'new'}-${onlyDigits(input.phoneNumber)}`,
                },
              },
            })
          ).data?.submitPortRequest,
      );
      unwrap(r, 'PortRequest');
    },

    async account(): Promise<AccountSnapshot | null> {
      const profile = await me();
      if (!profile) return null;
      const sub = activeSub(profile.account);
      const txData = await call(
        async () => (await client.query({ query: TransactionsDocument, variables: { first: 30 }, fetchPolicy: 'network-only' })).data,
      );
      const txs: Tx[] = (txData.me?.account?.transactions.edges ?? []).map(({ node }) => ({
        id: node.id,
        date: node.createdAt,
        label: node.description,
        // The API counts charges as positive; the app counts what adds to the balance as positive.
        amount: -dollars(node.amount.cents),
        method: node.method.replace(/^(VISA|MASTERCARD|AMEX|DISCOVER)\b/, (b) => BRAND[b] ?? b),
      }));
      const pm = profile.paymentMethods.find((p) => p.isDefault) ?? profile.paymentMethods[0];
      const planGb = sub?.plan.dataGb ?? null;
      const data = sub?.usage.data;
      const toGb = (m: { used: number; unit: string } | null | undefined) => (!m ? 0 : m.unit === 'MB' ? m.used / 1024 : m.used);
      return {
        name: profile.name,
        email: profile.email,
        planId: sub?.plan.id ?? null,
        number: sub?.phoneNumber ? { mode: 'new', value: sub.phoneNumber } : null,
        sim: sub?.simType ? SIM_CHOICE[sub.simType] : null,
        // The API's balance is money owed (positive) or credit (negative); the app shows credit as positive.
        balance: -dollars(profile.account?.balance.cents ?? 0),
        autoPay: profile.account?.autopay ?? false,
        cycleStart: sub?.cycleStart ?? new Date().toISOString(),
        renewalDate: sub?.cycleEnd ?? new Date().toISOString(),
        usage: {
          dataUsed: Math.round(toGb(data) * 10) / 10,
          bonusData: planGb != null && data?.allowance != null ? Math.max(0, data.allowance - planGb) : 0,
          hotspotUsed: Math.round(toGb(sub?.usage.hotspot) * 10) / 10,
        },
        card: pm ? toCard(pm) : null,
        txs,
        pendingPlanId: sub?.pendingPlan?.id ?? null,
        appliedPromos: (profile.account?.appliedPromos ?? []).map((p) => ({
          code: p.code,
          label: p.label,
          credit: dollars(p.credit.cents),
          appliedAt: p.appliedAt,
        })),
        device: sub?.device
          ? {
              name: sub.device.device.name,
              color: sub.device.color?.name ?? null,
              hex: sub.device.color?.hex ?? null,
              storage: sub.device.storageLabel ?? null,
              since: sub.device.since ?? null,
              financing: sub.device.financing
                ? {
                    monthly: dollars(sub.device.financing.monthlyPayment.cents),
                    monthsLeft: sub.device.financing.monthsLeft,
                    remaining: dollars(sub.device.financing.remaining.cents),
                  }
                : null,
            }
          : null,
      };
    },

    async addFunds(amount, card, idempotencyKey) {
      let paymentMethodId = card?.id;
      if (!paymentMethodId) {
        const profile = await me();
        paymentMethodId = (profile?.paymentMethods.find((p) => p.isDefault) ?? profile?.paymentMethods[0])?.id;
      }
      if (!paymentMethodId) throw new SourceError('invalid', 'Add a card first, then try again.');
      const r = await call(
        async () =>
          (
            await client.mutate({
              mutation: AddFundsDocument,
              variables: { input: { amountCents: Math.round(amount * 100), paymentMethodId, idempotencyKey } },
            })
          ).data?.addFunds,
      );
      unwrap(r, 'Payment');
    },

    async redeemVoucher(code) {
      const before = await me();
      const r = await call(async () => (await client.mutate({ mutation: RedeemVoucherDocument, variables: { code: onlyDigits(code) || code.trim() } })).data?.redeemVoucher);
      const account = unwrap(r, 'Account');
      // A voucher lowers what's owed, so the credit is the drop in the API balance.
      return { amount: dollars((before?.account?.balance.cents ?? 0) - account.balance.cents), applied: true };
    },

    async checkPromo(code) {
      const r = await call(
        async () => (await client.query({ query: CheckPromoDocument, variables: { code: code.trim().toUpperCase() }, fetchPolicy: 'network-only' })).data.checkPromo,
      );
      if (!r.valid) throw new SourceError('invalid', r.reason ?? 'That code is not valid or has expired');
      return { code: r.code, label: r.label ?? r.code };
    },

    async applyAccountPromo(code) {
      const entered = code.trim().toUpperCase();
      const r = await call(async () => (await client.mutate({ mutation: ApplyAccountPromoDocument, variables: { code: entered } })).data?.applyAccountPromo);
      const account = unwrap(r, 'Account');
      const p = account.appliedPromos.find((a) => a.code.toUpperCase() === entered) ?? account.appliedPromos[0];
      if (!p) throw new SourceError('unknown', 'Something went wrong on our side. Try again.');
      return { code: p.code, label: p.label, credit: dollars(p.credit.cents), appliedAt: p.appliedAt };
    },

    async setAutopay(enabled) {
      await call(() => client.mutate({ mutation: SetAutopayDocument, variables: { enabled } }));
    },

    async resetDemo() {
      // Only seeded demo customers can be reset; for anyone else this is a no-op.
      await client.mutate({ mutation: ResetDemoDataDocument }).catch(() => undefined);
    },
  };
}
