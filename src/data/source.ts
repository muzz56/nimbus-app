/**
 * One data-source interface, two implementations: the live Nimbus API (api-source.ts)
 * and the original on-device mocks (mock-source.ts). Screens only ever talk to this
 * interface, so they never know which one they are using. See src/data/index.ts for
 * how the source is picked at startup.
 */
import type { AppliedPromo, Card, LineDevice, NumberChoice, Shipping, SimChoice, Tx } from '@/store/app';

export type SourceKind = 'api' | 'mock';

/** A line in an order summary, in dollars. Negative amounts are discounts. */
export type PriceLine = { label: string; amount: number; note?: string };

export type QuoteView = {
  id: string;
  expiresAt: string | null;
  /** Server pricing. Null means "price it on the device" (mock mode). */
  lines: PriceLine[] | null;
  /** The number the line will activate on, when one was chosen (live API only). */
  phoneNumber: string | null;
};

export type EsimView = {
  id: string;
  status: 'REQUESTED' | 'DOWNLOADING' | 'INSTALLED' | 'FAILED';
  progress: number;
  failureReason: string | null;
  isTerminal: boolean;
};

export type OrderEvent = { status: string; note: string; at: string };

export type OrderView = {
  id: string;
  number: string;
  status: 'PLACED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'READY_FOR_PICKUP' | 'COMPLETED' | 'CANCELLED' | 'FAILED';
  isTerminal: boolean;
  events: OrderEvent[];
  esim: EsimView | null;
  tracking: { carrier: string | null; trackingNumber: string | null; status: string | null } | null;
};

export type SignInResult = {
  name: string;
  email: string;
  isNewCustomer: boolean;
  /** True when the account already has a line, so onboarding can be skipped. */
  hasLine: boolean;
};

/** What the self-care tabs show, mapped onto the app store's shapes. */
export type AccountSnapshot = {
  name: string;
  email: string;
  planId: string | null;
  number: NumberChoice | null;
  sim: SimChoice | null;
  balance: number;
  autoPay: boolean;
  cycleStart: string;
  renewalDate: string;
  usage: { dataUsed: number; bonusData: number; hotspotUsed: number };
  card: Card | null;
  txs: Tx[];
  pendingPlanId: string | null;
  appliedPromos: AppliedPromo[];
  device: LineDevice | null;
};

export type CardInput = { number: string; expiry: string; cvc: string; holder: string };

export type PortInput = {
  kind: 'mobile' | 'landline';
  phoneNumber: string;
  provider: string;
  accountNumber: string;
  holderName: string;
  pin: string;
};

export type PromoView = { code: string; label: string };

/**
 * Error kinds the UI distinguishes. `network` and `unavailable` are retryable; the
 * rest explain what to change. `message` is already written for people.
 */
export type SourceErrorKind =
  | 'network'
  | 'unavailable'
  | 'rate_limited'
  | 'invalid'
  | 'declined'
  | 'expired'
  | 'not_eligible'
  | 'signed_out'
  | 'unknown';

export class SourceError extends Error {
  constructor(
    public kind: SourceErrorKind,
    message: string,
    public retryAfterSeconds?: number,
  ) {
    super(message);
  }
  get retryable() {
    return this.kind === 'network' || this.kind === 'unavailable' || this.kind === 'rate_limited' || this.kind === 'unknown';
  }
}

export interface NimbusSource {
  kind: SourceKind;

  // Sign-in: email + one-time code.
  requestSignInCode(email: string): Promise<{ sentTo: string; demoCode: string | null }>;
  verifySignInCode(email: string, code: string, name?: string): Promise<SignInResult>;
  signOut(): Promise<void>;

  // Catalogue checks used while choosing a SIM and number.
  availableNumbers(areaCode: string): Promise<string[]>;
  checkPortEligibility(phoneNumber: string, kind: 'mobile' | 'landline'): Promise<void>;
  checkSim(iccid: string): Promise<void>;

  // Activation: a quote that collects choices, then an order.
  startActivation(planId: string): Promise<QuoteView>;
  selectSim(quoteId: string, sim: SimChoice, iccid?: string | null): Promise<QuoteView>;
  /** Puts a number from availableNumbers on the quote, or null to have one assigned. */
  selectNumber(quoteId: string, phoneNumber: string | null): Promise<QuoteView>;
  setShipping(quoteId: string, shipping: Shipping): Promise<QuoteView>;
  setCard(quoteId: string, card: CardInput): Promise<{ quote: QuoteView; card: Card }>;
  submitActivation(quoteId: string, idempotencyKey: string): Promise<OrderView>;
  /** Streams order updates (SSE, or polling when SSE isn't available). Returns a stop function. */
  watchOrder(orderId: string, onUpdate: (order: OrderView) => void, onError: (e: SourceError) => void): () => void;
  retryEsim(orderId: string): Promise<void>;
  submitPort(input: PortInput): Promise<void>;

  // Account: usage, balance and payments.
  account(): Promise<AccountSnapshot | null>;
  addFunds(amount: number, card: Card | null, idempotencyKey: string): Promise<void>;
  /** `applied` is true when the source has already credited the balance. */
  redeemVoucher(code: string): Promise<{ amount: number; applied: boolean }>;
  checkPromo(code: string): Promise<PromoView>;
  /** Live API: credits a promo code to the account (once per account). Mock: not supported. */
  applyAccountPromo(code: string): Promise<AppliedPromo>;
  setAutopay(enabled: boolean): Promise<void>;
  resetDemo(): Promise<void>;
}
/** The sign-in prompt for an ended session, in English (translate it at the call site). */
export const sessionEndedMessage = (reason?: string | null) =>
  reason === 'DEMO_SESSION_EXPIRED'
    ? 'Your demo session ended. Sign in again to start a fresh one.'
    : 'Your session ended. Sign in again to continue.';
