/**
 * Combines class names while filtering out falsy values.
 */
export function cn(
  ...classes: Array<string | undefined | null | false>
): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Formats an ISO timestamp into a concise, deterministic calendar date
 * for the workspace list (e.g. "Dec 12").
 */
export function formatUpdatedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * Formats response counts with locale separators.
 */
export function formatResponseCount(count: number): string {
  return new Intl.NumberFormat("en-US").format(count);
}
