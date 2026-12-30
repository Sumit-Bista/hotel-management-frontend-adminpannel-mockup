export type RoomCategory = "Garden" | "Farm View" | "Family";
export type RoomStatus =
  | "Vacant Clean"
  | "Occupied"
  | "Vacant Dirty"
  | "Inspected"
  | "Out of Order";

export type BookingSource =
  | "Direct Website"
  | "Walk-in"
  | "Phone/WhatsApp"
  | "Booking.com"
  | "Agoda"
  | "Expedia"
  | "Airbnb"
  | "MakeMyTrip"
  | "Goibibo"
  | "Corporate"
  | "Travel/Trekking Agency"
  | "Group/Tour Series";

export type StayType = "Overnight" | "Day-Use";
export type MealPlan = "EP" | "BB" | "MAP" | "AP";
export type TariffTier = "Nepali" | "SAARC" | "Foreigner" | "B2B Agency Net";

export type PaymentStatus = "Paid" | "Partial" | "Unpaid";
export type BookingStatus = "Confirmed" | "Checked-In" | "Checked-Out" | "Cancelled";

export type HousekeepingCondition =
  | "Dirty"
  | "In-Progress"
  | "Clean"
  | "Inspected"
  | "Out of Order";
export type HousekeepingPriority = "Normal" | "Urgent";

export type ExtraChargeCategory =
  | "Restaurant/Bar"
  | "Room Service"
  | "Minibar"
  | "Laundry"
  | "Spa/Activities"
  | "Airport Transfer"
  | "Banquets/Events"
  | "Early/Late Fee";

export type PaymentMethod =
  | "Cash"
  | "Card"
  | "eSewa"
  | "Khalti"
  | "Fonepay QR"
  | "ConnectIPS"
  | "IME Pay"
  | "OTA Virtual Card"
  | "City Ledger";

export type UserRole =
  | "Owner"
  | "GM"
  | "Front Desk Officer"
  | "Night Auditor"
  | "F&B Cashier"
  | "Captain/Waiter"
  | "Storekeeper"
  | "Housekeeping Supervisor"
  | "Accountant";

export type CurrencyCode = "NPR" | "USD" | "EUR" | "GBP" | "INR";
export type IdType =
  | "Passport"
  | "Citizenship"
  | "Indian Voter ID"
  | "National ID"
  | "Driver's License";

export type CalendarMode = "AD" | "BS";

export interface PropertyBranch {
  id: string;
  name: string;
  location: string;
  tier: "Boutique" | "5-Star Luxury" | "Resort";
  occupancyPct: number;
  adrNpr: number;
  revparNpr: number;
  cashFlowNpr: number;
  inventoryValueNpr: number;
}

export interface HotelSettings {
  activePropertyId: string;
  hotelName: string;
  address: string;
  phone: string;
  email: string;
  panNumber: string;
  vatNumber: string;
  fiscalYear: string;
  defaultCheckInTime: string;
  defaultCheckOutTime: string;
  currency: CurrencyCode;
  calendarMode: CalendarMode;
  vatRate: number;
  luxuryTaxRate: number;
  luxuryTaxEnabled: boolean;
  smartRoomEnabled?: boolean;
  staffDiscountLimitPct: number;
  activeRole: UserRole;
  offlineMode: boolean;
  nrbRates: Record<CurrencyCode, number>;
}

export interface StaffMember {
  id: string;
  name: string;
  role: UserRole;
  department: "Front Office" | "F&B" | "Housekeeping" | "Engineering" | "Accounts" | "Management";
  shift: "Morning" | "Evening" | "Night" | "Split";
  shiftHours: string;
  phone: string;
  active: boolean;
  biometricStatus: "Clocked In" | "Clocked Out" | "On Leave";
  overtimeHours: number;
  nightShiftsCount: number;
  leaveBalance: number;
  basicSalary: number;
  gradeIncrement: number;
  allowances: number;
  ssfEnrolled: boolean;
  mealDeduction: number;
  advanceDeduction: number;
  tipsShare: number;
}

export interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  category: RoomCategory;
  bedType: string;
  maxGuests: number;
  nightlyRateNpr: number;
  amenities: string[];
  status: RoomStatus;
}

export interface Guest {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  nationality: string;
  idType: IdType;
  idNumber: string;
  visaNumber: string;
  visaExpiry: string;
  idScanAttached: boolean;
  idScanName: string;
  addressNationality: string;
  stayCount: number;
  vip: boolean;
  blacklisted: boolean;
  blacklistReason: string;
  dietaryPreference: string;
  roomPreference: string;
  loyaltyPoints: number;
  fnmisStatus: "Synced" | "Pending" | "Not Required";
  notes: string;
}

