const SAFE_RASTER_DATA_IMAGE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Validates user-supplied image URLs before rendering them in <img src>.
 * Blocks javascript:, data:text/html, data:image/svg+xml, and other unsafe schemes.
 */
export function sanitizeImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (SAFE_RASTER_DATA_IMAGE.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('/assets/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Builds a clean tel: href from a user-editable phone number.
 */
export function buildTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : '#reservation';
}

/**
 * Builds a safe WhatsApp link from a phone number.
 */
export function buildWhatsAppHref(whatsapp: string): string | null {
  const digits = whatsapp.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}`;
}
