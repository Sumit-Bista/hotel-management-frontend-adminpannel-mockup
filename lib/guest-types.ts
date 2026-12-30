import type { MealPlan } from "./types";

export type GuestLocale = "en" | "ne" | "hi";

export type DietaryTag = "Veg" | "Vegan" | "Halal" | "Gluten-Free";
export type SpiceLevel = "Mild" | "Medium" | "Spicy";

export interface GuestCompanion {
  id: string;
  fullName: string;
  nationality: string;
  dob: string;
  relation: string;
}

export interface GuestCheckInDetails {
  bookingId: string;
  dob: string;
  etaTime: string;
  flightNumber: string;
  bedSetup: "King" | "Twin" | "Extra Bed";
  pillowPref: "Soft Feather" | "Firm Memory" | "Hypoallergenic";
  specialOccasion: "None" | "Honeymoon" | "Birthday" | "Anniversary";
  companions: GuestCompanion[];
  policyAccepted: boolean;
  signatureDataUrl: string;
  upsellsSelected: string[];
  submittedAt?: string;
  reviewed?: boolean;
}

export interface GuestMenuEnrichment {
  menuItemId: string;
  description: string;
  dietary: DietaryTag[];
  spiceAvailable: boolean;
  modifiers: string[];
  inStock: boolean;
  includedInPlans: MealPlan[];
  prepMins: number;
  tagColor: "emerald" | "amber" | "slate" | "rose";
  iconKind: "plate" | "bowl" | "cup" | "glass" | "cake";
}

export interface GuestFacilityBooking {
  id: string;
  bookingId?: string;
  guestName?: string;
  roomNumber?: string;
  facilityType:
    | "Restaurant Table"
    | "Spa Treatment"
    | "Gym Slot"
    | "Pool Cabana"
    | "Meeting Room"
    | "Egg Collection"
    | "Farm Tour"
    | "Animal Interaction"
    | "Organic Garden Walk"
    | "Nature Walk"
    | "Yoga & Wellness"
    | "Farm Workshop"
    | "Village Visit"
    | "Party Area"
    | "Garden Wedding"
    | "Conference";
  title: string;
  date: string;
  timeSlot: string;
  guests: number;
  providerOrNote: string;
  feeNpr?: number;
  status: "Pending" | "Accepted" | "Rejected" | "Requested" | "Confirmed" | "Completed";
}

export interface GuestAmenityRequest {
  id: string;
  bookingId: string;
  roomNumber: string;
  itemsSummary: string;
  preferredSlot: string;
  turnDown: boolean;
  status: "Received" | "Assigned" | "Completed";
  createdAt: string;
}

export interface GuestLaundryRequest {
  id: string;
  bookingId: string;
  roomNumber: string;
  items: Array<{ name: string; qty: number; unitRateNpr: number }>;
  speed: "Standard (24h)" | "Express (6h +50%)";
  pickupTime: string;
  totalNpr: number;
  status: "Pickup Scheduled" | "Washing" | "Returned";
  createdAt: string;
}

export interface GuestConciergeRequest {
  id: string;
  bookingId: string;
  roomNumber: string;
  kind: "Wake-Up Call" | "Luggage Pickup" | "Buggy" | "Taxi / Shuttle";
  scheduledFor: string;
  detail: string;
  status: "Confirmed" | "Dispatched" | "Completed";
}

export interface GuestExtensionRequest {
  id: string;
  bookingId: string;
  option: "Late Check-Out (14:00)" | "Late Check-Out (17:00)" | "+1 Extra Night" | "+2 Extra Nights";
  estimatedCostNpr: number;
  status: "Pending Approval" | "Approved" | "Declined";
  requestedAt: string;
}

export interface GuestChatMessage {
  id: string;
  sender: "guest" | "desk";
  senderName: string;
  text: string;
  time: string;
}

export interface GuestTravelInquiry {
  id: string;
  bookingId: string;
  service: string;
  travelDate: string;
  pax: number;
  notes: string;
  quoteNote?: string;
  status: "Requested" | "Quoted" | "Confirmed" | "Declined";
}

export interface GuestFeedbackEntry {
  id: string;
  bookingId: string;
  rating: number;
  comment: string;
  dutyManagerAlerted: boolean;
  resolved?: boolean;
  resolvedNote?: string;
  createdAt: string;
}

export interface GuestLostFoundClaim {
  id: string;
  bookingId: string;
  itemDescription: string;
  lastSeenLocation: string;
  photoName: string;
  deliveryPreference: "Hold at Front Desk" | "Courier Shipping";
  courierAddress: string;
  status: "Logged" | "Found & Stored" | "Shipped" | "Returned";
  createdAt: string;
}

