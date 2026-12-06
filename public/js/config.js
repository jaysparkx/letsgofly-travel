// Site settings. Change these, not the code.
window.LGF_CONFIG = {
  // "demo"  = sample prices generated in the browser (no API keys needed)
  // "live"  = real prices from Duffel (flights) and LiteAPI (hotels) through the Netlify functions
  mode: "demo",

  // Office WhatsApp number in international format, digits only (964 + number without the leading 0).
  // Empty = no WhatsApp links on the site. Fill in the real office number before going live.
  whatsapp: "",

  // Shown in the header and office section. Placeholders: replace with the real details.
  phoneDisplay: "0770XXXXXXXX",
  office: {
    ar: { address: "بغداد، الكرادة داخل (العنوان الكامل هنا)", hours: "السبت إلى الخميس، 9 صباحاً حتى 9 مساءً" },
    en: { address: "Karrada, Baghdad (full address here)", hours: "Saturday to Thursday, 9am to 9pm" }
  },

  currency: "USD",
  // Rough rate for showing an IQD figure next to USD prices. Update when the market rate moves.
  iqdPerUsd: 1310,

  endpoints: {
    flights: "/.netlify/functions/flights",
    hotels: "/.netlify/functions/hotels",
    book: "/.netlify/functions/book"
  }
};
