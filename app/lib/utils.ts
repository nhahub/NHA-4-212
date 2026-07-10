import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = "€") {
  return `${currency}${value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatPercent(value: number, decimals = 1) {
  return `${value.toFixed(decimals)}%`;
}

export function riskColor(risk: string) {
  switch (risk?.toUpperCase()) {
    case "LOW": return "text-green-400";
    case "MEDIUM": return "text-yellow-400";
    case "HIGH": return "text-red-400";
    default: return "text-slate-400";
  }
}

export function riskBadgeClass(risk: string) {
  switch (risk?.toUpperCase()) {
    case "LOW": return "badge badge-low";
    case "MEDIUM": return "badge badge-medium";
    case "HIGH": return "badge badge-high";
    default: return "badge";
  }
}
