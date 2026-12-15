/**
 * A pretend backend. Every call waits a little so loading states are real,
 * and a few inputs fail on purpose so error states can be demoed.
 */
import { AREA_CODES } from '@/data/catalog';
import { onlyDigits } from './format';

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (base: number) => base + Math.round(Math.random() * base * 0.5);

export class ApiError extends Error {}

export async function signIn(email: string) {
  await wait(jitter(700));
  const name = email.split('@')[0].replace(/[._-]+/g, ' ');
  return { name: name.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Nimbus member' };
}

export async function sendOtp() {
  await wait(jitter(600));
  return { sentTo: '•••• •••• 0199' };
}

export async function verifyOtp(code: string) {
  await wait(jitter(700));
  if (onlyDigits(code).length !== 6) throw new ApiError('Enter all 6 digits');
  return true;
}

export async function suggestNumbers(areaCode: string) {
  await wait(jitter(500));
  const ac = AREA_CODES.includes(areaCode) ? areaCode : AREA_CODES[0];
  return Array.from({ length: 4 }, () => {
    const ex = 200 + Math.floor(Math.random() * 700);
    const line = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    return `${ac}${ex}${line}`;
  });
}

/** Numbers ending in 0000 are "not eligible" so the error path can be shown. */
export async function checkPortEligibility(number: string) {
  await wait(jitter(900));
  const d = onlyDigits(number);
  if (d.endsWith('0000')) throw new ApiError('This number is not eligible for transfer. Try another one.');
  return { eligible: true };
}

/** Card numbers ending in 0002 decline, like a real test card. */
export async function chargeCard(cardNumber: string, amount: number) {
  await wait(jitter(900));
  if (onlyDigits(cardNumber).endsWith('0002')) throw new ApiError('Your card was declined. Try the test card.');
  return { ref: `TX-${Date.now().toString(36).toUpperCase()}`, amount };
}

const VOUCHERS: Record<string, number> = { '1111222233334444': 25, '5555666677778888': 50 };
export async function redeemVoucher(pin: string) {
  await wait(jitter(800));
  const d = onlyDigits(pin);
  if (d.length !== 16) throw new ApiError('Voucher PINs have 16 digits');
  return { amount: VOUCHERS[d] ?? 20 };
}

export type Promo = { code: string; label: string; kind: 'percent' | 'credit'; value: number };
const PROMOS: Record<string, Promo> = {
  CLOUD9: { code: 'CLOUD9', label: '$9 account credit', kind: 'credit', value: 9 },
  WELCOME10: { code: 'WELCOME10', label: '10% off your next renewal', kind: 'percent', value: 10 },
  SKYHIGH: { code: 'SKYHIGH', label: '20% off add-ons', kind: 'percent', value: 20 },
};
export const PROMO_HINT = 'CLOUD9, WELCOME10 or SKYHIGH';

export async function validatePromo(code: string) {
  await wait(jitter(700));
  const promo = PROMOS[code.trim().toUpperCase()];
  if (!promo) throw new ApiError('That code is not valid or has expired');
  return promo;
}

let esimChecks = 0;
/** The first status check says "not installed yet"; the retry succeeds. */
export async function checkEsimStatus(reset = false) {
  if (reset) esimChecks = 0;
  await wait(jitter(1100));
  esimChecks += 1;
  return esimChecks >= 2 ? 'activated' : 'pending';
}

export async function placeOrder() {
  await wait(jitter(1200));
  return { orderId: `NB-${Math.floor(100000 + Math.random() * 899999)}` };
}

export async function generic(ms = 700) {
  await wait(jitter(ms));
}
