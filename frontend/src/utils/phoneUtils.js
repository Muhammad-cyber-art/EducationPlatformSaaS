/**
 * Normalizes a phone number into a formatted display string and an E.164-friendly `tel:` href
 * for reliable tap-to-call behavior across iOS and Android devices.
 */
export const formatPhoneForDisplayAndTel = (rawPhone) => {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits || /^0+$/.test(digits) || digits.length < 7) {
    return { display: rawPhone || "---", href: null };
  }

  let telHref = `+${digits}`;
  let localNine = digits.slice(-9);

  if (digits.length === 9) {
    telHref = `+998${digits}`;
    localNine = digits;
  } else if (digits.length === 12 && digits.startsWith("998")) {
    telHref = `+${digits}`;
    localNine = digits.slice(3);
  }

  const display =
    localNine.length === 9
      ? `${localNine.slice(0, 2)} ${localNine.slice(2, 5)} ${localNine.slice(5, 7)} ${localNine.slice(7, 9)}`
      : digits;

  return { display, href: `tel:${telHref}` };
};
