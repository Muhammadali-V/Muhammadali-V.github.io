(function () {
  var consoleRoot = document.getElementById("telemetry-console");
  if (!consoleRoot) return;

  var modules = [
    {
      code: "ID-01",
      title: "Identity",
      status: "Nominal",
      facts: [
        ["Name", "Muhammadali Valiyev"],
        ["Program", "B.S. Computer Engineering · ADA University"],
        ["Location", "Baku, Azerbaijan"],
        ["Course", "SITE 1101 · Fall 2026"]
      ]
    },
    {
      code: "ED-02",
      title: "Education",
      status: "Nominal",
      facts: [
        ["Current", "First-year Computer Engineering student"],
        ["Completed", "High school, 2026"],
        ["Preparation", "DİM · Digital SAT · IELTS Academic 6.5"]
      ]
    },
    {
      code: "SYS-03",
      title: "Systems",
      status: "Active",
      facts: [
        ["Logic", "Physical NOT, NAND, NOR, and XOR breadboard circuits"],
        ["Robotics", "EV3 line following with color and gyro sensors"],
        ["Control", "Filtered sensor readings, PD steering, and line recovery"],
        ["Practice", "Python study tools and ICPC Azerbaijan contests"]
      ]
    },
    {
      code: "DIR-04",
      title: "Direction",
      status: "Nominal",
      facts: [
        ["Goal", "Pursue a Master's degree in Aerospace Engineering"],
        ["Discipline", "Judo, karate, and kickboxing"],
        ["Approach", "Test carefully, debug patiently, and keep iterating"]
      ]
    }
  ];

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  consoleRoot.className = "console";
  consoleRoot.setAttribute("data-console", "");
  consoleRoot.setAttribute("aria-labelledby", "console-title");

  var bar = element("div", "console-bar");
  bar.append(element("span", "", "Resume.sys"));
  var status = element("span", "console-status", "Standby");
  bar.append(status);

  var heading = element("h2", "sr-only", "Interactive resume");
  heading.id = "console-title";

  var body = element("div", "console-body");
  var list = element("ol", "console-modules");
  var readout = element("div", "console-readout");
  readout.id = "console-readout";
  readout.setAttribute("aria-live", "polite");
  body.append(list, readout);

  var meterRow = element("div", "console-meter");
  var index = element("span", "", "01 / 04");
  var meter = element("div", "meter");
  meter.setAttribute("aria-hidden", "true");
  meter.append(element("span", ""));
  meterRow.append(index, meter);

  consoleRoot.append(bar, heading, body, meterRow);

  var meterFill = meter.firstElementChild;
  var active = 0;
  var buttons = [];

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function render() {
    var module = modules[active];
    buttons.forEach(function (button, buttonIndex) {
      if (buttonIndex === active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });

    readout.replaceChildren();
    readout.append(element("p", "kicker", module.code));
    readout.append(element("h2", "", module.title));

    var facts = element("dl", "console-facts");
    module.facts.forEach(function (fact) {
      var row = element("div", "");
      row.append(element("dt", "", fact[0]), element("dd", "", fact[1]));
      facts.append(row);
    });
    readout.append(facts, element("p", "console-hint", "Arrows step modules · Enter selects"));

    status.textContent = module.status;
    status.setAttribute("data-state", module.status.toLowerCase() === "nominal" ? "nominal" : "active");
    index.textContent = pad(active + 1) + " / " + pad(modules.length);
    meterFill.style.width = ((active + 1) / modules.length) * 100 + "%";
  }

  function select(indexToSelect) {
    active = (indexToSelect + modules.length) % modules.length;
    render();
  }

  modules.forEach(function (module, moduleIndex) {
    var item = element("li", "");
    var button = element("button", "console-module");
    button.type = "button";
    button.setAttribute("aria-controls", "console-readout");

    button.append(
      element("span", "console-module-code", module.code),
      element("span", "console-module-title", module.title)
    );
    button.addEventListener("click", function () {
      select(moduleIndex);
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
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      select(active - 1);
      buttons[active].focus();
    }
  });

  select(0);
})();
