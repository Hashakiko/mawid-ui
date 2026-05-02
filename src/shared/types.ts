export interface Business {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string | null;
  email: string | null;
  phone: string | null;
  landline: string | null;
  logoUrl: string | null;
  address: string | null;
  googleMapsUrl: string | null;
  instagramHandle: string | null;
  facebookName: string | null;
  tiktokPage: string | null;
  governorate: string | null;
  district: string | null;
  type:
    | "SALON"
    | "BARBERSHOP"
    | "CLINIC"
    | "DENTAL"
    | "PHYSIOTHERAPY"
    | "NUTRITION_CLINIC"
    | "TATTOO_STUDIO"
    | "TUTORING_CENTER"
    | "NAIL_STUDIO"
    | "SPA"
    | "OTHER";
  isOpen: boolean;
  closedBookingMessageAr: string | null;
  bufferMinutes: number;
  advanceDays: number;
  lbpRate: number;
  tier: "SOLO" | "SALON" | "CLINIC" | "CHAIN";
  trialEndsAt: string | null;
  nextBillingAt: string | null;
  setupCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkingHours {
  id: string;
  businessId: string;
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface Staff {
  id: string;
  businessId: string;
  nameAr: string;
  nameEn: string | null;
  phone: string | null;
  photoUrl: string | null;
  isActive: boolean;
  useBusinessHours: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StaffWorkingHours {
  id: string;
  staffId: string;
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface Service {
  id: string;
  businessId: string;
  nameAr: string;
  nameEn: string | null;
  durationMins: number;
  priceUsd: string;
  depositUsd: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface StaffService {
  staffId: string;
  serviceId: string;
}

export interface Client {
  id: string;
  businessId: string;
  nameAr: string;
  phone: string;
  notes: string | null;
  noShowCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  businessId: string;
  clientId: string;
  serviceId: string;
  staffId: string;
  startsAt: string;
  endsAt: string;
  status: "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELLED";
  source: "ONLINE" | "WALK_IN";
  notes: string | null;
  cancelToken: string;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  bookingId: string;
  type: "CONFIRMATION" | "REMINDER_24H" | "REMINDER_2H" | "CANCELLATION" | "RESCHEDULE";
  scheduledAt: string;
  sentAt: string | null;
  status: "PENDING" | "SENT" | "FAILED" | "SKIPPED";
  waMessageId: string | null;
}

export interface BlockedSlot {
  id: string;
  businessId: string;
  staffId: string | null;
  startsAt: string;
  endsAt: string;
  note: string | null;
  createdAt: string;
}

export interface OtpCode {
  id: string;
  businessId: string | null;
  email: string;
  code: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export interface BusinessPublic {
  id: string;
  slug: string;
  phone: string | null;
  landline: string | null;
  nameAr: string;
  nameEn: string | null;
  logoUrl: string | null;
  address: string | null;
  googleMapsUrl: string | null;
  instagramHandle: string | null;
  facebookName: string | null;
  tiktokPage: string | null;
  governorate: string | null;
  district: string | null;
  type: Business["type"];
  isOpen: boolean;
  closedBookingMessageAr: string | null;
  bufferMinutes: number;
  advanceDays: number;
  lbpRate: number;
}

export interface AuthenticatedBusiness extends BusinessPublic {
  email: string | null;
  nameAr: string;
  nameEn: string | null;
  address: string | null;
  googleMapsUrl: string | null;
  instagramHandle: string | null;
  governorate: string | null;
  district: string | null;
  logoUrl: string | null;
  tier: Business["tier"];
  trialEndsAt: string | null;
  nextBillingAt: string | null;
  setupCompletedAt: string | null;
}

export interface AuthEmailSendInput {
  email: string;
}

export interface AuthEmailVerifyInput {
  email: string;
  code: string;
}

export interface AuthEmailSendResult {
  sent: true;
  code?: string;
}

export interface AuthVerifyResult {
  token: string;
  business: AuthenticatedBusiness;
}

export interface BusinessProfileResponse {
  business: Business;
}

export interface WorkingHoursPayload {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface WorkingHoursResponse {
  workingHours: WorkingHours[];
}

export interface StaffWorkingHoursResponse {
  workingHours: StaffWorkingHours[];
}

export interface UpdateBusinessInput {
  phone?: string;
  landline?: string;
  nameAr?: string;
  nameEn?: string;
  type?: Business["type"];
  governorate?: string;
  district?: string;
  address?: string;
  googleMapsUrl?: string;
  instagramHandle?: string;
  facebookName?: string;
  tiktokPage?: string;
  logoUrl?: string;
  isOpen?: boolean;
  closedBookingMessageAr?: string;
  bufferMinutes?: number;
  advanceDays?: number;
  lbpRate?: number;
  completeSetup?: boolean;
}

export interface BusinessUsageSummary {
  messagesSentThisMonth: number;
  monthStart: string;
  monthEnd: string;
}

export interface BusinessSettingsResponse {
  business: Business;
  workingHours: WorkingHours[];
  usage: BusinessUsageSummary;
}

export interface UpdateWorkingHoursInput {
  workingHours: WorkingHoursPayload[];
}

export interface UploadBusinessLogoResult {
  logoUrl: string;
}

export interface ServicePublic {
  id: string;
  businessId?: string;
  nameAr: string;
  nameEn: string | null;
  durationMins: number;
  priceUsd: string;
  depositUsd: string | null;
  sortOrder: number;
}

export interface StaffPublic {
  id: string;
  businessId?: string;
  nameAr: string;
  nameEn: string | null;
  phone: string | null;
  photoUrl: string | null;
  useBusinessHours: boolean;
  services: ServicePublic[];
}

export interface PublicStaffOption extends StaffPublic {
  isActive: boolean;
}

export interface BookingWithRelations extends Booking {
  business: BusinessPublic;
  client: Client;
  service: ServicePublic;
  staff: StaffPublic;
  reminders: Reminder[];
}

export interface ClientWithBookings extends Client {
  bookings: BookingWithRelations[];
}

export interface ClientListItem extends Client {
  totalVisits: number;
  completedVisits: number;
  cancelledVisits: number;
  lastVisitAt: string | null;
  lastBookingStatus: Booking["status"] | null;
}

export interface ClientProfileBooking {
  id: string;
  startsAt: string;
  endsAt: string;
  status: Booking["status"];
  source: Booking["source"];
  notes: string | null;
  service: ServicePublic;
  staff: Pick<StaffPublic, "id" | "nameAr" | "nameEn" | "photoUrl">;
}

export interface ClientProfile extends Client {
  totalVisits: number;
  completedVisits: number;
  cancelledVisits: number;
  confirmedVisits: number;
  lastVisitAt: string | null;
  visits: ClientProfileBooking[];
}

export interface ClientListResponse {
  clients: ClientListItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface ClientProfileResponse {
  client: ClientProfile;
}

export interface UpdateClientNotesInput {
  notes?: string;
}

export interface UpdateClientNotesResult {
  client: Pick<Client, "id" | "notes" | "updatedAt">;
}

export interface SlotAvailability {
  staffId: string;
  serviceId: string;
  startsAt: string;
  endsAt: string;
  available: boolean;
}

export interface AvailableSlot {
  staffId: string;
  serviceId: string;
  startsAt: string;
  endsAt: string;
}

export interface PublicBusinessResponse {
  business: BusinessPublic;
}

export interface PublicServicesResponse {
  services: ServicePublic[];
}

export interface PublicStaffResponse {
  staff: PublicStaffOption[];
}

export interface PublicSlotsResponse {
  slots: AvailableSlot[];
}

export interface BookingSummary {
  id: string;
  cancelToken: string;
  startsAt: string;
  endsAt: string;
  status: Booking["status"];
  business: BusinessPublic;
  client: Pick<Client, "id" | "nameAr" | "phone">;
  service: ServicePublic;
  staff: StaffPublic;
}

export interface OwnerCalendarBooking {
  id: string;
  businessId: string;
  clientId: string;
  serviceId: string;
  staffId: string;
  startsAt: string;
  endsAt: string;
  status: Booking["status"];
  source: Booking["source"];
  notes: string | null;
  cancelToken: string;
  createdAt: string;
  updatedAt: string;
  client: Pick<Client, "id" | "nameAr" | "phone" | "notes" | "noShowCount">;
  service: ServicePublic;
  staff: StaffPublic;
}

export interface OwnerCalendarBlockedSlot {
  id: string;
  businessId: string;
  staffId: string | null;
  startsAt: string;
  endsAt: string;
  note: string | null;
  createdAt: string;
  staff: Pick<StaffPublic, "id" | "nameAr" | "nameEn" | "photoUrl"> | null;
}

export interface OwnerCalendarDay {
  date: string;
  bookings: OwnerCalendarBooking[];
  blockedSlots: OwnerCalendarBlockedSlot[];
}

export interface OwnerCalendarResponse {
  days: OwnerCalendarDay[];
}

export interface AnalyticsTodaySummary {
  appointmentsCount: number;
  revenueUsd: string;
}

export interface AnalyticsRevenuePoint {
  date: string;
  dayOfWeek: number;
  revenueUsd: string;
}

export interface AnalyticsTopService {
  serviceId: string;
  nameAr: string;
  nameEn: string | null;
  bookingsCount: number;
  revenueUsd: string;
}

export interface AnalyticsNoShowRate {
  percentage: number;
  noShowCount: number;
  totalConsidered: number;
}

export interface AnalyticsHeatmapCell {
  dayOfWeek: number;
  hour: number;
  count: number;
}

export interface AnalyticsBusiestHours {
  hourRangeStart: number;
  hourRangeEnd: number;
  cells: AnalyticsHeatmapCell[];
}

export interface AnalyticsDashboardResponse {
  today: AnalyticsTodaySummary;
  weekRevenue: AnalyticsRevenuePoint[];
  topServices: AnalyticsTopService[];
  noShowRate: AnalyticsNoShowRate;
  busiestHours: AnalyticsBusiestHours;
}

export interface CreateBookingResult {
  booking: BookingSummary;
  confirmationSent: boolean;
}

export interface CancelBookingResult {
  booking: BookingSummary;
}

export interface WalkInBookingResult {
  booking: OwnerCalendarBooking;
  confirmationSent: boolean;
}

export interface BookingStatusUpdateResult {
  booking: OwnerCalendarBooking;
}

export interface RescheduleBookingResult {
  booking: OwnerCalendarBooking;
  notificationSent: boolean;
}

export interface BlockedSlotResponse {
  blockedSlot: OwnerCalendarBlockedSlot;
}

export interface DeleteBlockedSlotResult {
  blockedSlotId: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiError;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface CreateBookingInput {
  clientNameAr: string;
  clientPhone: string;
  serviceId: string;
  staffId: string;
  startsAt: string;
  notes?: string;
}

export interface CreateWalkInBookingInput extends CreateBookingInput {}

export interface UpdateBookingStatusInput {
  status: "COMPLETED" | "NO_SHOW" | "CANCELLED";
}

export interface RescheduleBookingInput {
  startsAt: string;
}

export interface CreateBlockedSlotInput {
  staffId?: string | null;
  startsAt: string;
  endsAt: string;
  note?: string;
}

export interface CreateServiceInput {
  nameAr: string;
  nameEn?: string;
  durationMins: number;
  priceUsd: string;
  depositUsd?: string;
  sortOrder?: number;
  isActive?: boolean;
  staffIds?: string[];
}

export interface CreateStaffInput {
  nameAr: string;
  nameEn?: string;
  phone?: string;
  photoUrl?: string;
  useBusinessHours?: boolean;
  isActive?: boolean;
  serviceIds?: string[];
  workingHours?: WorkingHoursPayload[];
}

export interface UpdateServiceInput {
  nameAr?: string;
  nameEn?: string;
  durationMins?: number;
  priceUsd?: string;
  depositUsd?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  staffIds?: string[];
}

export interface UpdateServicesOrderInput {
  orderedIds: string[];
}

export interface UpdateStaffInput {
  nameAr?: string;
  nameEn?: string;
  phone?: string;
  photoUrl?: string;
  useBusinessHours?: boolean;
  isActive?: boolean;
  serviceIds?: string[];
  workingHours?: WorkingHoursPayload[];
}

export interface AssignStaffServicesInput {
  serviceIds: string[];
}

export interface ServiceListItem extends Service {
  assignedStaffIds: string[];
}

export interface StaffListItem extends Staff {
  serviceIds: string[];
  workingHours: StaffWorkingHours[];
}

export interface ServicesResponse {
  services: ServiceListItem[];
}

export interface ServiceResponse {
  service: ServiceListItem;
}

export interface StaffResponse {
  staff: StaffListItem;
}

export interface StaffListResponse {
  staff: StaffListItem[];
}
