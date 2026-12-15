import { onlyDigits } from './format';

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/** North American number: 10 digits, area code and exchange can't start with 0 or 1. */
export function phoneError(raw: string): string | null {
  const d = onlyDigits(raw);
  if (d.length === 0) return 'Enter a phone number';
  if (d.length !== 10) return 'Phone numbers have 10 digits';
  if (/^[01]/.test(d)) return "Area codes can't start with 0 or 1";
  if (/^\d{3}[01]/.test(d)) return 'That exchange (digits 4–6) is not valid';
  if (/^(\d)\1{9}$/.test(d)) return "That doesn't look like a real number";
  return null;
}

export function luhn(num: string) {
  const d = onlyDigits(num);
  let sum = 0;
  let dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = Number(d[i]);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return d.length >= 12 && sum % 10 === 0;
}

export function cardBrand(num: string) {
  const d = onlyDigits(num);
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^3[47]/.test(d)) return 'Amex';
  return 'Card';
}

export function expiryError(mmYY: string): string | null {
  const d = onlyDigits(mmYY);
  if (d.length !== 4) return 'Use MM/YY';
  const m = Number(d.slice(0, 2));
  const y = 2000 + Number(d.slice(2));
  if (m < 1 || m > 12) return 'Month must be 01–12';
  const now = new Date();
  if (y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth() + 1)) return 'This card has expired';
  return null;
}

/** SIM card ICCID: starts with 89, 19 or 20 digits. */
export function iccidError(raw: string): string | null {
  const d = onlyDigits(raw);
  if (!d) return 'Enter the SIM card number';
  if (!d.startsWith('89')) return 'SIM numbers start with 89';
  if (d.length < 19 || d.length > 20) return 'SIM numbers have 19 or 20 digits';
  return null;
}

export const SAMPLE_ICCID = '8901260123456789011';
export const TEST_CARD = '4242 4242 4242 4242';
