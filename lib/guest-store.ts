"use client";

import { useSyncExternalStore } from "react";
import { hotelActions } from "./hotel-store";
import { addDaysISO, formatNowLabel, generateNextId, getLocalTodayISO } from "./hotel-utils";
import type {
  GuestAmenityRequest,
  GuestChatMessage,
  GuestCheckInDetails,
  GuestConciergeRequest,
  GuestExpressCheckoutNotice,
  GuestExtensionRequest,
  GuestExternalEventRequest,
  GuestFacilityBooking,
  GuestFeedbackEntry,
  GuestLaundryRequest,
  GuestLocale,
  GuestLostFoundClaim,
  GuestMenuEnrichment,
  GuestPaymentSubmission,
  GuestPortalState,
  GuestRentalRequest,
  GuestRoomRequest,
  GuestTravelInquiry,
  SmartRoomState,
} from "./guest-types";
import type { Booking, ExtraChargeCategory, PaymentMethod, RoomCategory } from "./types";

const GUEST_STORAGE_KEY = "lazimpat-courtyard-guest:v1";
const TODAY_EVENT_SEED_IDS = new Set(["FAC-104", "FAC-105", "FAC-106", "FAC-107"]);
const EXTERNAL_EVENT_REQUEST_SEED_IDS = new Set(["EXTREQ-101", "EXTREQ-102"]);
const RENTAL_REQUEST_SEED_IDS = new Set(["RNT-101"]);

