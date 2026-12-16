/**
 * ULIS Vibe - Xử lý tương tác giao diện và dữ liệu
 * Nhóm 109 - Lớp FLF1007 - Trường Đại học Ngoại ngữ - ĐHQGHN
 */

// Trạng thái ứng dụng (Application State)
const state = {
  // Active SPA navigation tab
  activeTab: "home", // home | events | clubs | leaderboard | cert | news | gallery | reviews

  // Event Hub filters
  eventMonth: "all", // all | 2026-11 | 2026-12 | 2027-01
  eventCert: "all",  // all | A1 | A2 | A3
  eventCategory: "all", // all | academic | talents | volunteering
  eventStatus: "all", // all | open | closing_soon
  eventType: "all", // all | event | recruitment
  eventSearch: "",
  eventView: "cards", // cards | calendar
  eventDisplayLimit: 24,
  savedEvents: JSON.parse(localStorage.getItem("ulis_saved_events") || "[]"),
  registeredEvents: JSON.parse(localStorage.getItem("ulis_registered_events") || "[]"),

  // Club Directory filters
  clubCategory: "all", // all | academic | talents | volunteering
  clubStatus: "all", // all | open
  clubSearch: "",

  // Survey Chart View Mode
  chartMode: "charts", // charts (interactive Chart.js) | originals (docx screenshots)

  // Feedback storage
  feedbacks: JSON.parse(localStorage.getItem("ulis_feedbacks") || "[]"),

  // Hall of Fame, News, Gallery & Reviews filters
  hallPeriod: "month",
  hallCategory: "all",
  newsCategory: "all",
  galleryCategory: "all",
  reviewTopic: "all",

  // Auth / Test Account session
  currentUser: (() => {
    try { return JSON.parse(localStorage.getItem("ulis_current_user") || "null"); }
    catch (e) { return null; }
  })(),
  testAccounts: (() => {
    try { return JSON.parse(localStorage.getItem("ulis_test_accounts") || "[]"); }
    catch (e) { return []; }
  })()
};

// Khởi tạo ứng dụng sau khi DOM sẵn sàng
document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu();
  initLucide();
  initEventHub();
  initClubDirectory();
  initCertHub();
  initSurveySection();
  initFaqAccordion();
  initFeedbackForm();
  initRoadmapAndTeam();
  initHallOfFame();
  renderNewsGrid();
  renderGalleryGrid();
  renderReviewsGrid();
  updateSavedBadge();
  initAuth();
  initTabNavigation();
  setupSmoothScroll();
});

const SECTION_TAB_MAP = {
  "hero": "home",
  "project-intro": "home",
  "cta-signup": "home",
  "event-hub": "events",
  "club-directory": "clubs",
  "leaderboard": "leaderboard",
  "cert-hub": "cert",
  "news": "news",
  "gallery": "gallery",
  "user-reviews": "reviews",
  "faq-feedback": "reviews",
  "feedback-section": "reviews",
  "team-plan": "reviews"
};

const TAB_PRIMARY_ANCHOR = {
  home: "hero",
  events: "event-hub",
  clubs: "club-directory",
  leaderboard: "leaderboard",
  cert: "cert-hub",
  news: "news",
  gallery: "gallery",
  reviews: "user-reviews"
};

function reflowSurveyCharts() {
  if (window.Highcharts && Array.isArray(window.Highcharts.charts)) {
    window.Highcharts.charts.forEach(chart => {
      if (chart && typeof chart.reflow === "function") {
        chart.reflow();
      }
    });
  }
}

function switchAppTab(tabName, options = {}) {
  const validTabs = Object.keys(TAB_PRIMARY_ANCHOR);
  const nextTab = validTabs.includes(tabName) ? tabName : "home";
  state.activeTab = nextTab;

  document.querySelectorAll("[data-tab-panel]").forEach(panel => {
    const isTarget = panel.dataset.tabPanel === nextTab;
    panel.classList.toggle("hidden", !isTarget);
    panel.classList.remove("tab-panel-entering");
    if (isTarget) {
      void panel.offsetWidth;
      panel.classList.add("tab-panel-entering");
    }
  });

  document.querySelectorAll("#desktop-main-nav [data-tab-target], .mobile-nav-link[data-tab-target]").forEach(link => {
    const isMatch = link.dataset.tabTarget === nextTab;
    link.classList.toggle("app-tab-active", isMatch);
    if (link.getAttribute("role") === "tab") {
      link.setAttribute("aria-selected", isMatch ? "true" : "false");
    }
  });

  const targetAnchor = options.anchorId || TAB_PRIMARY_ANCHOR[nextTab];
  if (options.updateHash !== false && window.history && typeof window.history.replaceState === "function") {
    try {
      window.history.replaceState(null, "", `#${targetAnchor}`);
    } catch (e) {}
  }

  initLucide();

  if (nextTab === "reviews") {
    requestAnimationFrame(() => {
      reflowSurveyCharts();
      setTimeout(reflowSurveyCharts, 80);
    });
  }

  const mobileMenu = document.getElementById("mobile-menu");
  const menuBtn = document.getElementById("mobile-menu-btn");
  if (mobileMenu && !mobileMenu.classList.contains("hidden")) {
    mobileMenu.classList.add("hidden");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }

  if (options.scroll !== false) {
    const isSubAnchor = options.anchorId && options.anchorId !== TAB_PRIMARY_ANCHOR[nextTab];
    const targetElem = isSubAnchor ? document.getElementById(options.anchorId) : null;
    if (targetElem) {
      requestAnimationFrame(() => {
        targetElem.scrollIntoView({ behavior: options.instant ? "auto" : "smooth", block: "start" });
      });
    } else {
      window.scrollTo({ top: 0, behavior: options.instant ? "auto" : "smooth" });
    }
  }
}
window.switchAppTab = switchAppTab;

function resolveTabFromHash(hashStr) {
  const rawId = (hashStr || "").replace(/^#/, "").trim();
  if (!rawId) return null;
  if (SECTION_TAB_MAP[rawId]) {
    return { tab: SECTION_TAB_MAP[rawId], anchorId: rawId };
  }
  const el = document.getElementById(rawId);
  const panel = el ? el.closest("[data-tab-panel]") : null;
  if (panel && panel.dataset.tabPanel) {
    return { tab: panel.dataset.tabPanel, anchorId: rawId };
  }
  return null;
}

function initTabNavigation() {
  const initial = resolveTabFromHash(window.location.hash);
  if (initial) {
    switchAppTab(initial.tab, { anchorId: initial.anchorId, instant: true, updateHash: false });
  } else {
    switchAppTab("home", { instant: true, updateHash: false, scroll: false });
  }

  window.addEventListener("hashchange", () => {
    const target = resolveTabFromHash(window.location.hash);
    if (target) {
      switchAppTab(target.tab, { anchorId: target.anchorId, updateHash: false });
    }
  });
}

// Khởi tạo icon Lucide
function initLucide() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

// Menu Mobile
function initMobileMenu() {
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const menuLinks = document.querySelectorAll(".mobile-nav-link");

  if (!menuBtn || !mobileMenu) return;

  menuBtn.addEventListener("click", () => {
    mobileMenu.classList.toggle("hidden");
    const isOpen = !mobileMenu.classList.contains("hidden");
    menuBtn.setAttribute("aria-expanded", isOpen);
  });

  menuLinks.forEach(link => {
    link.addEventListener("click", () => {
      mobileMenu.classList.add("hidden");
    });
  });
}

// Điều hướng Đa Tab + Cuộn mượt cho các neo nội bộ
function setupSmoothScroll() {
  document.addEventListener("click", (e) => {
    const anchor = e.target.closest('a[href^="#"], [data-tab-target]');
    if (!anchor) return;

    const explicitTab = anchor.dataset ? anchor.dataset.tabTarget : null;
    const href = anchor.getAttribute("href") || "";
    if (href === "#") return;

    const rawId = href.startsWith("#") ? href.slice(1).trim() : "";
    if (explicitTab) {
      e.preventDefault();
      switchAppTab(explicitTab, { anchorId: rawId || TAB_PRIMARY_ANCHOR[explicitTab] });
      return;
    }

    if (!rawId) return;
    const resolved = resolveTabFromHash(`#${rawId}`);
    if (resolved) {
      e.preventDefault();
      switchAppTab(resolved.tab, { anchorId: resolved.anchorId });
    }
  });
}

// ==========================================
// 1. EVENT HUB: LỊCH SỰ KIỆN & TUYỂN QUÂN
// ==========================================
function initEventHub() {
  const container = document.getElementById("events-container");
  if (!container) return;

  const monthFilter = document.getElementById("filter-event-month");
  const certFilter = document.getElementById("filter-event-cert");
  const categoryFilter = document.getElementById("filter-event-category");
  const searchInput = document.getElementById("search-event-input");
  const viewToggleCards = document.getElementById("btn-view-cards");
  const viewToggleCalendar = document.getElementById("btn-view-calendar");
  const savedDrawerBtn = document.getElementById("btn-view-saved");

  if (monthFilter) {
    monthFilter.addEventListener("change", (e) => {
      state.eventMonth = e.target.value;
      state.eventDisplayLimit = 24;
      renderEvents();
    });
  }

  if (certFilter) {
    certFilter.addEventListener("change", (e) => {
      state.eventCert = e.target.value;
      state.eventDisplayLimit = 24;
      renderEvents();
    });
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", (e) => {
      state.eventCategory = e.target.value;
      state.eventDisplayLimit = 24;
      renderEvents();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.eventSearch = e.target.value.toLowerCase().trim();
      state.eventDisplayLimit = 24;
      renderEvents();
    });
  }

  if (viewToggleCards && viewToggleCalendar) {
    viewToggleCards.addEventListener("click", () => {
      state.eventView = "cards";
      viewToggleCards.className = "px-3 py-1.5 rounded-md text-xs font-bold ticketbox-gradient-btn shadow-sm transition flex items-center gap-1.5";
      viewToggleCalendar.className = "px-3 py-1.5 rounded-md text-xs font-bold text-slate-600 hover:text-[#0038A8] transition flex items-center gap-1.5";
      renderEvents();
    });

    viewToggleCalendar.addEventListener("click", () => {
      state.eventView = "calendar";
      viewToggleCalendar.className = "px-3 py-1.5 rounded-md text-xs font-bold ticketbox-gradient-btn shadow-sm transition flex items-center gap-1.5";
      viewToggleCards.className = "px-3 py-1.5 rounded-md text-xs font-bold text-slate-600 hover:text-[#0038A8] transition flex items-center gap-1.5";
      renderEvents();
    });
  }

  initTicketboxSpotlight();
  renderEvents();

  if (savedDrawerBtn) {
    savedDrawerBtn.addEventListener("click", () => {
      openSavedEventsModal();
    });
  }

  // Lọc nhanh từ các pill buttons
  document.querySelectorAll(".quick-filter-event").forEach(btn => {
    btn.addEventListener("click", function() {
      const type = this.dataset.type;
      const value = this.dataset.value;
      
      document.querySelectorAll(".quick-filter-event").forEach(b => b.classList.remove("bg-blue-700", "text-white"));
      this.classList.add("bg-blue-700", "text-white");

      if (type === "month" && monthFilter) monthFilter.value = value;
      if (type === "cert" && certFilter) certFilter.value = value;
      if (type === "category" && categoryFilter) categoryFilter.value = value;
      
      state[type === "month" ? "eventMonth" : type === "cert" ? "eventCert" : "eventCategory"] = value;
      state.eventDisplayLimit = 24;
      renderEvents();
    });
  });
}

function getFilteredEvents() {
  return ULIS_DATA.events.filter(ev => {
    if (state.eventMonth !== "all" && !ev.date.startsWith(state.eventMonth)) return false;
    if (state.eventCert !== "all" && ev.certType !== state.eventCert) return false;
    if (state.eventCategory !== "all" && ev.category !== state.eventCategory) return false;
    if (state.eventStatus && state.eventStatus !== "all" && ev.status !== state.eventStatus) return false;
    if (state.eventSearch) {
      const q = state.eventSearch;
      const matchTitle = ev.title.toLowerCase().includes(q);
      const matchOrg = ev.organizer.toLowerCase().includes(q);
      const matchLoc = ev.location.toLowerCase().includes(q);
      const matchDesc = ev.description.toLowerCase().includes(q);
      if (!matchTitle && !matchOrg && !matchLoc && !matchDesc) return false;
    }
    return true;
  });
}

function formatTicketboxDate(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parseInt(parts[2], 10)} Th ${parseInt(parts[1], 10)}, ${parts[0]}`;
}

function initTicketboxSpotlight() {
  const prevBtn = document.getElementById("tb-spotlight-prev");
  const nextBtn = document.getElementById("tb-spotlight-next");
  const slides = document.querySelectorAll(".tb-spotlight-page");
  const dots = document.querySelectorAll(".tb-spotlight-dot");
  if (!slides.length) return;

  let currentPage = 0;
  function showPage(idx) {
    currentPage = (idx + slides.length) % slides.length;
    slides.forEach((el, i) => {
      el.classList.toggle("hidden", i !== currentPage);
      if (i === currentPage) el.classList.add("grid");
      else el.classList.remove("grid");
    });
    dots.forEach((dot, i) => {
      if (i === currentPage) {
        dot.classList.add("w-8", "bg-white");
        dot.classList.remove("w-2.5", "bg-white/40");
      } else {
        dot.classList.remove("w-8", "bg-white");
        dot.classList.add("w-2.5", "bg-white/40");
      }
    });
  }

  if (prevBtn) prevBtn.addEventListener("click", () => showPage(currentPage - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => showPage(currentPage + 1));
  dots.forEach((dot, i) => dot.addEventListener("click", () => showPage(i)));
}

function scrollTicketboxTrending(dir) {
  const rail = document.getElementById("tb-trending-rail");
  if (!rail) return;
  rail.scrollBy({ left: dir * 340, behavior: "smooth" });
}
window.scrollTicketboxTrending = scrollTicketboxTrending;

function renderEventActiveFilters() {
  const wrap = document.getElementById("events-active-filters");
  if (!wrap) return;

  const chips = [];
  if (state.eventStatus && state.eventStatus !== "all") {
    chips.push(state.eventStatus === "open" ? "Đang mở đơn" : "Sắp hết hạn");
  }
  if (state.eventCert !== "all") chips.push(`Chứng nhận ${state.eventCert}`);
  if (state.eventCategory !== "all") {
    const catMap = { academic: "Học thuật", talents: "Năng khiếu", volunteering: "Tình nguyện" };
    chips.push(catMap[state.eventCategory] || state.eventCategory);
  }
  if (state.eventMonth !== "all") chips.push(`Tháng ${state.eventMonth}`);
  if (state.eventSearch) chips.push(`"${state.eventSearch}"`);

  if (chips.length === 0) {
    wrap.innerHTML = "";
    return;
  }

  wrap.innerHTML = `
    ${chips.map(c => `<span class="glass-minimal-pill px-3 py-1 rounded-full text-[#0B2341] text-[11px] font-bold">${c}</span>`).join("")}
    <button onclick="resetEventFilters()" class="px-3 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer">
      <i data-lucide="x" class="w-3 h-3"></i> Xóa lọc
    </button>
  `;
}

function renderEvents() {
  const container = document.getElementById("events-container");
  const countBadge = document.getElementById("events-count-badge");
  if (!container) return;

  const events = getFilteredEvents();
  if (countBadge) {
    countBadge.textContent = `${events.length} sự kiện & đợt tuyển`;
  }
  renderEventActiveFilters();

  if (state.eventView === "calendar") {
    const loadMoreWrap = document.getElementById("events-load-more-wrap");
    if (loadMoreWrap) loadMoreWrap.innerHTML = "";
    renderCalendarView(events, container);
    return;
  }

  if (events.length === 0) {
    const loadMoreWrap = document.getElementById("events-load-more-wrap");
    if (loadMoreWrap) loadMoreWrap.innerHTML = "";
    container.innerHTML = `
      <div class="col-span-full py-16 text-center bg-white rounded-2xl border border-dashed border-sky-300 shadow-sm p-8">
        <div class="w-16 h-16 bg-gradient-to-br from-[#0038A8] to-[#00A6E8] text-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-md">
          <i data-lucide="calendar-x" class="w-8 h-8"></i>
        </div>
        <h4 class="text-lg font-bold text-[#0B2341] mb-1">Không tìm thấy sự kiện nào phù hợp</h4>
        <p class="text-sm text-slate-600 max-w-md mx-auto mb-4">
          Vui lòng thử điều chỉnh lại bộ lọc tháng, loại chứng nhận hoặc từ khóa tìm kiếm.
        </p>
        <button onclick="resetEventFilters()" class="inline-flex items-center gap-2 px-5 py-2.5 ticketbox-gradient-btn rounded-xl text-sm font-bold hover:brightness-110 transition shadow-sm">
          <i data-lucide="rotate-ccw" class="w-4 h-4"></i> Đặt lại bộ lọc
        </button>
      </div>
    `;
    initLucide();
    return;
  }

  const visibleLimit = state.eventDisplayLimit || 24;
  const visibleEvents = events.slice(0, visibleLimit);

  container.innerHTML = visibleEvents.map(ev => {
    const isSaved = state.savedEvents.includes(ev.id);
    const isRegistered = state.registeredEvents.includes(ev.id);
    const tbDate = formatTicketboxDate(ev.date);
    const statusChip = isRegistered
      ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold uppercase tracking-wide shadow-sm">Đã đăng ký</span>`
      : ev.status === "closing_soon"
        ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wide shadow-sm">Sắp hết chỗ</span>`
        : `<span class="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#0038A8] to-[#0284C7] text-white text-[10px] font-bold tracking-wide shadow-sm">${ev.certType} • ${ev.type === "recruitment" ? "Tuyển quân" : "Sự kiện"}</span>`;

    return `
      <article data-event-id="${ev.id}" data-category="${ev.category}" data-cert="${ev.certType}" data-month="${ev.date.slice(0, 7)}" onclick="openEventModal('${ev.id}')" class="event-card-item group cursor-pointer flex flex-col bg-white rounded-2xl p-2.5 border border-sky-200/80 shadow-sm hover:shadow-xl hover:shadow-blue-600/15 hover:border-sky-400 hover:-translate-y-1 transition-all duration-300">
        <div class="relative aspect-video w-full rounded-xl overflow-hidden bg-sky-100 mb-3">
          <img src="${ev.image || './assets/events/' + ev.id + '.webp'}" alt="${ev.title}" class="ticketbox-card-img w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" onerror="this.onerror=null; this.src='${ev.fallbackImage || './assets/events/' + ev.id + '.jpg'}';" />
          <div class="absolute top-2 left-2 flex items-center gap-1.5">
            ${statusChip}
          </div>
          ${ev.sourceLabel ? `<span class="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/75 backdrop-blur-sm text-white text-[10px] font-bold tracking-tight">${ev.sourceLabel}</span>` : ""}
          <button onclick="event.stopPropagation(); toggleSaveEvent('${ev.id}')" title="${isSaved ? 'Bỏ lưu' : 'Lưu sự kiện'}" aria-label="${isSaved ? 'Bỏ lưu' : 'Lưu sự kiện'}" class="btn-save-${ev.id} absolute top-2 right-2 p-1.5 rounded-full bg-white/90 hover:bg-white shadow-sm ${isSaved ? 'text-[#0052CC]' : 'text-slate-600 hover:text-[#0052CC]'} transition">
            <i data-lucide="bookmark" class="w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}"></i>
          </button>
        </div>

        <div class="px-1 pb-1 flex-1 flex flex-col justify-between">
          <h3 class="text-[14px] sm:text-[15px] font-bold text-[#0B2341] leading-snug line-clamp-2 min-h-[2.6rem] group-hover:text-[#0052CC] transition mb-2">
            ${ev.title}
          </h3>

          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-xs sm:text-[13px] font-extrabold ticketbox-gradient-text">
                Chứng nhận ${ev.certType} • Thực tế
              </span>
              <span class="text-[11px] font-bold text-sky-900 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                Còn ${ev.spotsLeft}/${ev.totalSpots}
              </span>
            </div>

            <div class="flex items-center gap-1.5 text-xs text-slate-600">
              <i data-lucide="calendar" class="w-3.5 h-3.5 text-[#0284C7] shrink-0"></i>
              <span class="truncate tabular-nums font-medium">${ev.dateDisplay || tbDate} • ${ev.location}</span>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join("");

  renderEventsPagination(events.length, visibleEvents.length);
  initLucide();
}

function renderEventsPagination(totalCount, shownCount) {
  const wrap = document.getElementById("events-load-more-wrap");
  if (!wrap) return;

  if (totalCount <= 24) {
    wrap.innerHTML = "";
    return;
  }

  const remaining = Math.max(0, totalCount - shownCount);
  const nextStep = Math.min(24, remaining);

  wrap.innerHTML = `
    <div class="w-full flex flex-col items-center gap-3 pt-2">
      <p class="text-xs sm:text-sm font-semibold text-slate-600 tabular-nums">
        Đang hiển thị <span class="font-extrabold text-[#0B2341]">${shownCount}</span> / <span class="font-extrabold text-[#0038A8]">${totalCount}</span> sự kiện thực tế ULIS
      </p>
      <div class="flex flex-wrap items-center justify-center gap-2.5">
        ${remaining > 0 ? `
          <button onclick="loadMoreEvents(24)" class="px-5 py-2.5 ticketbox-gradient-btn rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md hover:brightness-110 transition cursor-pointer">
            <i data-lucide="plus-circle" class="w-4 h-4"></i>
            Xem thêm ${nextStep} sự kiện (còn ${remaining})
          </button>
          <button onclick="loadMoreEvents(${totalCount})" class="px-4 py-2.5 bg-white hover:bg-sky-50 text-[#0B2341] border border-sky-200 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            Hiển thị tất cả (${totalCount})
          </button>
        ` : ""}
        ${shownCount > 24 ? `
          <button onclick="collapseEvents()" class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition cursor-pointer">
            <i data-lucide="chevron-up" class="w-4 h-4"></i> Thu gọn (24 đầu)
          </button>
        ` : ""}
      </div>
    </div>
  `;
}

function loadMoreEvents(step = 24) {
  state.eventDisplayLimit = (state.eventDisplayLimit || 24) + step;
  renderEvents();
}

function collapseEvents() {
  state.eventDisplayLimit = 24;
  renderEvents();
  const hubSection = document.getElementById("event-hub");
  if (hubSection) {
    hubSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function renderCalendarView(events, container) {
  const currentMonthStr = state.eventMonth !== "all" ? state.eventMonth : "2026-11";
  const [year, month] = currentMonthStr.split("-").map(Number);
  
  const monthNames = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayIndex = new Date(year, month - 1, 1).getDay();
  const startDay = (firstDayIndex + 6) % 7;

  const eventsByDay = {};
  events.forEach(ev => {
    const d = new Date(ev.date);
    if (d.getFullYear() === year && (d.getMonth() + 1) === month) {
      const dayNum = d.getDate();
      if (!eventsByDay[dayNum]) eventsByDay[dayNum] = [];
      eventsByDay[dayNum].push(ev);
    }
  });

  let calendarHtml = `
    <div class="col-span-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-hidden animate-fade-in">
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div>
          <h4 class="text-xl font-bold text-slate-900 flex items-center gap-2">
            <i data-lucide="calendar" class="w-5 h-5 text-blue-700"></i>
            Lịch Hoạt Động & Sự Kiện: ${monthNames[month - 1]} Năm ${year}
          </h4>
          <p class="text-xs text-slate-500 mt-1">Bấm vào từng ngày để xem nhanh sự kiện và đăng ký tham gia</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="changeCalendarMonth(-1)" class="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition" title="Tháng trước">
            <i data-lucide="chevron-left" class="w-4 h-4"></i>
          </button>
          <span class="px-3 py-1 bg-blue-50 text-blue-900 font-bold rounded-xl text-sm">${monthNames[month - 1]} / ${year}</span>
          <button onclick="changeCalendarMonth(1)" class="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition" title="Tháng sau">
            <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
        <div>T2</div>
        <div>T3</div>
        <div>T4</div>
        <div>T5</div>
        <div>T6</div>
        <div class="text-blue-700">T7</div>
        <div class="text-red-600">CN</div>
      </div>

      <div class="grid grid-cols-7 gap-2">
  `;

  for (let i = 0; i < startDay; i++) {
    calendarHtml += `<div class="min-h-[90px] p-2 bg-slate-50/50 rounded-xl border border-dashed border-slate-200/60"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dayEvents = eventsByDay[day] || [];
    const hasEvents = dayEvents.length > 0;
    const isToday = (day === 20 && month === 11 && year === 2026);
    let dayNumClass = "text-slate-800";
    if (isToday) {
      dayNumClass = "w-6 h-6 rounded-full bg-blue-800 text-white flex items-center justify-center -ml-1 -mt-1";
    } else if (hasEvents) {
      dayNumClass = "text-blue-950 font-extrabold";
    }

    calendarHtml += `
      <div class="min-h-[105px] p-2 rounded-xl border ${hasEvents ? 'bg-blue-50/30 border-blue-200 hover:border-blue-400 cal-day-active' : 'bg-white border-slate-200'} flex flex-col justify-between transition group">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs font-bold ${dayNumClass}">
            ${day}
          </span>
          ${hasEvents ? `<span class="w-2 h-2 rounded-full bg-blue-600"></span>` : ''}
        </div>
        
        <div class="space-y-1 overflow-hidden">
          ${dayEvents.map(ev => {
            const certColor = ev.certType === 'A1' ? 'bg-blue-600 text-white' : ev.certType === 'A2' ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white';
            return `
              <div onclick="openEventModal('${ev.id}')" title="${ev.title}" class="px-1.5 py-1 rounded text-[10px] font-semibold truncate cursor-pointer ${certColor} hover:opacity-90 shadow-xs">
                ${ev.certType}: ${ev.title}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  calendarHtml += `
      </div>
      <div class="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <div class="flex items-center gap-4">
          <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-blue-600"></span> A1: Học thuật & NCKH</span>
          <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-amber-500"></span> A2: Kỹ năng & Hướng nghiệp</span>
          <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-600"></span> A3: Tình nguyện & Xã hội</span>
        </div>
        <button onclick="resetEventFilters()" class="text-blue-700 font-semibold hover:underline">Xem tất cả sự kiện</button>
      </div>
    </div>
  `;

  container.innerHTML = calendarHtml;
  initLucide();
}

function changeCalendarMonth(direction) {
  const current = state.eventMonth !== "all" ? state.eventMonth : "2026-11";
  let [year, month] = current.split("-").map(Number);
  month += direction;
  if (month > 12) {
    month = 1;
    year += 1;
  } else if (month < 1) {
    month = 12;
    year -= 1;
  }
  const formatted = `${year}-${String(month).padStart(2, "0")}`;
  state.eventMonth = formatted;

  const monthFilter = document.getElementById("filter-event-month");
  if (monthFilter) monthFilter.value = formatted;

  renderEvents();
}

function resetEventFilters() {
  state.eventMonth = "all";
  state.eventCert = "all";
  state.eventCategory = "all";
  state.eventStatus = "all";
  state.eventSearch = "";
  state.eventDisplayLimit = 24;

  const monthFilter = document.getElementById("filter-event-month");
  const certFilter = document.getElementById("filter-event-cert");
  const categoryFilter = document.getElementById("filter-event-category");
  const searchInput = document.getElementById("search-event-input");
  const headerSearchInput = document.getElementById("header-search-input");
  const mobileSearchInput = document.getElementById("mobile-search-input");

  if (monthFilter) monthFilter.value = "all";
  if (certFilter) certFilter.value = "all";
  if (categoryFilter) categoryFilter.value = "all";
  if (searchInput) searchInput.value = "";
  if (headerSearchInput) headerSearchInput.value = "";
  if (mobileSearchInput) mobileSearchInput.value = "";

  updateEventPillUI("all", null);
  renderEvents();
  showToast("Đã đặt lại tất cả bộ lọc sự kiện!", "info");
}

function toggleSaveEvent(eventId) {
  const index = state.savedEvents.indexOf(eventId);
  if (index > -1) {
    state.savedEvents.splice(index, 1);
    showToast("Đã xóa sự kiện khỏi danh sách quan tâm.", "info");
  } else {
    state.savedEvents.push(eventId);
    showToast("Đã lưu sự kiện vào danh sách quan tâm của bạn!", "success");
  }
  localStorage.setItem("ulis_saved_events", JSON.stringify(state.savedEvents));
  updateSavedBadge();
  renderEvents();
}

