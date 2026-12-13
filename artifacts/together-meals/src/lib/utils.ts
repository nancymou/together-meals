import { twMerge } from 'tailwind-merge';

import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNurseReason(reason: string | null | undefined): string {
  if (!reason) return "";
  return reason === "Homeless" ? "Housing-insecure" : reason;
}