function buildMockIdCardUrl(opts: {
  docType: "Citizenship" | "Driver's License";
  side: "Front" | "Back";
  holderName: string;
  idNumber: string;
  issuePlace: string;
}): string {
  const isLicense = opts.docType === "Driver's License";
  const accent = isLicense ? "#274E6F" : "#8B2635";
  const bgTint = isLicense ? "#F1F6FA" : "#FAF5EF";
  const safeName = opts.holderName.replace(/[<>&"]/g, "");
  const safeNum = opts.idNumber.replace(/[<>&"]/g, "");
  const safePlace = opts.issuePlace.replace(/[<>&"]/g, "");

  const svg =
    opts.side === "Front"
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="360" height="220">
  <rect width="360" height="220" rx="14" fill="${bgTint}" stroke="#D4CFC5" stroke-width="2"/>
  <rect width="360" height="38" rx="14" fill="${accent}"/>
  <rect y="20" width="360" height="18" fill="${accent}"/>
  <circle cx="28" cy="19" r="10" fill="#FFFFFF" fill-opacity="0.22"/>
  <text x="48" y="23" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#FFFFFF" letter-spacing="0.8">${isLicense ? "GOVERNMENT OF NEPAL · DRIVING LICENSE" : "NEPAL CITIZENSHIP CERTIFICATE · FRONT"}</text>
  <rect x="20" y="54" width="76" height="94" rx="8" fill="#E3DDD3" stroke="#C5BEB2"/>
  <circle cx="58" cy="86" r="17" fill="#9E978B"/>
  <path d="M 33 136 Q 58 110 83 136 Z" fill="#9E978B"/>
  <text x="112" y="70" font-family="system-ui,sans-serif" font-size="10" fill="#71717A">DOCUMENT NO.</text>
  <text x="112" y="88" font-family="monospace" font-size="14" font-weight="700" fill="#18181B">${safeNum}</text>
  <text x="112" y="114" font-family="system-ui,sans-serif" font-size="10" fill="#71717A">HOLDER NAME</text>
  <text x="112" y="131" font-family="system-ui,sans-serif" font-size="13.5" font-weight="600" fill="#18181B">${safeName}</text>
  <text x="112" y="156" font-family="system-ui,sans-serif" font-size="10" fill="#71717A">DISTRICT / OFFICE</text>
  <text x="112" y="172" font-family="system-ui,sans-serif" font-size="12" fill="#3F3F46">${safePlace}</text>
  <rect x="20" y="188" width="320" height="16" rx="4" fill="#E8E3DA"/>
  <text x="28" y="199" font-family="monospace" font-size="9.5" fill="#52525B">ID VERIFICATION SCAN · VERIFIED UPLOAD</text>
</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="360" height="220">
  <rect width="360" height="220" rx="14" fill="${bgTint}" stroke="#D4CFC5" stroke-width="2"/>
  <rect x="18" y="20" width="324" height="24" rx="4" fill="#27272A" fill-opacity="0.88"/>
  <text x="24" y="68" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="${accent}">${isLicense ? "LICENSE CATEGORIES &amp; ENDORSEMENT (BACK)" : "CITIZENSHIP RECORD DETAILS (BACK)"}</text>
  <line x1="24" y1="78" x2="336" y2="78" stroke="#D4CFC5"/>
  <text x="24" y="98" font-family="system-ui,sans-serif" font-size="10" fill="#71717A">HOLDER</text>
  <text x="130" y="98" font-family="system-ui,sans-serif" font-size="11.5" font-weight="600" fill="#18181B">${safeName}</text>
  <text x="24" y="118" font-family="system-ui,sans-serif" font-size="10" fill="#71717A">ID REFERENCE</text>
  <text x="130" y="118" font-family="monospace" font-size="11.5" fill="#18181B">${safeNum}</text>
  <text x="24" y="138" font-family="system-ui,sans-serif" font-size="10" fill="#71717A">ISSUED AT</text>
  <text x="130" y="138" font-family="system-ui,sans-serif" font-size="11.5" fill="#3F3F46">${safePlace}</text>
  <circle cx="288" cy="140" r="24" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 3"/>
  <text x="288" y="143" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="${accent}">OFFICIAL</text>
  <line x1="24" y1="184" x2="180" y2="184" stroke="#A1A1AA" stroke-dasharray="3 2"/>
  <text x="24" y="198" font-family="system-ui,sans-serif" font-size="9.5" fill="#71717A">ISSUING AUTHORITY SIGNATURE</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const GUEST_MENU_ENRICHMENTS: GuestMenuEnrichment[] = [
  {
    menuItemId: "MENU-1",
    description: "Steamed Mustang basmati rice, black lentil, Himalayan greens, pickle & slow-cooked curry.",
    dietary: ["Veg", "Halal", "Gluten-Free"],
    spiceAvailable: true,
    modifiers: ["Extra Ghee", "No Onion / Garlic", "Veg Curry", "Chicken Curry"],
    inStock: true,
    includedInPlans: ["MAP", "AP"],
    prepMins: 22,
    tagColor: "emerald",
    iconKind: "plate",
  },
  {
    menuItemId: "MENU-2",
    description: "Hand-pleated Terai dumplings served in roasted sesame, Timur & tomato jhol.",
    dietary: ["Veg", "Halal"],
    spiceAvailable: true,
    modifiers: ["Extra Jhol Broth", "Pan-Tossed Kothey", "Vegetarian Filling"],
    inStock: true,
    includedInPlans: ["AP"],
    prepMins: 16,
    tagColor: "amber",
    iconKind: "bowl",
  },
  {
    menuItemId: "MENU-3",
    description: "Chargrilled rainbow trout from Trishuli river with herb butter, baby potatoes & greens.",
    dietary: ["Halal", "Gluten-Free"],
    spiceAvailable: true,
    modifiers: ["Lemon Butter Sauce", "Steamed Veggies Only", "Well Done"],
    inStock: true,
    includedInPlans: ["AP"],
    prepMins: 25,
    tagColor: "emerald",
    iconKind: "plate",
  },
  {
    menuItemId: "MENU-4",
    description: "12-year Speyside single malt poured neat or over hand-cut ice.",
    dietary: ["Vegan", "Gluten-Free"],
    spiceAvailable: false,
    modifiers: ["Neat", "On the Rocks", "With Soda"],
    inStock: true,
    includedInPlans: [],
    prepMins: 5,
    tagColor: "slate",
    iconKind: "glass",
  },
  {
    menuItemId: "MENU-5",
    description: "Crisp Nepali craft-brewed lager served chilled (650ml bottle).",
    dietary: ["Vegan"],
    spiceAvailable: false,
    modifiers: ["Chilled Glass", "Salt & Lime"],
    inStock: true,
    includedInPlans: [],
    prepMins: 5,
    tagColor: "slate",
    iconKind: "glass",
  },
  {
    menuItemId: "MENU-6",
    description: "Spiced Ilam orthodox black tea simmered with whole cardamom, ginger & milk.",
    dietary: ["Veg", "Gluten-Free"],
    spiceAvailable: false,
    modifiers: ["Less Sugar", "Soy / Oat Milk", "Pot for Two"],
    inStock: true,
    includedInPlans: ["BB", "MAP", "AP"],
    prepMins: 8,
    tagColor: "amber",
    iconKind: "cup",
  },
  {
    menuItemId: "MENU-7",
    description: "60-minute warm basalt stone therapy with wild Himalayan herbal oil.",
    dietary: ["Vegan"],
    spiceAvailable: false,
    modifiers: ["Room Call Setup", "Spa Suite"],
    inStock: true,
    includedInPlans: [],
    prepMins: 60,
    tagColor: "emerald",
    iconKind: "plate",
  },
];

export interface VirtualGuestDish {
  id: string;
  name: string;
  category: "Breakfast" | "Dessert" | "Kids & Snacks";
  priceNpr: number;
  description: string;
  dietary: Array<"Veg" | "Vegan" | "Halal" | "Gluten-Free">;
  includedInPlans: Array<"EP" | "BB" | "MAP" | "AP">;
  inStock: boolean;
  prepMins: number;
}

export const EXTRA_GUEST_DISHES: VirtualGuestDish[] = [
  {
    id: "VD-BRK-1",
    name: "Himalayan Morning Buffet Box",
    category: "Breakfast",
    priceNpr: 1100,
    description: "Fresh seasonal fruit, farm eggs your style, sourdough toast, hash brown & Ilam tea/coffee.",
    dietary: ["Veg", "Halal"],
    includedInPlans: ["BB", "MAP", "AP"],
    inStock: true,
    prepMins: 15,
  },
  {
    id: "VD-BRK-2",
    name: "Vegan Avocado & Quinoa Bowl",
    category: "Breakfast",
    priceNpr: 950,
    description: "Organic sprouted quinoa, Hass avocado, cherry tomato, roasted pumpkin seeds.",
    dietary: ["Veg", "Vegan", "Halal", "Gluten-Free"],
    includedInPlans: ["BB", "MAP", "AP"],
    inStock: true,
    prepMins: 12,
  },
  {
    id: "VD-DES-1",
    name: "Mustang Orchard Apple Tart",
    category: "Dessert",
    priceNpr: 780,
    description: "Warm spiced tart topped with house vanilla bean gelato (seasonal batch sold out today).",
    dietary: ["Veg"],
    includedInPlans: [],
    inStock: false,
    prepMins: 18,
  },
];

export const PRE_ARRIVAL_UPSELLS = [
  { id: "UP-PICKUP", label: "Private Resort Transfer", priceNpr: 0, category: "Airport Transfer" as ExtraChargeCategory },
  { id: "UP-EARLY", label: "Guaranteed Early Check-In (10:00)", priceNpr: 3500, category: "Early/Late Fee" as ExtraChargeCategory },
  { id: "UP-UPGRADE", label: "Room Category Upgrade Request", priceNpr: 6500, category: "Early/Late Fee" as ExtraChargeCategory },
  { id: "UP-DECOR", label: "Floral Celebration Room Setup", priceNpr: 4500, category: "Banquets/Events" as ExtraChargeCategory },
  { id: "UP-MAP", label: "Upgrade Meal Plan to Half Board (MAP)", priceNpr: 2400, category: "Restaurant/Bar" as ExtraChargeCategory },
];

export const LAUNDRY_CATALOG = [
  { name: "Shirt / T-Shirt / Kurta", priceNpr: 350 },
  { name: "Trousers / Jeans", priceNpr: 420 },
  { name: "Trekking Fleece / Down Jacket", priceNpr: 750 },
  { name: "Dress / Blazer", priceNpr: 650 },
  { name: "Undergarments / Socks (Pair)", priceNpr: 180 },
];

export const WHATS_ON_EVENTS = [
  {
    time: "07:00 – 08:00",
    title: "Green Haven Morning Yoga",
    venue: "Garden Lawn",
    tag: "Free",
    description: "Start the day with a gentle stretch led by a teacher beneath the garden trees. Mats are provided.",
    image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=85",
  },
  {
    time: "09:00 – 10:00",
    title: "A Walk Through the Farm",
    venue: "Meet at the Farm Gate",
    tag: "Daily",
    description: "Take a relaxed walk through the working farm and organic garden with one of our hosts.",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85",
  },
  {
    time: "16:30 – 18:30",
    title: "Himalayan Sundowner",
    venue: "Terrace Bar",
    tag: "25% off selected drinks",
    description: "Unwind on the terrace with a golden-hour view and a selection of local and classic drinks.",
    image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1200&q=85",
  },
  {
    time: "19:00 – 21:00",
    title: "Newari Taste Night & Live Sarangi",
    venue: "Main Dining",
    tag: "Cultural evening",
    description: "Enjoy a selection of Newari favourites while listening to live sarangi music.",
    image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=85",
  },
  {
    time: "21:15 – 22:00",
    title: "Rooftop Chai & Stargazing",
    venue: "Sky Deck",
    tag: "Free",
    description: "Share a warm cup of Ilam tea and enjoy the quiet night sky from the deck.",
    image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=85",
  },
];

export const GUEST_EXPERIENCES = [
  { facilityType: "Pool Cabana", title: "Garden Pool Cabana", hours: "07:00 – 20:00", image: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1000&q=80", description: "A private poolside cabana for a relaxed day by the water." },
  { facilityType: "Meeting Room", title: "Private Meeting Room", hours: "08:00 – 20:00", image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=80", description: "A quiet, fully prepared space for small meetings and focused work." },
  { facilityType: "Farm Tour", title: "Guided Farmyard Tour", hours: "08:00 – 17:00", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80", description: "Walk through the working farm with one of our hosts." },
  { facilityType: "Animal Interaction", title: "Meet the Farm Animals", hours: "08:00 – 17:00", image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1000&q=80", description: "Spend a little time with the animals cared for on our farm." },
  { facilityType: "Organic Garden Walk", title: "Organic Garden Walk", hours: "07:00 – 17:00", image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=1000&q=80", description: "Explore seasonal produce and herbs in the organic garden." },
  { facilityType: "Nature Walk", title: "Guided Nature Walk", hours: "06:00 – 18:00", image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=80", description: "Discover the local landscape on a relaxed guided walk." },
  { facilityType: "Yoga & Wellness", title: "Open-Air Yoga", hours: "06:00 – 10:00", image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1000&q=80", description: "A gentle guided yoga session in the garden." },
  { facilityType: "Farm Workshop", title: "Hands-On Farm Workshop", hours: "09:00 – 16:00", image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1000&q=80", description: "Join a seasonal workshop with our farm team." },
  { facilityType: "Village Visit", title: "Guided Village Visit", hours: "08:00 – 17:00", image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1000&q=80", description: "Visit nearby communities with a local guide." },
  { facilityType: "Party Area", title: "Private Garden Event", hours: "By arrangement", image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80", description: "Arrange a private celebration in the garden." },
  { facilityType: "Garden Wedding", title: "Garden Wedding Enquiry", hours: "By arrangement", image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80", description: "Plan an intimate garden wedding with our events team." },
  { facilityType: "Conference", title: "Conference Enquiry", hours: "By arrangement", image: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80", description: "Arrange a conference or group gathering at Green Haven." },
] satisfies Array<{
  facilityType: GuestFacilityBooking["facilityType"];
  title: string;
  hours: string;
  image: string;
  description: string;
}>;

export const STATIC_GUEST_STATE: GuestPortalState = {
  locale: "en",
  activeBookingId: "BK-1039",
  activeHourOfDay: 15,
  dndByRoom: { "205": false },
  checkIns: {
    "BK-1039": {
      bookingId: "BK-1039",
      dob: "1987-05-14",
      etaTime: "13:30",
      flightNumber: "QR 646",
      bedSetup: "King",
      pillowPref: "Soft Feather",
      specialOccasion: "None",
      companions: [
        {
          id: "CMP-1",
          fullName: "Farah Qureshi",
          nationality: "United Kingdom",
          dob: "1990-08-22",
          relation: "Spouse",
        },
      ],
      policyAccepted: true,
      signatureDataUrl: "",
      upsellsSelected: ["UP-PICKUP"],
      submittedAt: "2026-12-16 14:10",
      reviewed: true,
    },
  },
  facilityBookings: [
    {
      id: "FAC-107",
      bookingId: "BK-1040",
      guestName: "Hannah Miller",
      roomNumber: "303",
      facilityType: "Party Area",
      title: "Himalayan Sundowner",
      date: "2026-12-22",
      timeSlot: "16:30",
      guests: 2,
      providerOrNote: "Guest event: Terrace Bar",
      feeNpr: 0,
      status: "Pending",
    },
    {
      id: "FAC-106",
      bookingId: "BK-1039",
      guestName: "Imran Qureshi",
      roomNumber: "205",
      facilityType: "Party Area",
      title: "Newari Taste Night & Live Sarangi",
      date: "2026-12-22",
      timeSlot: "19:00",
      guests: 3,
      providerOrNote: "Guest event: Main Dining",
      feeNpr: 0,
      status: "Accepted",
    },
    {
      id: "FAC-105",
      bookingId: "BK-1037",
      guestName: "Anders Bergstrom",
      roomNumber: "105",
      facilityType: "Yoga & Wellness",
      title: "Green Haven Morning Yoga",
      date: "2026-12-22",
      timeSlot: "07:00",
      guests: 2,
      providerOrNote: "Guest event: Garden Lawn",
      feeNpr: 0,
      status: "Accepted",
    },
    {
      id: "FAC-104",
      bookingId: "BK-1045",
      guestName: "Claire Gallagher",
      roomNumber: "401",
      facilityType: "Yoga & Wellness",
      title: "Green Haven Morning Yoga",
      date: "2026-12-22",
      timeSlot: "07:00",
      guests: 2,
      providerOrNote: "Guest event: Garden Lawn",
      feeNpr: 0,
      status: "Accepted",
    },
    {
      id: "FAC-103",
      bookingId: "BK-1039",
      guestName: "Imran Qureshi",
      roomNumber: "205",
      facilityType: "Farm Tour",
      title: "Guided Farmyard Tour",
      date: "2026-12-19",
      timeSlot: "09:00",
      guests: 2,
      providerOrNote: "Interested in the organic garden",
      feeNpr: 0,
      status: "Pending",
    },
    {
      id: "FAC-102",
      bookingId: "BK-1039",
      guestName: "Imran Qureshi",
      roomNumber: "205",
      facilityType: "Spa Treatment",
      title: "Himalayan Hot Stone Massage (60m)",
      date: "2026-12-18",
      timeSlot: "17:00",
      guests: 1,
      providerOrNote: "Quiet suite preferred",
      feeNpr: 5500,
      status: "Pending",
    },
    {
      id: "FAC-101",
      bookingId: "BK-1039",
      guestName: "Imran Qureshi",
      roomNumber: "205",
      facilityType: "Restaurant Table",
      title: "Terrace Window Table (Dinner)",
      date: "2026-12-17",
      timeSlot: "19:30",
      guests: 2,
      providerOrNote: "Halal preference noted",
      feeNpr: 0,
      status: "Accepted",
    },
  ],
  amenityRequests: [
    {
      id: "AMN-101",
      bookingId: "BK-1039",
      roomNumber: "205",
      itemsSummary: "2x Extra Bath Towels, 2x Bottled Water",
      preferredSlot: "16:00 – 17:00",
      turnDown: true,
      status: "Assigned",
      createdAt: "2026-12-17 12:15",
    },
  ],
  laundryRequests: [],
  conciergeRequests: [
    {
      id: "CNC-101",
      bookingId: "BK-1039",
      roomNumber: "205",
      kind: "Wake-Up Call",
      scheduledFor: "06:30 Tomorrow",
      detail: "Morning coffee tray requested",
      status: "Confirmed",
    },
  ],
  extensionRequests: [],
  chatMessages: [
    {
      id: "CHT-1",
      sender: "desk",
      senderName: "Rohan · Front Desk",
      text: "Namaste! Welcome to Green Haven Resort & Farmyard. Message us here anytime for dining, late check-out, or travel help.",
      time: "14:05",
    },
  ],
  travelInquiries: [
    {
      id: "TRV-101",
      bookingId: "BK-1039",
      service: "Guide: Local Village Walk Guide",
      travelDate: "2026-12-25",
      pax: 2,
      notes: "Time: Morning (09:00) · English-speaking heritage guide",
      status: "Requested",
    },
  ],
  feedbackEntries: [],
  lostFoundClaims: [],
  roomRequests: [
    {
      id: "RMR-101",
      bookingAs: "individual",
      guestName: "Priya Thapa",
      phone: "+977-9841223344",
      email: "priya.thapa@example.com",
      nationality: "Nepal",
      requestedRoomNumber: "301",
      requestedRoomName: "Farm View Suite 02",
      roomCategory: "Farm View",
      checkInDate: "2026-12-22",
      checkOutDate: "2026-12-24",
      adults: 2,
      idType: "Citizenship",
      idNumber: "27-01-74-08421",
      idPhotoFrontName: "priya_citizenship_front.jpg",
      idPhotoFrontUrl: buildMockIdCardUrl({
        docType: "Citizenship",
        side: "Front",
        holderName: "Priya Thapa",
        idNumber: "27-01-74-08421",
        issuePlace: "Kathmandu DAO",
      }),
      idPhotoBackName: "priya_citizenship_back.jpg",
      idPhotoBackUrl: buildMockIdCardUrl({
        docType: "Citizenship",
        side: "Back",
        holderName: "Priya Thapa",
        idNumber: "27-01-74-08421",
        issuePlace: "Kathmandu DAO",
      }),
      selectedExperiences: [
        { name: "Spa appointment", rateNpr: 5500, unit: "per guest", amountNpr: 11000 },
        { name: "Guided Farmyard Tour", rateNpr: 0, unit: "By request", amountNpr: 0 },
      ],
      roomRateNpr: 19500,
      experiencesTotalNpr: 11000,
      estimatedTotalNpr: 50000,
      requestType: "New Booking",
      notes: "Afternoon arrival around 16:00. Quiet garden-side room preferred.",
      status: "Pending",
      createdAt: "2026-12-21 09:30",
    },
    {
      id: "RMR-102",
      bookingAs: "organization",
      guestName: "Himalayan Treks Pvt. Ltd.",
      phone: "+977-9851092211",
      email: "operations@himalayantreks.com.np",
      nationality: "Nepal",
      requestedRoomNumber: "304",
      requestedRoomName: "Family Suite 01",
      roomCategory: "Family",
      checkInDate: "2026-12-23",
      checkOutDate: "2026-12-25",
      adults: 4,
      idType: "Driver's License",
      idNumber: "04-06-0092184",
      idPhotoFrontName: "suman_license_front.png",
      idPhotoFrontUrl: buildMockIdCardUrl({
        docType: "Driver's License",
        side: "Front",
        holderName: "Himalayan Treks Pvt. Ltd.",
        idNumber: "04-06-0092184",
        issuePlace: "Ekantakuna, Lalitpur",
      }),
      idPhotoBackName: "suman_license_back.png",
      idPhotoBackUrl: buildMockIdCardUrl({
        docType: "Driver's License",
        side: "Back",
        holderName: "Himalayan Treks Pvt. Ltd.",
        idNumber: "04-06-0092184",
        issuePlace: "Ekantakuna, Lalitpur",
      }),
      selectedExperiences: [
        { name: "Private Meeting Room", rateNpr: 9000, unit: "per day", amountNpr: 18000 },
        { name: "Organic Garden Walk", rateNpr: 0, unit: "By request", amountNpr: 0 },
      ],
      roomRateNpr: 32000,
      experiencesTotalNpr: 18000,
      estimatedTotalNpr: 82000,
      requestType: "New Booking",
      notes: "Team planning retreat for 4 senior guides. Morning tea setup in meeting room.",
      status: "Pending",
      createdAt: "2026-12-21 11:45",
    },
    {
      id: "RMR-103",
      bookingAs: "individual",
      guestName: "Aayush Maharjan",
      phone: "+977-9803418820",
      email: "aayush.maharjan@gmail.com",
      nationality: "Nepal",
      requestedRoomNumber: "104",
      requestedRoomName: "Garden Room 01",
      roomCategory: "Garden",
      checkInDate: "2026-12-21",
      checkOutDate: "2026-12-23",
      adults: 2,
      idType: "Citizenship",
      idNumber: "12-01-78-03190",
      idPhotoFrontName: "aayush_citizenship_front.jpg",
      idPhotoFrontUrl: buildMockIdCardUrl({
        docType: "Citizenship",
        side: "Front",
        holderName: "Aayush Maharjan",
        idNumber: "12-01-78-03190",
        issuePlace: "Lalitpur DAO",
      }),
      idPhotoBackName: "aayush_citizenship_back.jpg",
      idPhotoBackUrl: buildMockIdCardUrl({
        docType: "Citizenship",
        side: "Back",
        holderName: "Aayush Maharjan",
        idNumber: "12-01-78-03190",
        issuePlace: "Lalitpur DAO",
      }),
      selectedExperiences: [
        { name: "Gym access", rateNpr: 1000, unit: "per guest / night", amountNpr: 4000 },
        { name: "Open-Air Yoga", rateNpr: 0, unit: "By request", amountNpr: 0 },
      ],
      roomRateNpr: 12000,
      experiencesTotalNpr: 4000,
      estimatedTotalNpr: 28000,
      requestType: "New Booking",
      notes: "Arriving today at 14:30. Ground floor room with patio access requested.",
      status: "Pending",
      createdAt: "2026-12-21 13:15",
    },
  ],
  maintenancePhotos: {},
  paymentSubmissions: [],
  expressCheckouts: [],
  externalEventRequests: [
    {
      id: "EXTREQ-101",
      bookingId: "BK-1039",
      guestName: "Imran Qureshi",
      roomNumber: "205",
      phone: "+44-7700-900412",
      eventTitle: "Terai Folk & Acoustic Night",
      category: "Concerts",
      venue: "Lalbandi Open Amphitheatre",
      eventDate: "2026-12-23",
      eventTime: "18:30 – 21:30",
      guests: 2,
      requestType: "Tickets & Shuttle",
      notes: "Please help arrange 2 entry passes and a round-trip taxi leaving at 18:10.",
      status: "Pending",
      createdAt: "2026-12-23 11:20",
    },
    {
      id: "EXTREQ-102",
      bookingId: "BK-1045",
      guestName: "Claire Gallagher",
      roomNumber: "401",
      phone: "+1-415-555-0141",
      eventTitle: "Bagmati Evening Maha Aarti & Puja",
      category: "Puja & Cultural",
      venue: "Bagmati Riverside Ghat",
      eventDate: "2026-12-23",
      eventTime: "17:45 – 19:00",
      guests: 2,
      requestType: "Shuttle / Taxi",
      notes: "Interested in attending sunset puja — need hotel cab drop-off and pickup.",
      status: "Pending",
      createdAt: "2026-12-23 12:05",
    },
  ],
  rentalRequests: [
    {
      id: "RNT-101",
      bookingId: "BK-1039",
      guestName: "Imran Qureshi",
      roomNumber: "205",
      phone: "+44-7700-900412",
      vehicleType: "Scooter",
      modelLabel: "125cc Automatic Scooter",
      pickupDate: "2026-12-25",
      pickupTime: "09:30",
      durationLabel: "Full Day (24 hrs)",
      quantity: 1,
      notes: "Please include 2 helmets.",
      status: "Pending",
      createdAt: "2026-12-25 08:30",
    },
  ],
  unreadGuestChatCount: 0,
  smartRoom: {
    enabled: true,
    keyUnlocked: false,
    temperatureC: 22,
    lightingPreset: "Relax",
    curtainsOpenPct: 70,
    tvCastPaired: false,
  },
};

let clientGuestState: GuestPortalState = STATIC_GUEST_STATE;
let guestInitialized = false;
let guestStorageBound = false;
const guestListeners = new Set<() => void>();

function emitGuest(): void {
  for (const listener of guestListeners) {
    listener();
  }
}

function handleGuestStorageEvent(event: StorageEvent): void {
  if (event.key !== GUEST_STORAGE_KEY || !event.newValue) return;
  try {
    const parsed = JSON.parse(event.newValue) as Partial<GuestPortalState>;
    if (parsed && typeof parsed === "object" && parsed.locale) {
      clientGuestState = {
        ...STATIC_GUEST_STATE,
        ...parsed,
        roomRequests: Array.isArray(parsed.roomRequests) ? parsed.roomRequests : [],
        paymentSubmissions: Array.isArray(parsed.paymentSubmissions) ? parsed.paymentSubmissions : [],
        expressCheckouts: Array.isArray(parsed.expressCheckouts) ? parsed.expressCheckouts : [],
        externalEventRequests: Array.isArray(parsed.externalEventRequests)
          ? parsed.externalEventRequests
          : STATIC_GUEST_STATE.externalEventRequests ?? [],
        rentalRequests: Array.isArray(parsed.rentalRequests)
          ? parsed.rentalRequests
          : STATIC_GUEST_STATE.rentalRequests ?? [],
        unreadGuestChatCount:
          typeof parsed.unreadGuestChatCount === "number" ? parsed.unreadGuestChatCount : 0,
      };
      emitGuest();
    }
  } catch {
    // Ignore malformed payloads.
  }
}

function persistGuestState(next: GuestPortalState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues.
  }
}

function ensureGuestInitialized(): void {
  if (guestInitialized || typeof window === "undefined") return;
  guestInitialized = true;
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuestPortalState>;
      if (parsed && typeof parsed === "object" && parsed.locale) {
        const storedReqs = Array.isArray(parsed.roomRequests) ? parsed.roomRequests : [];
        const seedById = new Map(STATIC_GUEST_STATE.roomRequests.map((s) => [s.id, s]));
        const hydratedReqs = storedReqs.map((request) => {
          const seedMatch = seedById.get(request.id);
          const normalizedCategory =
            request.roomCategory === "Deluxe" || request.roomCategory === "Farm View"
              ? "Farm View"
              : request.roomCategory === "Suite" || request.roomCategory === "Family"
                ? "Family"
                : request.roomCategory === "Standard" || request.roomCategory === "Cottage"
                  ? "Garden"
                  : request.roomCategory;
          if (seedMatch && !request.idNumber) {
            return {
              ...seedMatch,
              ...request,
              roomCategory: normalizedCategory ?? seedMatch.roomCategory,
              idType: request.idType ?? seedMatch.idType,
              idNumber: request.idNumber ?? seedMatch.idNumber,
              idPhotoFrontName: request.idPhotoFrontName ?? seedMatch.idPhotoFrontName,
              idPhotoFrontUrl: request.idPhotoFrontUrl ?? seedMatch.idPhotoFrontUrl,
              idPhotoBackName: request.idPhotoBackName ?? seedMatch.idPhotoBackName,
              idPhotoBackUrl: request.idPhotoBackUrl ?? seedMatch.idPhotoBackUrl,
              selectedExperiences: request.selectedExperiences ?? seedMatch.selectedExperiences,
              requestedRoomName: request.requestedRoomName ?? seedMatch.requestedRoomName,
              bookingAs: request.bookingAs ?? seedMatch.bookingAs,
              roomRateNpr: request.roomRateNpr ?? seedMatch.roomRateNpr,
              experiencesTotalNpr: request.experiencesTotalNpr ?? seedMatch.experiencesTotalNpr,
              estimatedTotalNpr: request.estimatedTotalNpr ?? seedMatch.estimatedTotalNpr,
            };
          }
          return { ...request, roomCategory: normalizedCategory };
        });

        const existingIds = new Set(hydratedReqs.map((r) => r.id));
        const missingLandingSeeds = STATIC_GUEST_STATE.roomRequests.filter(
          (seed) => !existingIds.has(seed.id),
        );

        const todayIso = getLocalTodayISO();
        const storedFacilities = Array.isArray(parsed.facilityBookings)
          ? parsed.facilityBookings
          : STATIC_GUEST_STATE.facilityBookings;
        const existingFacilityIds = new Set(storedFacilities.map((f) => f.id));
        const missingEventSeeds = STATIC_GUEST_STATE.facilityBookings
          .filter((seed) => TODAY_EVENT_SEED_IDS.has(seed.id) && !existingFacilityIds.has(seed.id))
          .map((seed) => ({ ...seed, date: todayIso }));

        const storedExternalReqs = Array.isArray(parsed.externalEventRequests)
          ? parsed.externalEventRequests
          : (STATIC_GUEST_STATE.externalEventRequests ?? []).map((seed) => ({
              ...seed,
              eventDate: todayIso,
            }));
        const existingExternalIds = new Set(storedExternalReqs.map((r) => r.id));
        const missingExternalSeeds = (STATIC_GUEST_STATE.externalEventRequests ?? [])
          .filter(
            (seed) =>
              EXTERNAL_EVENT_REQUEST_SEED_IDS.has(seed.id) &&
              !existingExternalIds.has(seed.id),
          )
          .map((seed) => ({ ...seed, eventDate: todayIso }));

        const storedRentals = Array.isArray(parsed.rentalRequests)
          ? parsed.rentalRequests
          : (STATIC_GUEST_STATE.rentalRequests ?? []).map((seed) => ({
              ...seed,
              pickupDate: todayIso,
            }));
        const existingRentalIds = new Set(storedRentals.map((r) => r.id));
        const missingRentalSeeds = (STATIC_GUEST_STATE.rentalRequests ?? [])
          .filter(
            (seed) => RENTAL_REQUEST_SEED_IDS.has(seed.id) && !existingRentalIds.has(seed.id),
          )
          .map((seed) => ({ ...seed, pickupDate: todayIso }));

        clientGuestState = {
          ...STATIC_GUEST_STATE,
          ...parsed,
          facilityBookings: [...missingEventSeeds, ...storedFacilities],
          roomRequests: [...hydratedReqs, ...missingLandingSeeds],
          externalEventRequests: [...storedExternalReqs, ...missingExternalSeeds],
          rentalRequests: [...storedRentals, ...missingRentalSeeds],
          unreadGuestChatCount:
            typeof parsed.unreadGuestChatCount === "number" ? parsed.unreadGuestChatCount : 0,
          paymentSubmissions: Array.isArray(parsed.paymentSubmissions)
            ? parsed.paymentSubmissions
            : [],
          expressCheckouts: Array.isArray(parsed.expressCheckouts)
            ? parsed.expressCheckouts
            : [],
        };
        queueMicrotask(emitGuest);
        return;
      }
    }
  } catch {
    // Fall back cleanly to static seed.
  }
  const todayIso = getLocalTodayISO();
  const initialGuestState: GuestPortalState = {
    ...STATIC_GUEST_STATE,
    facilityBookings: STATIC_GUEST_STATE.facilityBookings.map((f) =>
      TODAY_EVENT_SEED_IDS.has(f.id) ? { ...f, date: todayIso } : f,
    ),
    externalEventRequests: (STATIC_GUEST_STATE.externalEventRequests ?? []).map((r) =>
      EXTERNAL_EVENT_REQUEST_SEED_IDS.has(r.id) ? { ...r, eventDate: todayIso } : r,
    ),
    rentalRequests: (STATIC_GUEST_STATE.rentalRequests ?? []).map((r) =>
      RENTAL_REQUEST_SEED_IDS.has(r.id) ? { ...r, pickupDate: todayIso } : r,
    ),
  };
  clientGuestState = initialGuestState;
  persistGuestState(initialGuestState);
  queueMicrotask(emitGuest);
}

function updateGuestState(updater: (prev: GuestPortalState) => GuestPortalState): void {
  ensureGuestInitialized();
  const next = updater(clientGuestState);
  if (next === clientGuestState) return;
  clientGuestState = next;
  persistGuestState(next);
  emitGuest();
}

export function useGuestPortalStore(): GuestPortalState {
  return useSyncExternalStore(
    (listener) => {
      guestListeners.add(listener);
      if (typeof window !== "undefined") {
        ensureGuestInitialized();
        if (!guestStorageBound) {
          window.addEventListener("storage", handleGuestStorageEvent);
          guestStorageBound = true;
        }
      }
      return () => {
        guestListeners.delete(listener);
        if (guestListeners.size === 0 && guestStorageBound && typeof window !== "undefined") {
          window.removeEventListener("storage", handleGuestStorageEvent);
          guestStorageBound = false;
        }
      };
    },
    () => clientGuestState,
    () => STATIC_GUEST_STATE,
  );
}

export const guestActions = {
  setLocale(locale: GuestLocale): void {
    updateGuestState((prev) => ({ ...prev, locale }));
  },

  setActiveBookingId(bookingId: string | null): void {
    updateGuestState((prev) => ({ ...prev, activeBookingId: bookingId }));
  },

  loginByQrOrLookup(
    bookings: Booking[],
    input: { roomNumber?: string; query?: string; bookingToken?: string },
  ): Booking | undefined {
    const token = input.bookingToken?.trim().toLowerCase();
    const room = input.roomNumber?.trim().toLowerCase();
    const q = input.query?.trim().toLowerCase();

    const matched = bookings.find((b) => {
      if (b.bookingStatus !== "Checked-In") return false;
      if (token && b.id.toLowerCase() === token) return true;
      if (room && q) {
        return (
          b.roomNumber.toLowerCase() === room &&
          (b.guestName.toLowerCase().includes(q) || b.id.toLowerCase() === q)
        );
      }
      if (room && !q) return b.roomNumber.toLowerCase() === room;
      return false;
    });

    if (matched) {
      updateGuestState((prev) => ({ ...prev, activeBookingId: matched.id }));
    }
    return matched;
  },

  savePreArrivalCheckIn(
    details: GuestCheckInDetails,
    guestSyncPayload: {
      guestId?: string;
      fullName: string;
      phone: string;
      email: string;
      nationality: string;
      idType: "Passport" | "Citizenship" | "Indian Voter ID" | "National ID" | "Driver's License";
      idNumber: string;
      visaNumber: string;
      visaExpiry: string;
      idScanAttached: boolean;
      idScanName: string;
      addressNationality: string;
      dietaryPreference: string;
      roomPreference: string;
      stayCount?: number;
      vip?: boolean;
      blacklisted?: boolean;
      blacklistReason?: string;
      loyaltyPoints?: number;
      newUpsells: Array<{ id: string; label: string; priceNpr: number; category: ExtraChargeCategory }>;
    },
  ): void {
    const prevUpsells =
      clientGuestState.checkIns[details.bookingId]?.upsellsSelected ?? [];

    updateGuestState((prev) => ({
      ...prev,
      checkIns: {
        ...prev.checkIns,
        [details.bookingId]: { ...details, submittedAt: formatNowLabel(), reviewed: false },
      },
    }));

    hotelActions.recordGuestCheckInSubmission(
      details.bookingId,
      guestSyncPayload.fullName,
      details.etaTime,
    );

    hotelActions.upsertGuest({
      id: guestSyncPayload.guestId,
      fullName: guestSyncPayload.fullName,
      phone: guestSyncPayload.phone,
      email: guestSyncPayload.email,
      nationality: guestSyncPayload.nationality,
      idType: guestSyncPayload.idType,
      idNumber: guestSyncPayload.idNumber,
      visaNumber: guestSyncPayload.visaNumber,
      visaExpiry: guestSyncPayload.visaExpiry,
      idScanAttached: guestSyncPayload.idScanAttached,
      idScanName: guestSyncPayload.idScanName,
      addressNationality: guestSyncPayload.addressNationality,
      stayCount: guestSyncPayload.stayCount ?? 1,
      vip: guestSyncPayload.vip ?? false,
      blacklisted: guestSyncPayload.blacklisted ?? false,
      blacklistReason: guestSyncPayload.blacklistReason ?? "",
      dietaryPreference: guestSyncPayload.dietaryPreference,
      roomPreference: guestSyncPayload.roomPreference,
      loyaltyPoints: guestSyncPayload.loyaltyPoints ?? 0,
      fnmisStatus: guestSyncPayload.nationality === "Nepal" ? "Not Required" : "Pending",
      notes: `Express Check-In · ETA ${details.etaTime}${details.flightNumber ? ` · Flight ${details.flightNumber}` : ""}`,
    });

    for (const up of guestSyncPayload.newUpsells) {
      if (!prevUpsells.includes(up.id)) {
        hotelActions.addBookingExtraCharge(
          details.bookingId,
          up.category,
          `Pre-Arrival Add-on: ${up.label}`,
          up.priceNpr,
        );
      }
    }
  },

  addFacilityBooking(input: Omit<GuestFacilityBooking, "id" | "status">): void {
    updateGuestState((prev) => ({
      ...prev,
      facilityBookings: [
        {
          ...input,
          id: generateNextId(
            "FAC-",
            prev.facilityBookings.map((f) => f.id),
            101,
          ),
          status: "Pending",
        },
        ...prev.facilityBookings,
      ],
    }));
  },

  resolveFacilityBooking(id: string, decision: "Accepted" | "Rejected"): void {
    const existing = clientGuestState.facilityBookings.find((f) => f.id === id);
    if (!existing) return;
    const wasPending = existing.status === "Pending" || existing.status === "Requested";
    updateGuestState((prev) => ({
      ...prev,
      facilityBookings: prev.facilityBookings.map((f) =>
        f.id === id ? { ...f, status: decision } : f,
      ),
    }));
    if (
      decision === "Accepted" &&
      wasPending &&
      existing.feeNpr &&
      existing.feeNpr > 0 &&
      existing.bookingId
    ) {
      hotelActions.addBookingExtraCharge(
        existing.bookingId,
        "Spa/Activities",
        `${existing.title} (${existing.timeSlot})`,
        existing.feeNpr,
      );
    }
  },

  requestExternalEvent(
    input: Omit<GuestExternalEventRequest, "id" | "status" | "createdAt">,
  ): GuestExternalEventRequest {
    const existingList = clientGuestState.externalEventRequests ?? [];
    const nextReq: GuestExternalEventRequest = {
      ...input,
      id: generateNextId(
        "EXTREQ-",
        existingList.map((r) => r.id),
        101,
      ),
      status: "Pending",
      createdAt: formatNowLabel(),
    };
    updateGuestState((prev) => ({
      ...prev,
      externalEventRequests: [nextReq, ...(prev.externalEventRequests ?? [])],
    }));
    return nextReq;
  },

  resolveExternalEventRequest(
    id: string,
    status: "Confirmed" | "Declined" | "Completed",
    staffNote?: string,
  ): void {
    updateGuestState((prev) => ({
      ...prev,
      externalEventRequests: (prev.externalEventRequests ?? []).map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              staffNote: staffNote !== undefined ? staffNote.trim() : r.staffNote,
            }
          : r,
      ),
    }));
  },

  requestRental(
    input: Omit<GuestRentalRequest, "id" | "status" | "createdAt">,
  ): GuestRentalRequest {
    const existingList = clientGuestState.rentalRequests ?? [];
    const nextReq: GuestRentalRequest = {
      ...input,
      id: generateNextId(
        "RNT-",
        existingList.map((r) => r.id),
        101,
      ),
      status: "Pending",
      createdAt: formatNowLabel(),
    };
    updateGuestState((prev) => ({
      ...prev,
      rentalRequests: [nextReq, ...(prev.rentalRequests ?? [])],
    }));
    return nextReq;
  },

  resolveRentalRequest(
    id: string,
    status: "Accepted" | "Rejected" | "Completed",
    staffNote?: string,
  ): void {
    updateGuestState((prev) => ({
      ...prev,
      rentalRequests: (prev.rentalRequests ?? []).map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              staffNote: staffNote !== undefined ? staffNote.trim() : r.staffNote,
            }
          : r,
      ),
    }));
  },

  toggleDnd(roomNumber: string, activeGuestName: string): void {
    const nextDnd = !clientGuestState.dndByRoom[roomNumber];
    updateGuestState((prev) => ({
      ...prev,
      dndByRoom: { ...prev.dndByRoom, [roomNumber]: nextDnd },
    }));
    hotelActions.upsertHousekeepingTask({
      roomNumber,
      condition: "Inspected",
      assignedStaff: "Sabina Rai",
      shift: "Morning",
      priority: "Normal",
      linenStatus: "Fresh",
      checklist: {
        bedMade: true,
        bathSanitized: true,
        minibarChecked: true,
        amenitiesRestocked: true,
      },
      minibarPosted: false,
      notes: nextDnd
        ? `Guest (${activeGuestName}) activated Do Not Disturb via Guest Portal.`
        : `Guest (${activeGuestName}) cleared Do Not Disturb.`,
    });
  },

  requestAmenities(input: {
    bookingId: string;
    roomNumber: string;
    itemsSummary: string;
    preferredSlot: string;
    turnDown: boolean;
  }): void {
    updateGuestState((prev) => ({
      ...prev,
      amenityRequests: [
        {
          ...input,
          id: generateNextId(
            "AMN-",
            prev.amenityRequests.map((a) => a.id),
            101,
          ),
          status: "Assigned",
          createdAt: formatNowLabel(),
        },
        ...prev.amenityRequests,
      ],
    }));

    hotelActions.upsertHousekeepingTask({
      roomNumber: input.roomNumber,
      condition: "In-Progress",
      assignedStaff: "Sabina Rai",
      shift: "Morning",
      priority: "Urgent",
      linenStatus: "Fresh",
      checklist: {
        bedMade: false,
        bathSanitized: false,
        minibarChecked: true,
        amenitiesRestocked: false,
      },
      minibarPosted: false,
      notes: `Guest Request (${input.preferredSlot}): ${input.itemsSummary}${input.turnDown ? " + Turn-down" : ""}`,
    });
  },

  scheduleLaundry(input: {
    bookingId: string;
    roomNumber: string;
    items: Array<{ name: string; qty: number; unitRateNpr: number }>;
    speed: GuestLaundryRequest["speed"];
    pickupTime: string;
    totalNpr: number;
  }): void {
    updateGuestState((prev) => ({
      ...prev,
      laundryRequests: [
        {
          ...input,
          id: generateNextId(
            "LND-",
            prev.laundryRequests.map((l) => l.id),
            101,
          ),
          status: "Pickup Scheduled",
          createdAt: formatNowLabel(),
        },
        ...prev.laundryRequests,
      ],
    }));

    hotelActions.addBookingExtraCharge(
      input.bookingId,
      "Laundry",
      `Valet Laundry (${input.speed}) · ${input.items.map((i) => `${i.qty}x ${i.name}`).join(", ")}`,
      input.totalNpr,
    );
  },

  requestConciergeService(input: Omit<GuestConciergeRequest, "id" | "status">): void {
    updateGuestState((prev) => ({
      ...prev,
      conciergeRequests: [
        {
          ...input,
          id: generateNextId(
            "CNC-",
            prev.conciergeRequests.map((c) => c.id),
            101,
          ),
          status: "Confirmed",
        },
        ...prev.conciergeRequests,
      ],
    }));
  },

  reportMaintenanceIssue(input: {
    roomNumber: string;
    equipment: "AC" | "Geyser" | "Generator" | "Elevator" | "Pool Pump" | "Plumbing/Other";
    issue: string;
    photoName?: string;
  }): void {
    if (input.photoName) {
      updateGuestState((prev) => ({
        ...prev,
        maintenancePhotos: {
          ...prev.maintenancePhotos,
          [`${input.roomNumber}:${input.issue}`]: input.photoName!,
        },
      }));
    }

    hotelActions.upsertMaintenanceTicket({
      roomNumber: input.roomNumber,
      equipment: input.equipment,
      issue: `Guest Report: ${input.issue}${input.photoName ? ` (Photo: ${input.photoName})` : ""}`,
      assignedStaff: "Dipendra Maharjan",
      priority: "Urgent",
      status: "Open",
      repairCostNpr: 0,
      blocksRoom: false,
    });
  },

  requestStayExtension(input: {
    bookingId: string;
    option: GuestExtensionRequest["option"];
    estimatedCostNpr: number;
  }): void {
    updateGuestState((prev) => ({
      ...prev,
      extensionRequests: [
        {
          ...input,
          id: generateNextId(
            "EXT-",
            prev.extensionRequests.map((e) => e.id),
            101,
          ),
          status: "Pending Approval",
          requestedAt: formatNowLabel(),
        },
        ...prev.extensionRequests,
      ],
    }));
  },

  sendChatMessage(text: string, guestName: string, roomNumber?: string): void {
    const clean = text.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const autoReply = lower.includes("wifi") || lower.includes("password")
      ? "Our Wi-Fi network is GreenHaven-Guest (password: GreenHavenStay). You can also scan the Wi-Fi QR from your Stay screen."
      : lower.includes("breakfast")
        ? "Farm to Table Dining is open daily from 07:00 to 22:00. The Green Bar is open from 11:00 to 23:00."
        : lower.includes("checkout") || lower.includes("check-out")
          ? "Standard check-out is 12:00 PM. You can request Late Check-Out in Bill & Help."
          : lower.includes("taxi") || lower.includes("airport")
            ? "Your resort transfer request has been sent. Guest services will confirm pickup availability and rate."
            : "Received! Front Desk has been notified and will reply shortly.";

    const time = formatNowLabel().slice(11);
    const displayName = roomNumber ? `${guestName} · Rm ${roomNumber}` : guestName;
    updateGuestState((prev) => {
      const nextIdNum = prev.chatMessages.length + 1;
      const guestMsg: GuestChatMessage = {
        id: `CHT-${nextIdNum}`,
        sender: "guest",
        senderName: displayName,
        text: clean,
        time,
      };
      const deskMsg: GuestChatMessage = {
        id: `CHT-${nextIdNum + 1}`,
        sender: "desk",
        senderName: "Front Desk · Auto-Reply",
        text: autoReply,
        time,
      };
      return {
        ...prev,
        chatMessages: [...prev.chatMessages, guestMsg, deskMsg],
        unreadGuestChatCount: (prev.unreadGuestChatCount ?? 0) + 1,
      };
    });
  },

  markChatRead(): void {
    updateGuestState((prev) =>
      (prev.unreadGuestChatCount ?? 0) === 0
        ? prev
        : { ...prev, unreadGuestChatCount: 0 },
    );
  },

  submitTravelInquiry(input: Omit<GuestTravelInquiry, "id" | "status">): void {
    updateGuestState((prev) => ({
      ...prev,
      travelInquiries: [
        {
          ...input,
          id: generateNextId(
            "TRV-",
            prev.travelInquiries.map((t) => t.id),
            101,
          ),
          status: "Requested",
        },
        ...prev.travelInquiries,
      ],
    }));
  },

  submitPulseFeedback(bookingId: string, rating: number, comment: string): GuestFeedbackEntry {
    const low = rating <= 3;
    const entry: GuestFeedbackEntry = {
      id: generateNextId(
        "FBK-",
        clientGuestState.feedbackEntries.map((f) => f.id),
        101,
      ),
      bookingId,
      rating,
      comment: comment.trim(),
      dutyManagerAlerted: low,
      createdAt: formatNowLabel(),
    };
    updateGuestState((prev) => ({
      ...prev,
      feedbackEntries: [entry, ...prev.feedbackEntries],
    }));
    if (low) {
      hotelActions.flagDutyManagerAlert(bookingId, rating, comment);
    }
    return entry;
  },

  submitLostFoundClaim(input: {
    bookingId: string;
    roomNumber: string;
    guestName: string;
    itemDescription: string;
    lastSeenLocation: string;
    photoName: string;
    deliveryPreference: GuestLostFoundClaim["deliveryPreference"];
    courierAddress: string;
    today: string;
  }): void {
    updateGuestState((prev) => ({
      ...prev,
      lostFoundClaims: [
        {
          id: generateNextId(
            "LFC-",
            prev.lostFoundClaims.map((l) => l.id),
            101,
          ),
          bookingId: input.bookingId,
          itemDescription: input.itemDescription,
          lastSeenLocation: input.lastSeenLocation,
          photoName: input.photoName,
          deliveryPreference: input.deliveryPreference,
          courierAddress: input.courierAddress,
          status: "Logged",
          createdAt: formatNowLabel(),
        },
        ...prev.lostFoundClaims,
      ],
    }));

    hotelActions.upsertLostFound({
      roomNumber: input.roomNumber,
      itemName: `${input.itemDescription} (Guest Claim)`,
      foundBy: `${input.guestName} · Last seen: ${input.lastSeenLocation}`,
      foundDate: input.today,
      status: "Stored",
      notes:
        input.deliveryPreference === "Courier Shipping"
          ? `Ship to: ${input.courierAddress}`
          : "Hold at Front Desk for pickup",
    });
  },

  updateFacilityBookingStatus(id: string, status: GuestFacilityBooking["status"]): void {
    updateGuestState((prev) => ({
      ...prev,
      facilityBookings: prev.facilityBookings.map((f) =>
        f.id === id ? { ...f, status } : f,
      ),
    }));
  },

  updateAmenityStatus(id: string, status: GuestAmenityRequest["status"]): void {
    updateGuestState((prev) => ({
      ...prev,
      amenityRequests: prev.amenityRequests.map((a) =>
        a.id === id ? { ...a, status } : a,
      ),
    }));
  },

  updateLaundryStatus(id: string, status: GuestLaundryRequest["status"]): void {
    updateGuestState((prev) => ({
      ...prev,
      laundryRequests: prev.laundryRequests.map((l) =>
        l.id === id ? { ...l, status } : l,
      ),
    }));
  },

  updateConciergeStatus(id: string, status: GuestConciergeRequest["status"]): void {
    updateGuestState((prev) => ({
      ...prev,
      conciergeRequests: prev.conciergeRequests.map((c) =>
        c.id === id ? { ...c, status } : c,
      ),
    }));
  },

  updateTravelInquiryStatus(
    id: string,
    status: GuestTravelInquiry["status"],
    quoteNote?: string,
  ): void {
    updateGuestState((prev) => ({
      ...prev,
      travelInquiries: prev.travelInquiries.map((t) =>
        t.id === id
          ? {
              ...t,
              status,
              quoteNote: quoteNote !== undefined ? quoteNote.trim() : t.quoteNote,
            }
          : t,
      ),
    }));
  },

  requestRoomChange(input: {
    bookingId?: string;
    guestName: string;
    phone?: string;
    email?: string;
    nationality?: string;
    currentRoomNumber?: string;
    requestedRoomNumber: string;
    roomCategory?: string;
    checkInDate?: string;
    checkOutDate?: string;
    adults?: number;
    requestType: GuestRoomRequest["requestType"];
    notes: string;
  }): GuestRoomRequest {
    const entry: GuestRoomRequest = {
      id: generateNextId(
        "RMR-",
        clientGuestState.roomRequests.map((r) => r.id),
        101,
      ),
      bookingId: input.bookingId,
      guestName: input.guestName.trim(),
      phone: input.phone?.trim(),
      email: input.email?.trim(),
      nationality: input.nationality?.trim() || "Nepal",
      currentRoomNumber: input.currentRoomNumber,
      requestedRoomNumber: input.requestedRoomNumber,
      roomCategory: input.roomCategory,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      adults: input.adults,
      requestType: input.requestType,
      notes: input.notes.trim(),
      status: "Pending",
      createdAt: formatNowLabel(),
    };
    updateGuestState((prev) => ({
      ...prev,
      roomRequests: [entry, ...prev.roomRequests],
    }));
    return entry;
  },

  resolveRoomRequest(
    id: string,
    decision: "Accepted" | "Rejected" | "Approved" | "Declined",
    options?: { roomNumber?: string },
  ): void {
    const existing = clientGuestState.roomRequests.find((r) => r.id === id);
    if (!existing) return;
    const wasPending = existing.status === "Pending";
    const isAccepted = decision === "Accepted" || decision === "Approved";
    const normalizedStatus: GuestRoomRequest["status"] = isAccepted ? "Accepted" : "Rejected";
    const assignedRoom = options?.roomNumber || existing.requestedRoomNumber;

    let createdBookingId = existing.createdBookingId;
    if (isAccepted && wasPending) {
      if (existing.requestType === "New Booking" || existing.requestType === "Extra Room") {
        const ci = existing.checkInDate || getLocalTodayISO();
        const co = existing.checkOutDate || addDaysISO(ci, 2);
        const nat = existing.nationality || "Nepal";
        const hasVerifiedId = Boolean(existing.idNumber);
        const expNames = (existing.selectedExperiences ?? []).map((e) => e.name);
        const combinedNotes = [
          existing.bookingAs === "organization" ? "Organization booking" : "",
          existing.idType && existing.idNumber
            ? `${existing.idType}: ${existing.idNumber}`
            : "",
          expNames.length > 0 ? `Experiences: ${expNames.join(", ")}` : "",
          existing.notes,
        ]
          .filter(Boolean)
          .join(" · ");

        createdBookingId = hotelActions.upsertBooking({
          guestName: existing.guestName,
          phone: existing.phone || "+977-9800000000",
          email: existing.email || "guest@nitaplace.com",
          nationality: nat,
          roomType: (existing.roomCategory as RoomCategory) || "Farm View",
          roomNumber: assignedRoom,
          checkInDate: ci,
          checkOutDate: co,
          adults: existing.adults || 1,
          children: 0,
          source: "Direct Website",
          stayType: "Overnight",
          mealPlan: "BB",
          tariffTier: "Nepali",
          baseRateNpr: existing.roomRateNpr || 15000,
          complimentaryNights: 0,
          discountPct: 0,
          earlyLateFeeNpr: 0,
          splitFolio: false,
          kycVerified: hasVerifiedId,
          fnmisSynced: false,
          paymentStatus: "Unpaid",
          bookingStatus: "Confirmed",
          specialRequests: combinedNotes || `Booked via Website (${existing.requestType})`,
          createGuestIfNew: true,
          guestKyc: {
            idType: existing.idType ?? "Citizenship",
            idNumber: existing.idNumber || "Pending KYC",
            idScanAttached: Boolean(existing.idPhotoFrontUrl || existing.idPhotoBackUrl),
            idScanName: existing.idPhotoFrontName || "",
            vip: existing.bookingAs === "organization",
            roomPreference: existing.requestedRoomName || "",
          },
        });

        // Post selected paid add-on experiences directly to folio if present
        if (createdBookingId && existing.selectedExperiences?.length) {
          for (const exp of existing.selectedExperiences) {
            if (exp.amountNpr > 0) {
              hotelActions.addBookingExtraCharge(
                createdBookingId,
                "Spa/Activities",
                `${exp.name} (${exp.unit})`,
                exp.amountNpr,
              );
            }
          }
        }
      } else if (existing.bookingId && assignedRoom) {
        hotelActions.moveBookingRoom(existing.bookingId, assignedRoom);
      }
    }

    const syncedEventBookings: GuestFacilityBooking[] =
      isAccepted && wasPending && existing.selectedExperiences?.length
        ? existing.selectedExperiences
            .filter((exp) => !exp.name.toLowerCase().includes("spa"))
            .map((exp, idx) => ({
              id: generateNextId(
                "FAC-",
                clientGuestState.facilityBookings.map((f) => f.id),
                101 + idx,
              ),
              bookingId: createdBookingId,
              guestName: existing.guestName,
              roomNumber: assignedRoom,
              facilityType: (GUEST_EXPERIENCES.find((g) => g.title === exp.name)?.facilityType ??
                "Farm Tour") as GuestFacilityBooking["facilityType"],
              title: exp.name,
              date: existing.checkInDate || getLocalTodayISO(),
              timeSlot:
                GUEST_EXPERIENCES.find((g) => g.title === exp.name)?.hours.split("–")[0].trim() ??
                "09:00",
              guests: existing.adults || 1,
              providerOrNote: "Added during room booking.",
              feeNpr: exp.amountNpr,
              status: "Accepted",
            }))
        : [];

    updateGuestState((prev) => ({
      ...prev,
      facilityBookings:
        syncedEventBookings.length > 0
          ? [...syncedEventBookings, ...prev.facilityBookings]
          : prev.facilityBookings,
      roomRequests: prev.roomRequests.map((r) =>
        r.id === id
          ? {
              ...r,
              requestedRoomNumber: assignedRoom,
              status: normalizedStatus,
              createdBookingId,
              reviewedAt: formatNowLabel(),
            }
          : r,
      ),
    }));
  },

  resolveFeedbackEntry(id: string, resolvedNote: string): void {
    updateGuestState((prev) => ({
      ...prev,
      feedbackEntries: prev.feedbackEntries.map((f) =>
        f.id === id
          ? {
              ...f,
              dutyManagerAlerted: false,
              resolved: true,
              resolvedNote: resolvedNote.trim() || "Followed up by Duty Manager",
            }
          : f,
      ),
    }));
  },

  syncLostFoundClaimStatus(
    itemName: string,
    adminStatus: "Stored" | "Claimed" | "Disposed",
  ): void {
    const normalizedItem = itemName.replace(/\s*\(Guest Claim\)\s*$/i, "").trim().toLowerCase();
    const mappedStatus: GuestLostFoundClaim["status"] =
      adminStatus === "Claimed"
        ? "Returned"
        : adminStatus === "Stored"
          ? "Found & Stored"
          : "Shipped";
    updateGuestState((prev) => {
      let changed = false;
      const lostFoundClaims = prev.lostFoundClaims.map((claim) => {
        if (claim.itemDescription.trim().toLowerCase() === normalizedItem) {
          changed = true;
          return { ...claim, status: mappedStatus };
        }
        return claim;
      });
      return changed ? { ...prev, lostFoundClaims } : prev;
    });
  },

  resolveExtensionRequest(
    id: string,
    decision: "Approved" | "Declined",
    bookingId?: string,
    chargeNpr?: number,
    optionLabel?: string,
  ): void {
    const existing = clientGuestState.extensionRequests.find((e) => e.id === id);
    if (!existing) return;
    const wasPending = existing.status === "Pending Approval";
    updateGuestState((prev) => ({
      ...prev,
      extensionRequests: prev.extensionRequests.map((e) =>
        e.id === id ? { ...e, status: decision } : e,
      ),
    }));
    const targetBookingId = bookingId ?? existing.bookingId;
    const fee = chargeNpr ?? existing.estimatedCostNpr;
    if (decision === "Approved" && wasPending && fee > 0 && targetBookingId) {
      hotelActions.addBookingExtraCharge(
        targetBookingId,
        "Early/Late Fee",
        optionLabel ?? existing.option,
        fee,
      );
    }
  },

  sendAdminChatReply(text: string, senderName: string): void {
    const clean = text.trim();
    if (!clean) return;
    const time = formatNowLabel().slice(11);
    updateGuestState((prev) => ({
      ...prev,
      unreadGuestChatCount: 0,
      chatMessages: [
        ...prev.chatMessages,
        {
          id: `CHT-${prev.chatMessages.length + 1}`,
          sender: "desk",
          senderName: senderName || "Front Desk",
          text: clean,
          time,
        },
      ],
    }));
  },

  markCheckInReviewed(bookingId: string): void {
    updateGuestState((prev) => {
      const existing = prev.checkIns[bookingId];
      if (!existing) return prev;
      return {
        ...prev,
        checkIns: {
          ...prev.checkIns,
          [bookingId]: { ...existing, reviewed: true },
        },
      };
    });
    hotelActions.verifyBookingKyc(bookingId);
  },

  submitPaymentProof(input: {
    bookingId: string;
    guestName: string;
    roomNumber: string;
    amountNpr: number;
    tipNpr: number;
    paymentMethod: string;
    proofDataUrl?: string;
    proofFileName?: string;
  }): void {
    const existingList = clientGuestState.paymentSubmissions ?? [];
    const entry: GuestPaymentSubmission = {
      id: generateNextId(
        "PAY-",
        existingList.map((p) => p.id),
        101,
      ),
      bookingId: input.bookingId,
      guestName: input.guestName,
      roomNumber: input.roomNumber,
      amountNpr: input.amountNpr,
      tipNpr: input.tipNpr,
      paymentMethod: input.paymentMethod,
      proofDataUrl: input.proofDataUrl,
      proofFileName: input.proofFileName,
      status: "Pending Verification",
      submittedAt: formatNowLabel(),
    };
    updateGuestState((prev) => ({
      ...prev,
      paymentSubmissions: [entry, ...(prev.paymentSubmissions ?? [])],
    }));
  },

  verifyPaymentSubmission(id: string): void {
    updateGuestState((prev) => ({
      ...prev,
      paymentSubmissions: (prev.paymentSubmissions ?? []).map((p) =>
        p.id === id ? { ...p, status: "Verified" } : p,
      ),
    }));
  },

  submitExpressCheckout(input: {
    bookingId: string;
    guestName: string;
    roomNumber: string;
    needBellboy: boolean;
  }): void {
    const existingList = clientGuestState.expressCheckouts ?? [];
    const entry: GuestExpressCheckoutNotice = {
      id: generateNextId(
        "EXC-",
        existingList.map((e) => e.id),
        101,
      ),
      bookingId: input.bookingId,
      guestName: input.guestName,
      roomNumber: input.roomNumber,
      needBellboy: input.needBellboy,
      acknowledged: false,
      submittedAt: formatNowLabel(),
    };
    updateGuestState((prev) => ({
      ...prev,
      expressCheckouts: [entry, ...(prev.expressCheckouts ?? [])],
    }));
  },

  acknowledgeExpressCheckout(id: string): void {
    updateGuestState((prev) => ({
      ...prev,
      expressCheckouts: (prev.expressCheckouts ?? []).map((e) =>
        e.id === id ? { ...e, acknowledged: true } : e,
      ),
    }));
  },

  updateLostFoundClaimStatus(id: string, status: GuestLostFoundClaim["status"]): void {
    updateGuestState((prev) => ({
      ...prev,
      lostFoundClaims: prev.lostFoundClaims.map((c) =>
        c.id === id ? { ...c, status } : c,
      ),
    }));
  },

  updateSmartRoom(patch: Partial<SmartRoomState>): void {
    updateGuestState((prev) => ({
      ...prev,
      smartRoom: { ...prev.smartRoom, ...patch },
    }));
  },

  setDemoHour(hour: number): void {
    updateGuestState((prev) => ({
      ...prev,
      activeHourOfDay: Math.max(0, Math.min(23, hour)),
    }));
  },
};

export function checkFacilityOpen(
  openHour: number,
  closeHour: number,
  currentHour: number,
): boolean {
  return currentHour >= openHour && currentHour < closeHour;
}

export function clearEmptyPayments(method: PaymentMethod): boolean {
  return Boolean(method);
}