function toggleRegisterEvent(eventId) {
  const index = state.registeredEvents.indexOf(eventId);
  if (index > -1) {
    state.registeredEvents.splice(index, 1);
    showToast("Đã hủy đăng ký tham gia sự kiện.", "info");
  } else {
    state.registeredEvents.push(eventId);
    showToast("Đăng ký nhanh thành công! Vé QR check-in đã sẵn sàng trong mục Đã đăng ký.", "success");
  }
  localStorage.setItem("ulis_registered_events", JSON.stringify(state.registeredEvents));
  updateSavedBadge();
  renderEvents();
}

function updateSavedBadge() {
  const badge = document.getElementById("saved-events-badge");
  const totalCount = state.savedEvents.length + state.registeredEvents.length;
  if (badge) {
    badge.textContent = totalCount;
    if (totalCount > 0) {
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }
}

// Helper to open modal cleanly with zero scroll leakage and body scroll lock
function openModal(htmlContent) {
  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modal || !modalContent) return;

  modalContent.innerHTML = htmlContent;
  modal.scrollTop = 0;
  requestAnimationFrame(() => {
    modal.scrollTop = 0;
  });
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.classList.add("overflow-hidden");
  initLucide();
}

function closeModal() {
  const modal = document.getElementById("app-modal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    modal.scrollTop = 0;
  }
  document.body.classList.remove("overflow-hidden");
}

// ESC key to close modal
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") {
    closeModal();
  }
});

function openEventModal(eventId) {
  const ev = ULIS_DATA.events.find(e => e.id === eventId);
  if (!ev) return;

  const certBadgeClass = ev.certType === "A1" ? "badge-a1" : ev.certType === "A2" ? "badge-a2" : "badge-a3";
  const isSaved = state.savedEvents.includes(ev.id);
  const isRegistered = state.registeredEvents.includes(ev.id);
  const bookmarkBtnClass = isSaved
    ? "bg-amber-100 border-amber-300 text-amber-950 font-bold"
    : "bg-white border-slate-200 text-slate-800 hover:bg-slate-100";
  const registerBtnClass = isRegistered
    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
    : "ticketbox-gradient-btn hover:brightness-110 text-white";

  const html = `
    <div class="relative overflow-hidden rounded-3xl flex flex-col bg-white">
      <!-- Modal Banner Image (Verified real ULIS event photograph) -->
      <div class="w-full aspect-video max-h-72 bg-slate-950 relative overflow-hidden rounded-t-3xl flex items-center justify-center shrink-0">
        <img src="${ev.image || './assets/events/' + ev.id + '.webp'}" alt="${ev.title}" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='${ev.fallbackImage || './assets/events/' + ev.id + '.jpg'}';" />
        ${ev.sourceLabel ? `<a href="${ev.sourceUrl || '#'}" target="_blank" rel="noopener noreferrer" class="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-slate-950/75 hover:bg-slate-950 text-white text-[11px] font-bold backdrop-blur-md transition inline-flex items-center gap-1.5"><i data-lucide="globe" class="w-3.5 h-3.5 text-emerald-300"></i> Ảnh thực tế • ${ev.sourceLabel}</a>` : ""}
        <button type="button" onclick="event.stopPropagation(); closeModal();" class="absolute top-3.5 right-3.5 p-2 text-white bg-slate-900/70 hover:bg-slate-900 rounded-xl backdrop-blur-md transition shadow-md cursor-pointer z-20" aria-label="Đóng cửa sổ">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <!-- Title & Classification Header -->
      <div class="p-5 sm:p-6 border-b border-slate-100 bg-white">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="px-2.5 py-1 text-xs font-bold rounded-lg ${certBadgeClass}">
              ${ev.certType}: ${ev.certName}
            </span>
            <span class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-800">
              ${ev.typeName}
            </span>
            <span class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-900">
              Nhóm: ${ev.categoryName}
            </span>
          </div>
          <h3 class="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">${ev.title}</h3>
        </div>
      </div>

      <!-- Main Body Content (Natural flow, fully expanded, zero overlap) -->
      <div class="p-5 sm:p-6 space-y-5 bg-white">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 sm:p-4 bg-slate-50 rounded-2xl text-xs sm:text-sm text-slate-700 border border-slate-100">
          <div class="flex items-center gap-2">
            <i data-lucide="building" class="w-4 h-4 text-blue-600 shrink-0"></i>
            <span><strong>Đơn vị:</strong> ${ev.organizer}</span>
          </div>
          <div class="flex items-center gap-2">
            <i data-lucide="calendar" class="w-4 h-4 text-blue-600 shrink-0"></i>
            <span><strong>Thời gian:</strong> ${ev.dateDisplay || formatDateVietnamese(ev.date)} (${ev.time})</span>
          </div>
          <div class="flex items-center gap-2">
            <i data-lucide="map-pin" class="w-4 h-4 text-red-500 shrink-0"></i>
            <span><strong>Địa điểm:</strong> ${ev.location}</span>
          </div>
          <div class="flex items-center gap-2">
            <i data-lucide="clock" class="w-4 h-4 text-amber-500 shrink-0"></i>
            <span><strong>Hạn đăng ký:</strong> ${ev.registrationDeadline}</span>
          </div>
        </div>

        <div>
          <h4 class="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">Mô tả chương trình</h4>
          <p class="text-sm text-slate-600 leading-relaxed">${ev.description}</p>
        </div>

        <div>
          <h4 class="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
            <i data-lucide="award" class="w-4 h-4 text-blue-700"></i> Quyền lợi & Chứng nhận nhận được
          </h4>
          <ul class="space-y-2">
            ${ev.benefits.map(b => `
              <li class="flex items-start gap-2 text-sm text-slate-700">
                <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"></i>
                <span>${b}</span>
              </li>
            `).join("")}
          </ul>
        </div>

        <div>
          <h4 class="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
            <i data-lucide="alert-circle" class="w-4 h-4 text-amber-600"></i> Yêu cầu tham gia
          </h4>
          <p class="text-sm text-slate-600">${ev.requirements}</p>
        </div>

        <div class="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl flex items-center justify-between gap-4">
          <div>
            <span class="inline-block px-2 py-0.5 bg-blue-700 text-white rounded text-[11px] font-bold uppercase mb-1">Tính năng thử nghiệm</span>
            <h5 class="text-sm font-bold text-slate-900">Mã QR Check-in Thông Minh</h5>
            <p class="text-xs text-slate-600">Dùng mã này khi đến tham dự sự kiện tại hội trường để ghi nhận điểm danh tự động.</p>
          </div>
          <div class="w-20 h-20 bg-white p-1 rounded-xl border border-slate-200 shrink-0 flex items-center justify-center shadow-2xs">
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://ulis.vnu.edu.vn/vibe/checkin?id=${ev.id}" alt="QR Checkin" class="w-full h-full object-contain" />
          </div>
        </div>
      </div>

      <!-- Natural Unfolded Footer (Xổ hết ra, không thu gọn, không chồng lấn nội dung) -->
      <div class="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 rounded-b-3xl flex flex-wrap items-center justify-between gap-3">
        <button onclick="toggleSaveEvent('${ev.id}'); openEventModal('${ev.id}');" class="px-4 py-2.5 border rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer ${bookmarkBtnClass}">
          <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-current' : ''}"></i>
          ${isSaved ? 'Đã lưu' : 'Lưu sự kiện'}
        </button>

        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <a href="${ev.sourceUrl || ev.formUrl || '#'}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#0038A8] rounded-xl hover:bg-sky-50 border border-slate-200 bg-white transition inline-flex items-center gap-1.5">
            <span>Nguồn ${ev.sourceLabel || 'ULIS'}</span>
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
          </a>
          <button onclick="toggleRegisterEvent('${ev.id}'); openEventModal('${ev.id}');" class="px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition shadow-sm cursor-pointer ${registerBtnClass}">
            <i data-lucide="${isRegistered ? 'check-circle-2' : 'ticket'}" class="w-4 h-4"></i>
            <span>${isRegistered ? 'Đã đăng ký tham gia (Hủy)' : 'Đăng ký nhanh 1 chạm'}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  openModal(html);
}

function openSavedEventsModal(activeTab = "saved") {
  const savedList = ULIS_DATA.events.filter(e => state.savedEvents.includes(e.id));
  const registeredList = ULIS_DATA.events.filter(e => state.registeredEvents.includes(e.id));
  const activeList = activeTab === "registered" ? registeredList : savedList;

  const html = `
    <div class="relative overflow-hidden rounded-3xl flex flex-col bg-white">
      <!-- Header -->
      <div class="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-white">
        <h3 class="text-xl font-bold text-slate-900 flex items-center gap-2">
          <i data-lucide="ticket" class="w-5 h-5 text-[#0284C7]"></i>
          Sự kiện của tôi
        </h3>
        <button onclick="closeModal()" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition shrink-0 cursor-pointer" aria-label="Đóng">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <!-- Tab Switcher -->
      <div class="px-5 sm:px-6 pt-3 pb-2 bg-sky-50/60 border-b border-sky-100 flex items-center gap-2">
        <button onclick="openSavedEventsModal('saved')" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${activeTab === 'saved' ? 'ticketbox-gradient-btn shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0038A8]'}">
          Đã lưu (${savedList.length})
        </button>
        <button onclick="openSavedEventsModal('registered')" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${activeTab === 'registered' ? 'ticketbox-gradient-btn shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0038A8]'}">
          Đã đăng ký (${registeredList.length})
        </button>
      </div>

      <!-- Body -->
      <div class="p-5 sm:p-6 space-y-3 max-h-[55vh] overflow-y-auto bg-white">
        ${activeList.length === 0 ? `
          <div class="text-center py-10">
            <i data-lucide="${activeTab === 'registered' ? 'ticket' : 'bookmark-x'}" class="w-12 h-12 text-slate-300 mx-auto mb-3"></i>
            <p class="text-sm font-medium text-slate-600">${activeTab === 'registered' ? 'Bạn chưa đăng ký sự kiện nào.' : 'Bạn chưa lưu sự kiện nào.'}</p>
            <p class="text-xs text-slate-400 mt-1">${activeTab === 'registered' ? 'Mở chi tiết sự kiện và bấm "Đăng ký nhanh 1 chạm" để nhận vé QR.' : 'Bấm vào biểu tượng bookmark ở thẻ sự kiện để lưu và theo dõi sau.'}</p>
          </div>
        ` : activeList.map(ev => `
          <div class="p-4 bg-sky-50/60 border border-sky-200/80 rounded-xl flex items-center justify-between gap-4">
            <div class="min-w-0">
              <span class="text-xs font-extrabold ticketbox-gradient-text">${ev.certType} • ${activeTab === 'registered' ? 'Đã có mã QR check-in' : ev.certName}</span>
              <h4 class="text-sm font-bold text-slate-900 mt-0.5 truncate">${ev.title}</h4>
              <p class="text-xs text-slate-500 mt-1 truncate">${formatDateVietnamese(ev.date)} • ${ev.location}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button onclick="openEventModal('${ev.id}')" class="px-3 py-1.5 bg-white border border-sky-200 text-[#0038A8] hover:bg-sky-50 rounded-lg text-xs font-bold cursor-pointer">
                ${activeTab === 'registered' ? 'Xem QR' : 'Xem'}
              </button>
              <button onclick="${activeTab === 'registered' ? `toggleRegisterEvent('${ev.id}')` : `toggleSaveEvent('${ev.id}')`}; openSavedEventsModal('${activeTab}');" class="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer" title="Xóa">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        `).join("")}
      </div>

      <!-- Footer -->
      <div class="p-4 border-t border-slate-100 bg-slate-50 rounded-b-3xl text-right">
        <button onclick="closeModal()" class="px-5 py-2 ticketbox-gradient-btn rounded-xl text-xs font-bold hover:brightness-110 transition cursor-pointer">
          Xong
        </button>
      </div>
    </div>
  `;

  openModal(html);
}

// ==========================================
// 2. CLUB DIRECTORY: DANH BẠ CÂU LẠC BỘ
// ==========================================
function initClubDirectory() {
  const container = document.getElementById("clubs-container");
  if (!container) return;

  const searchInput = document.getElementById("search-club-input");
  const groupTabs = document.querySelectorAll(".club-group-tab");

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.clubSearch = e.target.value.toLowerCase().trim();
      renderClubs();
    });
  }

  groupTabs.forEach(tab => {
    tab.addEventListener("click", function() {
      groupTabs.forEach(t => {
        t.classList.remove("tab-active");
        t.classList.add("bg-white", "text-slate-600");
      });
      this.classList.add("tab-active");
      this.classList.remove("bg-white", "text-slate-600");

      state.clubCategory = this.dataset.category;
      renderClubs();
    });
  });

  renderClubs();
}

function getFilteredClubs() {
  return ULIS_DATA.clubs.filter(club => {
    if (state.clubCategory !== "all" && club.category !== state.clubCategory) return false;
    if (state.clubSearch) {
      const q = state.clubSearch;
      const matchName = club.name.toLowerCase().includes(q);
      const matchAcronym = club.acronym.toLowerCase().includes(q);
      const matchDesc = club.description.toLowerCase().includes(q);
      const matchAudience = club.targetAudience.toLowerCase().includes(q);
      const matchTags = club.tags.some(t => t.toLowerCase().includes(q));
      if (!matchName && !matchAcronym && !matchDesc && !matchAudience && !matchTags) return false;
    }
    return true;
  });
}

function renderClubs() {
  const container = document.getElementById("clubs-container");
  const countBadge = document.getElementById("clubs-count-badge");
  if (!container) return;

  const clubs = getFilteredClubs();
  if (countBadge) {
    countBadge.textContent = `${clubs.length} Câu lạc bộ & Đội nhóm`;
  }

  if (clubs.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-16 text-center bg-white rounded-2xl border border-dashed border-slate-300 p-8">
        <div class="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <i data-lucide="search-x" class="w-8 h-8"></i>
        </div>
        <h4 class="text-lg font-bold text-slate-800 mb-1">Không tìm thấy câu lạc bộ nào</h4>
        <p class="text-sm text-slate-500 max-w-md mx-auto mb-4">
          Thử tìm kiếm với từ khóa khác như "tiếng Anh", "tình nguyện", "âm nhạc", hoặc chuyển sang tab nhóm khác.
        </p>
        <button onclick="resetClubFilters()" class="inline-flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900 transition">
          <i data-lucide="rotate-ccw" class="w-4 h-4"></i> Xem tất cả CLB
        </button>
      </div>
    `;
    initLucide();
    return;
  }

  container.innerHTML = clubs.map(club => {
    const catDot = club.category === "academic" ? "bg-[#0284C7]" :
                   club.category === "talents" ? "bg-amber-500" : "bg-emerald-500";

    const clubImg = club.image || `./assets/clubs/${club.id}.webp?v=20261215_clubreal`;
    const clubImgFallback = `./assets/clubs/${club.id}.jpg?v=20261215_clubreal`;

    return `
      <article data-club-id="${club.id}" data-category="${club.category}" onclick="openClubModal('${club.id}')" class="club-card-item group cursor-pointer bg-white rounded-2xl p-2.5 border border-sky-200/80 shadow-sm hover:shadow-xl hover:shadow-blue-600/15 hover:border-sky-400 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
        <div>
          <div class="relative aspect-video w-full rounded-xl overflow-hidden bg-sky-100 mb-3">
            <img src="${clubImg}" alt="${club.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" onerror="this.onerror=null; this.src='${clubImgFallback}';" />
            <div class="absolute top-2 left-2 flex items-center gap-1.5">
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/95 text-[#0B2341] text-[10px] font-bold shadow-xs">
                <span class="w-1.5 h-1.5 rounded-full ${catDot}"></span>
                ${club.acronym}
              </span>
            </div>
          </div>

          <div class="px-1">
            <h3 class="text-[14px] sm:text-[15px] font-bold text-[#0B2341] leading-snug line-clamp-2 min-h-[2.6rem] group-hover:text-[#0052CC] transition mb-1.5">
              ${club.name}
            </h3>

            <p class="text-xs font-extrabold ticketbox-gradient-text line-clamp-1 mb-1">
              ${club.currentStatus}
            </p>

            <p class="text-[11px] text-slate-600 line-clamp-2 leading-relaxed mb-3">
              ${club.description}
            </p>
          </div>
        </div>

        <div class="px-1 pt-2.5 border-t border-sky-100 flex items-center justify-between gap-2">
          <span class="text-[11px] font-semibold text-slate-500 truncate">${club.categoryName}</span>
          <a href="${club.formLink}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="px-3 py-1.5 ticketbox-gradient-btn rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shadow-xs hover:brightness-110 transition shrink-0">
            Ứng tuyển <i data-lucide="arrow-right" class="w-3 h-3"></i>
          </a>
        </div>
      </article>
    `;
  }).join("");

  initLucide();
}

function resetClubFilters() {
  state.clubCategory = "all";
  state.clubSearch = "";
  const searchInput = document.getElementById("search-club-input");
  if (searchInput) searchInput.value = "";

  document.querySelectorAll(".club-group-tab").forEach((t, i) => {
    if (i === 0) {
      t.classList.add("tab-active");
      t.classList.remove("bg-white", "text-slate-600");
    } else {
      t.classList.remove("tab-active");
      t.classList.add("bg-white", "text-slate-600");
    }
  });

  renderClubs();
  showToast("Đã xem tất cả danh sách CLB!", "info");
}

