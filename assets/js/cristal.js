// =====================================================
// HERO BANNER — particles canvas + animations
// =====================================================

// ---- 1. Particle canvas animation ----
(function () {
  var canvas = document.querySelector("#hero-canvas");
  var wrap = document.querySelector("#hero-canvas-wrap");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var particles = [];
  var cssWidth = 0;
  var cssHeight = 0;
  var dpr = 1;
  var cfg = {};
  var linkDistSq = 150 * 150;
  var lastTime = 0;
  var rafId = null;
  var reduceMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function getConfig(w, h) {
    var area = Math.max(w * h, 1);
    if (w < 576) {
      return {
        count: Math.max(26, Math.min(42, Math.round(area / 4800))),
        linkDist: 95,
        speed: 0.44,
        minRadius: 1.1,
        maxRadius: 2.2,
        dotAlpha: 0.65,
        lineAlpha: 0.22,
        glow: 6
      };
    }
    if (w < 992) {
      return {
        count: Math.max(45, Math.min(78, Math.round(area / 5800))),
        linkDist: 120,
        speed: 0.68,
        minRadius: 1.3,
        maxRadius: 2.7,
        dotAlpha: 0.75,
        lineAlpha: 0.28,
        glow: 8
      };
    }
    return {
      count: Math.max(95, Math.min(145, Math.round(area / 6800))),
      linkDist: 145,
      speed: 1.15,
      minRadius: 1.5,
      maxRadius: 3.2,
      dotAlpha: 0.85,
      lineAlpha: 0.38,
      glow: 11
    };
  }

  function createParticle() {
    var angle = Math.random() * Math.PI * 2;
    var magnitude = (0.35 + Math.random() * 0.65) * (cfg.speed * 0.5);
    return {
      x: Math.random() * cssWidth,
      y: Math.random() * cssHeight,
      vx: Math.cos(angle) * magnitude,
      vy: Math.sin(angle) * magnitude,
      r: Math.random() * (cfg.maxRadius - cfg.minRadius) + cfg.minRadius
    };
  }

  function seedParticles() {
    particles = [];
    for (var i = 0; i < cfg.count; i++) {
      particles.push(createParticle());
    }
  }

  function syncCanvasSize(forceReseed) {
    var nextW = (wrap && wrap.clientWidth) || document.documentElement.clientWidth;
    var nextH = (wrap && wrap.clientHeight) || window.innerHeight;
    if (!nextW || !nextH) return;

    var prevW = cssWidth;
    var prevCount = cfg.count || 0;

    cssWidth = nextW;
    cssHeight = nextH;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cfg = getConfig(cssWidth, cssHeight);
    linkDistSq = cfg.linkDist * cfg.linkDist;

    // Avoid teleporting particles when mobile browser toolbars show/hide on scroll
    if (
      forceReseed ||
      particles.length === 0 ||
      Math.abs(cssWidth - prevW) > 48 ||
      Math.abs(cfg.count - prevCount) > 12
    ) {
      seedParticles();
    } else {
      for (var i = 0; i < particles.length; i++) {
        if (particles[i].x > cssWidth) particles[i].x = Math.random() * cssWidth;
        if (particles[i].y > cssHeight) particles[i].y = Math.random() * cssHeight;
      }
    }
  }

  function renderFrame(dt, animate) {
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    // ── background gradient ──
    var g = ctx.createLinearGradient(0, 0, cssWidth, cssHeight);
    g.addColorStop(0, "#001a3a");
    g.addColorStop(0.5, "#002055");
    g.addColorStop(1, "#0a2a60");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // ── update + draw particles ──
    ctx.fillStyle = "rgba(255,255,255," + cfg.dotAlpha + ")";
    ctx.shadowBlur = cfg.glow;
    ctx.shadowColor = "#4dc9f6";

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (animate) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 0) {
          p.x = 0;
          p.vx *= -1;
        } else if (p.x > cssWidth) {
          p.x = cssWidth;
          p.vx *= -1;
        }
        if (p.y < 0) {
          p.y = 0;
          p.vy *= -1;
        } else if (p.y > cssHeight) {
          p.y = cssHeight;
          p.vy *= -1;
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.lineWidth = 0.75;

    // ── connecting lines with distance-based fade ──
    for (var a = 0; a < particles.length; a++) {
      for (var b = a + 1; b < particles.length; b++) {
        var dx = particles[a].x - particles[b].x;
        var dy = particles[a].y - particles[b].y;
        var d2 = dx * dx + dy * dy;
        if (d2 < linkDistSq) {
          var alpha = (1 - d2 / linkDistSq) * cfg.lineAlpha;
          ctx.beginPath();
          ctx.moveTo(particles[a].x, particles[a].y);
          ctx.lineTo(particles[b].x, particles[b].y);
          ctx.strokeStyle = "rgba(255,255,255," + alpha.toFixed(3) + ")";
          ctx.stroke();
        }
      }
    }
  }

  function loop(now) {
    var reduced = reduceMotionQuery && reduceMotionQuery.matches;
    if (reduced) {
      renderFrame(0, false);
      rafId = null;
      return;
    }

    var dt = lastTime ? Math.min((now - lastTime) / 16.667, 2.5) : 1;
    lastTime = now;

    if (!document.hidden) {
      renderFrame(dt, true);
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (rafId) cancelAnimationFrame(rafId);
    lastTime = 0;
    if (reduceMotionQuery && reduceMotionQuery.matches) {
      renderFrame(0, false);
      rafId = null;
    } else {
      rafId = requestAnimationFrame(loop);
    }
  }

  syncCanvasSize(true);
  start();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      syncCanvasSize(false);
      if (reduceMotionQuery && reduceMotionQuery.matches) {
        renderFrame(0, false);
      }
    }, 120);
  });

  if (typeof ResizeObserver !== "undefined" && wrap) {
    var ro = new ResizeObserver(function () {
      syncCanvasSize(false);
    });
    ro.observe(wrap);
  }

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      lastTime = 0;
    }
  });

  if (reduceMotionQuery && reduceMotionQuery.addEventListener) {
    reduceMotionQuery.addEventListener("change", start);
  }
})();

