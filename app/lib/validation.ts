export function isValidEthiopianPhone(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s-]/g, "");
  return /^(?:\+251\d{9}|09\d{8})$/.test(cleaned);
}

export function isValidGmail(email: string): boolean {
  return /^[^\s@]+@gmail\.com$/i.test(email.trim());
}

export function isValidFullName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 2) return false;
  return words.every((word) => /^[\p{L}]{2,}$/u.test(word));
}