function openClubModal(clubId) {
  const aliasMap = {
    'ec': 'ec-ulis',
    'jpc': 'japanese-club',
    'vulis': 'volunteer-club',
    'urt': 'reception-team',
    'udc': 'udc-ulis'
  };
  const targetId = aliasMap[clubId] || clubId;
  const club = ULIS_DATA.clubs.find(c => c.id === targetId || c.id.startsWith(targetId) || c.acronym.toLowerCase() === targetId.toLowerCase());
  if (!club) return;

  const badgeColor = club.category === "academic" ? "bg-blue-100 text-blue-800 border-blue-200" :
                     club.category === "talents" ? "bg-amber-100 text-amber-800 border-amber-200" :
                     "bg-emerald-100 text-emerald-800 border-emerald-200";

  const html = `
    <div class="relative overflow-hidden rounded-3xl flex flex-col bg-white">
      <!-- Modal Banner Image (Strict 16:9 framing, real club Facebook photo) -->
      <div class="w-full aspect-video max-h-72 bg-slate-950 relative overflow-hidden rounded-t-3xl flex items-center justify-center shrink-0">
        <img src="${club.image || `./assets/clubs/${club.id}.webp?v=20261215_clubreal`}" alt="${club.name}" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='./assets/clubs/${club.id}.jpg?v=20261215_clubreal';" />
        <button onclick="event.stopPropagation(); closeModal()" class="absolute top-3 right-3 p-2 bg-slate-900/60 hover:bg-slate-900 text-white rounded-full backdrop-blur-md border border-white/20 transition cursor-pointer" aria-label="Đóng">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <!-- Header -->
      <div class="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4 bg-white">
        <div>
          <span class="px-2.5 py-1 text-xs font-bold rounded-lg border ${badgeColor} inline-block mb-2">
            ${club.categoryName} • ${club.acronym}
          </span>
          <h3 class="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">${club.name}</h3>
          <p class="text-xs sm:text-sm text-blue-800 font-medium italic mt-1">"${club.slogan}"</p>
        </div>
      </div>

      <!-- Body (Natural expanded flow, perfectly spaced) -->
      <div class="p-5 sm:p-6 space-y-4 sm:space-y-5 bg-white">
        <div>
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Giới thiệu tổng quan</h4>
          <p class="text-sm text-slate-700 leading-relaxed">${club.description}</p>
        </div>

        <div>
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Các hoạt động thường niên</h4>
          <div class="space-y-2">
            ${club.activities.map(act => `
              <div class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <i data-lucide="check" class="w-4 h-4 text-blue-600 shrink-0 mt-0.5"></i>
                <span>${act}</span>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div class="p-3.5 sm:p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
            <h5 class="text-xs font-bold text-blue-900 mb-1 flex items-center gap-1.5">
              <i data-lucide="users" class="w-4 h-4 text-blue-700"></i> Đối tượng phù hợp
            </h5>
            <p class="text-xs text-slate-700 leading-relaxed">${club.targetAudience}</p>
          </div>
          <div class="p-3.5 sm:p-4 bg-amber-50/50 rounded-2xl border border-amber-100">
            <h5 class="text-xs font-bold text-amber-900 mb-1 flex items-center gap-1.5">
              <i data-lucide="calendar" class="w-4 h-4 text-amber-700"></i> Thời điểm tuyển quân
            </h5>
            <p class="text-xs text-slate-700 leading-relaxed">${club.recruitmentPeriod}</p>
            <span class="inline-block mt-2 text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
              ${club.currentStatus}
            </span>
          </div>
        </div>

        <div class="p-3.5 sm:p-4 bg-slate-50 rounded-2xl border border-slate-200">
          <h5 class="text-xs font-bold text-slate-800 mb-2">Kênh thông tin & Liên hệ</h5>
          <div class="flex flex-wrap items-center gap-4 text-xs">
            <a href="${club.facebook}" target="_blank" class="flex items-center gap-1.5 text-blue-700 font-semibold hover:underline">
              <i data-lucide="facebook" class="w-4 h-4"></i> Fanpage chính thức
            </a>
            <a href="mailto:${club.email}" class="flex items-center gap-1.5 text-slate-700 font-semibold hover:underline">
              <i data-lucide="mail" class="w-4 h-4"></i> ${club.email}
            </a>
          </div>
        </div>
      </div>

      <!-- Natural Unfolded Footer (Xổ hết ra, không che lấp, không thu gọn) -->
      <div class="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 rounded-b-3xl flex items-center justify-between">
        <button onclick="closeModal()" class="px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-200/60 transition cursor-pointer">
          Đóng
        </button>
        <a href="${club.formLink}" target="_blank" rel="noopener noreferrer" class="px-5 sm:px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition shadow-sm">
          Nộp đơn gia nhập CLB <i data-lucide="external-link" class="w-4 h-4 text-amber-400"></i>
        </a>
      </div>
    </div>
  `;

  openModal(html);
}

// ==========================================
// 3. CERT HUB: TRA CỨU CHỨNG NHẬN A1, A2, A3
// ==========================================
function initCertHub() {
  const container = document.getElementById("cert-details-container");
  if (!container) return;

  const certTabs = document.querySelectorAll(".cert-tab-btn");
  certTabs.forEach(tab => {
    tab.addEventListener("click", function() {
      certTabs.forEach(t => {
        t.classList.remove("tab-active");
        t.classList.add("bg-white", "text-slate-700");
      });
      this.classList.add("tab-active");
      this.classList.remove("bg-white", "text-slate-700");

      const certKey = this.dataset.cert;
      renderCertContent(certKey);
    });
  });

  initCertRecommender();
}

function renderCertContent(certKey) {
  const container = document.getElementById("cert-details-container");
  if (!container) return;

  if (certKey === "compare") {
    renderCertComparison(container);
    return;
  }

  const cert = ULIS_DATA.certGuidelines.find(c => c.type === certKey);
  if (!cert) return;

  const badgeClass = cert.type === "A1" ? "badge-a1" : cert.type === "A2" ? "badge-a2" : "badge-a3";

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 animate-fade-in">
      <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <span class="px-3 py-1 text-xs font-bold rounded-lg ${badgeClass} inline-block mb-2">
            Mã chuẩn: ${cert.code} • ${cert.category}
          </span>
          <h3 class="text-2xl font-extrabold text-slate-900">${cert.name}</h3>
          <p class="text-sm text-slate-600 mt-1 max-w-2xl">${cert.summary}</p>
        </div>
        <div class="bg-blue-50/80 p-4 rounded-xl border border-blue-100 text-right shrink-0">
          <span class="text-xs text-blue-700 font-bold block uppercase tracking-wider">Khung điểm rèn luyện</span>
          <span class="text-xl font-extrabold text-blue-900">${cert.pointRange}</span>
          <span class="text-[11px] text-slate-500 block mt-0.5">${cert.applicableCriteria}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6">
        <div class="space-y-6">
          <div>
            <h4 class="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <i data-lucide="check-square" class="w-4 h-4 text-emerald-600"></i> Điều kiện & Tiêu chí đạt chứng nhận
            </h4>
            <div class="space-y-2.5">
              ${cert.criteria.map(crit => `
                <div class="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-700">
                  <i data-lucide="check" class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"></i>
                  <span>${crit}</span>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="p-4 bg-amber-50/60 rounded-xl border border-amber-200 text-xs text-amber-950 space-y-1.5">
            <span class="font-bold text-amber-900 flex items-center gap-1.5">
              <i data-lucide="info" class="w-4 h-4 text-amber-600"></i> Quy định minh chứng & Lưu ý:
            </span>
            <p><strong>Hình thức minh chứng:</strong> ${cert.evidenceForm}</p>
            <p><strong>Lưu ý đặc biệt:</strong> ${cert.notes}</p>
          </div>
        </div>

        <div class="space-y-6">
          <div>
            <h4 class="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <i data-lucide="sparkles" class="w-4 h-4 text-blue-600"></i> Ví dụ sự kiện đạt chứng nhận ${cert.type} tại ULIS
            </h4>
            <div class="grid grid-cols-1 gap-2.5">
              ${cert.examples.map(ex => `
                <div class="p-3 bg-blue-50/40 rounded-xl border border-blue-100 text-sm font-medium text-blue-950 flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                  <span>${ex}</span>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="p-6 bg-gradient-to-br from-slate-900 to-blue-950 rounded-2xl text-white shadow-md">
            <h5 class="text-base font-bold mb-1">Muốn tìm sự kiện cấp chứng nhận ${cert.type}?</h5>
            <p class="text-xs text-slate-300 mb-4 leading-relaxed">
              Event Hub đã tổng hợp sẵn các sự kiện cấp ${cert.type} trong tháng 11, 12/2026 và tháng 01/2027.
            </p>
            <button onclick="filterEventsByCert('${cert.type}')" class="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold rounded-xl text-xs flex items-center gap-2 transition">
              Xem sự kiện ${cert.type} trên Event Hub <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  initLucide();
}

function renderCertComparison(container) {
  container.innerHTML = `
    <div class="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 animate-fade-in overflow-x-auto">
      <div class="mb-6">
        <div class="flex items-center gap-2 mb-1">
          <span class="px-2.5 py-0.5 text-[11px] font-bold bg-blue-100 text-blue-900 rounded-full uppercase">Ma Trận Đối Chiếu</span>
          <span class="text-xs text-slate-500">Chuẩn hóa theo Quyết định ĐHQGHN</span>
        </div>
        <h3 class="text-2xl font-black text-slate-900 tracking-tight">Bảng So Sánh 3 Loại Chứng Nhận Ngoại Khóa ULIS</h3>
        <p class="text-sm text-slate-600 mt-0.5">Đối chiếu điều kiện, khung điểm rèn luyện và giá trị pháp lý đối với hồ sơ sinh viên</p>
      </div>

      <div class="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
        <table class="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="bg-slate-100/90 text-slate-800 border-b-2 border-slate-200">
              <th class="w-1/4 p-3.5 font-bold text-slate-700 border-r border-slate-200">Tiêu chí so sánh</th>
              <th class="w-1/4 p-3.5 font-extrabold text-blue-950 bg-blue-50/80 border-r border-slate-200">
                <span class="inline-flex items-center gap-1.5"><i data-lucide="book-open" class="w-4 h-4 text-blue-800"></i> A1: Học thuật & NCKH</span>
              </th>
              <th class="w-1/4 p-3.5 font-extrabold text-amber-950 bg-amber-50/80 border-r border-slate-200">
                <span class="inline-flex items-center gap-1.5"><i data-lucide="compass" class="w-4 h-4 text-amber-700"></i> A2: Kỹ năng & Hướng nghiệp</span>
              </th>
              <th class="w-1/4 p-3.5 font-extrabold text-emerald-950 bg-emerald-50/80">
                <span class="inline-flex items-center gap-1.5"><i data-lucide="hand-heart" class="w-4 h-4 text-emerald-700"></i> A3: Tình nguyện & Xã hội</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-3.5 font-bold text-slate-900 border-r border-slate-200 bg-slate-50/40">Bản chất hoạt động</td>
              <td class="p-3.5 text-slate-700 border-r border-slate-200 leading-relaxed">Hội thảo khoa học, tọa đàm chuyên môn, thi học thuật ngôn ngữ, nghiên cứu khoa học sinh viên</td>
              <td class="p-3.5 text-slate-700 border-r border-slate-200 leading-relaxed">Workshop kỹ năng mềm, ngày hội việc làm (Job Fair), giao lưu văn hóa quốc tế, lễ tân khánh tiết</td>
              <td class="p-3.5 text-slate-700 leading-relaxed">Hiến máu nhân đạo, Mùa hè xanh, Tiếp sức mùa thi, hoạt động cộng đồng, văn nghệ - thể thao</td>
            </tr>
            <tr class="hover:bg-slate-50/80 transition even:bg-slate-50/30">
              <td class="p-3.5 font-bold text-slate-900 border-r border-slate-200 bg-slate-50/40">Khung điểm rèn luyện (ĐRL)</td>
              <td class="p-3.5 font-bold text-blue-900 border-r border-slate-200 tabular-nums">5 – 15 điểm (Tiêu chí 1 & 2)</td>
              <td class="p-3.5 font-bold text-amber-900 border-r border-slate-200 tabular-nums">5 – 10 điểm (Tiêu chí 3)</td>
              <td class="p-3.5 font-bold text-emerald-900 tabular-nums">8 – 20 điểm (Tiêu chí 3 & 4)</td>
            </tr>
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-3.5 font-bold text-slate-900 border-r border-slate-200 bg-slate-50/40">Xét Học bổng KKHT</td>
              <td class="p-3.5 border-r border-slate-200">
                <span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-xs">Bắt buộc ưu tiên hàng đầu</span>
              </td>
              <td class="p-3.5 text-slate-600 border-r border-slate-200">Bổ trợ hoàn thiện hồ sơ</td>
              <td class="p-3.5 text-slate-600">Bổ trợ hoàn thiện hồ sơ</td>
            </tr>
            <tr class="hover:bg-slate-50/80 transition even:bg-slate-50/30">
              <td class="p-3.5 font-bold text-slate-900 border-r border-slate-200 bg-slate-50/40">Xét danh hiệu "Sinh viên 5 Tốt"</td>
              <td class="p-3.5 text-slate-700 border-r border-slate-200">Đạt chuẩn tiêu chí <strong class="text-blue-950">"Học tập tốt"</strong></td>
              <td class="p-3.5 text-slate-700 border-r border-slate-200">Đạt chuẩn tiêu chí <strong class="text-amber-950">"Hội nhập tốt"</strong></td>
              <td class="p-3.5">
                <span class="px-2 py-0.5 rounded bg-red-100 text-red-950 font-bold text-xs">Bắt buộc chuẩn "Tình nguyện tốt"</span>
              </td>
            </tr>
            <tr class="hover:bg-slate-50/80 transition">
              <td class="p-3.5 font-bold text-slate-900 border-r border-slate-200 bg-slate-50/40">Minh chứng hợp lệ</td>
              <td class="p-3.5 text-slate-600 border-r border-slate-200 text-xs leading-relaxed">Giấy khen, kỷ yếu NCKH, xác nhận Khoa / Phòng KHCN</td>
              <td class="p-3.5 text-slate-600 border-r border-slate-200 text-xs leading-relaxed">E-Certificate có mã QR xác thực, danh sách BTC Phòng CT&CT HSSV</td>
              <td class="p-3.5 text-slate-600 text-xs leading-relaxed">Giấy chứng nhận Đoàn - Hội trường, thẻ xác nhận hiến máu</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
  initLucide();
}

function updateEventPillUI(filterKey, clickedBtn) {
  document.querySelectorAll('.event-filter-pill').forEach(btn => {
    btn.classList.remove('ticketbox-pill-active');
    const isMatch = clickedBtn ? btn === clickedBtn : btn.dataset.pill === filterKey;
    if (isMatch) {
      btn.classList.add('ticketbox-pill-active');
    }
  });
}

function filterEventsByCert(certType, clickedBtn) {
  state.eventStatus = "all";
  state.eventCert = certType;
  state.eventDisplayLimit = 24;
  const certFilter = document.getElementById("filter-event-cert");
  if (certFilter) certFilter.value = certType;

  updateEventPillUI(certType, clickedBtn || null);
  renderEvents();
  switchAppTab("events", { anchorId: "event-hub" });
  showToast(`Đã lọc sự kiện cấp chứng nhận ${certType}!`, "info");
}

function initCertRecommender() {
  const submitBtn = document.getElementById("btn-calc-cert");
  const resultContainer = document.getElementById("cert-calc-result");
  if (!submitBtn || !resultContainer) return;

  submitBtn.addEventListener("click", () => {
    const goalSelect = document.getElementById("quiz-goal");
    const yearSelect = document.getElementById("quiz-year");
    if (!goalSelect || !yearSelect) return;

    const goal = goalSelect.value;
    const year = yearSelect.value;

    let advice = "";
    let recommendedCerts = [];
    let suggestedEvents = [];

    if (goal === "scholarship") {
      recommendedCerts = ["A1", "A2"];
      advice = `Đối với mục tiêu <strong>Săn Học bổng Khuyến khích Học tập</strong>, bạn cần duy trì điểm rèn luyện từ 80-90 điểm trở lên. Ưu tiên hàng đầu là tích lũy <strong>ít nhất 02 chứng nhận A1 (Học thuật & NCKH)</strong> và bổ sung thêm <strong>A2</strong> để tối đa hóa điểm Tiêu chí 1 và 2.`;
      suggestedEvents = ULIS_DATA.events.filter(e => e.certType === "A1").slice(0, 2);
    } else if (goal === "sv5t") {
      recommendedCerts = ["A3", "A1", "A2"];
      advice = `Để đạt danh hiệu <strong>Sinh viên 5 Tốt cấp Trường / cấp ĐHQGHN</strong>, điều kiện tiên quyết không thể thiếu là tiêu chí <em>'Tình nguyện tốt'</em>. Bạn bắt buộc phải có <strong>chứng nhận A3 (hiến máu hoặc tham gia chiến dịch tình nguyện Mùa hè xanh/Đông ấm)</strong>, đồng thời hoàn thành chứng nhận <strong>A1</strong> (tiêu chí Học tập) và <strong>A2</strong> (tiêu chí Hội nhập).`;
      suggestedEvents = ULIS_DATA.events.filter(e => e.certType === "A3").slice(0, 2);
    } else if (goal === "skills") {
      recommendedCerts = ["A2"];
      advice = `Để <strong>phát triển kỹ năng nghề nghiệp và tìm kiếm việc làm</strong> tại các doanh nghiệp đa quốc gia, bạn nên tập trung vào các sự kiện cấp <strong>chứng nhận A2</strong> như Ngày hội Việc làm ULIS Job Fair, các workshop về CV, LinkedIn và rèn luyện kỹ năng mềm.`;
      suggestedEvents = ULIS_DATA.events.filter(e => e.certType === "A2").slice(0, 2);
    } else {
      recommendedCerts = ["A3"];
      advice = `Để <strong>giải tỏa căng thẳng và mở rộng mối quan hệ bạn bè</strong>, các câu lạc bộ thuộc nhóm Sở thích & Năng khiếu (Âm nhạc MMC, Nhảy UDC, Bóng đá UFC) và các hoạt động tình nguyện ngoại khóa <strong>A3</strong> là sự lựa chọn lý tưởng nhất dành cho bạn!`;
      suggestedEvents = ULIS_DATA.events.filter(e => e.category === "talents").slice(0, 2);
    }

    resultContainer.innerHTML = `
      <div class="mt-6 p-6 bg-blue-50 border border-blue-200 rounded-2xl animate-fade-in text-sm text-blue-950">
        <div class="flex items-center gap-2 mb-2">
          <span class="w-3 h-3 rounded-full bg-blue-600"></span>
          <h4 class="font-bold text-blue-900 text-base">Lộ trình rèn luyện được cá nhân hóa cho bạn:</h4>
        </div>
        <p class="leading-relaxed mb-4">${advice}</p>

        <div class="mb-4">
          <span class="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-2">Chứng nhận bạn nên ưu tiên thu thập:</span>
          <div class="flex gap-2">
            ${recommendedCerts.map(c => `
              <span class="px-3 py-1 font-bold text-xs rounded-lg ${c === 'A1' ? 'badge-a1' : c === 'A2' ? 'badge-a2' : 'badge-a3'}">
                Chứng nhận ${c}
              </span>
            `).join("")}
          </div>
        </div>

        <div>
          <span class="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-2">Gợi ý hoạt động sắp diễn ra phù hợp:</span>
          <div class="space-y-2">
            ${suggestedEvents.map(ev => `
              <div class="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <span class="font-medium text-xs text-slate-900 truncate">${ev.title}</span>
                <button onclick="openEventModal('${ev.id}')" class="px-3 py-1 bg-blue-800 text-white rounded-lg text-xs font-bold hover:bg-blue-900 shrink-0">
                  Xem & Đăng ký
                </button>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
    initLucide();
  });
}

// ==========================================
// 4. BỐI CẢNH & KHẢO SÁT 105 SINH VIÊN ULIS
// ==========================================
function initSurveySection() {
  if (document.getElementById("chart-missed-3d")) {
    renderInteractiveCharts();
  }
}

// 3D Chart Drag to Rotate Handler with Level Double-Click Reset
function add3DRotation(chart) {
  if (!chart || !chart.container) return;
  const container = chart.container;
  const isColumn = chart.options.chart.type === 'column';
  // Angle tilted from below upwards 5° for columns (-5°), and 5° for circular discs (99.6% circle, no distortion)
  const defaultAlpha = isColumn ? -5 : 5;
  const defaultBeta = 0;
  let isDragging = false;
  let downX, downY, alpha, beta;

  function onMouseDown(e) {
    if (e.target.closest('.highcharts-legend') || e.target.closest('.highcharts-data-label')) return;
    isDragging = true;
    downX = e.clientX || (e.touches && e.touches[0].clientX);
    downY = e.clientY || (e.touches && e.touches[0].clientY);
    alpha = chart.options.chart.options3d.alpha;
    beta = chart.options.chart.options3d.beta;
    container.style.cursor = 'grabbing';
  }

  function onMouseMove(e) {
    if (!isDragging) return;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    if (clientX === undefined || clientY === undefined) return;

    const newAlpha = Math.min(75, Math.max(-20, alpha + (clientY - downY) * 0.3));
    const newBeta = beta + (clientX - downX) * 0.3;
    chart.update({
      chart: {
        options3d: {
          alpha: newAlpha,
          beta: newBeta
        }
      }
    }, false, false, false);
    chart.redraw(false);
  }

  function onMouseUp() {
    if (isDragging) {
      isDragging = false;
      container.style.cursor = 'grab';
    }
  }

  // Double click resets to perfectly level, requested 5° perspective
  container.addEventListener('dblclick', () => {
    chart.update({
      chart: {
        options3d: {
          alpha: defaultAlpha,
          beta: defaultBeta
        }
      }
    });
  });

  container.addEventListener('mousedown', onMouseDown);
  container.addEventListener('touchstart', onMouseDown, { passive: true });

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('touchmove', onMouseMove, { passive: true });

  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('touchend', onMouseUp);

  container.style.cursor = 'grab';
}

function renderInteractiveCharts() {
  if (!window.Highcharts) return;

  Highcharts.setOptions({
    chart: {
      style: {
        fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
      }
    },
    credits: { enabled: false }
  });

  // 1. Chart 3D Missed Events (3D Donut - 5° tilt, pure geometric circle, no distortion)
  const elMissed = document.getElementById("chart-missed-3d");
  if (elMissed && !elMissed.chartInstance) {
    elMissed.chartInstance = Highcharts.chart('chart-missed-3d', {
      chart: {
        type: 'pie',
        backgroundColor: 'transparent',
        spacing: [10, 10, 15, 10],
        options3d: {
          enabled: true,
          alpha: 5,
          beta: 0
        }
      },
      title: { text: null },
      tooltip: {
        headerFormat: '<span style="font-size:11px;font-weight:bold">{point.key}</span><br>',
        pointFormat: 'Tỷ lệ: <b>{point.y:.1f}%</b> ({point.count} SV)'
      },
      plotOptions: {
        pie: {
          innerSize: '55%',
          depth: 18,
          size: '78%',
          center: ['50%', '48%'],
          allowPointSelect: true,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            distance: 14,
            connectorPadding: 4,
            format: '<b>{point.name}</b><br><span style="color:#002B7F;font-weight:700">{point.y}%</span>',
            style: { fontSize: '11px', textOutline: 'none' }
          }
        }
      },
      series: [{
        name: 'Tỷ lệ',
        data: [
          { name: 'Thỉnh thoảng gặp phải', y: 42.9, count: 45, color: '#DC2626', sliced: true, selected: true },
          { name: 'Thường xuyên xảy ra', y: 28.6, count: 30, color: '#D97706' },
          { name: 'Hiếm khi gặp phải', y: 19.0, count: 20, color: '#059669' },
          { name: 'Chưa từng gặp (không có nhu cầu)', y: 5.7, count: 6, color: '#2563EB' },
          { name: 'Chưa từng xảy ra', y: 3.8, count: 4, color: '#64748B' }
        ]
      }]
    });
    add3DRotation(elMissed.chartInstance);
  }

  // 2. Chart 3D Channels (3D Pie - 5° tilt, pure geometric circle)
  const elChannels = document.getElementById("chart-channels-3d");
  if (elChannels && !elChannels.chartInstance) {
    elChannels.chartInstance = Highcharts.chart('chart-channels-3d', {
      chart: {
        type: 'pie',
        backgroundColor: 'transparent',
        spacing: [10, 10, 15, 10],
        options3d: {
          enabled: true,
          alpha: 5,
          beta: 0
        }
      },
      title: { text: null },
      tooltip: {
        headerFormat: '<span style="font-size:11px;font-weight:bold">{point.key}</span><br>',
        pointFormat: 'Tỷ lệ: <b>{point.y:.1f}%</b> ({point.count} SV)'
      },
      plotOptions: {
        pie: {
          depth: 18,
          size: '78%',
          center: ['50%', '48%'],
          allowPointSelect: true,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            distance: 14,
            format: '<b>{point.name}</b><br><span style="color:#002B7F;font-weight:700">{point.y}%</span>',
            style: { fontSize: '11px', textOutline: 'none' }
          }
        }
      },
      series: [{
        name: 'Tỷ lệ',
        data: [
          { name: 'Facebook Fanpage', y: 43.8, count: 46, color: '#1877F2', sliced: true, selected: true },
          { name: 'Bạn bè, người quen', y: 26.7, count: 28, color: '#F59E0B' },
          { name: 'Group sinh viên', y: 19.0, count: 20, color: '#10B981' },
          { name: 'Thông báo chính thức', y: 10.5, count: 11, color: '#6366F1' }
        ]
      }]
    });
    add3DRotation(elChannels.chartInstance);
  }

  // 3. Chart 3D Difficulties (3D Column - Tilted from below upwards 5°: alpha = -5, beta = 0)
  const elDiff = document.getElementById("chart-difficulties-3d");
  if (elDiff && !elDiff.chartInstance) {
    elDiff.chartInstance = Highcharts.chart('chart-difficulties-3d', {
      chart: {
        type: 'column',
        backgroundColor: 'transparent',
        margin: [25, 20, 50, 45],
        options3d: {
          enabled: true,
          alpha: -5,
          beta: 0,
          depth: 35,
          viewDistance: 25
        }
      },
      title: { text: null },
      xAxis: {
        categories: [
          'Chưa rõ CLB',
          'Trùng lịch học',
          'Trôi bài MXH',
          'Thủ tục khó',
          'Mơ hồ Cert',
          'Nhiễu kênh tin'
        ],
        labels: {
          style: { fontSize: '11px', color: '#1E293B', fontWeight: '600', whiteSpace: 'nowrap' },
          autoRotation: false,
          rotation: 0
        }
      },
      yAxis: {
        title: { text: 'Tỷ lệ sinh viên (%)' },
        max: 75,
        labels: { format: '{value}%' }
      },
      tooltip: {
        headerFormat: '<span style="font-size:11px;font-weight:bold">{point.key}</span><br>',
        pointFormat: 'Tỷ lệ sinh viên gặp khó khăn: <b>{point.y}%</b> ({point.count} SV)'
      },
      legend: { enabled: false },
      plotOptions: {
        column: {
          depth: 35,
          colorByPoint: true,
          colors: ['#002B7F', '#1E4ED8', '#2563EB', '#D97706', '#059669', '#64748B'],
          dataLabels: {
            enabled: true,
            format: '{point.y}%',
            style: { fontSize: '11px', fontWeight: 'bold', color: '#0F172A', textOutline: 'none' }
          }
        }
      },
      series: [{
        name: 'Tỷ lệ',
        data: [
          { y: 65.7, count: 69 },
          { y: 62.9, count: 66 },
          { y: 48.6, count: 51 },
          { y: 35.2, count: 37 },
          { y: 31.4, count: 33 },
          { y: 28.6, count: 30 }
        ]
      }]
    });
    add3DRotation(elDiff.chartInstance);
  }

  // 4. Chart 3D Readiness (3D Donut - 5° tilt, pure geometric circle)
  const elReady = document.getElementById("chart-readiness-3d");
  if (elReady && !elReady.chartInstance) {
    elReady.chartInstance = Highcharts.chart('chart-readiness-3d', {
      chart: {
        type: 'pie',
        backgroundColor: 'transparent',
        spacing: [10, 10, 15, 10],
        options3d: {
          enabled: true,
          alpha: 5,
          beta: 0
        }
      },
      title: { text: null },
      tooltip: {
        headerFormat: '<span style="font-size:11px;font-weight:bold">{point.key}</span><br>',
        pointFormat: 'Tỷ lệ: <b>{point.y:.1f}%</b> ({point.count} SV)'
      },
      plotOptions: {
        pie: {
          innerSize: '55%',
          depth: 18,
          size: '78%',
          center: ['50%', '48%'],
          allowPointSelect: true,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            distance: 14,
            format: '<b>{point.name}</b><br><span style="color:#002B7F;font-weight:700">{point.y}%</span>',
            style: { fontSize: '11px', textOutline: 'none' }
          }
        }
      },
      series: [{
        name: 'Tỷ lệ',
        data: [
          { name: 'Sẵn sàng dùng nếu tiện lợi', y: 34.3, count: 36, color: '#002B7F', sliced: true, selected: true },
          { name: 'Chưa chắc chắn, cần tìm hiểu', y: 18.1, count: 19, color: '#059669' },
          { name: 'Cân nhắc tùy tính năng', y: 16.2, count: 17, color: '#D97706' },
          { name: 'Không có nhu cầu', y: 16.2, count: 17, color: '#94A3B8' },
          { name: 'Rất sẵn sàng thường xuyên', y: 15.2, count: 16, color: '#10B981' }
        ]
      }]
    });
    add3DRotation(elReady.chartInstance);
  }

  // 5. Chart 3D Cert Understanding (3D Pie - 5° tilt, pure geometric circle)
  const elCert = document.getElementById("chart-cert-understanding-3d");
  if (elCert && !elCert.chartInstance) {
    elCert.chartInstance = Highcharts.chart('chart-cert-understanding-3d', {
      chart: {
        type: 'pie',
        backgroundColor: 'transparent',
        spacing: [10, 10, 15, 10],
        options3d: {
          enabled: true,
          alpha: 5,
          beta: 0
        }
      },
      title: { text: null },
      tooltip: {
        headerFormat: '<span style="font-size:11px;font-weight:bold">{point.key}</span><br>',
        pointFormat: 'Tỷ lệ: <b>{point.y:.1f}%</b> ({point.count} SV)'
      },
      plotOptions: {
        pie: {
          depth: 18,
          size: '78%',
          center: ['50%', '48%'],
          allowPointSelect: true,
          cursor: 'pointer',
          dataLabels: {
            enabled: true,
            distance: 14,
            format: '<b>{point.name}</b><br><span style="color:#002B7F;font-weight:700">{point.y}%</span>',
            style: { fontSize: '11px', textOutline: 'none' }
          }
        }
      },
      series: [{
        name: 'Tỷ lệ',
        data: [
          { name: 'Đã hiểu rất rõ & có chiến lược', y: 17.1, count: 18, color: '#059669' },
          { name: 'Hiểu cơ bản tiêu chí', y: 58.1, count: 61, color: '#002B7F', sliced: true, selected: true },
          { name: 'Mơ hồ hoặc chưa rõ quy chế', y: 24.8, count: 26, color: '#DC2626' }
        ]
      }]
    });
    add3DRotation(elCert.chartInstance);
  }

  // 6. Chart 3D Recruitment Schedule (3D Column - Tilted from below upwards 5°: alpha = -5, beta = 0)
  const elRecruit = document.getElementById("chart-recruitment-3d");
  if (elRecruit && !elRecruit.chartInstance) {
    elRecruit.chartInstance = Highcharts.chart('chart-recruitment-3d', {
      chart: {
        type: 'column',
        backgroundColor: 'transparent',
        margin: [25, 20, 50, 45],
        options3d: {
          enabled: true,
          alpha: -5,
          beta: 0,
          depth: 35,
          viewDistance: 25
        }
      },
      title: { text: null },
      xAxis: {
        categories: [
          'Chưa nắm được',
          'Nắm 1 vài CLB',
          'Nắm rất rõ'
        ],
        labels: {
          style: { fontSize: '11px', color: '#1E293B', fontWeight: '600', whiteSpace: 'nowrap' },
          autoRotation: false,
          rotation: 0
        }
      },
      yAxis: {
        title: { text: 'Tỷ lệ sinh viên (%)' },
        max: 60,
        labels: { format: '{value}%' }
      },
      tooltip: {
        headerFormat: '<span style="font-size:11px;font-weight:bold">{point.key}</span><br>',
        pointFormat: 'Tỷ lệ: <b>{point.y}%</b> ({point.count} SV)'
      },
      legend: { enabled: false },
      plotOptions: {
        column: {
          depth: 35,
          colorByPoint: true,
          colors: ['#DC2626', '#D97706', '#059669'],
          dataLabels: {
            enabled: true,
            format: '{point.y}%',
            style: { fontSize: '11px', fontWeight: 'bold', color: '#0F172A', textOutline: 'none' }
          }
        }
      },
      series: [{
        name: 'Tỷ lệ',
        data: [
          { y: 50.5, count: 53 },
          { y: 35.2, count: 37 },
          { y: 14.3, count: 15 }
        ]
      }]
    });
    add3DRotation(elRecruit.chartInstance);
  }
}

// ==========================================
// 5. CÂU HỎI THƯỜNG GẶP (FAQ)
// ==========================================
function initFaqAccordion() {
  const container = document.getElementById("faq-accordion-container");
  if (!container) return;
  // If already pre-rendered, nothing needed, or we can refresh
  initLucide();
}

function toggleFaq(index) {
  const answer = document.getElementById(`faq-answer-${index}`);
  const icon = document.getElementById(`faq-icon-${index}`);
  if (!answer || !icon) return;

  const isHidden = answer.classList.contains("hidden");
  if (isHidden) {
    answer.classList.remove("hidden");
    icon.style.transform = "rotate(180deg)";
  } else {
    answer.classList.add("hidden");
    icon.style.transform = "rotate(0deg)";
  }
}

// ==========================================
// 6. BIỂU MẪU GÓP Ý ẨN DANH (FEEDBACK FORM)
// ==========================================
function initFeedbackForm() {
  const form = document.getElementById("anonymous-feedback-form");
  const starInputs = document.querySelectorAll(".star-rating-btn");
  let selectedRating = 5;

  if (starInputs) {
    starInputs.forEach(btn => {
      btn.addEventListener("click", function() {
        selectedRating = parseInt(this.dataset.star, 10);
        document.getElementById("feedback-rating-val").value = selectedRating;
        updateStarDisplay(selectedRating);
      });
    });
  }

  function updateStarDisplay(rating) {
    starInputs.forEach(btn => {
      const val = parseInt(btn.dataset.star, 10);
      const icon = btn.querySelector("i");
      if (val <= rating) {
        btn.classList.add("text-amber-400");
        btn.classList.remove("text-slate-300");
        if (icon) icon.classList.add("fill-current");
      } else {
        btn.classList.remove("text-amber-400");
        btn.classList.add("text-slate-300");
        if (icon) icon.classList.remove("fill-current");
      }
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const userRole = document.getElementById("feedback-role") ? document.getElementById("feedback-role").value : "Sinh viên";
      const rating = document.getElementById("feedback-rating-val") ? document.getElementById("feedback-rating-val").value : 5;
      const primaryNeed = document.getElementById("feedback-feature") ? document.getElementById("feedback-feature").value : "Event Hub";
      const comment = document.getElementById("feedback-comment") ? document.getElementById("feedback-comment").value.trim() : "";

      if (!comment) {
        showToast("Vui lòng nhập vài dòng ý kiến đóng góp của bạn nhé!", "warning");
        return;
      }

      const newFeedback = {
        id: "fb-" + Date.now(),
        date: new Date().toLocaleString("vi-VN"),
        role: userRole,
        rating: rating,
        feature: primaryNeed,
        comment: comment
      };

      state.feedbacks.unshift(newFeedback);
      localStorage.setItem("ulis_feedbacks", JSON.stringify(state.feedbacks));
      if (typeof renderReviewsGrid === "function") renderReviewsGrid();

      form.reset();
      updateStarDisplay(5);
      showFeedbackSuccessModal(newFeedback);
      showToast("Cảm ơn bạn! Ý kiến đóng góp ẩn danh đã được ghi nhận.", "success");
    });
  }
}

function showFeedbackSuccessModal(feedback) {
  const html = `
    <div class="p-8 text-center animate-fade-in">
      <div class="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-200/60 shadow-xs">
        <i data-lucide="check-circle-2" class="w-10 h-10"></i>
      </div>
      <h3 class="text-xl font-bold text-slate-900 mb-2">Góp ý ẩn danh thành công!</h3>
      <p class="text-sm text-slate-600 max-w-md mx-auto mb-6">
        Nhóm 109 - Lớp FLF1007 xin chân thành cảm ơn ý kiến quý báu của bạn. Mọi đóng góp sẽ được tổng hợp cho đợt báo cáo kết quả thử nghiệm dự án ULIS Vibe vào tháng 12/2026.
      </p>

      <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs text-slate-600 mb-6 space-y-1">
        <p><strong>Đối tượng:</strong> ${feedback.role}</p>
        <p><strong>Đánh giá:</strong> ${feedback.rating} / 5 sao</p>
        <p><strong>Tính năng quan tâm:</strong> ${feedback.feature}</p>
        <p><strong>Nội dung đóng góp:</strong> "${feedback.comment}"</p>
      </div>

      <button onclick="closeModal()" class="px-6 py-2.5 bg-blue-800 text-white font-bold rounded-xl text-sm hover:bg-blue-900 transition cursor-pointer">
        Tiếp tục trải nghiệm ULIS Vibe
      </button>
    </div>
  `;

  openModal(html);
}