export interface GuestMessageLog {
  id: string;
  guestName: string;
  channel: "WhatsApp" | "SMS" | "Email";
  trigger: "Pre-Arrival" | "Post-Checkout" | "Custom";
  content: string;
  sentAt: string;
}

export interface Booking {
  id: string;
  guestId?: string;
  guestName: string;
  phone: string;
  email: string;
  nationality: string;
  roomType: RoomCategory;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  adults: number;
  children: number;
  source: BookingSource;
  stayType: StayType;
  mealPlan: MealPlan;
  tariffTier: TariffTier;
  baseRateNpr: number;
  rateOverrideNpr?: number;
  overrideReason?: string;
  complimentaryNights: number;
  discountPct: number;
  earlyLateFeeNpr: number;
  splitFolio: boolean;
  cityLedgerAccountId?: string;
  kycVerified: boolean;
  fnmisSynced: boolean;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  totalAmountNpr: number;
  specialRequests: string;
}

export interface OtaChannel {
  id: string;
  name: "Booking.com" | "Agoda" | "Expedia" | "Airbnb" | "MakeMyTrip" | "Goibibo";
  connected: boolean;
  commissionPct: number;
  minStay: number;
  stopSell: boolean;
  bookingsCount: number;
  revenueNpr: number;
  cancellations: number;
  noShows: number;
  lastSynced: string;
}

export interface RatePlan {
  id: string;
  name: string;
  season: "Spring/Autumn Peak" | "Monsoon/Winter Off" | "Weekend Surge" | "All Year";
  tier: TariffTier;
  adjustmentPct: number;
  active: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: "Food" | "Bar/Liquor" | "Beverage" | "Spa/Activity";
  priceNpr: number;
  happyHourPriceNpr: number;
  isImportedLiquor: boolean;
  linkedStoreItemId?: string;
  recipeQty?: number;
}

export interface PosTable {
  id: string;
  label: string;
  zone: "Main Dining" | "Bar" | "Garden" | "Room Service";
  seats: number;
  status: "Free" | "Occupied" | "Needs Cleaning" | "Merged";
  mergedWith?: string;
  guestName?: string;
  roomNumber?: string;
  seatedCount?: number;
}

export interface KitchenTicketItem {
  menuItemId: string;
  name: string;
  qty: number;
  unitPriceNpr: number;
  isImportedLiquor: boolean;
}

export interface KitchenTicket {
  id: string;
  ticketNumber: string;
  kind: "KOT" | "BOT";
  tableId: string;
  tableLabel: string;
  source: "POS Waiter" | "In-Room QR";
  roomNumber?: string;
  guestName?: string;
  items: KitchenTicketItem[];
  status: "Pending" | "Preparing" | "Ready" | "Served" | "Posted to Room" | "Settled" | "Voided";
  voidReason?: string;
  discountAmtNpr: number;
  paymentMethod?: PaymentMethod;
  createdAt: string;
  createdBy: string;
}

export interface BanquetHall {
  id: string;
  name: string;
  capacity: number;
  baseRateNpr: number;
}

export interface BanquetEvent {
  id: string;
  beoNumber: string;
  hallId: string;
  hallName: string;
  eventName: string;
  clientName: string;
  clientPhone: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  packagePerPlateNpr: number;
  avAddonsNpr: number;
  decorAddonsNpr: number;
  advancePaidNpr: number;
  status: "Tentative" | "Confirmed" | "Completed" | "Cancelled";
  notes: string;
}

export interface HousekeepingTask {
  id: string;
  roomNumber: string;
  condition: HousekeepingCondition;
  assignedStaff: string;
  shift: "Morning" | "Evening" | "Night";
  priority: HousekeepingPriority;
  linenStatus: "Fresh" | "In Laundry" | "Replaced";
  checklist: {
    bedMade: boolean;
    bathSanitized: boolean;
    minibarChecked: boolean;
    amenitiesRestocked: boolean;
  };
  minibarPosted: boolean;
  lastUpdated: string;
  notes: string;
}

export interface LostFoundItem {
  id: string;
  roomNumber: string;
  itemName: string;
  foundBy: string;
  foundDate: string;
  status: "Stored" | "Claimed" | "Disposed";
  notes: string;
}

export interface MaintenanceTicket {
  id: string;
  roomNumber?: string;
  equipment: "AC" | "Geyser" | "Generator" | "Elevator" | "Pool Pump" | "Plumbing/Other";
  issue: string;
  assignedStaff: string;
  priority: HousekeepingPriority;
  status: "Open" | "In Progress" | "Resolved";
  repairCostNpr: number;
  blocksRoom: boolean;
  createdAt: string;
}

export type StoreName = "Main Store" | "Kitchen" | "Bar" | "Housekeeping" | "Engineering";

