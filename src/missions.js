// Vice City Dynamic Mission System: Store Heists, Exotic Deliveries, Turf Defense
class MissionManager {
  constructor(scene, player, vehicleManager, policeManager) {
    this.scene = scene;
    this.player = player;
    this.vehicleManager = vehicleManager;
    this.policeManager = policeManager;

    this.activeMission = null;
    this.missions = [
      {
        id: 'store_heist',
        title: 'OCEAN BANK HEIST',
        desc: 'Drive to the Ocean Bank, take the loot and shake the 3-star wanted heat!',
        reward: 5000,
        targetPos: new THREE.Vector3(60, 0, -180),
        state: 'GO_TO_TARGET'
      },
      {
        id: 'supercar_theft',
        title: 'HIGH ROLLER JACK',
        desc: 'Steal the pink Cheetah supercar parked outside Club Malibu and store it!',
        reward: 8000,
        targetPos: new THREE.Vector3(-60, 0, 140),
        state: 'GO_TO_TARGET'
      }
    ];

    this.targetMarker = null;
    this.createTargetMarker();
  }

  createTargetMarker() {
    const geo = new THREE.CylinderGeometry(2.5, 2.5, 0.4, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff0077,
      transparent: true,
      opacity: 0.6
    });
    this.targetMarker = new THREE.Mesh(geo, mat);
    this.targetMarker.visible = false;
    this.scene.add(this.targetMarker);
  }

  startMission(index = 0) {
    this.activeMission = { ...this.missions[index] };
    const banner = document.getElementById('mission-box');
    const title = document.getElementById('mission-title');
    const desc = document.getElementById('mission-desc');

    if (banner && title && desc) {
      title.textContent = this.activeMission.title;
      desc.textContent = this.activeMission.desc;
      banner.classList.remove('hidden');
    }

    this.targetMarker.position.copy(this.activeMission.targetPos);
    this.targetMarker.position.y = 0.2;
    this.targetMarker.visible = true;
  }

  update(delta) {
    if (!this.activeMission) return;

    // Animate target checkpoint ring
    if (this.targetMarker.visible) {
      this.targetMarker.rotation.y += 0.02;
      this.targetMarker.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.1);
    }

    const dist = this.player.position.distanceTo(this.activeMission.targetPos);

    if (this.activeMission.state === 'GO_TO_TARGET' && dist < 5.0) {
      if (this.activeMission.id === 'store_heist') {
        // Trigger robbery alarm & 3-star wanted level
        this.policeManager.addHeat(45);
        this.activeMission.state = 'ESCAPE_POLICE';
        document.getElementById('mission-desc').textContent = 'Loot secured! EVADE THE POLICE to complete the heist!';
        this.targetMarker.visible = false;
      } else if (this.activeMission.id === 'supercar_theft') {
        // Spawn car
        this.vehicleManager.createCar('exotic', this.player.position.x + 3, this.player.position.z + 3);
        this.policeManager.addHeat(25);
        this.activeMission.state = 'ESCAPE_POLICE';
        document.getElementById('mission-desc').textContent = 'Lose the cops and hide the exotic supercar!';
        this.targetMarker.visible = false;
      }
    }

    // Check escape police condition
    if (this.activeMission.state === 'ESCAPE_POLICE' && this.policeManager.wantedStars === 0) {
      this.completeMission();
    }
  }

  completeMission() {
    this.player.money += this.activeMission.reward;
    document.getElementById('money-val').textContent = this.player.money.toLocaleString();

    const banner = document.getElementById('mission-box');
    const title = document.getElementById('mission-title');
    const desc = document.getElementById('mission-desc');

    if (title && desc) {
      title.textContent = 'MISSION PASSED';
      desc.textContent = `+$${this.activeMission.reward.toLocaleString()} REWARD ADDED`;
    }

    setTimeout(() => {
      if (banner) banner.classList.add('hidden');
      this.activeMission = null;
    }, 4000);
  }
}

window.MissionManager = MissionManager;