// ---- 2. Counter animation ----
document.addEventListener("DOMContentLoaded", function () {
  var counters = document.querySelectorAll(".count");
  counters.forEach(function (el) {
    var target = +el.getAttribute("data-target");
    var start = 0;
    var duration = 2000;
    (function step() {
      var progress = Math.min(start / duration, 1);
      el.textContent = Math.floor(progress * target).toLocaleString();
      if (progress < 1) {
        start += 16;
        requestAnimationFrame(step);
      } else {
        el.textContent = target.toLocaleString();
      }
    })();
  });
});

// ---- 3. Smooth mouse parallax (lerp) for circle images ----
(function () {
  var tx = 0, ty = 0, cx = 0, cy = 0;
  var ease = 0.06;
  var big, small, top2;
  var active = false;

  document.addEventListener("mousemove", function (e) {
    tx = window.innerWidth / 2 - e.clientX;
    ty = window.innerHeight / 2 - e.clientY;
    if (!active) {
      big   = document.querySelector(".circle-big-wrap");
      small = document.querySelector(".circle-small-wrap");
      top2  = document.querySelector(".circle-top-wrap");
      if (big || small || top2) { active = true; tick(); }
    }
  });

  function tick() {
    cx += (tx - cx) * ease;
    cy += (ty - cy) * ease;
    if (big)   big.style.transform   = "translate(" + (cx / 80) + "px," + (cy / 80) + "px)";
    if (small) small.style.transform = "translate(" + (cx / 45) + "px," + (cy / 45) + "px)";
    if (top2)  top2.style.transform  = "translate(" + (cx / 60) + "px," + (cy / 60) + "px)";
    requestAnimationFrame(tick);
  }
})();

