import type { AuthenticatedBusiness, Business } from "@mawid/shared";

export const mapBusinessToAuthenticatedBusiness = (business: Business): AuthenticatedBusiness => ({
  id: business.id,
  slug: business.slug,
  email: business.email,
  phone: business.phone,
  landline: business.landline,
  nameAr: business.nameAr,
  nameEn: business.nameEn,
  logoUrl: business.logoUrl,
  address: business.address,
  googleMapsUrl: business.googleMapsUrl,
  instagramHandle: business.instagramHandle,
  facebookName: business.facebookName,
  tiktokPage: business.tiktokPage,
  governorate: business.governorate,
  district: business.district,
  type: business.type,
  isOpen: business.isOpen,
  closedBookingMessageAr: business.closedBookingMessageAr,
  bufferMinutes: business.bufferMinutes,
  advanceDays: business.advanceDays,
  lbpRate: business.lbpRate,
  tier: business.tier,
  trialEndsAt: business.trialEndsAt,
  nextBillingAt: business.nextBillingAt,
  setupCompletedAt: business.setupCompletedAt
});

export const isBusinessSetupComplete = (business: AuthenticatedBusiness | null): boolean =>
  Boolean(business?.setupCompletedAt);

export const getDashboardEntryPath = (business: AuthenticatedBusiness | null): string =>
  isBusinessSetupComplete(business) ? "/dashboard/home" : "/dashboard/setup";
