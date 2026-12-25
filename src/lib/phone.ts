export const PHONE_LENGTH = 11;

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "").slice(0, PHONE_LENGTH);
}

export function requiredPhone(value: string) {
  const phone = digitsOnly(value);
  if (phone.length !== PHONE_LENGTH) {
    throw new Error("Phone must be 11 digits.");
  }
  return phone;
}

export function optionalPhone(value: string | null | undefined) {
  const phone = digitsOnly(value ?? "");
  if (!phone) return null;
  if (phone.length !== PHONE_LENGTH) {
    throw new Error("Phone must be 11 digits.");
  }
  return phone;
}
