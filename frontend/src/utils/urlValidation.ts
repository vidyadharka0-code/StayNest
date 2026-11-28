/**
 * Validates whether an action URL is a safe internal StayNest route.
 * Prevents open redirect attacks, javascript: URLs, and protocol-relative links.
 */
export function isSafeInternalUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;

  const trimmed = url.trim();

  // Must begin with a single slash
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return false;
  }

  // Reject protocol, javascript, or data schemes
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('javascript:') ||
    lower.includes('data:') ||
    lower.includes('vbscript:') ||
    lower.includes('http:') ||
    lower.includes('https:') ||
    lower.includes('\\')
  ) {
    return false;
  }

  // Safe internal path prefixes
  const validPrefixes = [
    '/complaints',
    '/announcements',
    '/member/announcements',
    '/notifications',
    '/rent',
    '/payments',
    '/members',
    '/rooms',
    '/floors',
  ];

  return validPrefixes.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`) || trimmed.startsWith(`${prefix}?`)
  );
}
