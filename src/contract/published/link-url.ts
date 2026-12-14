import { z } from 'zod';

/**
 * Addresses that may be published as links (D-010: the phone number is never published, so `tel:` is not
 * allowed). Only `https://` addresses (with a host, no user name or password) and non-empty `mailto:`
 * addresses. No whitespace, control characters or backslashes anywhere. Whether a link is live is not
 * checked here (the pipeline only warns about that).
 */
export function hasForbiddenCharacter(text: string): boolean {
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code <= 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f) || char === '\\')
      return true;
  }
  return false;
}

export function isPublicLinkUrl(url: string): boolean {
  if (url.length === 0 || hasForbiddenCharacter(url)) return false;
  const lower = url.toLowerCase();
  if (lower.startsWith('mailto:')) return url.length > 'mailto:'.length;
  if (!lower.startsWith('https://')) return false;
  const afterScheme = url.slice('https://'.length);
  const authorityEnd = afterScheme.search(/[/?#]/);
  const authority = authorityEnd === -1 ? afterScheme : afterScheme.slice(0, authorityEnd);
  if (authority === '' || authority.includes('@')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname !== '';
  } catch {
    return false;
  }
}

/** A link address in published data: `https://…` or `mailto:…` only. */
export const publicLinkUrlSchema = z.string().refine(isPublicLinkUrl, {
  error: 'A published link is an https:// address or a mailto: address, nothing else.',
});
