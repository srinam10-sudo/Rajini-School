import * as THREE from 'three';
import {
  createBasketballCourtTexture,
  createContactShadowTexture,
  createCrosswalkTexture,
  createLawnTexture,
  createRoadTexture,
  createSchoolSignTexture,
  createThaiFlagTexture,
  createWalkwayTexture,
} from './textures';

export interface AnimatedVehicle {
  mesh: THREE.Group;
  speed: number;
  minX: number;
  maxX: number;
  direction: 1 | -1;
}

export interface CampusSceneRefs {
  campusRoot: THREE.Group;
  clickables: THREE.Object3D[];
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  nightPointLights: THREE.PointLight[];
  flagMesh: THREE.Mesh;
  flagGeometry: THREE.PlaneGeometry;
  flagBasePositions: Float32Array;
  riverMesh: THREE.Mesh;
  riverGeometry: THREE.PlaneGeometry;
  riverBasePositions: Float32Array;
  vehicles: AnimatedVehicle[];
  boats: AnimatedVehicle[];
  swingsGroup: THREE.Group;
  starsPoints: THREE.Points;
  starsMaterial: THREE.PointsMaterial;
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Mesh;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  ambientLight: THREE.AmbientLight;
  highlightMeshes: Map<string, THREE.MeshStandardMaterial[]>;
  dispose: () => void;
}

function tagLocation(group: THREE.Object3D, locationId: string, clickables: THREE.Object3D[]) {
  group.userData.locationId = locationId;
  group.traverse((child) => {
    child.userData.locationId = locationId;
  });
  clickables.push(group);
}

interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  stories: number;
  wallColor: number;
  trimColor: number;
  roofColor: number;
  roofStyle?: 'hipped' | 'gable' | 'heritage';
  orientZ?: boolean; // true if windows primarily face +-X (long along Z)
  hasPortico?: 'front' | 'back' | 'left' | 'right' | 'none';
}

