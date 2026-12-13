/**
 * Reliable browser interaction helpers for clipboard, file downloads,
 * external WhatsApp/mailto links with popup-block fallbacks, and Web Share.
 */

export async function copyTextReliable(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Clipboard API can be blocked inside sandboxed iframes; fall back below.
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadBlobFile(content: string, filename: string, mimeType: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function openExternalSafe(url: string): { opened: boolean; url: string } {
  if (typeof window === 'undefined') return { opened: false, url };
  try {
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (!popup || popup.closed || typeof popup.closed === 'undefined') {
      return { opened: false, url };
    }
    return { opened: true, url };
  } catch {
    return { opened: false, url };
  }
}

export async function shareBriefSafe(params: {
  title: string;
  text: string;
  url: string;
}): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: params.title,
        text: params.text,
        url: params.url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy
    }
  }

  const copied = await copyTextReliable(params.url);
  return copied ? 'copied' : 'failed';
}

export function truncateForWhatsApp(message: string, maxLength = 1480): {
  text: string;
  truncated: boolean;
} {
  const clean = message.trim();
  if (clean.length <= maxLength) {
    return { text: clean, truncated: false };
  }
  const suffix = '\n\n[Truncated for WhatsApp — full brief available in BriefReady]';
  const budget = Math.max(100, maxLength - suffix.length);
  let slice = clean.slice(0, budget);
  const lastBreak = Math.max(slice.lastIndexOf('\n'), slice.lastIndexOf(' '));
  if (lastBreak > budget * 0.7) {
    slice = slice.slice(0, lastBreak);
  }
  return {
    text: `${slice.trimEnd()}${suffix}`,
    truncated: true,
  };
}

export function validateWhatsAppPhone(raw: string): {
  valid: boolean;
  digits: string;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, digits: '', error: null };
  }
  if (/[^0-9+\s().-]/.test(trimmed)) {
    return {
      valid: false,
      digits: '',
      error: 'Phone number can only include digits, +, spaces, hyphens, or parentheses.',
    };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return {
      valid: false,
      digits: '',
      error: 'Enter 7–15 digits including country code (or leave blank).',
    };
  }
  return { valid: true, digits, error: null };
}

export function buildWhatsAppUrl(message: string, phoneRaw = ''): {
  url: string;
  truncated: boolean;
  phoneValid: boolean;
  phoneError: string | null;
} {
  const phoneCheck = validateWhatsAppPhone(phoneRaw);
  const { text, truncated } = truncateForWhatsApp(message, 1480);
  const encoded = encodeURIComponent(text);
  const url = phoneCheck.digits
    ? `https://wa.me/${phoneCheck.digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;

  return {
    url,
    truncated,
    phoneValid: phoneCheck.valid,
    phoneError: phoneCheck.error,
  };
}

export function validateOptionalEmail(raw: string): {
  valid: boolean;
  email: string;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, email: '', error: null };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      valid: false,
      email: '',
      error: 'Enter a valid email address (or leave blank).',
    };
  }
  return { valid: true, email: trimmed, error: null };
}

export function buildMailtoUrl(subject: string, body: string, toRaw = ''): {
  url: string;
  emailValid: boolean;
  emailError: string | null;
} {
  const emailCheck = validateOptionalEmail(toRaw);
  const normalizedBody = body.replace(/\r?\n/g, '\r\n');
  const recipient = emailCheck.valid ? emailCheck.email : '';
  const url = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(normalizedBody)}`;

  return {
    url,
    emailValid: emailCheck.valid,
    emailError: emailCheck.error,
  };
}
