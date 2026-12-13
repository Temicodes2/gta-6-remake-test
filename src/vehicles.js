// Vehicle Controller: Supercars, Police Cruisers, Muscle Cars with Drifting Physics
class VehicleManager {
  constructor(scene, colliders) {
    this.scene = scene;
    this.colliders = colliders;
    this.vehicles = [];
  }

  createCar(type = 'supercar', x = 0, z = 0, rot = 0) {
    const carGroup = new THREE.Group();
    let bodyColor = 0xff0055;
    let isPolice = false;

    if (type === 'police') {
      bodyColor = 0xffffff;
      isPolice = true;
    } else if (type === 'muscle') {
      bodyColor = 0xffaa00;
    } else if (type === 'exotic') {
      bodyColor = 0x00f0ff;
    }

    // Chassis / Main Body
    const bodyGeo = new THREE.BoxGeometry(2.2, 1.0, 4.8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.2,
      metalness: 0.8
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.8;
    body.castShadow = true;
    bodyGroupAdd(carGroup, body);

    // Cabin / Windshield
    const cabinGeo = new THREE.BoxGeometry(1.9, 0.75, 2.4);
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x111622,
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.85
    });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.45, -0.3);
    cabin.castShadow = true;
    carGroup.add(cabin);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.35, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

    const wheels = [];
    const wheelPositions = [
      [-1.15, 0.45, 1.5],  // front left
      [1.15, 0.45, 1.5],   // front right
      [-1.15, 0.45, -1.5], // rear left
      [1.15, 0.45, -1.5]   // rear right
    ];

    wheelPositions.forEach((pos) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(pos[0], pos[1], pos[2]);
      wheel.castShadow = true;
      carGroup.add(wheel);
      wheels.push(wheel);
    });

    // Headlights & Taillights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xffffea });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });

    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), headMat);
    headL.position.set(-0.75, 0.8, 2.41);
    const headR = headL.clone();
    headR.position.x = 0.75;
    carGroup.add(headL, headR);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), tailMat);
    tailL.position.set(-0.75, 0.8, -2.41);
    const tailR = tailL.clone();
    tailR.position.x = 0.75;
    carGroup.add(tailL, tailR);

    // Police Lightbar if police
    let sirenMesh = null;
    if (isPolice) {
      const barGeo = new THREE.BoxGeometry(1.4, 0.2, 0.3);
      const barMat = new THREE.MeshBasicMaterial({ color: 0xff0044 });
      sirenMesh = new THREE.Mesh(barGeo, barMat);
      sirenMesh.position.set(0, 1.95, -0.3);
      carGroup.add(sirenMesh);

      // Black doors style
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x050505 });
      const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 2.2), doorMat);
      doorL.position.set(-1.11, 0.8, 0);
      const doorR = doorL.clone();
      doorR.position.x = 1.11;
      carGroup.add(doorL, doorR);
    }

    carGroup.position.set(x, 0, z);
    carGroup.rotation.y = rot;
    this.scene.add(carGroup);

    const vehicleData = {
      group: carGroup,
      wheels: wheels,
      sirenMesh: sirenMesh,
      type: type,
      isPolice: isPolice,
      speed: 0,
      maxSpeed: isPolice ? 1.3 : 1.7,
      reverseMax: 0.5,
      accel: 0.035,
      brake: 0.045,
      friction: 0.985,
      steer: 0,
      steerSpeed: 0.04,
      nitro: 100,
      health: 100,
      collider: new THREE.Box3()
    };

    this.vehicles.push(vehicleData);
    return vehicleData;
  }

  update(delta, playerVehicle) {
    this.vehicles.forEach((v) => {
      // Animate wheels turning and rolling
      if (Math.abs(v.speed) > 0.001) {
        v.wheels.forEach((w) => {
          w.rotation.x += v.speed * 0.8;
        });
      }
      // Steer front wheels
      v.wheels[0].rotation.y = v.steer;
      v.wheels[1].rotation.y = v.steer;

      // Police flashing lightbar
      if (v.isPolice && v.sirenMesh) {
        const time = Date.now() * 0.01;
        v.sirenMesh.material.color.setHex(Math.sin(time) > 0 ? 0xff0022 : 0x0088ff);
      }

      // Update bounding box
      v.collider.setFromObject(v.group);
    });
  }

  getNearestCar(pos, maxDist = 5.0) {
    let nearest = null;
    let minDist = maxDist;
    for (let v of this.vehicles) {
      const d = v.group.position.distanceTo(pos);
      if (d < minDist) {
        minDist = d;
        nearest = v;
      }
    }
    return nearest;
  }
}

function bodyGroupAdd(g, m) {
  g.add(m);
}

window.VehicleManager = VehicleManager;