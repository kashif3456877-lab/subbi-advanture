import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ProgressionManager } from '../ProgressionManager.ts';
import { buildBobo3D } from './buildBobo3D.ts';
import { buildCastleEnvironment } from './buildCastleEnvironment.ts';
import { buildTungTung3D } from './buildTungTung3D.ts';
import {
  acquireMountedCustomGlb,
  type MountedCustomGlb,
} from './customGlbCache.ts';
import {
  CUSTOM_GLB_EVENT,
  getCustomGlbMeta,
  type CustomGlbSlot,
} from './customGlbStorage.ts';
import { createContactShadowTexture } from './proceduralTextures.ts';

export type Menu3DQuality = 'auto' | 'high' | 'low';

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? (ext as WEBGL_debug_renderer_info).UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function detectLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  return cores <= 4 || mem <= 3;
}

const _camTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _boboLookAt = new THREE.Vector3();
const _tungFaceWorld = new THREE.Vector3(1.45, 1.56, 0.25);
const _boboWorld = new THREE.Vector3();

/**
 * Genuine real-time Three.js 3D Main Menu Showcase featuring Bobo (3D Fairy) and
 * Tung Tung (3D Carved-Teak Sahur Hero) on a moonlit dark-fantasy castle terrace.
 * Mounts only on the Main Menu and cleanly disposes all GPU resources when entering gameplay.
 */
