/**
 * Shared TypeScript API response and domain contracts mirroring backend /api/v1 envelopes.
 */

export type UserRole = 'attendee' | 'organiser' | 'admin';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type ReservationStatus = 'confirmed' | 'cancelled' | 'checked_in';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface SafeUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface OrganiserProfile {
  id: number;
  userId: number;
  organisationName: string;
  bio: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicOrganiser {
  userId: number;
  fullName: string;
  organisationName: string;
  bio: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  logoUrl: string | null;
  publishedEventsCount: number;
  createdAt: string;
}

export interface AuthPayload {
  user: SafeUser;
  organiserProfile: OrganiserProfile | null;
  token: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  publishedEventCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventCategoryTag {
  id: number;
  name: string;
  slug: string;
}

export interface EventOrganiserSummary {
  id: number;
  fullName: string;
  organisationName: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
}

export interface TicketType {
  id: number;
  eventId: number;
  name: string;
  description: string | null;
  price: number;
  totalQuantity: number;
  availableQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventSummary {
  id: number;
  organiserId: number;
  title: string;
  slug: string;
  description: string;
  venueName: string;
  venueAddress: string;
  city: string;
  startTime: string;
  endTime: string;
  bannerImageUrl: string | null;
  status: EventStatus;
  effectiveStatus: EventStatus;
  createdAt: string;
  updatedAt: string;
  organiser: EventOrganiserSummary;
  categories: EventCategoryTag[];
  pricing: {
    minPrice: number | null;
    maxPrice: number | null;
    totalCapacity: number;
    totalAvailable: number;
    tierCount: number;
  };
}

export interface ManagedEvent extends EventSummary {
  sales: {
    confirmedReservations: number;
    checkedInReservations: number;
    ticketsSold: number;
    totalRevenue: number;
  };
}

export interface EventDetail extends Omit<EventSummary, 'pricing'> {
  ticketTypes: TicketType[];
}

export interface Reservation {
  id: number;
  bookingReference: string;
  userId: number;
  eventId: number;
  ticketTypeId: number;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: ReservationStatus;
  cancelledAt: string | null;
  checkedInAt: string | null;
  createdAt: string;
  updatedAt: string;
  attendee: {
    id: number;
    fullName: string;
    email: string;
  };
  event: {
    id: number;
    organiserId: number;
    title: string;
    slug: string;
    venueName: string;
    city: string;
    startTime: string;
    endTime: string;
    bannerImageUrl: string | null;
    status: EventStatus;
    effectiveStatus: EventStatus;
  };
  ticketType: {
    id: number;
    name: string;
    price: number;
  };
}

export interface EventReservationsSummary {
  totalReservations: number;
  confirmedCount: number;
  checkedInCount: number;
  cancelledCount: number;
  ticketsSold: number;
  totalRevenue: number;
}

export interface AdminOverviewMetrics {
  users: {
    total: number;
    attendees: number;
    organisers: number;
    admins: number;
  };
  events: {
    total: number;
    draft: number;
    publishedUpcoming: number;
    completed: number;
    cancelled: number;
  };
  reservations: {
    total: number;
    confirmed: number;
    checkedIn: number;
    cancelled: number;
    ticketsSold: number;
    grossRevenue: number;
  };
  categoriesTotal: number;
}
