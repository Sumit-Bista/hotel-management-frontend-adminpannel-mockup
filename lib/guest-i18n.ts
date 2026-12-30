import type { GuestLocale } from "./guest-types";

export interface GuestDictionary {
  brandSubtitle: string;
  navHome: string;
  navRooms: string;
  navCheckIn: string;
  navDining: string;
  navServices: string;
  navBilling: string;
  navConcierge: string;
  navProfile: string;
  navSmartRoom: string;
  navMore: string;
  signOut: string;
  welcome: string;
  activeStay: string;
  wifiTitle: string;
  copyPassword: string;
  copied: string;
  showWifiQr: string;
  quickActions: string;
  orderFood: string;
  housekeeping: string;
  reportIssue: string;
  chatDesk: string;
  callReception: string;
  whatsappDesk: string;
  propertyHours: string;
  openNow: string;
  closedNow: string;
  activeRequests: string;
  noActiveRequests: string;
  dndLabel: string;
  dndOn: string;
  dndOff: string;
  chargeToRoom: string;
  payNow: string;
  submit: string;
  switchStay: string;
  roomLabel: string;
  checkInLabel: string;
  checkOutLabel: string;
  mealPlanLabel: string;
  languageLabel: string;
}

export const GUEST_LOCALES: Array<{ code: GuestLocale; label: string; nativeLabel: string }> = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "ne", label: "Nepali", nativeLabel: "नेपाली" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
];

export const GUEST_DICTIONARY: Record<GuestLocale, GuestDictionary> = {
  en: {
    brandSubtitle: "Guest Stay Portal",
    navHome: "Home",
    navRooms: "Rooms",
    navCheckIn: "Check-In",
    navDining: "Food & Spa",
    navServices: "Room Services",
    navBilling: "Bill & Checkout",
    navConcierge: "Chat & Help",
    navProfile: "Feedback & Profile",
    navSmartRoom: "Smart Room",
    navMore: "More",
    signOut: "Switch Booking",
    welcome: "Welcome,",
    activeStay: "Your Stay",
    wifiTitle: "Hotel Wi-Fi",
    copyPassword: "Copy Password",
    copied: "Copied",
    showWifiQr: "Wi-Fi QR",
    quickActions: "Quick Actions",
    orderFood: "Order Food",
    housekeeping: "Room Cleaning",
    reportIssue: "Report a Problem",
    chatDesk: "Front Desk Chat",
    callReception: "Call Reception",
    whatsappDesk: "WhatsApp Front Desk",
    propertyHours: "Opening Hours",
    openNow: "Open Now",
    closedNow: "Closed",
    activeRequests: "Open Requests",
    noActiveRequests: "No open orders or requests right now.",
    dndLabel: "Do Not Disturb",
    dndOn: "Do Not Disturb On",
    dndOff: "Room Ready",
    chargeToRoom: "Add to Room Bill",
    payNow: "Pay Now",
    submit: "Submit",
    switchStay: "Find Another Stay",
    roomLabel: "Room",
    checkInLabel: "Check-In",
    checkOutLabel: "Check-Out",
    mealPlanLabel: "Meal Plan",
    languageLabel: "Language",
  },
  ne: {
    brandSubtitle: "अतिथि सेवा पोर्टल",
    navHome: "गृहपृष्ठ",
    navRooms: "कोठाहरू",
    navCheckIn: "चेक-इन र केवाईसी",
    navDining: "खाना र स्पा",
    navServices: "कोठा सेवा",
    navBilling: "बिल र चेक-आउट",
    navConcierge: "सम्पर्क र यात्रा",
    navProfile: "प्रतिक्रिया र प्रोफाइल",
    navSmartRoom: "स्मार्ट कोठा",
    navMore: "अन्य",
    signOut: "बुकिङ बदल्नुहोस्",
    welcome: "नमस्ते,",
    activeStay: "तपाईंको बसाइ",
    wifiTitle: "होटल वाइफाइ",
    copyPassword: "पासवर्ड कपी",
    copied: "कपी भयो",
    showWifiQr: "वाइफाइ QR",
    quickActions: "द्रुत सेवाहरू",
    orderFood: "खाना अर्डर",
    housekeeping: "सफाइ अनुरोध",
    reportIssue: "समस्या रिपोर्ट",
    chatDesk: "फ्रन्ट डेस्क च्याट",
    callReception: "रिसेप्सनमा फोन",
    whatsappDesk: "ह्वाट्सएप सम्पर्क",
    propertyHours: "सुविधा समय",
    openNow: "खुला छ",
    closedNow: "बन्द छ",
    activeRequests: "सक्रिय अनुरोधहरू",
    noActiveRequests: "अहिले कुनै बाँकी अर्डर वा अनुरोध छैन।",
    dndLabel: "डिस्टर्ब नगर्नुहोस् (DND)",
    dndOn: "DND सक्रिय",
    dndOff: "सामान्य अवस्था",
    chargeToRoom: "कोठा बिलमा जोड्नुहोस्",
    payNow: "अहिले भुक्तानी",
    submit: "पठाउनुहोस्",
    switchStay: "अर्को बुकिङ खोज्नुहोस्",
    roomLabel: "कोठा",
    checkInLabel: "चेक-इन",
    checkOutLabel: "चेक-आउट",
    mealPlanLabel: "खाना योजना",
    languageLabel: "भाषा",
  },
  hi: {
    brandSubtitle: "अतिथि सेवा पोर्टल",
    navHome: "होम",
    navRooms: "कमरे",
    navCheckIn: "चेक-इन व केवाईसी",
    navDining: "डाइनिंग व स्पा",
    navServices: "रूम सर्विस",
    navBilling: "बिल व चेक-आउट",
    navConcierge: "चैट व ट्रैवल",
    navProfile: "फ़ीडबैक व प्रोफ़ाइल",
    navSmartRoom: "स्मार्ट रूम",
    navMore: "अधिक",
    signOut: "बुकिंग बदलें",
    welcome: "नमस्ते,",
    activeStay: "आपका प्रवास",
    wifiTitle: "होटल वाई-फ़ाई",
    copyPassword: "पासवर्ड कॉपी करें",
    copied: "कॉपी हो गया",
    showWifiQr: "वाई-फ़ाई QR",
    quickActions: "त्वरित सेवाएँ",
    orderFood: "खाना ऑर्डर करें",
    housekeeping: "हाउसकीपिंग",
    reportIssue: "समस्या बताएं",
    chatDesk: "फ़्रंट डेस्क चैट",
    callReception: "रिसेप्शन कॉल",
    whatsappDesk: "व्हाट्सएप सहायता",
    propertyHours: "सुविधा समय",
    openNow: "अभी खुला",
    closedNow: "बंद",
    activeRequests: "सक्रिय अनुरोध",
    noActiveRequests: "अभी कोई लंबित ऑर्डर या अनुरोध नहीं है।",
    dndLabel: "डू नॉट डिस्टर्ब (DND)",
    dndOn: "DND चालू",
    dndOff: "सामान्य मोड",
    chargeToRoom: "रूम बिल में जोड़ें",
    payNow: "अभी भुगतान करें",
    submit: "सबमिट करें",
    switchStay: "दूसरी बुकिंग चुनें",
    roomLabel: "कमरा",
    checkInLabel: "चेक-इन",
    checkOutLabel: "चेक-आउट",
    mealPlanLabel: "मील प्लान",
    languageLabel: "भाषा",
  },
};

export function getGuestCopy(locale: GuestLocale): GuestDictionary {
  return GUEST_DICTIONARY[locale] ?? GUEST_DICTIONARY.en;
}
