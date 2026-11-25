/**
 * StayNest – Shared Formatting Utilities
 */

/**
 * Format a number into Indian Rupees currency string (e.g. ₹7,500)
 */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format a calendar date string (YYYY-MM-DD or ISO) to Indian locale (e.g. 05 Nov 2026)
 */
export function formatDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return '—';
  try {
    const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(dateStr);
  }
}

/**
 * Format a billing period "YYYY-MM" or (month, year) to a friendly month string (e.g. "Nov 2026")
 */
export function formatBillingPeriod(
  periodOrMonth: string | number,
  year?: number
): string {
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  if (typeof periodOrMonth === 'string' && periodOrMonth.includes('-')) {
    const [y, m] = periodOrMonth.split('-').map(Number);
    const mName = monthNames[m - 1] || `Month ${m}`;
    return `${mName} ${y}`;
  }

  if (typeof periodOrMonth === 'number' && year) {
    const mName = monthNames[periodOrMonth - 1] || `Month ${periodOrMonth}`;
    return `${mName} ${year}`;
  }

  return String(periodOrMonth);
}
