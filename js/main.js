(function () {
  var root = document.documentElement;
  var toggle = document.querySelector("[data-theme-toggle]");
  var menuButton = document.querySelector("[data-nav-toggle]");
  var panel = document.querySelector("[data-nav-panel]");

  function currentTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function syncThemeButton(theme) {
    if (!toggle) return;
    var isLight = theme === "light";
    toggle.setAttribute("aria-pressed", String(isLight));
    toggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    var label = toggle.querySelector("[data-theme-label]");
    if (label) label.textContent = isLight ? "Light" : "Dark";
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", isLight ? "#F4F7FB" : "#0B0F17");
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch (error) {
      /* Storage can be blocked; the toggle still updates this view. */
    }
    syncThemeButton(theme);
  }

  syncThemeButton(currentTheme());

  if (toggle) {
    toggle.addEventListener("click", function () {
      applyTheme(currentTheme() === "light" ? "dark" : "light");
    });
  }

  var page = location.pathname.split("/").pop();
  if (!page) page = "index.html";
  document.querySelectorAll("[data-nav]").forEach(function (link) {
    var href = link.getAttribute("href");
    if (href === page) link.setAttribute("aria-current", "page");
  });

  function setMenu(open) {
    if (!menuButton || !panel) return;
    menuButton.setAttribute("aria-expanded", String(open));
    panel.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    var menuLabel = menuButton.querySelector(".sr-only");
    if (menuLabel) menuLabel.textContent = open ? "Close menu" : "Open menu";
  }

  if (menuButton && panel) {
    menuButton.addEventListener("click", function () {
      setMenu(menuButton.getAttribute("aria-expanded") !== "true");
    });

    panel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMenu(false);
    });
  }

  var animated = document.querySelectorAll("[data-animate]");
  if (!animated.length) return;

  if (!("IntersectionObserver" in window)) {
    animated.forEach(function (node) {
      node.classList.add("is-visible");
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
  );

  animated.forEach(function (node) {
    observer.observe(node);
  });
})();