export function MainMenu3DShowcase({
  quality,
  paused = false,
  onContextLostChange,
}: {
  quality: Menu3DQuality;
  paused?: boolean;
  onContextLostChange?: (lost: boolean) => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isLowPower = quality === 'low' || (quality === 'auto' && (isSoftwareGl || detectLowPowerDevice()));
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isLowPower,
        powerPreference: isLowPower ? 'default' : 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    setWebglUnavailable(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : isLowPower
        ? Math.min(window.devicePixelRatio || 1, 1.25)
        : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl && !isLowPower;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // WebGL context loss/restore guards
    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLostChange?.(true);
    };
    const handleRestored = () => {
      onContextLostChange?.(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    // Scene & horizon-matched dark-teal atmospheric fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07121d);
    scene.fog = new THREE.FogExp2(0x07121d, 0.026);

    // Studio environment reflection map for brass hardware, eyes & iridescent fairy wings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Camera (responsive aspect framing keeps BOTH heroes unobstructed on desktop, Android landscape, and portrait)
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);

    // Balanced dark-fantasy lighting rig (cool moon key + warm brazier fill + sharp rim + hemisphere)
    const hemiLight = new THREE.HemisphereLight(0x74b8d6, 0x1c2529, 0.72);
    scene.add(hemiLight);

    const moonKeyLight = new THREE.DirectionalLight(0xc2e6f5, 2.35);
    moonKeyLight.position.set(4.5, 8.2, 5.4);
    if (renderer.shadowMap.enabled) {
      moonKeyLight.castShadow = true;
      moonKeyLight.shadow.mapSize.width = 1024;
      moonKeyLight.shadow.mapSize.height = 1024;
      moonKeyLight.shadow.camera.near = 1;
      moonKeyLight.shadow.camera.far = 24;
      moonKeyLight.shadow.camera.left = -4.5;
      moonKeyLight.shadow.camera.right = 4.5;
      moonKeyLight.shadow.camera.top = 4.5;
      moonKeyLight.shadow.camera.bottom = -4.5;
      moonKeyLight.shadow.bias = -0.0005;
      moonKeyLight.shadow.normalBias = 0.02;
    }
    scene.add(moonKeyLight);

    // Warm golden side-fill counterbalancing cool moonlight for heroic readability
    const warmFill = new THREE.DirectionalLight(0xffb86b, 1.15);
    warmFill.position.set(-4.2, 3.2, 4.6);
    scene.add(warmFill);

    // Crisp cool teal rim backlight separating both silhouettes from the dark gothic castle
    const rimLight = new THREE.DirectionalLight(0x5eead4, 1.55);
    rimLight.position.set(1.2, 4.4, -4.5);
    scene.add(rimLight);

    // Castle & moonlit mountain vista
    const castle = buildCastleEnvironment(maxAnisotropy, isLowPower);
    scene.add(castle.group);

    // Genuine 3D Hero anchor: TUNG TUNG (grounded flush at y = 0 on the right-center showcase)
    const tungAnchor = new THREE.Group();
    tungAnchor.position.set(1.48, 0, 0.25);
    tungAnchor.rotation.y = -0.34;
    scene.add(tungAnchor);

    const tungTung = buildTungTung3D(maxAnisotropy, isLowPower);
    tungAnchor.add(tungTung.group);

    // Soft radial contact shadow directly beneath Tung Tung's sandals
    const contactShadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const tungShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.12), shadowMat);
    tungShadow.rotation.x = -Math.PI / 2;
    tungShadow.position.set(1.48, 0.012, 0.26);
    scene.add(tungShadow);

    // Genuine 3D Companion anchor: BOBO (hovering warmly beside & slightly above Tung Tung's shoulder)
    const boboAnchor = new THREE.Group();
    boboAnchor.position.set(0.32, 1.52, 0.62);
    boboAnchor.rotation.y = 0.34;
    scene.add(boboAnchor);

    const bobo = buildBobo3D(maxAnisotropy, isLowPower);
    bobo.group.scale.setScalar(0.95);
    boboAnchor.add(bobo.group);

    // Custom GLB slot state (automatically swaps in user's uploaded .glb models!)
    let customTung: MountedCustomGlb | null = null;
    let customBobo: MountedCustomGlb | null = null;
    let disposed = false;

    const refreshSlot = async (slot: CustomGlbSlot) => {
      try {
        const meta = await getCustomGlbMeta(slot);
        if (disposed) return;

        if (slot === 'tung_tung') {
          if (!meta) {
            if (customTung) {
              tungAnchor.remove(customTung.root);
              customTung.dispose();
              customTung = null;
            }
            tungTung.group.visible = true;
            return;
          }
          // If same model is already mounted, just sync transform & animation live!
          if (customTung && customTung.meta.updatedAt === meta.updatedAt) {
            customTung.meta = meta;
            customTung.applyTransform(meta.transform);
            if (meta.selectedAnimation && meta.selectedAnimation !== customTung.activeClipName) {
              customTung.playAnimation(meta.selectedAnimation, 0.25);
            }
            tungTung.group.visible = false;
            return;
          }
          const mounted = await acquireMountedCustomGlb('tung_tung', 2.08, renderer.shadowMap.enabled, undefined, isLowPower);
          if (disposed) {
            mounted?.dispose();
            return;
          }
          if (customTung) {
            tungAnchor.remove(customTung.root);
            customTung.dispose();
            customTung = null;
          }
          if (mounted) {
            customTung = mounted;
            tungAnchor.add(mounted.root);
            tungTung.group.visible = false;
          } else {
            tungTung.group.visible = true;
          }
        } else {
          if (!meta) {
            if (customBobo) {
              boboAnchor.remove(customBobo.root);
              customBobo.dispose();
              customBobo = null;
            }
            bobo.group.visible = true;
            return;
          }
          if (customBobo && customBobo.meta.updatedAt === meta.updatedAt) {
            customBobo.meta = meta;
            customBobo.applyTransform(meta.transform);
            if (meta.selectedAnimation && meta.selectedAnimation !== customBobo.activeClipName) {
              customBobo.playAnimation(meta.selectedAnimation, 0.25);
            }
            bobo.group.visible = false;
            return;
          }
          const mounted = await acquireMountedCustomGlb('bobo', 1.08, renderer.shadowMap.enabled, undefined, isLowPower);
          if (disposed) {
            mounted?.dispose();
            return;
          }
          if (customBobo) {
            boboAnchor.remove(customBobo.root);
            customBobo.dispose();
            customBobo = null;
          }
          if (mounted) {
            customBobo = mounted;
            boboAnchor.add(mounted.root);
            bobo.group.visible = false;
          } else {
            bobo.group.visible = true;
          }
        }
      } catch (err) {
        console.warn(`[CustomGLB] Failed loading ${slot} on Main Menu:`, err);
      }
    };

    void refreshSlot('bobo');
    void refreshSlot('tung_tung');

    const onCustomGlbChanged = (ev: Event) => {
      const detail = (ev as CustomEvent<{ slot?: CustomGlbSlot }>).detail;
      if (detail?.slot === 'bobo' || detail?.slot === 'tung_tung') {
        void refreshSlot(detail.slot);
      } else {
        void refreshSlot('bobo');
        void refreshSlot('tung_tung');
      }
    };
    window.addEventListener(CUSTOM_GLB_EVENT, onCustomGlbChanged);

    // Apply live equipped Bobo customization
    const syncBoboStyle = () => {
      const st = ProgressionManager.getBoboStyle();
      bobo.applyStyle(st.wing, st.accessory, st.aura);
    };
    syncBoboStyle();
    window.addEventListener('bobo-style-changed', syncBoboStyle);

    // Soft faint floating shadow under Bobo on the terrace
    const boboShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const boboShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.65), boboShadowMat);
    boboShadow.rotation.x = -Math.PI / 2;
    boboShadow.position.set(0.32, 0.012, 0.62);
    scene.add(boboShadow);

    // Responsive camera framing helper
    let baseCamX = -0.25;
    let baseCamY = 1.38;
    let baseCamZ = 5.35;
    let lookX = -0.15;
    let lookY = 1.15;
    let lookZ = 0.1;

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      if (aspect < 1.05) {
        // Portrait mobile: center both heroes in upper half above the bottom menu dock
        baseCamX = 0.92;
        baseCamY = 1.48;
        baseCamZ = 6.3;
        lookX = 0.92;
        lookY = 0.35;
        lookZ = 0.25;
        camera.fov = 44;
      } else if (aspect < 1.45) {
        // Tablet / compact square landscape: shift slightly wider
        baseCamX = 0.05;
        baseCamY = 1.42;
        baseCamZ = 5.95;
        lookX = 0.12;
        lookY = 1.14;
        lookZ = 0.15;
        camera.fov = 40;
      } else {
        // Widescreen desktop & Android landscape: heroes command the unobstructed right-center stage
        baseCamX = -0.25;
        baseCamY = 1.36;
        baseCamZ = 5.3;
        lookX = -0.12;
        lookY = 1.14;
        lookZ = 0.1;
        camera.fov = 38;
      }
      camera.position.set(baseCamX, baseCamY, baseCamZ);
      _camTarget.set(lookX, lookY, lookZ);
      camera.lookAt(_camTarget);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();

    // Subtle pointer parallax
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', updateSize);

    const resizeObserver = new ResizeObserver(() => updateSize());
    resizeObserver.observe(container);

    // Pre-compile shaders once on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop (software WebGL safe pacing via fenceSync + pause)
    let frameId = 0;
    let elapsed = 0;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      // Pause background showcase rendering while user previews large GLBs in the importer modal
      if (pausedRef.current) {
        frameId = window.setTimeout(tick, 180);
        return;
      }

      const dt = prefersReducedMotion ? rawDt * 0.35 : rawDt;
      elapsed += dt;

      // Subtle cinematic camera breathing + damped pointer parallax
      _camGoal.set(
        baseCamX + pointerX * 0.28 + Math.sin(elapsed * 0.32) * 0.08,
        baseCamY - pointerY * 0.14 + Math.cos(elapsed * 0.27) * 0.04,
        baseCamZ + Math.sin(elapsed * 0.22) * 0.08,
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 3.0, rawDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 3.0, rawDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 3.0, rawDt);
      camera.lookAt(_camTarget);

      // Update environment, Tung Tung, and Bobo (custom GLB if imported, else built-in 3D model)
      castle.update(elapsed, dt);

      // Tasteful Main Menu Showcase Director (isolated exclusively to Main Menu; 38s calm cycle)
      const cycle = elapsed % 38;
      const orbitPhase = cycle >= 15 && cycle < 21.5;
      const orbitT = orbitPhase ? (cycle - 15) / 6.5 : 0;

      if (orbitPhase) {
        // Bobo glides a graceful gentle arc around Tung Tung's front-right side
        const ang = orbitT * Math.PI * 2;
        const baseX = 1.48;
        const baseZ = 0.25;
        const targetX = baseX - Math.cos(ang) * 1.15;
        const targetZ = baseZ + Math.sin(ang) * 0.72 + 0.16;
        const targetY = (customBobo ? 1.12 : 1.56) + Math.sin(ang * 2) * 0.14;
        boboAnchor.position.x = THREE.MathUtils.damp(boboAnchor.position.x, targetX, 3.2, rawDt);
        boboAnchor.position.z = THREE.MathUtils.damp(boboAnchor.position.z, targetZ, 3.2, rawDt);
        boboAnchor.position.y = THREE.MathUtils.damp(boboAnchor.position.y, targetY, 3.2, rawDt);
      } else {
        const restX = 0.32;
        const restZ = 0.62;
        const restY = customBobo ? 1.06 + Math.sin(elapsed * 2.0) * 0.065 : 1.52;
        boboAnchor.position.x = THREE.MathUtils.damp(boboAnchor.position.x, restX, 2.8, rawDt);
        boboAnchor.position.z = THREE.MathUtils.damp(boboAnchor.position.z, restZ, 2.8, rawDt);
        boboAnchor.position.y = THREE.MathUtils.damp(boboAnchor.position.y, restY, 3.0, rawDt);
      }

      // Sync Bobo's soft floating terrace shadow directly beneath her
      boboShadow.position.x = boboAnchor.position.x;
      boboShadow.position.z = boboAnchor.position.z;

      // Determine current calm showcase beat (Tung Tung stays in natural, seamless idle!)
      const isWaveBeat = cycle >= 8.5 && cycle < 11.0;

      boboAnchor.getWorldPosition(_boboWorld);

      if (customTung) {
        if (customTung.getAnimState() !== 'idle') {
          customTung.setAnimState('idle');
        }
        // Subtle natural glance toward Bobo when she glides near, else resting softly toward camera
        customTung.setLookTarget(orbitPhase || isWaveBeat ? _boboWorld : camera.position);
        customTung.update(dt);
      } else {
        tungTung.update(elapsed, dt, orbitPhase || Math.sin(elapsed * 0.35) > 0.2 ? _boboWorld : camera.position);
      }

      if (customBobo) {
        if (orbitPhase) {
          if (customBobo.getAnimState() !== 'fly') customBobo.setAnimState('fly');
        } else if (isWaveBeat) {
          if (customBobo.getAnimState() !== 'wave') customBobo.setAnimState('wave');
        } else if (customBobo.getAnimState() === 'fly') {
          customBobo.setAnimState('idle');
        }
        customBobo.setLookTarget(isWaveBeat || Math.sin(elapsed * 0.52 + 0.8) > 0.15 ? camera.position : _tungFaceWorld);
        customBobo.update(dt);
      } else {
        const boboLookCamera = isWaveBeat || Math.sin(elapsed * 0.52 + 0.8) > 0.25;
        if (boboLookCamera) {
          _boboLookAt.copy(camera.position);
        } else {
          _boboLookAt.copy(_tungFaceWorld);
        }
        bobo.update(elapsed, dt, _boboLookAt);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('bobo-style-changed', syncBoboStyle);
      window.removeEventListener(CUSTOM_GLB_EVENT, onCustomGlbChanged);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);

      if (customBobo) {
        boboAnchor.remove(customBobo.root);
        customBobo.dispose();
        customBobo = null;
      }
      if (customTung) {
        tungAnchor.remove(customTung.root);
        customTung.dispose();
        customTung = null;
      }
      bobo.dispose();
      tungTung.dispose();
      castle.dispose();
      contactShadowTex.dispose();
      shadowMat.dispose();
      boboShadowMat.dispose();
      tungShadow.geometry.dispose();
      boboShadow.geometry.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [quality, onContextLostChange]);

  if (webglUnavailable) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07121d] px-6 text-center">
        <img
          src="/src/assets/images/bg_dark_village_menu_1798628561305.jpg"
          alt="Moonlit dark fantasy castle"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="relative z-10 max-w-md rounded-xl border border-slate-700/80 bg-[#07121d]/85 px-5 py-4 text-xs text-slate-200 shadow-2xl">
          3D showcase unavailable because WebGL is disabled or unsupported on this device. All game features and 2D gameplay remain fully playable.
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full overflow-hidden bg-[#07121d]"
      aria-label="3D Main Menu Showcase featuring Bobo and Tung Tung"
    />
  );
}
