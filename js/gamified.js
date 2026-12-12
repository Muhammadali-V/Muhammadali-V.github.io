(function () {
  var consoleRoot = document.querySelector("[data-console]");
  if (!consoleRoot) return;

  var list = consoleRoot.querySelector("[data-console-modules]");
  var readout = consoleRoot.querySelector("[data-console-readout]");
  var status = consoleRoot.querySelector("[data-console-status]");
  var indexEl = consoleRoot.querySelector("[data-console-index]");
  var meter = consoleRoot.querySelector("[data-console-meter]");

  var modules = [
    {
      code: "ID-01",
      title: "Identity",
      status: "Nominal",
      facts: [
        ["Operator", "Muhammadali Valiyev"],
        ["Program", "SITE 1101 · Principles of Information Systems"],
        ["Term", "Fall 2026"],
        ["Channel", "Personal portfolio"]
      ]
    },
    {
      code: "ED-02",
      title: "Academics",
      status: "Standby",
      facts: [
        ["Record", "Academic history is staged for the next content pass"],
        ["Focus", "Information systems fundamentals"],
        ["Surface", "This console is the resume reader"]
      ]
    },
    {
      code: "SK-03",
      title: "Capabilities",
      status: "Standby",
      facts: [
        ["Stack", "HTML5, CSS3, and vanilla JavaScript"],
        ["Practice", "Modular pages prepared for GitHub Pages"],
        ["Record", "Skill detail is staged for the next content pass"]
      ]
    },
    {
      code: "LOG-04",
      title: "Signal log",
      status: "Nominal",
      facts: [
        ["Nav", "Home, About, and Projects share one chrome"],
        ["Theme", "Dark and light states persist in local storage"],
        ["Input", "Select a module or use the arrow keys"]
      ]
    }
  ];

  var active = 0;
  var buttons = [];

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function render() {
    var module = modules[active];
    buttons.forEach(function (button, index) {
      if (index === active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });

    readout.replaceChildren();

    var kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = module.code;

    var title = document.createElement("h2");
    title.textContent = module.title;

    var facts = document.createElement("dl");
    facts.className = "console-facts";
    module.facts.forEach(function (pair) {
      var row = document.createElement("div");
      var term = document.createElement("dt");
      var detail = document.createElement("dd");
      term.textContent = pair[0];
      detail.textContent = pair[1];
      row.append(term, detail);
      facts.append(row);
    });

    var hint = document.createElement("p");
    hint.className = "console-hint";
    hint.textContent = "Arrows step modules · Enter selects";

    readout.append(kicker, title, facts, hint);

    if (status) {
      status.textContent = module.status;
      status.setAttribute("data-state", module.status.toLowerCase() === "nominal" ? "nominal" : "standby");
    }
    if (indexEl) indexEl.textContent = pad(active + 1) + " / " + pad(modules.length);
    if (meter) meter.style.width = ((active + 1) / modules.length) * 100 + "%";
  }

  function select(index) {
    active = (index + modules.length) % modules.length;
    render();
  }

  modules.forEach(function (module, index) {
    var item = document.createElement("li");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "console-module";
    button.setAttribute("aria-controls", "console-readout");

    var code = document.createElement("span");
    code.className = "console-module-code";
    code.textContent = module.code;

    var title = document.createElement("span");
    title.className = "console-module-title";
    title.textContent = module.title;

    button.append(code, title);
    button.addEventListener("click", function () {
      select(index);
    });
    item.append(button);
    list.append(item);
    buttons.push(button);
  });

  consoleRoot.addEventListener("keydown", function (event) {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      select(active + 1);
      buttons[active].focus();
    }
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      select(active - 1);
      buttons[active].focus();
    }
  });

  select(0);
})();