// ==========================================
// 7. KẾ HOẠCH TRIỂN KHAI, TRUYỀN THÔNG & NHÓM 109
// ==========================================
function initRoadmapAndTeam() {
  const btnTimeline = document.getElementById("btn-view-roadmap-timeline");
  const btnTable = document.getElementById("btn-view-roadmap-table");
  const viewTimeline = document.getElementById("roadmap-timeline-view");
  const viewTable = document.getElementById("roadmap-table-view");

  if (btnTimeline && btnTable && viewTimeline && viewTable) {
    btnTimeline.addEventListener("click", () => {
      btnTimeline.classList.add("bg-white", "text-blue-950", "shadow-2xs", "font-bold");
      btnTimeline.classList.remove("text-slate-600");
      btnTable.classList.remove("bg-white", "text-blue-950", "shadow-2xs", "font-bold");
      btnTable.classList.add("text-slate-600");
      viewTimeline.classList.remove("hidden");
      viewTable.classList.add("hidden");
    });

    btnTable.addEventListener("click", () => {
      btnTable.classList.add("bg-white", "text-blue-950", "shadow-2xs", "font-bold");
      btnTable.classList.remove("text-slate-600");
      btnTimeline.classList.remove("bg-white", "text-blue-950", "shadow-2xs", "font-bold");
      btnTimeline.classList.add("text-slate-600");
      viewTable.classList.remove("hidden");
      viewTimeline.classList.add("hidden");
    });
  }
  initLucide();
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================
function formatDateVietnamese(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  const toastMsg = document.getElementById("toast-message");
  const toastIcon = document.getElementById("toast-icon");
  if (!toast || !toastMsg) return;

  toastMsg.textContent = message;

  if (toastIcon) {
    if (type === "success") {
      toastIcon.innerHTML = `<i data-lucide="check-circle" class="w-5 h-5 text-emerald-400"></i>`;
    } else if (type === "warning") {
      toastIcon.innerHTML = `<i data-lucide="alert-triangle" class="w-5 h-5 text-amber-400"></i>`;
    } else {
      toastIcon.innerHTML = `<i data-lucide="info" class="w-5 h-5 text-blue-400"></i>`;
    }
    initLucide();
  }

  toast.classList.add("show");
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

// Xuất ra window
window.openEventModal = openEventModal;
window.openClubModal = openClubModal;
window.toggleSaveEvent = toggleSaveEvent;
window.toggleRegisterEvent = toggleRegisterEvent;
window.openSavedEventsModal = openSavedEventsModal;
window.closeModal = closeModal;
window.filterEventsByCert = filterEventsByCert;
window.resetEventFilters = resetEventFilters;
window.resetClubFilters = resetClubFilters;
window.changeCalendarMonth = changeCalendarMonth;
window.loadMoreEvents = loadMoreEvents;
window.collapseEvents = collapseEvents;
window.toggleFaq = toggleFaq;
window.showToast = showToast;

// ==========================================
// 8. TÍNH NĂNG MÔ PHỎNG CỔNG SỰ KIỆN YOUTH.IS.VNU
// ==========================================

// A. Bộ lọc trạng thái sự kiện (Đang mở đơn / Sắp diễn ra / Tất cả)
function filterEventsByStatus(status) {
  state.eventStatus = status;
  state.eventCert = 'all';
  state.eventDisplayLimit = 24;
  const certFilter = document.getElementById("filter-event-cert");
  if (certFilter) certFilter.value = "all";

  updateEventPillUI(status, null);
  renderEvents();
}
window.filterEventsByStatus = filterEventsByStatus;

// B. ULIS Hall of Fame (Tháng / Học kỳ, Lọc hạng mục, Hồ sơ Vinh danh & CLB Tiêu biểu)
const HALL_OF_FAME_DATA = {
  month: [
    {
      id: "hof-m-1",
      rank: 1,
      name: "Nguyễn Minh Châu",
      cohort: "Khóa K58 • QH2024",
      faculty: "Khoa Sư phạm Tiếng Anh",
      category: "academic",
      categoryLabel: "Học thuật & NCKH",
      titleBadge: "Đại sứ Ngoại khóa Tháng 11",
      badgesCount: 15,
      drl: 98,
      eventsCount: 9,
      certs: ["A1", "A2", "A3"],
      highlight: "Giải Nhất NCKH Sinh viên cấp Trường • BTC English Challenge 2026",
      quote: "Giữ nhịp tham gia đều đặn mỗi tháng 2–3 sự kiện giúp mình đủ chuẩn Học bổng KKHT và hoàn thiện hồ sơ trao đổi.",
      activities: [
        "Giải Nhất Hội nghị NCKH Sinh viên cấp Trường (Cert A1)",
        "Phó Trưởng ban Chuyên môn Cuộc thi Hùng biện English Challenge (Cert A1)",
        "Tình nguyện viên điều phối Tuần lễ Văn hóa Quốc tế ULIS (Cert A2 & A3)"
      ],
      accent: "gold",
      avatarBg: "bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950"
    },
    {
      id: "hof-m-2",
      rank: 2,
      name: "Trần Hoàng Nam",
      cohort: "Khóa K57 • QH2023",
      faculty: "Khoa NN&VH Nhật Bản",
      category: "leadership",
      categoryLabel: "Thủ lĩnh CLB",
      titleBadge: "Cán bộ CLB Năng nổ",
      badgesCount: 13,
      drl: 95,
      eventsCount: 8,
      certs: ["A1", "A2"],
      highlight: "Chủ nhiệm CLB Tiếng Nhật Hikari • Điều phối ULIS Japan Day 2026",
      quote: "Lịch tuyển quân và check-in trên ULIS Vibe giúp CLB tiết kiệm hàng chục giờ tổng hợp danh sách cộng điểm rèn luyện.",
      activities: [
        "Điều phối 1.200+ lượt khách tham dự ULIS Japan Day 2026 (Cert A2)",
        "Tác giả tham luận Diễn đàn Phương pháp Học Ngoại ngữ 2 (Cert A1)",
        "Mentor chương trình Buddy hỗ trợ 12 sinh viên trao đổi Đại học Tokyo"
      ],
      accent: "silver",
      avatarBg: "bg-gradient-to-br from-[#0038A8] to-[#0284C7] text-white"
    },
    {
      id: "hof-m-3",
      rank: 3,
      name: "Lê Phương Thảo",
      cohort: "Khóa K58 • QH2024",
      faculty: "Khoa NN&VH Trung Quốc",
      category: "volunteer",
      categoryLabel: "Tình nguyện",
      titleBadge: "Tình nguyện viên Tiêu biểu",
      badgesCount: 11,
      drl: 92,
      eventsCount: 7,
      certs: ["A2", "A3"],
      highlight: "Đội trưởng Nhóm Hậu cần CLB Hoa Đá • 45 giờ công ích tháng 11",
      quote: "Mình thích nhất tính năng lọc trực tiếp sự kiện cấp Cert A3 để rủ cả nhóm đăng ký Chiến dịch Giọt Hồng ULIS.",
      activities: [
        "Điều phối Ngày hội Hiến máu Nhân đạo ULIS – Thu về 320 đơn vị máu (Cert A3)",
        "Tổ chức gian hàng Thư pháp & Văn hóa Trung Hoa tại Sân A1–A2 (Cert A2)",
        "Tham gia Đội Thanh niên Xung kích hỗ trợ Tân sinh viên K60"
      ],
      accent: "bronze",
      avatarBg: "bg-gradient-to-br from-emerald-500 to-teal-700 text-white"
    },
    {
      id: "hof-m-4",
      rank: 4,
      name: "Phạm Gia Bảo",
      cohort: "Khóa K59 • QH2025",
      faculty: "Khoa NN&VH Hàn Quốc",
      category: "academic",
      categoryLabel: "Học thuật & NCKH",
      titleBadge: "Gương mặt Sáng tạo Số",
      badgesCount: 10,
      drl: 90,
      eventsCount: 7,
      certs: ["A1", "A2"],
      highlight: "Top 3 ULIS Hackathon 2026 • Thiết kế giải pháp học từ vựng AI",
      quote: "ULIS Hackathon là trải nghiệm bước ra khỏi vùng an toàn đáng nhớ nhất năm hai của mình.",
      activities: [
        "Giải Ba ULIS Hackathon 2026 – Đội AI Lingua (Cert A1)",
        "Đại biểu Diễn đàn Khoa học Sinh viên ULIS Students Forum (Cert A1)",
        "Thành viên Ban Truyền thông ULIS Media Club (UMC)"
      ],
      avatarBg: "bg-[#0B2341] text-white"
    },
    {
      id: "hof-m-5",
      rank: 5,
      name: "Vũ Khánh Linh",
      cohort: "Khóa K58 • QH2024",
      faculty: "Khoa NN&VH Đức",
      category: "leadership",
      categoryLabel: "Thủ lĩnh CLB",
      titleBadge: "Điều phối Lễ tân Cấp Trường",
      badgesCount: 9,
      drl: 89,
      eventsCount: 6,
      certs: ["A2", "A3"],
      highlight: "Đội phó Đội Lễ tân URT • Phụ trách đón tiếp Hội nghị Quốc tế",
      quote: "Đội Lễ tân cho mình tác phong chuyên nghiệp và nhiều giờ thực hành ngoại giao song ngữ ngay trên ghế giảng đường.",
      activities: [
        "Lễ tân chính Hội thảo Quốc tế Gặp gỡ Việt – Đức tại Sunwah (Cert A2)",
        "Ban Tổ chức ULIS Deutschtag & Hội chợ Giáng sinh 2026 (Cert A2)",
        "Sinh viên 5 Tốt cấp Liên Chi hội Khoa Đức"
      ],
      avatarBg: "bg-sky-700 text-white"
    },
    {
      id: "hof-m-6",
      rank: 6,
      name: "Đỗ Hải Yến",
      cohort: "Khóa K60 • QH2026",
      faculty: "Khoa NN&VH Pháp",
      category: "volunteer",
      categoryLabel: "Tình nguyện",
      titleBadge: "Tân Binh Tỏa Sáng K60",
      badgesCount: 8,
      drl: 88,
      eventsCount: 6,
      certs: ["A2", "A3"],
      highlight: "Tân sinh viên tích cực nhất K60 • 6 hoạt động cộng đồng & văn nghệ",
      quote: "Là năm nhất nhưng nhờ xem trước bảng mô tả CLB trên ULIS Vibe, mình trúng tuyển CLB từ tuần thứ 2 nhập học.",
      activities: [
        "Biểu diễn mở màn Đêm hội Chào Ngoại ngữ 2026 – Trăng hội muôn sắc (Cert A3)",
        "Tham gia Ngày Chủ nhật Xanh làm sạch khuôn viên Khoa Pháp (Cert A3)",
        "Hoàn thành Workshop Kỹ năng Hội nhập Tân sinh viên K60 (Cert A2)"
      ],
      avatarBg: "bg-indigo-700 text-white"
    },
    {
      id: "hof-m-7",
      rank: 7,
      name: "Hoàng Minh Đức",
      cohort: "Khóa K57 • QH2023",
      faculty: "Khoa Sư phạm Tiếng Anh",
      category: "academic",
      categoryLabel: "Học thuật & NCKH",
      titleBadge: "Quán quân Tranh biện",
      badgesCount: 8,
      drl: 87,
      eventsCount: 5,
      certs: ["A1", "A2"],
      highlight: "Best Speaker Giải Tranh biện Quốc tế • Thành viên EC ULIS",
      quote: "Tranh biện giúp sinh viên Ngoại ngữ rèn phản xạ tư duy bằng hai ngôn ngữ song song cực nhanh.",
      activities: [
        "Best Speaker Giải Tranh biện Hà Nội Mở rộng 2026 (Cert A1)",
        "Diễn giả khách mời Workshop IELTS & Kỹ năng Thuyết trình EC ULIS (Cert A1)",
        "Hướng dẫn phương pháp nghiên cứu cho sinh viên năm hai (Cert A2)"
      ],
      avatarBg: "bg-blue-800 text-white"
    },
    {
      id: "hof-m-8",
      rank: 8,
      name: "Nguyễn Hà Vy",
      cohort: "Khóa K59 • QH2025",
      faculty: "Khoa Ngôn ngữ & Văn hóa Nga",
      category: "volunteer",
      categoryLabel: "Tình nguyện",
      titleBadge: "Nhân ái & Gắn kết",
      badgesCount: 7,
      drl: 86,
      eventsCount: 5,
      certs: ["A2", "A3"],
      highlight: "Ban Chủ nhiệm Dự án Áo ấm cho Em • Cộng tác viên Văn nghệ Trường",
      quote: "Mỗi chuyến đi tình nguyện đều là một bài học sống thực tế mà không giáo trình nào thay thế được.",
      activities: [
        "Trưởng nhóm gây quỹ 450 suất quà Đông Ấm Vùng Cao 2026 (Cert A3)",
        "Biên đạo tiết mục giao lưu Văn hóa Việt – Nga tại Vũ Đình Liên (Cert A3)",
        "Hỗ trợ điều phối Gian hàng Tư vấn Việc làm ULIS Job Fair (Cert A2)"
      ],
      avatarBg: "bg-emerald-700 text-white"
    }
  ],
  term: [
    {
      id: "hof-t-1",
      rank: 1,
      name: "Nguyễn Minh Châu",
      cohort: "Khóa K58 • QH2024",
      faculty: "Khoa Sư phạm Tiếng Anh",
      category: "academic",
      categoryLabel: "Học thuật & NCKH",
      titleBadge: "Sinh viên 5 Tốt Tiêu biểu Cấp ĐHQGHN",
      badgesCount: 28,
      drl: 99,
      eventsCount: 16,
      certs: ["A1", "A2", "A3"],
      highlight: "99/100 ĐRL Học kỳ I • Chủ nhiệm Dự án NCKH đạt Giải Xuất sắc ĐHQGHN",
      quote: "Tổng kết 16 sự kiện trong cả học kỳ, mọi chứng nhận A1–A2–A3 của mình đều được đối soát QR đúng hạn.",
      activities: [
        "Đạt 06 Chứng nhận A1 (Học thuật, NCKH, Hackathon & Hùng biện)",
        "Đạt 05 Chứng nhận A2 (Lễ tân URT, Kỹ năng lãnh đạo, Buddy Quốc tế)",
        "Đạt 05 Chứng nhận A3 (Mùa Hè Xanh Ba Vì & Hiến máu Giọt Hồng ULIS)"
      ],
      accent: "gold",
      avatarBg: "bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950"
    },
    {
      id: "hof-t-2",
      rank: 2,
      name: "Vũ Khánh Linh",
      cohort: "Khóa K58 • QH2024",
      faculty: "Khoa NN&VH Đức",
      category: "leadership",
      categoryLabel: "Thủ lĩnh CLB",
      titleBadge: "Thủ lĩnh Sinh viên Toàn diện",
      badgesCount: 24,
      drl: 97,
      eventsCount: 14,
      certs: ["A1", "A2", "A3"],
      highlight: "97/100 ĐRL • Điều phối 14 sự kiện ngoại giao & Ngày hội Việc làm toàn trường",
      quote: "Vai trò cán bộ Đội Lễ tân và Ban Chấp hành Hội Sinh viên mang lại cho mình mạng lưới kết nối vô giá.",
      activities: [
        "Điều hành hậu cần chuỗi 59 doanh nghiệp tham dự ULIS Job Fair 2026 (Cert A2)",
        "Trưởng ban Sự kiện ULIS Deutschtag – Ngày hội Văn hóa Đức (Cert A2)",
        "Đồng tác giả công trình NCKH Phương pháp Giảng dạy Tiếng Đức (Cert A1)"
      ],
      accent: "silver",
      avatarBg: "bg-gradient-to-br from-[#0038A8] to-[#0284C7] text-white"
    },
    {
      id: "hof-t-3",
      rank: 3,
      name: "Trần Hoàng Nam",
      cohort: "Khóa K57 • QH2023",
      faculty: "Khoa NN&VH Nhật Bản",
      category: "leadership",
      categoryLabel: "Thủ lĩnh CLB",
      titleBadge: "Chủ nhiệm CLB Xuất sắc Nhất Kỳ",
      badgesCount: 22,
      drl: 96,
      eventsCount: 13,
      certs: ["A1", "A2", "A3"],
      highlight: "96/100 ĐRL • Dẫn dắt CLB Hikari đạt Top 1 CLB Học thuật năng động nhất",
      quote: "Từ một thành viên rụt rè năm nhất đến Chủ nhiệm CLB năm tư, ngoại khóa là phần rực rỡ nhất ở ULIS.",
      activities: [
        "Tổ chức thành công 09 chuyên đề học thuật & 03 trại giao lưu Việt – Nhật",
        "Đạt Học bổng Giao lưu Sinh viên Đông Á JASSO 2026",
        "Hỗ trợ 120+ tân sinh viên Khoa Nhật định hướng lộ trình rèn luyện"
      ],
      accent: "bronze",
      avatarBg: "bg-gradient-to-br from-emerald-500 to-teal-700 text-white"
    },
    {
      id: "hof-t-4",
      rank: 4,
      name: "Lê Phương Thảo",
      cohort: "Khóa K58 • QH2024",
      faculty: "Khoa NN&VH Trung Quốc",
      category: "volunteer",
      categoryLabel: "Tình nguyện",
      titleBadge: "Bằng khen Đoàn ĐHQGHN",
      badgesCount: 20,
      drl: 95,
      eventsCount: 12,
      certs: ["A1", "A2", "A3"],
      highlight: "95/100 ĐRL • 120+ giờ công tác tình nguyện tại Ba Vì & Hòa Bình",
      quote: "Chứng nhận A3 không chỉ là điểm rèn luyện mà còn là kỷ niệm cùng đồng đội ở những vùng quê xa.",
      activities: [
        "Chỉ huy Phó Đội Hình Mùa Hè Xanh ULIS tại Ba Vì 2026 (Cert A3)",
        "Giải Nhì Cuộc thi Dịch thuật Giao thương Việt – Trung (Cert A1)",
        "3 lần liên tiếp hiến máu toàn phần tại Ngày hội Giọt Hồng ULIS (Cert A3)"
      ],
      avatarBg: "bg-emerald-700 text-white"
    },
    {
      id: "hof-t-5",
      rank: 5,
      name: "Phạm Gia Bảo",
      cohort: "Khóa K59 • QH2025",
      faculty: "Khoa NN&VH Hàn Quốc",
      category: "academic",
      categoryLabel: "Học thuật & NCKH",
      titleBadge: "Gương mặt Công nghệ & Đổi mới",
      badgesCount: 18,
      drl: 93,
      eventsCount: 11,
      certs: ["A1", "A2"],
      highlight: "93/100 ĐRL • Tham gia ULIS FIRE Day 9.0 & Hackathon cấp ĐHQGHN",
      quote: "Sinh viên ngoại ngữ kết hợp công nghệ mở ra rất nhiều cơ hội thực tập hấp dẫn ngay từ năm hai.",
      activities: [
        "Dự án Smart Flashcard lọt Chung kết ULIS FIRE Day 9.0 (Cert A1)",
        "Giải Ba ULIS Hackathon 2026 (Cert A1)",
        "Tình nguyện viên truyền thông chuỗi sự kiện Khoa Hàn (Cert A2)"
      ],
      avatarBg: "bg-[#0B2341] text-white"
    },
    {
      id: "hof-t-6",
      rank: 6,
      name: "Hoàng Minh Đức",
      cohort: "Khóa K57 • QH2023",
      faculty: "Khoa Sư phạm Tiếng Anh",
      category: "academic",
      categoryLabel: "Học thuật & NCKH",
      titleBadge: "Học bổng Khuyến khích Xuất sắc",
      badgesCount: 17,
      drl: 92,
      eventsCount: 10,
      certs: ["A1", "A2"],
      highlight: "92/100 ĐRL • 3 kỳ liên tiếp đạt Học bổng KKHT loại Xuất sắc",
      quote: "Cân bằng GPA 3.85 và hoạt động CLB hoàn toàn khả thi nếu chọn lọc sự kiện đúng mục tiêu ngay đầu kỳ.",
      activities: [
        "Quán quân Tranh biện English Challenge & Best Speaker khu vực (Cert A1)",
        "Trưởng ban Học thuật CLB Tiếng Anh EC ULIS nhiệm kỳ 2025–2026 (Cert A2)",
        "Báo cáo viên Hội thảo Định hướng Học thuật Sinh viên K60 (Cert A1)"
      ],
      avatarBg: "bg-blue-800 text-white"
    },
    {
      id: "hof-t-7",
      rank: 7,
      name: "Bùi Thùy Dương",
      cohort: "Khóa K59 • QH2025",
      faculty: "Khoa Sư phạm Tiếng Anh",
      category: "leadership",
      categoryLabel: "Thủ lĩnh CLB",
      titleBadge: "Ngôi sao Nghệ thuật AC4U",
      badgesCount: 16,
      drl: 91,
      eventsCount: 10,
      certs: ["A2", "A3"],
      highlight: "91/100 ĐRL • Biên tập & Dàn dựng Đêm nhạc Chào Ngoại ngữ 2026",
      quote: "Sân khấu AC4U / MMC giúp tụi mình cháy hết mình và rèn kỹ năng quản lý dự án sân khấu hàng nghìn khán giả.",
      activities: [
        "Giám đốc Sáng tạo Đêm nhạc Chào Tân Sinh viên K60 (Cert A3)",
        "Thành viên Đội nhảy UDC biểu diễn tại ĐHQGHN Festival (Cert A3)",
        "Trợ giảng Workshop Giao tiếp Sân khấu cho tân thành viên (Cert A2)"
      ],
      avatarBg: "bg-purple-700 text-white"
    },
    {
      id: "hof-t-8",
      rank: 8,
      name: "Đỗ Hải Yến",
      cohort: "Khóa K60 • QH2026",
      faculty: "Khoa NN&VH Pháp",
      category: "volunteer",
      categoryLabel: "Tình nguyện",
      titleBadge: "Tân Sinh viên Ưu tú Toàn kỳ",
      badgesCount: 15,
      drl: 90,
      eventsCount: 9,
      certs: ["A1", "A2", "A3"],
      highlight: "90/100 ĐRL • Top 1 K60 có đủ trọn bộ A1 + A2 + A3 ngay học kỳ đầu tiên",
      quote: "Cảm ơn ULIS Vibe đã giúp K60 tụi mình không bị lạc giữa hàng trăm bài đăng Facebook trôi nhanh mỗi ngày.",
      activities: [
        "Hoàn thành trọn bộ 03 loại Chứng nhận A1, A2, A3 trong Học kỳ I",
        "Huy chương Bạc Giải Cầu lông Sinh viên ULIS Mở rộng (Cert A3)",
        "Đạt Giải Khuyến khích Hùng biện Tiếng Pháp Pháp ngữ 2026 (Cert A1)"
      ],
      avatarBg: "bg-indigo-700 text-white"
    }
  ]
};

const HALL_TOP_CLUBS = [
  {
    clubId: "ec-ulis",
    rank: 1,
    name: "CLB Tiếng Anh (EC ULIS)",
    group: "Học thuật",
    metric: "240 thành viên • 12 sự kiện/kỳ",
    award: "CLB Học thuật Xuất sắc Nhất",
    img: "./assets/clubs/ec-ulis.webp?v=20261215_clubreal"
  },
  {
    clubId: "volunteer-club",
    rank: 2,
    name: "CLB Tình Nguyện Hoa Đá",
    group: "Tình nguyện",
    metric: "310 thành viên • 15 chiến dịch/năm",
    award: "Cờ Thi đua Tình nguyện ULIS",
    img: "./assets/clubs/volunteer-club.webp?v=20261215_clubreal"
  },
  {
    clubId: "mmc-ulis",
    rank: 3,
    name: "Art Club For Uliser (AC4U / MMC)",
    group: "Nghệ thuật",
    metric: "165 thành viên • Sân khấu & Âm nhạc",
    award: "CLB Sáng tạo & Phong trào Tiêu biểu",
    img: "./assets/clubs/mmc-ulis.webp?v=20261216_clubfix"
  }
];

function initHallOfFame() {
  renderHallOfFame();
}

function switchLeaderboardTab(type) {
  state.hallPeriod = type === "term" ? "term" : "month";
  const btnMonth = document.getElementById("tab-lb-month");
  const btnTerm = document.getElementById("tab-lb-term");

  if (btnMonth && btnTerm) {
    if (state.hallPeriod === "month") {
      btnMonth.className = "px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#0B2341] text-white transition shadow-xs cursor-pointer";
      btnTerm.className = "px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer";
      showToast("Đang hiển thị Hall of Fame Tháng 11/2026", "info");
    } else {
      btnTerm.className = "px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#0B2341] text-white transition shadow-xs cursor-pointer";
      btnMonth.className = "px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer";
      showToast("Đang hiển thị Hall of Fame tích lũy Toàn Học Kỳ I (2026–2027)", "info");
    }
  }
  renderHallOfFame();
}
window.switchLeaderboardTab = switchLeaderboardTab;

function filterHallOfFame(cat, btnEl) {
  state.hallCategory = cat || "all";
  document.querySelectorAll(".hall-cat-btn").forEach((b) => {
    b.className = "hall-cat-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer";
  });
  if (btnEl) {
    btnEl.className = "hall-cat-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#0B2341] text-white transition cursor-pointer";
  }
  renderHallOfFame();
}
window.filterHallOfFame = filterHallOfFame;

function renderHallOfFame() {
  const podiumEl = document.getElementById("hall-podium-container");
  const runnersEl = document.getElementById("hall-runners-container");
  const clubsEl = document.getElementById("hall-clubs-container");
  if (!podiumEl || !runnersEl) return;

  const rawList = HALL_OF_FAME_DATA[state.hallPeriod] || HALL_OF_FAME_DATA.month;
  const filtered = state.hallCategory === "all"
    ? rawList
    : rawList.filter((h) => h.category === state.hallCategory);

  const top3 = filtered.slice(0, 3);
  const runners = filtered.slice(3);

  const certPill = (c) => {
    const map = {
      A1: "bg-blue-100 text-blue-900",
      A2: "bg-amber-100 text-amber-900",
      A3: "bg-emerald-100 text-emerald-900"
    };
    return `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold ${map[c] || "bg-slate-100 text-slate-700"}">${c}</span>`;
  };

  podiumEl.innerHTML = top3.map((person, idx) => {
    const isChampion = state.hallCategory === "all" ? idx === 0 : idx === 0;
    const displayOrderClass = state.hallCategory === "all"
      ? (idx === 0 ? "md:order-2 md:-translate-y-2" : idx === 1 ? "md:order-1" : "md:order-3")
      : "";

    if (isChampion) {
      return `
        <article onclick="openHonoreeModal('${person.id}')" class="podium-rank-1 ${displayOrderClass} bg-[#0B2341] text-white p-6 rounded-2xl border-2 border-amber-400/90 shadow-xl shadow-blue-950/20 flex flex-col justify-between cursor-pointer group hover:-translate-y-2.5 transition-all duration-300">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest uppercase text-amber-300">
                <i data-lucide="crown" class="w-4 h-4 text-amber-300"></i>
                ${String(idx + 1).padStart(2, "0")} — QUÁN QUÂN
              </span>
              <span class="text-xs font-bold text-sky-200">${person.cohort}</span>
            </div>

            <div class="flex items-center gap-3.5 mb-4">
              <div class="w-14 h-14 rounded-2xl ${person.avatarBg} font-black text-lg flex items-center justify-center shrink-0 ring-2 ring-amber-300/80 shadow-md">
                ${getUserInitials(person.name)}
              </div>
              <div class="min-w-0">
                <h3 class="text-lg font-extrabold text-white flex items-center gap-1.5 group-hover:text-amber-300 transition">
                  <span class="truncate">${person.name}</span>
                  <i data-lucide="badge-check" class="w-4 h-4 text-emerald-400 shrink-0"></i>
                </h3>
                <p class="text-xs text-sky-200 truncate">${person.faculty}</p>
                <span class="inline-block mt-1 text-[11px] font-bold text-amber-300">${person.titleBadge}</span>
              </div>
            </div>

            <p class="text-xs text-blue-100/95 leading-relaxed mb-4 line-clamp-2">${person.highlight}</p>

            <div class="grid grid-cols-3 gap-2 p-3 rounded-xl bg-white/10 border border-white/10 text-center mb-4">
              <div>
                <span class="block text-base font-black text-white tabular-nums">${person.badgesCount}</span>
                <span class="text-[10px] text-sky-200 uppercase font-bold">Huy hiệu</span>
              </div>
              <div>
                <span class="block text-base font-black text-emerald-300 tabular-nums">${person.drl}</span>
                <span class="text-[10px] text-sky-200 uppercase font-bold">Điểm RL</span>
              </div>
              <div>
                <span class="block text-base font-black text-amber-300 tabular-nums">${person.eventsCount}</span>
                <span class="text-[10px] text-sky-200 uppercase font-bold">Sự kiện</span>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-3 border-t border-white/15">
            <div class="flex items-center gap-1.5">
              ${person.certs.map((c) => `<span class="px-2 py-0.5 rounded bg-white/15 text-white text-[10px] font-extrabold">${c}</span>`).join("")}
            </div>
            <span class="text-xs font-bold text-amber-300 group-hover:underline">Xem hồ sơ danh dự →</span>
          </div>
        </article>
      `;
    }

    const rankBadgeColor = idx === 1 ? "text-[#0038A8]" : "text-emerald-700";
    const rankRing = idx === 1 ? "podium-rank-2 border-sky-200/90 hover:border-sky-400" : "podium-rank-3 border-emerald-200/90 hover:border-emerald-400";
    return `
      <article onclick="openHonoreeModal('${person.id}')" class="${rankRing} ${displayOrderClass} bg-white p-6 rounded-2xl border shadow-sm hover:shadow-md flex flex-col justify-between cursor-pointer group hover:-translate-y-1 transition-all duration-300">
        <div>
          <div class="flex items-center justify-between gap-2 mb-4">
            <span class="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest uppercase ${rankBadgeColor}">
              <i data-lucide="medal" class="w-4 h-4"></i>
              Hạng ${String(idx + 1).padStart(2, "0")}
            </span>
            <span class="text-xs font-semibold text-slate-500">${person.cohort}</span>
          </div>

          <div class="flex items-center gap-3.5 mb-4">
            <div class="w-12 h-12 rounded-2xl ${person.avatarBg} font-black text-base flex items-center justify-center shrink-0 shadow-xs">
              ${getUserInitials(person.name)}
            </div>
            <div class="min-w-0">
              <h3 class="text-base font-extrabold text-[#0B2341] truncate group-hover:text-[#0038A8] transition">${person.name}</h3>
              <p class="text-xs text-slate-500 truncate">${person.faculty}</p>
              <span class="inline-block mt-1 text-[11px] font-bold text-[#0284C7]">${person.titleBadge}</span>
            </div>
          </div>

          <p class="text-xs text-slate-600 leading-relaxed mb-4 line-clamp-2">${person.highlight}</p>

          <div class="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center mb-4">
            <div>
              <span class="block text-base font-black text-[#0B2341] tabular-nums">${person.badgesCount}</span>
              <span class="text-[10px] text-slate-500 uppercase font-bold">Huy hiệu</span>
            </div>
            <div>
              <span class="block text-base font-black text-emerald-700 tabular-nums">${person.drl}</span>
              <span class="text-[10px] text-slate-500 uppercase font-bold">Điểm RL</span>
            </div>
            <div>
              <span class="block text-base font-black text-[#0038A8] tabular-nums">${person.eventsCount}</span>
              <span class="text-[10px] text-slate-500 uppercase font-bold">Sự kiện</span>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-3 border-t border-slate-100">
          <div class="flex items-center gap-1.5">
            ${person.certs.map(certPill).join("")}
          </div>
          <span class="text-xs font-bold text-[#0038A8] group-hover:underline">Xem hồ sơ →</span>
        </div>
      </article>
    `;
  }).join("");

  if (runners.length === 0) {
    runnersEl.innerHTML = `
      <div class="p-6 text-center bg-white rounded-xl border border-slate-200/70 text-xs text-slate-600">
        Tất cả gương mặt tiêu biểu trong hạng mục này đã hiển thị ở Podium Top 3 phía trên. Chọn <strong>Tất cả</strong> để xem toàn bộ Top 8.
      </div>
    `;
  } else {
    runnersEl.innerHTML = runners.map((p, i) => {
      const shownRank = state.hallCategory === "all" ? p.rank : (i + 4);
      return `
        <div onclick="openHonoreeModal('${p.id}')" class="p-3.5 sm:p-4 bg-white rounded-xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xs transition flex items-center justify-between gap-3 cursor-pointer group">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-7 h-7 rounded-lg bg-slate-100 text-[#0B2341] text-xs font-black flex items-center justify-center shrink-0 tabular-nums">#${shownRank}</span>
            <div class="w-10 h-10 rounded-xl ${p.avatarBg} text-xs font-black flex items-center justify-center shrink-0">
              ${getUserInitials(p.name)}
            </div>
            <div class="min-w-0">
              <h4 class="text-xs sm:text-sm font-bold text-[#0B2341] truncate group-hover:text-[#0038A8] transition">${p.name}</h4>
              <p class="text-[11px] text-slate-500 truncate">${p.faculty} • ${p.cohort}</p>
            </div>
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <div class="hidden sm:flex items-center gap-1">
              ${p.certs.map(certPill).join("")}
            </div>
            <div class="text-right">
              <span class="block text-xs sm:text-sm font-black text-emerald-700 tabular-nums">${p.drl} ĐRL</span>
              <span class="text-[10px] text-slate-500 font-semibold tabular-nums">${p.eventsCount} sự kiện</span>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 group-hover:text-[#0038A8] transition"></i>
          </div>
        </div>
      `;
    }).join("");
  }

  if (clubsEl) {
    clubsEl.innerHTML = HALL_TOP_CLUBS.map((c) => `
      <div onclick="openClubModal('${c.clubId}')" class="p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50/70 border border-slate-200/70 hover:border-sky-300 transition flex items-center gap-3 cursor-pointer group">
        <div class="w-16 h-12 rounded-lg overflow-hidden bg-slate-200 shrink-0 relative">
          <img src="${c.img}" alt="${c.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#0B2341]/90 text-amber-300 text-[9px] font-black">#${c.rank}</span>
        </div>
        <div class="min-w-0 flex-1">
          <h4 class="text-xs font-extrabold text-[#0B2341] truncate group-hover:text-[#0038A8] transition">${c.name}</h4>
          <p class="text-[11px] text-emerald-700 font-bold truncate">${c.award}</p>
          <p class="text-[10px] text-slate-500 truncate">${c.metric}</p>
        </div>
      </div>
    `).join("");
  }

  initLucide();
}

function openHonoreeModal(honoreeId) {
  const allHonorees = [...HALL_OF_FAME_DATA.month, ...HALL_OF_FAME_DATA.term];
  const person = allHonorees.find((h) => h.id === honoreeId);
  if (!person) return;

  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="bg-[#0B2341] text-white p-6 sm:p-8 relative">
      <button onclick="closeModal()" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition">
        <i data-lucide="x" class="w-5 h-5"></i>
      </button>
      <p class="text-[11px] font-extrabold uppercase tracking-widest text-amber-300 mb-2 flex items-center gap-2">
        <i data-lucide="award" class="w-4 h-4"></i>
        <span>ULIS Hall of Fame • Hạng #${person.rank} (${state.hallPeriod === "term" ? "Toàn Học Kỳ I" : "Tháng 11/2026"})</span>
      </p>
      <div class="flex flex-col sm:flex-row sm:items-center gap-4 mt-3">
        <div class="w-16 h-16 rounded-2xl ${person.avatarBg} font-black text-xl flex items-center justify-center shrink-0 ring-2 ring-amber-300">
          ${getUserInitials(person.name)}
        </div>
        <div>
          <h3 class="text-2xl font-black text-white">${person.name}</h3>
          <p class="text-xs sm:text-sm text-sky-200 mt-0.5">${person.faculty} • ${person.cohort}</p>
          <span class="inline-block mt-1.5 text-xs font-bold text-emerald-300">${person.titleBadge}</span>
        </div>
      </div>
    </div>

    <div class="p-6 sm:p-8 space-y-5">
      <div class="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
        <div>
          <span class="block text-xl font-black text-[#0B2341] tabular-nums">${person.drl}/100</span>
          <span class="text-[11px] font-semibold text-slate-500">Điểm rèn luyện</span>
        </div>
        <div>
          <span class="block text-xl font-black text-[#0038A8] tabular-nums">${person.badgesCount}</span>
          <span class="text-[11px] font-semibold text-slate-500">Huy hiệu đối soát</span>
        </div>
        <div>
          <span class="block text-xl font-black text-emerald-700 tabular-nums">${person.eventsCount}</span>
          <span class="text-[11px] font-semibold text-slate-500">Sự kiện tham gia</span>
        </div>
      </div>

      <blockquote class="p-4 rounded-xl bg-sky-50/70 border border-sky-200 text-xs sm:text-sm text-[#0B2341] italic leading-relaxed">
        “${person.quote}”
      </blockquote>

      <div>
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-2">
          <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i> Hồ sơ hoạt động nổi bật được xác nhận
        </h4>
        <ul class="space-y-2 text-xs sm:text-sm text-slate-700">
          ${person.activities.map((a) => `
            <li class="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span class="w-2 h-2 rounded-full bg-[#0284C7] mt-1.5 shrink-0"></span>
              <span>${a}</span>
            </li>
          `).join("")}
        </ul>
      </div>

      <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <a href="#event-hub" onclick="closeModal(); switchAppTab('events', { scroll: true });" class="px-4 py-2.5 ticketbox-gradient-btn rounded-xl text-xs font-bold transition shadow-xs">
          Săn sự kiện lên Bảng Vàng →
        </a>
        <button onclick="closeModal()" class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer">
          Đóng hồ sơ
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  initLucide();
}
window.openHonoreeModal = openHonoreeModal;

// C. Tin Tức & Bản Tin Ngoại Khóa (9 bài viết chính thức + Lọc danh mục + Modal chi tiết)
const NEWS_LIST = [
  {
    id: "news-01",
    category: "notice",
    categoryLabel: "THÔNG BÁO",
    categoryColor: "text-blue-900",
    title: "Kế Hoạch Xét Cấp Chứng Nhận Ngoại Khóa A1 – A2 – A3 Học Kỳ I (2026 – 2027)",
    date: "15/11/2026",
    unit: "Phòng CT&CT HSSV • Trường ĐH Ngoại ngữ",
    readTime: "Đọc trong 3 phút",
    img: "./assets/events/ev-019.webp?v=20261215_220",
    summary: "Hướng dẫn chi tiết quy trình thu nộp và thẩm định minh chứng tham gia hoạt động ngoại khóa dành cho sinh viên các khóa QH2023, QH2024, QH2025 và QH2026.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Kính gửi toàn thể sinh viên các khóa QH2023, QH2024, QH2025 và QH2026,</p>
        <p>Nhằm chuẩn hóa việc thẩm định và công nhận quyền lợi tham gia hoạt động ngoại khóa, Phòng CT&CT HSSV phối hợp cùng Đoàn Thanh niên – Hội Sinh viên thông báo kế hoạch nộp và xét cấp chứng nhận A1, A2, A3 cho Học kỳ I năm học 2026 – 2027:</p>
        <div class="p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-2">
          <p><strong>1. Thời gian mở cổng nộp minh chứng:</strong> Từ ngày 01/12/2026 đến hết 23:59 ngày 25/12/2026.</p>
          <p><strong>2. Hình thức nộp:</strong> Trực tuyến qua hệ thống ULIS Vibe hoặc cổng dịch vụ sinh viên.</p>
          <p><strong>3. Thời gian công bố kết quả:</strong> Dự kiến ngày 10/01/2027.</p>
        </div>
        <p>Sinh viên lưu ý kiểm tra đối chiếu mã hoạt động với <strong>Cert Hub</strong> trên ULIS Vibe để nộp đúng danh mục minh chứng, tránh sai sót khi xét học bổng khuyến khích học tập.</p>
      </div>
    `
  },
  {
    id: "news-02",
    category: "notice",
    categoryLabel: "PHONG TRÀO",
    categoryColor: "text-emerald-700",
    title: "Phát Động Chiến Dịch “Sinh Viên 5 Tốt” & Tháng Rèn Luyện Sinh Viên ULIS 2026",
    date: "10/11/2026",
    unit: "Đoàn TNCS Hồ Chí Minh – Hội Sinh viên ULIS",
    readTime: "Đọc trong 4 phút",
    img: "./assets/events/ev-051.webp?v=20261215_220",
    summary: "Chuỗi 15 hoạt động kết hợp tọa đàm hội nhập quốc tế, rèn luyện thể lực và công tác tình nguyện vì cộng đồng tại Ba Vì dành cho đoàn viên sinh viên.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Chào mừng Năm học 2026 – 2027 và phong trào thi đua cao điểm sinh viên,</p>
        <p>Đoàn Thanh niên – Hội Sinh viên Trường ĐH Ngoại ngữ chính thức phát động chiến dịch “Sinh viên 5 Tốt” cấp trường và cấp ĐHQGHN với 5 tiêu chí toàn diện: <strong>Đạo đức tốt – Học tập tốt – Thể lực tốt – Tình nguyện tốt – Hội nhập tốt</strong>.</p>
        <div class="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-2">
          <p><strong>• Chuỗi 15 hội thảo chuyên môn:</strong> Hỗ trợ sinh viên hoàn thành tiêu chí Học tập tốt (Cert A1).</p>
          <p><strong>• Hoạt động tình nguyện Ba Vì:</strong> Tích lũy 01 chứng nhận A3 và 15 ngày công tình nguyện.</p>
          <p><strong>• Quyền lợi đặc biệt:</strong> Ưu tiên xét học bổng Thắp sáng tương lai, suất trao đổi quốc tế.</p>
        </div>
      </div>
    `
  },
  {
    id: "news-03",
    category: "culture",
    categoryLabel: "VĂN HÓA",
    categoryColor: "text-purple-800",
    title: "Khai Mạc Tuần Lễ Văn Hóa Quốc Tế & Chung Kết Hùng Biện Ngoại Ngữ 2026",
    date: "05/11/2026",
    unit: "Hội Sinh viên ĐH Ngoại ngữ – ĐHQGHN",
    readTime: "Đọc trong 2 phút",
    img: "./assets/events/ev-14.webp?v=20261215_real2",
    summary: "Sân chơi quy tụ hơn 30 gian hàng văn hóa đa quốc gia và các đội thi xuất sắc đại diện các ngôn ngữ đào tạo tại ULIS tranh tài tại Hội trường Vũ Đình Liên.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Sự kiện văn hóa thường niên lớn nhất trường đã chính thức mở màn!</p>
        <p>Tuần lễ Văn hóa Quốc tế 2026 quy tụ hơn 30 gian hàng truyền thống từ các khoa ngôn ngữ: Anh, Pháp, Nga, Trung, Đức, Nhật, Hàn và khoa Ngôn ngữ & Văn hóa các nước Ả Rập.</p>
        <div class="p-4 bg-purple-50 rounded-2xl border border-purple-100 space-y-2">
          <p><strong>• Địa điểm:</strong> Khuôn viên Sân A1–A2 & Hội trường Vũ Đình Liên.</p>
          <p><strong>• Quyền lợi tham gia:</strong> Cấp Giấy chứng nhận ngoại khóa chuẩn A2 (Kỹ năng & Hội nhập quốc tế) + 5 điểm rèn luyện.</p>
        </div>
      </div>
    `
  },
  {
    id: "news-04",
    category: "notice",
    categoryLabel: "HƯỚNG DẪN ĐRL",
    categoryColor: "text-sky-800",
    title: "Chuẩn Hóa Quy Trình Check-in QR & Đối Soát Điểm Rèn Luyện Tự Động Trên ULIS Vibe",
    date: "02/11/2026",
    unit: "Nhóm Đề án 109 • Lớp FLF1007",
    readTime: "Đọc trong 3 phút",
    img: "./assets/events/ev-017.webp?v=20261215_220",
    summary: "Giải pháp đồng bộ mã QR sự kiện giúp sinh viên tránh thất lạc giấy chứng nhận bản cứng và tự động cộng dồn điểm dự phóng trong Cert Hub.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Không còn lo quên mang hoặc rách mất giấy chứng nhận cuối kỳ,</p>
        <p>Từ Học kỳ I 2026–2027, các sự kiện đăng tải trên Event Hub đều gắn sẵn mã phân loại chứng nhận (A1, A2, A3) và khung điểm rèn luyện minh bạch theo quy chế ĐHQGHN.</p>
        <div class="p-4 bg-sky-50 rounded-2xl border border-sky-200 space-y-2">
          <p><strong>• Bước 1:</strong> Bấm Lưu sự kiện & Check-in bằng mã QR tại bàn lễ tân.</p>
          <p><strong>• Bước 2:</strong> Mở tab Cert Hub & dùng Bộ mô phỏng ĐRL để theo dõi mốc Học bổng KKHT (>= 85đ).</p>
        </div>
      </div>
    `
  },
  {
    id: "news-05",
    category: "achievement",
    categoryLabel: "HỌC THUẬT",
    categoryColor: "text-blue-900",
    title: "Chung Kết ULIS HACKATHON 2026: 24 Đội Thi Bứt Phá Ý Tưởng Đại Học Thông Minh",
    date: "06/11/2026",
    unit: "Trung tâm ĐMST & Đề án FIRE ULIS",
    readTime: "Đọc trong 3 phút",
    img: "./assets/events/ev-06.webp?v=20261215_real2",
    summary: "Với chủ đề “ULIS+ for a smarter university”, sinh viên đa ngành đã trình diễn hàng loạt sản phẩm chuyển đổi số đời sống sinh viên.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">48 giờ tranh tài nảy lửa tại Hội trường Vũ Đình Liên & Sunwah,</p>
        <p>24 đội thi xuất sắc đến từ các khoa ngôn ngữ kết hợp liên ngành công nghệ đã trình bày nguyên mẫu ứng dụng phục vụ học tập ngoại ngữ, quản lý câu lạc bộ và cá nhân hóa lộ trình sinh viên.</p>
        <div class="p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-2">
          <p><strong>• Giải thưởng:</strong> Tổng giá trị 50 triệu đồng cùng gói ươm tạo ý tưởng FIRE Day.</p>
          <p><strong>• Chứng nhận:</strong> Thí sinh và cổ động viên checkin đầy đủ nhận Cert A1 (NCKH & Đổi mới sáng tạo).</p>
        </div>
      </div>
    `
  },
  {
    id: "news-06",
    category: "achievement",
    categoryLabel: "NCKH & ĐMST",
    categoryColor: "text-indigo-800",
    title: "ULIS FIRE Day 9.0: Gần 40 Gian Trưng Bày Dự Án Khởi Nghiệp & Sáng Tạo Sinh Viên",
    date: "14/03/2026",
    unit: "Ban Tổ chức Ngày hội ĐMST ULIS",
    readTime: "Đọc trong 3 phút",
    img: "./assets/events/ev-03.webp?v=20261215_real2",
    summary: "Sự kiện thường niên truyền cảm hứng nghiên cứu khoa học và tinh thần khởi nghiệp cho hơn 1.500 sinh viên Ngoại ngữ ngay tại khuôn viên trường.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Nơi những ý tưởng nghiên cứu bước ra khỏi trang giấy,</p>
        <p>ULIS FIRE Day 9.0 kết nối các nhóm sinh viên NCKH với cố vấn doanh nghiệp và các cựu sinh viên khởi nghiệp thành công, mở rộng góc nhìn ứng dụng ngoại ngữ trong kinh tế số.</p>
        <div class="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 space-y-2">
          <p><strong>• Quy mô:</strong> 38 gian trưng bày dự án + Tọa đàm với 06 nhà sáng lập trẻ.</p>
          <p><strong>• Chứng nhận:</strong> Cấp Cert A1 cho tác giả dự án và Cert A2 cho sinh viên tham quan trải nghiệm.</p>
        </div>
      </div>
    `
  },
  {
    id: "news-07",
    category: "achievement",
    categoryLabel: "NGHỀ NGHIỆP",
    categoryColor: "text-amber-800",
    title: "ULIS Job Fair 2026 Quy Tụ 59 Doanh Nghiệp Đa Quốc Gia Tuyển Dụng Sinh Viên",
    date: "13/03/2026",
    unit: "Trung tâm Hỗ trợ Sinh viên • job.ulis.vnu.edu.vn",
    readTime: "Đọc trong 3 phút",
    img: "./assets/events/ev-04.webp?v=20261215_real2",
    summary: "Hơn 1.200 vị trí thực tập sinh biên-phiên dịch, giảng dạy, truyền thông và quản trị nhân sự đa ngôn ngữ được mở trực tiếp tại sân trường.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Cầu nối việc làm uy tín nhất trong năm dành cho sinh viên ULIS,</p>
        <p>59 doanh nghiệp trong và ngoài nước (Nhật Bản, Hàn Quốc, Đức, Anh, Trung Quốc…) đã trực tiếp phỏng vấn thử, chỉnh sửa CV song ngữ và tuyển dụng thực tập sinh ngay tại các gian trại.</p>
        <div class="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
          <p><strong>• Chuyên đề nổi bật:</strong> Mock Interview bằng 5 thứ tiếng & Workshop định vị thương hiệu cá nhân.</p>
          <p><strong>• Chứng nhận:</strong> Cấp Chứng nhận A2 (Kỹ năng & Hội nhập nghề nghiệp).</p>
        </div>
      </div>
    `
  },
  {
    id: "news-08",
    category: "achievement",
    categoryLabel: "HÙNG BIỆN",
    categoryColor: "text-blue-900",
    title: "Chung Kết Hùng Biện Ngoại Ngữ & Tọa Đàm Dịch Thuật Cabin Thế Hệ Mới 2026",
    date: "28/10/2026",
    unit: "Liên Chi hội & Các Khoa Ngôn ngữ ULIS",
    readTime: "Đọc trong 2 phút",
    img: "./assets/events/ev-08.webp?v=20261215_real2",
    summary: "Đêm chung kết tôn vinh bản lĩnh sân khấu, khả năng lập luận đa văn hóa và tư duy phản biện của 14 thí sinh xuất sắc nhất toàn trường.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Bản lĩnh ngôn ngữ tỏa sáng trên sân khấu Sunwah,</p>
        <p>Các thí sinh đã vượt qua 3 vòng thi: Thuyết trình chủ đề toàn cầu hóa, Tranh biện đối kháng trực tiếp và Xử lý tình huống ngoại giao bằng tiếng Anh, Nhật, Trung, Đức, Hàn.</p>
        <div class="p-4 bg-slate-100 rounded-2xl border border-slate-200 space-y-2">
          <p><strong>• Hội đồng Giám khảo:</strong> Giảng viên cao cấp ULIS và chuyên gia từ các Đại sứ quán.</p>
          <p><strong>• Ghi nhận:</strong> Top 6 thí sinh xuất sắc được đề cử học bổng Giao lưu Văn hóa Quốc tế 2027.</p>
        </div>
      </div>
    `
  },
  {
    id: "news-09",
    category: "culture",
    categoryLabel: "CLB & ÂM NHẠC",
    categoryColor: "text-teal-800",
    title: "Bùng Nổ Đêm Nhạc Chào Ngoại Ngữ 2026 & Màn Kết Hợp Của Các CLB Nghệ Thuật ULIS",
    date: "26/09/2026",
    unit: "AC4U / MMC • ULIS Dance Club • Đội Văn nghệ",
    readTime: "Đọc trong 2 phút",
    img: "./assets/clubs/mmc-ulis.webp?v=20261216_clubfix",
    summary: "Hơn 3.000 tân sinh viên K60 và giảng viên hòa mình vào đại tiệc âm thanh – ánh sáng tại Sân trường A1–A2 trong đêm hội thường niên.",
    content: `
      <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
        <p class="font-semibold text-slate-900">Dấu ấn đầu đời sinh viên không thể quên tại giảng đường Phạm Văn Đồng,</p>
        <p>Từ các tiết mục acoustic sâu lắng của AC4U/MMC đến vũ đạo bùng nổ của ULIS Dance Club (UDC), đêm hội đã chính thức mở ra hành trình thanh xuân rực rỡ cho thế hệ sinh viên QH2026.</p>
        <div class="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2">
          <p><strong>• Tuyển thành viên:</strong> Sinh viên quan tâm ban Hát, Nhạc cụ, Vũ đạo và Media có thể nộp đơn trực tiếp trên tab <strong>CLB & Đội nhóm</strong>.</p>
        </div>
      </div>
    `
  }
];

const NEWS_DATA = NEWS_LIST.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

function filterNewsByCategory(cat, btnEl) {
  state.newsCategory = cat || "all";
  document.querySelectorAll(".news-cat-btn").forEach((b) => {
    b.className = "news-cat-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer";
  });
  if (btnEl) {
    btnEl.className = "news-cat-btn px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#0B2341] text-white transition cursor-pointer";
  }
  renderNewsGrid();
}
window.filterNewsByCategory = filterNewsByCategory;

function renderNewsGrid() {
  const container = document.getElementById("news-container");
  const countLabel = document.getElementById("news-count-label");
  if (!container) return;

  const list = state.newsCategory === "all"
    ? NEWS_LIST
    : NEWS_LIST.filter((n) => n.category === state.newsCategory);

  if (countLabel) {
    countLabel.textContent = `${list.length} bản tin chính thức`;
  }

  container.innerHTML = list.map((item) => `
    <article onclick="openNewsModal('${item.id}')" class="interactive-card bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md hover:border-sky-300 flex flex-col justify-between cursor-pointer group transition-all">
      <div>
        <div class="aspect-video w-full overflow-hidden bg-slate-100 relative">
          <img src="${item.img}" alt="${item.title}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        </div>
        <div class="p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-2 text-xs mb-3">
            <span class="${item.categoryColor} font-extrabold uppercase tracking-wider text-[11px]">${item.categoryLabel}</span>
            <span class="text-slate-400">•</span>
            <span class="text-slate-500 font-medium">${item.date}</span>
            <span class="text-slate-400">•</span>
            <span class="text-slate-500 font-medium truncate max-w-[170px]">${item.unit}</span>
          </div>
          <h3 class="text-base sm:text-lg font-bold text-[#0B2341] group-hover:text-blue-900 transition mb-2.5 leading-snug line-clamp-2">
            ${item.title}
          </h3>
          <p class="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
            ${item.summary}
          </p>
        </div>
      </div>
      <div class="px-5 sm:px-6 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-900">
        <span class="text-slate-500 font-medium">${item.readTime}</span>
        <span class="flex items-center gap-1 group-hover:translate-x-1 transition-transform">Chi tiết thông báo <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i></span>
      </div>
    </article>
  `).join("");

  initLucide();
}

function openNewsModal(newsId) {
  const item = NEWS_DATA[newsId];
  if (!item) return;

  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="relative">
      <div class="aspect-video w-full overflow-hidden bg-slate-950">
        <img src="${item.img}" alt="${item.title}" class="w-full h-full object-cover" />
      </div>
      <button onclick="closeModal()" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center transition backdrop-blur-md">
        <i data-lucide="x" class="w-5 h-5"></i>
      </button>
    </div>
    <div class="p-6 sm:p-8">
      <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
        <span class="font-extrabold uppercase tracking-wider ${item.categoryColor}">${item.categoryLabel}</span>
        <span>•</span>
        <span>${item.date}</span>
        <span>•</span>
        <span>${item.unit}</span>
      </div>
      <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-4 leading-tight">
        ${item.title}
      </h3>
      ${item.content}
      <div class="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
        <a href="#event-hub" onclick="closeModal(); switchAppTab('events', { scroll: true });" class="text-xs font-bold text-blue-900 hover:underline">
          ← Khám phá các sự kiện liên quan
        </a>
        <button onclick="closeModal()" class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer">
          Đóng thông báo
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  initLucide();
}
window.openNewsModal = openNewsModal;

// D. Gallery Khoảnh Khắc Sinh Viên (12 Ảnh Thật + Bộ lọc + Lightbox Modal)
const GALLERY_ITEMS = [
  {
    id: "gal-01",
    category: "culture",
    tag: "VĂN HÓA QUỐC TẾ",
    tagColor: "text-amber-300",
    title: "Chào Ngoại Ngữ 2026: Trăng Hội Muôn Sắc",
    meta: "Sân trường A1–A2 • 3.000+ sinh viên",
    img: "./assets/events/ev-01.webp?v=20261215_real2",
    story: "Toàn cảnh sân trường ĐH Ngoại ngữ lung linh ánh đèn trong đêm hội Chào Tân sinh viên K60 với phần trình diễn ánh sáng và diễu hành 8 khối ngành ngôn ngữ.",
    credit: "Ban Truyền thông Đoàn – Hội ULIS"
  },
  {
    id: "gal-02",
    category: "academic",
    tag: "ĐỔI MỚI SÁNG TẠO",
    tagColor: "text-sky-300",
    title: "Chung Kết ULIS Hackathon 2026",
    meta: "Hội trường Vũ Đình Liên • 24 đội thi",
    img: "./assets/events/ev-06.webp?v=20261215_real2",
    story: "Khoảnh khắc các đội thi trình bày sản phẩm công nghệ học thuật trong khuôn khổ chủ đề ULIS+ for a smarter university trước ban giám khảo.",
    credit: "Trung tâm ĐMST & Đề án FIRE"
  },
  {
    id: "gal-03",
    category: "clubs",
    tag: "CLB & NGHỆ THUẬT",
    tagColor: "text-emerald-300",
    title: "Đêm Nhạc Sân Khấu Art Club AC4U / MMC",
    meta: "Sân khấu Ngoại khóa • Ban nhạc & Vocal",
    img: "./assets/clubs/mmc-ulis.webp?v=20261216_clubfix",
    story: "Phần trình diễn live band kết hợp vocal bùng nổ của Art Club For Uliser – nơi kết nối hàng trăm bạn trẻ đam mê âm nhạc và sản xuất âm thanh tại ULIS.",
    credit: "Art Club For Uliser (AC4U / MMC)"
  },
  {
    id: "gal-04",
    category: "culture",
    tag: "NGÀY HỘI NHẬT BẢN",
    tagColor: "text-rose-300",
    title: "ULIS Japan Day 2026: Sắc Màu Văn Hóa",
    meta: "Khoa NN&VH Nhật Bản • 30+ gian trải nghiệm",
    img: "./assets/events/ev-13.webp?v=20261215_real2",
    story: "Sinh viên diện trang phục Yukata, trải nghiệm thư pháp Shodo, trà đạo và điệu múa Yosakoi truyền thống ngay trong khuôn viên nhà trường.",
    credit: "CLB Tiếng Nhật Hikari"
  },
  {
    id: "gal-05",
    category: "academic",
    tag: "NGHIÊN CỨU & KHỞI NGHIỆP",
    tagColor: "text-amber-300",
    title: "Ngày Hội Sáng Tạo ULIS FIRE Day 9.0",
    meta: "Vườn ươm Khởi nghiệp • 38 gian dự án",
    img: "./assets/events/ev-03.webp?v=20261215_real2",
    story: "Lễ vinh danh các nhóm sinh viên đạt giải thưởng Đổi mới sáng tạo UI Award và trình diễn dự án khởi nghiệp đa ngôn ngữ.",
    credit: "Đề án FIRE ULIS"
  },
  {
    id: "gal-06",
    category: "clubs",
    tag: "VŨ ĐẠO SINH VIÊN",
    tagColor: "text-sky-300",
    title: "Showcase Vũ Đạo ULIS Dance Club (UDC)",
    meta: "Sân trường A1 • 40+ thành viên biểu diễn",
    img: "./assets/clubs/udc-ulis.webp?v=20261215_clubreal",
    story: "Tiết mục vũ đạo đồng đều và năng lượng của ULIS Dance Club thu hút tiếng reo hò từ hàng nghìn khán giả trong ngày hội Club Day.",
    credit: "ULIS Dance Club (UDC)"
  },
  {
    id: "gal-07",
    category: "volunteer",
    tag: "TÌNH NGUYỆN XÃ HỘI",
    tagColor: "text-emerald-300",
    title: "Chiến Dịch Mùa Hè Xanh & Cộng Đồng Ba Vì",
    meta: "Đội Tình nguyện Hoa Đá • 45+ chiến sĩ áo xanh",
    img: "./assets/events/ev-051.webp?v=20261215_220",
    story: "Các tình nguyện viên ULIS mang lớp học ngoại ngữ miễn phí và công trình thanh niên về với thiếu nhi vùng ngoại thành Ba Vì.",
    credit: "CLB Tình nguyện Hoa Đá"
  },
  {
    id: "gal-08",
    category: "culture",
    tag: "NGÀY HỘI ĐỨC",
    tagColor: "text-amber-300",
    title: "ULIS Deutschtag & Hội Chợ Giáng Sinh",
    meta: "Khoa NN&VH Đức • Vũ Đình Liên",
    img: "./assets/events/ev-14.webp?v=20261215_real2",
    story: "Không gian Hội chợ Giáng sinh Weihnachtsmarkt ấm áp cùng các gian ẩm thực Đức và giao lưu sinh viên quốc tế.",
    credit: "Liên Chi hội Khoa Đức"
  },
  {
    id: "gal-09",
    category: "academic",
    tag: "NGHỀ NGHIỆP TƯƠNG LAI",
    tagColor: "text-sky-300",
    title: "ULIS Job Fair – Kết Nối 59 Doanh Nghiệp",
    meta: "Sân trường ULIS • 1.200+ cơ hội thực tập",
    img: "./assets/events/ev-04.webp?v=20261215_real2",
    story: "Sinh viên các khóa K57–K59 trực tiếp nộp CV, tham gia phỏng vấn thử đa ngôn ngữ tại các gian tuyển dụng.",
    credit: "job.ulis.vnu.edu.vn"
  },
  {
    id: "gal-10",
    category: "clubs",
    tag: "CLB HỌC THUẬT",
    tagColor: "text-blue-300",
    title: "Sinh Hoạt Chuyên Đề CLB Tiếng Anh EC ULIS",
    meta: "Tòa A2 • Tranh biện & Thuyết trình tiếng Anh",
    img: "./assets/clubs/ec-ulis.webp?v=20261215_clubreal",
    story: "Không khí thảo luận sôi nổi hàng tuần của EC ULIS – một trong những CLB học thuật lâu đời và đông đảo thành viên nhất trường.",
    credit: "English Club ULIS (EC)"
  },
  {
    id: "gal-11",
    category: "volunteer",
    tag: "LỄ TÂN & ĐỐI NGOẠI",
    tagColor: "text-amber-300",
    title: "Đội Lễ Tân Ngoại Ngữ URT Tại Hội Nghị Lớn",
    meta: "Hội trường Sunwah • Tác phong chuyên nghiệp",
    img: "./assets/clubs/reception-team.webp?v=20261215_clubreal",
    story: "Đội Lễ tân URT đồng hành trong công tác đón tiếp đại biểu, lãnh đạo ĐHQGHN và khách mời đại sứ quán tại các sự kiện trọng đại.",
    credit: "ULIS Reception Team (URT)"
  },
  {
    id: "gal-12",
    category: "volunteer",
    tag: "GIỌT HỒNG ULIS",
    tagColor: "text-rose-300",
    title: "Ngày Hội Hiến Máu & Tình Nguyện Nhân Ái",
    meta: "Nhà đa năng ULIS • 320+ đơn vị máu",
    img: "./assets/clubs/volunteer-club.webp?v=20261215_clubreal",
    story: "Mỗi giọt máu cho đi, một cuộc đời ở lại – hình ảnh đẹp truyền thống của sinh viên ULIS trong các đợt hiến máu toàn trường.",
    credit: "Đội Thanh niên Vận động Hiến máu ULIS"
  }
];

function filterGalleryByCategory(cat, btnEl) {
  state.galleryCategory = cat || "all";
  document.querySelectorAll(".gallery-cat-btn").forEach((b) => {
    b.className = "gallery-cat-btn px-4 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition cursor-pointer";
  });
  if (btnEl) {
    btnEl.className = "gallery-cat-btn px-4 py-2 rounded-xl text-xs font-bold bg-[#0B2341] text-white transition cursor-pointer";
  }
  renderGalleryGrid();
}
window.filterGalleryByCategory = filterGalleryByCategory;

function renderGalleryGrid() {
  const container = document.getElementById("gallery-container");
  if (!container) return;

  const list = state.galleryCategory === "all"
    ? GALLERY_ITEMS
    : GALLERY_ITEMS.filter((g) => g.category === state.galleryCategory);

  container.innerHTML = list.map((item) => `
    <div onclick="openGalleryModal('${item.id}')" class="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900 shadow-sm hover:shadow-xl cursor-pointer transition-all duration-300">
      <img src="${item.img}" alt="${item.title}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent"></div>
      <div class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
        <i data-lucide="maximize-2" class="w-4 h-4"></i>
      </div>
      <div class="absolute bottom-3.5 left-3.5 right-3.5 text-white">
        <span class="text-[10px] font-extrabold uppercase tracking-wider ${item.tagColor}">${item.tag}</span>
        <h4 class="text-xs sm:text-sm font-bold leading-snug mt-0.5 line-clamp-2">${item.title}</h4>
        <p class="text-[11px] text-slate-300 mt-0.5 truncate">${item.meta}</p>
      </div>
    </div>
  `).join("");

  initLucide();
}

function openGalleryModal(galId) {
  const activeList = state.galleryCategory === "all"
    ? GALLERY_ITEMS
    : GALLERY_ITEMS.filter((g) => g.category === state.galleryCategory);
  const idx = activeList.findIndex((g) => g.id === galId);
  const item = idx >= 0 ? activeList[idx] : GALLERY_ITEMS.find((g) => g.id === galId);
  if (!item) return;

  const prevItem = activeList[(idx - 1 + activeList.length) % activeList.length];
  const nextItem = activeList[(idx + 1) % activeList.length];

  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="relative bg-slate-950">
      <div class="aspect-video w-full overflow-hidden">
        <img src="${item.img}" alt="${item.title}" class="w-full h-full object-cover" />
      </div>
      <button onclick="closeModal()" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center transition backdrop-blur-md">
        <i data-lucide="x" class="w-5 h-5"></i>
      </button>
    </div>
    <div class="p-6 sm:p-8 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-[11px] font-extrabold uppercase tracking-widest text-[#0038A8]">${item.tag} • ${item.meta}</span>
        <span class="text-xs text-slate-500 font-medium">${idx + 1} / ${activeList.length}</span>
      </div>
      <h3 class="text-xl sm:text-2xl font-extrabold text-[#0B2341] leading-snug">${item.title}</h3>
      <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${item.story}</p>
      <p class="text-xs text-slate-500 flex items-center gap-1.5">
        <i data-lucide="camera" class="w-3.5 h-3.5 text-[#0284C7]"></i>
        <span>Nguồn ảnh thực tế: <strong>${item.credit}</strong></span>
      </p>

      <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <button onclick="openGalleryModal('${prevItem.id}')" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 transition cursor-pointer">
            <i data-lucide="chevron-left" class="w-4 h-4"></i> Ảnh trước
          </button>
          <button onclick="openGalleryModal('${nextItem.id}')" class="px-3.5 py-2 rounded-xl bg-[#0B2341] hover:bg-blue-900 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer">
            Ảnh tiếp <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
        </div>
        <button onclick="closeModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer">
          Đóng
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  initLucide();
}
window.openGalleryModal = openGalleryModal;

// E. Đánh Giá Thực Tế Từ Sinh Viên (9 reviews + User Feedback sync + 5 Câu hỏi phỏng vấn)
const BASE_REVIEWS = [
  {
    id: "rev-01",
    topic: "Event Hub",
    name: "Nguyễn Minh Anh",
    faculty: "QH2024 • Khoa Sư phạm Tiếng Anh",
    rating: 5,
    quote: "Trước đây toàn lướt Facebook mà bị trôi bài, lỡ mất mấy workshop học thuật hay ho. Từ ngày xem trên Event Hub theo lọc A1 là đặt lịch đi đầy đủ, lại tiện bấm Lưu sự kiện.",
    avatarBg: "bg-sky-100 text-[#0038A8]"
  },
  {
    id: "rev-02",
    topic: "Club Directory",
    name: "Trần Đức Thắng",
    faculty: "QH2025 • Khoa NN&VH Nhật Bản",
    rating: 5,
    quote: "Khoảnh khắc mới vào năm nhất mình bị ngợp vì có tới hơn 20 CLB. Danh bạ có mục Thời gian tuyển & Điểm mạnh riêng giúp mình chọn trúng CLB Hikari ngay tuần đầu.",
    avatarBg: "bg-emerald-100 text-emerald-700"
  },
  {
    id: "rev-03",
    topic: "Cert Hub",
    name: "Lê Thu Hà",
    faculty: "QH2023 • Khoa NN&VH Trung Quốc",
    rating: 5,
    quote: "Thích nhất là Bộ Mô Phỏng Điểm Rèn Luyện trên Cert Hub! Nhìn thấy mình cần thêm bao nhiêu chứng nhận A2 để chạm ngưỡng học bổng Xuất sắc rõ ràng hơn hẳn.",
    avatarBg: "bg-amber-100 text-amber-800"
  },
  {
    id: "rev-04",
    topic: "Góp ý",
    name: "Phạm Bảo Ngọc",
    faculty: "QH2024 • Ban Chủ nhiệm CLB Học thuật",
    rating: 5,
    quote: "Giao diện sáng, xanh mát đúng chất ULIS và rất mượt trên điện thoại. Nếu Nhóm 109 đồng bộ thêm thông báo nhắc lịch Google Calendar tự động nữa là điểm 10/10!",
    avatarBg: "bg-purple-100 text-purple-800"
  },
  {
    id: "rev-05",
    topic: "Event Hub",
    name: "Hoàng Tuấn Khanh",
    faculty: "QH2026 • Tân Sinh viên Ngôn ngữ Hàn",
    rating: 5,
    quote: "Bố cục thẻ sự kiện giống Ticketbox cực kỳ dễ nhìn! Em ấn xem Lịch tháng một phát là biết tuần nào rảnh để sắp xếp đi cả đêm nhạc lẫn hội thảo việc làm.",
    avatarBg: "bg-blue-100 text-blue-900"
  },
  {
    id: "rev-06",
    topic: "Cert Hub",
    name: "Vũ Mai Phương",
    faculty: "QH2024 • Khoa NN&VH Đức",
    rating: 5,
    quote: "Lúc xét Sinh viên 5 Tốt mình từng rất lúng túng không phân biệt được hoạt động nào cấp A2 hay A3. Bảng so sánh của Cert Hub giải thích siêu ngắn gọn, dễ hiểu.",
    avatarBg: "bg-teal-100 text-teal-800"
  },
  {
    id: "rev-07",
    topic: "Club Directory",
    name: "Nguyễn Quốc Huy",
    faculty: "QH2025 • Thành viên Đội Lễ tân URT",
    rating: 5,
    quote: "Video clip giới thiệu CLB và ảnh thật các hoạt động ở Tab CLB giúp tân sinh viên hình dung ngay màu sắc từng đội nhóm trước khi nộp đơn casting.",
    avatarBg: "bg-indigo-100 text-indigo-800"
  },
  {
    id: "rev-08",
    topic: "Event Hub",
    name: "Đỗ Lan Chi",
    faculty: "QH2025 • Khoa NN&VH Pháp",
    rating: 4,
    quote: "Hơn 220 sự kiện lọc rất nhanh không bị giật lag. Hy vọng sắp tới có thêm tính năng rủ nhóm bạn thân cùng check-in để nhận huy hiệu nhóm trên Hall of Fame.",
    avatarBg: "bg-rose-100 text-rose-800"
  },
  {
    id: "rev-09",
    topic: "Góp ý",
    name: "Bùi Quang Minh",
    faculty: "QH2023 • Đội Sinh viên Tình nguyện",
    rating: 5,
    quote: "Cổng thông tin gom gọn cả Sự kiện – CLB – Chứng nhận – Hall of Fame về một mối thực sự giải quyết đúng nỗi đau 71,5% sinh viên từng bỏ lỡ hoạt động.",
    avatarBg: "bg-cyan-100 text-cyan-800"
  }
];

function filterReviewsByTopic(topic, btnEl) {
  state.reviewTopic = topic || "all";
  document.querySelectorAll(".review-cat-btn").forEach((b) => {
    b.className = "review-cat-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer";
  });
  if (btnEl) {
    btnEl.className = "review-cat-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0B2341] text-white transition cursor-pointer";
  }
  renderReviewsGrid();
}
window.filterReviewsByTopic = filterReviewsByTopic;

function renderReviewsGrid() {
  const container = document.getElementById("reviews-container");
  const totalLabel = document.getElementById("reviews-total-label");
  if (!container) return;

  const userSubmitted = (state.feedbacks || []).map((fb) => {
    const f = fb.feature || "Góp ý";
    let mappedTopic = "Góp ý";
    if (f.includes("Event Hub")) mappedTopic = "Event Hub";
    else if (f.includes("Club")) mappedTopic = "Club Directory";
    else if (f.includes("Cert Hub")) mappedTopic = "Cert Hub";

    return {
      id: fb.id,
      topic: mappedTopic,
      name: "Sinh viên ULIS (Góp ý mới)",
      faculty: `${fb.role || "Sinh viên ULIS"} • ${fb.date || "Vừa xong"}`,
      rating: Number(fb.rating) || 5,
      quote: fb.comment || "",
      avatarBg: "bg-emerald-100 text-emerald-800",
      isFresh: true
    };
  });

  const combined = [...userSubmitted, ...BASE_REVIEWS];
  const filtered = state.reviewTopic === "all"
    ? combined
    : combined.filter((r) => r.topic === state.reviewTopic);

  if (totalLabel) {
    totalLabel.textContent = `${combined.length} đánh giá thực tế từ sinh viên các khóa`;
  }

  const starsHtml = (count) => {
    const n = Math.max(1, Math.min(5, count || 5));
    return "★".repeat(n) + (n < 5 ? "☆".repeat(5 - n) : "");
  };

  const reviewCardsHtml = filtered.map((r) => `
    <div class="glass-minimal-card p-6 rounded-2xl flex flex-col justify-between ${r.isFresh ? "ring-2 ring-emerald-400/70" : ""}">
      <div>
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="text-amber-500 text-xs tracking-wide font-bold">${starsHtml(r.rating)}</div>
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#0038A8]">
            ${r.isFresh ? "Mới gửi • " : ""}${escapeHtml(r.topic)}
          </span>
        </div>
        <p class="text-xs sm:text-sm text-slate-700 leading-relaxed mb-5">
          “${escapeHtml(r.quote)}”
        </p>
      </div>
      <div class="flex items-center gap-3 pt-3 border-t border-slate-100">
        <div class="w-9 h-9 rounded-full ${r.avatarBg} font-bold text-xs flex items-center justify-center shrink-0">
          ${getUserInitials(r.name)}
        </div>
        <div class="min-w-0">
          <h4 class="text-xs font-extrabold text-[#0B2341] truncate">${escapeHtml(r.name)}</h4>
          <p class="text-[11px] text-slate-500 truncate">${escapeHtml(r.faculty)}</p>
        </div>
      </div>
    </div>
  `).join("");

  const interviewCardHtml = (state.reviewTopic === "all" || state.reviewTopic === "Góp ý") ? `
    <div class="bg-[#0B2341] p-6 rounded-2xl text-white flex flex-col justify-between">
      <div>
        <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 uppercase tracking-wider mb-3">
          <i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i> 5 câu hỏi phỏng vấn người dùng
        </span>
        <ul class="space-y-2 text-xs text-blue-100 leading-relaxed">
          <li>1. Mục tiêu lớn nhất khi tham gia ngoại khóa?</li>
          <li>2. Có hay lỡ sự kiện vì trôi bài trên Facebook?</li>
          <li>3. Hiểu rõ sự khác biệt giữa A1, A2, A3 chưa?</li>
          <li>4. Tính năng nào hữu ích nhất trên ULIS Vibe?</li>
          <li>5. Điều gì cần cải thiện ở giao diện này?</li>
        </ul>
      </div>
      <a href="#feedback-section" class="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline">
        Trả lời khảo sát ẩn danh 1 phút →
      </a>
    </div>
  ` : "";

  container.innerHTML = reviewCardsHtml + interviewCardHtml;
  initLucide();
}

// D. Hệ thống Đăng nhập & Tự động tạo Tài khoản Test thực tế
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getUserInitials(name) {
  const parts = String(name || "SV").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return String(parts[0] || "SV").slice(0, 2).toUpperCase();
}

function buildTestAccount(rawUsername, rawPassword) {
  const cleanedInput = String(rawUsername || "").trim();
  const baseHandle = cleanedInput
    ? (cleanedInput.includes("@") ? cleanedInput.split("@")[0].trim() : cleanedInput)
    : `svtest${String(Date.now()).slice(-4)}`;

  let hash = 0;
  for (let i = 0; i < baseHandle.length; i++) {
    hash = ((hash << 5) - hash) + baseHandle.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  const digitOnly = baseHandle.replace(/\D/g, "");
  const studentId = digitOnly.length >= 6
    ? digitOnly.slice(0, 8)
    : `2404${String(1000 + (absHash % 8999)).slice(0, 4)}`;

  const faculties = [
    "Khoa NN&VH Anh",
    "Khoa NN&VH Nhật Bản",
    "Khoa NN&VH Hàn Quốc",
    "Khoa NN&VH Trung Quốc",
    "Khoa Sư phạm Tiếng Anh",
  ];
  const faculty = faculties[absHash % faculties.length];
  const email = cleanedInput.includes("@")
    ? cleanedInput
    : `${baseHandle.toLowerCase().replace(/[^a-z0-9._-]/g, "") || studentId}@vnu.edu.vn`;

  const displayName = /^\d+$/.test(baseHandle)
    ? `Sinh viên ${baseHandle}`
    : baseHandle
        .split(/[._\-\s]+/)
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ") || `SV Test ${studentId}`;

  return {
    id: `test-${Date.now()}`,
    isTestAccount: true,
    username: baseHandle,
    displayName,
    studentId,
    email,
    faculty,
    cohort: "K58 • QH2024",
    drlScore: 86 + (absHash % 13),
    certs: { a1: 2 + (absHash % 2), a2: 2, a3: 1 + (absHash % 2) },
    hasPassword: String(rawPassword || "").length > 0,
    createdAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
  };
}

function saveUserSession(userObj) {
  state.currentUser = userObj;
  localStorage.setItem("ulis_current_user", JSON.stringify(userObj));

  const others = (state.testAccounts || []).filter(
    a => a.username.toLowerCase() !== userObj.username.toLowerCase()
  );
  state.testAccounts = [userObj, ...others].slice(0, 5);
  localStorage.setItem("ulis_test_accounts", JSON.stringify(state.testAccounts));
  updateAuthUI();
}

function initAuth() {
  updateAuthUI();
}

function updateAuthUI() {
  const headerWrap = document.getElementById("header-auth-wrap");
  const mobileWrap = document.getElementById("mobile-auth-wrap");
  const user = state.currentUser;

  if (headerWrap) {
    if (user) {
      const initials = escapeHtml(getUserInitials(user.displayName));
      const safeName = escapeHtml(user.displayName);
      headerWrap.innerHTML = `
        <button id="header-user-pill" onclick="openAccountModal()" class="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-[#0B2341] border border-sky-200/90 rounded-lg text-xs font-bold transition flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer" title="Quản lý tài khoản Test">
          <span class="relative w-6 h-6 rounded-full bg-gradient-to-br from-[#0038A8] to-[#10B981] text-white text-[10px] font-black flex items-center justify-center shrink-0">
            ${initials}
            <span class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-white"></span>
          </span>
          <span class="max-w-[115px] truncate">${safeName}</span>
          <span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase tracking-wider">Test</span>
          <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-slate-500 shrink-0"></i>
        </button>
      `;
    } else {
      headerWrap.innerHTML = `
        <button onclick="openLoginModal()" class="px-3.5 py-2 bg-[#0B2341] hover:bg-[#071b30] text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 min-w-max cursor-pointer">
          <i data-lucide="user" class="w-3.5 h-3.5 text-blue-300 shrink-0"></i>
          <span>Đăng nhập VNU Mail</span>
        </button>
      `;
    }
  }

  if (mobileWrap) {
    if (user) {
      const initials = escapeHtml(getUserInitials(user.displayName));
      const safeName = escapeHtml(user.displayName);
      const safeEmail = escapeHtml(user.email);
      mobileWrap.innerHTML = `
        <div class="p-3 bg-sky-50 border border-sky-200 rounded-xl space-y-2.5">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-full bg-gradient-to-br from-[#0038A8] to-[#10B981] text-white text-xs font-black flex items-center justify-center shrink-0">${initials}</span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <p class="text-xs font-extrabold text-[#0B2341] truncate">${safeName}</p>
                <span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold uppercase">Test</span>
              </div>
              <p class="text-[11px] text-slate-500 truncate">${safeEmail}</p>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button onclick="openAccountModal()" class="py-2 bg-white border border-sky-200 text-[#0B2341] rounded-lg text-xs font-bold cursor-pointer">Hồ sơ SV</button>
            <button onclick="logoutUser()" class="py-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-bold cursor-pointer">Đăng xuất</button>
          </div>
        </div>
      `;
    } else {
      mobileWrap.innerHTML = `
        <button onclick="openLoginModal()" class="w-full py-2.5 bg-[#0B2341] text-white rounded-xl text-center text-xs font-bold block cursor-pointer">
          Đăng nhập bằng tài khoản VNU Mail (@vnu.edu.vn)
        </button>
      `;
    }
  }

  initLucide();
}

function toggleLoginPasswordVisibility() {
  const inp = document.getElementById("vnu-login-pass");
  const btn = document.getElementById("toggle-login-pass-btn");
  if (!inp || !btn) return;
  const isPwd = inp.type === "password";
  inp.type = isPwd ? "text" : "password";
  btn.innerHTML = isPwd
    ? `<i data-lucide="eye-off" class="w-4 h-4"></i>`
    : `<i data-lucide="eye" class="w-4 h-4"></i>`;
  initLucide();
}
window.toggleLoginPasswordVisibility = toggleLoginPasswordVisibility;

function switchToTestAccount(username) {
  const found = (state.testAccounts || []).find(a => a.username === username);
  if (!found) return;
  saveUserSession(found);
  closeModal();
  showToast(`Đã chuyển sang tài khoản Test: ${found.displayName} (${found.studentId})`, "success");
}
window.switchToTestAccount = switchToTestAccount;

function logoutUser() {
  state.currentUser = null;
  localStorage.removeItem("ulis_current_user");
  updateAuthUI();
  closeModal();
  showToast("Đã đăng xuất khỏi tài khoản Test.", "info");
}
window.logoutUser = logoutUser;

function openAccountModal() {
  const user = state.currentUser;
  if (!user) {
    openLoginModal({ switchMode: true });
    return;
  }

  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modal || !modalContent) return;

  const initials = escapeHtml(getUserInitials(user.displayName));
  const safeName = escapeHtml(user.displayName);
  const safeEmail = escapeHtml(user.email);
  const safeFaculty = escapeHtml(user.faculty);
  const safeCohort = escapeHtml(user.cohort);
  const safeMsv = escapeHtml(user.studentId);

  modalContent.innerHTML = `
    <div class="p-6 sm:p-8">
      <div class="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 mb-6">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0038A8] via-[#0284C7] to-[#10B981] text-white text-lg font-black flex items-center justify-center shadow-md shrink-0">
            ${initials}
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-lg sm:text-xl font-black text-[#0B2341] truncate">${safeName}</h3>
              <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">Tài khoản Test</span>
            </div>
            <p class="text-xs text-slate-600 mt-0.5 truncate">${safeEmail} • MSV: <strong>${safeMsv}</strong></p>
            <p class="text-[11px] text-slate-500 mt-0.5">${safeFaculty} • ${safeCohort}</p>
          </div>
        </div>
        <button onclick="closeModal()" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition shrink-0 cursor-pointer" aria-label="Đóng">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <div class="grid grid-cols-3 gap-3 mb-6">
        <div class="p-3.5 rounded-2xl bg-sky-50 border border-sky-100 text-center">
          <span class="block text-xl font-black text-[#0038A8] tabular-nums">${user.drlScore}/100</span>
          <span class="text-[11px] font-semibold text-slate-600">ĐRL dự kiến</span>
        </div>
        <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-100 text-center">
          <span class="block text-xl font-black text-amber-700 tabular-nums">${state.savedEvents.length}</span>
          <span class="text-[11px] font-semibold text-slate-600">Sự kiện đã lưu</span>
        </div>
        <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100 text-center">
          <span class="block text-xl font-black text-emerald-700 tabular-nums">${state.registeredEvents.length}</span>
          <span class="text-[11px] font-semibold text-slate-600">Đã đăng ký</span>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div class="text-xs text-slate-700">
          <span class="font-bold text-[#0B2341] block">Minh chứng ngoại khóa đang đồng bộ (Demo Test):</span>
          <span class="text-[11px] text-slate-500">Tạo lúc ${escapeHtml(user.createdAt)} • Tự động lưu trên trình duyệt</span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 text-xs font-extrabold">${user.certs.a1} A1</span>
          <span class="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold">${user.certs.a2} A2</span>
          <span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-extrabold">${user.certs.a3} A3</span>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="openSavedEventsModal()" class="px-4 py-2.5 ticketbox-gradient-btn rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:brightness-110 transition cursor-pointer">
            <i data-lucide="bookmark" class="w-4 h-4"></i> Sự kiện của tôi
          </button>
          <button onclick="openLoginModal({ switchMode: true })" class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer">
            <i data-lucide="user-plus" class="w-4 h-4"></i> Tạo tài khoản Test khác
          </button>
        </div>
        <button onclick="logoutUser()" class="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer">
          <i data-lucide="log-out" class="w-4 h-4"></i> Đăng xuất
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  initLucide();
}
window.openAccountModal = openAccountModal;

function openLoginModal(opts = {}) {
  if (state.currentUser && !opts.switchMode) {
    openAccountModal();
    return;
  }

  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modal || !modalContent) return;

  const savedAccounts = (state.testAccounts || []).slice(0, 3);
  const recentHtml = savedAccounts.length > 0 ? `
    <div class="pt-2">
      <span class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Tài khoản Test đã tạo gần đây:</span>
      <div class="flex flex-wrap gap-2">
        ${savedAccounts.map(acc => `
          <button type="button" onclick="switchToTestAccount('${escapeHtml(acc.username)}')" class="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0B2341] flex items-center gap-1.5 transition cursor-pointer">
            <span class="w-5 h-5 rounded-full bg-[#0038A8] text-white text-[9px] font-black flex items-center justify-center">${escapeHtml(getUserInitials(acc.displayName))}</span>
            <span>${escapeHtml(acc.displayName)}</span>
          </button>
        `).join("")}
      </div>
    </div>
  ` : "";

  modalContent.innerHTML = `
    <div class="p-6 sm:p-8">
      <div class="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
        <div class="flex items-center gap-3">
          <img src="./assets/ulis-logo.png" alt="ULIS Logo" class="w-10 h-10 object-contain" />
          <div>
            <h3 class="text-lg font-black text-[#0B2341]">CỔNG ĐĂNG NHẬP ULIS VIBE</h3>
            <p class="text-[11px] text-slate-500 font-medium">Xác thực VNU SSO &amp; Khởi tạo Tài khoản Test</p>
          </div>
        </div>
        <button type="button" onclick="closeModal()" class="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer" aria-label="Đóng">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>

      <form id="vnu-login-form" onsubmit="handleVnuLoginSubmit(event)" class="space-y-4">
        <div class="p-3.5 bg-blue-50 rounded-2xl border border-blue-100 text-xs text-blue-950 flex items-start gap-2.5">
          <i data-lucide="shield-check" class="w-5 h-5 text-blue-800 shrink-0 mt-0.5"></i>
          <div>
            <p class="font-bold">Chế độ Tài khoản Test tự do:</p>
            <p class="text-blue-900 mt-0.5 leading-relaxed">Nhập <strong>bất kỳ tên đăng nhập</strong> (hoặc email/mã SV) và <strong>bất kỳ mật khẩu</strong> nào để đăng nhập ngay lập tức. Hệ thống sẽ tự tạo một hồ sơ sinh viên Test cho phiên của bạn.</p>
          </div>
        </div>

        <div>
          <label for="vnu-login-email" class="block text-xs font-bold text-slate-800 uppercase mb-1.5">Tên đăng nhập / VNU Email:</label>
          <div class="relative">
            <i data-lucide="user" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input type="text" id="vnu-login-email" autocomplete="username" placeholder="Nhập tên bất kỳ, mã SV hoặc @vnu.edu.vn..." class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:bg-white transition" />
          </div>
        </div>

        <div>
          <label for="vnu-login-pass" class="block text-xs font-bold text-slate-800 uppercase mb-1.5">Mật khẩu:</label>
          <div class="relative">
            <i data-lucide="lock" class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input type="password" id="vnu-login-pass" autocomplete="current-password" placeholder="Nhập mật khẩu bất kỳ..." class="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:bg-white transition" />
            <button type="button" id="toggle-login-pass-btn" onclick="toggleLoginPasswordVisibility()" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer" aria-label="Hiện/ẩn mật khẩu">
              <i data-lucide="eye" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between text-xs text-slate-600">
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="vnu-login-remember" checked class="rounded border-slate-300 text-blue-900 focus:ring-blue-900" />
            <span>Lưu phiên tài khoản Test</span>
          </label>
          <a href="#" onclick="event.preventDefault(); showToast('Bạn có thể nhập bất kỳ mật khẩu nào để đăng nhập tài khoản Test!', 'info');" class="text-blue-900 hover:underline">Hướng dẫn test?</a>
        </div>

        <button type="submit" id="vnu-login-submit-btn" class="w-full py-3 bg-[#0B2341] hover:bg-blue-900 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer">
          <i data-lucide="log-in" class="w-4 h-4 text-emerald-300"></i>
          <span>Đăng nhập &amp; Tạo tài khoản Test</span>
        </button>

        <div class="relative flex items-center justify-center py-1">
          <span class="absolute inset-x-0 h-px bg-slate-200"></span>
          <span class="relative bg-white px-3 text-[11px] text-slate-400 font-semibold uppercase">Hoặc</span>
        </div>

        <button type="button" onclick="handleGuestDemoLogin()" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer">
          <i data-lucide="sparkles" class="w-4 h-4 text-blue-800"></i> Tạo nhanh Tài khoản Test mẫu (Minh Châu • K58)
        </button>

        ${recentHtml}
      </form>
    </div>
  `;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  initLucide();
  setTimeout(() => {
    const inp = document.getElementById("vnu-login-email");
    if (inp) inp.focus();
  }, 60);
}
window.openLoginModal = openLoginModal;

function handleVnuLoginSubmit(e) {
  if (e && typeof e.preventDefault === "function") e.preventDefault();
  const emailInput = document.getElementById("vnu-login-email");
  const passInput = document.getElementById("vnu-login-pass");
  const submitBtn = document.getElementById("vnu-login-submit-btn");

  const rawUser = emailInput ? emailInput.value.trim() : "";
  const rawPass = passInput ? passInput.value : "";

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span> <span>Đang xác thực &amp; tạo tài khoản Test...</span>`;
  }

  setTimeout(() => {
    const testAccount = buildTestAccount(rawUser, rawPass);
    saveUserSession(testAccount);
    closeModal();
    showToast(`Đăng nhập thành công! Đã tạo tài khoản Test: ${testAccount.displayName} (${testAccount.studentId})`, "success");
  }, 260);
}
window.handleVnuLoginSubmit = handleVnuLoginSubmit;

function handleGuestDemoLogin() {
  const demoAccount = {
    id: `test-demo-${Date.now()}`,
    isTestAccount: true,
    username: "minhchau.qh2024",
    displayName: "Nguyễn Minh Châu",
    studentId: "24040589",
    email: "24040589@vnu.edu.vn",
    faculty: "Khoa NN&VH Anh",
    cohort: "K58 • QH2024.F1",
    drlScore: 98,
    certs: { a1: 3, a2: 3, a3: 2 },
    hasPassword: true,
    createdAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
  };
  saveUserSession(demoAccount);
  closeModal();
  showToast(`Đã tạo & đăng nhập Tài khoản Test: ${demoAccount.displayName} (${demoAccount.studentId})`, "success");
}
window.handleGuestDemoLogin = handleGuestDemoLogin;

// E. Header search input sync
document.addEventListener("DOMContentLoaded", () => {
  const headerSearchInput = document.getElementById("header-search-input");
  const mobileSearchInput = document.getElementById("mobile-search-input");

  function syncSearch(query) {
    const mainSearch = document.getElementById("search-event-input");
    if (mainSearch) {
      mainSearch.value = query;
      // Trigger search filter
      const event = new Event('input', { bubbles: true });
      mainSearch.dispatchEvent(event);
    }
  }

  if (headerSearchInput) {
    headerSearchInput.addEventListener("input", (e) => syncSearch(e.target.value));
    headerSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        switchAppTab("events", { anchorId: "event-hub" });
      }
    });
  }

  if (mobileSearchInput) {
    mobileSearchInput.addEventListener("input", (e) => syncSearch(e.target.value));
    mobileSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        switchAppTab("events", { anchorId: "event-hub" });
      }
    });
  }
});


