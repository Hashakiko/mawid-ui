export const LEBANON_COUNTRY_CODE = "961";
export const DEFAULT_LBP_RATE = 89500;
export const MAX_ADVANCE_DAYS = 30;
export const OTP_EXPIRY_MINUTES = 10;
export const JWT_EXPIRY = "24h";
export const BUSINESS_TYPES = [
  "SALON",
  "BARBERSHOP",
  "CLINIC",
  "DENTAL",
  "PHYSIOTHERAPY",
  "NUTRITION_CLINIC",
  "TATTOO_STUDIO",
  "TUTORING_CENTER",
  "NAIL_STUDIO",
  "SPA",
  "OTHER"
] as const;
export const LEBANON_GOVERNORATES = [
  "BEIRUT",
  "MOUNT_LEBANON",
  "NORTH",
  "AKKAR",
  "BEKAA",
  "BAALBEK_HERMEL",
  "SOUTH",
  "NABATIEH"
] as const;
export const DEFAULT_WORKING_HOURS = [
  { dayOfWeek: 0, isOpen: true, openTime: "09:00", closeTime: "18:00" },
  { dayOfWeek: 1, isOpen: true, openTime: "09:00", closeTime: "18:00" },
  { dayOfWeek: 2, isOpen: true, openTime: "09:00", closeTime: "18:00" },
  { dayOfWeek: 3, isOpen: true, openTime: "09:00", closeTime: "18:00" },
  { dayOfWeek: 4, isOpen: true, openTime: "09:00", closeTime: "18:00" },
  { dayOfWeek: 5, isOpen: true, openTime: "09:00", closeTime: "18:00" },
  { dayOfWeek: 6, isOpen: false, openTime: "10:00", closeTime: "16:00" }
] as const;
export const REMINDER_INTERVALS = {
  HOURS_24: 24,
  HOURS_2: 2
} as const;
