import type { Country } from '@/types';

/** The backend supports existing accounts with at least six characters. */
export const MIN_SIGN_IN_PASSWORD_LENGTH = 6;
/** The approved Create Account and Reset Password guidance asks for eight. */
export const MIN_NEW_PASSWORD_LENGTH = 8;

export function inputPhoneNumber(country: Country, localNumber: string): string {
  const entered = localNumber.trim();
  if (entered.startsWith('+') || entered.startsWith('00')) {
    const international = '+' + entered.replace(/^00/, '').replace(/\D/g, '');
    return international.startsWith(country.dialCode) ? international : '';
  }
  const digits = localNumber.replace(/\D/g, '').replace(/^0+/, '');
  return `${country.dialCode}${digits}`;
}

export function phoneNumberError(country: Country | null, localNumber: string): string {
  if (!country) return 'Choose your country code to continue.';
  if (!localNumber.trim()) return 'Enter your phone number.';
  const phoneNumber = inputPhoneNumber(country, localNumber);
  if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
    return 'Enter a valid phone number for the selected country code.';
  }
  return '';
}

/** Formats a date as the approved DD / MM / YYYY placeholder while accepting pasted ISO dates. */
export function formatDateOfBirthInput(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}[-/]/.test(trimmed)) {
    return trimmed.replace(/\//g, '-').replace(/[^\d-]/g, '').slice(0, 10);
  }
  const digits = trimmed.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Converts DD/MM/YYYY (or YYYY-MM-DD) to the backend's YYYY-MM-DD format. */
export function parseDateOfBirth(value: string): string | null {
  const trimmed = value.trim();
  let year: number;
  let month: number;
  let day: number;
  const local = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (local) {
    day = Number(local[1]);
    month = Number(local[2]);
    year = Number(local[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return null;
  }
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  if (date.getTime() > Date.now()) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function dateOfBirthError(value: string): string {
  if (!value.trim()) return 'Enter your date of birth.';
  if (!parseDateOfBirth(value)) return 'Enter a valid date of birth in DD/MM/YYYY format.';
  return '';
}

export function passwordError(password: string, minimum: number): string {
  if (!password) return 'Enter your password.';
  if (Array.from(password).length < minimum) {
    return `Use a password with at least ${minimum} characters.`;
  }
  return '';
}
