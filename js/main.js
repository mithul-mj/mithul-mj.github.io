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
    const orb = document.getElementById("theme-orb");
    if (!toggle) return;

    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const syncState = () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      toggle.setAttribute("aria-pressed", String(isDark));
      const label = isDark
        ? "Pull string to switch to light theme"
        : "Pull string to switch to dark theme";
      toggle.setAttribute("aria-label", label);
      if (orb) {
        orb.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
      }
      if (themeMeta) {
        themeMeta.setAttribute("content", isDark ? "#111113" : "#faf9f7");
      }
    };

    let isTransitioning = false;
    let pullTimer = 0;
    let bounceTimer = 0;
    let orbTimer = 0;

    const popOrb = () => {
      if (!orb) return;
      window.clearTimeout(orbTimer);
      orb.classList.remove("is-clicked");
      void orb.offsetWidth;
      orb.classList.add("is-clicked");
      orbTimer = window.setTimeout(() => orb.classList.remove("is-clicked"), 420);
    };

    const applyThemeInstant = () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      if (isDark) {
        root.removeAttribute("data-theme");
        localStorage.setItem("theme", "light");
      } else {
        root.setAttribute("data-theme", "dark");
        localStorage.setItem("theme", "dark");
      }
      syncState();
    };

    const applyToggle = () => {
      if (isTransitioning) return;

      const prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!document.startViewTransition || prefersReduced) {
        applyThemeInstant();
        popOrb();
        return;
      }

      isTransitioning = true;
      const originEl = orb || toggle;
      const rect = originEl.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      let transition;
      let clipAnim = null;

      try {
        root.classList.add("theme-transitioning");
        transition = document.startViewTransition(() => {
          applyThemeInstant();
        });
      } catch {
        root.classList.remove("theme-transitioning");
        isTransitioning = false;
        applyThemeInstant();
        popOrb();
        return;
      }

      // Safety fallback in case browser skips/drops transition.finished
      const resetGuard = () => {
        if (!isTransitioning) return;
        isTransitioning = false;
        root.classList.remove("theme-transitioning");
        if (clipAnim) {
          try {
            clipAnim.cancel();
          } catch {}
          clipAnim = null;
        }
        popOrb();
      };
      const safetyTimer = window.setTimeout(resetGuard, 1200);

      transition.ready
        .then(() => {
          if (!isTransitioning) return;
          clipAnim = document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 820,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {});

      transition.finished.finally(() => {
        window.clearTimeout(safetyTimer);
        resetGuard();
      });
    };

    const bounceBack = () => {
      window.clearTimeout(bounceTimer);
      toggle.classList.remove("is-pulling");
      toggle.classList.add("is-bouncing");
      toggle.style.setProperty("--pull-y", "0px");
      toggle.style.setProperty("--pull-angle", "0deg");
      bounceTimer = window.setTimeout(() => {
        toggle.classList.remove("is-bouncing");
      }, 620);
    };

    const triggerPull = () => {
      if (isTransitioning) return;
      window.clearTimeout(pullTimer);
      toggle.classList.remove("is-bouncing", "is-hint");
      toggle.style.setProperty("--pull-y", "26px");
      toggle.style.setProperty("--pull-angle", "0deg");
      pullTimer = window.setTimeout(() => {
        applyToggle();
        bounceBack();
      }, 110);
    };

    // One subtle hint sway shortly after load so visitors spot the pull-cord
    toggle.classList.add("is-hint");
    window.setTimeout(() => toggle.classList.remove("is-hint"), 2200);

    let startX = 0;
    let startY = 0;
    let dragging = false;
    let dragged = false;
    let currentPull = 0;

    toggle.addEventListener("pointerdown", (event) => {
      if (isTransitioning) return;
      if (event.button !== 0 && event.pointerType === "mouse") return;
      dragging = true;
      dragged = false;
      startX = event.clientX;
      startY = event.clientY;
      currentPull = 0;
      toggle.classList.remove("is-bouncing", "is-hint");
      toggle.classList.add("is-pulling");
      try {
        toggle.setPointerCapture(event.pointerId);
      } catch {}
    });

    toggle.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.hypot(dx, dy) > 4) dragged = true;
      // Elastic vertical stretch + pendulum tilt toward pointer
      currentPull = dy > 0 ? Math.min(48, dy * 0.72) : Math.max(-4, dy * 0.15);
      const angle = Math.max(-22, Math.min(22, -dx * 0.35));
      toggle.style.setProperty("--pull-y", `${currentPull.toFixed(1)}px`);
      toggle.style.setProperty("--pull-angle", `${angle.toFixed(1)}deg`);
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (currentPull >= 18) {
        applyToggle();
      }
      bounceBack();
    };

    toggle.addEventListener("pointerup", endDrag);
    toggle.addEventListener("pointercancel", endDrag);

    // Quick clicks and keyboard activation (Enter / Space)
    toggle.addEventListener("click", (event) => {
      if (dragged) {
        dragged = false;
        event.preventDefault();
        return;
      }
      triggerPull();
    });

    // Clicking the round lamp orb itself also pulls the chain & flips the theme
    if (orb) {
      orb.addEventListener("click", triggerPull);
    }

    syncState();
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
