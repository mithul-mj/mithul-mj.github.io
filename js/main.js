(() => {
  "use strict";

  function initYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function initThemeToggle() {
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;

    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const syncState = () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      toggle.setAttribute("aria-pressed", String(isDark));
      if (themeMeta) {
        themeMeta.setAttribute("content", isDark ? "#111113" : "#faf9f7");
      }
    };

    syncState();

    toggle.addEventListener("click", () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      if (isDark) {
        root.removeAttribute("data-theme");
        localStorage.setItem("theme", "light");
      } else {
        root.setAttribute("data-theme", "dark");
        localStorage.setItem("theme", "dark");
      }
      syncState();
    });
  }

  function initMobileNav() {
    const menuToggle = document.getElementById("menu-toggle");
    const mobileNav = document.getElementById("mobile-nav");
    if (!menuToggle || !mobileNav) return;

    const setOpen = (open) => {
      menuToggle.setAttribute("aria-expanded", String(open));
      mobileNav.hidden = !open;
    };

    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      setOpen(!isExpanded);
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
  }

  function initHeaderScroll() {
    const header = document.getElementById("site-header");
    const progress = document.getElementById("scroll-progress");
    if (!header && !progress) return;

    let ticking = false;

    const update = () => {
      if (header) {
        header.classList.toggle("scrolled", window.scrollY > 12);
      }
      if (progress) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
        progress.style.transform = `scaleX(${ratio})`;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  function initActiveNav() {
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if (!sections.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === id);
          });
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
    );

    items.forEach((el) => observer.observe(el));
  }

  function initCopyEmail() {
    const btn = document.getElementById("copy-email");
    if (!btn) return;

    btn.addEventListener("click", async () => {
      const email = btn.dataset.email || "";
      const originalText = btn.textContent;
      try {
        await navigator.clipboard.writeText(email);
        btn.textContent = "Copied!";
      } catch {
        btn.textContent = "Copy failed";
      }
      window.setTimeout(() => {
        btn.textContent = originalText;
      }, 2000);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initYear();
    initThemeToggle();
    initMobileNav();
    initHeaderScroll();
    initActiveNav();
    initReveal();
    initCopyEmail();

    // Enable theme color transitions only after initial paint to prevent flash
    window.requestAnimationFrame(() => {
      document.body.classList.add("theme-ready");
    });
  });
})();
