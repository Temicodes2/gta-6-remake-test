// Dual Protagonist Controller (Lucia / Jason) with Combat, Sprint, and Driving
class Player {
  constructor(scene, colliders, vehicleManager) {
    this.scene = scene;
    this.colliders = colliders;
    this.vehicleManager = vehicleManager;

    this.characters = [
      { name: 'LUCIA', color: 0xff0077, hairColor: 0x221100, isFemale: true },
      { name: 'JASON', color: 0x00f0ff, hairColor: 0x5a3311, isFemale: false }
    ];
    this.currentCharIdx = 0;

    this.position = new THREE.Vector3(60, 0, 0);
    this.rotation = 0;
    this.velocity = new THREE.Vector3();
    this.isDriving = false;
    this.currentVehicle = null;

    this.health = 100;
    this.armor = 80;
    this.money = 2500;
    this.special = 100;

    this.weapons = [
      { name: 'FISTS', ammo: '∞', icon: '👊' },
      { name: 'COMBAT PISTOL', ammo: 90, mag: 15, maxMag: 15, icon: '🔫' },
      { name: 'MICRO SMG', ammo: 240, mag: 30, maxMag: 30, icon: '⚡' }
    ];
    this.currentWeaponIdx = 1;

    this.isAiming = false;
    this.isSprinting = false;
    this.mesh = this.buildCharacterMesh();
    this.scene.add(this.mesh);

    this.boxCollider = new THREE.Box3();
  }

