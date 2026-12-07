(function () {
  const CFG = window.LGF_CONFIG;
  const D = window.LGF_DATA;
  const API = window.LGF_API;
  const IMG = window.LGF_IMG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const state = {
    lang: localStorage.getItem("lgf_lang") || "ar",
    tab: "flights",
    kind: null,
    query: null,
    offers: [],
    filters: {},
    sort: "cheap"
  };

  // ---------- helpers ----------
  const dict = () => window.LGF_I18N[state.lang] || window.LGF_I18N.ar;
  const t = (k, vars) => {
    let s = dict()[k] ?? window.LGF_I18N.ar[k] ?? k;
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.replaceAll(`{${a}}`, b);
    return s;
  };
  const nm = (o) => (o && typeof o === "object" ? o[state.lang] || o.en : o);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n, cur = CFG.currency) => new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n);
  const iqd = (n) => new Intl.NumberFormat("en-US").format(Math.round((n * CFG.iqdPerUsd) / 1000) * 1000) + " IQD";
  const hhmm = (iso) => iso.slice(11, 16);
  const dayDiff = (a, b) => Math.round((new Date(b.slice(0, 10)) - new Date(a.slice(0, 10))) / 86400000);
  const dur = (m) => (state.lang === "ar" ? `${Math.floor(m / 60)} س ${m % 60} د` : `${Math.floor(m / 60)}h ${m % 60}m`);
  // Spelled-out duration for prose (hero, tiles): "3 ساعات و24 دقيقة" / "3h 24m"
  const durLong = (m) => {
    if (state.lang !== "ar") return dur(m);
    const h = Math.floor(m / 60), mm = m % 60;
    const hs = h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
    return mm ? `${hs} و${mm} دقيقة` : hs;
  };
  const locale = () => (state.lang === "ar" ? "ar-IQ-u-nu-latn" : "en-GB");
  const fmtDate = (s) => new Date(s.slice(0, 10) + "T00:00:00").toLocaleDateString(locale(), { day: "numeric", month: "short" });
  const extraPlaces = [{ code: "SAW", ar: "إسطنبول صبيحة", en: "Istanbul Sabiha" }, { code: "DOH", ar: "الدوحة", en: "Doha" }];
  const ALL_PLACES = [...D.origins, ...D.destinations, ...extraPlaces];
  const place = (code) => { const p = ALL_PLACES.find((x) => x.code === code); return p ? nm(p) : code; };
  const destBy = (code) => D.destinations.find((d) => d.code === code);
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const scoreWord = (s) => t(s >= 9 ? "score.9" : s >= 8 ? "score.8" : s >= 7 ? "score.7" : s >= 6 ? "score.6" : "score.0");
  const fromFare = (d) => Math.round(d.base * 1.42);
  // Only link to WhatsApp once a real office number is configured.
  const waOk = /^\d{11,15}$/.test(CFG.whatsapp || "");

  // ---------- eWAY pay later ----------
  const EW = CFG.eway || { minMonths: 2, maxMonths: 12, defaultMonths: 6, mode: "demo" };
  const ewayLogo = (cls = "") => `<span class="eway-logo ${cls}" aria-label="eWAY"><span>e</span><svg viewBox="0 0 2180 1400" aria-hidden="true"><use href="#eway-w"/></svg><span>AY</span></span>`;
  // Equal monthly parts in whole currency units; any remainder goes on today's payment.
  function ewaySplit(total, months) {
    const monthly = Math.floor(total / months);
    const today = total - monthly * (months - 1);
    const start = new Date();
    const dates = Array.from({ length: months }, (_, i) => { const d = new Date(start); d.setMonth(d.getMonth() + i); return d.toISOString().slice(0, 10); });
    return { months, today, monthly, dates };
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2800);
  }

  // ---------- hero: the photo follows the destination you pick ----------
  let heroKey = null;
  function updateHero() {
    let d, from, meta;
    if (state.tab === "hotels") {
      d = D.destinations.find((x) => x.city === $("#hCity").value) || D.destinations[0];
      from = t("hero.stay");
      meta = t("hero.hotels", { n: (D.hotels[d.city] || []).length });
    } else {
      const to = $("#fTo").value, fr = $("#fFrom").value;
      d = destBy(to) || destBy(fr) || D.destinations[0];
      from = t("hero.from", { from: place(fr) });
      meta = destBy(to) ? t("hero.direct", { t: durLong(Math.round(d.hours * 60)) }) : "";
    }
    $("#heroFrom").textContent = from;
    $("#heroCity").textContent = state.tab === "flights" && !destBy($("#fTo").value) ? place($("#fTo").value) : nm(d);
    $("#heroMeta").textContent = meta;

    if (heroKey === d.photo) return;
    heroKey = d.photo;
    const photo = $("#heroPhoto");
    const url = IMG(d.photo, 1900);
    const img = new Image();
    img.onload = () => {
      if (reduced || !photo.style.backgroundImage) { photo.style.backgroundImage = `url('${url}')`; return; }
      photo.classList.add("fading");
      setTimeout(() => { photo.style.backgroundImage = `url('${url}')`; photo.classList.remove("fading"); }, 300);
    };
    img.src = url;
    $("#heroCredit").href = `https://unsplash.com/photos/${d.photo.replace("photo-", "")}`;
  }

  // ---------- language ----------
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $("#langBtn").textContent = state.lang === "ar" ? "English" : "العربية";
    $("#demoBar").hidden = API.mode === "live";
    $("#phoneLink").textContent = CFG.phoneDisplay;
    if (waOk) $("#phoneLink").href = `https://wa.me/${CFG.whatsapp}`;
    else $("#phoneLink").removeAttribute("href");
    $("#officeAddr").textContent = nm(CFG.office).address;
    $("#officeHours").textContent = nm(CFG.office).hours;
    $("#ewayAbout").href = EW.about || "https://eway.now";
    fillSelects();
    renderDestinations();
    updateHero();
    if (state.kind && state.offers.length) renderResults();
  }

  function fillSelects() {
    const opt = (p) => `<option value="${p.code}">${esc(nm(p))}</option>`;
    const from = $("#fFrom"), to = $("#fTo"), city = $("#hCity");
    const fv = from.value || "BGW", tv = to.value || "IST", cv = city.value || "istanbul";
    from.innerHTML = `<optgroup label="${state.lang === "ar" ? "العراق" : "Iraq"}">${D.origins.map(opt).join("")}</optgroup>
      <optgroup label="${state.lang === "ar" ? "وجهات" : "Destinations"}">${D.destinations.map(opt).join("")}</optgroup>`;
    to.innerHTML = `<optgroup label="${state.lang === "ar" ? "وجهات" : "Destinations"}">${D.destinations.map(opt).join("")}</optgroup>
      <optgroup label="${state.lang === "ar" ? "العراق" : "Iraq"}">${D.origins.map(opt).join("")}</optgroup>`;
    city.innerHTML = D.destinations.map((d) => `<option value="${d.city}">${esc(nm(d))}</option>`).join("");
    from.value = fv; to.value = tv; city.value = cv;
  }

  // ---------- search forms ----------
  function setTab(tab) {
    state.tab = tab;
    $$(".tab").forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); });
    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab));
    updateHero();
  }

  function initForms() {
    const ff = $("#flightForm"), hf = $("#hotelForm");
    ff.depart.value = addDays(14); ff.ret.value = addDays(21);
    hf.checkin.value = addDays(14); hf.checkout.value = addDays(18);
    [ff.depart, ff.ret, hf.checkin, hf.checkout].forEach((i) => (i.min = addDays(0)));
    ff.ret.required = true;

    $$(".tab").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
    $$("[data-goto]").forEach((b) => b.addEventListener("click", () => { setTab(b.dataset.goto); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); }));

    $$('input[name="trip"]').forEach((r) => r.addEventListener("change", () => {
      const ret = ff.trip.value === "return";
      $("#returnField").style.visibility = ret ? "visible" : "hidden";
      ff.ret.required = ret;
    }));
    $("#swapBtn").addEventListener("click", () => { const a = ff.from.value; ff.from.value = ff.to.value; ff.to.value = a; updateHero(); renderDestinations(); });
    ff.to.addEventListener("change", updateHero);
    ff.from.addEventListener("change", () => { updateHero(); renderDestinations(); });
    hf.city.addEventListener("change", updateHero);

    ff.depart.addEventListener("change", () => { if (ff.ret.value < ff.depart.value) ff.ret.value = ff.depart.value; ff.ret.min = ff.depart.value; });
    hf.checkin.addEventListener("change", () => {
      if (hf.checkout.value <= hf.checkin.value) { const d = new Date(hf.checkin.value); d.setDate(d.getDate() + 1); hf.checkout.value = d.toISOString().slice(0, 10); }
      hf.checkout.min = hf.checkin.value;
    });

    ff.addEventListener("submit", (e) => {
      e.preventDefault();
      if (ff.from.value === ff.to.value) return toast(t("f.same"));
      runSearch("flights", {
        trip: ff.trip.value, from: ff.from.value, to: ff.to.value, depart: ff.depart.value,
        ret: ff.trip.value === "return" ? ff.ret.value : null, adults: +ff.adults.value, cabin: ff.cabin.value
      });
    });
    hf.addEventListener("submit", (e) => {
      e.preventDefault();
      if (hf.checkout.value <= hf.checkin.value) return toast(t("h.badDates"));
      runSearch("hotels", { city: hf.city.value, checkin: hf.checkin.value, checkout: hf.checkout.value, adults: +hf.adults.value, rooms: +hf.rooms.value });
    });
  }

  // ---------- search + results ----------
  async function runSearch(kind, q) {
    Object.assign(state, { kind, query: q, offers: [], filters: {}, sort: "cheap" });
    const wrap = $("#resultsWrap");
    wrap.hidden = false;
    $("#filters").innerHTML = "";
    $("#filters").classList.remove("open");
    $("#list").innerHTML = `<div class="loading"><i></i><i></i><i></i><i></i></div>`;
    renderHead();
    wrap.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    try {
      state.offers = kind === "flights" ? await API.searchFlights(q) : await API.searchHotels(q);
    } catch (err) {
      console.error(err);
      $("#list").innerHTML = `<div class="empty">${t("r.error")}</div>`;
      return;
    }
    renderResults();
  }

  function renderHead() {
    const q = state.query;
    if (state.kind === "flights") {
      const dates = fmtDate(q.depart) + (q.ret ? ` – ${fmtDate(q.ret)}` : "");
      $("#resultsTitle").textContent = t("r.flightsTo", { to: place(q.to) });
      $("#resultsMeta").textContent = t("r.flightMeta", { from: place(q.from), dates, pax: t("r.paxN", { n: q.adults }) });
    } else {
      const d = D.destinations.find((x) => x.city === q.city);
      const n = Math.max(1, Math.round((new Date(q.checkout) - new Date(q.checkin)) / 86400000));
      $("#resultsTitle").textContent = t("r.hotelsIn", { city: nm(d) });
      $("#resultsMeta").textContent = t("r.hotelMeta", {
        dates: `${fmtDate(q.checkin)} – ${fmtDate(q.checkout)}`,
        nights: n === 1 ? t("r.night") : t("r.nights", { n }),
        guests: t("r.guestsN", { n: q.adults })
      });
    }
  }

  function renderResults() {
    const sortSel = $("#sortSel");
    const opts = state.kind === "flights" ? ["cheap", "fast", "early"] : ["cheap", "score", "stars"];
    sortSel.innerHTML = opts.map((k) => `<option value="${k}">${t("sort." + k)}</option>`).join("");
    sortSel.value = state.sort;
    renderHead();
    renderFilters();
    renderList();
  }

  const maxStops = (x) => Math.max(...x.legs.map((l) => l.stops));
  const totalDur = (x) => x.legs.reduce((s, l) => s + l.durationMin, 0);

  // Filters are built from what came back, so they work the same for demo and live data.
  function renderFilters() {
    const f = state.filters, o = state.offers, box = $("#filters");
    if (!o.length) { box.innerHTML = ""; return; }
    const priceKey = state.kind === "flights" ? "pricePerPerson" : "pricePerNight";
    const maxP = Math.max(...o.map((x) => x[priceKey]));
    const minP = Math.min(...o.map((x) => x[priceKey]));
    if (f.maxPrice == null) f.maxPrice = maxP;
    const checks = (key, items) => items.map(([val, label, cnt]) =>
      `<label><input type="checkbox" data-f="${key}" value="${esc(val)}" ${(f[key] || []).includes(String(val)) ? "checked" : ""}> ${esc(label)} <span class="cnt">${cnt}</span></label>`).join("");
    const count = (fn) => o.filter(fn).length;

    let html = "";
    if (state.kind === "flights") {
      const stopVals = [...new Set(o.map(maxStops))].sort();
      html += `<div class="fgroup"><h4>${t("fl.stops")}</h4>${checks("stops", stopVals.map((s) => [s, s === 0 ? t("r.direct") : s === 1 ? t("r.stop") : `${s} ${t("r.stops")}`, count((x) => maxStops(x) === s)]))}</div>`;
      const als = [...new Map(o.map((x) => [x.airline.code, x.airline])).values()];
      html += `<div class="fgroup"><h4>${t("fl.airlines")}</h4>${checks("airline", als.map((a) => [a.code, nm(a.name), count((x) => x.airline.code === a.code)]))}</div>`;
    } else {
      const stars = [...new Set(o.map((x) => x.stars))].sort().reverse();
      html += `<div class="fgroup"><h4>${t("fl.stars")}</h4>${checks("stars", stars.map((s) => [s, "★".repeat(s), count((x) => x.stars === s)]))}</div>`;
      const areas = [...new Set(o.map((x) => nm(x.area)))];
      html += `<div class="fgroup"><h4>${t("fl.area")}</h4>${checks("area", areas.map((a) => [a, a, count((x) => nm(x.area) === a)]))}</div>`;
      const am = [...new Set(o.flatMap((x) => x.amen || []))];
      if (am.length) html += `<div class="fgroup"><h4>${t("fl.amen")}</h4>${checks("amen", am.map((a) => [a, t("amen." + a), count((x) => (x.amen || []).includes(a))]))}</div>`;
    }
    html += `<div class="fgroup"><h4>${t("fl.maxPrice")} <span class="price-cap" id="maxPv">${money(f.maxPrice)}</span></h4>
      <input type="range" id="maxP" min="${minP}" max="${maxP}" step="1" value="${f.maxPrice}" aria-label="${t("fl.maxPrice")}"></div>`;
    box.innerHTML = html;

    $$("input[type=checkbox]", box).forEach((c) => c.addEventListener("change", () => {
      f[c.dataset.f] = $$(`input[data-f="${c.dataset.f}"]:checked`, box).map((x) => x.value);
      renderList();
    }));
    $("#maxP", box).addEventListener("input", (e) => { f.maxPrice = +e.target.value; $("#maxPv").textContent = money(f.maxPrice); renderList(); });
  }

  function filtered() {
    const f = state.filters;
    const has = (k) => f[k] && f[k].length;
    const o = state.offers.filter((x) => {
      if (state.kind === "flights") {
        if (has("stops") && !f.stops.includes(String(maxStops(x)))) return false;
        if (has("airline") && !f.airline.includes(x.airline.code)) return false;
        if (x.pricePerPerson > f.maxPrice) return false;
      } else {
        if (has("stars") && !f.stars.includes(String(x.stars))) return false;
        if (has("area") && !f.area.includes(nm(x.area))) return false;
        if (has("amen") && !f.amen.every((a) => (x.amen || []).includes(a))) return false;
        if (x.pricePerNight > f.maxPrice) return false;
      }
      return true;
    });
    const by = {
      cheap: (a, b) => a.total - b.total,
      fast: (a, b) => totalDur(a) - totalDur(b),
      early: (a, b) => a.legs[0].dep.localeCompare(b.legs[0].dep),
      score: (a, b) => (b.score || 0) - (a.score || 0),
      stars: (a, b) => b.stars - a.stars || a.total - b.total
    };
    return o.sort(by[state.sort] || by.cheap);
  }

  function renderList() {
    const list = $("#list");
    const items = filtered();
    if (!items.length) {
      list.innerHTML = `<div class="empty">${t("r.none")}<br><button class="btn quiet" id="clearF">${t("r.clear")}</button></div>`;
      $("#clearF").addEventListener("click", () => { state.filters = {}; renderFilters(); renderList(); });
      return;
    }
    if (state.kind === "flights") {
      const cheapest = Math.min(...state.offers.map((x) => x.total));
      const fastest = Math.min(...state.offers.map(totalDur));
      list.innerHTML = items.map((x) => flightRow(x, x.total === cheapest, totalDur(x) === fastest)).join("");
    } else {
      list.innerHTML = items.map(hotelRow).join("");
    }
    // Airline logos come from Duffel's public CDN; fall back to a code badge if one is missing.
    $$("img[data-code]", list).forEach((img) => img.addEventListener("error", () => {
      const s = document.createElement("span");
      s.className = "code"; s.style.background = img.dataset.color || "#44505e"; s.textContent = img.dataset.code;
      img.replaceWith(s);
    }, { once: true }));
    $$("[data-book]", list).forEach((b) => b.addEventListener("click", () => openBooking(state.offers.find((x) => x.id === b.dataset.book))));
  }

  function carrier(a) {
    const logo = a.logo || `https://assets.duffel.com/img/airlines/for-light-background/full-color-logo/${a.code}.svg`;
    return `<div class="carrier"><img src="${esc(logo)}" alt="" loading="lazy" data-code="${esc(a.code)}" data-color="${esc(a.color || "")}"><span>${esc(nm(a.name))}</span></div>`;
  }

  function legHtml(l) {
    const plus = dayDiff(l.dep, l.arr);
    const stopTxt = l.stops === 0
      ? `<span class="direct">${t("r.direct")}</span>`
      : `${l.stops === 1 ? t("r.stop") : l.stops + " " + t("r.stops")} ${t("r.via")} ${esc(place(l.via[0]))}`;
    const dots = l.via.map((_, i) => `<i style="inset-inline-start:${((i + 1) / (l.via.length + 1)) * 100}%"></i>`).join("");
    return `<div class="times">
      <div class="t"><bdi>${hhmm(l.dep)}</bdi><small>${l.from}</small></div>
      <div class="path"><bdi>${dur(l.durationMin)}</bdi><div class="bar">${dots}</div>${stopTxt}</div>
      <div class="t end"><bdi>${hhmm(l.arr)}</bdi>${plus ? `<sup dir="ltr">+${plus}</sup>` : ""}<small>${l.to}</small></div>
    </div>`;
  }

  function flightRow(x, isCheap, isFast) {
    const flags = [isCheap && t("r.cheapest"), isFast && t("r.fastest")].filter(Boolean);
    const extra = [
      ...flags.map((f) => `<span class="flag">${f}</span>`),
      `<span>${x.bag ? t("r.bag") : t("r.noBag")}</span>`,
      x.refundable ? `<span>${t("r.refundable")}</span>` : ""
    ].join("");
    return `<article class="frow">
      <div class="frow-legs">
        ${x.legs.map((l) => `<div class="leg">${carrier(x.airline)}${legHtml(l)}</div>`).join("")}
        <div class="frow-extra">${extra}</div>
      </div>
      <div class="frow-buy">
        <div>
          <div class="price">${money(x.pricePerPerson, x.currency)}</div>
          <div class="price-note">${t("r.perPerson")}, ${t("r.total", { p: money(x.total, x.currency) })}</div>
          <div class="eway-line">${ewayLogo("sm")}<span>${t("ew.from", { p: `<bdi>${money(Math.ceil(x.total / EW.maxMonths), x.currency)}</bdi>` })}</span></div>
        </div>
        <button class="btn primary" data-book="${esc(x.id)}">${t("r.select")}</button>
      </div>
    </article>`;
  }

  function hotelRow(x) {
    const amen = (x.amen || []).map((a) => t("amen." + a)).join(state.lang === "ar" ? "، " : ", ");
    const nightsTxt = x.nights === 1 ? t("r.night") : t("r.nights", { n: x.nights });
    return `<article class="hrow">
      <div class="hphoto" role="img" aria-label="${esc(x.name)}" style="${x.image ? `background-image:url('${esc(x.image)}')` : ""}"></div>
      <div class="hinfo">
        <h3>${esc(x.name)}</h3>
        ${x.stars ? `<div class="stars" aria-label="${x.stars} stars">${"★".repeat(x.stars)}</div>` : ""}
        <div class="hloc">${esc(nm(x.area))}</div>
        ${x.score ? `<div class="score"><b>${x.score.toFixed(1)}</b><span>${scoreWord(x.score)}</span></div>` : ""}
        ${amen ? `<div class="amen">${esc(amen)}</div>` : ""}
        <div class="${x.refundable ? "refund" : "amen"}">${x.refundable ? t("r.free") : t("r.nonRef")}</div>
      </div>
      <div class="frow-buy">
        <div>
          <div class="price">${money(x.pricePerNight, x.currency)}</div>
          <div class="price-note">${t("r.perNight")}</div>
          <div class="price-note">${nightsTxt}, ${t("r.total", { p: money(x.total, x.currency) })}</div>
          <div class="price-note" dir="ltr">≈ ${iqd(x.total)}</div>
          <div class="eway-line">${ewayLogo("sm")}<span>${t("ew.from", { p: `<bdi>${money(Math.ceil(x.total / EW.maxMonths), x.currency)}</bdi>` })}</span></div>
        </div>
        <button class="btn primary" data-book="${esc(x.id)}">${t("r.book")}</button>
      </div>
    </article>`;
  }

  // ---------- booking ----------
  function summaryHtml(kind, x, q) {
    const row = (a, b) => `<div class="row"><span>${a}</span><span>${b}</span></div>`;
    const total = `<div class="row total"><span>${t("b.totalL")}</span><span>${money(x.total, x.currency)}</span></div>
      <div class="row"><span></span><span class="sub" dir="ltr">≈ ${iqd(x.total)}</span></div>`;
    if (kind === "flights") {
      return `<div class="summary">
        ${row(t("b.flight"), esc(nm(x.airline.name)))}
        ${x.legs.map((l) => row(`${esc(place(l.from))} ${state.lang === "ar" ? "←" : "→"} ${esc(place(l.to))}`, `${fmtDate(l.dep)}، ${hhmm(l.dep)}`)).join("")}
        ${row(t("b.pax"), q.adults)}
        ${total}
      </div>`;
    }
    return `<div class="summary">
      ${row(t("b.hotel"), esc(x.name))}
      ${row(t("b.dates"), `${fmtDate(q.checkin)} – ${fmtDate(q.checkout)}`)}
      ${row(t("b.guests"), `${q.adults}، ${q.rooms} ${t("h.rooms")}`)}
      ${total}
    </div>`;
  }

  function openBooking(x) {
    if (!x) return;
    const dlg = $("#bookDlg"), body = $("#bookBody");
    const kind = state.kind, q = state.query;
    body.innerHTML = `<div class="dlg-in">
      <div class="dlg-top"><h3 id="dlgTitle">${t("b.title")}</h3><button class="x" id="bkX" aria-label="Close">×</button></div>
      ${summaryHtml(kind, x, q)}
      <form id="bookForm" class="form-grid" novalidate>
        <label class="field full"><span>${t("b.name")}</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span>${t("b.phone")}</span><input name="phone" type="tel" inputmode="tel" placeholder="07XX XXX XXXX" autocomplete="tel" required dir="ltr"></label>
        <label class="field"><span>${t("b.email")}</span><input name="email" type="email" autocomplete="email" dir="ltr"></label>
        <label class="field full"><span>${t("b.notes")}</span><input name="notes"></label>
        <div class="field full"><span>${t("b.pay")}</span>
          <div class="pay-opts">
            <div class="pay-eway">
              <label class="pay-eway-head"><input type="radio" name="pay" value="eway" checked>
                <span class="pe-text"><strong>${t("ew.option")}</strong><small>${t("ew.optionSub")}</small></span>
                ${ewayLogo()}
              </label>
              <div class="plan" id="ewPlan">
                <div class="plan-months">
                  <label for="ewMonths">${t("ew.months")}</label>
                  <output id="ewMonthsOut"></output>
                </div>
                <input type="range" id="ewMonths" min="${EW.minMonths}" max="${EW.maxMonths}" step="1" value="${EW.defaultMonths}">
                <div class="plan-split">
                  <div><span class="sub">${t("ew.today")}</span><b id="ewToday"></b></div>
                  <div><span class="sub" id="ewThenLabel"></span><b id="ewMonthly"></b></div>
                </div>
                <ol class="plan-dates" id="ewDates" aria-label="${t("ew.schedule")}"></ol>
                <p class="plan-note">${t("ew.note")}</p>
              </div>
            </div>
            <label><input type="radio" name="pay" value="cash"> ${t("b.payCash")}</label>
            <label><input type="radio" name="pay" value="transfer"> ${t("b.payTransfer")}</label>
            <label class="off"><input type="radio" name="pay" value="card" disabled> ${t("b.payCard")}</label>
          </div>
        </div>
        <div class="dlg-actions full">
          <button type="button" class="btn quiet" id="bkCancel">${t("b.cancel")}</button>
          <button class="btn primary" id="bkSubmit">${t("ew.submit")}</button>
        </div>
      </form>
    </div>`;
    dlg.showModal();
    const close = () => dlg.close();
    $("#bkCancel").addEventListener("click", close);
    $("#bkX").addEventListener("click", close);

    const form = $("#bookForm"), range = $("#ewMonths");
    const drawPlan = () => {
      const sp = ewaySplit(x.total, +range.value);
      $("#ewMonthsOut").textContent = t("ew.monthsN", { n: sp.months });
      $("#ewToday").textContent = money(sp.today, x.currency);
      $("#ewMonthly").textContent = money(sp.monthly, x.currency);
      $("#ewThenLabel").textContent = sp.months === 2 ? t("ew.then1") : t("ew.then", { n: sp.months - 1 });
      $("#ewDates").innerHTML = sp.dates.map((d, i) => `<li><span>${i === 0 ? t("ew.today") : fmtDate(d)}</span><span>${money(i === 0 ? sp.today : sp.monthly, x.currency)}</span></li>`).join("");
      range.style.setProperty("--fill", `${((sp.months - EW.minMonths) / (EW.maxMonths - EW.minMonths)) * 100}%`);
    };
    const syncPay = () => {
      const eway = form.pay.value === "eway";
      $("#ewPlan").hidden = !eway;
      $("#bkSubmit").textContent = eway ? t("ew.submit") : t("b.submit");
    };
    range.addEventListener("input", drawPlan);
    $$('input[name="pay"]', form).forEach((r) => r.addEventListener("change", syncPay));
    drawPlan(); syncPay();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.name.value.trim() || !f.phone.value.trim()) { toast(t("b.required")); (f.name.value.trim() ? f.phone : f.name).focus(); return; }
      const rec = await API.requestBooking({
        kind, query: q, offer: x,
        customer: { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), notes: f.notes.value.trim() },
        pay: f.pay.value,
        plan: f.pay.value === "eway" ? ewaySplit(x.total, +range.value) : null
      });
      showDone(rec);
    });
  }

  function waText(rec) {
    const x = rec.offer, q = rec.query;
    const lines = [t("wa.hello"), rec.ref];
    if (rec.kind === "flights") {
      lines.push(nm(x.airline.name));
      x.legs.forEach((l) => lines.push(`${l.from} > ${l.to}  ${l.dep.slice(0, 10)} ${hhmm(l.dep)}`));
      lines.push(`${t("b.pax")}: ${q.adults}`);
    } else {
      lines.push(x.name, `${q.checkin} > ${q.checkout}`, `${t("b.guests")}: ${q.adults}, ${t("h.rooms")}: ${q.rooms}`);
    }
    lines.push(`${t("b.totalL")}: ${money(x.total, x.currency)}`);
    if (rec.plan) lines.push(t("ew.plan", { n: rec.plan.months, p: money(rec.plan.today, x.currency), m: money(rec.plan.monthly, x.currency) }));
    lines.push(`${rec.customer.name}, ${rec.customer.phone}`);
    return lines.join("\n");
  }

  function showDone(rec) {
    const url = waOk ? `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(waText(rec))}` : null;
    $("#bookBody").innerHTML = `<div class="dlg-in done">
      <div class="done-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      <h3 id="dlgTitle" style="font-family:var(--display);font-size:22px">${t("b.doneTitle")}</h3>
      <div class="sub" style="margin-top:10px">${t("b.doneText")}</div>
      <div class="ref">${rec.ref}</div>
      ${rec.plan ? `
      <div class="done-plan">${ewayLogo()}<span>${t("ew.plan", { n: rec.plan.months, p: `<bdi>${money(rec.plan.today, rec.offer.currency)}</bdi>`, m: `<bdi>${money(rec.plan.monthly, rec.offer.currency)}</bdi>` }).replace(/^eWAY: /, "")}</span></div>
      <p>${t("ew.doneNext", { p: `<bdi>${money(rec.plan.today, rec.offer.currency)}</bdi>` })}</p>
      ${rec.ewayUrl ? "" : `<p class="sub" style="margin-top:8px">${t("ew.demo")}</p>`}` : `<p>${t("b.doneNext")}</p>`}
      <div class="dlg-actions">
        ${rec.ewayUrl ? `<a class="btn primary" href="${esc(rec.ewayUrl)}">${t("ew.open")}</a>` : ""}
        ${url ? `<a class="btn wa" href="${url}" target="_blank" rel="noopener">${t("b.openWa")}</a>` : ""}
        <button class="btn quiet" id="doneClose">${t("b.close")}</button>
      </div>
    </div>`;
    $("#doneClose").addEventListener("click", () => $("#bookDlg").close());
  }

  // ---------- popular destinations ----------
  function renderDestinations() {
    const fromCode = D.origins.some((o) => o.code === $("#fFrom").value) ? $("#fFrom").value : "BGW";
    $("#popTitle").textContent = t("pop.title", { from: place(fromCode) });
    const direct = new Set(D.airlines.flatMap((a) => a.routes));
    $("#destGrid").innerHTML = D.destinations.map((d, i) => `
      <button class="tile" data-dest="${d.code}" style="background-image:url('${IMG(d.photo, i === 0 ? 1100 : 640)}')">
        <span class="tile-in">
          <span>
            <strong>${esc(nm(d))}</strong>
            <small>${t(direct.has(d.code) ? "pop.direct" : "pop.via", { t: durLong(Math.round(d.hours * 60)) })}</small>
          </span>
          <span class="from">${money(fromFare(d))}</span>
        </span>
      </button>`).join("");
    $$(".tile").forEach((b) => b.addEventListener("click", () => {
      setTab("flights");
      $("#fFrom").value = fromCode;
      $("#fTo").value = b.dataset.dest;
      updateHero();
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }));
  }

  // ---------- booking lookup ----------
  function initLookup() {
    $("#lookupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const rec = API.findBooking(e.target.ref.value);
      const out = $("#lookupOut");
      if (!rec) { out.innerHTML = `<p class="sub">${t("lookup.none")}</p>`; return; }
      const what = rec.kind === "flights" ? nm(rec.offer.airline.name) : rec.offer.name;
      out.innerHTML = `<div class="booking-line">
        <span class="ref-s">${rec.ref}</span>
        <span>${esc(what)}, ${money(rec.offer.total, rec.offer.currency)}${rec.plan ? `<br><span class="sub">${t("ew.plan", { n: rec.plan.months, p: `<bdi>${money(rec.plan.today, rec.offer.currency)}</bdi>`, m: `<bdi>${money(rec.plan.monthly, rec.offer.currency)}</bdi>` })}</span>` : ""}</span>
        <span class="status">${t("st.pending")}</span>
      </div>`;
    });
  }

  // ---------- boot ----------
  $("#langBtn").addEventListener("click", () => {
    state.lang = state.lang === "ar" ? "en" : "ar";
    localStorage.setItem("lgf_lang", state.lang);
    applyLang();
  });
  $("#sortSel").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); });
  $("#filterToggle").addEventListener("click", () => $("#filters").classList.toggle("open"));
  $("#year").textContent = new Date().getFullYear();

  initForms();
  initLookup();
  applyLang();
})();