// ====================================================
// 9. CHATBOT AI ASSISTANT (6-PHASE GUIDED CONVERSATION)
// ====================================================

let chatbotState = {
  isOpen: false,
  branch: null, // 'A_SCHOLARSHIP', 'B_CLUB', 'C_RESCUE', 'D_SENIOR', 'E_COMPLAINT'
  phase: 0,    // 0: Greeting, 1..6: Specific phases
  answers: {},
  history: []
};

function toggleChatbot() {
  const windowEl = document.getElementById("chatbot-window");
  if (!windowEl) return;
  chatbotState.isOpen = !chatbotState.isOpen;
  if (chatbotState.isOpen) {
    windowEl.classList.add("open");
    // If empty, init greeting
    const msgContainer = document.getElementById("chatbot-messages");
    if (msgContainer && msgContainer.children.length === 0) {
      startChatbotPhase0();
    }
    setTimeout(() => {
      const input = document.getElementById("chatbot-text-input");
      if (input) input.focus();
    }, 200);
  } else {
    windowEl.classList.remove("open");
  }
}
window.toggleChatbot = toggleChatbot;

function resetChatbotSession() {
  chatbotState.branch = null;
  chatbotState.phase = 0;
  chatbotState.answers = {};
  const msgContainer = document.getElementById("chatbot-messages");
  if (msgContainer) msgContainer.innerHTML = "";
  startChatbotPhase0();
}
window.resetChatbotSession = resetChatbotSession;

