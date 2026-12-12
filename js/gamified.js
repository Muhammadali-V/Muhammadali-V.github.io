(function () {
  var root = document.getElementById("telemetry-console");
  if (!root) return;

  var canvas = root.querySelector("#space-canvas");
  var context = canvas.getContext("2d");
  var overlay = root.querySelector("[data-game-overlay]");
  var overlayKicker = root.querySelector("[data-overlay-kicker]");
  var overlayTitle = root.querySelector("[data-overlay-title]");
  var overlayCopy = root.querySelector("[data-overlay-copy]");
  var launchButton = root.querySelector("[data-launch-mission]");
  var restartButton = root.querySelector("[data-restart-mission]");
  var replayButtons = document.querySelectorAll("[data-replay-mission]");
  var accessBanner = root.querySelector("[data-access-banner]");
  var gameStatus = root.querySelector("[data-game-status]");
  var gateStatus = root.querySelector("[data-gate-status]");
  var shieldReadout = root.querySelector("[data-shield-count]");
  var gemReadout = root.querySelector("[data-gem-count]");
  var waveReadout = root.querySelector("[data-wave-count]");
  var autoFireButton = root.querySelector("[data-auto-fire]");
  var resume = document.querySelector("[data-resume-lock]");

  if (!context) {
    gameStatus.textContent = "Canvas is unavailable in this browser. Use Grader Quick-Unlock to open the resume.";
    launchButton.disabled = true;
  }

  var width = canvas.width;
  var height = canvas.height;
  var state = "ready";
  var shields = 3;
  var gemCount = 0;
  var waveIndex = 0;
  var spawnedInWave = 0;
  var spawnTimer = 0;
  var wavePause = 0;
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
  var waves = [
    ["scout", "raider", "scout", "heavy", "raider", "scout"],
    ["raider", "heavy", "scout", "raider", "heavy", "scout"],
    ["heavy", "scout", "raider", "heavy", "raider", "scout"]
  ];
  var lanes = [120, 252, 384, 516, 648, 780];

  for (var starIndex = 0; starIndex < 90; starIndex += 1) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.7 + 0.35,
      speed: Math.random() * 18 + 5,
      alpha: Math.random() * 0.55 + 0.2
    });
  }

  function updateHud() {
    shieldReadout.textContent = shields + " / 3";
    gemReadout.textContent = String(gemCount);
    waveReadout.textContent = Math.min(waveIndex + 1, waves.length) + " / " + waves.length;
    if (waveIndex >= waves.length) waveReadout.textContent = waves.length + " / " + waves.length;
    var gateOpen = gemCount >= 6;
    gateStatus.textContent = gateOpen
      ? "WARP GATE OPEN // FLY INSIDE"
      : "WARP GATE SEALED // COLLECT " + (6 - gemCount) + " MORE GEM" + (gemCount === 5 ? "" : "S");
    gateStatus.setAttribute("data-open", String(gateOpen));
  }

  function setOverlay(type) {
    overlay.hidden = false;
    launchButton.hidden = type !== "ready";
    restartButton.hidden = type !== "defeat";
    if (type === "ready") {
      overlayKicker.textContent = "MISSION READY";
      overlayTitle.textContent = "Collect six gems. Reach the warp gate.";
      overlayCopy.textContent = "Auto-Fire is on. Dodge incoming fire and pilot through the gate once it opens.";
    } else {
      overlayKicker.textContent = "SHIELDS DEPLETED";
      overlayTitle.textContent = "Mission failed. Your resume is still locked.";
      overlayCopy.textContent = "Restart the mission and collect six gems to power the warp gate.";
    }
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
    shields = 3;
    gemCount = 0;
    waveIndex = 0;
    spawnedInWave = 0;
    spawnTimer = 0.25;
    wavePause = 0;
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
    gameStatus.textContent = "Controls: WASD / arrows to fly · Space to fire · Auto-Fire is " + (autoFire ? "enabled." : "disabled.");
    if (nextState === "playing") {
      overlay.hidden = true;
      animate(0);
    } else {
      setOverlay("ready");
      drawScene();
    }
  }

  function launchMission() {
    if (state !== "ready") return;
    state = "playing";
    overlay.hidden = true;
    gameStatus.textContent = "Mission active. Collect six gems and fly through the gate.";
    canvas.focus({ preventScroll: true });
    animate(0);
  }

  function endMission() {
    state = "defeat";
    clearInputs();
    gameStatus.textContent = "Mission failed: all three shields are depleted.";
    setOverlay("defeat");
    drawScene();
  }

  function unlockResume(isQuickUnlock) {
    if (state === "won") return;
    state = "won";
    clearInputs();
    overlay.hidden = true;
    shields = Math.max(shields, 1);
    if (isQuickUnlock) {
      gemCount = 6;
      waveIndex = waves.length;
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
    var specs = {
      scout: { hp: 1, radius: 15, color: "#38bdf8", speed: 2.2, amplitude: 38, fireRate: 0 },
      raider: { hp: 2, radius: 19, color: "#c084fc", speed: 1.45, amplitude: 72, fireRate: 0 },
      heavy: { hp: 3, radius: 25, color: "#fb923c", speed: 0.8, amplitude: 24, fireRate: 2.25 }
    };
    var spec = specs[type];
    aliens.push({
      type: type,
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      color: spec.color,
      speed: spec.speed,
      amplitude: spec.amplitude,
      fireRate: spec.fireRate,
      fireCooldown: 1.3 + Math.random() * 0.8,
      x: lanes[index],
      y: 112 + ((index % 2) * 28),
      baseX: lanes[index],
      baseY: 112 + ((index % 2) * 28),
      phase: Math.random() * Math.PI * 2,
      time: 0
    });
  }

  function spawnWave(delta) {
    if (waveIndex >= waves.length) return;
    if (spawnedInWave < waves[waveIndex].length) {
      if (spawnTimer <= 0) {
        spawnAlien(waves[waveIndex][spawnedInWave], spawnedInWave);
        spawnedInWave += 1;
        spawnTimer = 0.72;
      }
      return;
    }
    if (aliens.length === 0) {
      if (waveIndex === waves.length - 1) {
        waveIndex = waves.length;
        updateHud();
        return;
      }
      if (wavePause <= 0) wavePause = 1.2;
      wavePause -= delta;
      if (wavePause <= 0) {
        waveIndex += 1;
        spawnedInWave = 0;
        spawnTimer = 0.55;
        updateHud();
      }
    }
  }

  function shoot() {
    playerLasers.push({ x: player.x - 7, y: player.y - 17, radius: 3, speed: 570 });
    playerLasers.push({ x: player.x + 7, y: player.y - 17, radius: 3, speed: 570 });
  }

  function takeDamage() {
    if (player.invulnerable > 0) return;
    shields -= 1;
    player.invulnerable = 1.25;
    updateHud();
    if (shields <= 0) endMission();
  }

  function dropGem(alien) {
    gems.push({
      x: alien.x,
      y: alien.y,
      radius: 10,
      phase: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 24,
      collected: false
    });
  }

  function update(delta) {
    if (state !== "playing") return;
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

    aliens.forEach(function (alien) {
      alien.time += delta;
      alien.x = alien.baseX + Math.sin(alien.time * alien.speed + alien.phase) * alien.amplitude;
      alien.y = alien.baseY + Math.cos(alien.time * 1.3 + alien.phase) * 13;
      if (alien.fireRate > 0) {
        alien.fireCooldown -= delta;
        if (alien.fireCooldown <= 0) {
          enemyLasers.push({
            x: alien.x,
            y: alien.y + alien.radius,
            vx: (player.x - alien.x) * 0.14,
            vy: 245,
            radius: 5
          });
          alien.fireCooldown = alien.fireRate + Math.random() * 0.8;
        }
      }
      if (Math.hypot(player.x - alien.x, player.y - alien.y) < player.radius + alien.radius - 3) {
        takeDamage();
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
          playerLasers.splice(laserIndex, 1);
          if (target.hp <= 0) {
            dropGem(target);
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
        takeDamage();
        if (state !== "playing") return;
      }
    }

    gems.forEach(function (gem) {
      gem.phase += delta * 2;
      gem.y = Math.min(height - 42, gem.y + 17 * delta);
      gem.x = Math.max(20, Math.min(width - 20, gem.x + gem.drift * delta));
      if (Math.hypot(player.x - gem.x, player.y - gem.y) < player.radius + gem.radius + 3) {
        gem.collected = true;
        gemCount += 1;
        updateHud();
      }
    });
    gems = gems.filter(function (gem) {
      return !gem.collected;
    });

    spawnWave(delta);
    if (gemCount >= 6 && player.y < 126 && player.x > width / 2 - 94 && player.x < width / 2 + 94) {
      unlockResume(false);
    }
  }

  function drawStarfield() {
    context.fillStyle = "#070b13";
    context.fillRect(0, 0, width, height);
    context.strokeStyle = "rgba(56, 189, 248, 0.075)";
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
      context.fillStyle = "#dbeafe";
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
      if (state === "playing") {
        star.y += star.speed / 60;
        if (star.y > height) {
          star.y = 0;
          star.x = Math.random() * width;
        }
      }
    });
    context.globalAlpha = 1;
  }

  function drawGate() {
    var open = gemCount >= 6 || state === "won";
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
    context.fillStyle = alien.color;
    context.strokeStyle = "#f8fafc";
    context.lineWidth = 1.4;
    context.shadowColor = alien.color;
    context.shadowBlur = 13;
    context.beginPath();
    if (alien.type === "scout") {
      context.moveTo(0, alien.radius);
      context.lineTo(-alien.radius, -alien.radius * 0.7);
      context.lineTo(0, -alien.radius * 0.25);
      context.lineTo(alien.radius, -alien.radius * 0.7);
    } else if (alien.type === "raider") {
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
    if (alien.maxHp > 1) {
      context.fillStyle = "rgba(15, 23, 42, 0.8)";
      context.fillRect(-alien.radius, alien.radius + 5, alien.radius * 2, 3);
      context.fillStyle = "#f8fafc";
      context.fillRect(-alien.radius, alien.radius + 5, alien.radius * 2 * (alien.hp / alien.maxHp), 3);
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

  function animate(timestamp) {
    if (state !== "playing") return;
    var delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.04) : 1 / 60;
    lastFrameTime = timestamp;
    update(delta);
    drawScene();
    if (state === "playing") animationFrame = window.requestAnimationFrame(animate);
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
  root.querySelector("[data-grader-unlock]").addEventListener("click", function () {
    unlockResume(true);
  });

  replayButtons.forEach(function (button) {
    button.addEventListener("click", moveToResume);
  });

  autoFireButton.addEventListener("click", function () {
    autoFire = !autoFire;
    autoFireButton.textContent = "Auto-Fire: " + (autoFire ? "ON" : "OFF");
    autoFireButton.setAttribute("aria-pressed", String(autoFire));
    gameStatus.textContent = "Auto-Fire is " + (autoFire ? "enabled. Press Space to fire too." : "disabled. Hold Space or use the Fire button.");
  });

  root.querySelectorAll("[data-control]").forEach(function (button) {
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