// ---- 4. Scroll-to-top button ----
(function () {
  function init() {
    var btn = document.getElementById("scrollToTopBtn");
    if (!btn) return;
    window.addEventListener("scroll", function () {
      if (window.pageYOffset > 300) btn.classList.add("visible");
      else btn.classList.remove("visible");
    });
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

// ---- 5. Custom category dropdown (styles applied via JS to guarantee override) ----
(function () {
  var wrapper = document.getElementById("heroCatDropdown");
  var trigger = document.getElementById("catTriggerBtn");
  var menu    = document.getElementById("catMenu");
  if (!wrapper || !trigger || !menu) return;

  var label = trigger.querySelector(".cat-label");
  var items = menu.querySelectorAll(".cat-menu-item");
  var isOpen = false;

  // ── Apply inline styles to the dropdown panel ──
  function styleMenu() {
    var s = menu.style;
    s.position = "absolute";
    s.top = "calc(100% + 10px)";
    s.left = "-12px";
    s.minWidth = "230px";
    s.background = "#0a1a3c";
    s.border = "1px solid rgba(25,194,255,0.25)";
    s.borderRadius = "14px";
    s.padding = "10px 0";
    s.zIndex = "99999";
    s.boxShadow = "0 16px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(25,194,255,0.08)";
    s.listStyle = "none";
    s.margin = "0";
    s.transition = "opacity 0.22s ease, transform 0.22s ease";
    // start hidden
    s.opacity = "0";
    s.visibility = "hidden";
    s.transform = "translateY(-6px)";
    s.pointerEvents = "none";
  }

  // ── Apply inline styles to each menu item ──
  function styleItem(el, active) {
    var s = el.style;
    s.display = "flex";
    s.alignItems = "center";
    s.gap = "12px";
    s.padding = "11px 20px";
    s.margin = "0";
    s.color = active ? "#ffffff" : "rgba(255,255,255,0.72)";
    s.fontSize = "13.5px";
    s.fontWeight = active ? "600" : "400";
    s.cursor = "pointer";
    s.background = active ? "rgba(25,194,255,0.1)" : "transparent";
    s.border = "none";
    s.borderLeft = active ? "3px solid #19c2ff" : "3px solid transparent";
    s.textDecoration = "none";
    s.lineHeight = "1.4";
    s.transition = "all 0.18s ease";
    s.boxSizing = "border-box";

    // style the icon inside
    var icon = el.querySelector("i");
    if (icon) {
      icon.style.fontSize = "14px";
      icon.style.width = "20px";
      icon.style.textAlign = "center";
      icon.style.color = active ? "#19c2ff" : "rgba(255,255,255,0.38)";
      icon.style.transition = "color 0.18s ease";
    }
  }

  // ── Initial styling ──
  styleMenu();
  items.forEach(function (el) {
    styleItem(el, el.classList.contains("active"));
  });

  // ── Hover effects ──
  items.forEach(function (el) {
    el.addEventListener("mouseenter", function () {
      el.style.background = "rgba(25,194,255,0.14)";
      el.style.color = "#ffffff";
      el.style.paddingLeft = "25px";
      var icon = el.querySelector("i");
      if (icon) icon.style.color = "#19c2ff";
    });
    el.addEventListener("mouseleave", function () {
      var active = el.classList.contains("active");
      styleItem(el, active);
    });
  });

  // ── Show / hide ──
  function openMenu() {
    isOpen = true;
    wrapper.classList.add("open");
    menu.style.opacity = "1";
    menu.style.visibility = "visible";
    menu.style.transform = "translateY(0)";
    menu.style.pointerEvents = "auto";
  }

  function closeMenu() {
    isOpen = false;
    wrapper.classList.remove("open");
    menu.style.opacity = "0";
    menu.style.visibility = "hidden";
    menu.style.transform = "translateY(-6px)";
    menu.style.pointerEvents = "none";
  }

  // ── Toggle on trigger click ──
  trigger.addEventListener("click", function (e) {
    e.stopPropagation();
    if (isOpen) closeMenu();
    else openMenu();
  });

  // ── Select item ──
  items.forEach(function (item) {
    item.addEventListener("click", function () {
      items.forEach(function (el) {
        el.classList.remove("active");
        styleItem(el, false);
      });
      item.classList.add("active");
      styleItem(item, true);
      label.textContent = item.querySelector("span").textContent;
      closeMenu();
    });
  });

  // ── Close on outside click ──
  document.addEventListener("click", function (e) {
    if (!wrapper.contains(e.target)) closeMenu();
  });

  // ── Close on Escape ──
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });
})();

// ---- 6. Site-wide search engine ----
(function () {
  var input = document.getElementById("hero-search-input");
  var panel = document.getElementById("searchResults");
  var searchBtn = document.getElementById("hero-search-btn");
  if (!input || !panel) return;

  // ── Searchable content index ──
  var DATA = [
    // Products
    {t:"product",name:"Pantoprazole & Domperidone Capsules",desc:"GERD, acid reflux, heartburn, peptic ulcers",url:"products.html",cat:"capsules"},
    {t:"product",name:"Amlodipine & Atenolol Tablets",desc:"Hypertension and angina pectoris management",url:"products.html",cat:"tablets"},
    {t:"product",name:"Metformin & Glipizide Tablets",desc:"Diabetes management, blood glucose control",url:"products.html",cat:"tablets"},
    {t:"product",name:"Ibuprofen & Paracetamol Combination",desc:"Pain relief and fever reduction",url:"products.html",cat:"tablets"},
    {t:"product",name:"Ciprofloxacin 500mg Tablets",desc:"Broad-spectrum antibiotic, urinary tract infections",url:"products.html",cat:"tablets"},
    {t:"product",name:"Omeprazole & Domperidone",desc:"Acid suppression, peptic ulcer prevention",url:"products.html",cat:"capsules"},
    {t:"product",name:"Atorvastatin 20mg Tablets",desc:"Cholesterol management, cardiovascular prevention",url:"products.html",cat:"tablets"},
    {t:"product",name:"Fexofenadine & Pseudoephedrine",desc:"Allergy relief, nasal congestion treatment",url:"products.html",cat:"tablets"},
    {t:"product",name:"Cetirizine 10mg Tablets",desc:"Antihistamine, allergic rhinitis, urticaria",url:"products.html",cat:"tablets"},
    {t:"product",name:"Ranitidine 150mg Tablets",desc:"H2-receptor antagonist, acid reflux, ulcer prevention",url:"products.html",cat:"tablets"},
    {t:"product",name:"Lisinopril 10mg Tablets",desc:"ACE inhibitor, hypertension, heart failure",url:"products.html",cat:"tablets"},
    {t:"product",name:"Sertraline 50mg Tablets",desc:"SSRI antidepressant, depression, anxiety",url:"products.html",cat:"tablets"},
    {t:"product",name:"Levocetirizine 5mg Tablets",desc:"Next-generation antihistamine, allergic conditions",url:"products.html",cat:"tablets"},
    {t:"product",name:"Azithromycin 500mg Tablets",desc:"Macrolide antibiotic, respiratory infections",url:"products.html",cat:"tablets"},
    {t:"product",name:"Aspirin 75mg Tablets",desc:"Antiplatelet, cardiovascular disease prevention",url:"products.html",cat:"tablets"},
    // Blogs
    {t:"blog",name:"Deviation Management in Pharmacovigilance",desc:"Ensuring safety and regulatory compliance in drug monitoring",url:"Single Blog.html",cat:""},
    {t:"blog",name:"The Real Impact of Monitoring Drug Safety on Public Health",desc:"Medicines risk, clinical trials, post-market surveillance",url:"Single Blog 2.html",cat:""},
    // Pages
    {t:"page",name:"About Us",desc:"London-origin pharmaceutical company, global healthcare solutions",url:"about-us.html",cat:""},
    {t:"page",name:"Therapeutic Areas",desc:"Cardiology, Diabetology, Neurology, Orthopedics, Gastroenterology, Dermatology",url:"therapeutic-areas.html",cat:""},
    {t:"page",name:"Our Research & Innovation",desc:"Pharmaceutical research, drug development, innovation",url:"user-research.html",cat:""},
    {t:"page",name:"Products Catalogue",desc:"Explore all Teskoq pharmaceutical products",url:"products.html",cat:""},
    {t:"page",name:"Quality Presence",desc:"GMP, WHO standards, quality assurance, global manufacturing",url:"quality-presence.html",cat:""},
    {t:"page",name:"Blog & News",desc:"Latest articles, insights, company news",url:"news.html",cat:""},
    {t:"page",name:"Contact Us",desc:"Get in touch, Chandigarh India, support",url:"contact.html",cat:""},
    // Therapeutic areas
    {t:"therapeutic",name:"Cardiology",desc:"Heart disease, hypertension, cardiovascular care",url:"therapeutic-areas.html",cat:""},
    {t:"therapeutic",name:"Diabetology",desc:"Diabetes management, insulin, blood sugar control",url:"therapeutic-areas.html",cat:""},
    {t:"therapeutic",name:"Neurology",desc:"Brain, nervous system, neurological disorders",url:"therapeutic-areas.html",cat:""},
    {t:"therapeutic",name:"Orthopedics",desc:"Bones, joints, musculoskeletal health",url:"therapeutic-areas.html",cat:""},
    {t:"therapeutic",name:"Gastroenterology",desc:"Digestive system, stomach, liver health",url:"therapeutic-areas.html",cat:""},
    {t:"therapeutic",name:"Dermatology",desc:"Skin care, skin disorders, dermal health",url:"therapeutic-areas.html",cat:""}
  ];

  var ICONS = {
    product: "fas fa-pills",
    blog: "fas fa-newspaper",
    page: "fas fa-file-alt",
    therapeutic: "fas fa-heartbeat"
  };

  var BADGES = {
    product: "Product",
    blog: "Blog",
    page: "Page",
    therapeutic: "Therapeutic Area"
  };

  var debounceTimer;

  // ── Style the results panel ──
  function stylePanel() {
    var s = panel.style;
    s.position = "absolute";
    s.top = "calc(100% + 6px)";
    s.left = "0";
    s.right = "0";
    s.maxHeight = "340px";
    s.overflowY = "auto";
    s.background = "#0a1a3c";
    s.border = "1px solid rgba(25,194,255,0.2)";
    s.borderRadius = "16px";
    s.padding = "0";
    s.zIndex = "99999";
    s.boxShadow = "0 16px 48px rgba(0,0,0,0.55)";
    s.display = "none";
    s.margin = "0";
  }
  stylePanel();

  // ── Get selected category ──
  function getSelectedCat() {
    var label = document.querySelector("#catTriggerBtn .cat-label");
    if (!label) return "";
    var text = label.textContent.trim().toLowerCase();
    if (text === "all categories") return "";
    return text;
  }

  // ── Escape HTML to prevent XSS ──
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ── Highlight matching text ──
  function highlight(text, query) {
    if (!query) return escapeHtml(text);
    var re = new RegExp("(" + query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
    return escapeHtml(text).replace(re, '<span style="color:#19c2ff;font-weight:700">$1</span>');
  }

  // ── Search and render ──
  function doSearch() {
    var q = input.value.trim().toLowerCase();
    if (q.length < 2) { panel.style.display = "none"; return; }

    var cat = getSelectedCat();
    var results = DATA.filter(function (item) {
      var matchText = (item.name + " " + item.desc).toLowerCase().indexOf(q) !== -1;
      var matchCat = !cat || item.cat === cat || item.t !== "product";
      if (cat && item.t !== "product") {
        // When category filter is set, only show products of that category
        return false;
      }
      return matchText && matchCat;
    });

    // If "All Categories", show everything matching
    if (!cat) {
      results = DATA.filter(function (item) {
        return (item.name + " " + item.desc).toLowerCase().indexOf(q) !== -1;
      });
    }

    if (results.length === 0) {
      panel.innerHTML = '<div style="padding:20px 24px;color:rgba(255,255,255,0.5);font-size:13.5px;text-align:center;">' +
        '<i class="fas fa-search" style="font-size:20px;display:block;margin-bottom:8px;opacity:0.3"></i>' +
        'No results found for "<span style="color:#fff">' + escapeHtml(q) + '</span>"</div>';
      panel.style.display = "block";
      return;
    }

    var html = "";
    results.slice(0, 8).forEach(function (item) {
      html += '<a href="' + item.url + '" style="' +
        "display:flex;align-items:center;gap:14px;padding:12px 20px;" +
        "color:rgba(255,255,255,0.8);text-decoration:none;font-size:13.5px;" +
        "border-bottom:1px solid rgba(255,255,255,0.06);" +
        "transition:background 0.15s ease,padding-left 0.15s ease;" +
        '"' +
        ' onmouseenter="this.style.background=\'rgba(25,194,255,0.1)\';this.style.paddingLeft=\'26px\'"' +
        ' onmouseleave="this.style.background=\'transparent\';this.style.paddingLeft=\'20px\'"' +
        ">" +
        '<i class="' + ICONS[item.t] + '" style="font-size:16px;width:22px;text-align:center;color:rgba(255,255,255,0.3);flex-shrink:0"></i>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + highlight(item.name, q) + '</div>' +
          '<div style="font-size:12px;color:rgba(255,255,255,0.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">' + highlight(item.desc, q) + '</div>' +
        '</div>' +
        '<span style="font-size:10px;padding:3px 8px;border-radius:20px;background:rgba(25,194,255,0.12);color:#19c2ff;font-weight:600;white-space:nowrap;flex-shrink:0">' + BADGES[item.t] + '</span>' +
        "</a>";
    });

    if (results.length > 8) {
      html += '<div style="padding:10px 20px;text-align:center;font-size:12px;color:rgba(255,255,255,0.4)">Showing 8 of ' + results.length + ' results</div>';
    }

    panel.innerHTML = html;
    panel.style.display = "block";
  }

  // ── Event listeners ──
  input.addEventListener("input", function () {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(doSearch, 200);
  });

  input.addEventListener("focus", function () {
    if (input.value.trim().length >= 2) doSearch();
  });

  if (searchBtn) {
    searchBtn.addEventListener("click", function (e) {
      e.preventDefault();
      doSearch();
    });
  }

  // close on outside click
  document.addEventListener("click", function (e) {
    var form = input.closest("form");
    if (form && !form.contains(e.target)) {
      panel.style.display = "none";
    }
  });

  // close on Escape
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") panel.style.display = "none";
  });
})();