export interface LandingPageExperienceItem {
  name: string;
  rateNpr: number;
  unit: string;
  amountNpr: number;
}

export interface GuestRoomRequest {
  id: string;
  bookingId?: string;
  createdBookingId?: string;
  bookingAs?: "individual" | "organization";
  guestName: string;
  phone?: string;
  email?: string;
  nationality?: string;
  currentRoomNumber?: string;
  requestedRoomNumber: string;
  requestedRoomName?: string;
  roomCategory?: string;
  checkInDate?: string;
  checkOutDate?: string;
  adults?: number;
  idType?: "Citizenship" | "Driver's License" | "Passport";
  idNumber?: string;
  idPhotoFrontName?: string;
  idPhotoFrontUrl?: string;
  idPhotoBackName?: string;
  idPhotoBackUrl?: string;
  selectedExperiences?: LandingPageExperienceItem[];
  roomRateNpr?: number;
  experiencesTotalNpr?: number;
  estimatedTotalNpr?: number;
  requestType: "New Booking" | "Room Switch" | "Upgrade" | "Extra Room";
  notes: string;
  status: "Pending" | "Accepted" | "Rejected" | "Approved" | "Declined";
  createdAt: string;
  reviewedAt?: string;
}

export interface GuestPaymentSubmission {
  id: string;
  bookingId: string;
  guestName: string;
  roomNumber: string;
  amountNpr: number;
  tipNpr: number;
  paymentMethod: string;
  proofDataUrl?: string;
  proofFileName?: string;
  status: "Pending Verification" | "Verified";
  submittedAt: string;
}

export interface GuestExpressCheckoutNotice {
  id: string;
  bookingId: string;
  guestName: string;
  roomNumber: string;
  needBellboy: boolean;
  acknowledged: boolean;
  submittedAt: string;
}

export interface GuestExternalEventRequest {
  id: string;
  bookingId?: string;
  guestName: string;
  roomNumber?: string;
  phone?: string;
  eventTitle: string;
  category:
    | "Concerts"
    | "Puja & Cultural"
    | "Tournaments"
    | "Fairs & Markets"
    | "Other";
  venue: string;
  eventDate: string;
  eventTime: string;
  guests: number;
  requestType: "Shuttle / Taxi" | "Tickets & Shuttle" | "Schedule Info" | "Custom Event";
  notes: string;
  staffNote?: string;
  status: "Pending" | "Confirmed" | "Declined" | "Completed";
  createdAt: string;
}

export interface SmartRoomState {
  enabled: boolean;
  keyUnlocked: boolean;
  temperatureC: number;
  lightingPreset: "Bright" | "Relax" | "Sleep";
  curtainsOpenPct: number;
  tvCastPaired: boolean;
}

export type RentalVehicleType = "Bike" | "Car" | "Scooter" | "Bicycle";

export interface GuestRentalRequest {
  id: string;
  bookingId?: string;
  guestName: string;
  roomNumber?: string;
  phone?: string;
  vehicleType: RentalVehicleType;
  modelLabel: string;
  pickupDate: string;
  pickupTime: string;
  durationLabel: string;
  quantity: number;
  notes: string;
  staffNote?: string;
  status: "Pending" | "Accepted" | "Rejected" | "Completed";
  createdAt: string;
}

export interface GuestPortalState {
  locale: GuestLocale;
  activeBookingId: string | null;
  activeHourOfDay: number;
  dndByRoom: Record<string, boolean>;
  checkIns: Record<string, GuestCheckInDetails>;
  facilityBookings: GuestFacilityBooking[];
  amenityRequests: GuestAmenityRequest[];
  laundryRequests: GuestLaundryRequest[];
  conciergeRequests: GuestConciergeRequest[];
  extensionRequests: GuestExtensionRequest[];
  chatMessages: GuestChatMessage[];
  unreadGuestChatCount?: number;
  travelInquiries: GuestTravelInquiry[];
  feedbackEntries: GuestFeedbackEntry[];
  lostFoundClaims: GuestLostFoundClaim[];
  roomRequests: GuestRoomRequest[];
  maintenancePhotos: Record<string, string>;
  paymentSubmissions?: GuestPaymentSubmission[];
  expressCheckouts?: GuestExpressCheckoutNotice[];
  externalEventRequests?: GuestExternalEventRequest[];
  rentalRequests?: GuestRentalRequest[];
  smartRoom: SmartRoomState;
}
