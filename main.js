/* ==========================================================================
   The Wellbeing Way — Main Script
   Reads PACKAGES, CURRENCY, SUPPORT_EMAIL and META_PIXEL_ID from config.js.
   Powers: Hero gallery carousel, Recognition carousel, Radio-selectable
   package stack with "+" visual guide breakdown, Comparison table, Sidebar,
   FAQ accordion, Sticky mobile bar, Policy modals, UTMs & Meta Pixel.
   ========================================================================== */

(function () {
  "use strict";

  const packages = Array.isArray(typeof PACKAGES !== "undefined" ? PACKAGES : null)
    ? PACKAGES
    : [];
  const currency = typeof CURRENCY === "string" && CURRENCY ? CURRENCY : "USD";
  const supportEmail = typeof SUPPORT_EMAIL === "string" ? SUPPORT_EMAIL : "[support@yourdomain.com]";
  const metaPixelId = typeof META_PIXEL_ID === "string" ? META_PIXEL_ID.trim() : "";

  const completePkg = packages.find(function (p) { return p.recommended; }) || packages[packages.length - 1];
  const basicPkg = packages.find(function (p) { return p.id === "basic"; }) || packages[0];

  /* Active package selected in the radio stack (defaults to Complete) */
  let selectedPkg = completePkg || packages[0] || null;

  /* Cover thumbnails & short format tags for each guide title */
  const GUIDE_META = {
    "The 14-Day Better Sleep Programme": {
      img: "images/cover-1-programme.webp",
      tag: "PDF"
    },
    "The Daily Sleep Tracker": {
      img: "images/cover-2-tracker.webp",
      tag: "WORKBOOK"
    },
    "Evening Sleep & Wake Checklist": {
      img: "images/cover-3-checklist.webp",
      tag: "CHECKLIST"
    },
    "Sleep-Disrupting Habits: A Practical Guide": {
      img: "images/cover-4-habits.webp",
      tag: "PDF GUIDE"
    },
    "When to Seek Medical Advice About Sleep": {
      img: "images/cover-5-medical.webp",
      tag: "PDF GUIDE"
    }
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function formatPrice(amount) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
        maximumFractionDigits: 2
      }).format(amount);
    } catch (err) {
      return "$" + Number(amount).toFixed(2);
    }
  }

  function formatDiff(amount) {
    const rounded = Math.round(amount * 100) / 100;
    if (Number.isInteger(rounded)) {
      try {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency,
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).format(rounded);
      } catch (err) {
        return "$" + rounded;
      }
    }
    return formatPrice(rounded);
  }

  function isPlaceholderUrl(url) {
    return !url || typeof url !== "string" || url.trim().startsWith("[");
  }

  function isPlaceholderEmail(email) {
    return !email || email.trim().startsWith("[");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* Copy utm_* and fbclid from current URL onto checkout URLs */
  function getTrackingParams() {
    const tracked = [];
    try {
      const searchParams = new URLSearchParams(window.location.search);
      searchParams.forEach(function (value, key) {
        const lower = key.toLowerCase();
        if (lower.startsWith("utm_") || lower === "fbclid") {
          tracked.push([key, value]);
        }
      });
    } catch (err) {
      // Ignore on unsupported environments
    }
    return tracked;
  }

  function buildCheckoutUrl(rawUrl) {
    if (isPlaceholderUrl(rawUrl)) {
      return "#";
    }
    const tracked = getTrackingParams();
    if (!tracked.length) {
      return rawUrl;
    }
    try {
      const parsed = new URL(rawUrl, window.location.href);
      tracked.forEach(function (pair) {
        parsed.searchParams.set(pair[0], pair[1]);
      });
      return parsed.toString();
    } catch (err) {
      const sep = rawUrl.indexOf("?") === -1 ? "?" : "&";
      const qs = tracked
        .map(function (pair) {
          return encodeURIComponent(pair[0]) + "=" + encodeURIComponent(pair[1]);
        })
        .join("&");
      return rawUrl + sep + qs;
    }
  }

  /* ------------------------------------------------------------------------
     Meta Pixel (skipped when META_PIXEL_ID is empty)
     ------------------------------------------------------------------------ */
  function initMetaPixel() {
    if (!metaPixelId) return;
    /* eslint-disable */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
    window.fbq("init", metaPixelId);
    window.fbq("track", "PageView");
  }

  function trackEvent(eventName, params) {
    if (!metaPixelId || typeof window.fbq !== "function") return;
    if (params) {
      window.fbq("track", eventName, params);
    } else {
      window.fbq("track", eventName);
    }
  }

  /* ------------------------------------------------------------------------
     Toast feedback for placeholder checkout URLs
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("checkout-toast");
  const toastTextEl = document.getElementById("checkout-toast-text");
  const toastCloseBtn = document.getElementById("checkout-toast-close");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl || !toastTextEl) return;
    toastTextEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 4500);
  }

  if (toastCloseBtn) {
    toastCloseBtn.addEventListener("click", function () {
      if (toastTimer) clearTimeout(toastTimer);
      toastEl.hidden = true;
    });
  }

  function attachBuyBehavior(el, pkg) {
    if (!el || !pkg) return;
    const placeholder = isPlaceholderUrl(pkg.checkoutUrl);
    el.setAttribute("href", buildCheckoutUrl(pkg.checkoutUrl));
    el.removeAttribute("target"); // Same tab for Facebook in-app browser
    el.dataset.placeholder = placeholder ? "true" : "false";
    el.dataset.buyPackage = pkg.id;

    if (el.dataset.buyBound === "true") return;
    el.dataset.buyBound = "true";

    el.addEventListener("click", function (event) {
      const currentId = el.dataset.buyPackage;
      const currentPkg = packages.find(function (p) { return p.id === currentId; }) || pkg;

      trackEvent("InitiateCheckout", {
        value: currentPkg.price,
        currency: currency,
        content_name: currentPkg.name
      });

      if (el.dataset.placeholder === "true") {
        event.preventDefault();
        showToast("Checkout coming soon. Please check back shortly.");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Update selected Buy Now button + sticky bar when radio changes
     ------------------------------------------------------------------------ */
  function syncSelectedPackageUI() {
    if (!selectedPkg) return;
    const priceStr = formatPrice(selectedPkg.price);

    const buyBtn = document.getElementById("selected-buy-btn");
    const buyLabel = document.getElementById("selected-buy-label");
    if (buyLabel) buyLabel.textContent = "Buy now \u00B7 " + priceStr;
    if (buyBtn) attachBuyBehavior(buyBtn, selectedPkg);

    const stickyName = document.getElementById("sticky-bar-name");
    const stickyPrice = document.getElementById("sticky-bar-price");
    const stickyBtn = document.getElementById("sticky-buy-btn");
    if (stickyName) stickyName.textContent = selectedPkg.name;
    if (stickyPrice) stickyPrice.textContent = priceStr;
    if (stickyBtn) attachBuyBehavior(stickyBtn, selectedPkg);

    document.querySelectorAll(".bundle-card").forEach(function (card) {
      const isSelected = card.dataset.packageId === selectedPkg.id;
      card.classList.toggle("is-selected", isSelected);
      card.setAttribute("aria-checked", isSelected ? "true" : "false");
    });
  }

  /* ------------------------------------------------------------------------
     Render Radio-Selectable Package Stack from config.js
     ------------------------------------------------------------------------ */
  function renderPackages() {
    const grid = document.getElementById("packages-grid");
    if (!grid || !packages.length) return;

    // Order Basic ($14.99) first, Complete ($24.99, pre-selected) below — matches reference flow
    const ordered = packages.slice().sort(function (a, b) {
      return Number(Boolean(a.recommended)) - Number(Boolean(b.recommended));
    });

    grid.innerHTML = ordered
      .map(function (pkg) {
        const isRec = Boolean(pkg.recommended);
        const isSelected = selectedPkg && selectedPkg.id === pkg.id;
        const priceStr = formatPrice(pkg.price);
        const guideWord = pkg.pdfCount === 1 ? "PDF guide" : "PDF guides";

        const bannerHtml = isRec
          ? '<div class="bundle-banner">' +
              escapeHtml((pkg.badge || "Best value") + " \u00B7 " + pkg.pdfCount + " PDF guides \u00B7 14 days") +
            "</div>"
          : "";

        let pillText = pkg.pdfCount + " " + guideWord;
        let pillClass = "bundle-pill";
        if (isRec && basicPkg && pkg.id !== basicPkg.id) {
          const diff = pkg.price - basicPkg.price;
          if (diff > 0) {
            pillText = "Only " + formatDiff(diff) + " more";
            pillClass = "bundle-pill bundle-pill-soft";
          }
        }

        const bullets = isRec && basicPkg
          ? [
              "Everything in Basic + " + (pkg.pdfCount - basicPkg.pdfCount) + " extra guides",
              "Printable evening & morning checklists",
              "Instant PDF download \u00B7 Read on any device"
            ]
          : [
              "Core 14-day programme + daily workbook",
              "Instant PDF download \u00B7 Printable pages"
            ];

        const bulletsHtml = bullets
          .map(function (line) {
            return '<li><span class="bundle-check" aria-hidden="true">&#10003;</span><span>' + escapeHtml(line) + "</span></li>";
          })
          .join("");

        /* Stacked visual guide breakdown with "+" circle connectors */
        const breakdownHtml = pkg.includes
          .map(function (title, index) {
            const meta = GUIDE_META[title] || { img: "images/cover-1-programme.webp", tag: "PDF" };
            const plusRow = index < pkg.includes.length - 1
              ? '<div class="breakdown-plus-row" aria-hidden="true"><span class="breakdown-plus">+</span></div>'
              : "";
            return (
              '<div class="breakdown-item">' +
                '<div class="breakdown-thumb">' +
                  '<img src="' + escapeHtml(meta.img) + '" alt="" width="600" height="800" loading="lazy" decoding="async">' +
                "</div>" +
                '<span class="breakdown-title">' + escapeHtml(title) + "</span>" +
                '<span class="breakdown-type">' + escapeHtml(meta.tag) + "</span>" +
              "</div>" +
              plusRow
            );
          })
          .join("");

        return (
          '<div class="bundle-card' + (isRec ? " bundle-card-recommended" : "") + (isSelected ? " is-selected" : "") + '" ' +
            'role="radio" tabindex="0" ' +
            'aria-checked="' + (isSelected ? "true" : "false") + '" ' +
            'data-package-id="' + escapeHtml(pkg.id) + '">' +
            bannerHtml +
            '<div class="bundle-body">' +
              '<div class="bundle-top-row">' +
                '<span class="bundle-radio" aria-hidden="true"></span>' +
                '<div class="bundle-title-col">' +
                  '<h3 class="bundle-name">' + escapeHtml(pkg.name) + "</h3>" +
                  '<div class="bundle-pill-row">' +
                    '<span class="' + pillClass + '">' + escapeHtml(pillText) + "</span>" +
                  "</div>" +
                  '<p class="bundle-tagline">' + escapeHtml(pkg.tagline) + "</p>" +
                "</div>" +
                '<div class="bundle-price-col">' +
                  '<span class="bundle-price">' + escapeHtml(priceStr) + "</span>" +
                "</div>" +
              "</div>" +
              '<ul class="bundle-bullets">' + bulletsHtml + "</ul>" +
              '<div class="bundle-breakdown">' + breakdownHtml + "</div>" +
            "</div>" +
          "</div>"
        );
      })
      .join("");

    grid.querySelectorAll(".bundle-card").forEach(function (card) {
      function selectThis() {
        const id = card.dataset.packageId;
        const found = packages.find(function (p) { return p.id === id; });
        if (!found) return;
        selectedPkg = found;
        syncSelectedPackageUI();
      }

      card.addEventListener("click", selectThis);
      card.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectThis();
        }
      });
    });

    syncSelectedPackageUI();
  }

  /* ------------------------------------------------------------------------
     Render Comparison Table from config.js
     ------------------------------------------------------------------------ */
  function renderComparisonTable() {
    const wrap = document.getElementById("comparison-wrap");
    if (!wrap || packages.length < 2) return;

    const ordered = packages.slice().sort(function (a, b) {
      return Number(Boolean(a.recommended)) - Number(Boolean(b.recommended));
    });

    const guideTitles = [];
    ordered.forEach(function (pkg) {
      pkg.includes.forEach(function (title) {
        if (guideTitles.indexOf(title) === -1) {
          guideTitles.push(title);
        }
      });
    });

    const headCols = ordered
      .map(function (pkg) {
        const thClass = pkg.recommended ? "col-pkg col-recommended" : "col-pkg";
        const badge = pkg.recommended && pkg.badge
          ? '<br><span class="col-badge">' + escapeHtml(pkg.badge) + "</span>"
          : "";
        return (
          '<th scope="col" class="' + thClass + '">' +
          escapeHtml(pkg.recommended ? "Complete" : "Basic") +
          badge +
          "</th>"
        );
      })
      .join("");

    const bodyRows = guideTitles
      .map(function (title) {
        const cells = ordered
          .map(function (pkg) {
            const has = pkg.includes.indexOf(title) !== -1;
            const tdClass = pkg.recommended ? "col-mark col-recommended" : "col-mark";
            return (
              '<td class="' + tdClass + '">' +
              (has
                ? '<span class="cmp-yes" aria-label="Included">&#10003;</span>'
                : '<span class="cmp-no" aria-label="Not included">&mdash;</span>') +
              "</td>"
            );
          })
          .join("");
        return '<tr><td class="col-guide">' + escapeHtml(title) + "</td>" + cells + "</tr>";
      })
      .join("");

    const priceCells = ordered
      .map(function (pkg) {
        const tdClass = pkg.recommended ? "col-pkg col-recommended" : "col-pkg";
        return '<td class="' + tdClass + '">' + escapeHtml(formatPrice(pkg.price)) + "</td>";
      })
      .join("");

    const actionCells = ordered
      .map(function (pkg) {
        const tdClass = pkg.recommended ? "col-pkg col-recommended" : "col-pkg";
        const btnClass = pkg.recommended ? "btn btn-primary btn-cmp" : "btn btn-outline btn-cmp";
        const btnLabel = pkg.recommended
          ? '<span class="btn-label"><span class="btn-cmp-prefix">Buy </span>Complete</span>'
          : '<span class="btn-label"><span class="btn-cmp-prefix">Buy </span>Basic</span>';
        return (
          '<td class="' + tdClass + '">' +
            '<a class="' + btnClass + '" href="#" data-buy-package="' + escapeHtml(pkg.id) + '">' +
              btnLabel +
            "</a>" +
          "</td>"
        );
      })
      .join("");

    wrap.innerHTML =
      '<table class="comparison-table">' +
        "<thead><tr>" +
          '<th scope="col" class="col-title">PDF Guide</th>' +
          headCols +
        "</tr></thead>" +
        "<tbody>" +
          bodyRows +
          '<tr class="row-price"><td class="col-guide">One-time price</td>' + priceCells + "</tr>" +
          '<tr class="row-actions"><td class="col-guide"></td>' + actionCells + "</tr>" +
        "</tbody>" +
      "</table>";
  }

  /* ------------------------------------------------------------------------
     Sync guide tags, prices, support email & buy buttons from config.js
     ------------------------------------------------------------------------ */
  function syncDynamicCopy() {
    document.querySelectorAll("[data-price]").forEach(function (el) {
      const targetPkg = packages.find(function (p) { return p.id === el.dataset.price; });
      if (targetPkg) el.textContent = formatPrice(targetPkg.price);
    });

    if (completePkg) {
      const countEl = document.querySelector("[data-complete-count]");
      if (countEl) countEl.textContent = completePkg.pdfCount + " PDF guides";
    }

    document.querySelectorAll("[data-guide-title]").forEach(function (card) {
      const title = card.dataset.guideTitle;
      const tagEl = card.querySelector("[data-guide-tag]");
      if (!tagEl || !basicPkg) return;
      const inBasic = basicPkg.includes.indexOf(title) !== -1;
      tagEl.textContent = inBasic ? "Basic & Complete" : "Complete only";
      tagEl.classList.toggle("tag-both", inBasic);
      tagEl.classList.toggle("tag-complete", !inBasic);
    });

    document.querySelectorAll("[data-support-email]").forEach(function (el) {
      if (isPlaceholderEmail(supportEmail)) {
        el.textContent = supportEmail;
      } else {
        const link = document.createElement("a");
        link.href = "mailto:" + supportEmail;
        link.textContent = supportEmail;
        el.textContent = "";
        el.appendChild(link);
      }
    });

    document.querySelectorAll("[data-buy-package]").forEach(function (btn) {
      const id = btn.dataset.buyPackage;
      const pkg = packages.find(function (p) { return p.id === id; });
      if (pkg) attachBuyBehavior(btn, pkg);
    });
  }

  /* ------------------------------------------------------------------------
     Reusable Carousel Controller (dots, arrows & touch swipe)
     ------------------------------------------------------------------------ */
  function initCarousel(opts) {
    const track = document.getElementById(opts.trackId);
    const dotsWrap = document.getElementById(opts.dotsId);
    const prevBtn = opts.prevId ? document.getElementById(opts.prevId) : null;
    const nextBtn = opts.nextId ? document.getElementById(opts.nextId) : null;
    if (!track) return;

    const slides = track.children;
    const total = slides.length;
    if (!total) return;

    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll("button")) : [];
    let current = 0;

    function goTo(index) {
      current = ((index % total) + total) % total;
      track.style.transform = "translateX(-" + (current * 100) + "%)";
      dots.forEach(function (dot, i) {
        const active = i === current;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        goTo(i);
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(current - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(current + 1); });

    // Touch swipe support
    const container = track.parentElement;
    if (container) {
      let startX = 0;
      let startY = 0;
      let tracking = false;

      container.addEventListener("touchstart", function (e) {
        if (!e.touches || !e.touches[0]) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      }, { passive: true });

      container.addEventListener("touchend", function (e) {
        if (!tracking || !e.changedTouches || !e.changedTouches[0]) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          goTo(dx < 0 ? current + 1 : current - 1);
        }
      }, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     FAQ Accordion
     ------------------------------------------------------------------------ */
  function initFaq() {
    document.querySelectorAll(".faq-trigger").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        const panel = document.getElementById(btn.getAttribute("aria-controls"));
        if (!panel) return;
        btn.setAttribute("aria-expanded", expanded ? "false" : "true");
        panel.hidden = expanded;
      });
    });
  }

  /* ------------------------------------------------------------------------
     Sticky Mobile Buy Bar + Meta ViewContent observer
     ------------------------------------------------------------------------ */
  function initObservers() {
    const packagesSection = document.getElementById("packages");
    const stickyBar = document.getElementById("sticky-mobile-bar");
    const mobileQuery = window.matchMedia("(max-width: 767.98px)");

    let packagesVisible = false;
    let passedTop = false;
    let viewContentFired = false;

    function updateStickyBar() {
      if (!stickyBar) return;
      const shouldShow = mobileQuery.matches && passedTop && !packagesVisible;
      stickyBar.hidden = !shouldShow;
      document.body.classList.toggle("sticky-bar-visible", shouldShow);
    }

    function checkScroll() {
      passedTop = window.scrollY > 360;
      updateStickyBar();
    }

    if ("IntersectionObserver" in window && packagesSection) {
      const pkgObserver = new IntersectionObserver(
        function (entries) {
          packagesVisible = entries[0].isIntersecting;
          if (packagesVisible && !viewContentFired) {
            viewContentFired = true;
            trackEvent("ViewContent");
          }
          updateStickyBar();
        },
        { threshold: 0.08 }
      );
      pkgObserver.observe(packagesSection);
    }

    window.addEventListener("scroll", checkScroll, { passive: true });
    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", updateStickyBar);
    }
    checkScroll();
  }

  /* ------------------------------------------------------------------------
     Footer Policy Modals
     ------------------------------------------------------------------------ */
  function initPolicyModals() {
    const modal = document.getElementById("policy-modal");
    const titleEl = document.getElementById("policy-modal-title");
    const bodyEl = document.getElementById("policy-modal-body");
    const closeBtn = document.getElementById("policy-modal-close");
    const doneBtn = document.getElementById("policy-modal-done");
    if (!modal || !titleEl || !bodyEl) return;

    let lastTrigger = null;

    const modalContent = {
      privacy: {
        title: "Privacy Policy",
        paragraphs: [
          "[PRIVACY_POLICY_PLACEHOLDER] Replace this text with your full Privacy Policy before launch.",
          "Explain what information is collected when visitors browse the site or purchase through Whop, how email addresses are used to deliver PDF guides and provide support, and how visitors can contact " + supportEmail + " with privacy questions."
        ]
      },
      terms: {
        title: "Terms of Use",
        paragraphs: [
          "[TERMS_OF_USE_PLACEHOLDER] Replace this text with your full Terms of Use before launch.",
          "All PDF guides from The Wellbeing Way are for personal, educational use only. They are not medical advice, diagnosis or treatment and do not replace care from a qualified healthcare professional. For questions, contact " + supportEmail + "."
        ]
      },
      refund: {
        title: "Refund Policy",
        paragraphs: [
          "[REFUND_POLICY]",
          "For refund enquiries or download issues, please contact " + supportEmail + "."
        ]
      }
    };

    function openModal(key, trigger) {
      const entry = modalContent[key];
      if (!entry) return;
      if (toastEl) {
        if (toastTimer) clearTimeout(toastTimer);
        toastEl.hidden = true;
      }
      lastTrigger = trigger || null;
      titleEl.textContent = entry.title;
      bodyEl.innerHTML = entry.paragraphs.map(function (p) { return "<p>" + escapeHtml(p) + "</p>"; }).join("");
      modal.hidden = false;
      document.body.classList.add("modal-open");
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("modal-open");
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    }

    document.querySelectorAll("[data-open-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () { openModal(btn.dataset.openModal, btn); });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (doneBtn) doneBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (event) { if (event.target === modal) closeModal(); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !modal.hidden) closeModal(); });
  }

  /* ------------------------------------------------------------------------
     Slide-out Sidebar Drawer
     ------------------------------------------------------------------------ */
  function initSidebar() {
    const toggleBtn = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("site-sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const closeBtn = document.getElementById("sidebar-close");
    if (!toggleBtn || !sidebar || !backdrop) return;

    let closeTimer = null;

    function openSidebar() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      if (toastEl) { if (toastTimer) clearTimeout(toastTimer); toastEl.hidden = true; }
      sidebar.hidden = false;
      backdrop.hidden = false;
      sidebar.setAttribute("aria-hidden", "false");
      toggleBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("sidebar-open");
      void sidebar.offsetWidth;
      sidebar.classList.add("is-open");
      backdrop.classList.add("is-open");
      if (closeBtn) closeBtn.focus();
    }

    function closeSidebar(restoreFocus) {
      if (sidebar.hidden) return;
      sidebar.classList.remove("is-open");
      backdrop.classList.remove("is-open");
      sidebar.setAttribute("aria-hidden", "true");
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("sidebar-open");
      closeTimer = setTimeout(function () {
        sidebar.hidden = true;
        backdrop.hidden = true;
        closeTimer = null;
      }, 260);
      if (restoreFocus && typeof toggleBtn.focus === "function") toggleBtn.focus();
    }

    toggleBtn.addEventListener("click", function () {
      if (toggleBtn.getAttribute("aria-expanded") === "true") closeSidebar(false);
      else openSidebar();
    });
    if (closeBtn) closeBtn.addEventListener("click", function () { closeSidebar(true); });
    backdrop.addEventListener("click", function () { closeSidebar(true); });
    sidebar.querySelectorAll("a[href^='#']").forEach(function (link) {
      link.addEventListener("click", function () { closeSidebar(false); });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !sidebar.hidden) closeSidebar(true);
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  initCarousel({
    trackId: "gallery-track",
    dotsId: "gallery-dots",
    prevId: "gallery-prev",
    nextId: "gallery-next"
  });
  initCarousel({
    trackId: "recognition-track",
    dotsId: "rec-dots",
    prevId: "rec-prev",
    nextId: "rec-next"
  });
  renderPackages();
  renderComparisonTable();
  syncDynamicCopy();
  initSidebar();
  initFaq();
  initObservers();
  initPolicyModals();
  initMetaPixel();
})();