function appendBotMessage(html, chips = []) {
  const msgContainer = document.getElementById("chatbot-messages");
  if (!msgContainer) return;

  // Show typing indicator
  const typingId = "typing-" + Date.now();
  const typingDiv = document.createElement("div");
  typingDiv.id = typingId;
  typingDiv.className = "flex items-start gap-2.5";
  typingDiv.innerHTML = `
    <div class="w-7 h-7 rounded-full bg-blue-900 text-amber-400 flex items-center justify-center shrink-0 text-xs">
      <i data-lucide="bot" class="w-4 h-4"></i>
    </div>
    <div class="bot-msg-bubble flex items-center gap-1.5 py-3">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>
  `;
  msgContainer.appendChild(typingDiv);
  if (window.lucide) lucide.createIcons({ root: typingDiv });
  msgContainer.scrollTop = msgContainer.scrollHeight;

  setTimeout(() => {
    const el = document.getElementById(typingId);
    if (el) el.remove();

    const botMsgDiv = document.createElement("div");
    botMsgDiv.className = "flex items-start gap-2.5 animate-fade-in";
    botMsgDiv.innerHTML = `
      <div class="w-7 h-7 rounded-full bg-blue-900 text-amber-400 flex items-center justify-center shrink-0 text-xs mt-0.5 shadow-2xs">
        <i data-lucide="bot" class="w-4 h-4"></i>
      </div>
      <div class="bot-msg-bubble">
        ${html}
      </div>
    `;
    msgContainer.appendChild(botMsgDiv);
    if (window.lucide) lucide.createIcons({ root: botMsgDiv });
    msgContainer.scrollTop = msgContainer.scrollHeight;

    renderChatbotChips(chips);
  }, 400);
}