export interface StoreItem {
  id: string;
  store: StoreName;
  name: string;
  unit: string;
  currentStock: number;
  theoreticalStock: number;
  parLevel: number;
  lastUnitRateNpr: number;
  previousUnitRateNpr: number;
  vendorName: string;
}

export interface StoreTransaction {
  id: string;
  type: "PO" | "GRN" | "Issue" | "Return" | "Wastage";
  store: StoreName;
  itemId: string;
  itemName: string;
  qty: number;
  unitRateNpr: number;
  rateAlert: boolean;
  reason: string;
  date: string;
  recordedBy: string;
}

export interface ExtraCharge {
  id: string;
  category: ExtraChargeCategory;
  description: string;
  amountNpr: number;
}

export interface CreditNote {
  id: string;
  number: string;
  amountNpr: number;
  reason: string;
  date: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  fiscalYear: string;
  bookingRef: string;
  guestName: string;
  roomNumber: string;
  department: "Rooms" | "F&B" | "Banquets" | "Spa";
  roomChargesNpr: number;
  extraCharges: ExtraCharge[];
  discountNpr: number;
  applyLuxuryTax: boolean;
  applyVat: boolean;
  voluntaryTipNpr: number;
  currency: CurrencyCode;
  exchangeRateToNpr: number;
  paidAmountNpr: number;
  paymentMethod: PaymentMethod;
  splitToCityLedger: boolean;
  cityLedgerAccountId?: string;
  cbmsSynced: boolean;
  finalized: boolean;
  creditNotes: CreditNote[];
  status: PaymentStatus;
  issuedDate: string;
  notes: string;
}

export interface CityLedgerAccount {
  id: string;
  companyName: string;
  category: "Corporate" | "Travel/Trekking Agency" | "Airline" | "INGO";
  creditLimitNpr: number;
  currentBalanceNpr: number;
  aging0to30Npr: number;
  aging31to60Npr: number;
  aging61PlusNpr: number;
  contactEmail: string;
}

export interface ForexLedgerEntry {
  id: string;
  date: string;
  guestName: string;
  passportNumber: string;
  currency: CurrencyCode;
  foreignAmount: number;
  nrbRate: number;
  nprEquivalent: number;
  receiptNo: string;
}

export interface CashierShift {
  id: string;
  cashierName: string;
  shift: "Morning" | "Evening" | "Night";
  date: string;
  openingFloatNpr: number;
  cashSalesNpr: number;
  digitalSalesNpr: number;
  cardSalesNpr: number;
  refundsNpr: number;
  actualCashCountedNpr: number;
  closed: boolean;
}

export interface NightAuditRun {
  id: string;
  businessDate: string;
  closedBy: string;
  closedAt: string;
  roomsPosted: number;
  noShowsFlagged: number;
  totalRevenueNpr: number;
  status: "Open" | "Closed";
}

export interface AccountingEntry {
  id: string;
  date: string;
  type: "Journal" | "Vendor Payable" | "TDS";
  accountDebit: string;
  accountCredit: string;
  vendorName?: string;
  amountNpr: number;
  tdsAmountNpr: number;
  vatAmountNpr: number;
  description: string;
}

export interface ComplianceLicense {
  id: string;
  name: string;
  authority: string;
  licenseNumber: string;
  expiryDate: string;
  category: "Tourism" | "Excise/Liquor" | "Food/Hygiene" | "Safety" | "Tax/Municipality";
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userRole: UserRole;
  userName: string;
  action: string;
  module: string;
  detail: string;
  reason?: string;
}

export interface OfflineQueueItem {
  id: string;
  timestamp: string;
  module: string;
  summary: string;
}

export interface HotelState {
  today: string;
  settings: HotelSettings;
  properties: PropertyBranch[];
  staff: StaffMember[];
  rooms: Room[];
  guests: Guest[];
  guestMessages: GuestMessageLog[];
  bookings: Booking[];
  otaChannels: OtaChannel[];
  ratePlans: RatePlan[];
  menuItems: MenuItem[];
  posTables: PosTable[];
  kitchenTickets: KitchenTicket[];
  banquetHalls: BanquetHall[];
  banquetEvents: BanquetEvent[];
  housekeeping: HousekeepingTask[];
  lostFound: LostFoundItem[];
  maintenanceTickets: MaintenanceTicket[];
  storeItems: StoreItem[];
  storeTransactions: StoreTransaction[];
  invoices: Invoice[];
  cityLedger: CityLedgerAccount[];
  forexLedger: ForexLedgerEntry[];
  cashierShifts: CashierShift[];
  nightAudit: NightAuditRun;
  accountingEntries: AccountingEntry[];
  licenses: ComplianceLicense[];
  auditLogs: AuditLogEntry[];
  offlineQueue: OfflineQueueItem[];
}
