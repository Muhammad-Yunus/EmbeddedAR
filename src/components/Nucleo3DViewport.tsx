import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  RotateCcw,
  VideoOff,
  X,
  Zap,
} from 'lucide-react';
import {
  BoardCameraPreset,
  BoardComponent,
  BoardDefinition,
  BoardId,
  BoardPin,
  BUS_META,
  PeripheralBus,
} from '../data/boardTypes';
import { BoardModelHandles, buildBoardModel } from '../three/buildBoardModel';
import {
  detectBoardInVideoFrame,
  NucleoDetectionResult,
  resetNucleoTracker,
} from '../vision/nucleoBoardDetector';

export type SelectionItem =
  | { kind: 'pin'; data: BoardPin }
  | { kind: 'component'; data: BoardComponent }
  | null;

const ALL_QUICK_BUSES: PeripheralBus[] = [
  'POWER',
  'SPI',
  'I2C',
  'UART',
  'ADC',
  'TIMER',
  'CAN',
  'ETH',
  'USB',
  'DEBUG',
];

const NUCLEO_KEY_COMPONENT_IDS = new Set([
  'mcu-stm32h753',
  'stlink-v3',
  'mipi10-cn5',
  'eth-rj45',
  'usb-otg',
  'btn-user',
  'user-leds',
]);

const _projVec = new THREE.Vector3();

interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  label: string;
  sublabel: string;
  kind: 'pin' | 'component';
  colorHex: string;
}

interface Nucleo3DViewportProps {
  board: BoardDefinition;
  boards: BoardDefinition[];
  onSelectBoard: (id: BoardId) => void;
  activeBus: PeripheralBus | null;
  onChangeBus: (bus: PeripheralBus | null) => void;
  selection: SelectionItem;
  onSelect: (item: SelectionItem) => void;
  cameraToggleSignal?: number;
  onCameraArChange?: (active: boolean) => void;
  lang: 'id' | 'en';
}