function appendUserMessage(text) {
  const msgContainer = document.getElementById("chatbot-messages");
  if (!msgContainer) return;

  const userMsgDiv = document.createElement("div");
  userMsgDiv.className = "flex justify-end animate-fade-in";
  userMsgDiv.innerHTML = `
    <div class="user-msg-bubble">
      ${text}
    </div>
  `;
  msgContainer.appendChild(userMsgDiv);
  msgContainer.scrollTop = msgContainer.scrollHeight;
  // Clear chips while waiting
  renderChatbotChips([]);
}

function renderChatbotChips(chips) {
  const chipsContainer = document.getElementById("chatbot-chips-container");
  if (!chipsContainer) return;
  chipsContainer.innerHTML = "";

  if (!chips || chips.length === 0) {
    chipsContainer.classList.add("hidden");
    return;
  }
  chipsContainer.classList.remove("hidden");

  chips.forEach(chip => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chatbot-chip";
    btn.innerHTML = chip.label;
    btn.onclick = () => handleChipClick(chip);
    chipsContainer.appendChild(btn);
  });
}

// ----------------------------------------------------
// PHASE 0: GREETING & INITIAL GOAL SELECTION
// ----------------------------------------------------
function startChatbotPhase0() {
  chatbotState.phase = 0;
  chatbotState.branch = null;
  chatbotState.answers = {};

  const greetingHtml = `
    <p class="font-bold text-slate-900 mb-1">Xin chào bạn! Mình là ULIS Vibe AI Assistant 🤖</p>
    <p class="text-slate-600 mb-2 leading-relaxed">
      Trợ lý ảo hỗ trợ toàn diện về <strong>Câu lạc bộ</strong>, <strong>Lịch sự kiện</strong>, <strong>Điểm rèn luyện (ĐRL)</strong> và <strong>Chứng nhận A1–A2–A3</strong>.
    </p>
    <div class="p-2.5 bg-blue-50/80 rounded-xl border border-blue-100 text-[11px] text-blue-900 mb-2 font-medium">
      ✨ <em>Hệ thống tư vấn phân tích chuyên sâu qua <strong>6 Phase</strong> giúp bạn xây dựng lộ trình hành động chính xác nhất.</em>
    </div>
    <p class="text-slate-700 font-semibold">Hôm nay bạn cần trợ lý đồng hành ở mục tiêu nào?</p>
  `;

  const chips = [
    { label: "🎯 A. Săn Học bổng KKHT & ĐRL Xuất sắc (>= 90đ)", branch: "A_SCHOLARSHIP", phase: 1 },
    { label: "👥 B. Tân sinh viên K60 tìm CLB & Tuyển quân", branch: "B_CLUB", phase: 1 },
    { label: "🚨 C. Gỡ Điểm Rèn Luyện khẩn cấp (ĐRL < 65)", branch: "C_RESCUE", phase: 1 },
    { label: "🏆 D. Sinh viên Năm 3-4 chuẩn bị CV & SV5T", branch: "D_SENIOR", phase: 1 },
    { label: "📜 E. Xử lý sự cố minh chứng Cert A1–A3", branch: "E_COMPLAINT", phase: 1 }
  ];

  appendBotMessage(greetingHtml, chips);
}

// ----------------------------------------------------
// STATE MACHINE: 6 PHASES DISPATCHER
// ----------------------------------------------------
function handleChipClick(chip) {
  if (chip.phase === 0) {
    resetChatbotSession();
    return;
  }

  appendUserMessage(chip.label);

  if (chip.branch) {
    chatbotState.branch = chip.branch;
  }
  if (chip.saveKey && chip.saveVal) {
    chatbotState.answers[chip.saveKey] = chip.saveVal;
  }
  chatbotState.phase = chip.phase;

  // Process next step
  processCurrentState();
}

function processCurrentState() {
  const b = chatbotState.branch;
  const p = chatbotState.phase;

  if (b === "A_SCHOLARSHIP") {
    processFlowA(p);
  } else if (b === "B_CLUB") {
    processFlowB(p);
  } else if (b === "C_RESCUE") {
    processFlowC(p);
  } else if (b === "D_SENIOR") {
    processFlowD(p);
  } else if (b === "E_COMPLAINT") {
    processFlowE(p);
  } else {
    startChatbotPhase0();
  }
}

