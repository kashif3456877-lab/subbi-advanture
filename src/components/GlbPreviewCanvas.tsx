import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, Upload } from 'lucide-react';
import {
  acquireMountedCustomGlb,
  type MountedCustomGlb,
} from '../game/three/customGlbCache.ts';
import type { AnyCharAnimState } from '../game/three/characterAnimationSystem.ts';
import type { RigInspectionReport } from '../game/three/characterRigInspector.ts';
import type {
  CustomGlbSlot,
  CustomGlbTransform,
} from '../game/three/customGlbStorage.ts';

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

export function GlbPreviewCanvas({
  slot,
  modelVersion,
  selectedAnimation,
  animState = 'idle',
  playing,
  transform,
  onPickFile,
  onRigReport,
}: {
  slot: CustomGlbSlot;
  /** Incremented whenever the stored model for this slot is saved/replaced/removed. `0` means no model stored. */
  modelVersion: number;
  selectedAnimation: string | null;
  animState?: AnyCharAnimState;
  playing: boolean;
  transform: CustomGlbTransform;
  onPickFile: () => void;
  onRigReport?: (report: RigInspectionReport | null) => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef<MountedCustomGlb | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [status, setStatus] = useState<'empty' | 'loading' | 'ready' | 'error'>(modelVersion > 0 ? 'loading' : 'empty');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadPct, setLoadPct] = useState(0);

  const transformRef = useRef(transform);
  transformRef.current = transform;
  const animRef = useRef(selectedAnimation);
  animRef.current = selectedAnimation;
  const animStateRef = useRef(animState);
  animStateRef.current = animState;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const onRigReportRef = useRef(onRigReport);
  onRigReportRef.current = onRigReport;

  const resetView = () => {
    const cam = cameraRef.current;
    const ctl = controlsRef.current;
    if (!cam || !ctl) return;
    cam.position.set(0, 1.45, 3.65);
    ctl.target.set(0, 0.92, 0);
    ctl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (modelVersion <= 0) {
      setStatus('empty');
      setErrorMsg(null);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'default',
      });
    } catch {
      setStatus('error');
      setErrorMsg('WebGL is unavailable or disabled in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07121c);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 80);
    camera.position.set(0, 1.45, 3.65);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 0.6;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(0, 0.92, 0);
    controls.update();
    controlsRef.current = controls;

    // Balanced studio lighting for clear model inspection
    scene.add(new THREE.HemisphereLight(0xa3d8f0, 0x1d2830, 0.9));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
    key.position.set(3.5, 5.5, 4.0);
    if (renderer.shadowMap.enabled) {
      key.castShadow = true;
      key.shadow.mapSize.width = 512;
      key.shadow.mapSize.height = 512;
      key.shadow.camera.near = 0.5;
      key.shadow.camera.far = 16;
      key.shadow.camera.left = -2.5;
      key.shadow.camera.right = 2.5;
      key.shadow.camera.top = 3;
      key.shadow.camera.bottom = -1;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x5eead4, 1.25);
    rim.position.set(-3, 3.5, -3.5);
    scene.add(rim);

    // Subtle dark pedestal stage & radial reference grid
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.68, 0.14, 36),
      new THREE.MeshStandardMaterial({
        color: 0x0e1d2b,
        roughness: 0.72,
        metalness: 0.16,
      }),
    );
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(3.0, 12, 0x2dd4bf, 0x1c3447);
    grid.position.y = 0.004;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.28;
    scene.add(grid);

    const modelAnchor = new THREE.Group();
    scene.add(modelAnchor);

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

    let cancelled = false;
    setStatus('loading');
    setErrorMsg(null);
    setLoadPct(8);

    acquireMountedCustomGlb(slot, 1.85, renderer.shadowMap.enabled, (pct) => {
      if (!cancelled) setLoadPct(pct);
    })
      .then((mounted) => {
        if (cancelled) {
          mounted?.dispose();
          return;
        }
        if (!mounted) {
          setStatus('empty');
          onRigReportRef.current?.(null);
          return;
        }
        mountedRef.current = mounted;
        mounted.applyTransform(transformRef.current);
        if (animRef.current) mounted.playAnimation(animRef.current, 0.01);
        mounted.setAnimState(animStateRef.current, { force: true });
        mounted.setPaused(!playingRef.current);
        modelAnchor.add(mounted.root);
        onRigReportRef.current?.(mounted.rigReport);
        setStatus('ready');

        // Frame nicely based on actual loaded bounds
        const box = new THREE.Box3().setFromObject(mounted.root);
        if (!box.isEmpty()) {
          const center = new THREE.Vector3();
          const size = new THREE.Vector3();
          box.getCenter(center);
          box.getSize(size);
          controls.target.set(center.x, Math.max(0.4, center.y), center.z);
          const dist = Math.max(2.4, Math.max(size.y, size.x) * 1.95);
          camera.position.set(center.x, center.y + size.y * 0.18, center.z + dist);
          controls.update();
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load custom GLB preview.');
      });

    let disposed = false;
    let frameId = 0;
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
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
          else {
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
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (mountedRef.current) {
        mountedRef.current.update(dt);
      }
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelled = true;
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      if (mountedRef.current) {
        modelAnchor.remove(mountedRef.current.root);
        mountedRef.current.dispose();
        mountedRef.current = null;
      }
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [slot, modelVersion]);

  // Live animation clip switch without rebuilding renderer
  useEffect(() => {
    if (mountedRef.current && selectedAnimation) {
      mountedRef.current.playAnimation(selectedAnimation, 0.25);
    }
  }, [selectedAnimation]);

  // Live animation state machine switch (all Bobo / Tung Tung states!)
  useEffect(() => {
    if (mountedRef.current && animState) {
      mountedRef.current.setAnimState(animState, { force: true });
    }
  }, [animState]);

  // Live pause/resume toggle
  useEffect(() => {
    if (mountedRef.current) {
      mountedRef.current.setPaused(!playing);
    }
  }, [playing]);

  // Live transform sliders
  useEffect(() => {
    if (mountedRef.current) {
      mountedRef.current.applyTransform(transform);
    }
  }, [transform]);

  return (
    <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-lg border border-slate-700/80 bg-[#07121c]">
      <div ref={mountRef} className={`h-full w-full ${status === 'empty' ? 'hidden' : 'block'}`} />

      {status === 'empty' && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
          <Upload className="h-7 w-7 text-slate-400" />
          <p className="text-xs font-semibold text-slate-200">
            No custom {slot === 'bobo' ? 'Bobo' : 'Tung Tung'} .glb uploaded yet
          </p>
          <p className="text-[11px] text-slate-400 max-w-xs">
            Drop a valid glTF 2.0 binary (.glb) file here or choose a file (up to 512 MB).
          </p>
          <button
            type="button"
            onClick={onPickFile}
            className="mt-1 cursor-pointer rounded-md border border-teal-400/50 bg-teal-900/60 px-3.5 py-1.5 text-xs font-bold text-teal-100 hover:bg-teal-800/70 transition-colors"
          >
            Choose .glb File
          </button>
        </div>
      )}

      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#07121c]/85 px-4 text-center">
          <div className="text-xs font-semibold text-teal-200">Loading 3D preview ({loadPct}%)...</div>
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-teal-400 transition-all duration-150"
              style={{ width: `${Math.max(6, loadPct)}%` }}
            />
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#07121c]/95 px-4 text-center">
          <p className="text-xs font-bold text-rose-300">Could not preview model</p>
          <p className="text-[11px] text-slate-300 max-w-xs">{errorMsg}</p>
        </div>
      )}

      {status === 'ready' && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
          <span className="rounded bg-[#050d16]/85 px-2 py-0.5 text-[10px] text-slate-300">
            Drag to rotate · Scroll/pinch to zoom · Right-drag to pan
          </span>
          <button
            type="button"
            onClick={resetView}
            title="Reset preview camera"
            className="pointer-events-auto flex cursor-pointer items-center gap-1 rounded bg-[#050d16]/90 px-2 py-1 text-[10px] font-semibold text-slate-200 border border-slate-600/60 hover:border-teal-400/60"
          >
            <RotateCcw className="h-3 w-3" />
            Reset View
          </button>
        </div>
      )}
    </div>
  );
}
