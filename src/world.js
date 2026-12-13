// Procedural Vice City 3D Map: Roads, Pastel Art-Deco Buildings, Palms, Ocean & Neon Lights
class World {
  constructor(scene) {
    this.scene = scene;
    this.buildings = [];
    this.colliders = [];
    this.spawnPoints = [];
    this.ocean = null;
    this.buildViceCity();
  }

  buildViceCity() {
    // 1. Ocean & Beach
    this.createOcean();

    // 2. Main Ground Terrain
    const groundGeo = new THREE.PlaneGeometry(800, 800);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1f2329,
      roughness: 0.85,
      metalness: 0.1
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 3. Sandy Beach Strip along east
    const beachGeo = new THREE.PlaneGeometry(160, 800);
    const beachMat = new THREE.MeshStandardMaterial({
      color: 0xe0cda9,
      roughness: 0.95
    });
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(160, 0.02, 0);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // 4. Roads Grid (Ocean Drive + Cross avenues)
    this.createRoadNetwork();

    // 5. Buildings (Ocean Beach Art Deco & Highrises)
    this.createSkyline();

    // 6. Tropical Palm Trees
    this.createPalmTrees();

    // 7. Ambient Neon Signs
    this.createNeonSigns();
  }

  createOcean() {
    const oceanGeo = new THREE.PlaneGeometry(600, 1000);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x005577,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.88
    });
    this.ocean = new THREE.Mesh(oceanGeo, oceanMat);
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.set(450, -0.4, 0);
    this.scene.add(this.ocean);
  }

  createRoadNetwork() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.7 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffd700 });

    // Ocean Drive (N-S boulevard)
    const oceanDrive = new THREE.Mesh(new THREE.PlaneGeometry(24, 700), roadMat);
    oceanDrive.rotation.x = -Math.PI / 2;
    oceanDrive.position.set(60, 0.04, 0);
    this.scene.add(oceanDrive);

    // Center divider on Ocean Drive
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 680), lineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(60, 0.05, 0);
    this.scene.add(centerLine);

    // 2nd Ave (Downtown N-S)
    const downtownAve = new THREE.Mesh(new THREE.PlaneGeometry(24, 700), roadMat);
    downtownAve.rotation.x = -Math.PI / 2;
    downtownAve.position.set(-60, 0.04, 0);
    this.scene.add(downtownAve);

    // Cross Streets (East - West)
    for (let z = -280; z <= 280; z += 140) {
      const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(360, 20), roadMat);
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.position.set(0, 0.045, z);
      this.scene.add(crossRoad);
    }
  }

  createSkyline() {
    const pastelColors = [
      0xfcb5d6, // Vice Pink
      0xa4ebf3, // Cyan Blue
      0xfff5a5, // Pastel Yellow
      0xe5c3ff, // Lavender
      0xffffff  // Art Deco White
    ];

    // City blocks matrix
    const blockX = [-180, -110, 0, 110];
    const blockZ = [-210, -70, 70, 210];

    blockX.forEach((bx) => {
      blockZ.forEach((bz) => {
        // Leave gaps for intersections
        if (Math.abs(bx) === 60) return;

        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const width = 22 + Math.random() * 14;
          const depth = 22 + Math.random() * 14;
          const isHighrise = bx < 0;
          const height = isHighrise ? 50 + Math.random() * 70 : 16 + Math.random() * 26;
          const color = pastelColors[Math.floor(Math.random() * pastelColors.length)];

          const geo = new THREE.BoxGeometry(width, height, depth);
          const mat = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.5,
            metalness: 0.15
          });

          const building = new THREE.Mesh(geo, mat);
          const offsetX = (Math.random() - 0.5) * 20;
          const offsetZ = (Math.random() - 0.5) * 30;
          building.position.set(bx + offsetX, height / 2, bz + offsetZ);
          building.castShadow = true;
          building.receiveShadow = true;
          this.scene.add(building);

          // Art-deco roof trim or neon bands
          this.addBuildingDetails(building, width, height, depth);

          // Store bounding collider box
          this.colliders.push(new THREE.Box3().setFromObject(building));
          this.buildings.push(building);
        }
      });
    });
  }

  addBuildingDetails(b, w, h, d) {
    // Glowing neon roof edge
    const neonGeo = new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4);
    const neonMat = new THREE.MeshBasicMaterial({
      color: Math.random() > 0.5 ? 0xff0077 : 0x00f0ff
    });
    const neon = new THREE.Mesh(neonGeo, neonMat);
    neon.position.set(b.position.x, h, b.position.z);
    this.scene.add(neon);

    // Storefront canopy on ground
    const canopyGeo = new THREE.BoxGeometry(w * 0.7, 0.5, 4);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xff0055 });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(b.position.x, 3.5, b.position.z + d / 2 + 2);
    this.scene.add(canopy);
  }

  createPalmTrees() {
    const palmMatTrunk = new THREE.MeshStandardMaterial({ color: 0x5a432b, roughness: 0.9 });
    const palmMatLeaves = new THREE.MeshStandardMaterial({ color: 0x229944, roughness: 0.6 });

    // Along Ocean Drive sidewalk (x = 76 and x = 46)
    for (let z = -320; z <= 320; z += 24) {
      this.spawnPalm(76, z, palmMatTrunk, palmMatLeaves);
      this.spawnPalm(44, z, palmMatTrunk, palmMatLeaves);
    }
  }

  spawnPalm(x, z, matT, matL) {
    const trunkH = 10 + Math.random() * 4;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, trunkH, 6), matT);
    trunk.position.set(x, trunkH / 2, z);
    trunk.rotation.z = (Math.random() - 0.5) * 0.15;
    trunk.castShadow = true;
    this.scene.add(trunk);

    // Leaves crown
    for (let i = 0; i < 6; i++) {
      const leafGeo = new THREE.ConeGeometry(2.5, 6, 4);
      const leaf = new THREE.Mesh(leafGeo, matL);
      leaf.position.set(x, trunkH, z);
      leaf.rotation.x = Math.PI / 3;
      leaf.rotation.y = (i * Math.PI) / 3;
      leaf.castShadow = true;
      this.scene.add(leaf);
    }
  }

  createNeonSigns() {
    const texts = ['HOTEL OCEAN', 'CLUB MALIBU', 'VICE CASINO', 'FLAMINGO'];
    texts.forEach((txt, idx) => {
      const light = new THREE.PointLight(idx % 2 === 0 ? 0xff0077 : 0x00f0ff, 2, 40);
      light.position.set(70, 8, -150 + idx * 100);
      this.scene.add(light);
    });
  }

  update(delta) {
    if (this.ocean) {
      // Subtle tide movement
      this.ocean.position.y = -0.4 + Math.sin(Date.now() * 0.0015) * 0.1;
    }
  }
}

window.World = World;