// ====================================================
// LUỒNG A: SĂN HỌC BỔNG & ĐRL XUẤT SẮC (6 PHASES)
// ====================================================
function processFlowA(p) {
  if (p === 1) {
    // Phase 1: Background (Khóa SV)
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 1/6 • Xuất Phát Điểm</span>
      <p class="mt-2 font-semibold text-slate-900">Để tính toán chính xác điều kiện học bổng, bạn cho mình biết bạn đang là sinh viên khóa mấy tại ULIS?</p>
    `;
    const chips = [
      { label: "Sinh viên Năm 1 (Khóa K60)", phase: 2, saveKey: "year", saveVal: "K60" },
      { label: "Sinh viên Năm 2 (Khóa K59)", phase: 2, saveKey: "year", saveVal: "K59" },
      { label: "Sinh viên Năm 3 (Khóa K58)", phase: 2, saveKey: "year", saveVal: "K58" },
      { label: "Sinh viên Năm 4 (Khóa K57)", phase: 2, saveKey: "year", saveVal: "K57" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 2) {
    // Phase 2: Goal (Mức học bổng)
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 2/6 • Mục Tiêu Học Bổng</span>
      <p class="mt-2 font-semibold text-slate-900">Tuyệt vời sinh viên <strong>${chatbotState.answers.year || 'ULIS'}</strong>! Bạn đặt mục tiêu săn học bổng ở mức xếp loại nào trong học kỳ này?</p>
    `;
    const chips = [
      { label: "🥇 Học bổng Xuất sắc (Cần ĐRL >= 90 & GPA >= 3.6)", phase: 3, saveKey: "target", saveVal: "Xuất sắc (90+)" },
      { label: "🥈 Học bổng loại Giỏi (Cần ĐRL >= 80 & GPA >= 3.2)", phase: 3, saveKey: "target", saveVal: "Giỏi (80+)" },
      { label: "🥉 Duy trì mức Khá an toàn (ĐRL 70 - 79 điểm)", phase: 3, saveKey: "target", saveVal: "Khá (70+)" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 3) {
    // Phase 3: Gap Analysis (Khảo sát thiếu hụt)
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 3/6 • Khảo Sát Thiếu Hụt</span>
      <p class="mt-2 font-semibold text-slate-900">Để đạt mục tiêu <strong>${chatbotState.answers.target}</strong>, bạn cần tối đa điểm ở Tiêu chí 1 (Học thuật) và Tiêu chí 2 (Kỹ năng). Hiện tại bạn đã tích lũy được chứng nhận nào chưa?</p>
    `;
    const chips = [
      { label: "Chưa có chứng nhận nào (Bắt đầu từ số 0)", phase: 4, saveKey: "gap", saveVal: "Chưa có chứng nhận" },
      { label: "Đã có Cert A2 (Kỹ năng), đang thiếu Cert A1 (Học thuật)", phase: 4, saveKey: "gap", saveVal: "Thiếu A1" },
      { label: "Đã có Cert A1 (Học thuật), đang thiếu Cert A3 (Tình nguyện)", phase: 4, saveKey: "gap", saveVal: "Thiếu A3" },
      { label: "Đã tham gia sự kiện nhưng chưa nhận được chứng nhận", phase: 4, saveKey: "gap", saveVal: "Chưa duyệt" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 4) {
    // Phase 4: Constraints (Ràng buộc thời gian)
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 4/6 • Ràng Buộc Thời Gian</span>
      <p class="mt-2 font-semibold text-slate-900">Lịch học chuyên ngành ngoại ngữ khá dày. Quỹ thời gian và hình thức tham gia thuận tiện nhất với bạn là gì?</p>
    `;
    const chips = [
      { label: "Sáng cuối tuần (Thứ 7 / CN) tham gia trực tiếp tại trường", phase: 5, saveKey: "time", saveVal: "Cuối tuần trực tiếp" },
      { label: "Chỉ rảnh buổi tối trong tuần (Ưu tiên Online Zoom)", phase: 5, saveKey: "time", saveVal: "Tối Online" },
      { label: "Thời gian linh hoạt, sự kiện chất lượng là mình tham gia", phase: 5, saveKey: "time", saveVal: "Linh hoạt" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 5) {
    // Phase 5: Strategy Selection (Chọn gói giải pháp)
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 5/6 • Lựa Chọn Chiến Lược</span>
      <p class="mt-2 font-semibold text-slate-900">Dựa trên điều kiện <strong>${chatbotState.answers.time}</strong>, mình đề xuất 2 gói chiến lược lấy chứng nhận chuẩn hóa. Bạn chọn hướng nào?</p>
    `;
    const chips = [
      { label: "Chiến lược 1: Diễn đàn Khoa học SV ULIS Students Forum (Lấy Cert A1)", phase: 6, saveKey: "strat", saveVal: "ULIS Students Forum (ev-05)" },
      { label: "Chiến lược 2: Cuộc thi công nghệ ULIS Hackathon (Lấy Cert A1 + thực chiến AI)", phase: 6, saveKey: "strat", saveVal: "ULIS Hackathon (ev-06)" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 6) {
    // Phase 6: Action Plan (Kế hoạch hành động chi tiết)
    const eventId = chatbotState.answers.strat && chatbotState.answers.strat.includes("ev-06") ? "ev-06" : "ev-05";
    const ev = ULIS_DATA.events.find(e => e.id === eventId) || ULIS_DATA.events[0];

    const html = `
      <span class="px-2 py-0.5 bg-emerald-100 text-emerald-950 rounded font-bold text-[10px] uppercase">Phase 6/6 • Kế Hoạch Hành Động Toàn Diện</span>
      <h4 class="font-extrabold text-slate-900 text-sm mt-2 mb-2">🎯 LỘ TRÌNH SĂN HỌC BỔNG XUẤT SẮC DÀNH CHO BẠN:</h4>
      
      <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-2 mb-3 text-xs">
        <p class="font-bold text-blue-950 flex items-center gap-1.5">
          <i data-lucide="check-circle" class="w-4 h-4 text-emerald-600"></i> Sự kiện khớp 100%: <strong>${ev.title}</strong>
        </p>
        <p>• <strong>Thời gian:</strong> ${ev.date} (${ev.time})</p>
        <p>• <strong>Địa điểm:</strong> ${ev.location}</p>
        <p>• <strong>Quyền lợi ĐRL:</strong> <span class="badge-a1 px-2 py-0.5 rounded font-bold">+5 Điểm Rèn Luyện (Chuẩn Cert A1)</span></p>
        <p>• <strong>Tình trạng:</strong> Còn ${ev.spotsLeft}/${ev.totalSpots} suất đăng ký.</p>
      </div>

      <div class="p-3 bg-blue-50/70 rounded-xl border border-blue-100 text-xs text-blue-950 mb-3 space-y-1">
        <p class="font-bold">📊 Điểm Rèn Luyện dự kiến sau khi hoàn thành:</p>
        <p>80đ (Gốc) + 5đ (Cert A1) + 5đ (Cert A2) + 3đ (Chuyên cần) = <strong>93 Điểm (Xếp loại Xuất sắc)</strong> ✨</p>
      </div>

      <p class="text-xs text-slate-600 mb-2">Bạn có thể thực hiện ngay các hành động dưới đây:</p>
      <div class="flex flex-wrap gap-2 pt-1">
        <button onclick="openEventModal('${ev.id}')" class="px-3.5 py-2 bg-[#0B2341] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="external-link" class="w-3.5 h-3.5 text-amber-400"></i> Xem & Đăng ký sự kiện
        </button>
        <button onclick="toggleSaveEvent('${ev.id}'); showToast('Đã lưu sự kiện vào danh sách yêu thích!', 'success');" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="bookmark" class="w-3.5 h-3.5 text-amber-600"></i> Lưu sự kiện
        </button>
      </div>
    `;

    const chips = [
      { label: "🔄 Tư vấn mục tiêu khác từ đầu", phase: 0 },
      { label: "📜 Tra cứu thêm khung Cert Hub A1-A2-A3", phase: 1, branch: "E_COMPLAINT" }
    ];

    appendBotMessage(html, chips);
  }
}

// ====================================================
// LUỒNG B: TÂN SINH VIÊN K60 TÌM CLB (6 PHASES)
// ====================================================
function processFlowB(p) {
  if (p === 1) {
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 1/6 • Xác Thực Khóa SV</span>
      <p class="mt-2 font-semibold text-slate-900">Chào mừng bạn đến với ULIS! Bạn là Tân sinh viên K60 mới vào trường đúng không?</p>
    `;
    const chips = [
      { label: "Đúng vậy, mình là Tân sinh viên K60!", phase: 2, saveKey: "role", saveVal: "K60" },
      { label: "Mình là sinh viên khóa trên (K58-K59)", phase: 2, saveKey: "role", saveVal: "Khóa trên" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 2) {
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 2/6 • Định Hướng Nhu Cầu</span>
      <p class="mt-2 font-semibold text-slate-900">ULIS có hơn 50 CLB với 3 nhóm chuyên môn. Bạn muốn gia nhập CLB với kỳ vọng lớn nhất là gì?</p>
    `;
    const chips = [
      { label: "Cải thiện khả năng nói ngoại ngữ & thực hành chuyên môn", phase: 3, saveKey: "interest", saveVal: "Ngoại ngữ" },
      { label: "Thỏa mãn đam mê năng khiếu (Âm nhạc, Nhảy, Tranh biện UDC)", phase: 3, saveKey: "interest", saveVal: "Năng khiếu" },
      { label: "Làm hoạt động tình nguyện vì cộng đồng & phong trào xã hội", phase: 3, saveKey: "interest", saveVal: "Tình nguyện" },
      { label: "Học kỹ năng thực chiến (Truyền thông, thiết kế, sự kiện)", phase: 3, saveKey: "interest", saveVal: "Kỹ năng mềm" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 3) {
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 3/6 • Mức Độ Tự Tin</span>
      <p class="mt-2 font-semibold text-slate-900">Bạn tự đánh giá mức độ tự tin và kinh nghiệm ban đầu của mình thế nào?</p>
    `;
    const chips = [
      { label: "Còn rụt rè, chưa có kinh nghiệm, muốn tìm môi trường cởi mở", phase: 4, saveKey: "level", saveVal: "Mới bắt đầu" },
      { label: "Đã có nền tảng ổn, muốn vào CLB có tính chuyên môn & tổ chức cuộc thi", phase: 4, saveKey: "level", saveVal: "Nâng cao" },
      { label: "Muốn giao lưu văn hóa đa quốc gia (Nhật, Trung, Hàn, Pháp)", phase: 4, saveKey: "level", saveVal: "Văn hóa" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 4) {
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 4/6 • Quỹ Thời Gian</span>
      <p class="mt-2 font-semibold text-slate-900">Năm nhất các môn đại cương khá nhiều bài tập. Bạn có thể dành bao nhiêu thời gian cho CLB mỗi tuần?</p>
    `;
    const chips = [
      { label: "Dưới 3 giờ/tuần (Chỉ sinh hoạt 1 buổi cuối tuần)", phase: 5, saveKey: "timeCommit", saveVal: "Dưới 3h" },
      { label: "Từ 4 - 6 giờ/tuần (Có thể tham gia ban chuyên môn chạy sự kiện)", phase: 5, saveKey: "timeCommit", saveVal: "4-6h" },
      { label: "Nhiệt huyết hết mình, sẵn sàng cống hiến 7+ giờ/tuần", phase: 5, saveKey: "timeCommit", saveVal: "7h+" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 5) {
    const html = `
      <span class="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[10px] uppercase">Phase 5/6 • Vị Trí Ứng Tuyển</span>
      <p class="mt-2 font-semibold text-slate-900">Để không bị quá tải trong kỳ 1, bạn muốn bắt đầu ở vai trò nào trong đợt tuyển quân này?</p>
    `;
    const chips = [
      { label: "Ứng tuyển Ban Chuyên môn (Sinh hoạt nói tiếng Anh định kỳ)", phase: 6, saveKey: "rolePref", saveVal: "Ban Chuyên môn" },
      { label: "Làm Cộng tác viên (CTV) theo từng sự kiện (Linh hoạt, rảnh thì làm)", phase: 6, saveKey: "rolePref", saveVal: "Cộng tác viên" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 6) {
    const club = ULIS_DATA.clubs.find(c => c.id === "ec") || ULIS_DATA.clubs[0];

    const html = `
      <span class="px-2 py-0.5 bg-emerald-100 text-emerald-950 rounded font-bold text-[10px] uppercase">Phase 6/6 • Gợi Ý CLB Hoàn Hảo & Tuyển Quân</span>
      <h4 class="font-extrabold text-slate-900 text-sm mt-2 mb-2">🎉 GỢI Ý DÀNH RIÊNG CHO TÂN SINH VIÊN K60:</h4>

      <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-2 mb-3 text-xs">
        <div class="flex items-center justify-between">
          <span class="font-bold text-blue-950 text-sm">${club.name} (${club.acronym})</span>
          <span class="px-2 py-0.5 bg-emerald-100 text-emerald-950 rounded text-[10px] font-bold">ĐANG MỞ ĐƠN</span>
        </div>
        <p class="text-slate-600 italic">"${club.slogan}"</p>
        <p>• <strong>Quy mô:</strong> 240 thành viên • Trực thuộc HSV ULIS.</p>
        <p>• <strong>Lịch tuyển quân:</strong> ${club.recruitmentPeriod}</p>
        <p>• <strong>Đối tượng phù hợp:</strong> ${club.targetAudience}</p>
      </div>

      <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-950 mb-3 space-y-1">
        <p class="font-bold">💡 Mẹo phỏng vấn CLB dành cho K60:</p>
        <p>• Không cần quá tự ti về ngữ pháp, BCN đánh giá cao sự nhiệt tình và đúng giờ.</p>
        <p>• Nhấn mạnh mong muốn học hỏi và gắn bó lâu dài.</p>
      </div>

      <div class="flex flex-wrap gap-2 pt-1">
        <button onclick="openClubModal('${club.id}')" class="px-3.5 py-2 bg-[#0B2341] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="users" class="w-3.5 h-3.5 text-amber-400"></i> Xem chi tiết CLB
        </button>
        <a href="${club.formLink}" target="_blank" class="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="edit-3" class="w-3.5 h-3.5"></i> Điền Form Ứng Tuyển
        </a>
      </div>
    `;

    const chips = [
      { label: "🔄 Khám phá thêm CLB nhóm Năng khiếu / Tình nguyện", phase: 0 },
      { label: "📅 Xem các sự kiện CLB EC đang tổ chức", phase: 1, branch: "A_SCHOLARSHIP" }
    ];

    appendBotMessage(html, chips);
  }
}

// ====================================================
// LUỒNG C: GỠ ĐRL KHẨN CẤP (ĐRL < 65) (6 PHASES)
// ====================================================
function processFlowC(p) {
  if (p === 1) {
    const html = `
      <span class="px-2 py-0.5 bg-red-100 text-red-950 rounded font-bold text-[10px] uppercase">Phase 1/6 • Khảo Sát Khóa Học</span>
      <p class="mt-2 font-semibold text-slate-900">Chào bạn! Bạn đang học năm thứ mấy tại ULIS?</p>
    `;
    const chips = [
      { label: "Năm 1 (Khóa K60)", phase: 2, saveKey: "year", saveVal: "K60" },
      { label: "Năm 2 (Khóa K59)", phase: 2, saveKey: "year", saveVal: "K59" },
      { label: "Năm 3 (Khóa K58)", phase: 2, saveKey: "year", saveVal: "K58" },
      { label: "Năm 4 (Khóa K57)", phase: 2, saveKey: "year", saveVal: "K57" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 2) {
    const html = `
      <span class="px-2 py-0.5 bg-red-100 text-red-950 rounded font-bold text-[10px] uppercase">Phase 2/6 • Tình Trạng Điểm Rèn Luyện</span>
      <p class="mt-2 font-semibold text-slate-900">Tình trạng điểm rèn luyện tạm tính hiện tại của bạn đang ở mức nào?</p>
    `;
    const chips = [
      { label: "ĐRL dưới 65 điểm (Nguy cơ xếp loại Yếu, cần cứu gấp)", phase: 3, saveKey: "status", saveVal: "Dưới 65" },
      { label: "ĐRL đang ở mức 65 - 75 điểm (Muốn gỡ lên Giỏi >= 80đ)", phase: 3, saveKey: "status", saveVal: "65-75" },
      { label: "Bị mất điểm do quên nộp minh chứng hoặc quên quét QR", phase: 3, saveKey: "status", saveVal: "Quên QR" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 3) {
    const html = `
      <span class="px-2 py-0.5 bg-red-100 text-red-950 rounded font-bold text-[10px] uppercase">Phase 3/6 • Xác Định Lỗ Hổng Điểm</span>
      <p class="mt-2 font-semibold text-slate-900">Bạn mở bảng chấm điểm rèn luyện, tiêu chí nào đang bị 0 điểm hoặc rất thấp?</p>
    `;
    const chips = [
      { label: "Tiêu chí 1: Học tập & NCKH (0 điểm, thiếu Cert A1)", phase: 4, saveKey: "missingCrit", saveVal: "Tiêu chí 1" },
      { label: "Tiêu chí 3: Tình nguyện vì cộng đồng (0 điểm, thiếu Cert A3)", phase: 4, saveKey: "missingCrit", saveVal: "Tiêu chí 3" },
      { label: "Bị 0 điểm cả 2 tiêu chí trên (Cần bù gấp ít nhất 10 - 15 điểm)", phase: 4, saveKey: "missingCrit", saveVal: "Cả hai" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 4) {
    const html = `
      <span class="px-2 py-0.5 bg-red-100 text-red-950 rounded font-bold text-[10px] uppercase">Phase 4/6 • Thời Gian Cứu Điểm</span>
      <p class="mt-2 font-semibold text-slate-900">Cổng xét duyệt rèn luyện sẽ khóa sổ vào cuối kỳ. Bạn có thể tham gia sự kiện vào thời gian nào dưới đây?</p>
    `;
    const chips = [
      { label: "Ngay trong tháng 11/2026 này (Càng sớm càng an tâm)", phase: 5, saveKey: "urgency", saveVal: "Tháng 11" },
      { label: "Đầu tháng 12/2026 trước khi bước vào đợt thi học kỳ", phase: 5, saveKey: "urgency", saveVal: "Tháng 12" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 5) {
    const html = `
      <span class="px-2 py-0.5 bg-red-100 text-red-950 rounded font-bold text-[10px] uppercase">Phase 5/6 • Gói Cứu Điểm Thần Tốc</span>
      <p class="mt-2 font-semibold text-slate-900">Mình đã tính toán 2 gói cứu điểm thần tốc để bù ngay +12 điểm rèn luyện. Bạn chọn gói nào?</p>
    `;
    const chips = [
      { label: "Gói A: 1 Hội thảo NCKH (+5đ A1) + 1 Sự kiện Tình nguyện (+4đ A3)", phase: 6, saveKey: "pack", saveVal: "Gói A" },
      { label: "Gói B: 1 Tọa đàm Kỹ năng Zoom (+3đ A2) + Ngày hội Văn hóa (+5đ A2)", phase: 6, saveKey: "pack", saveVal: "Gói B" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 6) {
    const html = `
      <span class="px-2 py-0.5 bg-red-100 text-red-950 rounded font-bold text-[10px] uppercase">Phase 6/6 • Lộ Trình Cứu Điểm Hoàn Chỉnh</span>
      <h4 class="font-extrabold text-red-900 text-sm mt-2 mb-2">🚨 KẾ HOẠCH GỠ ĐIỂM RÈN LUYỆN KHẨN CẤP (+12 ĐIỂM):</h4>

      <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-2 mb-3 text-xs">
        <p class="font-bold text-slate-900">1. Sự kiện cứu Tiêu chí 1 (Học thuật - Cert A1):</p>
        <p class="text-blue-900 font-semibold">• Hội thảo Phương pháp Viết Báo cáo NCKH Sinh viên 2026 (20/11 - Sunwah).</p>
        <p class="font-bold text-slate-900 mt-2">2. Sự kiện cứu Tiêu chí 3 (Tình nguyện - Cert A3):</p>
        <p class="text-emerald-900 font-semibold">• Chiến dịch Tiếp sức Mùa thi / Tình nguyện Ba Vì (27/11 - Vũ Đình Liên).</p>
      </div>

      <div class="p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-950 mb-3 space-y-1">
        <p class="font-bold">⚠️ QUY TẮC BẮT BUỘC ĐỂ KHÔNG BỊ HỦY MINH CHỨNG:</p>
        <p>• Phải quét đủ 02 lần mã QR: QR Check-in lúc đến và QR Check-out lúc về.</p>
        <p>• Điền đúng 100% Mã số sinh viên (MSV) và Email @vnu.edu.vn.</p>
      </div>

      <div class="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-950 mb-3">
        <strong>Kết quả dự kiến:</strong> 58đ (Hiện tại) + 5đ (A1) + 4đ (A3) + 5đ (Chuyên cần) = <strong>72 Điểm (Xếp loại Khá an toàn)</strong>.
      </div>

      <div class="flex flex-wrap gap-2 pt-1">
        <button onclick="openEventModal('ev-05')" class="px-3.5 py-2 bg-red-900 hover:bg-red-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="zap" class="w-3.5 h-3.5 text-amber-300"></i> Xem Students Forum (A1)
        </button>
        <button onclick="openEventModal('ev-08')" class="px-3.5 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="heart" class="w-3.5 h-3.5 text-amber-300"></i> Xem Hội Xuân ULIS (A3)
        </button>
      </div>
    `;

    const chips = [
      { label: "🔄 Bắt đầu tư vấn luồng khác", phase: 0 },
      { label: "📊 Mở công cụ tính Smart Recommender", phase: 1, branch: "A_SCHOLARSHIP" }
    ];

    appendBotMessage(html, chips);
  }
}

// ====================================================
// LUỒNG D: NĂM 3-4 CHUẨN BỊ CV & SV5T (6 PHASES)
// ====================================================
function processFlowD(p) {
  if (p === 1) {
    const html = `
      <span class="px-2 py-0.5 bg-purple-100 text-purple-950 rounded font-bold text-[10px] uppercase">Phase 1/6 • Khóa SV Cuối Khóa</span>
      <p class="mt-2 font-semibold text-slate-900">Chào bạn! Bạn đang học năm thứ mấy tại ULIS?</p>
    `;
    const chips = [
      { label: "Năm 3 (Khóa K58 - Giai đoạn tăng tốc)", phase: 2, saveKey: "year", saveVal: "K58" },
      { label: "Năm 4 (Khóa K57 - Chuẩn bị tốt nghiệp)", phase: 2, saveKey: "year", saveVal: "K57" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 2) {
    const html = `
      <span class="px-2 py-0.5 bg-purple-100 text-purple-950 rounded font-bold text-[10px] uppercase">Phase 2/6 • Mục Tiêu Cuối Khóa</span>
      <p class="mt-2 font-semibold text-slate-900">Ở giai đoạn quan trọng này, mục tiêu lớn nhất của bạn là gì?</p>
    `;
    const chips = [
      { label: "Đạt danh hiệu 'Sinh viên 5 Tốt' cấp Trường & ĐHQGHN", phase: 3, saveKey: "goal", saveVal: "SV5T" },
      { label: "Xây dựng CV đẹp với chứng chỉ ngoại khóa chuẩn hóa xin việc", phase: 3, saveKey: "goal", saveVal: "CV xin việc" },
      { label: "Kiểm tra điều kiện chuẩn rèn luyện tốt nghiệp ra trường", phase: 3, saveKey: "goal", saveVal: "Tốt nghiệp" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 3) {
    const html = `
      <span class="px-2 py-0.5 bg-purple-100 text-purple-950 rounded font-bold text-[10px] uppercase">Phase 3/6 • Rà Soát Hồ Sơ</span>
      <p class="mt-2 font-semibold text-slate-900">Hồ sơ của bạn hiện đang thiếu hụt hoặc chưa tự tin ở tiêu chí nào nhất?</p>
    `;
    const chips = [
      { label: "Tiêu chí Hội nhập tốt (Thiếu chứng nhận sự kiện quốc tế)", phase: 4, saveKey: "gap", saveVal: "Hội nhập" },
      { label: "Tiêu chí Học tập tốt (Cần có giải NCKH hoặc bài báo)", phase: 4, saveKey: "gap", saveVal: "NCKH" },
      { label: "Tiêu chí Tình nguyện tốt (Cần tích lũy ngày công tình nguyện)", phase: 4, saveKey: "gap", saveVal: "Tình nguyện" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 4) {
    const html = `
      <span class="px-2 py-0.5 bg-purple-100 text-purple-950 rounded font-bold text-[10px] uppercase">Phase 4/6 • Định Hướng Nghề Nghiệp</span>
      <p class="mt-2 font-semibold text-slate-900">Để chứng chỉ ngoại khóa đắt giá nhất trên CV, ngành nghề mục tiêu sau khi ra trường của bạn là gì?</p>
    `;
    const chips = [
      { label: "Doanh nghiệp Đa quốc gia / Doanh nghiệp FDI (Nhật, Hàn, Âu Mỹ)", phase: 5, saveKey: "career", saveVal: "FDI" },
      { label: "Giảng dạy / Sư phạm Ngoại ngữ / Trung tâm Giáo dục Quốc tế", phase: 5, saveKey: "career", saveVal: "Giáo dục" },
      { label: "Biên phiên dịch / Ngoại giao / Cơ quan Nhà nước", phase: 5, saveKey: "career", saveVal: "Ngoại giao" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 5) {
    const html = `
      <span class="px-2 py-0.5 bg-purple-100 text-purple-950 rounded font-bold text-[10px] uppercase">Phase 5/6 • Chương Trình Cấp Cao</span>
      <p class="mt-2 font-semibold text-slate-900">Hai chương trình hội nhập quốc tế đang mở đơn phù hợp nhất với hồ sơ ${chatbotState.answers.career}:</p>
    `;
    const chips = [
      { label: "Ngày hội Việc làm & Thực tập Quốc tế ULIS Job Fair (Cert A2)", phase: 6, saveKey: "prog", saveVal: "ev-04" },
      { label: "Ngày hội 43+ Câu lạc bộ – ULIS Club Day (Cert A2)", phase: 6, saveKey: "prog", saveVal: "ev-02" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 6) {
    const html = `
      <span class="px-2 py-0.5 bg-purple-100 text-purple-950 rounded font-bold text-[10px] uppercase">Phase 6/6 • Lộ Trình Hoàn Thiện Hồ Sơ SV5T</span>
      <h4 class="font-extrabold text-slate-900 text-sm mt-2 mb-2">🏆 HỒ SƠ SINH VIÊN 5 TỐT & CV QUỐC TẾ:</h4>

      <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-2 mb-3 text-xs">
        <p class="font-bold text-blue-950">Chương trình then chốt: Ngày hội Việc làm ULIS Job Fair 2026 (59 Doanh nghiệp)</p>
        <p>• <strong>Đơn vị:</strong> Phòng Đào tạo & Người học kết hợp Ngân hàng việc làm ULIS.</p>
        <p>• <strong>Minh chứng nhận được:</strong> Giấy chứng nhận Hội nhập & Hướng nghiệp (Chuẩn Cert A2).</p>
      </div>

      <div class="p-3 bg-purple-50 rounded-xl border border-purple-100 text-xs text-purple-950 mb-3 space-y-1">
        <p class="font-bold">📋 Checklist 5 Tiêu chí SV5T ĐHQGHN:</p>
        <p>1. Đạo đức tốt: Điểm Rèn Luyện $\ge 85$ điểm.</p>
        <p>2. Học tập tốt: Điểm GPA $\ge 3.4$ + Cert A1 NCKH.</p>
        <p>3. Thể lực tốt: Đạt chuẩn Giải bóng đá ULIS CUP 2026.</p>
        <p>4. Tình nguyện tốt: Tham gia hoạt động Hội Xuân / Cộng đồng ULIS.</p>
        <p>5. Hội nhập tốt: Hoàn thành Cert A2 sự kiện trên.</p>
      </div>

      <div class="flex flex-wrap gap-2 pt-1">
        <button onclick="openEventModal('ev-04')" class="px-3.5 py-2 bg-[#0B2341] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-amber-400"></i> Xem ULIS Job Fair
        </button>
        <a href="#leaderboard" onclick="toggleChatbot()" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="award" class="w-3.5 h-3.5 text-amber-600"></i> Xem Bảng Vàng SV5T
        </a>
      </div>
    `;

    const chips = [
      { label: "🔄 Bắt đầu tư vấn luồng khác", phase: 0 }
    ];

    appendBotMessage(html, chips);
  }
}

// ====================================================
// LUỒNG E: KHIẾU NẠI & XỬ LÝ CERT LỖI (6 PHASES)
// ====================================================
function processFlowE(p) {
  if (p === 1) {
    const html = `
      <span class="px-2 py-0.5 bg-amber-100 text-amber-950 rounded font-bold text-[10px] uppercase">Phase 1/6 • Nhận Diện Sự Cố</span>
      <p class="mt-2 font-semibold text-slate-900">Chào bạn! Bạn đang gặp sự cố gì với hệ thống chứng nhận hoặc tài khoản ULIS Vibe?</p>
    `;
    const chips = [
      { label: "Đã tham dự sự kiện nhưng chưa nhận được chứng nhận (Cert)", phase: 2, saveKey: "issue", saveVal: "Chưa nhận Cert" },
      { label: "Không quét được mã QR Check-in / Check-out tại sự kiện", phase: 2, saveKey: "issue", saveVal: "Lỗi QR" },
      { label: "Không đăng nhập được tài khoản VNU Mail (@vnu.edu.vn)", phase: 2, saveKey: "issue", saveVal: "Lỗi Login" },
      { label: "Muốn gửi góp ý ẩn danh cải tiến nền tảng cho Nhóm 109", phase: 2, saveKey: "issue", saveVal: "Góp ý" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 2) {
    if (chatbotState.answers.issue === "Góp ý") {
      // Jump to feedback modal
      const html = `
        <p class="font-bold text-slate-900 mb-2">Cảm ơn bạn đã đồng hành cùng Đề án Nhóm 109!</p>
        <p class="text-xs text-slate-600 mb-3">Mọi đóng góp đều hoàn toàn ẩn danh và không lưu thông tin cá nhân. Bạn hãy gửi ý kiến tại form bên dưới nhé:</p>
        <a href="#feedback-section" onclick="toggleChatbot()" class="px-4 py-2 bg-[#0B2341] text-white rounded-xl text-xs font-bold inline-block">
          Mở Biểu Mẫu Góp Ý Ẩn Danh →
        </a>
      `;
      appendBotMessage(html, [{ label: "🔄 Quay lại menu chính", phase: 0 }]);
      return;
    }

    const html = `
      <span class="px-2 py-0.5 bg-amber-100 text-amber-950 rounded font-bold text-[10px] uppercase">Phase 2/6 • Xác Định Sự Kiện</span>
      <p class="mt-2 font-semibold text-slate-900">Sự kiện bạn tham gia do đơn vị nào dưới đây chủ trì tổ chức?</p>
    `;
    const chips = [
      { label: "Sự kiện cấp trường (Đoàn Trường / Hội Sinh viên ULIS)", phase: 3, saveKey: "organizer", saveVal: "Đoàn - Hội" },
      { label: "Sự kiện của các CLB (EC, JPC, V-ULIS, Debate Club...)", phase: 3, saveKey: "organizer", saveVal: "CLB" },
      { label: "Sự kiện chuyên môn của các Khoa đào tạo", phase: 3, saveKey: "organizer", saveVal: "Khoa" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 3) {
    const html = `
      <span class="px-2 py-0.5 bg-amber-100 text-amber-950 rounded font-bold text-[10px] uppercase">Phase 3/6 • Kiểm Tra Quét QR</span>
      <p class="mt-2 font-semibold text-slate-900">Bạn hãy kiểm tra lại quy trình điểm danh hôm tham dự sự kiện nhé:</p>
    `;
    const chips = [
      { label: "Mình đã quét cả 2 mã QR: Check-in đầu giờ và Check-out cuối giờ", phase: 4, saveKey: "qrStatus", saveVal: "Đủ 2 QR" },
      { label: "Mình chỉ quét mã Check-in đầu giờ, quên quét Check-out", phase: 4, saveKey: "qrStatus", saveVal: "Thiếu Check-out" },
      { label: "Máy hết pin / mạng lỗi không quét được mã nào", phase: 4, saveKey: "qrStatus", saveVal: "Không quét được" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 4) {
    const html = `
      <span class="px-2 py-0.5 bg-amber-100 text-amber-950 rounded font-bold text-[10px] uppercase">Phase 4/6 • Khớp Thông Tin Sinh Viên</span>
      <p class="mt-2 font-semibold text-slate-900">Khi điền form khảo sát sau sự kiện, thông tin cá nhân của bạn có đảm bảo:</p>
    `;
    const chips = [
      { label: "Đã điền đúng Mã số sinh viên (MSV 8 số) và Email VNU", phase: 5, saveKey: "idMatch", saveVal: "Đúng MSV" },
      { label: "Nhớ mang máng có thể gõ nhầm 1 số trong MSV hoặc dùng Gmail riêng", phase: 5, saveKey: "idMatch", saveVal: "Nhầm MSV" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 5) {
    const html = `
      <span class="px-2 py-0.5 bg-amber-100 text-amber-950 rounded font-bold text-[10px] uppercase">Phase 5/6 • Kênh Xử Lý Phúc Khảo</span>
      <p class="mt-2 font-semibold text-slate-900">Thông thường chứng nhận điện tử được cấp sau 3–5 ngày làm việc. Bạn muốn xử lý khiếu nại qua kênh nào?</p>
    `;
    const chips = [
      { label: "Tạo Phiếu Tra Cứu Phúc Khảo Tức Thì qua Bot (Nhóm 109 hỗ trợ đối soát)", phase: 6, saveKey: "channel", saveVal: "Phiếu Phúc Khảo" },
      { label: "Lấy email và số điện thoại liên hệ trực tiếp Ban Tổ chức sự kiện", phase: 6, saveKey: "channel", saveVal: "Liên hệ BTC" }
    ];
    appendBotMessage(html, chips);

  } else if (p === 6) {
    const randomTicket = "ULIS-CERT-2026-" + Math.floor(1000 + Math.random() * 9000);

    const html = `
      <span class="px-2 py-0.5 bg-emerald-100 text-emerald-950 rounded font-bold text-[10px] uppercase">Phase 6/6 • Tiếp Nhận Yêu Cầu Phúc Khảo</span>
      <h4 class="font-extrabold text-slate-900 text-sm mt-2 mb-2">📩 ĐÃ TẠO PHIẾU ĐỐI SOÁT MINH CHỨNG THÀNH CÔNG!</h4>

      <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-2 mb-3 text-xs">
        <p>• <strong>Mã phiếu tiếp nhận:</strong> <span class="font-black text-blue-900 text-sm">${randomTicket}</span></p>
        <p>• <strong>Tình trạng xử lý:</strong> Đang chuyển dữ liệu log QR sang Ban Thư ký Đoàn - Hội.</p>
        <p>• <strong>Thời gian phản hồi:</strong> Trong vòng 24 giờ qua VNU Mail (@vnu.edu.vn).</p>
      </div>

      <div class="p-3 bg-blue-50 rounded-xl border border-blue-100 text-xs text-blue-950 mb-3 space-y-1">
        <p class="font-bold">📞 Đường dây nóng giải quyết sự cố gấp:</p>
        <p>• Phòng Chính trị & Công tác HSSV: P.106 Nhà A1 (Hotline: 024.3754.7269).</p>
        <p>• Email đối soát: <span class="underline">congtacsinhvien@ulis.vnu.edu.vn</span></p>
      </div>

      <div class="flex flex-wrap gap-2 pt-1">
        <button onclick="openLoginModal()" class="px-3.5 py-2 bg-[#0B2341] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1">
          <i data-lucide="user" class="w-3.5 h-3.5 text-amber-400"></i> Đăng nhập VNU Mail kiểm tra
        </button>
      </div>
    `;

    const chips = [
      { label: "🔄 Quay lại trang chủ / menu chính", phase: 0 }
    ];

    appendBotMessage(html, chips);
  }
}

// ----------------------------------------------------
// KEYWORD FALLBACK INTENT DETECTION
// ----------------------------------------------------
function handleChatbotInputSubmit(e) {
  e.preventDefault();
  const input = document.getElementById("chatbot-text-input");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  input.value = "";
  appendUserMessage(text);

  const lower = text.toLowerCase();

  // Intent matching
  if (lower.includes("học bổng") || lower.includes("đrl") || lower.includes("điểm rèn luyện") || lower.includes("xuất sắc") || lower.includes("giỏi")) {
    chatbotState.branch = "A_SCHOLARSHIP";
    chatbotState.phase = 1;
    setTimeout(() => processCurrentState(), 200);
  } else if (lower.includes("clb") || lower.includes("câu lạc bộ") || lower.includes("k60") || lower.includes("tân sinh viên") || lower.includes("tuyển quân")) {
    chatbotState.branch = "B_CLUB";
    chatbotState.phase = 1;
    setTimeout(() => processCurrentState(), 200);
  } else if (lower.includes("cứu") || lower.includes("gỡ điểm") || lower.includes("cảnh báo") || lower.includes("yếu") || lower.includes("thiếu điểm")) {
    chatbotState.branch = "C_RESCUE";
    chatbotState.phase = 1;
    setTimeout(() => processCurrentState(), 200);
  } else if (lower.includes("sv5t") || lower.includes("sinh viên 5 tốt") || lower.includes("năm 3") || lower.includes("năm 4") || lower.includes("cv") || lower.includes("xin việc")) {
    chatbotState.branch = "D_SENIOR";
    chatbotState.phase = 1;
    setTimeout(() => processCurrentState(), 200);
  } else if (lower.includes("lỗi") || lower.includes("khiếu nại") || lower.includes("qr") || lower.includes("chưa nhận") || lower.includes("chứng nhận") || lower.includes("a1") || lower.includes("a2") || lower.includes("a3")) {
    chatbotState.branch = "E_COMPLAINT";
    chatbotState.phase = 1;
    setTimeout(() => processCurrentState(), 200);
  } else {
    // General response
    setTimeout(() => {
      const html = `
        <p class="font-bold text-slate-900 mb-1">Mình đã ghi nhận câu hỏi của bạn: "${text}".</p>
        <p class="text-xs text-slate-600 mb-2">Để tư vấn chuẩn xác nhất qua phễu 6 Phase, bạn hãy chọn chủ đề phù hợp nhất dưới đây nhé:</p>
      `;
      const chips = [
        { label: "🎯 A. Săn Học bổng & ĐRL Xuất sắc", branch: "A_SCHOLARSHIP", phase: 1 },
        { label: "👥 B. Tân sinh viên K60 tìm CLB", branch: "B_CLUB", phase: 1 },
        { label: "🚨 C. Gỡ Điểm Rèn Luyện khẩn cấp", branch: "C_RESCUE", phase: 1 },
        { label: "🏆 D. Chuẩn bị CV & Sinh viên 5 Tốt", branch: "D_SENIOR", phase: 1 },
        { label: "📜 E. Xử lý sự cố Cert A1-A2-A3", branch: "E_COMPLAINT", phase: 1 }
      ];
      appendBotMessage(html, chips);
    }, 400);
  }
}
window.handleChatbotInputSubmit = handleChatbotInputSubmit;

// ====================================================
// 10. INTERACTIVE ĐRL CALCULATOR WIDGET (CERT HUB)
// ====================================================
function calculateDrlScore() {
  const baseInput = document.getElementById("drl-calc-base");
  const a1Input = document.getElementById("drl-calc-a1");
  const a2Input = document.getElementById("drl-calc-a2");
  const a3Input = document.getElementById("drl-calc-a3");

  if (!baseInput || !a1Input || !a2Input || !a3Input) return;

  const base = parseInt(baseInput.value) || 70;
  const a1 = parseInt(a1Input.value) || 0;
  const a2 = parseInt(a2Input.value) || 0;
  const a3 = parseInt(a3Input.value) || 0;

  const a1Points = a1 * 5;
  const a2Points = a2 * 3;
  const a3Points = a3 * 4;
  const totalRaw = base + a1Points + a2Points + a3Points;
  const total = Math.min(100, Math.max(0, totalRaw));

  // Update DOM values
  const totalEl = document.getElementById("drl-calc-total");
  const rankEl = document.getElementById("drl-calc-rank");
  const scholarshipEl = document.getElementById("drl-calc-scholarship");
  const barEl = document.getElementById("drl-calc-bar");

  if (totalEl) totalEl.textContent = total;
  if (barEl) barEl.style.width = total + "%";

  if (rankEl && scholarshipEl) {
    if (total >= 90) {
      rankEl.innerHTML = `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-950 font-black text-xs">Xuất Sắc 🏆</span>`;
      scholarshipEl.innerHTML = `<span class="text-emerald-800 font-bold flex items-center gap-1.5"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-700"></i> Đủ điều kiện xét Học bổng KKHT & Vinh danh Top ĐHQGHN</span>`;
    } else if (total >= 80) {
      rankEl.innerHTML = `<span class="px-2.5 py-1 rounded-full bg-blue-100 text-blue-950 font-black text-xs">Tốt 🥇</span>`;
      scholarshipEl.innerHTML = `<span class="text-blue-900 font-medium">Đạt chuẩn xét học bổng Khá/Tốt (Cần thêm +${90 - total}đ để đạt Xuất sắc)</span>`;
    } else if (total >= 65) {
      rankEl.innerHTML = `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 font-black text-xs">Khá 🥈</span>`;
      scholarshipEl.innerHTML = `<span class="text-amber-900 font-medium">Mức ĐRL an toàn, chưa đủ điều kiện xét học bổng (Cần thêm +${80 - total}đ lên Tốt)</span>`;
    } else if (total >= 50) {
      rankEl.innerHTML = `<span class="px-2.5 py-1 rounded-full bg-orange-100 text-orange-950 font-black text-xs">Trung Bình 🥉</span>`;
      scholarshipEl.innerHTML = `<span class="text-orange-900 font-medium">Cần tham gia thêm sự kiện khẩn cấp để cải thiện ĐRL</span>`;
    } else {
      rankEl.innerHTML = `<span class="px-2.5 py-1 rounded-full bg-red-100 text-red-950 font-black text-xs">Yếu 🚨</span>`;
      scholarshipEl.innerHTML = `<span class="text-red-900 font-bold">Cảnh báo rèn luyện: Hãy mở Chatbot AI để nhận lộ trình cứu điểm ngay!</span>`;
    }
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }
}
window.calculateDrlScore = calculateDrlScore;


