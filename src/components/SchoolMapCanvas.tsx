import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  OVERVIEW_CAMERA,
} from '../data/campusLocations';
import { buildRajiniCampus, CampusSceneRefs } from '../three/campusBuilder';

export interface CameraTargetRequest {
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
  nonce: number;
}

interface SchoolMapCanvasProps {
  timeOfDay: number; // 5.0 to 23.5
  selectedId: string | null;
  showLabels: boolean;
  cameraRequest: CameraTargetRequest | null;
  onSelectLocation: (loc: CampusLocation | null) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _skyDay = new THREE.Color(0x93d5f7);
const _skyDawn = new THREE.Color(0xfbcfe8);
const _skySunset = new THREE.Color(0xfb923c);
const _skyDusk = new THREE.Color(0x312e81);
const _skyNight = new THREE.Color(0x0b1224);
const _skyTmp = new THREE.Color();

const _sunDay = new THREE.Color(0xfff7e6);
const _sunSunset = new THREE.Color(0xff9e64);
const _moonColor = new THREE.Color(0x93c5fd);
const _sunColorTmp = new THREE.Color();

const _hemiSkyDay = new THREE.Color(0xcbeeff);
const _hemiSkyNight = new THREE.Color(0x3b4d7a);
const _hemiGroundDay = new THREE.Color(0x7bc96f);
const _hemiGroundNight = new THREE.Color(0x162032);
const _hemiSkyTmp = new THREE.Color();
const _hemiGroundTmp = new THREE.Color();

const _waterDay = new THREE.Color(0x38bdf8);
const _waterSunset = new THREE.Color(0xd97706);
const _waterNight = new THREE.Color(0x172554);
const _waterTmp = new THREE.Color();

export const SchoolMapCanvas: React.FC<SchoolMapCanvasProps> = ({
  timeOfDay,
  selectedId,
  showLabels,
  cameraRequest,
  onSelectLocation,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [webglError, setWebglError] = useState(false);

  // Mutable refs for 60fps access without tearing down WebGL
  const timeTargetRef = useRef(timeOfDay);
  const currentTimeRef = useRef(timeOfDay);
  const selectedIdRef = useRef(selectedId);
  const showLabelsRef = useRef(showLabels);
  const onSelectRef = useRef(onSelectLocation);
  const cameraTransitionRef = useRef<{
    camPos: [number, number, number];
    targetPos: [number, number, number];
  } | null>(null);

  timeTargetRef.current = timeOfDay;
  selectedIdRef.current = selectedId;
  showLabelsRef.current = showLabels;
  onSelectRef.current = onSelectLocation;

  useEffect(() => {
    if (cameraRequest) {
      cameraTransitionRef.current = {
        camPos: cameraRequest.cameraPos,
        targetPos: cameraRequest.targetPos,
      };
    }
  }, [cameraRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL probe (never via userAgent)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // 2. Scene, Camera, RoomEnvironment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x93d5f7);
    scene.fog = new THREE.FogExp2(0x93d5f7, 0.0038);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = roomEnvTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 450);
    camera.position.set(...OVERVIEW_CAMERA.cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_CAMERA.targetPos);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 14;
    controls.maxDistance = 148;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.panSpeed = 0.85;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.95;
    controls.update();

    controls.addEventListener('start', () => {
      // Cancel scripted glide immediately when user interacts
      cameraTransitionRef.current = null;
    });

    // 3. Build Rajini School 3D Campus
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const campus: CampusSceneRefs = buildRajiniCampus(scene, maxAniso, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 4. Raycasting (Click to focus & hover cursor)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // Ignore orbit drag
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(campus.clickables, true);
      if (hits.length > 0) {
        const locId = hits[0].object.userData.locationId as string | undefined;
        if (locId) {
          const found = CAMPUS_LOCATIONS.find((l) => l.id === locId);
          if (found) {
            cameraTransitionRef.current = {
              camPos: found.cameraPos,
              targetPos: found.targetPos,
            };
            onSelectRef.current(found);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(campus.clickables, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // 5. Resize observer / window resize
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 6. Atmosphere & Day/Night updater
    const applyAtmosphere = (hour: number) => {
      // Normalize hour [5..24] -> sun arc
      // Sunrise ~6.0, Noon ~12.0, Sunset ~18.5
      const dayProgress = THREE.MathUtils.clamp((hour - 6.0) / 12.5, 0, 1);
      const sunAngle = dayProgress * Math.PI; // 0 (east) -> PI/2 (zenith) -> PI (west)

      // Night factor: 0 during day (8..17), 1 at night (<5.5 or >19.5)
      let nightFactor = 0;
      if (hour < 6.0) {
        nightFactor = 1;
      } else if (hour < 8.0) {
        nightFactor = 1 - THREE.MathUtils.smoothstep(hour, 6.0, 8.0);
      } else if (hour > 17.0 && hour < 19.8) {
        nightFactor = THREE.MathUtils.smoothstep(hour, 17.0, 19.8);
      } else if (hour >= 19.8) {
        nightFactor = 1;
      }

      // Sunset / Dawn warm tint factor
      const dawnBell = Math.exp(-Math.pow((hour - 6.5) / 1.1, 2));
      const sunsetBell = Math.exp(-Math.pow((hour - 18.0) / 1.1, 2));

      // Sky color blending
      _skyTmp.copy(_skyDay).lerp(_skyNight, nightFactor);
      if (dawnBell > 0.02) _skyTmp.lerp(_skyDawn, dawnBell * 0.65);
      if (sunsetBell > 0.02) {
        _skyTmp.lerp(_skySunset, sunsetBell * 0.72);
        if (hour > 18.2) {
          _skyTmp.lerp(_skyDusk, THREE.MathUtils.clamp((hour - 18.2) / 1.2, 0, 0.55));
        }
      }
      (scene.background as THREE.Color).copy(_skyTmp);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyTmp);
        scene.fog.density = THREE.MathUtils.lerp(0.0034, 0.0046, nightFactor);
      }

      // Celestial positions
      const arcR = 135;
      const sx = Math.cos(sunAngle) * arcR;
      const sy = Math.sin(sunAngle) * arcR * 0.75 + 8;
      campus.sunMesh.position.set(sx, sy, -25);
      campus.sunMesh.visible = hour >= 5.5 && hour <= 19.0;

      const moonAngle = ((hour >= 18 ? hour - 18 : hour + 6) / 12) * Math.PI;
      campus.moonMesh.position.set(
        -Math.cos(moonAngle) * 125,
        Math.sin(moonAngle) * 85 + 16,
        -45
      );
      campus.moonMesh.visible = nightFactor > 0.18;

      // Key light (Sun during day, Moon at night)
      if (nightFactor < 0.75) {
        campus.sunLight.position.set(
          THREE.MathUtils.lerp(65, -65, dayProgress),
          Math.max(22, Math.sin(sunAngle) * 80),
          38
        );
        _sunColorTmp.copy(_sunDay).lerp(_sunSunset, Math.max(dawnBell, sunsetBell) * 0.85);
        campus.sunLight.color.copy(_sunColorTmp);
        campus.sunLight.intensity = THREE.MathUtils.lerp(1.9, 0.45, nightFactor);
      } else {
        campus.sunLight.position.set(-40, 62, -25);
        campus.sunLight.color.copy(_moonColor);
        campus.sunLight.intensity = 0.55;
      }

      // Hemisphere & ambient fill
      _hemiSkyTmp.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
      _hemiGroundTmp.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
      campus.hemiLight.color.copy(_hemiSkyTmp);
      campus.hemiLight.groundColor.copy(_hemiGroundTmp);
      campus.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.42, nightFactor);
      campus.ambientLight.intensity = THREE.MathUtils.lerp(0.32, 0.22, nightFactor);

      // River tint
      _waterTmp.copy(_waterDay).lerp(_waterNight, nightFactor);
      if (sunsetBell > 0.05) _waterTmp.lerp(_waterSunset, sunsetBell * 0.48);
      (campus.riverMesh.material as THREE.MeshStandardMaterial).color.copy(_waterTmp);

      // Stars visibility
      campus.starsMaterial.opacity = THREE.MathUtils.clamp((nightFactor - 0.35) / 0.65, 0, 0.92);

      // Building Windows, Streetlamps & PointLights glow up at dusk/night!
      const lightsOn = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.85);
      for (const wMat of campus.windowMaterials) {
        wMat.emissiveIntensity = lightsOn * 1.9;
      }
      for (const lMat of campus.lampBulbMaterials) {
        lMat.emissiveIntensity = 0.15 + lightsOn * 2.6;
      }
      for (const pt of campus.nightPointLights) {
        pt.intensity = lightsOn * 36;
      }
    };

    // 7. Main Animation Loop (Clock-based + Software WebGL afterDraw guard)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Smooth Day/Night transition
      currentTimeRef.current = THREE.MathUtils.damp(
        currentTimeRef.current,
        timeTargetRef.current,
        7,
        delta
      );
      applyAtmosphere(currentTimeRef.current);

      // Smooth camera transition toward selected building
      if (cameraTransitionRef.current) {
        _targetCam.set(...cameraTransitionRef.current.camPos);
        _targetLook.set(...cameraTransitionRef.current.targetPos);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCam.x, 4.8, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCam.y, 4.8, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCam.z, 4.8, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.2, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.2, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.2, delta);

        if (
          camera.position.distanceTo(_targetCam) < 0.25 &&
          controls.target.distanceTo(_targetLook) < 0.2
        ) {
          cameraTransitionRef.current = null;
        }
      }

      controls.update();

      // Animate Thai flag waving in breeze
      const fPos = campus.flagGeometry.attributes.position;
      for (let i = 0; i < fPos.count; i++) {
        const bx = campus.flagBasePositions[i * 3];
        const by = campus.flagBasePositions[i * 3 + 1];
        const weight = THREE.MathUtils.clamp(bx / 4.2, 0, 1);
        const wave =
          Math.sin(bx * 1.9 - elapsed * 4.4) * 0.24 * weight +
          Math.cos(by * 2.1 - elapsed * 3.1) * 0.08 * weight;
        fPos.setZ(i, wave);
      }
      fPos.needsUpdate = true;
      campus.flagGeometry.computeVertexNormals();

      // Animate gentle Chao Phraya River ripples
      const rPos = campus.riverGeometry.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const rx = campus.riverBasePositions[i * 3];
        const rz = campus.riverBasePositions[i * 3 + 2];
        const wy =
          Math.sin(rx * 0.14 + elapsed * 1.6) * 0.13 +
          Math.cos(rz * 0.25 - elapsed * 1.2) * 0.09;
        rPos.setY(i, wy);
      }
      rPos.needsUpdate = true;

      // Animate playground swings gently
      campus.swingsGroup.children.forEach((seat, idx) => {
        seat.rotation.x = Math.sin(elapsed * 2.1 + idx * 1.4) * 0.18;
      });

      // Animate road cars & river boats
      for (const v of campus.vehicles) {
        v.mesh.position.x += v.direction * v.speed * delta;
        if (v.direction === 1 && v.mesh.position.x > v.maxX) v.mesh.position.x = v.minX;
        if (v.direction === -1 && v.mesh.position.x < v.minX) v.mesh.position.x = v.maxX;
      }
      for (const b of campus.boats) {
        b.mesh.position.x += b.direction * b.speed * delta;
        b.mesh.position.y = -0.35 + Math.sin(elapsed * 2 + b.mesh.position.x * 0.1) * 0.06;
        if (b.direction === 1 && b.mesh.position.x > b.maxX) b.mesh.position.x = b.minX;
        if (b.direction === -1 && b.mesh.position.x < b.minX) b.mesh.position.x = b.maxX;
      }

      // Render WebGL frame
      renderer.render(scene, camera);

      // Update floating Thai building label positions via direct DOM transforms
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const visibleLabels = showLabelsRef.current;

      for (const loc of CAMPUS_LOCATIONS) {
        if (!loc.showLabel) continue;
        const btn = labelRefs.current[loc.id];
        if (!btn) continue;

        if (!visibleLabels) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }

        _projVec.set(loc.labelPos[0], loc.labelPos[1], loc.labelPos[2]);
        _projVec.project(camera);

        const inFront = _projVec.z >= -1 && _projVec.z <= 1;
        const sx = (_projVec.x * 0.5 + 0.5) * cw;
        const sy = (-_projVec.y * 0.5 + 0.5) * ch;
        const insideView = sx > 40 && sx < cw - 40 && sy > 30 && sy < ch - 30;

        if (inFront && insideView) {
          const isSelected = selectedIdRef.current === loc.id;
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
          btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${isSelected ? 1.08 : 1})`;
        } else {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      campus.dispose();
      roomEnvTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isNightUi = timeOfDay >= 18.2 || timeOfDay < 6.4;

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Floating Thai 3D Building Labels (Projected from 3D world anchors) */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {CAMPUS_LOCATIONS.filter((l) => l.showLabel).map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelRefs.current[loc.id] = el;
              }}
              type="button"
              onClick={() => onSelectLocation(loc)}
              style={{ opacity: 0 }}
              className={`fixed top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium shadow-md border transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${
                isSelected
                  ? 'bg-blue-700 text-white border-amber-300 z-20'
                  : isNightUi
                  ? 'bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-800'
                  : 'bg-white/92 text-slate-800 border-slate-200 hover:bg-blue-50 hover:border-blue-300'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: loc.accentColor }}
                aria-hidden="true"
              />
              <span className="font-display">{loc.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Fallback message if WebGL fails */}
      {webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-100 text-slate-800 p-6">
          <div className="max-w-md rounded-xl bg-white p-6 shadow-lg border border-slate-200 text-center">
            <h2 className="font-display text-lg font-semibold mb-2">
              ไม่สามารถเปิดการแสดงผล 3 มิติ (WebGL) ได้
            </h2>
            <p className="text-sm text-slate-600">
              กรุณาเปิดใช้งาน Hardware Acceleration หรือลองเปิดในเบราว์เซอร์ที่รองรับ WebGL
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
