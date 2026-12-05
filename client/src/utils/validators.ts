// client/src/utils/validators.ts

// Client-side checks for quick feedback. The backend (zod) stays the source of truth.
export const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v);

export type FormErrors<T extends string> = Partial<Record<T, string>>;

// Same rules as the backend (the server stays the source of truth)
export const NAME_REGEX = /^\p{L}[\p{L} .'’-]*$/u;
export const NAME_ERROR = "Use letters only (spaces and . ' - allowed). No numbers.";
export const isPersonName = (v: string) => v.trim().length >= 2 && NAME_REGEX.test(v.trim());

// Philippine mobile: the user types 10 digits starting with 9 (the +63 prefix is shown by PhoneField)
export const PH_MOBILE_REGEX = /^9\d{9}$/;
export const PHONE_ERROR = 'Enter 10 digits starting with 9 (e.g. 917 123 4567).';
export const isPhone = (v: string) => PH_MOBILE_REGEX.test(v);
// Keeps digits only; drops a pasted +63 / 63 / leading 0; max 10 digits
export const toPhoneInput = (v: string) => {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('63') && d.length > 10) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
};
export const toPhoneApi = (digits: string) => (digits ? `+63${digits}` : '');

export const SKU_REGEX = /^[a-z0-9][a-z0-9._/ -]*$/i;
export const MAX_MONEY = 10_000_000;
export const MAX_STOCK = 1_000_000;

// Same rules as the backend catalogName (brand, category, company names)
export const CATALOG_NAME_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} .&'’()/,+!-]*$/u;
export const catalogNameError = (v: string, label: string) => {
  const s = v.trim();
  if (!s) return `Enter a ${label} name.`;
  if (s.length < 2) return 'Name must be at least 2 characters.';
  if (!/\p{L}/u.test(s)) return 'Name must include at least one letter, not only numbers.';
  if (!CATALOG_NAME_REGEX.test(s)) return "Use letters, numbers, spaces and . & ' ( ) / , + ! - only.";
  return '';
};