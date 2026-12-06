// Reference data: airports, airlines, cities and the demo hotel list.
// In live mode the hotel list and prices come from LiteAPI; this file only feeds the dropdowns and demo mode.

// Unsplash image URL at a given width.
window.LGF_IMG = (id, w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=72`;

window.LGF_DATA = {
  origins: [
    { code: "BGW", ar: "بغداد", en: "Baghdad" },
    { code: "EBL", ar: "أربيل", en: "Erbil" },
    { code: "BSR", ar: "البصرة", en: "Basra" },
    { code: "NJF", ar: "النجف", en: "Najaf" },
    { code: "ISU", ar: "السليمانية", en: "Sulaymaniyah" }
  ],

  destinations: [
    { code: "IST", photo: "photo-1589561454226-796a8aa89b05", city: "istanbul", ar: "إسطنبول", en: "Istanbul", country: "TR", base: 210, hours: 3.4, color: ["#b8452b", "#e7a15a"] },
    { code: "DXB", photo: "photo-1512453979798-5ea266f8880c", city: "dubai",    ar: "دبي",     en: "Dubai",    country: "AE", base: 190, hours: 2.3, color: ["#1d6f8c", "#7cc4c9"] },
    { code: "AYT", photo: "photo-1648325129746-abcc1b872380", city: "antalya",  ar: "أنطاليا", en: "Antalya",  country: "TR", base: 240, hours: 3.0, color: ["#0e6b8c", "#4fb7a5"] },
    { code: "CAI", photo: "photo-1719659018185-8a239c35fb4a", city: "cairo",    ar: "القاهرة", en: "Cairo",    country: "EG", base: 260, hours: 2.9, color: ["#a8762a", "#e3c07b"] },
    { code: "BEY", photo: "photo-1622142354474-5d8ec097c915", city: "beirut",   ar: "بيروت",   en: "Beirut",   country: "LB", base: 230, hours: 1.9, color: ["#2d5d4a", "#8bbd8f"] },
    { code: "AMM", photo: "photo-1786328349879-bca5b28f9f3d", city: "amman",    ar: "عمّان",   en: "Amman",    country: "JO", base: 170, hours: 1.6, color: ["#7a4b3a", "#c99a7d"] },
    { code: "TZX", photo: "photo-1639766149153-33de8c4906b5", city: "trabzon",  ar: "طرابزون", en: "Trabzon",  country: "TR", base: 250, hours: 2.4, color: ["#2f6a3b", "#9fc37a"] },
    { code: "KUL", photo: "photo-1596422846543-75c6fc197f07", city: "kualalumpur", ar: "كوالالمبور", en: "Kuala Lumpur", country: "MY", base: 520, hours: 8.5, color: ["#3a3f8f", "#8d8fd6"] }
  ],


  // Unsplash photos (free licence). Destinations above use `photo`; demo hotels pick from this pool.
  // In live mode LiteAPI returns each hotel's own photos instead.
  hotelPhotos: [
    "photo-1618773928121-c32242e63f39", "photo-1631049307264-da0ec9d70304", "photo-1759328257280-28bdb3050be3",
    "photo-1582719478250-c89cae4dc85b", "photo-1611892440504-42a792e24d32", "photo-1551882547-ff40c63fe5fa",
    "photo-1629140727571-9b5c6f6267b4", "photo-1631049552057-403cdb8f0658", "photo-1566665797739-1674de7a421a",
    "photo-1621293954908-907159247fc8", "photo-1590490360182-c33d57733427", "photo-1578683010236-d716f9a3f461",
    "photo-1496417263034-38ec4f0b665a", "photo-1568495248636-6432b97bd949"
  ],

  // Demo airlines. `routes` = destinations they fly to directly from Iraq in the demo; others get a connection.
  airlines: [
    { code: "IA", ar: "الخطوط الجوية العراقية", en: "Iraqi Airways", color: "#0f5a3a", routes: ["IST", "DXB", "AYT", "CAI", "BEY", "AMM"], f: 1.0 },
    { code: "TK", ar: "الخطوط التركية", en: "Turkish Airlines", color: "#c8102e", routes: ["IST", "AYT", "TZX"], hub: "IST", f: 1.18 },
    { code: "PC", ar: "بيغاسوس", en: "Pegasus", color: "#f4b000", routes: ["IST", "AYT", "TZX"], hub: "SAW", f: 0.82 },
    { code: "FZ", ar: "فلاي دبي", en: "flydubai", color: "#1a4b8c", routes: ["DXB"], hub: "DXB", f: 0.95 },
    { code: "QR", ar: "القطرية", en: "Qatar Airways", color: "#5c0632", routes: [], hub: "DOH", f: 1.35 },
    { code: "RJ", ar: "الملكية الأردنية", en: "Royal Jordanian", color: "#2b2b2b", routes: ["AMM"], hub: "AMM", f: 1.05 },
    { code: "MS", ar: "مصر للطيران", en: "EgyptAir", color: "#0b3d91", routes: ["CAI"], hub: "CAI", f: 1.0 },
    { code: "ME", ar: "طيران الشرق الأوسط", en: "Middle East Airlines", color: "#0a7a3d", routes: ["BEY"], hub: "BEY", f: 1.1 }
  ],

  // Demo hotels per city. area / stars / score are illustrative.
  hotels: {
    istanbul: [
      { name: "Grand Hyatt Istanbul", stars: 5, area: { ar: "تقسيم", en: "Taksim" }, score: 8.8, base: 210, amen: ["breakfast", "pool", "spa"] },
      { name: "Concept Pera Hotel", stars: 3, area: { ar: "بي أوغلو", en: "Beyoğlu" }, score: 8.7, base: 74, amen: ["breakfast", "wifi"] },
      { name: "Holiday Inn Istanbul City", stars: 5, area: { ar: "توب كابي", en: "Topkapı" }, score: 8.2, base: 96, amen: ["breakfast", "pool", "family"] },
      { name: "Alfa Hotel", stars: 3, area: { ar: "لالالي", en: "Laleli" }, score: 6.1, base: 45, amen: ["wifi"] },
      { name: "Hilton Istanbul Bomonti", stars: 5, area: { ar: "بومونتي", en: "Bomonti" }, score: 8.9, base: 165, amen: ["breakfast", "pool", "spa", "parking"] },
      { name: "Sura Hagia Sophia", stars: 4, area: { ar: "المدينة القديمة", en: "Old City" }, score: 9.0, base: 120, amen: ["breakfast", "family"] },
      { name: "Wyndham Grand Kalamış", stars: 5, area: { ar: "الجانب الآسيوي", en: "Asian Side" }, score: 8.6, base: 140, amen: ["breakfast", "pool", "spa"] },
      { name: "Ramada Laleli", stars: 4, area: { ar: "لالالي", en: "Laleli" }, score: 7.7, base: 62, amen: ["breakfast", "wifi"] },
      { name: "Taksim Gonen Hotel", stars: 4, area: { ar: "تقسيم", en: "Taksim" }, score: 8.4, base: 88, amen: ["breakfast", "wifi"] },
      { name: "Peninsula Istanbul", stars: 5, area: { ar: "غالاتا بورت", en: "Galataport" }, score: 9.3, base: 420, amen: ["breakfast", "pool", "spa"] }
    ],
    dubai: [
      { name: "Rove Downtown", stars: 3, area: { ar: "داون تاون", en: "Downtown" }, score: 8.7, base: 85, amen: ["pool", "wifi"] },
      { name: "JW Marriott Marquis", stars: 5, area: { ar: "الخليج التجاري", en: "Business Bay" }, score: 8.8, base: 190, amen: ["breakfast", "pool", "spa"] },
      { name: "Citymax Bur Dubai", stars: 3, area: { ar: "بر دبي", en: "Bur Dubai" }, score: 7.9, base: 55, amen: ["pool", "wifi"] },
      { name: "Atlantis The Palm", stars: 5, area: { ar: "نخلة جميرا", en: "Palm Jumeirah" }, score: 9.0, base: 380, amen: ["breakfast", "pool", "spa", "family"] },
      { name: "Al Khoory Atrium", stars: 4, area: { ar: "البرشاء", en: "Al Barsha" }, score: 8.3, base: 72, amen: ["breakfast", "pool"] },
      { name: "Hilton Dubai Jumeirah", stars: 5, area: { ar: "جي بي آر", en: "JBR" }, score: 8.5, base: 210, amen: ["breakfast", "pool", "family"] }
    ],
    antalya: [
      { name: "Rixos Downtown Antalya", stars: 5, area: { ar: "كونيالتي", en: "Konyaaltı" }, score: 8.9, base: 230, amen: ["breakfast", "pool", "spa", "family"] },
      { name: "Akra Hotel", stars: 5, area: { ar: "لارا", en: "Lara" }, score: 9.0, base: 190, amen: ["breakfast", "pool", "spa"] },
      { name: "Lara Barut Collection", stars: 5, area: { ar: "لارا", en: "Lara" }, score: 9.2, base: 310, amen: ["breakfast", "pool", "family"] },
      { name: "Ozkaymak Falez", stars: 5, area: { ar: "كونيالتي", en: "Konyaaltı" }, score: 8.5, base: 140, amen: ["breakfast", "pool"] },
      { name: "Mediterra Art Hotel", stars: 3, area: { ar: "كاليتشي", en: "Kaleiçi" }, score: 8.8, base: 70, amen: ["breakfast", "wifi"] }
    ],
    cairo: [
      { name: "Four Seasons Nile Plaza", stars: 5, area: { ar: "جاردن سيتي", en: "Garden City" }, score: 9.1, base: 260, amen: ["breakfast", "pool", "spa"] },
      { name: "Steigenberger El Tahrir", stars: 4, area: { ar: "وسط البلد", en: "Downtown" }, score: 8.4, base: 95, amen: ["breakfast", "pool"] },
      { name: "Pyramisa Suites", stars: 4, area: { ar: "الدقي", en: "Dokki" }, score: 7.4, base: 60, amen: ["breakfast", "pool"] },
      { name: "Marriott Mena House", stars: 5, area: { ar: "الجيزة", en: "Giza" }, score: 9.0, base: 220, amen: ["breakfast", "pool", "family"] }
    ],
    beirut: [
      { name: "Le Gray", stars: 5, area: { ar: "وسط بيروت", en: "Downtown" }, score: 8.9, base: 240, amen: ["breakfast", "pool", "spa"] },
      { name: "Hilton Beirut Habtoor", stars: 5, area: { ar: "سن الفيل", en: "Sin El Fil" }, score: 8.4, base: 150, amen: ["breakfast", "pool"] },
      { name: "Gems Hotel", stars: 4, area: { ar: "الحمرا", en: "Hamra" }, score: 8.1, base: 80, amen: ["breakfast", "wifi"] }
    ],
    amman: [
      { name: "The House Boutique Suites", stars: 4, area: { ar: "الشميساني", en: "Shmeisani" }, score: 8.8, base: 85, amen: ["breakfast", "wifi"] },
      { name: "Fairmont Amman", stars: 5, area: { ar: "الدوار السادس", en: "6th Circle" }, score: 9.0, base: 200, amen: ["breakfast", "pool", "spa"] },
      { name: "Toledo Amman Hotel", stars: 4, area: { ar: "جبل عمّان", en: "Jabal Amman" }, score: 7.8, base: 65, amen: ["breakfast"] }
    ],
    trabzon: [
      { name: "Radisson Blu Trabzon", stars: 5, area: { ar: "المركز", en: "Center" }, score: 8.6, base: 120, amen: ["breakfast", "pool", "spa"] },
      { name: "Uzungöl Inan Kardeşler", stars: 4, area: { ar: "أوزنجول", en: "Uzungöl" }, score: 8.3, base: 95, amen: ["breakfast", "family"] },
      { name: "Novotel Trabzon", stars: 4, area: { ar: "يومرا", en: "Yomra" }, score: 8.5, base: 90, amen: ["breakfast", "pool"] }
    ],
    kualalumpur: [
      { name: "Traders Hotel KL", stars: 5, area: { ar: "KLCC", en: "KLCC" }, score: 8.9, base: 120, amen: ["breakfast", "pool", "spa"] },
      { name: "Ibis Styles Fraser", stars: 3, area: { ar: "بوكيت بينتانغ", en: "Bukit Bintang" }, score: 7.6, base: 40, amen: ["wifi"] },
      { name: "Pavilion Hotel", stars: 5, area: { ar: "بوكيت بينتانغ", en: "Bukit Bintang" }, score: 8.8, base: 150, amen: ["breakfast", "pool", "family"] }
    ]
  }
};
