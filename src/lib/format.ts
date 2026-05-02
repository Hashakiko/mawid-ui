export const formatUsd = (value: string, locale: string): string =>
  new Intl.NumberFormat(locale === "ar" ? "ar-LB" : "en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(value));

export const formatLbpFromUsd = (value: string, lbpRate: number, locale: string): string =>
  new Intl.NumberFormat(locale === "ar" ? "ar-LB" : "en-LB", {
    style: "currency",
    currency: "LBP",
    maximumFractionDigits: 0
  }).format(Number(value) * lbpRate);
