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

  document.querySelectorAll("[data-gallery]").forEach(function (gallery) {
    var preview = gallery.querySelector("[data-gallery-preview]");
    var caption = gallery.querySelector("[data-gallery-caption]");
    var status = gallery.querySelector("[data-gallery-status]");
    var thumbnails = gallery.querySelectorAll("[data-gallery-src]");

    thumbnails.forEach(function (thumbnail) {
      thumbnail.addEventListener("click", function () {
        var source = thumbnail.getAttribute("data-gallery-src");
        if (preview.getAttribute("src") === source) return;

        thumbnails.forEach(function (button) {
          button.setAttribute("aria-pressed", String(button === thumbnail));
        });

        preview.classList.add("is-changing");
        preview.onload = function () {
          preview.classList.remove("is-changing");
          status.hidden = true;
          status.textContent = "";
        };
        preview.onerror = function () {
          preview.classList.remove("is-changing");
          status.textContent = "Could not load photo: " + thumbnail.querySelector("span").textContent + ".";
          status.hidden = false;
        };

        preview.alt = thumbnail.getAttribute("data-gallery-alt");
        caption.textContent = thumbnail.querySelector("span").textContent;
        preview.setAttribute("src", source);
      });
    });
  });

  document.querySelectorAll("[data-code-showcase]").forEach(function (showcase) {
    var sourceElement = showcase.querySelector("[data-code-source]");
    var codeOutput = showcase.querySelector("[data-code-output]");
    var viewport = showcase.querySelector("[data-code-viewport]");
    var expandButton = showcase.querySelector("[data-code-expand]");
    var spotlightButtons = showcase.querySelectorAll("[data-code-spotlight]");

    if (!sourceElement || !codeOutput || !viewport || !expandButton || !spotlightButtons.length) {
      console.error("Could not initialize EV3 code showcase: required markup is missing.");
      return;
    }

    var source = sourceElement.textContent;
    var sourceLines = source.split("\n");
    if (sourceLines.length !== 117) {
      console.error("EV3 code showcase should contain exactly 117 lines; found " + sourceLines.length + ".");
    }

    var keywordNames = new Set(["let", "const", "function", "if", "while", "return", "void", "number", "true", "false"]);
    var apiNames = new Set(["motors", "sensors", "brick", "control", "forever"]);
    var constantNames = new Set(["TARGET_EDGE", "KP", "KD", "MAX_SPEED", "MIN_SPEED", "LOST_THRESHOLD"]);
    var tokenPattern = /\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[A-Za-z_$][\w$]*\b|\b\d+(?:\.\d+)?\b/g;

    function appendToken(lineElement, token) {
      var tokenClass = "";
      if (token.indexOf("//") === 0) {
        tokenClass = "token-comment";
      } else if (token.charAt(0) === "\"" || token.charAt(0) === "'") {
        tokenClass = "token-string";
      } else if (/^\d/.test(token)) {
        tokenClass = "token-number";
      } else if (constantNames.has(token)) {
        tokenClass = "token-constant";
      } else if (apiNames.has(token)) {
        tokenClass = "token-api";
      } else if (keywordNames.has(token)) {
        tokenClass = "token-keyword";
      }

      if (!tokenClass) {
        lineElement.appendChild(document.createTextNode(token));
        return;
      }

      var span = document.createElement("span");
      span.className = tokenClass;
      span.textContent = token;
      lineElement.appendChild(span);
    }

    function appendHighlightedLine(lineElement, text) {
      var cursor = 0;
      var match;
      tokenPattern.lastIndex = 0;
      while ((match = tokenPattern.exec(text))) {
        if (match.index > cursor) {
          lineElement.appendChild(document.createTextNode(text.slice(cursor, match.index)));
        }
        appendToken(lineElement, match[0]);
        cursor = tokenPattern.lastIndex;
      }
      if (cursor < text.length) {
        lineElement.appendChild(document.createTextNode(text.slice(cursor)));
      } else if (!text.length) {
        lineElement.appendChild(document.createTextNode(" "));
      }
    }

    var codeLines = sourceLines.map(function (text, index) {
      var row = document.createElement("span");
      row.className = "ev3-code-line";
      row.setAttribute("data-code-line", String(index + 1));

      var number = document.createElement("span");
      number.className = "ev3-line-number";
      number.setAttribute("aria-hidden", "true");
      number.textContent = String(index + 1);
      row.appendChild(number);

      var line = document.createElement("span");
      line.className = "ev3-line-text";
      appendHighlightedLine(line, text);
      row.appendChild(line);
      codeOutput.appendChild(row);
      return row;
    });

    function spotlightRange(button) {
      spotlightButtons.forEach(function (item) {
        item.setAttribute("aria-pressed", String(item === button));
      });

      var start = Number(button.getAttribute("data-code-start")) || 0;
      var end = Number(button.getAttribute("data-code-end")) || 0;
      codeLines.forEach(function (line, index) {
        var active = start > 0 && index + 1 >= start && index + 1 <= end;
        line.classList.toggle("is-highlighted", active);
        line.classList.toggle("is-dimmed", start > 0 && !active);
      });

      if (start > 0) {
        var targetLine = codeLines[start - 1];
        if (showcase.classList.contains("is-expanded")) {
          targetLine.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          var targetTop = targetLine.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;
          viewport.scrollTo({ top: Math.max(0, targetTop - 8), behavior: "smooth" });
        }
      } else if (showcase.classList.contains("is-expanded")) {
        viewport.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        viewport.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

    spotlightButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        spotlightRange(button);
      });
    });

    expandButton.addEventListener("click", function () {
      var expanded = expandButton.getAttribute("aria-expanded") !== "true";
      showcase.classList.toggle("is-expanded", expanded);
      expandButton.setAttribute("aria-expanded", String(expanded));
      expandButton.textContent = expanded ? "Collapse" : "Expand";
    });
  });

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();

    try {
      if (!document.execCommand("copy")) {
        throw new Error("The browser did not allow copying to the clipboard.");
      }
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    } finally {
      field.remove();
    }
  }

  document.querySelectorAll("[data-copy-code]").forEach(function (button) {
    var resetLabelTimer = 0;
    button.addEventListener("click", function () {
      var viewer = button.closest(".code-viewer");
      var source = viewer && viewer.querySelector("[data-code-source]");
      var code = viewer && viewer.querySelector("[data-code-output]");
      var status = viewer && viewer.querySelector("[data-copy-status]");
      var text = source ? source.textContent : code ? code.textContent : "";
      if (!viewer || !text || !status) {
        console.error("Could not copy the code sample: required markup is missing.");
        return;
      }

      var defaultLabel = button.getAttribute("data-copy-label") || button.textContent;
      if (resetLabelTimer) window.clearTimeout(resetLabelTimer);
      button.disabled = true;
      button.textContent = "Copying…";
      copyText(text).then(function () {
        button.textContent = "Copied!";
        status.textContent = "Code copied to clipboard.";
      }).catch(function (error) {
        button.textContent = "Copy failed";
        status.textContent = "Copy failed. Select the code and copy it manually.";
        console.error("Could not copy the code sample.", error);
      }).then(function () {
        button.disabled = false;
        resetLabelTimer = window.setTimeout(function () {
          button.textContent = defaultLabel;
          resetLabelTimer = 0;
        }, 2000);
      });
    });
  });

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