export function buildRajiniCampus(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): CampusSceneRefs {
  const campusRoot = new THREE.Group();
  scene.add(campusRoot);

  const clickables: THREE.Object3D[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const nightPointLights: THREE.PointLight[] = [];
  const highlightMeshes = new Map<string, THREE.MeshStandardMaterial[]>();
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  // Shared materials
  const shadowTex = trackTex(createContactShadowTexture());
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
    })
  );

  const windowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.14,
      metalness: 0.25,
      emissive: new THREE.Color(0xffcf5c),
      emissiveIntensity: 0,
    })
  );
  windowMaterials.push(windowMat);

  const heritageWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.16,
      metalness: 0.2,
      emissive: new THREE.Color(0xffb703),
      emissiveIntensity: 0,
    })
  );
  windowMaterials.push(heritageWindowMat);

  const lampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.2,
      metalness: 0.0,
      emissive: new THREE.Color(0xffd166),
      emissiveIntensity: 0.15,
    })
  );
  lampBulbMaterials.push(lampBulbMat);

  const floodBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.15,
      metalness: 0.1,
      emissive: new THREE.Color(0xfffbeb),
      emissiveIntensity: 0.15,
    })
  );
  lampBulbMaterials.push(floodBulbMat);

  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.72,
    })
  );

  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.85,
    })
  );

  const whiteStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.8,
      metalness: 0.05,
    })
  );

  // Register building wall materials for subtle selection feedback
  const registerHighlight = (locId: string, mat: THREE.MeshStandardMaterial) => {
    const arr = highlightMeshes.get(locId) ?? [];
    arr.push(mat);
    highlightMeshes.set(locId, arr);
  };

  // =========================================================================
  // 1. LIGHTING RIG & CELESTIAL BODIES
  // =========================================================================
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x7bc96f, 0.85);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.8);
  sunLight.position.set(45, 70, 35);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    const d = 62;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 180;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
  }
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Sun & Moon visual orbs in sky
  const sunMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(4.5, 16, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }))
  );
  scene.add(sunMesh);

  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.2, 16, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }))
  );
  scene.add(moonMesh);

  // Starfield dome
  const starCount = 320;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 165;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 15;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starsMaterial = trackMat(
    new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const starsPoints = new THREE.Points(starGeo, starsMaterial);
  scene.add(starsPoints);

  // =========================================================================
  // 2. SURROUNDING GROUND, CAMPUS BASE, ROAD & CHAO PHRAYA RIVER
  // =========================================================================
  // Extended lush low-poly backdrop ground (prevents floating box void)
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(460, 460)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8ad47f,
        roughness: 0.95,
        metalness: 0.0,
      })
    )
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.25;
  outerGround.receiveShadow = true;
  campusRoot.add(outerGround);

  // Main campus paved terrace
  const campusBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(98, 0.5, 64)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5efe6,
        roughness: 0.9,
        metalness: 0.02,
      })
    )
  );
  campusBase.position.set(0, -0.25, 0);
  campusBase.receiveShadow = true;
  campusRoot.add(campusBase);

  // Subtle decorative plaza apron around statue & flagpole
  const centralPlaza = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(42, 0.08, 26)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef6ea,
        roughness: 0.85,
        metalness: 0.02,
      })
    )
  );
  centralPlaza.position.set(14, 0.02, 10);
  centralPlaza.receiveShadow = true;
  campusRoot.add(centralPlaza);

  // Front Sidewalk (Z = 31.5 to 34)
  const sidewalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(180, 0.16, 3.2)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.88,
        metalness: 0.02,
      })
    )
  );
  sidewalk.position.set(0, 0.04, 32.6);
  sidewalk.receiveShadow = true;
  campusRoot.add(sidewalk);

  // Front Main Road (ถนนใหญ่)
  const roadTex = trackTex(createRoadTexture(maxAnisotropy));
  const road = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(280, 10.5)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.85,
        metalness: 0.04,
      })
    )
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.03, 39.2);
  road.receiveShadow = true;
  campusRoot.add(road);

  // Crosswalk in front of school gate
  const crosswalkTex = trackTex(createCrosswalkTexture(maxAnisotropy));
  const crosswalk = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.4, 9.6)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: crosswalkTex,
        roughness: 0.84,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  crosswalk.rotation.x = -Math.PI / 2;
  crosswalk.position.set(-8, 0.05, 39.2);
  crosswalk.receiveShadow = true;
  campusRoot.add(crosswalk);

  // Chao Phraya River (แม่น้ำเจ้าพระยา) at the back (-Z)
  const riverGroup = new THREE.Group();
  campusRoot.add(riverGroup);

  // Concrete embankment & riverside promenade
  const promenade = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(102, 0.7, 3.4)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe7dfd3,
        roughness: 0.82,
        metalness: 0.02,
      })
    )
  );
  promenade.position.set(0, -0.05, -31.8);
  promenade.receiveShadow = true;
  riverGroup.add(promenade);

  // Riverside white balustrade posts & rail
  const railBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(98, 0.14, 0.18)),
    whiteStoneMat
  );
  railBar.position.set(0, 0.95, -33.2);
  railBar.castShadow = true;
  riverGroup.add(railBar);

  for (let rx = -48; rx <= 48; rx += 4) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 1.0, 0.28)),
      whiteStoneMat
    );
    post.position.set(rx, 0.5, -33.2);
    post.castShadow = true;
    riverGroup.add(post);
  }

  // Animated water mesh
  const riverGeo = trackGeo(new THREE.PlaneGeometry(320, 48, 64, 16));
  riverGeo.rotateX(-Math.PI / 2);
  const riverBasePositions = new Float32Array(
    (riverGeo.attributes.position.array as Float32Array).length
  );
  riverBasePositions.set(riverGeo.attributes.position.array as Float32Array);

  const riverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.22,
      metalness: 0.35,
      flatShading: true,
    })
  );
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.set(0, -0.45, -57.5);
  riverMesh.receiveShadow = true;
  riverGroup.add(riverMesh);
  tagLocation(riverGroup, 'chao-phraya', clickables);

  // Opposite riverbank & distant low-poly skyline across Chao Phraya
  const farBank = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(340, 1.4, 30)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x79c672,
        roughness: 0.95,
      })
    )
  );
  farBank.position.set(0, -0.4, -96);
  campusRoot.add(farBank);

  const skylineColors = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xe2e8f0];
  for (let sx = -95; sx <= 95; sx += 14) {
    const h = 5 + ((Math.abs(sx * 17) % 11));
    const w = 6 + ((Math.abs(sx * 7) % 4));
    const block = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, 6)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: skylineColors[Math.abs(sx) % skylineColors.length],
          roughness: 0.85,
        })
      )
    );
    block.position.set(sx + (sx % 3), h / 2 - 0.1, -90 - (Math.abs(sx) % 8));
    campusRoot.add(block);
  }

  // =========================================================================
  // 3. COMPOSITE BUILDING FACTORY (Multi-part cute low-poly architecture)
  // =========================================================================
  function createCampusBuilding(spec: BuildingSpec): THREE.Group {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);

    const floorH = 2.8;
    const totalH = spec.stories * floorH;
    const plinthH = 0.45;

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.wallColor,
        roughness: 0.84,
        metalness: 0.02,
      })
    );
    registerHighlight(spec.id, wallMat);

    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.trimColor,
        roughness: 0.65,
        metalness: 0.05,
      })
    );

    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.roofColor,
        roughness: 0.52,
        metalness: 0.08,
      })
    );

    // 1. Grounded stone foundation plinth
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width + 0.5, plinthH, spec.depth + 0.5)),
      whiteStoneMat
    );
    plinth.position.y = plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. Main building mass
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width, totalH, spec.depth)),
      wallMat
    );
    body.position.y = plinthH + totalH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 3. Floor cornice bands (between stories)
    for (let s = 1; s <= spec.stories; s++) {
      const band = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width + 0.25, 0.2, spec.depth + 0.25)),
        trimMat
      );
      band.position.y = plinthH + s * floorH;
      band.castShadow = true;
      group.add(band);
    }

    // 4. Windows along both long faces (and end faces)
    const winMat = spec.roofStyle === 'heritage' ? heritageWindowMat : windowMat;
    const winGeo = trackGeo(new THREE.BoxGeometry(1.15, 1.35, 0.14));
    const frameGeo = trackGeo(new THREE.BoxGeometry(1.36, 1.56, 0.08));

    const longLen = spec.orientZ ? spec.depth : spec.width;
    const shortLen = spec.orientZ ? spec.width : spec.depth;
    const countLong = Math.max(2, Math.floor((longLen - 2.2) / 2.6));
    const stepLong = (longLen - 2.4) / Math.max(1, countLong - 1);

    for (let s = 0; s < spec.stories; s++) {
      const wy = plinthH + s * floorH + floorH * 0.54;
      for (let i = 0; i < countLong; i++) {
        const offset = countLong === 1 ? 0 : -(longLen - 2.4) / 2 + i * stepLong;

        for (const side of [-1, 1]) {
          const frame = new THREE.Mesh(frameGeo, trimMat);
          const pane = new THREE.Mesh(winGeo, winMat);
          if (spec.orientZ) {
            frame.rotation.y = Math.PI / 2;
            pane.rotation.y = Math.PI / 2;
            frame.position.set(side * (shortLen / 2 + 0.03), wy, offset);
            pane.position.set(side * (shortLen / 2 + 0.07), wy, offset);
          } else {
            frame.position.set(offset, wy, side * (shortLen / 2 + 0.03));
            pane.position.set(offset, wy, side * (shortLen / 2 + 0.07));
          }
          group.add(frame, pane);
        }
      }
    }

    // 5. Roof (Pitched low-poly hipped / heritage tiered roof)
    const roofBaseY = plinthH + totalH + 0.1;
    const roofH = spec.roofStyle === 'heritage' ? 2.8 : 2.1;

    // Lower eave overhang
    const eave = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width + 1.0, 0.28, spec.depth + 1.0)),
      whiteStoneMat
    );
    eave.position.y = roofBaseY + 0.14;
    eave.castShadow = true;
    group.add(eave);

    // Pitched hipped roof using tapered 4-sided pyramid/extruded prism
    const isLongX = spec.width >= spec.depth;
    const maxW = isLongX ? spec.width + 0.8 : spec.depth + 0.8;
    const minD = isLongX ? spec.depth + 0.8 : spec.width + 0.8;

    const hipShape = new THREE.Shape();
    hipShape.moveTo(-minD / 2, 0);
    hipShape.lineTo(minD / 2, 0);
    hipShape.lineTo(0, roofH);
    hipShape.closePath();

    const extrudeLen = Math.max(2, maxW - minD * 0.45);
    const roofGeo = trackGeo(
      new THREE.ExtrudeGeometry(hipShape, {
        depth: extrudeLen,
        bevelEnabled: false,
      })
    );
    roofGeo.translate(0, 0, -extrudeLen / 2);

    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.position.y = roofBaseY + 0.25;
    if (isLongX) {
      roofMesh.rotation.y = Math.PI / 2;
    }
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    // Cute end slope caps & ridge crest
    const capRadius = minD * 0.56;
    const cap1 = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(capRadius, roofH, 4)),
      roofMat
    );
    cap1.rotation.y = Math.PI / 4;
    cap1.position.set(
      isLongX ? extrudeLen / 2 : 0,
      roofBaseY + 0.25 + roofH / 2,
      isLongX ? 0 : extrudeLen / 2
    );
    cap1.castShadow = true;

    const cap2 = cap1.clone();
    cap2.position.set(
      isLongX ? -extrudeLen / 2 : 0,
      roofBaseY + 0.25 + roofH / 2,
      isLongX ? 0 : -extrudeLen / 2
    );
    group.add(cap1, cap2);

    // Golden or trim ridge bar
    const ridge = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          isLongX ? extrudeLen + 0.4 : 0.24,
          0.22,
          isLongX ? 0.24 : extrudeLen + 0.4
        )
      ),
      spec.roofStyle === 'heritage' ? goldTrimMat : trimMat
    );
    ridge.position.y = roofBaseY + 0.25 + roofH + 0.05;
    group.add(ridge);

    // Heritage portico / front pediment if requested
    if (spec.hasPortico && spec.hasPortico !== 'none') {
      const portico = new THREE.Group();
      const pw = 5.4;
      const pd = 1.8;
      const ph = floorH * 1.45;
      const pBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pw, plinthH, pd)),
        whiteStoneMat
      );
      pBase.position.y = plinthH / 2;
      portico.add(pBase);

      for (const cx of [-pw / 2 + 0.45, pw / 2 - 0.45]) {
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.24, 0.28, ph, 10)),
          whiteStoneMat
        );
        col.position.set(cx, plinthH + ph / 2, pd / 2 - 0.35);
        col.castShadow = true;
        portico.add(col);
      }

      const pCanopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pw + 0.4, 0.35, pd + 0.3)),
        trimMat
      );
      pCanopy.position.set(0, plinthH + ph + 0.17, 0);
      pCanopy.castShadow = true;
      portico.add(pCanopy);

      const pedRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(pw * 0.58, 1.4, 4)),
        roofMat
      );
      pedRoof.rotation.y = Math.PI / 4;
      pedRoof.position.set(0, plinthH + ph + 0.9, 0);
      pedRoof.castShadow = true;
      portico.add(pedRoof);

      if (spec.hasPortico === 'front') {
        portico.position.set(0, 0, spec.depth / 2 + pd / 2 - 0.1);
      } else if (spec.hasPortico === 'back') {
        portico.rotation.y = Math.PI;
        portico.position.set(0, 0, -spec.depth / 2 - pd / 2 + 0.1);
      } else if (spec.hasPortico === 'left') {
        portico.rotation.y = -Math.PI / 2;
        portico.position.set(-spec.width / 2 - pd / 2 + 0.1, 0, 0);
      } else if (spec.hasPortico === 'right') {
        portico.rotation.y = Math.PI / 2;
        portico.position.set(spec.width / 2 + pd / 2 - 0.1, 0, 0);
      }
      group.add(portico);
    }

    campusRoot.add(group);
    return group;
  }

  // =========================================================================
  // 4. LEFT ZONE: U-SHAPED CLASSROOM COMPLEX + SUTTHISIRI + COURTYARD LAWNS
  // =========================================================================
  // 4A. อาคารเรียนสุทธิสิริ (Far left vertical building)
  const sutthisiri = createCampusBuilding({
    id: 'sutthisiri',
    x: -42,
    z: 0,
    width: 6.8,
    depth: 51,
    stories: 3,
    wallColor: 0xfff8ee,
    trimColor: 0xf4a261,
    roofColor: 0xe76f51,
    orientZ: true,
    hasPortico: 'right',
  });
  tagLocation(sutthisiri, 'sutthisiri', clickables);

  // 4B. อาคารตัว U (Back riverside wing + Front road wing + Inner right wing + 2 lawns)
  const uCourtyardGroup = new THREE.Group();
  campusRoot.add(uCourtyardGroup);

  const uBackWing = createCampusBuilding({
    id: 'u-courtyard',
    x: -25.5,
    z: -22.2,
    width: 26,
    depth: 6.2,
    stories: 3,
    wallColor: 0xfffbeb,
    trimColor: 0xf59e0b,
    roofColor: 0xe76f51,
    hasPortico: 'front',
  });
  uCourtyardGroup.add(uBackWing);

  const uFrontWing = createCampusBuilding({
    id: 'u-courtyard',
    x: -27,
    z: 22.2,
    width: 23,
    depth: 6.2,
    stories: 2,
    wallColor: 0xfffbeb,
    trimColor: 0xf59e0b,
    roofColor: 0xe76f51,
    hasPortico: 'front',
  });
  uCourtyardGroup.add(uFrontWing);

  const uInnerWing = createCampusBuilding({
    id: 'u-courtyard',
    x: -15.6,
    z: -5.5,
    width: 5.8,
    depth: 18,
    stories: 2,
    wallColor: 0xfffbeb,
    trimColor: 0xf59e0b,
    roofColor: 0xe76f51,
    orientZ: true,
    hasPortico: 'left',
  });
  uCourtyardGroup.add(uInnerWing);

  // Two lush green lawns inside the U courtyard (สนามหญ้า & ลานเขียว)
  const lawnTex = trackTex(createLawnTexture(maxAnisotropy));
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: lawnTex,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  for (const lz of [-9.2, 8.2]) {
    const border = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14.2, 0.22, 13.6)),
      whiteStoneMat
    );
    border.position.set(-28.5, 0.09, lz);
    border.receiveShadow = true;
    uCourtyardGroup.add(border);

    const grass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(13.2, 0.28, 12.6)),
      lawnMat
    );
    grass.position.set(-28.5, 0.12, lz);
    grass.receiveShadow = true;
    uCourtyardGroup.add(grass);

    // Cute courtyard wooden benches
    for (const bx of [-33, -24]) {
      const bench = new THREE.Group();
      bench.position.set(bx, 0.26, lz);
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.14, 2.6)), woodMat);
      seat.position.y = 0.45;
      seat.castShadow = true;
      const leg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.45, 0.2)), darkMetalMat);
      leg1.position.set(0, 0.22, -0.95);
      const leg2 = leg1.clone();
      leg2.position.z = 0.95;
      bench.add(seat, leg1, leg2);
      uCourtyardGroup.add(bench);
    }
  }
  tagLocation(uCourtyardGroup, 'u-courtyard', clickables);

  // =========================================================================
  // 5. FRONT ENTRANCE: GATE, SCHOOL SIGN & WALKWAY
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-8, 0, 30.8);
  campusRoot.add(gateGroup);

  // Left & Right Stone Pillars
  const pillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  registerHighlight('gate', pillarMat);

  for (const px of [-4.6, 4.6]) {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.8, 1.7)), whiteStoneMat);
    base.position.set(px, 0.4, 0);
    base.castShadow = true;
    const shaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 4.6, 1.25)), pillarMat);
    shaft.position.set(px, 3.1, 0);
    shaft.castShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 1.1, 4)), goldTrimMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px, 5.95, 0);
    cap.castShadow = true;
    gateGroup.add(base, shaft, cap);
  }

  // Overhead School Sign Beam ("โรงเรียนราชินี")
  const signTex = trackTex(createSchoolSignTexture(maxAnisotropy));
  const signBoardFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 2.2, 0.55)),
    goldTrimMat
  );
  signBoardFrame.position.set(0, 5.4, 0);
  signBoardFrame.castShadow = true;
  gateGroup.add(signBoardFrame);

  const signFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.35,
      metalness: 0.15,
      emissive: new THREE.Color(0x1e3a8a),
      emissiveIntensity: 0.1,
    })
  );
  windowMaterials.push(signFaceMat);

  const signFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.9, 1.95)), signFaceMat);
  signFront.position.set(0, 5.4, 0.29);
  const signBack = signFront.clone();
  signBack.rotation.y = Math.PI;
  signBack.position.z = -0.29;
  gateGroup.add(signFront, signBack);

  // Cute Guard Pavilion beside gate
  const guardHouse = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 2.6, 2.6)),
    pillarMat
  );
  guardHouse.position.set(-7.3, 1.3, -1.2);
  guardHouse.castShadow = true;
  const guardRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.3, 1.4, 4)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 }))
  );
  guardRoof.rotation.y = Math.PI / 4;
  guardRoof.position.set(-7.3, 3.3, -1.2);
  guardRoof.castShadow = true;
  gateGroup.add(guardHouse, guardRoof);

  // Front perimeter decorative fence along the road
  const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.5 }));
  for (const fx of [-45, -39, -33, -27, -21, -15, 2, 10, 18, 26, 34, 42]) {
    const fPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 2.1, 0.55)), whiteStoneMat);
    fPost.position.set(fx - (-8), 1.05, 0.2);
    fPost.castShadow = true;
    gateGroup.add(fPost);
  }
  const fenceRailLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(33, 0.9, 0.14)), fenceMat);
  fenceRailLeft.position.set(-22.5, 1.0, 0.2);
  const fenceRailRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 0.9, 0.14)), fenceMat);
  fenceRailRight.position.set(27.5, 1.0, 0.2);
  gateGroup.add(fenceRailLeft, fenceRailRight);

  // Walkway (ทางเดิน) leading from gate into central plaza
  const walkwayTex = trackTex(createWalkwayTexture(maxAnisotropy));
  const walkway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.2, 0.1, 25)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: walkwayTex,
        roughness: 0.82,
      })
    )
  );
  walkway.position.set(0, 0.05, -13.5);
  walkway.receiveShadow = true;
  gateGroup.add(walkway);
  tagLocation(gateGroup, 'gate', clickables);

  // =========================================================================
  // 6. CENTER ZONE: QUEEN STATUE, PLAYGROUND, FLAGPOLE, SAWANG WATTHANA, HEALTH GARDEN
  // =========================================================================
  // 6A. รูปปั้นพระพันปี (Queen Memorial Statue)
  const statueGroup = new THREE.Group();
  statueGroup.position.set(2.5, 0, 10.5);
  campusRoot.add(statueGroup);

  const statuePlinth1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.4, 4.8, 0.45, 8)),
    whiteStoneMat
  );
  statuePlinth1.position.y = 0.225;
  statuePlinth1.receiveShadow = true;
  statuePlinth1.castShadow = true;

  const statuePlinth2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.45, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }))
  );
  statuePlinth2.position.y = 0.675;
  statuePlinth2.castShadow = true;

  const pedestal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 2.6, 2.4)),
    whiteStoneMat
  );
  pedestal.position.y = 2.15;
  pedestal.castShadow = true;
  registerHighlight('statue', whiteStoneMat);

  const pedestalTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.7, 0.28, 2.7)),
    goldTrimMat
  );
  pedestalTrim.position.y = 3.55;

  // Stylized dignified low-poly royal bronze-gold figure
  const statueBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.82,
    })
  );
  const skirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 1.02, 1.8, 10)),
    statueBronzeMat
  );
  skirt.position.y = 4.6;
  skirt.castShadow = true;

  const torso = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.48, 0.6, 1.1, 10)),
    statueBronzeMat
  );
  torso.position.y = 5.95;
  torso.castShadow = true;

  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.38, 12, 12)),
    statueBronzeMat
  );
  head.position.y = 6.82;
  head.castShadow = true;

  const crown = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.28, 0.72, 8)),
    goldTrimMat
  );
  crown.position.y = 7.45;

  // 4 golden corner flower urns
  for (const [ux, uz] of [
    [-3.1, -3.1],
    [3.1, -3.1],
    [-3.1, 3.1],
    [3.1, 3.1],
  ]) {
    const urn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.45, 0.3, 0.6, 8)),
      goldTrimMat
    );
    urn.position.set(ux, 0.6, uz);
    const bush = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(0.55, 0)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.85 }))
    );
    bush.position.set(ux, 1.05, uz);
    statueGroup.add(urn, bush);
  }

  statueGroup.add(
    statuePlinth1,
    statuePlinth2,
    pedestal,
    pedestalTrim,
    skirt,
    torso,
    head,
    crown
  );
  tagLocation(statueGroup, 'statue', clickables);

  // 6B. สนามเด็กเล่น (Playground)
  const playgroundGroup = new THREE.Group();
  playgroundGroup.position.set(16, 0, 10.5);
  campusRoot.add(playgroundGroup);

  const playMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.88 })
  );
  registerHighlight('playground', playMat);
  const playFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.6, 0.14, 13.6)),
    playMat
  );
  playFloor.position.y = 0.07;
  playFloor.receiveShadow = true;
  playgroundGroup.add(playFloor);

  const innerTurf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.8, 0.16, 11.8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.85 }))
  );
  innerTurf.position.y = 0.09;
  innerTurf.receiveShadow = true;
  playgroundGroup.add(innerTurf);

  // Slide tower
  const slideTower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 3.2, 2.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 }))
  );
  slideTower.position.set(-3.2, 1.7, -2.6);
  slideTower.castShadow = true;
  const slideRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.9, 1.3, 4)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 }))
  );
  slideRoof.rotation.y = Math.PI / 4;
  slideRoof.position.set(-3.2, 3.95, -2.6);
  const slideChute = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.3, 0.25, 4.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }))
  );
  slideChute.position.set(-3.2, 1.4, 0.4);
  slideChute.rotation.x = 0.52;
  slideChute.castShadow = true;
  playgroundGroup.add(slideTower, slideRoof, slideChute);

  // Swing set (with animated swinging seats)
  const swingFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
  );
  const topBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 8)),
    swingFrameMat
  );
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(2.5, 3.4, -2.6);
  playgroundGroup.add(topBar);

  for (const [lx, lz, rotX] of [
    [0.1, -3.4, 0.25],
    [0.1, -1.8, -0.25],
    [4.9, -3.4, 0.25],
    [4.9, -1.8, -0.25],
  ] as const) {
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.7, 8)),
      swingFrameMat
    );
    leg.position.set(lx, 1.75, lz);
    leg.rotation.x = rotX;
    leg.castShadow = true;
    playgroundGroup.add(leg);
  }

  const swingsGroup = new THREE.Group();
  swingsGroup.position.set(2.5, 3.4, -2.6);
  for (const sx of [-1.1, 1.1]) {
    const seatGroup = new THREE.Group();
    seatGroup.position.set(sx, 0, 0);
    const rope1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6)), darkMetalMat);
    rope1.position.set(-0.35, -1.15, 0);
    const rope2 = rope1.clone();
    rope2.position.x = 0.35;
    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.12, 0.45)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }))
    );
    seat.position.y = -2.3;
    seatGroup.add(rope1, rope2, seat);
    swingsGroup.add(seatGroup);
  }
  playgroundGroup.add(swingsGroup);

  // Cute colorful seesaw & climbing dome
  const seesawBase = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.6, 0.9, 4)),
    darkMetalMat
  );
  seesawBase.position.set(2.5, 0.5, 2.8);
  const seesawPlank = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.18, 0.65)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.5 }))
  );
  seesawPlank.position.set(2.5, 1.0, 2.8);
  seesawPlank.rotation.z = 0.18;
  seesawPlank.castShadow = true;

  const dome = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(1.7, 1)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        roughness: 0.4,
        wireframe: true,
      })
    )
  );
  dome.position.set(-3.0, 0.3, 3.2);
  playgroundGroup.add(seesawBase, seesawPlank, dome);
  tagLocation(playgroundGroup, 'playground', clickables);

  // 6C. เสาธงชาติ (National Flagpole)
  const flagpoleGroup = new THREE.Group();
  flagpoleGroup.position.set(28.5, 0, 11.5);
  campusRoot.add(flagpoleGroup);

  for (let tier = 0; tier < 3; tier++) {
    const r = 2.8 - tier * 0.65;
    const step = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r - 0.1, r, 0.42, 8)),
      whiteStoneMat
    );
    step.position.y = 0.21 + tier * 0.42;
    step.castShadow = true;
    step.receiveShadow = true;
    flagpoleGroup.add(step);
  }

  const poleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.9,
    })
  );
  registerHighlight('flagpole', poleMat);

  const pole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 15.8, 12)),
    poleMat
  );
  pole.position.y = 1.26 + 7.9;
  pole.castShadow = true;
  flagpoleGroup.add(pole);

  const finial = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.32, 12, 12)),
    goldTrimMat
  );
  finial.position.y = 17.25;
  flagpoleGroup.add(finial);

  // Animated waving Thai flag
  const flagTex = trackTex(createThaiFlagTexture(maxAnisotropy));
  const flagGeo = trackGeo(new THREE.PlaneGeometry(4.2, 2.7, 18, 10));
  flagGeo.translate(2.1, 0, 0); // Pivot from left edge attached to pole
  const flagBasePositions = new Float32Array(
    (flagGeo.attributes.position.array as Float32Array).length
  );
  flagBasePositions.set(flagGeo.attributes.position.array as Float32Array);

  const flagMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: flagTex,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.15, 15.5, 0);
  flagMesh.castShadow = true;
  flagpoleGroup.add(flagMesh);
  tagLocation(flagpoleGroup, 'flagpole', clickables);

  // 6D. อาคารสว่างวัฒนา และสวนสุขภาพ (Sawang Watthana twin wings + Health Garden)
  const sawangGroup = new THREE.Group();
  campusRoot.add(sawangGroup);

  const sawangFront = createCampusBuilding({
    id: 'sawang-watthana',
    x: 4.5,
    z: -4.2,
    width: 16,
    depth: 6.4,
    stories: 3,
    wallColor: 0xf0fdf4,
    trimColor: 0x14b8a6,
    roofColor: 0x0f766e,
    hasPortico: 'front',
  });
  const sawangBack = createCampusBuilding({
    id: 'sawang-watthana',
    x: 4.5,
    z: -21.8,
    width: 16,
    depth: 6.4,
    stories: 3,
    wallColor: 0xf0fdf4,
    trimColor: 0x14b8a6,
    roofColor: 0x0f766e,
    hasPortico: 'back',
  });
  sawangGroup.add(sawangFront, sawangBack);

  // Health Garden (สวนสุขภาพ) between the two Sawang Watthana wings
  const gardenLawn = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.2, 0.16, 7.8)),
    lawnMat
  );
  gardenLawn.position.set(4.5, 0.08, -13);
  gardenLawn.receiveShadow = true;
  sawangGroup.add(gardenLawn);

  // Pergola arbor in the middle of สวนสุขภาพ
  const pergola = new THREE.Group();
  pergola.position.set(4.5, 0.16, -13);
  for (const [px, pz] of [
    [-2.4, -1.6],
    [2.4, -1.6],
    [-2.4, 1.6],
    [2.4, 1.6],
  ]) {
    const pPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 2.8, 0.28)), woodMat);
    pPost.position.set(px, 1.4, pz);
    pPost.castShadow = true;
    pergola.add(pPost);
  }
  for (let bx = -2.6; bx <= 2.6; bx += 0.85) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.22, 3.8)), woodMat);
    beam.position.set(bx, 2.9, 0);
    beam.castShadow = true;
    pergola.add(beam);
  }
  sawangGroup.add(pergola);

  // Stepping stone path inside สวนสุขภาพ
  for (let sx = -6.0; sx <= 6.0; sx += 1.5) {
    const stone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.45, 0.5, 0.1, 7)),
      whiteStoneMat
    );
    stone.position.set(4.5 + sx, 0.17, -13 + Math.sin(sx * 0.6) * 1.4);
    sawangGroup.add(stone);
  }
  tagLocation(sawangGroup, 'sawang-watthana', clickables);

  // =========================================================================
  // 7. RIGHT & BACK ZONE: SUNANTHALAI, PHICHIT, BASKETBALL COURT
  // =========================================================================
  // 7A. อาคารสุนันทาลัย (Long right-side heritage building facing รูปปั้นพระพันปี + inner wing)
  const sunanthalaiGroup = new THREE.Group();
  campusRoot.add(sunanthalaiGroup);

  const sunanMain = createCampusBuilding({
    id: 'sunanthalai',
    x: 41.5,
    z: -1.5,
    width: 7.4,
    depth: 48,
    stories: 3,
    wallColor: 0xfff3e0,
    trimColor: 0xfbbf24,
    roofColor: 0x1e40af,
    roofStyle: 'heritage',
    orientZ: true,
    hasPortico: 'left',
  });
  const sunanInner = createCampusBuilding({
    id: 'sunanthalai',
    x: 24,
    z: -4.2,
    width: 15.5,
    depth: 6.2,
    stories: 3,
    wallColor: 0xfff3e0,
    trimColor: 0xfbbf24,
    roofColor: 0x1e40af,
    roofStyle: 'heritage',
    hasPortico: 'front',
  });
  sunanthalaiGroup.add(sunanMain, sunanInner);
  tagLocation(sunanthalaiGroup, 'sunanthalai', clickables);

  // 7B. อาคารพิจิตร (Front-right building along the road)
  const phichit = createCampusBuilding({
    id: 'phichit',
    x: 18,
    z: 24.2,
    width: 33,
    depth: 6.4,
    stories: 3,
    wallColor: 0xfefce8,
    trimColor: 0xfb923c,
    roofColor: 0xe11d48,
    hasPortico: 'back',
  });
  tagLocation(phichit, 'phichit', clickables);

  // 7C. สนามบาสเกตบอล (Back-right basketball court)
  const bballGroup = new THREE.Group();
  bballGroup.position.set(24, 0, -19.2);
  campusRoot.add(bballGroup);

  const bballTex = trackTex(createBasketballCourtTexture(maxAnisotropy));
  const bballMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bballTex,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  registerHighlight('basketball', bballMat);

  const courtDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(16.6, 0.16, 12.2)),
    bballMat
  );
  courtDeck.position.y = 0.08;
  courtDeck.receiveShadow = true;
  bballGroup.add(courtDeck);

  // Two Basketball Hoops
  for (const side of [-1, 1]) {
    const hoop = new THREE.Group();
    hoop.position.set(side * 7.6, 0.16, 0);
    hoop.rotation.y = side === -1 ? 0 : Math.PI;

    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8)), darkMetalMat);
    post.position.set(-0.6, 1.8, 0);
    post.castShadow = true;

    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.14, 0.14)), darkMetalMat);
    arm.position.set(-0.15, 3.4, 0);

    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 1.3, 1.9)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          roughness: 0.15,
          metalness: 0.1,
          transparent: true,
          opacity: 0.85,
        })
      )
    );
    board.position.set(0.3, 3.55, 0);

    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.05, 8, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }))
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0.68, 3.15, 0);

    hoop.add(post, arm, board, rim);
    bballGroup.add(hoop);
  }

  // Spectator bleachers along riverside edge of basketball court
  for (let tier = 0; tier < 3; tier++) {
    const bleacher = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10, 0.45, 0.8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 }))
    );
    bleacher.position.set(0, 0.35 + tier * 0.45, -6.7 - tier * 0.75);
    bleacher.castShadow = true;
    bballGroup.add(bleacher);
  }

  // 4 Floodlight poles around the Basketball Court
  for (const [fx, fz] of [
    [-8.4, -6.2],
    [8.4, -6.2],
    [-8.4, 6.2],
    [8.4, 6.2],
  ]) {
    const fPole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 7.2, 8)),
      darkMetalMat
    );
    fPole.position.set(fx, 3.6, fz);
    fPole.castShadow = true;
    const fHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.45, 0.55)), floodBulbMat);
    fHead.position.set(fx, 7.2, fz);
    fHead.lookAt(24, 0, -19.2);
    bballGroup.add(fPole, fHead);
  }
  tagLocation(bballGroup, 'basketball', clickables);

  // =========================================================================
  // 8. LOW-POLY TREES (InstancedMesh), STREETLAMPS & NIGHT LIGHTS
  // =========================================================================
  const treePositions: Array<[number, number, number]> = [
    // Front sidewalk trees
    [-46, 0, 32.4],
    [-34, 0, 32.4],
    [-22, 0, 32.4],
    [0, 0, 32.4],
    [12, 0, 32.4],
    [25, 0, 32.4],
    [38, 0, 32.4],
    [47, 0, 32.4],
    // Riverside promenade trees
    [-38, 0, -30.5],
    [-24, 0, -30.5],
    [-10, 0, -30.5],
    [0, 0, -30.5],
    [11, 0, -30.5],
    [22, 0, -30.5],
    [34, 0, -30.5],
    // U-Courtyard trees
    [-33.5, 0.2, -13.5],
    [-23.5, 0.2, -4.5],
    [-33.5, 0.2, 4.0],
    [-23.5, 0.2, 12.5],
    // Plaza & Health Garden trees
    [-4.5, 0, 17],
    [-4.5, 0, 6],
    [9.5, 0, 18.5],
    [24.5, 0, 17.5],
    [34.5, 0, 14.5],
    [34.5, 0, 4.5],
    [-2.5, 0, -10.5],
    [11.5, 0, -15.5],
    [-2.5, 0, -15.5],
    [11.5, 0, -10.5],
    // Outer soft edges
    [-55, -0.2, 15],
    [-55, -0.2, -10],
    [-55, -0.2, -25],
    [55, -0.2, 15],
    [55, -0.2, -8],
    [55, -0.2, -24],
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 1.8, 7));
  trunkGeo.translate(0, 0.9, 0);
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d5b4c, roughness: 0.9 }));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  trunkInst.castShadow = true;

  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.55, 0));
  crownGeo.translate(0, 2.75, 0);
  const crownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 }));
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const leafPalette = [0x4ade80, 0x22c55e, 0x86efac, 0x34d399];

  treePositions.forEach(([tx, ty, tz], idx) => {
    const scale = 0.85 + ((idx * 19) % 30) / 100;
    dummy.position.set(tx, ty, tz);
    dummy.rotation.y = (idx * 1.1) % (Math.PI * 2);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(leafPalette[idx % leafPalette.length]);
    crownInst.setColorAt(idx, cTmp);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  campusRoot.add(trunkInst, crownInst);

  // Streetlamps & Campus Lanterns
  const lampPositions: Array<[number, number, boolean]> = [
    // Road streetlamps (true = includes a PointLight for bright night glow)
    [-40, 32.8, true],
    [-24, 32.8, false],
    [-12, 32.8, true],
    [-4, 32.8, false],
    [8, 32.8, true],
    [22, 32.8, false],
    [36, 32.8, true],
    // Walkway & Statue lamps
    [-11.2, 23, false],
    [-4.8, 23, false],
    [-11.2, 13, false],
    [-4.8, 13, true],
    [2.5, 15.5, true],
    [16, 18.2, false],
    [28.5, 16.5, false],
    // Courtyard & Health garden & Riverside
    [-28.5, 0, true],
    [4.5, -13, true],
    [35.5, -2, true],
    [24, -19, true],
    [-18, -30.8, false],
    [18, -30.8, false],
  ];

  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 3.8, 8));
  const lampHeadGeo = trackGeo(new THREE.SphereGeometry(0.34, 10, 10));

  for (const [lx, lz, addLight] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const poleMesh = new THREE.Mesh(lampPostGeo, darkMetalMat);
    poleMesh.position.y = 1.9;
    poleMesh.castShadow = true;
    const capMesh = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.45, 0.28, 8)),
      darkMetalMat
    );
    capMesh.position.y = 4.08;
    const bulb = new THREE.Mesh(lampHeadGeo, lampBulbMat);
    bulb.position.y = 3.85;
    lamp.add(poleMesh, capMesh, bulb);
    campusRoot.add(lamp);

    if (addLight) {
      const pt = new THREE.PointLight(0xffcb77, 0, 28, 1.5);
      pt.position.set(lx, 4.4, lz);
      campusRoot.add(pt);
      nightPointLights.push(pt);
    }
  }

  // =========================================================================
  // 9. ANIMATED CUTE VEHICLES ON ROAD & BOATS ON CHAO PHRAYA RIVER
  // =========================================================================
  const vehicles: AnimatedVehicle[] = [];
  const createCuteCar = (bodyColor: number, isBus: boolean): THREE.Group => {
    const car = new THREE.Group();
    const len = isBus ? 5.6 : 3.2;
    const h = isBus ? 1.85 : 1.05;
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, h, 1.6)),
      trackMat(new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45 }))
    );
    body.position.y = 0.7 + h / 2;
    body.castShadow = true;
    car.add(body);

    if (!isBus) {
      const cabin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.7, 0.75, 1.4)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.2 }))
      );
      cabin.position.set(-0.15, 1.75, 0);
      cabin.castShadow = true;
      car.add(cabin);
    }

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10));
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [-len * 0.32, len * 0.32]) {
      for (const wz of [-0.82, 0.82]) {
        const wheel = new THREE.Mesh(wheelGeo, darkMetalMat);
        wheel.position.set(wx, 0.36, wz);
        car.add(wheel);
      }
    }

    // Headlights (glow softly at night via shared lampBulbMat)
    for (const hz of [-0.5, 0.5]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.24, 0.28)), lampBulbMat);
      hl.position.set(len / 2 + 0.05, 0.9, hz);
      car.add(hl);
    }

    // Ground contact shadow
    const shadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(len + 0.8, 2.4)), contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.06;
    car.add(shadow);

    return car;
  };

  const bus = createCuteCar(0xfacc15, true);
  bus.position.set(-45, 0, 36.8);
  campusRoot.add(bus);
  vehicles.push({ mesh: bus, speed: 6.5, minX: -95, maxX: 95, direction: 1 });

  const car1 = createCuteCar(0xf43f5e, false);
  car1.position.set(40, 0, 41.4);
  car1.rotation.y = Math.PI;
  campusRoot.add(car1);
  vehicles.push({ mesh: car1, speed: 8.5, minX: -95, maxX: 95, direction: -1 });

  const car2 = createCuteCar(0x38bdf8, false);
  car2.position.set(-20, 0, 41.4);
  car2.rotation.y = Math.PI;
  campusRoot.add(car2);
  vehicles.push({ mesh: car2, speed: 7.2, minX: -95, maxX: 95, direction: -1 });

  // Chao Phraya River Boats
  const boats: AnimatedVehicle[] = [];
  const createRiverBoat = (hullColor: number, canopyColor: number): THREE.Group => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.2, 0.9, 2.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.65 }))
    );
    hull.position.y = 0.25;
    hull.castShadow = true;

    const prow = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.15, 2.2, 4)),
      trackMat(new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.65 }))
    );
    prow.rotation.z = -Math.PI / 2;
    prow.rotation.x = Math.PI / 4;
    prow.position.set(4.6, 0.35, 0);

    const canopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 0.22, 2.0)),
      trackMat(new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.55 }))
    );
    canopy.position.set(-0.4, 1.85, 0);
    canopy.castShadow = true;

    for (const [px, pz] of [
      [-2.2, -0.85],
      [1.4, -0.85],
      [-2.2, 0.85],
      [1.4, 0.85],
    ]) {
      const bPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 6)), whiteStoneMat);
      bPost.position.set(px, 1.2, pz);
      boat.add(bPost);
    }

    const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 8)), lampBulbMat);
    lantern.position.set(3.2, 1.5, 0);

    boat.add(hull, prow, canopy, lantern);
    return boat;
  };

  const expressBoat = createRiverBoat(0xf97316, 0xfef08a);
  expressBoat.position.set(-55, -0.35, -45);
  campusRoot.add(expressBoat);
  boats.push({ mesh: expressBoat, speed: 4.5, minX: -110, maxX: 110, direction: 1 });

  const ferryBoat = createRiverBoat(0x1d4ed8, 0xf8fafc);
  ferryBoat.position.set(45, -0.35, -58);
  ferryBoat.rotation.y = Math.PI;
  campusRoot.add(ferryBoat);
  boats.push({ mesh: ferryBoat, speed: 3.4, minX: -110, maxX: 110, direction: -1 });

  // =========================================================================
  // DISPOSE HELPER
  // =========================================================================
  const dispose = () => {
    for (const g of disposableGeometries) g.dispose();
    for (const m of disposableMaterials) m.dispose();
    for (const t of disposableTextures) t.dispose();
  };

  return {
    campusRoot,
    clickables,
    windowMaterials,
    lampBulbMaterials,
    nightPointLights,
    flagMesh,
    flagGeometry: flagGeo,
    flagBasePositions,
    riverMesh,
    riverGeometry: riverGeo,
    riverBasePositions,
    vehicles,
    boats,
    swingsGroup,
    starsPoints,
    starsMaterial,
    sunMesh,
    moonMesh,
    sunLight,
    hemiLight,
    ambientLight,
    highlightMeshes,
    dispose,
  };
}
