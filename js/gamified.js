(function () {
  function requiredElement(scope, selector) {
    var element = scope.querySelector(selector);
    if (!element) throw new Error("Missing required game element: " + selector);
    return element;
  }

  function requiredElements(scope, selector) {
    var elements = scope.querySelectorAll(selector);
    if (!elements.length) throw new Error("Missing required game elements: " + selector);
    return elements;
  }

  var root = document.getElementById("telemetry-console");
  if (!root) return;

  var canvas = requiredElement(root, "#space-canvas");
  var context = canvas.getContext("2d");
  var overlay = requiredElement(root, "[data-game-overlay]");
  var overlayKicker = requiredElement(root, "[data-overlay-kicker]");
  var overlayTitle = requiredElement(root, "[data-overlay-title]");
  var overlayCopy = requiredElement(root, "[data-overlay-copy]");
  var overlayStats = requiredElement(root, "[data-overlay-stats]");
  var launchButton = requiredElement(root, "[data-launch-mission]");
  var restartButton = requiredElement(root, "[data-restart-mission]");
  var replayButtons = requiredElements(document, "[data-replay-mission]");
  var accessBanner = requiredElement(root, "[data-access-banner]");
  var gameStatus = requiredElement(root, "[data-game-status]");
  var gateStatus = requiredElement(root, "[data-gate-status]");
  var hullReadout = requiredElement(root, "[data-hull-count]");
  var hullBar = requiredElement(root, ".hull-health");
  var hullFill = requiredElement(root, "[data-hull-fill]");
  var gemReadout = requiredElement(root, "[data-gem-count]");
  var waveReadout = requiredElement(root, "[data-wave-count]");
  var autoFireButton = requiredElement(root, "[data-auto-fire]");
  var graderUnlock = requiredElement(root, "[data-grader-unlock]");
  var controlButtons = requiredElements(root, "[data-control]");
  var resume = requiredElement(document, "[data-resume-lock]");

  if (!context) {
    gameStatus.textContent = "Canvas is unavailable in this browser. Use Grader Quick-Unlock to open the resume.";
    launchButton.disabled = true;
  }

  var width = canvas.width;
  var height = canvas.height;
  var gemGoal = 12;
  var maxHullHP = 100;
  var maxActiveAliens = 10;
  var spawnInterval = 3.5;
  var state = "ready";
  let playerHp = maxHullHP;
  let gemsCollected = 0;
  var waveCount = 0;
  var alienSpawnIndex = 0;
  var aliensDestroyed = 0;
  var missionTime = 0;
  var spawnTimer = 0.45;
  var fireCooldown = 0;
  var animationFrame = 0;
  var lastFrameTime = 0;
  var autoFire = true;
  var keyboard = { up: false, down: false, left: false, right: false, fire: false };
  var touch = { up: false, down: false, left: false, right: false, fire: false };
  var player = { x: width / 2, y: height - 76, radius: 17, speed: 325, invulnerable: 0 };
  var aliens = [];
  var playerLasers = [];
  var enemyLasers = [];
  var gems = [];
  var stars = [];
  var nebulae = [];
  var solarSystems = [];
  var lanes = [120, 252, 384, 516, 648, 780];
  var alienTypes = ["scout", "interceptor", "heavy", "interceptor", "scout", "heavy"];
  var solarPalettes = [
    { sun: "#fbbf24", corona: "rgba(251, 191, 36, 0.16)", gas: "#0e7490", gasLight: "#67e8f9", ring: "#a5f3fc", rock: "#b45309" },
    { sun: "#fb7185", corona: "rgba(244, 63, 94, 0.15)", gas: "#6d28d9", gasLight: "#c4b5fd", ring: "#c4b5fd", rock: "#9a3412" },
    { sun: "#a3e635", corona: "rgba(163, 230, 53, 0.14)", gas: "#0369a1", gasLight: "#7dd3fc", ring: "#6ee7b7", rock: "#854d0e" }
  ];

  for (var starIndex = 0; starIndex < 150; starIndex += 1) {
    var depth = starIndex % 3;
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.45 + depth * 0.5 + Math.random() * 0.45,
      speed: 9 + depth * 17 + Math.random() * 8,
      alpha: 0.22 + depth * 0.18 + Math.random() * 0.18
    });
  }

  for (var nebulaIndex = 0; nebulaIndex < 4; nebulaIndex += 1) {
    nebulae.push({
      x: 80 + Math.random() * (width - 160),
      y: Math.random() * height,
      radius: 95 + Math.random() * 90,
      speed: 5 + Math.random() * 8,
      color: nebulaIndex % 2 === 0 ? "56, 189, 248" : "139, 92, 246",
      alpha: 0.08 + Math.random() * 0.055
    });
  }

  for (var systemIndex = 0; systemIndex < 4; systemIndex += 1) {
    solarSystems.push({
      x: 110 + Math.random() * (width - 220),
      y: -140 + systemIndex * 245,
      speed: 11 + systemIndex * 4,
      scale: 0.54 + (systemIndex % 3) * 0.12,
      phase: Math.random() * Math.PI * 2,
      palette: systemIndex % solarPalettes.length
    });
  }

  function updateHud() {
    var healthRatio = playerHp / maxHullHP;
    hullReadout.textContent = String(playerHp);
    hullFill.style.width = Math.max(0, healthRatio * 100) + "%";
    hullBar.setAttribute("aria-valuenow", String(playerHp));
    hullBar.setAttribute("aria-valuetext", playerHp + " of " + maxHullHP + " hit points");
    hullBar.setAttribute("data-hull-level", healthRatio > 0.6 ? "healthy" : healthRatio > 0.3 ? "warning" : "critical");
    gemReadout.textContent = String(gemsCollected);
    waveReadout.textContent = String(waveCount);
    var remaining = Math.max(0, gemGoal - gemsCollected);
    var gateOpen = remaining === 0;
    gateStatus.textContent = gateOpen
      ? "GATE OPEN — FLY INSIDE"
      : "WARP GATE SEALED // COLLECT " + remaining + " MORE GEM" + (remaining === 1 ? "" : "S");
    gateStatus.setAttribute("data-open", String(gateOpen));
  }

  function setOverlay(type) {
    overlay.hidden = false;
    launchButton.hidden = type !== "ready";
    restartButton.hidden = type !== "defeat";
    overlayStats.hidden = type !== "defeat";
    if (type === "ready") {
      overlayKicker.textContent = "MISSION READY";
      overlayTitle.textContent = "Collect twelve gems. Reach the warp gate.";
      overlayCopy.textContent = "Auto-Fire is on. Dodge incoming fire and protect the hull.";
      return;
    }

    overlayKicker.textContent = "HULL BREACH";
    overlayTitle.textContent = "MISSION FAILED // HULL BREACHED";
    overlayCopy.textContent = "Your engineering resume is still locked. Restart the mission to try again.";
    overlayStats.textContent =
      "FINAL STATS // GEMS " + gemsCollected + "/" + gemGoal +
      " · WAVES " + waveCount +
      " · ALIENS DESTROYED " + aliensDestroyed +
      " · TIME " + Math.floor(missionTime) + "s";
  }

  function clearInputs() {
    Object.keys(keyboard).forEach(function (key) {
      keyboard[key] = false;
      touch[key] = false;
    });
  }

  function resetMission(nextState) {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrameTime = 0;
    state = nextState;
    playerHp = maxHullHP;
    gemsCollected = 0;
    waveCount = 0;
    alienSpawnIndex = 0;
    aliensDestroyed = 0;
    missionTime = 0;
    spawnTimer = 0.45;
    fireCooldown = 0;
    player = { x: width / 2, y: height - 76, radius: 17, speed: 325, invulnerable: 0 };
    aliens = [];
    playerLasers = [];
    enemyLasers = [];
    gems = [];
    clearInputs();
    resume.hidden = true;
    resume.inert = true;
    resume.setAttribute("aria-hidden", "true");
    resume.classList.remove("resume-revealed");
    accessBanner.hidden = true;
    updateHud();
    gameStatus.textContent = "Controls: Arrow Keys / WASD to fly · Spacebar to fire · Auto-Fire is " + (autoFire ? "enabled." : "disabled.");
    if (nextState === "playing") {
      overlay.hidden = true;
      focusCanvas();
      gameLoop(0);
    } else {
      setOverlay("ready");
      drawScene();
    }
  }

  function focusCanvas() {
    canvas.focus({ preventScroll: true });
  }

  function launchMission() {
    if (state !== "ready") return;
    state = "playing";
    overlay.hidden = true;
    gameStatus.textContent = "Mission active. Collect twelve gems and fly through the gate.";
    focusCanvas();
    gameLoop(0);
  }

  function endMission() {
    if (state !== "playing") return;
    state = "defeat";
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    clearInputs();
    gameStatus.textContent = "Mission failed: Hull Shield depleted. Restart to fly again.";
    setOverlay("defeat");
    drawScene();
  }

  function unlockResume(isQuickUnlock) {
    if (state === "won") return;
    state = "won";
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    clearInputs();
    overlay.hidden = true;
    if (isQuickUnlock) {
      gemsCollected = gemGoal;
    }
    updateHud();
    gateStatus.textContent = isQuickUnlock
      ? "GRADER OVERRIDE // ACCESS GRANTED"
      : "ACCESS GRANTED // RESUME UNLOCKED";
    gateStatus.setAttribute("data-open", "true");
    accessBanner.hidden = false;
    resume.hidden = false;
    resume.inert = false;
    resume.setAttribute("aria-hidden", "false");
    window.requestAnimationFrame(function () {
      resume.classList.add("resume-revealed");
    });
    gameStatus.textContent = isQuickUnlock
      ? "Grader override accepted. The complete resume is now available."
      : "Warp gate reached. The complete resume is now available.";
    drawScene();
    window.setTimeout(function () {
      accessBanner.hidden = true;
    }, 1750);
    window.setTimeout(function () {
      resume.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 450);
  }

  function moveToResume() {
    resetMission("ready");
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function spawnAlien(type, index) {
    if (aliens.length >= maxActiveAliens) return;
    var specs = {
      scout: { hp: 2, radius: 15, color: "#38bdf8", speed: 2.25, amplitude: 45, fireRate: 0 },
      interceptor: { hp: 4, radius: 19, color: "#c084fc", speed: 1.55, amplitude: 76, fireRate: 0 },
      heavy: { hp: 7, radius: 25, color: "#fb923c", speed: 0.78, amplitude: 34, fireRate: 1.8 }
    };
    var spec = specs[type];
    var lane = index % lanes.length;
    var row = Math.floor(index / lanes.length) % 3;
    aliens.push({
      type: type,
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      color: spec.color,
      speed: spec.speed,
      amplitude: spec.amplitude,
      fireRate: spec.fireRate,
      fireCooldown: 1.1 + Math.random() * 0.9,
      x: lanes[lane],
      y: 112 + row * 34,
      baseX: lanes[lane],
      baseY: 112 + row * 34,
      phase: Math.random() * Math.PI * 2,
      time: 0,
      hitFlash: 0
    });
  }

  function spawnWave() {
    if (spawnTimer > 0) return;
    var availableSlots = maxActiveAliens - aliens.length;
    var spawnCount = Math.min(3, availableSlots);
    for (var i = 0; i < spawnCount; i += 1) {
      var type = alienTypes[alienSpawnIndex % alienTypes.length];
      spawnAlien(type, alienSpawnIndex);
      alienSpawnIndex += 1;
    }
    if (spawnCount > 0) {
      waveCount += 1;
      updateHud();
    }
    spawnTimer = spawnInterval;
  }

  function shoot() {
    playerLasers.push({ x: player.x - 7, y: player.y - 17, radius: 3, speed: 570 });
    playerLasers.push({ x: player.x + 7, y: player.y - 17, radius: 3, speed: 570 });
  }

  function takeDamage(amount) {
    if (state !== "playing" || player.invulnerable > 0) return;
    playerHp = Math.max(0, playerHp - amount);
    player.invulnerable = 0.6;
    updateHud();
    if (playerHp <= 0) endMission();
  }

  function dropGem(alien) {
    gems.push({
      x: alien.x,
      y: alien.y,
      radius: 10,
      phase: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 24
    });
  }

  function updateSpace(delta) {
    stars.forEach(function (star) {
      star.y += star.speed * delta;
      if (star.y > height) {
        star.y = 0;
        star.x = Math.random() * width;
      }
    });
    nebulae.forEach(function (nebula) {
      nebula.y += nebula.speed * delta;
      if (nebula.y > height + nebula.radius) {
        nebula.y = -nebula.radius;
        nebula.x = 80 + Math.random() * (width - 160);
      }
    });
    solarSystems.forEach(function (system) {
      system.y += system.speed * delta;
      system.phase += delta * 0.18;
      if (system.y > height + 320) {
        system.y = -260 - Math.random() * 420;
        system.x = 110 + Math.random() * (width - 220);
        system.palette = (system.palette + 1) % solarPalettes.length;
      }
    });
  }

  function update(delta) {
    if (state !== "playing") return;
    missionTime += delta;
    updateSpace(delta);

    var dx = (keyboard.right || touch.right ? 1 : 0) - (keyboard.left || touch.left ? 1 : 0);
    var dy = (keyboard.down || touch.down ? 1 : 0) - (keyboard.up || touch.up ? 1 : 0);
    var magnitude = Math.sqrt(dx * dx + dy * dy) || 1;
    player.x += (dx / magnitude) * player.speed * delta;
    player.y += (dy / magnitude) * player.speed * delta;
    player.x = Math.max(28, Math.min(width - 28, player.x));
    player.y = Math.max(54, Math.min(height - 35, player.y));
    player.invulnerable = Math.max(0, player.invulnerable - delta);

    var firing = autoFire || keyboard.fire || touch.fire;
    fireCooldown -= delta;
    if (firing && fireCooldown <= 0) {
      shoot();
      fireCooldown = 0.19;
    }

    spawnTimer -= delta;
    spawnWave();

    aliens.forEach(function (alien) {
      alien.time += delta;
      alien.hitFlash = Math.max(0, alien.hitFlash - delta);
      alien.x = alien.baseX + Math.sin(alien.time * alien.speed + alien.phase) * alien.amplitude;
      alien.y = alien.baseY + Math.cos(alien.time * 1.3 + alien.phase) * 13;
      if (alien.fireRate > 0) {
        alien.fireCooldown -= delta;
        if (alien.fireCooldown <= 0) {
          var aimX = player.x - alien.x;
          var aimY = player.y - alien.y;
          var aimLength = Math.hypot(aimX, aimY) || 1;
          var laserSpeed = 245;
          enemyLasers.push({
            x: alien.x,
            y: alien.y + alien.radius,
            vx: (aimX / aimLength) * laserSpeed,
            vy: (aimY / aimLength) * laserSpeed,
            radius: 5,
            damage: 12
          });
          alien.fireCooldown = alien.fireRate + Math.random() * 0.8;
        }
      }
      if (Math.hypot(player.x - alien.x, player.y - alien.y) < player.radius + alien.radius - 3) {
        takeDamage(26);
      }
    });
    if (state !== "playing") return;

    for (var laserIndex = playerLasers.length - 1; laserIndex >= 0; laserIndex -= 1) {
      var laser = playerLasers[laserIndex];
      laser.y -= laser.speed * delta;
      if (laser.y < -15) {
        playerLasers.splice(laserIndex, 1);
        continue;
      }
      for (var alienIndex = aliens.length - 1; alienIndex >= 0; alienIndex -= 1) {
        var target = aliens[alienIndex];
        if (Math.hypot(laser.x - target.x, laser.y - target.y) < laser.radius + target.radius) {
          target.hp -= 1;
          target.hitFlash = 0.13;
          playerLasers.splice(laserIndex, 1);
          if (target.hp <= 0) {
            dropGem(target);
            aliensDestroyed += 1;
            aliens.splice(alienIndex, 1);
          }
          break;
        }
      }
    }

    for (var enemyLaserIndex = enemyLasers.length - 1; enemyLaserIndex >= 0; enemyLaserIndex -= 1) {
      var enemyLaser = enemyLasers[enemyLaserIndex];
      enemyLaser.x += enemyLaser.vx * delta;
      enemyLaser.y += enemyLaser.vy * delta;
      if (enemyLaser.y > height + 10 || enemyLaser.x < -10 || enemyLaser.x > width + 10) {
        enemyLasers.splice(enemyLaserIndex, 1);
        continue;
      }
      if (Math.hypot(player.x - enemyLaser.x, player.y - enemyLaser.y) < player.radius + enemyLaser.radius) {
        enemyLasers.splice(enemyLaserIndex, 1);
        takeDamage(enemyLaser.damage);
        if (state !== "playing") return;
      }
    }

    for (let gemIndex = gems.length - 1; gemIndex >= 0; gemIndex -= 1) {
      var gem = gems[gemIndex];
      gem.phase += delta * 2;
      gem.y = Math.min(height - 42, gem.y + 17 * delta);
      gem.x = Math.max(20, Math.min(width - 20, gem.x + gem.drift * delta));
      if (Math.hypot(player.x - gem.x, player.y - gem.y) < player.radius + gem.radius + 3) {
        gems.splice(gemIndex, 1);
        if (gemsCollected < gemGoal) {
          gemsCollected += 1;
          updateHud();
        }
      }
    }

    if (gemsCollected === gemGoal && player.y < 126 && player.x > width / 2 - 94 && player.x < width / 2 + 94) {
      unlockResume(false);
    }
  }

  function drawSolarSystem(system) {
    var palette = solarPalettes[system.palette];
    var scale = system.scale;
    context.save();
    context.translate(system.x, system.y);
    context.scale(scale, scale);
    context.globalAlpha = 0.72;

    var corona = context.createRadialGradient(0, 0, 8, 0, 0, 116);
    corona.addColorStop(0, palette.corona);
    corona.addColorStop(1, "rgba(7, 11, 19, 0)");
    context.fillStyle = corona;
    context.beginPath();
    context.arc(0, 0, 116, 0, Math.PI * 2);
    context.fill();

    context.save();
    context.translate(0, 0);
    context.rotate(system.phase);
    context.strokeStyle = palette.sun;
    context.globalAlpha = 0.42;
    context.lineWidth = 2;
    for (var ray = 0; ray < 20; ray += 1) {
      var angle = (Math.PI * 2 * ray) / 20;
      context.beginPath();
      context.moveTo(Math.cos(angle) * 51, Math.sin(angle) * 51);
      context.lineTo(Math.cos(angle) * (67 + (ray % 3) * 5), Math.sin(angle) * (67 + (ray % 3) * 5));
      context.stroke();
    }
    context.restore();

    var sunGradient = context.createRadialGradient(-12, -14, 4, 0, 0, 43);
    sunGradient.addColorStop(0, "#fff7ed");
    sunGradient.addColorStop(0.55, palette.sun);
    sunGradient.addColorStop(1, "#f97316");
    context.globalAlpha = 0.9;
    context.fillStyle = sunGradient;
    context.beginPath();
    context.arc(0, 0, 41, 0, Math.PI * 2);
    context.fill();

    context.save();
    context.translate(112, 75);
    context.rotate(-0.2 + system.phase * 0.15);
    context.globalAlpha = 0.55;
    context.strokeStyle = palette.ring;
    context.lineWidth = 7;
    context.beginPath();
    context.ellipse(0, 0, 63, 19, 0, 0, Math.PI * 2);
    context.stroke();
    var gasGradient = context.createRadialGradient(-13, -17, 3, 0, 0, 39);
    gasGradient.addColorStop(0, palette.gasLight);
    gasGradient.addColorStop(1, palette.gas);
    context.globalAlpha = 0.82;
    context.fillStyle = gasGradient;
    context.beginPath();
    context.arc(0, 0, 37, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.beginPath();
    context.arc(0, 0, 36, 0, Math.PI * 2);
    context.clip();
    context.globalAlpha = 0.24;
    context.strokeStyle = "#e0f2fe";
    context.lineWidth = 4;
    for (var band = -24; band <= 24; band += 12) {
      context.beginPath();
      context.moveTo(-38, band);
      context.quadraticCurveTo(0, band + 8, 38, band);
      context.stroke();
    }
    context.restore();
    context.globalAlpha = 0.76;
    context.strokeStyle = palette.ring;
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(0, 0, 63, 19, 0, 0, Math.PI * 2);
    context.stroke();
    context.restore();

    context.save();
    context.translate(-99, 145);
    var rockGradient = context.createRadialGradient(-7, -9, 1, 0, 0, 25);
    rockGradient.addColorStop(0, "#fde68a");
    rockGradient.addColorStop(1, palette.rock);
    context.globalAlpha = 0.72;
    context.fillStyle = rockGradient;
    context.beginPath();
    context.arc(0, 0, 24, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "rgba(15, 23, 42, 0.28)";
    context.beginPath();
    context.arc(-7, -4, 4, 0, Math.PI * 2);
    context.arc(8, 7, 3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#cbd5e1";
    context.beginPath();
    context.arc(-67, 165, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "rgba(15, 23, 42, 0.3)";
    context.beginPath();
    context.arc(-70, 162, 2.5, 0, Math.PI * 2);
    context.arc(-63, 168, 1.8, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.restore();
  }

  function drawStarfield() {
    var background = context.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, "#070b13");
    background.addColorStop(0.55, "#0b1020");
    background.addColorStop(1, "#070b13");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    nebulae.forEach(function (nebula) {
      var haze = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      haze.addColorStop(0, "rgba(" + nebula.color + ", " + nebula.alpha + ")");
      haze.addColorStop(1, "rgba(" + nebula.color + ", 0)");
      context.fillStyle = haze;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    });

    solarSystems.forEach(drawSolarSystem);

    context.strokeStyle = "rgba(56, 189, 248, 0.045)";
    context.lineWidth = 1;
    for (var gridX = 0; gridX <= width; gridX += 60) {
      context.beginPath();
      context.moveTo(gridX, 0);
      context.lineTo(gridX, height);
      context.stroke();
    }
    for (var gridY = 0; gridY <= height; gridY += 60) {
      context.beginPath();
      context.moveTo(0, gridY);
      context.lineTo(width, gridY);
      context.stroke();
    }

    stars.forEach(function (star) {
      context.globalAlpha = star.alpha;
      context.fillStyle = "#e0f2fe";
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }

  function drawGate() {
    var open = gemsCollected >= gemGoal || state === "won";
    var centerX = width / 2;
    context.save();
    context.shadowBlur = open ? 28 : 12;
    context.shadowColor = open ? "#10b981" : "#38bdf8";
    context.strokeStyle = open ? "#10b981" : "#38bdf8";
    context.lineWidth = open ? 5 : 3;
    context.beginPath();
    context.ellipse(centerX, 67, 100, 34, 0, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.55;
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(centerX, 67, 83, 24, 0, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    context.shadowBlur = 0;
    if (open) {
      context.fillStyle = "rgba(16, 185, 129, 0.14)";
      context.beginPath();
      context.ellipse(centerX, 67, 72, 18, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#a7f3d0";
      context.font = "600 12px 'JetBrains Mono', monospace";
      context.textAlign = "center";
      context.fillText("GATE OPEN — FLY INSIDE", centerX, 119);
    } else {
      context.strokeStyle = "#fb7185";
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(centerX - 72, 47);
      context.lineTo(centerX + 72, 87);
      context.moveTo(centerX + 72, 47);
      context.lineTo(centerX - 72, 87);
      context.stroke();
      context.fillStyle = "#fda4af";
      context.font = "600 12px 'JetBrains Mono', monospace";
      context.textAlign = "center";
      context.fillText("GATE SEALED", centerX, 119);
    }
    context.restore();
  }

  function drawPlayer() {
    context.save();
    context.translate(player.x, player.y);
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) context.globalAlpha = 0.42;
    context.fillStyle = "#f97316";
    context.shadowColor = "#fb923c";
    context.shadowBlur = 12;
    context.beginPath();
    context.moveTo(-7, 16);
    context.lineTo(-2, 34 + Math.random() * 8);
    context.lineTo(0, 23);
    context.lineTo(3, 35 + Math.random() * 8);
    context.lineTo(8, 16);
    context.closePath();
    context.fill();
    context.shadowBlur = 16;
    context.shadowColor = "#38bdf8";
    context.fillStyle = "#dff7ff";
    context.strokeStyle = "#38bdf8";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -23);
    context.lineTo(21, 14);
    context.lineTo(8, 10);
    context.lineTo(0, 17);
    context.lineTo(-8, 10);
    context.lineTo(-21, 14);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#0284c7";
    context.beginPath();
    context.ellipse(0, -3, 5, 9, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawAlien(alien) {
    context.save();
    context.translate(alien.x, alien.y);
    context.fillStyle = alien.hitFlash > 0 ? "#ffffff" : alien.color;
    context.strokeStyle = "#f8fafc";
    context.lineWidth = 1.4;
    context.shadowColor = alien.color;
    context.shadowBlur = alien.hitFlash > 0 ? 20 : 13;
    context.beginPath();
    if (alien.type === "scout") {
      context.moveTo(0, alien.radius);
      context.lineTo(-alien.radius, -alien.radius * 0.7);
      context.lineTo(0, -alien.radius * 0.25);
      context.lineTo(alien.radius, -alien.radius * 0.7);
    } else if (alien.type === "interceptor") {
      context.moveTo(-alien.radius, -4);
      context.lineTo(-alien.radius * 0.55, -alien.radius * 0.75);
      context.lineTo(0, -alien.radius * 0.45);
      context.lineTo(alien.radius * 0.55, -alien.radius * 0.75);
      context.lineTo(alien.radius, -4);
      context.lineTo(0, alien.radius);
    } else {
      for (var side = 0; side < 6; side += 1) {
        var angle = (Math.PI / 3) * side;
        var pointX = Math.cos(angle) * alien.radius;
        var pointY = Math.sin(angle) * alien.radius * 0.75;
        if (side === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      }
    }
    context.closePath();
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#0b0f17";
    context.beginPath();
    context.arc(-4, -2, 2, 0, Math.PI * 2);
    context.arc(4, -2, 2, 0, Math.PI * 2);
    context.fill();

    if (alien.maxHp > 1 && alien.hp < alien.maxHp) {
      var barWidth = alien.radius * 2;
      var barY = -alien.radius - 10;
      context.fillStyle = "rgba(15, 23, 42, 0.95)";
      context.fillRect(-alien.radius, barY, barWidth, 4);
      context.fillStyle = alien.hp / alien.maxHp > 0.6 ? "#10b981" : alien.hp / alien.maxHp > 0.3 ? "#f59e0b" : "#ef4444";
      context.fillRect(-alien.radius, barY, barWidth * (alien.hp / alien.maxHp), 4);
    }
    context.restore();
  }

  function drawScene() {
    if (!context) return;
    drawStarfield();
    drawGate();
    aliens.forEach(drawAlien);
    playerLasers.forEach(function (laser) {
      context.save();
      context.strokeStyle = "#67e8f9";
      context.shadowColor = "#38bdf8";
      context.shadowBlur = 13;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(laser.x, laser.y + 9);
      context.lineTo(laser.x, laser.y - 8);
      context.stroke();
      context.restore();
    });
    enemyLasers.forEach(function (laser) {
      context.save();
      context.fillStyle = "#fb7185";
      context.shadowColor = "#fb7185";
      context.shadowBlur = 12;
      context.beginPath();
      context.arc(laser.x, laser.y, laser.radius, 0, Math.PI * 2);
      context.fill();
      context.restore();
    });
    gems.forEach(function (gem) {
      context.save();
      context.translate(gem.x, gem.y);
      context.rotate(gem.phase);
      context.fillStyle = "#a7f3d0";
      context.shadowColor = "#10b981";
      context.shadowBlur = 18;
      context.strokeStyle = "#10b981";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, -gem.radius);
      context.lineTo(gem.radius * 0.75, 0);
      context.lineTo(0, gem.radius);
      context.lineTo(-gem.radius * 0.75, 0);
      context.closePath();
      context.fill();
      context.stroke();
      context.restore();
    });
    drawPlayer();
  }

  function gameLoop(timestamp) {
    if (state !== "playing") {
      animationFrame = 0;
      return;
    }
    animationFrame = window.requestAnimationFrame(gameLoop);
    var delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.04) : 1 / 60;
    lastFrameTime = timestamp;
    update(delta);
    drawScene();
  }

  function keyAction(event) {
    var key = event.key.toLowerCase();
    if (key === "w" || key === "arrowup") return "up";
    if (key === "s" || key === "arrowdown") return "down";
    if (key === "a" || key === "arrowleft") return "left";
    if (key === "d" || key === "arrowright") return "right";
    if (key === " " || key === "spacebar") return "fire";
    return "";
  }

  window.addEventListener("keydown", function (event) {
    var action = keyAction(event);
    if (!action) return;
    if (state === "playing") event.preventDefault();
    keyboard[action] = true;
  });

  window.addEventListener("keyup", function (event) {
    var action = keyAction(event);
    if (action) keyboard[action] = false;
  });

  window.addEventListener("blur", clearInputs);
  launchButton.addEventListener("click", launchMission);
  restartButton.addEventListener("click", function () {
    if (state === "defeat") resetMission("playing");
  });
  canvas.addEventListener("click", function () {
    if (state === "playing") focusCanvas();
  });
  graderUnlock.addEventListener("click", function () {
    unlockResume(true);
  });

  replayButtons.forEach(function (button) {
    button.addEventListener("click", moveToResume);
  });

  autoFireButton.addEventListener("click", function () {
    autoFire = !autoFire;
    autoFireButton.textContent = "Auto-Fire: " + (autoFire ? "ON" : "OFF");
    autoFireButton.setAttribute("aria-pressed", String(autoFire));
    gameStatus.textContent = "Auto-Fire is " + (autoFire ? "enabled. Press Spacebar to fire too." : "disabled. Hold Spacebar or use the Fire button.");
  });

  controlButtons.forEach(function (button) {
    var action = button.getAttribute("data-control");
    button.addEventListener("pointerdown", function (event) {
      if (state !== "playing") return;
      event.preventDefault();
      touch[action] = true;
      button.setPointerCapture(event.pointerId);
    });
    ["pointerup", "pointercancel", "lostpointercapture", "pointerleave"].forEach(function (eventName) {
      button.addEventListener(eventName, function () {
        touch[action] = false;
      });
    });
  });

  updateHud();
  setOverlay("ready");
  drawScene();
})();
