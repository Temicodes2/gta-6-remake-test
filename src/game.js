// Main Game Engine Setup: Lighting, Camera Controller, HUD, Radar, and Input Loop
(function () {
  let scene, camera, renderer;
  let world, vehicleManager, player, policeManager, missionManager;
  let radarCanvas, radarCtx;

  // Camera third-person orbit state
  let cameraYaw = 0;
  let cameraPitch = 0.25;
  const cameraDistance = 8.5;

  const input = {
    keys: {},
    mouseButtons: { left: false, right: false }
  };

  function init() {
    const container = document.getElementById('game-container');

    // 1. Scene & Atmosphere (Miami Sunset Glow)
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x351b47); // Violet sunset sky
    scene.fog = new THREE.FogExp2(0x351b47, 0.0035);

    // 2. Camera
    camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1200);

    // 3. Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // 4. Lights: Sunset directional sun & warm ambient sky
    const sunLight = new THREE.DirectionalLight(0xff88aa, 1.4);
    sunLight.position.set(200, 140, 150);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 500;
    const shadowDist = 120;
    sunLight.shadow.camera.left = -shadowDist;
    sunLight.shadow.camera.right = shadowDist;
    sunLight.shadow.camera.top = shadowDist;
    sunLight.shadow.camera.bottom = -shadowDist;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0xffaacc, 0x11162b, 0.7);
    scene.add(hemiLight);

    // 5. Initialize Subsystems
    world = new World(scene);
    vehicleManager = new VehicleManager(scene, world.colliders);

    // Spawn initial civilian/sports vehicles on Ocean Drive
    vehicleManager.createCar('supercar', 60, -40, 0);
    vehicleManager.createCar('exotic', 60, 80, Math.PI);
    vehicleManager.createCar('muscle', -60, -80, 0);

    player = new Player(scene, world.colliders, vehicleManager);
    policeManager = new PoliceManager(scene, player, vehicleManager);
    window.policeManager = policeManager;

    missionManager = new MissionManager(scene, player, vehicleManager, policeManager);

    // Radar canvas
    radarCanvas = document.getElementById('radar');
    radarCtx = radarCanvas.getContext('2d');

    // 6. Bind Event Handlers
    setupInputListeners();

    // 7. Start Loop
    let lastTime = performance.now();
    function animate(currentTime) {
      requestAnimationFrame(animate);
      const delta = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      update(delta);
      render();
    }
    requestAnimationFrame(animate);
  }

  function setupInputListeners() {
    window.addEventListener('keydown', (e) => {
      input.keys[e.code] = true;

      // Enter/Exit Vehicle
      if (e.code === 'KeyF') {
        player.enterExitVehicle();
      }

      // Switch Protagonist (Lucia / Jason)
      if (e.code === 'Tab') {
        e.preventDefault();
        player.switchProtagonist();
      }

      // Radio Station cycle
      if (e.code === 'KeyQ') {
        window.soundManager.cycleRadio();
      }

      // Quick Mission toggle
      if (e.code === 'KeyM') {
        if (!missionManager.activeMission) {
          missionManager.startMission(0);
        }
      }

      // Weapon hotkeys (1, 2, 3)
      if (e.code === 'Digit1') switchWeapon(0);
      if (e.code === 'Digit2') switchWeapon(1);
      if (e.code === 'Digit3') switchWeapon(2);
    });

    window.addEventListener('keyup', (e) => {
      input.keys[e.code] = false;
    });

    // Mouse aiming & shooting
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        input.mouseButtons.left = true;
        if (!player.isDriving) player.shoot();
      }
      if (e.button === 2) {
        input.mouseButtons.right = true;
        player.isAiming = true;
        document.getElementById('crosshair').classList.add('aiming');
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) input.mouseButtons.left = false;
      if (e.button === 2) {
        input.mouseButtons.right = false;
        player.isAiming = false;
        document.getElementById('crosshair').classList.remove('aiming');
      }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    // Camera Orbit Mouse Drag
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === document.body || e.buttons & 1 || e.buttons & 2) {
        cameraYaw -= e.movementX * 0.0035;
        cameraPitch = Math.max(-0.2, Math.min(1.1, cameraPitch + e.movementY * 0.003));
      }
    });

    // Start Screen CTA
    const playBtn = document.getElementById('play-button');
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        window.soundManager.init();
        document.getElementById('start-overlay').style.display = 'none';
        document.body.requestPointerLock?.();
      });
    }

    // Respawn button
    const respawnBtn = document.getElementById('respawn-btn');
    if (respawnBtn) {
      respawnBtn.addEventListener('click', () => {
        player.respawn();
      });
    }

    window.addEventListener('resize', onWindowResize);
  }

  function switchWeapon(idx) {
    player.currentWeaponIdx = idx;
    const wep = player.weapons[idx];
    document.getElementById('weapon-name').textContent = wep.name;
    document.getElementById('weapon-icon').textContent = wep.icon;
    document.getElementById('ammo-count').textContent = wep.name === 'FISTS' ? '∞' : `${wep.mag} / ${wep.ammo}`;
  }

  function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function update(delta) {
    world.update(delta);
    player.update(delta, input, cameraYaw);
    vehicleManager.update(delta, player.currentVehicle);
    policeManager.update(delta);
    missionManager.update(delta);

    updateCamera();
    updateHUD();
    drawRadar();
  }

  function updateCamera() {
    const target = player.position.clone();
    target.y += 1.8;

    // Camera offset behind target
    const dist = player.isDriving ? cameraDistance * 1.4 : cameraDistance;
    const cx = target.x + Math.sin(cameraYaw) * Math.cos(cameraPitch) * dist;
    const cy = target.y + Math.sin(cameraPitch) * dist;
    const cz = target.z + Math.cos(cameraYaw) * Math.cos(cameraPitch) * dist;

    camera.position.set(cx, cy, cz);
    camera.lookAt(target);
  }

  function updateHUD() {
    // Health & Armor bars
    const hpBar = document.getElementById('health-bar');
    const armBar = document.getElementById('armor-bar');
    if (hpBar) hpBar.style.width = `${Math.max(0, player.health)}%`;
    if (armBar) armBar.style.width = `${Math.max(0, player.armor)}%`;

    // Action Prompt (Car jack prompt if near)
    const prompt = document.getElementById('action-prompt');
    if (prompt) {
      if (!player.isDriving) {
        const carNearby = vehicleManager.getNearestCar(player.position, 4.5);
        if (carNearby) {
          prompt.textContent = '[F] STEAL / ENTER VEHICLE';
          prompt.classList.remove('hidden');
        } else {
          prompt.classList.add('hidden');
        }
      } else {
        prompt.classList.add('hidden');
      }
    }

    // Weapon ammo display
    const curWep = player.weapons[player.currentWeaponIdx];
    const ammoCount = document.getElementById('ammo-count');
    if (ammoCount && curWep.name !== 'FISTS') {
      ammoCount.textContent = `${curWep.mag} / ${curWep.ammo}`;
    }
  }

  function drawRadar() {
    if (!radarCtx) return;
    radarCtx.clearRect(0, 0, 160, 160);

    // Center of radar is player
    const cx = 80;
    const cy = 80;
    const scale = 0.45;

    // Draw roads on radar
    radarCtx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    radarCtx.lineWidth = 6;
    radarCtx.beginPath();
    const oceanDriveX = cx + (60 - player.position.x) * scale;
    radarCtx.moveTo(oceanDriveX, 0);
    radarCtx.lineTo(oceanDriveX, 160);

    const aveX = cx + (-60 - player.position.x) * scale;
    radarCtx.moveTo(aveX, 0);
    radarCtx.lineTo(aveX, 160);
    radarCtx.stroke();

    // Draw vehicles as yellow/blue/red blips
    vehicleManager.vehicles.forEach((v) => {
      const vx = cx + (v.group.position.x - player.position.x) * scale;
      const vz = cy + (v.group.position.z - player.position.z) * scale;

      radarCtx.fillStyle = v.isPolice ? '#ff0055' : '#00f0ff';
      radarCtx.beginPath();
      radarCtx.arc(vx, vz, 3.5, 0, Math.PI * 2);
      radarCtx.fill();
    });

    // Draw mission checkpoint blip if active
    if (missionManager.activeMission && missionManager.targetMarker.visible) {
      const mx = cx + (missionManager.activeMission.targetPos.x - player.position.x) * scale;
      const mz = cy + (missionManager.activeMission.targetPos.z - player.position.z) * scale;
      radarCtx.fillStyle = '#ffea00';
      radarCtx.beginPath();
      radarCtx.arc(mx, mz, 5.5, 0, Math.PI * 2);
      radarCtx.fill();
    }
  }

  function render() {
    renderer.render(scene, camera);
  }

  window.addEventListener('DOMContentLoaded', init);
})();