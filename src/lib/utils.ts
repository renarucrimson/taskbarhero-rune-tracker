import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCompactNumber(number: number) {
  if (number >= 1e9)
    return (number / 1e9).toFixed(1).replace(/\.0$/, "") + "b";
  if (number >= 1e6)
    return (number / 1e6).toFixed(1).replace(/\.0$/, "") + "m";
  if (number >= 1e3)
    return (number / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  return number.toString();
}
