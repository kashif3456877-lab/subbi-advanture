import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ProgressionManager } from '../game/ProgressionManager.ts';
import { buildBobo3D } from '../game/three/buildBobo3D.ts';
import { buildTungTung3D } from '../game/three/buildTungTung3D.ts';
import type { AnyCharAnimState } from '../game/three/characterAnimationSystem.ts';
import {
  acquireMountedCustomGlb,
  type MountedCustomGlb,
} from '../game/three/customGlbCache.ts';
import type { CustomGlbSlot } from '../game/three/customGlbStorage.ts';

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

/**
 * Reusable live 3D Character Stage for Shop/Hub previews, Photo Mode 3D Studio, and
 * future 3D gameplay views. Uses the user's uploaded GLB + full rig/animation state
 * machine when stored in IndexedDB, falling back seamlessly to built-in 3D Bobo/Tung Tung.
 */
export function Character3DStage({
  slots,
  boboState = 'idle',
  tungState = 'idle',
  heightClass = 'h-56 sm:h-64',
  interactive = true,
  className = '',
}: {
  slots: CustomGlbSlot[];
  boboState?: AnyCharAnimState;
  tungState?: AnyCharAnimState;
  heightClass?: string;
  interactive?: boolean;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const boboCustomRef = useRef<MountedCustomGlb | null>(null);
  const tungCustomRef = useRef<MountedCustomGlb | null>(null);
  const boboStateRef = useRef(boboState);
  boboStateRef.current = boboState;
  const tungStateRef = useRef(tungState);
  tungStateRef.current = tungState;
  const [unavailable, setUnavailable] = useState(false);

  const slotsKey = slots.join(',');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'default',
        alpha: true,
      });
    } catch {
      setUnavailable(true);
      return;
    }

    setUnavailable(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07131f);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const showBoth = slots.includes('bobo') && slots.includes('tung_tung');
    const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 60);
    camera.position.set(0, showBoth ? 1.35 : 1.18, showBoth ? 4.4 : 3.2);

    const controls = interactive ? new OrbitControls(camera, renderer.domElement) : null;
    if (controls) {
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = 1.2;
      controls.maxDistance = 8;
      controls.maxPolarAngle = Math.PI * 0.56;
      controls.target.set(0, showBoth ? 0.92 : 0.85, 0);
      controls.update();
    } else {
      camera.lookAt(0, showBoth ? 0.92 : 0.85, 0);
    }

    scene.add(new THREE.HemisphereLight(0x9bd7f2, 0x1a2630, 0.88));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(3.2, 5.4, 4.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x5eead4, 1.35);
    rim.position.set(-3.0, 3.6, -3.5);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(showBoth ? 2.1 : 1.35, showBoth ? 2.25 : 1.48, 0.12, 36),
      new THREE.MeshStandardMaterial({ color: 0x0d1c2a, roughness: 0.72, metalness: 0.18 }),
    );
    floor.position.y = -0.06;
    scene.add(floor);

    const boboAnchor = new THREE.Group();
    const tungAnchor = new THREE.Group();
    if (showBoth) {
      boboAnchor.position.set(-0.78, 0.55, 0.18);
      boboAnchor.rotation.y = 0.25;
      tungAnchor.position.set(0.62, 0, -0.05);
      tungAnchor.rotation.y = -0.22;
    } else {
      boboAnchor.position.set(0, 0.35, 0);
      tungAnchor.position.set(0, 0, 0);
    }
    scene.add(boboAnchor);
    scene.add(tungAnchor);

    let fallbackBobo: ReturnType<typeof buildBobo3D> | null = null;
    let fallbackTung: ReturnType<typeof buildTungTung3D> | null = null;
    let cancelled = false;

    if (slots.includes('bobo')) {
      fallbackBobo = buildBobo3D(maxAniso, isSoftwareGl);
      const st = ProgressionManager.getBoboStyle();
      fallbackBobo.applyStyle(st.wing, st.accessory, st.aura);
      fallbackBobo.group.scale.setScalar(0.95);
      boboAnchor.add(fallbackBobo.group);

      void acquireMountedCustomGlb('bobo', 1.15, renderer.shadowMap.enabled)
        .then((mounted) => {
          if (cancelled) {
            mounted?.dispose();
            return;
          }
          if (mounted) {
            boboCustomRef.current = mounted;
            mounted.setAnimState(boboStateRef.current, { force: true });
            boboAnchor.add(mounted.root);
            if (fallbackBobo) fallbackBobo.group.visible = false;
          }
        })
        .catch(() => {});
    }

    if (slots.includes('tung_tung')) {
      fallbackTung = buildTungTung3D(maxAniso, isSoftwareGl);
      fallbackTung.group.scale.setScalar(0.92);
      tungAnchor.add(fallbackTung.group);

      void acquireMountedCustomGlb('tung_tung', 1.85, renderer.shadowMap.enabled)
        .then((mounted) => {
          if (cancelled) {
            mounted?.dispose();
            return;
          }
          if (mounted) {
            tungCustomRef.current = mounted;
            mounted.setAnimState(tungStateRef.current, { force: true });
            tungAnchor.add(mounted.root);
            if (fallbackTung) fallbackTung.group.visible = false;
          }
        })
        .catch(() => {});
    }

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let disposed = false;
    let frameId = 0;
    let elapsed = 0;
    let lastTs = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      if (boboCustomRef.current) {
        boboCustomRef.current.setLookTarget(camera.position);
        boboCustomRef.current.update(dt);
      } else if (fallbackBobo) {
        fallbackBobo.update(elapsed, dt, camera.position);
      }

      if (tungCustomRef.current) {
        tungCustomRef.current.setLookTarget(camera.position);
        tungCustomRef.current.update(dt);
      } else if (fallbackTung) {
        fallbackTung.update(elapsed, dt, camera.position);
      }

      controls?.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) frameId = window.setTimeout(tick, 90);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelled = true;
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls?.dispose();
      if (boboCustomRef.current) {
        boboAnchor.remove(boboCustomRef.current.root);
        boboCustomRef.current.dispose();
        boboCustomRef.current = null;
      }
      if (tungCustomRef.current) {
        tungAnchor.remove(tungCustomRef.current.root);
        tungCustomRef.current.dispose();
        tungCustomRef.current = null;
      }
      fallbackBobo?.dispose();
      fallbackTung?.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotsKey, interactive]);

  useEffect(() => {
    if (boboCustomRef.current) boboCustomRef.current.setAnimState(boboState, { force: true });
  }, [boboState]);

  useEffect(() => {
    if (tungCustomRef.current) tungCustomRef.current.setAnimState(tungState, { force: true });
  }, [tungState]);

  if (unavailable) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-slate-700 bg-[#07131f] text-xs text-slate-300 ${heightClass} ${className}`}>
        3D preview unavailable (WebGL disabled).
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`overflow-hidden rounded-xl border border-slate-700/80 bg-[#07131f] ${heightClass} ${className}`}
    />
  );
}
