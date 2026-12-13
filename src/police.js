// Vice City Police Department (VCPD) AI Chase System
class PoliceManager {
  constructor(scene, player, vehicleManager) {
    this.scene = scene;
    this.player = player;
    this.vehicleManager = vehicleManager;

    this.wantedStars = 0;
    this.heat = 0;
    this.cops = [];
    this.lastSpawnTime = 0;
    this.lastShootTime = 0;
  }

  addHeat(amount) {
    this.heat += amount;
    const oldStars = this.wantedStars;
    if (this.heat > 100) this.wantedStars = 5;
    else if (this.heat > 70) this.wantedStars = 4;
    else if (this.heat > 40) this.wantedStars = 3;
    else if (this.heat > 20) this.wantedStars = 2;
    else if (this.heat > 5) this.wantedStars = 1;
    else this.wantedStars = 0;

    this.updateHUD();
    if (this.wantedStars > oldStars) {
      window.soundManager.updateSiren(this.wantedStars);
    }
  }

  updateHUD() {
    const starContainer = document.getElementById('wanted-stars');
    if (!starContainer) return;
    const stars = starContainer.querySelectorAll('.star');
    stars.forEach((star, idx) => {
      if (idx < this.wantedStars) {
        star.classList.add('active');
      } else {
        star.classList.remove('active');
      }
    });
  }

  spawnPoliceCruiser() {
    // Spawn ahead or behind player on the roads
    const angle = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 40;
    const spawnX = this.player.position.x + Math.cos(angle) * dist;
    const spawnZ = this.player.position.z + Math.sin(angle) * dist;

    const cruiser = this.vehicleManager.createCar('police', spawnX, spawnZ);
    cruiser.maxSpeed = 1.25;

    this.cops.push({
      vehicle: cruiser,
      lastShot: 0
    });
  }

  update(delta) {
    // Passive heat decay if far away
    if (this.wantedStars > 0) {
      // Spawn cops based on wanted stars
      const maxCops = this.wantedStars * 2;
      const now = Date.now();
      if (this.cops.length < maxCops && now - this.lastSpawnTime > 4000) {
        this.spawnPoliceCruiser();
        this.lastSpawnTime = now;
      }
    }

    // AI navigation towards player
    for (let i = this.cops.length - 1; i >= 0; i--) {
      const cop = this.cops[i];
      const car = cop.vehicle;
      const dist = car.group.position.distanceTo(this.player.position);

      // Despawn if lost
      if (dist > 300) {
        this.scene.remove(car.group);
        this.cops.splice(i, 1);
        continue;
      }

      if (this.wantedStars > 0) {
        // Point towards player
        const targetAngle = Math.atan2(
          this.player.position.x - car.group.position.x,
          this.player.position.z - car.group.position.z
        );

        // Turn towards player smoothly
        let diff = targetAngle - car.group.rotation.y;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        car.group.rotation.y += Math.sign(diff) * 0.04;

        // Drive towards
        car.speed = Math.min(car.speed + car.accel, car.maxSpeed);
        const forward = new THREE.Vector3(0, 0, car.speed).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.group.rotation.y);
        car.group.position.add(forward);

        // Ramming damage to player
        if (dist < 4.5) {
          if (this.player.isDriving) {
            this.player.currentVehicle.speed *= 0.5;
            this.player.takeDamage(5);
            window.soundManager.playCrash();
          } else {
            this.player.takeDamage(15);
          }
        }

        // Cops shooting if within range
        const now = Date.now();
        if (dist < 35 && now - cop.lastShot > 1400) {
          cop.lastShot = now;
          window.soundManager.playGunshot();
          if (Math.random() > 0.4) {
            this.player.takeDamage(12);
          }
        }
      }
    }
  }
}

window.PoliceManager = PoliceManager;