  buildCharacterMesh() {
    const char = this.characters[this.currentCharIdx];
    const group = new THREE.Group();

    // Torso / Shirt
    const torsoGeo = new THREE.BoxGeometry(0.8, 1.0, 0.45);
    const torsoMat = new THREE.MeshStandardMaterial({ color: char.color, roughness: 0.6 });
    this.torso = new THREE.Mesh(torsoGeo, torsoMat);
    this.torso.position.y = 1.35;
    this.torso.castShadow = true;
    group.add(this.torso);

    // Head
    const headGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffcd94, roughness: 0.7 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 2.05;
    head.castShadow = true;
    group.add(head);

    // Hair / Cap
    const hairGeo = new THREE.BoxGeometry(0.48, 0.25, 0.48);
    const hairMat = new THREE.MeshStandardMaterial({ color: char.hairColor });
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.y = 2.22;
    group.add(hair);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.32, 0.85, 0.35);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1b2838 });
    this.legL = new THREE.Mesh(legGeo, legMat);
    this.legL.position.set(-0.22, 0.45, 0);
    this.legL.castShadow = true;

    this.legR = new THREE.Mesh(legGeo, legMat);
    this.legR.position.set(0.22, 0.45, 0);
    this.legR.castShadow = true;
    group.add(this.legL, this.legR);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.22, 0.8, 0.25);
    const armMat = new THREE.MeshStandardMaterial({ color: 0xffcd94 });
    this.armL = new THREE.Mesh(armGeo, armMat);
    this.armL.position.set(-0.52, 1.3, 0);

    this.armR = new THREE.Mesh(armGeo, armMat);
    this.armR.position.set(0.52, 1.3, 0);
    group.add(this.armL, this.armR);

    group.position.copy(this.position);
    return group;
  }

  switchProtagonist() {
    this.currentCharIdx = (this.currentCharIdx + 1) % this.characters.length;
    const char = this.characters[this.currentCharIdx];
    this.torso.material.color.setHex(char.color);
    // Notification effect
    const msg = document.getElementById('radio-display');
    if (msg) {
      msg.textContent = `SWITCHED TO ${char.name}`;
      setTimeout(() => {
        const station = window.soundManager.stations[window.soundManager.currentStation];
        msg.textContent = station ? station.name : 'VICE WAVE FM';
      }, 1500);
    }
  }

  enterExitVehicle() {
    if (this.isDriving) {
      // Exit Vehicle
      const car = this.currentVehicle;
      this.isDriving = false;
      this.currentVehicle = null;
      this.mesh.visible = true;

      // Position player next to driver side
      const offset = new THREE.Vector3(-2.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.group.rotation.y);
      this.position.copy(car.group.position).add(offset);
      this.mesh.position.copy(this.position);

      document.getElementById('speedometer').classList.add('hidden');
      window.soundManager.updateEngine(0, false);
    } else {
      // Find nearest car
      const nearest = this.vehicleManager.getNearestCar(this.position, 4.5);
      if (nearest) {
        this.isDriving = true;
        this.currentVehicle = nearest;
        this.mesh.visible = false;
        document.getElementById('speedometer').classList.remove('hidden');
      }
    }
  }

  shoot() {
    const curWep = this.weapons[this.currentWeaponIdx];
    if (curWep.name === 'FISTS') {
      // Punch animation
      this.armR.rotation.x = -Math.PI / 2;
      setTimeout(() => { this.armR.rotation.x = 0; }, 180);
      return;
    }

    if (curWep.mag <= 0) return;
    curWep.mag--;
    window.soundManager.playGunshot();

    // Spawn muzzle flash
    const flash = new THREE.PointLight(0xffaa00, 3, 15);
    flash.position.copy(this.position).add(new THREE.Vector3(0, 1.4, 0));
    this.scene.add(flash);
    setTimeout(() => this.scene.remove(flash), 40);

    // Crosshair pop
    const cross = document.getElementById('crosshair');
    if (cross) {
      cross.style.transform = 'translate(-50%, -50%) scale(1.6)';
      setTimeout(() => cross.style.transform = 'translate(-50%, -50%) scale(1)', 100);
    }

    // Wanted alert if firing weapon
    if (window.policeManager && window.policeManager.wantedStars === 0) {
      window.policeManager.addHeat(1);
    }
  }

  takeDamage(amount) {
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, amount);
      this.armor -= absorbed;
      amount -= absorbed;
    }
    this.health = Math.max(0, this.health - amount);

    const dmgOverlay = document.getElementById('damage-overlay');
    if (dmgOverlay) {
      dmgOverlay.style.boxShadow = 'inset 0 0 120px rgba(255, 0, 40, 0.8)';
      setTimeout(() => { dmgOverlay.style.boxShadow = 'inset 0 0 0 rgba(255,0,0,0)'; }, 250);
    }

    if (this.health <= 0) {
      this.die();
    }
  }

  die() {
    const wasted = document.getElementById('wasted-screen');
    if (wasted) wasted.classList.remove('hidden');
  }

  respawn() {
    this.health = 100;
    this.armor = 100;
    this.position.set(60, 0, 0);
    this.mesh.position.copy(this.position);
    if (this.isDriving) this.enterExitVehicle();
    const wasted = document.getElementById('wasted-screen');
    if (wasted) wasted.classList.add('hidden');
    if (window.policeManager) window.policeManager.wantedStars = 0;
  }

  update(delta, input, cameraYaw) {
    if (this.health <= 0) return;

    if (this.isDriving && this.currentVehicle) {
      this.updateDriving(delta, input);
    } else {
      this.updateOnFoot(delta, input, cameraYaw);
    }
  }

  updateOnFoot(delta, input, cameraYaw) {
    const moveDir = new THREE.Vector3();

    if (input.keys['KeyW']) moveDir.z += 1;
    if (input.keys['KeyS']) moveDir.z -= 1;
    if (input.keys['KeyA']) moveDir.x += 1;
    if (input.keys['KeyD']) moveDir.x -= 1;

    this.isSprinting = input.keys['ShiftLeft'] || input.keys['ShiftRight'];

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
      // Rotate movement relative to camera yaw
      moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);

      const speed = this.isSprinting ? 12 : 6;
      this.velocity.x = moveDir.x * speed * delta;
      this.velocity.z = moveDir.z * speed * delta;

      // Face direction of movement
      this.rotation = Math.atan2(moveDir.x, moveDir.z);
      this.mesh.rotation.y = this.rotation;

      // Leg swing animation
      const walkTime = Date.now() * 0.012;
      this.legL.rotation.x = Math.sin(walkTime) * 0.6;
      this.legR.rotation.x = -Math.sin(walkTime) * 0.6;
      this.armL.rotation.x = -Math.sin(walkTime) * 0.5;
      this.armR.rotation.x = Math.sin(walkTime) * 0.5;
    } else {
      this.velocity.set(0, 0, 0);
      this.legL.rotation.x = 0;
      this.legR.rotation.x = 0;
      this.armL.rotation.x = 0;
      this.armR.rotation.x = 0;
    }

    // Apply movement with simple boundary/building check
    const nextPos = this.position.clone().add(this.velocity);
    if (!this.checkBuildingCollision(nextPos)) {
      this.position.copy(nextPos);
    }
    this.mesh.position.copy(this.position);

    // Aiming gesture
    if (this.isAiming) {
      this.mesh.rotation.y = cameraYaw + Math.PI;
      this.armR.rotation.x = -Math.PI / 2;
    }
  }

  updateDriving(delta, input) {
    const car = this.currentVehicle;

    // Acceleration & Reverse
    if (input.keys['KeyW']) {
      car.speed = Math.min(car.speed + car.accel, car.maxSpeed);
    } else if (input.keys['KeyS']) {
      car.speed = Math.max(car.speed - car.brake, -car.reverseMax);
    } else {
      car.speed *= car.friction;
    }

    // Handbrake
    if (input.keys['Space']) {
      car.speed *= 0.94;
    }

    // Steering
    const isMoving = Math.abs(car.speed) > 0.02;
    if (isMoving) {
      const turnDir = car.speed > 0 ? 1 : -1;
      if (input.keys['KeyA']) {
        car.group.rotation.y += car.steerSpeed * turnDir;
        car.steer = THREE.MathUtils.lerp(car.steer, 0.45, 0.1);
      } else if (input.keys['KeyD']) {
        car.group.rotation.y -= car.steerSpeed * turnDir;
        car.steer = THREE.MathUtils.lerp(car.steer, -0.45, 0.1);
      } else {
        car.steer = THREE.MathUtils.lerp(car.steer, 0, 0.1);
      }
    } else {
      car.steer = THREE.MathUtils.lerp(car.steer, 0, 0.1);
    }

    // Forward translation vector
    const moveVector = new THREE.Vector3(0, 0, car.speed).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.group.rotation.y);
    const nextCarPos = car.group.position.clone().add(moveVector);

    // Collision check for car
    if (!this.checkBuildingCollision(nextCarPos, 1.8)) {
      car.group.position.copy(nextCarPos);
    } else {
      // Crash impact
      car.speed = -car.speed * 0.3;
      window.soundManager.playCrash();
    }

    this.position.copy(car.group.position);
    this.mesh.position.copy(car.group.position);

    // Audio & Speedo
    const mph = Math.round(Math.abs(car.speed) * 80);
    const speedVal = document.getElementById('speed-val');
    if (speedVal) speedVal.textContent = mph;
    window.soundManager.updateEngine(Math.abs(car.speed) / car.maxSpeed, true);
  }

  checkBuildingCollision(targetPos, radius = 0.8) {
    const testBox = new THREE.Box3(
      new THREE.Vector3(targetPos.x - radius, 0, targetPos.z - radius),
      new THREE.Vector3(targetPos.x + radius, 3, targetPos.z + radius)
    );
    for (let col of this.colliders) {
      if (testBox.intersectsBox(col)) {
        return true;
      }
    }
    return false;
  }
}

window.Player = Player;