export const Nucleo3DViewport: React.FC<Nucleo3DViewportProps> = ({
  board,
  boards,
  onSelectBoard,
  activeBus,
  onChangeBus,
  selection,
  onSelect,
  cameraToggleSignal,
  onCameraArChange,
  lang,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const boardRef = useRef<BoardModelHandles | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const [exploded, setExploded] = useState(0);
  const [showArOverlay, setShowArOverlay] = useState(true);
  const [showCallouts, setShowCallouts] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraArActive, setCameraArActive] = useState(false);
  const [arTrackMode, setArTrackMode] = useState<'auto' | 'manual'>('auto');
  const [arDetected, setArDetected] = useState(false);
  const [arConfidence, setArConfidence] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);

  const boardQuickBuses = useMemo(
    () => ALL_QUICK_BUSES.filter((bus) => board.pins.some((p) => p.buses.includes(bus))),
    [board]
  );

  // Mutable refs for animation loop without re-creating WebGL context
  const stateRef = useRef({
    board,
    exploded: 0,
    activeBus: activeBus as PeripheralBus | null,
    selectedPinId: null as string | null,
    selectedComponentId: null as string | null,
    showArOverlay: true,
    showCallouts: true,
    cameraArActive: false,
    arTrackMode: 'auto' as 'auto' | 'manual',
    arDetected: false,
    arTargetPos: new THREE.Vector3(0, 0, 0),
    arTargetRotY: 0,
    arTargetScaleX: 1,
    arTargetScaleZ: 1,
    arSnapNextFrame: true,
    camTransitionActive: false,
    camTargetPos: new THREE.Vector3(...board.cameraPresets[0].pos),
    camTargetLook: new THREE.Vector3(...board.cameraPresets[0].target),
  });

  const requestRenderRef = useRef<() => void>(() => {});
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Sync props/state to ref and trigger render
  useEffect(() => {
    stateRef.current.board = board;
    stateRef.current.exploded = exploded;
    stateRef.current.activeBus = activeBus;
    stateRef.current.selectedPinId = selection?.kind === 'pin' ? selection.data.id : null;
    stateRef.current.selectedComponentId =
      selection?.kind === 'component' ? selection.data.id : null;
    stateRef.current.showArOverlay = showArOverlay;
    stateRef.current.showCallouts = showCallouts;
    stateRef.current.cameraArActive = cameraArActive;
    stateRef.current.arTrackMode = arTrackMode;
    stateRef.current.arDetected = arDetected;

    if (controlsRef.current) {
      controlsRef.current.enabled = !(cameraArActive && arTrackMode === 'auto');
    }

    boardRef.current?.updatePinHighlights(
      activeBus,
      stateRef.current.selectedPinId,
      stateRef.current.selectedComponentId,
      showArOverlay,
      cameraArActive
    );

    requestRenderRef.current();
  }, [
    board,
    exploded,
    activeBus,
    selection,
    showArOverlay,
    showCallouts,
    cameraArActive,
    arTrackMode,
    arDetected,
  ]);

  // Focus camera gently when a selection comes from outside (e.g. Pinout Matrix)
  const focusOnTarget = useCallback((xMm: number, zMm: number) => {
    if (stateRef.current.cameraArActive && stateRef.current.arTrackMode === 'auto') {
      return;
    }
    const x = xMm * 0.1;
    const z = zMm * 0.1;
    const zoomScale = Math.max(0.65, Math.min(1.0, stateRef.current.board.lengthMm / 95));
    stateRef.current.camTargetLook.set(x, 0.35, z);
    stateRef.current.camTargetPos.set(
      x + (x >= 0 ? 4.2 : -4.2) * zoomScale,
      5.4 * zoomScale,
      z + 4.8 * zoomScale
    );
    stateRef.current.camTransitionActive = true;
    requestRenderRef.current();
  }, []);

  // Handle WebRTC Camera Pass-Through AR mode
  const toggleCameraAr = useCallback(async () => {
    const defaultPreset = stateRef.current.board.cameraPresets[0];
    if (cameraArActive) {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
      resetNucleoTracker();
      setCameraArActive(false);
      setArDetected(false);
      setArConfidence(0);
      setCameraError(null);

      if (boardRef.current) {
        boardRef.current.root.position.set(0, 0, 0);
        boardRef.current.root.rotation.set(0, 0, 0);
        boardRef.current.root.scale.set(1, 1, 1);
        boardRef.current.root.visible = true;
      }
      if (controlsRef.current) {
        controlsRef.current.enabled = true;
      }
      if (sceneRef.current && rendererRef.current) {
        sceneRef.current.background = new THREE.Color(0xeef2f8);
        sceneRef.current.fog = new THREE.FogExp2(0xeef2f8, 0.014);
        rendererRef.current.setClearColor(0xeef2f8, 1);
      }
      stateRef.current.camTargetPos.set(...defaultPreset.pos);
      stateRef.current.camTargetLook.set(...defaultPreset.target);
      stateRef.current.camTransitionActive = true;
      requestRenderRef.current();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        lang === 'id'
          ? 'Browser ini tidak mendukung akses kamera WebRTC.'
          : 'WebRTC camera is unavailable in this browser.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      resetNucleoTracker();
      setExploded(0);
      setArTrackMode('auto');
      setArDetected(false);
      setArConfidence(0);
      setCameraArActive(true);
      setCameraError(null);
      setShowArOverlay(true);
      stateRef.current.arTargetPos.set(0, 0, 0);
      stateRef.current.arTargetRotY = 0;
      stateRef.current.arTargetScaleX = 1;
      stateRef.current.arTargetScaleZ = 1;
      stateRef.current.arSnapNextFrame = true;
      stateRef.current.camTransitionActive = false;

      if (cameraRef.current && controlsRef.current) {
        cameraRef.current.position.set(0, 18, 0.001);
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
        controlsRef.current.enabled = false;
      }
      if (sceneRef.current && rendererRef.current) {
        sceneRef.current.background = null;
        sceneRef.current.fog = null;
        rendererRef.current.setClearColor(0x000000, 0);
      }
      requestRenderRef.current();
    } catch {
      setCameraError(
        lang === 'id'
          ? 'Izin kamera ditolak atau kamera tidak terdeteksi. Mode studio 3D tetap aktif.'
          : 'Camera permission denied or no webcam found.'
      );
    }
  }, [cameraArActive, lang]);

  useEffect(() => {
    onCameraArChange?.(cameraArActive);
  }, [cameraArActive, onCameraArChange]);

  const prevCameraSignalRef = useRef(cameraToggleSignal ?? 0);
  useEffect(() => {
    if (
      cameraToggleSignal !== undefined &&
      cameraToggleSignal !== prevCameraSignalRef.current
    ) {
      prevCameraSignalRef.current = cameraToggleSignal;
      void toggleCameraAr();
    }
  }, [cameraToggleSignal, toggleCameraAr]);

  // Real-time board detection loop when Live Camera AR (Auto-Detect) is active
  useEffect(() => {
    if (!cameraArActive || arTrackMode !== 'auto') {
      resetNucleoTracker();
      return;
    }

    let wasDetected = false;
    const boardWUnits = board.widthMm * 0.1;
    const boardLUnits = board.lengthMm * 0.1;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      const container = mountRef.current;
      if (!video || !container) return;

      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;

      const res: NucleoDetectionResult = detectBoardInVideoFrame(board, video, w, h);
      if (res.detected) {
        const visH = 2 * 18 * Math.tan((42 * Math.PI) / 180 / 2);
        const visW = visH * (w / h);
        const targetX = (res.centerX - 0.5) * visW;
        const targetZ = (res.centerY - 0.5) * visH;
        const targetScaleX = (res.widthFracH * visH) / boardWUnits;
        const targetScaleZ = (res.lengthFracH * visH) / boardLUnits;
        const targetRotY = res.angleRad;

        const prevPos = stateRef.current.arTargetPos;
        const rotDiff = Math.abs(
          Math.atan2(
            Math.sin(targetRotY - stateRef.current.arTargetRotY),
            Math.cos(targetRotY - stateRef.current.arTargetRotY)
          )
        );
        const poseChanged =
          !wasDetected ||
          Math.abs(targetX - prevPos.x) > 0.002 ||
          Math.abs(targetZ - prevPos.z) > 0.002 ||
          Math.abs(targetScaleX - stateRef.current.arTargetScaleX) > 0.002 ||
          Math.abs(targetScaleZ - stateRef.current.arTargetScaleZ) > 0.002 ||
          rotDiff > 0.002;

        if (!wasDetected) {
          wasDetected = true;
          stateRef.current.arSnapNextFrame = true;
          setArDetected(true);
        }

        const nextConf = Math.round(res.confidence * 100);
        setArConfidence((prev) => (prev === nextConf ? prev : nextConf));

        if (poseChanged) {
          stateRef.current.arTargetPos.set(targetX, 0, targetZ);
          stateRef.current.arTargetScaleX = targetScaleX;
          stateRef.current.arTargetScaleZ = targetScaleZ;
          stateRef.current.arTargetRotY = targetRotY;
          requestRenderRef.current();
        }
      } else if (wasDetected) {
        wasDetected = false;
        stateRef.current.arSnapNextFrame = true;
        setArDetected(false);
        setArConfidence(0);
        requestRenderRef.current();
      }
    }, 100);

    return () => {
      window.clearInterval(timer);
      resetNucleoTracker();
    };
  }, [board, cameraArActive, arTrackMode]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL tidak tersedia pada perangkat atau browser ini.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xeef2f8, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 620;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f8);
    scene.fog = new THREE.FogExp2(0xeef2f8, 0.014);
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const initPreset = stateRef.current.board.cameraPresets[0];
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(...initPreset.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.96;
    controls.target.set(...initPreset.target);
    controlsRef.current = controls;

    // Warm Key + Soft Pastel Fill + Cool Sky Rim Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6eb, 1.55);
    keyLight.position.set(8, 14, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa5b4fc, 0.75);
    rimLight.position.set(-9, 6, -10);
    scene.add(rimLight);

    // Subtle pastel studio workbench grid
    const grid = new THREE.GridHelper(28, 28, 0xc7d2e4, 0xdde4f0);
    grid.position.y = -0.02;
    scene.add(grid);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster restricted to layer 1 (pins & component proxies)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastHoverTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      const activeModel = boardRef.current;
      if (!activeModel || !activeModel.root.visible) {
        renderer.domElement.style.cursor = 'default';
        setHoveredName(null);
        return;
      }

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(activeModel.clickableObjects, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        renderer.domElement.style.cursor = 'pointer';
        if (data.type === 'pin') {
          const p = data.pin as BoardPin;
          setHoveredName(`${p.id} · ${p.stm32Pin} (${p.primarySignal})`);
        } else if (data.type === 'component') {
          const c = data.component as BoardComponent;
          setHoveredName(`${c.designator} · ${c.name}`);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredName(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const activeModel = boardRef.current;
      if (!activeModel || !activeModel.root.visible) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(activeModel.clickableObjects, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (data.type === 'pin') {
          onSelectRef.current({ kind: 'pin', data: data.pin as BoardPin });
        } else if (data.type === 'component') {
          onSelectRef.current({ kind: 'component', data: data.component as BoardComponent });
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Konteks WebGL terputus sementara.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function computeProjectedLabels(w: number, h: number) {
      const activeModel = boardRef.current;
      const currentBoard = stateRef.current.board;
      if (
        !activeModel ||
        !stateRef.current.showCallouts ||
        !activeModel.root.visible ||
        (stateRef.current.cameraArActive &&
          stateRef.current.arTrackMode === 'auto' &&
          !stateRef.current.arDetected)
      ) {
        setProjectedLabels([]);
        return;
      }

      activeModel.root.updateMatrixWorld(true);
      const isCamAr = stateRef.current.cameraArActive;
      const nextLabels: ProjectedLabel[] = [];

      for (const comp of currentBoard.components) {
        const isSelected = stateRef.current.selectedComponentId === comp.id;
        if (currentBoard.id === 'stm32-nucleo-h753zi') {
          if (!NUCLEO_KEY_COMPONENT_IDS.has(comp.id) && !isSelected) continue;
        } else if (comp.id === 'esp32-headers' && !isSelected) {
          continue;
        }

        const compY = isCamAr
          ? 0.16
          : comp.heightMm * 0.1 + 0.42 + activeModel.connectorsLayer.position.y;
        _projVec.set(comp.xMm * 0.1, compY, comp.zMm * 0.1);
        _projVec.applyMatrix4(activeModel.root.matrixWorld);
        _projVec.project(camera);
        if (_projVec.z > 1) continue;
        const sx = ((_projVec.x + 1) / 2) * w;
        const sy = (-(_projVec.y - 1) / 2) * h;
        nextLabels.push({
          id: comp.id,
          x: sx,
          y: sy,
          visible: sx > 40 && sx < w - 40 && sy > 40 && sy < h - 90,
          label: comp.designator,
          sublabel: comp.name.split(' ')[0],
          kind: 'component',
          colorHex: '#10B981',
        });
      }

      if (stateRef.current.selectedPinId) {
        const pin = currentBoard.pins.find((p) => p.id === stateRef.current.selectedPinId);
        if (pin) {
          const pinLabelY = isCamAr
            ? 0.25
            : currentBoard.id === 'stm32-nucleo-h753zi'
            ? pin.connector === 'CN11' || pin.connector === 'CN12'
              ? 0.72
              : 1.42
            : currentBoard.id === 'arduino-uno-r3'
            ? 1.32
            : currentBoard.id === 'esp32-s3-devkitc-1'
            ? 1.02
            : 0.65;
          _projVec.set(pin.xMm * 0.1, pinLabelY + activeModel.arOverlayLayer.position.y, pin.zMm * 0.1);
          _projVec.applyMatrix4(activeModel.root.matrixWorld);
          _projVec.project(camera);
          if (_projVec.z <= 1) {
            nextLabels.push({
              id: pin.id,
              x: ((_projVec.x + 1) / 2) * w,
              y: (-(_projVec.y - 1) / 2) * h,
              visible: true,
              label: `${pin.id} · ${pin.stm32Pin}`,
              sublabel: pin.primarySignal,
              kind: 'pin',
              colorHex: BUS_META[pin.buses[0]].colorHex,
            });
          }
        }
      }

      setProjectedLabels(nextLabels);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const activeModel = boardRef.current;
        if (!activeModel) {
          renderBusy = false;
          return;
        }

        const now = performance.now();
        const delta = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const targetExplode = stateRef.current.exploded;
        const nextSmdY = THREE.MathUtils.damp(
          activeModel.smdLayer.position.y,
          targetExplode * 0.9,
          8,
          delta
        );
        const nextConnY = THREE.MathUtils.damp(
          activeModel.connectorsLayer.position.y,
          targetExplode * 1.9,
          8,
          delta
        );
        const nextArY = THREE.MathUtils.damp(
          activeModel.arOverlayLayer.position.y,
          targetExplode * 2.8,
          8,
          delta
        );

        activeModel.smdLayer.position.y = nextSmdY;
        activeModel.connectorsLayer.position.y = nextConnY;
        activeModel.arOverlayLayer.position.y = nextArY;

        let needsMoreFrames =
          Math.abs(nextSmdY - targetExplode * 0.9) > 0.005 ||
          Math.abs(nextConnY - targetExplode * 1.9) > 0.005 ||
          Math.abs(nextArY - targetExplode * 2.8) > 0.005;

        if (stateRef.current.cameraArActive && stateRef.current.arTrackMode === 'auto') {
          activeModel.root.visible = stateRef.current.arDetected;
          if (stateRef.current.arDetected) {
            const tp = stateRef.current.arTargetPos;
            const tsX = stateRef.current.arTargetScaleX;
            const tsZ = stateRef.current.arTargetScaleZ;
            if (stateRef.current.arSnapNextFrame) {
              activeModel.root.position.set(tp.x, 0, tp.z);
              activeModel.root.scale.set(tsX, (tsX + tsZ) * 0.5, tsZ);
              activeModel.root.rotation.y = stateRef.current.arTargetRotY;
              stateRef.current.arSnapNextFrame = false;
            } else {
              const nx = THREE.MathUtils.damp(activeModel.root.position.x, tp.x, 12, delta);
              const nz = THREE.MathUtils.damp(activeModel.root.position.z, tp.z, 12, delta);
              const nsX = THREE.MathUtils.damp(activeModel.root.scale.x, tsX, 12, delta);
              const nsZ = THREE.MathUtils.damp(activeModel.root.scale.z, tsZ, 12, delta);

              const diffAngle = Math.atan2(
                Math.sin(stateRef.current.arTargetRotY - activeModel.root.rotation.y),
                Math.cos(stateRef.current.arTargetRotY - activeModel.root.rotation.y)
              );
              const nRot = activeModel.root.rotation.y + diffAngle * (1 - Math.exp(-12 * delta));

              activeModel.root.position.set(nx, 0, nz);
              activeModel.root.scale.set(nsX, (nsX + nsZ) * 0.5, nsZ);
              activeModel.root.rotation.y = nRot;

              if (
                Math.abs(nx - tp.x) > 0.01 ||
                Math.abs(nz - tp.z) > 0.01 ||
                Math.abs(nsX - tsX) > 0.005 ||
                Math.abs(nsZ - tsZ) > 0.005 ||
                Math.abs(diffAngle) > 0.01
              ) {
                needsMoreFrames = true;
              }
            }
          }
        } else {
          activeModel.root.visible = true;
          if (
            activeModel.root.position.lengthSq() > 0.0001 ||
            Math.abs(activeModel.root.rotation.y) > 0.0001 ||
            Math.abs(activeModel.root.scale.x - 1) > 0.0001
          ) {
            activeModel.root.position.set(0, 0, 0);
            activeModel.root.rotation.set(0, 0, 0);
            activeModel.root.scale.set(1, 1, 1);
          }
        }

        if (stateRef.current.camTransitionActive) {
          camera.position.lerp(stateRef.current.camTargetPos, 1 - Math.exp(-7 * delta));
          controls.target.lerp(stateRef.current.camTargetLook, 1 - Math.exp(-7 * delta));
          if (
            camera.position.distanceTo(stateRef.current.camTargetPos) < 0.04 &&
            controls.target.distanceTo(stateRef.current.camTargetLook) < 0.04
          ) {
            stateRef.current.camTransitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        grid.visible = !stateRef.current.cameraArActive;

        controls.update();
        renderer.render(scene, camera);
        computeProjectedLabels(container?.clientWidth || width, container?.clientHeight || height);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    const onControlsStart = () => {
      stateRef.current.camTransitionActive = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      if (boardRef.current) {
        scene.remove(boardRef.current.root);
        boardRef.current.dispose();
        boardRef.current = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Build / Swap active 3D development board model whenever `board` changes
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    if (boardRef.current) {
      scene.remove(boardRef.current.root);
      boardRef.current.dispose();
      boardRef.current = null;
    }

    resetNucleoTracker();
    setExploded(0);
    setArDetected(false);
    setArConfidence(0);
    setHoveredName(null);

    stateRef.current.board = board;
    stateRef.current.exploded = 0;
    stateRef.current.arDetected = false;
    stateRef.current.arTargetPos.set(0, 0, 0);
    stateRef.current.arTargetRotY = 0;
    stateRef.current.arTargetScaleX = 1;
    stateRef.current.arTargetScaleZ = 1;
    stateRef.current.arSnapNextFrame = true;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const model = buildBoardModel(board, maxAniso, () => requestRenderRef.current());
    scene.add(model.root);
    boardRef.current = model;

    model.updatePinHighlights(
      stateRef.current.activeBus,
      stateRef.current.selectedPinId,
      stateRef.current.selectedComponentId,
      stateRef.current.showArOverlay,
      stateRef.current.cameraArActive
    );

    if (!stateRef.current.cameraArActive) {
      const preset = board.cameraPresets[0];
      stateRef.current.camTargetPos.set(...preset.pos);
      stateRef.current.camTargetLook.set(...preset.target);
      stateRef.current.camTransitionActive = true;
    }

    requestRenderRef.current();
  }, [board]);

  const applyPreset = (preset: BoardCameraPreset) => {
    stateRef.current.camTargetPos.set(...preset.pos);
    stateRef.current.camTargetLook.set(...preset.target);
    stateRef.current.camTransitionActive = true;
    requestRenderRef.current();
  };

  // Scanning reticle aspect ratio tailored to active board footprint
  const reticleMaxH = 420;
  const reticleW = Math.round(reticleMaxH * (board.widthMm / board.lengthMm));

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] min-h-[580px] overflow-hidden bg-[#EEF2F8]">
      {/* Live WebRTC Camera Feed behind transparent WebGL Canvas when AR Camera Mode is active */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
          cameraArActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Dedicated Isolated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Live AR Scanning Reticle (Pinout-only overlay, no solid 3D board) */}
      {cameraArActive && arTrackMode === 'auto' && !arDetected && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10">
          <div
            style={{
              width: `min(${Math.max(170, reticleW)}px, 64vw)`,
              height: `min(${reticleMaxH}px, 62vh)`,
            }}
            className="border-2 border-dashed border-[#6380F2]/80 rounded-xl relative flex items-center justify-center"
          >
            <div className="bg-white/94 border border-[#D4DDF2] rounded-lg px-3.5 py-2.5 text-center max-w-[240px] shadow-md">
              <div className="text-xs font-mono font-semibold text-[#3350C0]">
                {lang === 'id'
                  ? `Mencari papan ${board.shortName}...`
                  : `Scanning for ${board.shortName}...`}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                {lang === 'id' ? board.arScanHintId : board.arScanHintEn}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WebGL Error Fallback */}
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EEF2F8] p-6 z-20">
          <div className="max-w-md border border-[#DCE3F1] bg-white rounded-xl p-6 text-center shadow-sm">
            <Cpu className="w-8 h-8 text-[#4F6FE8] mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">Viewport 3D Tidak Tersedia</h3>
            <p className="text-sm text-slate-600 mt-1">{webglError}</p>
          </div>
        </div>
      )}

      {/* Projected 2D Semantic AR Callout Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {projectedLabels.map((lbl) => {
          if (!lbl.visible) return null;
          const isSelected =
            (selection?.kind === 'pin' && selection.data.id === lbl.id) ||
            (selection?.kind === 'component' && selection.data.id === lbl.id);
          return (
            <button
              key={lbl.id}
              type="button"
              onClick={() => {
                if (lbl.kind === 'component') {
                  const comp = board.components.find((c) => c.id === lbl.id);
                  if (comp) onSelect({ kind: 'component', data: comp });
                } else {
                  const pin = board.pins.find((p) => p.id === lbl.id);
                  if (pin) onSelect({ kind: 'pin', data: pin });
                }
              }}
              style={{
                transform: `translate(${lbl.x}px, ${lbl.y}px) translate(-50%, -100%)`,
              }}
              className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md border text-left transition-colors duration-150 shadow-sm ${
                isSelected
                  ? 'bg-[#EAEFFE] border-[#6380F2] text-[#243B8F] shadow-md'
                  : 'bg-white/95 border-[#DCE3F1] text-slate-800 hover:border-[#6380F2]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold whitespace-nowrap">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: lbl.colorHex }}
                />
                <span>{lbl.label}</span>
              </div>
              <div className="text-[10px] text-slate-500 whitespace-nowrap max-w-[140px] truncate">
                {lbl.sublabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* Top-Left Multi-Board Switcher & Readout Card */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-2 max-w-md">
        <div className="pointer-events-auto bg-white/94 border border-[#DCE3F1] rounded-xl p-2.5 shadow-sm space-y-2">
          <div className="flex flex-wrap items-center gap-1 bg-[#F1F4FA] p-1 rounded-lg">
            {boards.map((b) => {
              const active = b.id === board.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBoard(b.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#2F4AB8] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {b.shortName}
                </button>
              );
            })}
          </div>

          <div className="px-1">
            <div className="text-xs font-mono font-semibold text-[#3B59CE]">
              {board.mcuName} · {board.widthMm} × {board.lengthMm} mm · {board.pins.length} Pin
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {hoveredName ? (
                <span className="font-mono font-medium text-teal-700">{hoveredName}</span>
              ) : lang === 'id' ? (
                `Klik pin header atau komponen ${board.shortName} untuk inspeksi`
              ) : (
                `Click any ${board.shortName} pin or component to inspect`
              )}
            </div>
            {cameraError && (
              <div className="text-xs text-amber-700 mt-1.5">{cameraError}</div>
            )}
          </div>
        </div>

        {cameraArActive && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium shadow-xs ${
                arTrackMode === 'manual'
                  ? 'bg-[#EEF3FF] border-[#B6C8FA] text-[#2F4AB8]'
                  : arDetected
                  ? 'bg-[#E6F7F1] border-[#A7E3CE] text-teal-800'
                  : 'bg-[#FFF5E6] border-[#F4D5A6] text-amber-800'
              }`}
            >
              {arTrackMode === 'manual'
                ? lang === 'id'
                  ? 'Overlay Manual (Geser/Zoom)'
                  : 'Manual Pinout Overlay'
                : arDetected
                ? lang === 'id'
                  ? `${board.shortName} Terdeteksi (${arConfidence}%) · ${board.pins.length} Pin`
                  : `${board.shortName} Locked (${arConfidence}%)`
                : lang === 'id'
                ? `Memindai ${board.shortName}...`
                : `Scanning ${board.shortName}...`}
            </div>

            <button
              type="button"
              onClick={() => {
                resetNucleoTracker();
                if (arTrackMode === 'auto') {
                  setArTrackMode('manual');
                  setArDetected(true);
                  if (boardRef.current) {
                    boardRef.current.root.position.set(0, 0, 0);
                    boardRef.current.root.rotation.set(0, 0, 0);
                    boardRef.current.root.scale.set(1, 1, 1);
                  }
                  if (cameraRef.current && controlsRef.current) {
                    cameraRef.current.position.set(0, 18, 0.001);
                    controlsRef.current.target.set(0, 0, 0);
                    controlsRef.current.enabled = true;
                    controlsRef.current.update();
                  }
                } else {
                  setArTrackMode('auto');
                  setArDetected(false);
                  setArConfidence(0);
                  stateRef.current.arTargetScaleX = 1;
                  stateRef.current.arTargetScaleZ = 1;
                  stateRef.current.arSnapNextFrame = true;
                  if (cameraRef.current && controlsRef.current) {
                    cameraRef.current.position.set(0, 18, 0.001);
                    controlsRef.current.target.set(0, 0, 0);
                    controlsRef.current.enabled = false;
                    controlsRef.current.update();
                  }
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-[#DCE3F1] bg-white/95 text-xs font-medium text-slate-700 hover:border-[#6380F2] hover:text-slate-900 shadow-xs transition-colors whitespace-nowrap"
            >
              {arTrackMode === 'auto'
                ? lang === 'id'
                  ? 'Sesuaikan Manual'
                  : 'Manual Align'
                : lang === 'id'
                ? 'Deteksi Otomatis'
                : 'Auto Detect'}
            </button>
          </div>
        )}
      </div>

      {/* Non-Blocking Detail Slide-Over Sheet when User Clicks a Pin or Component */}
      {selection && (
        <aside className="absolute top-4 right-4 z-20 w-[340px] max-w-[calc(100vw-2rem)] max-h-[calc(100%-8.5rem)] overflow-y-auto bg-white/96 border border-[#DCE3F1] rounded-xl p-4 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-mono font-semibold text-[#3B59CE]">
                {selection.kind === 'pin'
                  ? `${selection.data.connector} · Pin ${selection.data.pinNumber}${
                      selection.data.arduinoLabel ? ` (${selection.data.arduinoLabel})` : ''
                    }`
                  : selection.data.designator}
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {selection.kind === 'pin'
                  ? `${selection.data.stm32Pin} — ${selection.data.primarySignal}`
                  : selection.data.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-[#F1F4FA] transition-colors"
              aria-label="Tutup panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selection.kind === 'pin' ? (
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex items-center justify-between border-y border-[#EDF1F8] py-2">
                <div>
                  <span className="text-slate-500">Toleransi IO</span>
                  <div
                    className={`font-mono font-semibold mt-0.5 ${
                      selection.data.tolerance.includes('3.3V')
                        ? 'text-amber-700'
                        : 'text-teal-700'
                    }`}
                  >
                    {selection.data.tolerance}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">Tegangan</span>
                  <div className="font-mono text-slate-800 mt-0.5 tabular-nums">
                    {selection.data.voltage}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-slate-500 mb-1">Koordinat Papan (relatif pusat PCB)</div>
                <div className="font-mono text-slate-800 tabular-nums">
                  X = {selection.data.xMm.toFixed(2)} mm · Z = {selection.data.zMm.toFixed(2)} mm
                </div>
              </div>

              <div>
                <div className="text-slate-500 mb-1.5">Alternate Functions (AF)</div>
                <div className="text-slate-700 font-mono leading-relaxed">
                  {selection.data.alternateFunctions.join(' · ')}
                </div>
              </div>

              <div>
                <div className="text-slate-500 mb-1">Catatan Hardware</div>
                <p className="text-slate-600 leading-relaxed">
                  {lang === 'id' ? selection.data.notesId : selection.data.notesEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => focusOnTarget(selection.data.xMm, selection.data.zMm)}
                className="w-full py-2 px-3 rounded-lg bg-[#EEF3FF] border border-[#CBD8FB] text-[#3350C0] hover:bg-[#E2EAFF] font-semibold transition-colors"
              >
                {lang === 'id' ? 'Fokus Kamera ke Pin Ini' : 'Focus Camera on Pin'}
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              <p className="text-slate-600 leading-relaxed">
                {lang === 'id' ? selection.data.summaryId : selection.data.summaryEn}
              </p>

              <div className="border-t border-[#EDF1F8] pt-2.5 space-y-1.5">
                {selection.data.specs.map((sp) => (
                  <div key={sp.label} className="flex justify-between gap-3">
                    <span className="text-slate-500 shrink-0">{sp.label}</span>
                    <span className="font-mono text-slate-800 text-right">{sp.value}</span>
                  </div>
                ))}
              </div>

              {selection.data.relatedPins.length > 0 && (
                <div className="border-t border-[#EDF1F8] pt-2.5">
                  <div className="text-slate-500 mb-1">Pin Terkait</div>
                  <div className="font-mono text-[#3B59CE] font-medium">
                    {selection.data.relatedPins.join(' · ')}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => focusOnTarget(selection.data.xMm, selection.data.zMm)}
                className="w-full py-2 px-3 rounded-lg bg-[#EAF8F3] border border-[#BFE8D9] text-teal-800 hover:bg-[#DCF3EB] font-semibold transition-colors"
              >
                {lang === 'id' ? 'Fokus Kamera ke Komponen' : 'Focus Camera on Component'}
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Collapsible Unified Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-white/95 border border-[#DCE3F1] text-xs font-medium text-slate-600 hover:text-slate-900 shadow-xs transition-colors whitespace-nowrap"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>
            {dockCollapsed
              ? lang === 'id'
                ? 'Tampilkan Kontrol'
                : 'Show Controls'
              : lang === 'id'
              ? 'Sembunyikan Kontrol'
              : 'Hide Controls'}
          </span>
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-white/96 border border-[#DCE3F1] rounded-xl p-3 shadow-lg space-y-2.5">
            {/* Row 1: Camera Presets + Exploded Slider + AR Camera Mode */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 bg-[#F1F4FA] p-1 rounded-lg overflow-x-auto">
                {board.cameraPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={cameraArActive && arTrackMode === 'auto'}
                    onClick={() => applyPreset(preset)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      cameraArActive && arTrackMode === 'auto'
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setExploded(0);
                    onChangeBus(null);
                    onSelect(null);
                    if (cameraArActive) {
                      resetNucleoTracker();
                      setArDetected(false);
                      setArConfidence(0);
                      stateRef.current.arTargetScaleX = 1;
                      stateRef.current.arTargetScaleZ = 1;
                      stateRef.current.arSnapNextFrame = true;
                      if (cameraRef.current && controlsRef.current) {
                        cameraRef.current.position.set(0, 18, 0.001);
                        controlsRef.current.target.set(0, 0, 0);
                        controlsRef.current.update();
                      }
                    } else {
                      applyPreset(board.cameraPresets[0]);
                    }
                  }}
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-white rounded-md transition-colors"
                  title="Reset tampilan"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2.5 min-w-[180px]">
                <Layers className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="text-xs text-slate-600 whitespace-nowrap">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={exploded}
                  disabled={cameraArActive}
                  onChange={(e) => setExploded(parseFloat(e.target.value))}
                  aria-label="Exploded view"
                  className={`w-24 accent-[#4F6FE8] ${
                    cameraArActive ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                />
                <span className="text-xs font-mono text-slate-600 w-9 text-right tabular-nums">
                  {Math.round(exploded * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowArOverlay((v) => !v)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    showArOverlay
                      ? 'bg-[#EEF3FF] border-[#B6C8FA] text-[#2F4AB8]'
                      : 'bg-[#F6F8FC] border-[#DCE3F1] text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    Pin AR
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCallouts((v) => !v)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    showCallouts
                      ? 'bg-[#EAF8F3] border-[#B2E2D1] text-teal-800'
                      : 'bg-[#F6F8FC] border-[#DCE3F1] text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Label
                </button>
                <button
                  type="button"
                  onClick={toggleCameraAr}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    cameraArActive
                      ? 'bg-[#FCE9EE] border-[#F3BDCC] text-rose-700 hover:bg-[#F9DCE4]'
                      : 'bg-[#4F6FE8] text-white border-[#4F6FE8] hover:bg-[#4160D8]'
                  }`}
                >
                  {cameraArActive ? (
                    <>
                      <VideoOff className="w-3.5 h-3.5" />
                      Matikan Kamera
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5" />
                      Kamera AR Live
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Row 2: Peripheral Bus Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[#EDF1F8]">
              <button
                type="button"
                onClick={() => onChangeBus(null)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeBus === null
                    ? 'bg-[#4F6FE8] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-[#F1F4FA]'
                }`}
              >
                {lang === 'id' ? 'Semua Pin' : 'All Pins'}
              </button>
              {boardQuickBuses.map((bus) => {
                const meta = BUS_META[bus];
                const active = activeBus === bus;
                return (
                  <button
                    key={bus}
                    type="button"
                    onClick={() => onChangeBus(active ? null : bus)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#EAEFFE] text-[#2842A8] border border-[#C2D2FA] font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-[#F1F4FA] border border-transparent'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: meta.colorHex }}
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
