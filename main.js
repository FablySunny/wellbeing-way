/* ==========================================================================
   The Wellbeing Way — Main Script
   Reads PACKAGES, CURRENCY, SUPPORT_EMAIL and META_PIXEL_ID from config.js.
   No dependencies, no build step, safe in Facebook in-app browser & file://.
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

  /* Copy utm_* and fbclid from the current page URL onto checkout URLs */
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
      // Ignore if URLSearchParams fails on unusual environments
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
     Meta Pixel (skipped completely when META_PIXEL_ID is empty)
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

  /* Wire any buy link (hero, cards, comparison table, final CTA, sticky bar) */
  function attachBuyBehavior(el, pkg) {
    if (!el || !pkg) return;
    const placeholder = isPlaceholderUrl(pkg.checkoutUrl);
    const resolvedHref = buildCheckoutUrl(pkg.checkoutUrl);

    el.setAttribute("href", resolvedHref);
    el.removeAttribute("target"); // Same tab for Facebook in-app browser
    el.dataset.placeholder = placeholder ? "true" : "false";

    if (el.dataset.buyBound === "true") return;
    el.dataset.buyBound = "true";

    el.addEventListener("click", function (event) {
      trackEvent("InitiateCheckout", {
        value: pkg.price,
        currency: currency,
        content_name: pkg.name
      });

      if (el.dataset.placeholder === "true") {
        event.preventDefault();
        showToast("Checkout coming soon. Please check back shortly.");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Render Package Picker Cards from config.js
     ------------------------------------------------------------------------ */
  function renderPackages() {
    const grid = document.getElementById("packages-grid");
    if (!grid || !packages.length) return;

    // Show Basic ($14.99) first and Complete ($24.99) below on mobile / right on desktop
    const ordered = packages.slice().sort(function (a, b) {
      return Number(Boolean(a.recommended)) - Number(Boolean(b.recommended));
    });

    grid.innerHTML = ordered
      .map(function (pkg) {
        const isRec = Boolean(pkg.recommended);
        const priceStr = formatPrice(pkg.price);
        const ctaLabel = isRec ? "Get Complete" : "Choose Basic";
        const cardClasses = isRec ? "package-card package-card-recommended" : "package-card";
        const btnClasses = isRec ? "btn btn-primary btn-full btn-pkg" : "btn btn-outline btn-full btn-pkg";

        const badgeHtml = isRec && pkg.badge
          ? '<span class="package-badge">' + escapeHtml(pkg.badge) + "</span>"
          : "";

        let valueNoteHtml = "";
        if (isRec && basicPkg && pkg.id !== basicPkg.id) {
          const extraCount = pkg.pdfCount - basicPkg.pdfCount;
          const priceDiff = pkg.price - basicPkg.price;
          if (extraCount > 0 && priceDiff > 0) {
            valueNoteHtml =
              '<p class="package-value-note">' +
              "Includes all " + basicPkg.pdfCount + " core guides + " + extraCount +
              " extra for just " + formatDiff(priceDiff) + " more" +
              "</p>";
          }
        }

        const basicIncludes = basicPkg ? basicPkg.includes : [];
        let listItemsHtml = "";

        if (isRec && basicPkg && pkg.id !== basicPkg.id) {
          const coreGuides = pkg.includes.filter(function (title) {
            return basicIncludes.indexOf(title) !== -1;
          });
          const extraGuides = pkg.includes.filter(function (title) {
            return basicIncludes.indexOf(title) === -1;
          });

          listItemsHtml += coreGuides
            .map(function (title) {
              return (
                '<li><span class="item-mark item-mark-yes" aria-hidden="true">&#10003;</span>' +
                "<span>" + escapeHtml(title) + "</span></li>"
              );
            })
            .join("");

          if (coreGuides.length > 0 && extraGuides.length > 0) {
            const extraWord = extraGuides.length === 1 ? "guide" : "guides";
            listItemsHtml +=
              '<li class="includes-divider" aria-hidden="true">' +
              "<span>Plus " + extraGuides.length + " additional " + extraWord + "</span>" +
              "</li>";
          }

          listItemsHtml += extraGuides
            .map(function (title) {
              return (
                '<li class="is-bonus"><span class="item-mark item-mark-bonus" aria-hidden="true">&#10003;</span>' +
                "<span>" + escapeHtml(title) + "</span></li>"
              );
            })
            .join("");
        } else {
          listItemsHtml = pkg.includes
            .map(function (title) {
              return (
                '<li><span class="item-mark item-mark-yes" aria-hidden="true">&#10003;</span>' +
                "<span>" + escapeHtml(title) + "</span></li>"
              );
            })
            .join("");
        }

        const guideWord = pkg.pdfCount === 1 ? "PDF guide" : "PDF guides";

        return (
          '<article class="' + cardClasses + '" data-package-id="' + escapeHtml(pkg.id) + '">' +
            badgeHtml +
            '<div class="package-card-header">' +
              '<div class="package-head-main">' +
                '<div class="package-head-info">' +
                  '<h3 class="package-name">' + escapeHtml(pkg.name) + "</h3>" +
                  '<p class="package-tagline">' + escapeHtml(pkg.tagline) + "</p>" +
                "</div>" +
                '<div class="package-price-block">' +
                  '<span class="package-price">' + escapeHtml(priceStr) + "</span>" +
                  '<span class="package-pdf-count">' + pkg.pdfCount + " " + guideWord + "</span>" +
                "</div>" +
              "</div>" +
              valueNoteHtml +
            "</div>" +
            '<ul class="package-includes" aria-label="Included guides">' +
              listItemsHtml +
            "</ul>" +
            '<div class="package-cta-wrap">' +
              '<a class="' + btnClasses + '" href="#" data-buy-package="' + escapeHtml(pkg.id) + '">' +
                escapeHtml(ctaLabel) + " &middot; " + escapeHtml(priceStr) +
              "</a>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");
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
     Sync guide tags, prices, support email & sticky bar copy from config.js
     ------------------------------------------------------------------------ */
  function syncDynamicCopy() {
    // Prices anywhere marked data-price="<id>"
    document.querySelectorAll("[data-price]").forEach(function (el) {
      const targetPkg = packages.find(function (p) { return p.id === el.dataset.price; });
      if (targetPkg) {
        el.textContent = formatPrice(targetPkg.price);
      }
    });

    // Complete PDF count in hero trust row
    if (completePkg) {
      const countEl = document.querySelector("[data-complete-count]");
      if (countEl) {
        countEl.textContent = completePkg.pdfCount + " PDF guides";
      }
      const stickyName = document.getElementById("sticky-bar-name");
      const stickyPrice = document.getElementById("sticky-bar-price");
      if (stickyName) stickyName.textContent = completePkg.name;
      if (stickyPrice) stickyPrice.textContent = formatPrice(completePkg.price);
    }

    // Guide card tags ("Basic & Complete" vs "Complete only")
    document.querySelectorAll("[data-guide-title]").forEach(function (card) {
      const title = card.dataset.guideTitle;
      const tagEl = card.querySelector("[data-guide-tag]");
      if (!tagEl || !basicPkg) return;
      const inBasic = basicPkg.includes.indexOf(title) !== -1;
      tagEl.textContent = inBasic ? "Basic & Complete" : "Complete only";
      tagEl.classList.toggle("tag-both", inBasic);
      tagEl.classList.toggle("tag-complete", !inBasic);
    });

    // Support email placeholders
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

    // Bind every [data-buy-package] button on the page
    document.querySelectorAll("[data-buy-package]").forEach(function (btn) {
      const id = btn.dataset.buyPackage;
      const pkg = packages.find(function (p) { return p.id === id; });
      if (pkg) attachBuyBehavior(btn, pkg);
    });
  }

  /* ------------------------------------------------------------------------
     FAQ Accordion
     ------------------------------------------------------------------------ */
  function initFaq() {
    const triggers = document.querySelectorAll(".faq-trigger");
    triggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const expanded = btn.getAttribute("aria-expanded") === "true";
        const panelId = btn.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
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
    const heroCtaArea = document.getElementById("hero-cta-area");
    const stickyBar = document.getElementById("sticky-mobile-bar");
    const mobileQuery = window.matchMedia("(max-width: 767.98px)");

    let packagesVisible = false;
    let heroCtaVisible = true;
    let viewContentFired = false;

    function updateStickyBar() {
      if (!stickyBar) return;
      const shouldShow = mobileQuery.matches && !packagesVisible && !heroCtaVisible;
      stickyBar.hidden = !shouldShow;
      document.body.classList.toggle("sticky-bar-visible", shouldShow);
    }

    if ("IntersectionObserver" in window && packagesSection) {
      const pkgObserver = new IntersectionObserver(
        function (entries) {
          const entry = entries[0];
          packagesVisible = entry.isIntersecting;
          if (packagesVisible && !viewContentFired) {
            viewContentFired = true;
            trackEvent("ViewContent");
          }
          updateStickyBar();
        },
        { threshold: 0.08 }
      );
      pkgObserver.observe(packagesSection);

      if (heroCtaArea) {
        const heroObserver = new IntersectionObserver(
          function (entries) {
            heroCtaVisible = entries[0].isIntersecting;
            updateStickyBar();
          },
          { threshold: 0.05 }
        );
        heroObserver.observe(heroCtaArea);
      }
    } else {
      // Fallback for very old WebViews
      window.addEventListener("scroll", function () {
        if (!packagesSection) return;
        const rect = packagesSection.getBoundingClientRect();
        packagesVisible = rect.top < window.innerHeight && rect.bottom > 0;
        heroCtaVisible = window.scrollY < 320;
        updateStickyBar();
      }, { passive: true });
    }

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", updateStickyBar);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(updateStickyBar);
    }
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
      bodyEl.innerHTML = entry.paragraphs
        .map(function (p) {
          return "<p>" + escapeHtml(p) + "</p>";
        })
        .join("");
      modal.hidden = false;
      document.body.classList.add("modal-open");
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("modal-open");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    }

    document.querySelectorAll("[data-open-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openModal(btn.dataset.openModal, btn);
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (doneBtn) doneBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
      if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });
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
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (toastEl) {
        if (toastTimer) clearTimeout(toastTimer);
        toastEl.hidden = true;
      }
      sidebar.hidden = false;
      backdrop.hidden = false;
      sidebar.setAttribute("aria-hidden", "false");
      toggleBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("sidebar-open");
      // Force reflow so CSS transition runs smoothly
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
      if (restoreFocus && typeof toggleBtn.focus === "function") {
        toggleBtn.focus();
      }
    }

    toggleBtn.addEventListener("click", function () {
      const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
      if (isExpanded) {
        closeSidebar(false);
      } else {
        openSidebar();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        closeSidebar(true);
      });
    }

    backdrop.addEventListener("click", function () {
      closeSidebar(true);
    });

    sidebar.querySelectorAll("a[href^='#']").forEach(function (link) {
      link.addEventListener("click", function () {
        closeSidebar(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !sidebar.hidden) {
        closeSidebar(true);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  renderPackages();
  renderComparisonTable();
  syncDynamicCopy();
  initSidebar();
  initFaq();
  initObservers();
  initPolicyModals();
  initMetaPixel();
})();
