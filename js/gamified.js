(function () {
  var consoleRoot = document.getElementById("telemetry-console");
  if (!consoleRoot) return;

  var moduleIds = ["logic", "robotics", "algorithm", "trajectory"];
  var completed = {};
  var progressBar = consoleRoot.querySelector(".telemetry-progress");
  var progressFill = consoleRoot.querySelector("[data-progress-fill]");
  var progressLabel = consoleRoot.querySelector("[data-progress-label]");
  var clearance = consoleRoot.querySelector("[data-clearance]");
  var dossier = consoleRoot.querySelector("[data-dossier]");

  function setComplete(moduleId) {
    if (completed[moduleId]) return;
    completed[moduleId] = true;

    var module = consoleRoot.querySelector('[data-module="' + moduleId + '"]');
    var status = module.querySelector("[data-module-status]");
    var record = module.querySelector('[data-module-record="' + moduleId + '"]');
    module.classList.add("is-calibrated");
    module.setAttribute("data-calibrated", "true");
    status.textContent = "Calibrated";
    status.setAttribute("data-state", "complete");
    if (record) record.hidden = false;
    updateProgress();
  }

  function updateProgress() {
    var count = moduleIds.filter(function (moduleId) {
      return completed[moduleId];
    }).length;
    var percentage = Math.round((count / moduleIds.length) * 100);

    progressBar.setAttribute("aria-valuenow", String(percentage));
    progressFill.style.width = percentage + "%";
    progressLabel.textContent = percentage + "%";

    if (percentage === 100) {
      clearance.textContent = "Mission Ready";
      clearance.setAttribute("data-rank", "mission-ready");
      dossier.hidden = false;
    } else if (percentage >= 50) {
      clearance.textContent = "Systems Builder";
      clearance.setAttribute("data-rank", "systems-builder");
      dossier.hidden = true;
    } else {
      clearance.textContent = "Trainee";
      clearance.setAttribute("data-rank", "trainee");
      dossier.hidden = true;
    }
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  var inputs = {
    a: consoleRoot.querySelector('[data-input="a"]'),
    b: consoleRoot.querySelector('[data-input="b"]')
  };
  var activeGate = "xor";
  var logicLed = consoleRoot.querySelector("[data-logic-led]");
  var truthCases = [
    { a: 0, b: 0, xor: 0, nand: 1 },
    { a: 0, b: 1, xor: 1, nand: 1 },
    { a: 1, b: 0, xor: 1, nand: 1 },
    { a: 1, b: 1, xor: 0, nand: 0 }
  ];

  function renderLogic() {
    var a = inputs.a.getAttribute("aria-checked") === "true" ? 1 : 0;
    var b = inputs.b.getAttribute("aria-checked") === "true" ? 1 : 0;
    var xor = a === b ? 0 : 1;
    var nand = a === 1 && b === 1 ? 0 : 1;
    var output = activeGate === "xor" ? xor : nand;

    consoleRoot.querySelector('[data-input-readout="a"]').textContent = String(a);
    consoleRoot.querySelector('[data-input-readout="b"]').textContent = String(b);
    consoleRoot.querySelector("[data-active-gate]").textContent = activeGate.toUpperCase() + " output";
    consoleRoot.querySelector("[data-logic-result]").textContent = String(output);
    consoleRoot.querySelector("[data-led-label]").textContent = output ? "LED ON" : "LED OFF";
    logicLed.classList.toggle("is-lit", output === 1);
    logicLed.setAttribute("aria-label", output ? "Output high; LED on" : "Output low; LED off");

    var rowKey = String(a) + String(b);
    consoleRoot.querySelectorAll("[data-truth-row]").forEach(function (row) {
      row.toggleAttribute("data-current", row.getAttribute("data-truth-row") === rowKey);
    });
  }

  Object.keys(inputs).forEach(function (key) {
    inputs[key].addEventListener("click", function () {
      var isOn = inputs[key].getAttribute("aria-checked") === "true";
      inputs[key].setAttribute("aria-checked", String(!isOn));
      renderLogic();
    });
  });

  consoleRoot.querySelectorAll("[data-gate]").forEach(function (button) {
    button.addEventListener("click", function () {
      activeGate = button.getAttribute("data-gate");
      consoleRoot.querySelectorAll("[data-gate]").forEach(function (gateButton) {
        gateButton.setAttribute("aria-pressed", String(gateButton === button));
      });
      renderLogic();
    });
  });

  consoleRoot.querySelector('[data-complete-module="logic"]').addEventListener("click", function () {
    var valid = truthCases.every(function (testCase) {
      var rowKey = String(testCase.a) + String(testCase.b);
      var row = consoleRoot.querySelector('[data-truth-row="' + rowKey + '"]');
      var displayedXor = Number(row.querySelector('[data-truth="xor-' + rowKey + '"]').textContent);
      var displayedNand = Number(row.querySelector('[data-truth="nand-' + rowKey + '"]').textContent);
      var expectedXor = testCase.a === testCase.b ? 0 : 1;
      var expectedNand = testCase.a === 1 && testCase.b === 1 ? 0 : 1;
      return displayedXor === testCase.xor &&
        displayedNand === testCase.nand &&
        displayedXor === expectedXor &&
        displayedNand === expectedNand;
    });
    if (valid) setComplete("logic");
  });
  renderLogic();

  var fractionSlider = consoleRoot.querySelector("[data-floor-fraction]");
  var filteredFraction = Number(fractionSlider.value);
  var previousFraction = filteredFraction;

  function renderTuner() {
    var fraction = Number(fractionSlider.value);
    var alpha = 0.35;
    filteredFraction = alpha * fraction + (1 - alpha) * filteredFraction;
    var derivative = filteredFraction - previousFraction;
    previousFraction = filteredFraction;

    var correction = Math.round(clamp(42 * filteredFraction + 18 * derivative, -35, 35));
    var baseSpeed = 40;
    var leftSpeed = Math.round(clamp(baseSpeed - correction, 0, 100));
    var rightSpeed = Math.round(clamp(baseSpeed + correction, 0, 100));

    consoleRoot.querySelector("[data-fraction-readout]").textContent = fraction.toFixed(2);
    consoleRoot.querySelector("[data-pd-correction]").textContent = (correction > 0 ? "+" : "") + correction;
    consoleRoot.querySelector("[data-left-speed]").textContent = String(leftSpeed);
    consoleRoot.querySelector("[data-right-speed]").textContent = String(rightSpeed);
    consoleRoot.querySelector("[data-left-bar]").style.width = leftSpeed + "%";
    consoleRoot.querySelector("[data-right-bar]").style.width = rightSpeed + "%";

    var recoveryActive = fraction >= 0.9;
    var warning = consoleRoot.querySelector("[data-recovery-warning]");
    var tuner = consoleRoot.querySelector(".tuner-panel");
    warning.hidden = !recoveryActive;
    tuner.classList.toggle("recovery-active", recoveryActive);
    fractionSlider.setAttribute("aria-valuetext", fraction.toFixed(2) + (recoveryActive ? ", gyro recovery active" : ""));
  }

  fractionSlider.addEventListener("input", renderTuner);
  consoleRoot.querySelector('[data-complete-module="robotics"]').addEventListener("click", function () {
    setComplete("robotics");
  });
  renderTuner();

  var quizButtons = consoleRoot.querySelectorAll("[data-answer]");
  quizButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var correct = button.getAttribute("data-answer") === "1";
      var feedback = consoleRoot.querySelector("[data-quiz-feedback]");
      quizButtons.forEach(function (answer) {
        answer.classList.remove("is-correct", "is-incorrect");
        answer.removeAttribute("aria-pressed");
      });
      button.setAttribute("aria-pressed", "true");
      button.classList.add(correct ? "is-correct" : "is-incorrect");
      feedback.classList.toggle("is-correct", correct);
      feedback.classList.toggle("is-incorrect", !correct);

      if (correct) {
        feedback.textContent = "Correct. XOR is high when the inputs differ; algorithm station calibrated.";
        setComplete("algorithm");
      } else {
        feedback.textContent = "Not quite. XOR is high when its two inputs differ. Try again.";
      }
    });
  });

  var trajectorySlider = consoleRoot.querySelector("[data-trajectory-step]");
  var milestones = [
    {
      label: "MILESTONE 01 // DISCIPLINE",
      description: "Judo, karate, and kickboxing taught me steady practice and persistence—habits I bring to debugging complex systems."
    },
    {
      label: "MILESTONE 02 // CURRENT DEGREE",
      description: "I am working toward a B.S. in Computer Engineering at ADA University in Baku, Azerbaijan."
    },
    {
      label: "MILESTONE 03 // LONG-TERM GOAL",
      description: "My long-term goal is to pursue a Master’s degree in Aerospace Engineering."
    }
  ];

  function renderTrajectory() {
    var index = Number(trajectorySlider.value);
    var milestone = milestones[index];
    consoleRoot.querySelector("[data-trajectory-count]").textContent = (index + 1) + " / " + milestones.length;
    consoleRoot.querySelector("[data-trajectory-label]").textContent = milestone.label;
    consoleRoot.querySelector("[data-trajectory-description]").textContent = milestone.description;
    consoleRoot.querySelector('[data-module="trajectory"] [data-module-status]').textContent =
      completed.trajectory || index === milestones.length - 1
        ? "Trajectory calibrated"
        : "Milestone " + (index + 1) + " of " + milestones.length;

    consoleRoot.querySelectorAll("[data-trajectory-stop]").forEach(function (stop, stopIndex) {
      if (stopIndex === index) stop.setAttribute("aria-current", "step");
      else stop.removeAttribute("aria-current");
    });

    if (index === milestones.length - 1) setComplete("trajectory");
  }

  trajectorySlider.addEventListener("input", renderTrajectory);
  renderTrajectory();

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

  consoleRoot.querySelector("[data-copy-dossier]").addEventListener("click", function (event) {
    var button = event.currentTarget;
    var status = consoleRoot.querySelector("[data-dossier-status]");
    var dossierText = [
      "Muhammadali Valiyev — Verified Engineering Dossier",
      "B.S. Computer Engineering, ADA University · Baku, Azerbaijan",
      "Hardware: NOT, NAND, NOR, and XOR breadboard circuits",
      "Robotics: MakeCode EV3, low-pass filtering, PD control, and gyro line recovery",
      "CS & teaching: ICPC Azerbaijan practice, Python study automation, and Hour of Code outreach",
      "Long-term direction: M.S. Aerospace Engineering"
    ].join("\n");

    button.disabled = true;
    button.textContent = "Copying dossier…";
    copyText(dossierText).then(function () {
      button.textContent = "Dossier copied";
      status.textContent = "Verified Engineering Dossier copied to clipboard.";
    }).catch(function (error) {
      button.textContent = "Copy failed";
      status.textContent = "Copy failed. Select the dossier text and copy it manually.";
      console.error("Could not copy the engineering dossier.", error);
    }).then(function () {
      button.disabled = false;
      window.setTimeout(function () {
        button.textContent = "Copy dossier";
      }, 1800);
    });
  });

  consoleRoot.querySelector("[data-unlock-all]").addEventListener("click", function () {
    inputs.a.setAttribute("aria-checked", "true");
    inputs.b.setAttribute("aria-checked", "false");
    renderLogic();
    fractionSlider.value = "1";
    renderTuner();
    quizButtons.forEach(function (button) {
      button.classList.remove("is-incorrect");
      button.removeAttribute("aria-pressed");
    });
    var correctAnswer = consoleRoot.querySelector('[data-answer="1"]');
    correctAnswer.classList.add("is-correct");
    correctAnswer.setAttribute("aria-pressed", "true");
    var feedback = consoleRoot.querySelector("[data-quiz-feedback]");
    feedback.classList.remove("is-incorrect");
    feedback.classList.add("is-correct");
    feedback.textContent = "Correct. XOR is high when the inputs differ; algorithm station calibrated.";
    trajectorySlider.value = "2";
    renderTrajectory();
    moduleIds.forEach(setComplete);
  });

  updateProgress();
})();
