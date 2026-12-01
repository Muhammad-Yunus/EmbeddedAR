import * as THREE from 'three';
import {
  BUS_META,
  NUCLEO_COMPONENTS,
  NUCLEO_PINS,
  NucleoComponent,
  NucleoPin,
  PeripheralBus,
} from '../data/nucleoH753Data';

export interface NucleoBoardHandles {
  root: THREE.Group;
  pcbLayer: THREE.Group;
  smdLayer: THREE.Group;
  connectorsLayer: THREE.Group;
  arOverlayLayer: THREE.Group;
  pinMarkers: Map<string, THREE.Mesh>;
  componentProxies: Map<string, THREE.Mesh>;
  clickableObjects: THREE.Object3D[];
  updatePinHighlights: (
    activeBus: PeripheralBus | null,
    selectedPinId: string | null,
    selectedComponentId: string | null,
    showArOverlay: boolean,
    cameraArActive?: boolean
  ) => void;
  dispose: () => void;
}

/**
 * Draws the fallback white MB1364B silkscreen while the real photo textures load,
 * then composites the real cropped MB1364B top & MB1364E bottom photos onto the CanvasTextures.
 */
function createPcbPhotoTexture(
  imageUrl: string,
  isBottom: boolean,
  maxAnisotropy: number,
  onLoaded?: () => void
): THREE.CanvasTexture {
  const w = 1024;
  const h = 1946; // 70 : 133 board ratio
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White MB1364 solder mask base
  ctx.fillStyle = '#F3F5F8';
  ctx.fillRect(0, 0, w, h);

  // Subtle ST Blue silkscreen markings fallback
  ctx.strokeStyle = '#1D4ED8';
  ctx.fillStyle = '#1D4ED8';
  ctx.lineWidth = 3;
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';

  if (!isBottom) {
    ctx.fillText('ST-LINK V3', w * 0.56, h * 0.14);
    ctx.fillText('MB1364B', w * 0.72, h * 0.85);
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CN8', 210, h * 0.42);
    ctx.fillText('CN9', 210, h * 0.59);
    ctx.textAlign = 'right';
    ctx.fillText('CN7', w - 210, h * 0.35);
    ctx.fillText('CN10', w - 210, h * 0.56);
  } else {
    ctx.fillText('MB1364E', w * 0.48, h * 0.84);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  // Load real board photograph and crop strictly to the 70x133mm FR4 PCB boundary
  // Top photo (425x747): PCB sits at x=40.5..375.0 (w=334.5), y=52.5..694.0 (h=641.5)
  // Bottom photo (318x628): PCB sits at x=1.0..316.5 (w=315.5), y=3.5..606.5 (h=603.0)
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const sx = isBottom ? 1.0 : 40.5;
      const sy = isBottom ? 3.5 : 52.5;
      const sw = isBottom ? 315.5 : 334.5;
      const sh = isBottom ? 603.0 : 641.5;

      if (img.width >= sx + sw && img.height >= sy + sh) {
        ctx.fillStyle = '#F3F5F8';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        tex.needsUpdate = true;
        onLoaded?.();
      }
    } catch {
      // Keep clean white MB1364 fallback if image read fails
    }
  };
  img.src = imageUrl;

  return tex;
}

function createChipLabelTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1B1F27';
  ctx.fillRect(0, 0, 512, 512);

  // Pin 1 index dot
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(64, 64, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ST', 256, 170);

  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(title, 256, 250);

  ctx.font = '24px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(subtitle, 256, 315);
  ctx.fillText('ARM CORTEX-M7', 256, 360);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 3D STM32 Nucleo-144 H753ZI (MB1364B/E White PCB) model.
 * Scale: 1 Three.js unit = 10 mm (70mm x 133mm => 7.0 x 13.3 units).
 */
export function buildNucleoBoardModel(
  maxAnisotropy: number,
  onTextureLoaded?: () => void
): NucleoBoardHandles {
  const MM_TO_UNIT = 0.1;

  const root = new THREE.Group();
  const pcbLayer = new THREE.Group();
  const smdLayer = new THREE.Group();
  const connectorsLayer = new THREE.Group();
  const arOverlayLayer = new THREE.Group();

  root.add(pcbLayer, smdLayer, connectorsLayer, arOverlayLayer);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Real Top & Bottom MB1364 Photo Textures
  const pcbTopTex = track(
    createPcbPhotoTexture('/textures/nucleo-mb1364b-top.png', false, maxAnisotropy, onTextureLoaded)
  );
  const pcbBottomTex = track(
    createPcbPhotoTexture('/textures/nucleo-mb1364e-bottom.png', true, maxAnisotropy, onTextureLoaded)
  );
  // Align bottom photo to -Y BoxGeometry UVs: flip horizontally (CN11->-X, CN12->+X) and set flipY=false (ST-LINK->-Z, RJ45->+Z)
  pcbBottomTex.flipY = false;
  pcbBottomTex.wrapS = THREE.RepeatWrapping;
  pcbBottomTex.repeat.x = -1;

  const pcbTopMat = track(
    new THREE.MeshStandardMaterial({
      map: pcbTopTex,
      roughness: 0.42,
      metalness: 0.05,
    })
  );
  const pcbBottomMat = track(
    new THREE.MeshStandardMaterial({
      map: pcbBottomTex,
      roughness: 0.45,
      metalness: 0.05,
    })
  );
  const pcbEdgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.65,
      metalness: 0.04,
    })
  );
  const blackPlasticMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.55,
      metalness: 0.05,
    })
  );
  const goldPadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.9,
    })
  );
  const brushedSteelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.15,
    })
  );
  const blueButtonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.35,
      metalness: 0.05,
    })
  );
  const blackButtonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.05,
    })
  );

  // 1. White FR4 PCB Substrate (70mm x 1.6mm x 133mm)
  const pcbGeo = track(new THREE.BoxGeometry(7.0, 0.16, 13.3));
  const pcbMesh = new THREE.Mesh(pcbGeo, [
    pcbEdgeMat,
    pcbEdgeMat,
    pcbTopMat,
    pcbBottomMat,
    pcbEdgeMat,
    pcbEdgeMat,
  ]);
  pcbMesh.position.y = 0.08;
  pcbMesh.castShadow = true;
  pcbMesh.receiveShadow = true;
  pcbLayer.add(pcbMesh);

  // Morpho Gold Through-Hole Pads (CN11 Left & CN12 Right: 144 flat ENIG rings locked to exact pin coordinates)
  const morphoPins = NUCLEO_PINS.filter((p) => p.connector === 'CN11' || p.connector === 'CN12');
  const morphoRingGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 12));
  const morphoRingsInst = new THREE.InstancedMesh(morphoRingGeo, goldPadMat, morphoPins.length);
  const dummy = new THREE.Object3D();
  morphoPins.forEach((pin, idx) => {
    dummy.position.set(pin.xMm * MM_TO_UNIT, 0.168, pin.zMm * MM_TO_UNIT);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    morphoRingsInst.setMatrixAt(idx, dummy.matrix);
  });
  morphoRingsInst.computeBoundingSphere();
  pcbLayer.add(morphoRingsInst);

  // 2. SMD & IC Layer (Photo-calibrated MB1364B coordinates)
  // U14: Main MCU STM32H753ZIT6 (LQFP-144 at x=+0.26mm, z=-4.41mm)
  const mcuGroup = new THREE.Group();
  mcuGroup.position.set(0.026, 0.16, -0.441);
  const mcuTopTex = track(createChipLabelTexture('STM32H753ZIT6', 'LQFP144 · 480MHz'));
  const mcuTopMat = track(
    new THREE.MeshStandardMaterial({
      map: mcuTopTex,
      roughness: 0.45,
      metalness: 0.12,
    })
  );
  const mcuPkgGeo = track(new THREE.BoxGeometry(2.05, 0.15, 2.05));
  const mcuPkg = new THREE.Mesh(mcuPkgGeo, [
    blackPlasticMat,
    blackPlasticMat,
    mcuTopMat,
    blackPlasticMat,
    blackPlasticMat,
    blackPlasticMat,
  ]);
  mcuPkg.position.y = 0.09;
  mcuPkg.castShadow = true;
  mcuGroup.add(mcuPkg);

  // 144 Gull-Wing Leads around LQFP-144
  const leadGeo = track(new THREE.BoxGeometry(0.028, 0.04, 0.12));
  const leadsInst = new THREE.InstancedMesh(leadGeo, brushedSteelMat, 144);
  let leadIdx = 0;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 36; i++) {
      const offset = -0.9 + i * (1.8 / 35);
      dummy.rotation.set(0, (side * Math.PI) / 2, 0);
      if (side === 0) dummy.position.set(offset, 0.03, 1.07);
      if (side === 1) dummy.position.set(1.07, 0.03, offset);
      if (side === 2) dummy.position.set(offset, 0.03, -1.07);
      if (side === 3) dummy.position.set(-1.07, 0.03, offset);
      dummy.updateMatrix();
      leadsInst.setMatrixAt(leadIdx++, dummy.matrix);
    }
  }
  leadsInst.computeBoundingSphere();
  mcuGroup.add(leadsInst);
  smdLayer.add(mcuGroup);

  // U7: ST-LINK V3 MCU (STM32F723IEK6 at x=-3.51mm, z=-53.75mm)
  const stlinkMcuGeo = track(new THREE.BoxGeometry(0.92, 0.12, 1.18));
  const stlinkMcu = new THREE.Mesh(stlinkMcuGeo, blackPlasticMat);
  stlinkMcu.position.set(-0.351, 0.22, -5.375);
  stlinkMcu.castShadow = true;
  smdLayer.add(stlinkMcu);

  // U12: 5V_VIN Regulator (x=-11.67mm, z=-38.82mm)
  const u12Geo = track(new THREE.BoxGeometry(0.75, 0.14, 0.85));
  const u12Mesh = new THREE.Mesh(u12Geo, blackPlasticMat);
  u12Mesh.position.set(-1.167, 0.23, -3.882);
  smdLayer.add(u12Mesh);

  // U15: LAN8742A Ethernet PHY (x=+3.19mm, z=+28.87mm)
  const phyGeo = track(new THREE.BoxGeometry(0.48, 0.09, 0.5));
  const phyMesh = new THREE.Mesh(phyGeo, blackPlasticMat);
  phyMesh.position.set(0.319, 0.21, 2.887);
  smdLayer.add(phyMesh);

  // U17: Ethernet Magnetics Transformer KMS-1102NL (x=+5.49mm, z=+45.15mm)
  const magGeo = track(new THREE.BoxGeometry(1.32, 0.52, 1.05));
  const magMesh = new THREE.Mesh(magGeo, blackPlasticMat);
  magMesh.position.set(0.549, 0.42, 4.515);
  magMesh.castShadow = true;
  smdLayer.add(magMesh);

  // LD3 (Red -0.58mm), LD2 (Yellow +2.77mm), LD1 (Green +6.33mm) User LEDs at z=-37.89mm
  const ld3Mat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );
  const ld2Mat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );
  const ld1Mat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  const ledGeo = track(new THREE.BoxGeometry(0.16, 0.08, 0.22));
  const ld3Mesh = new THREE.Mesh(ledGeo, ld3Mat);
  ld3Mesh.position.set(-0.058, 0.2, -3.789);
  const ld2Mesh = new THREE.Mesh(ledGeo, ld2Mat);
  ld2Mesh.position.set(0.277, 0.2, -3.789);
  const ld1Mesh = new THREE.Mesh(ledGeo, ld1Mat);
  ld1Mesh.position.set(0.633, 0.2, -3.789);
  smdLayer.add(ld3Mesh, ld2Mesh, ld1Mesh);

  // 3. Connectors & Headers Layer (Photo-calibrated MB1364B coordinates)
  // CN5: MIPI10 10-pin Debug Header (Top-Left x=-29.25mm, z=-51.57mm)
  const mipiGeo = track(new THREE.BoxGeometry(0.69, 0.52, 1.24));
  const mipiMesh = new THREE.Mesh(mipiGeo, blackPlasticMat);
  mipiMesh.position.set(-2.925, 0.42, -5.157);
  mipiMesh.castShadow = true;
  connectorsLayer.add(mipiMesh);

  // CN1: ST-LINK/V3E USB Micro-B (Top-Right-Center x=+14.70mm, z=-63.60mm)
  const cn1Geo = track(new THREE.BoxGeometry(1.05, 0.32, 0.72));
  const cn1Mesh = new THREE.Mesh(cn1Geo, brushedSteelMat);
  cn1Mesh.position.set(1.47, 0.32, -6.36);
  cn1Mesh.castShadow = true;
  connectorsLayer.add(cn1Mesh);

  // JP2: 5V PWR 2x4 Jumper Header (Top-Right x=+22.13mm, z=-51.26mm)
  const jp2Geo = track(new THREE.BoxGeometry(0.62, 0.6, 1.14));
  const jp2Mesh = new THREE.Mesh(jp2Geo, blackPlasticMat);
  jp2Mesh.position.set(2.213, 0.46, -5.126);
  jp2Mesh.castShadow = true;
  connectorsLayer.add(jp2Mesh);

  // Small Jumper Blocks (JP1, JP3, JP4, JP5, JP6)
  const smallJpGeo = track(new THREE.BoxGeometry(0.45, 0.42, 0.28));
  const jpCoords: [number, number][] = [
    [-0.267, -6.329], // JP1
    [-2.318, -3.633], // JP3
    [-0.11, -3.001],  // JP4
    [-0.235, -2.586], // JP5
    [0.78, -2.763],   // JP6
  ];
  for (const [jx, jz] of jpCoords) {
    const jm = new THREE.Mesh(smallJpGeo, blackPlasticMat);
    jm.position.set(jx, 0.37, jz);
    connectorsLayer.add(jm);
  }

  // Zio Female Headers: CN8 & CN9 on LEFT (-23.18mm), CN7 & CN10 on RIGHT (+23.38mm)
  const zioSpecs = [
    { x: -2.318, z: -1.545, len: 2.15 }, // CN8 (Left-Top)
    { x: -2.318, z: 1.683, len: 3.92 },  // CN9 (Left-Bottom)
    { x: 2.338, z: -2.193, len: 2.66 },  // CN7 (Right-Top)
    { x: 2.338, z: 1.421, len: 4.43 },   // CN10 (Right-Bottom)
  ];
  for (const h of zioSpecs) {
    const hGeo = track(new THREE.BoxGeometry(0.5, 0.85, h.len));
    const hMesh = new THREE.Mesh(hGeo, blackPlasticMat);
    hMesh.position.set(h.x, 0.585, h.z);
    hMesh.castShadow = true;
    connectorsLayer.add(hMesh);
  }

  // B1 Blue USER Button (Bottom-Left x=-27.15mm, z=+61.01mm)
  const btnBaseGeo = track(new THREE.BoxGeometry(0.62, 0.22, 0.68));
  const btnCapGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20));
  const b1Base = new THREE.Mesh(btnBaseGeo, brushedSteelMat);
  b1Base.position.set(-2.715, 0.27, 6.101);
  const b1Cap = new THREE.Mesh(btnCapGeo, blueButtonMat);
  b1Cap.position.set(-2.715, 0.45, 6.101);
  connectorsLayer.add(b1Base, b1Cap);

  // CN13 User USB Micro-AB (Bottom-Left-Center x=-13.65mm, z=+64.50mm)
  const cn13Geo = track(new THREE.BoxGeometry(1.05, 0.3, 0.65));
  const cn13Mesh = new THREE.Mesh(cn13Geo, brushedSteelMat);
  cn13Mesh.position.set(-1.365, 0.31, 6.45);
  cn13Mesh.castShadow = true;
  connectorsLayer.add(cn13Mesh);

  // CN14 Ethernet RJ45 MagJack (Bottom-Right-Center x=+10.41mm, z=+60.50mm)
  const rj45Geo = track(new THREE.BoxGeometry(1.85, 1.35, 1.85));
  const rj45Mesh = new THREE.Mesh(rj45Geo, brushedSteelMat);
  rj45Mesh.position.set(1.041, 0.84, 6.05);
  rj45Mesh.castShadow = true;
  const rj45PortGeo = track(new THREE.BoxGeometry(1.3, 0.9, 0.15));
  const rj45Port = new THREE.Mesh(rj45PortGeo, blackPlasticMat);
  rj45Port.position.set(1.041, 0.8, 6.95);
  connectorsLayer.add(rj45Mesh, rj45Port);

  // B2 Black RESET Button (Bottom-Right x=+27.15mm, z=+61.11mm)
  const b2Base = new THREE.Mesh(btnBaseGeo, brushedSteelMat);
  b2Base.position.set(2.715, 0.27, 6.111);
  const b2Cap = new THREE.Mesh(btnCapGeo, blackButtonMat);
  b2Cap.position.set(2.715, 0.45, 6.111);
  connectorsLayer.add(b2Base, b2Cap);

  // 4. ARCore Augmented Image Tracking Overlay Layer
  const reticlePoints = [
    new THREE.Vector3(-3.65, 0.2, -6.8),
    new THREE.Vector3(3.65, 0.2, -6.8),
    new THREE.Vector3(3.65, 0.2, 6.8),
    new THREE.Vector3(-3.65, 0.2, 6.8),
    new THREE.Vector3(-3.65, 0.2, -6.8),
  ];
  const reticleGeo = track(new THREE.BufferGeometry().setFromPoints(reticlePoints));
  const reticleMat = track(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
    })
  );
  const reticleLine = new THREE.Line(reticleGeo, reticleMat);
  arOverlayLayer.add(reticleLine);

  // Wireframe subsystem outlines shown ONLY in Live Camera AR mode (instead of solid 3D Nucleo board)
  const arFramesGroup = new THREE.Group();
  const arFrameMat = track(
    new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.72,
    })
  );
  const arZioFrameMat = track(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    })
  );

  for (const comp of NUCLEO_COMPONENTS) {
    if (comp.id === 'morpho-cn11' || comp.id === 'morpho-cn12') continue;
    const isZio = comp.id.startsWith('zio-');
    const fw = comp.widthMm * MM_TO_UNIT;
    const fl = comp.lengthMm * MM_TO_UNIT;
    const hw = fw * 0.5;
    const hl = fl * 0.5;
    const rectPts = [
      new THREE.Vector3(-hw, 0.04, -hl),
      new THREE.Vector3(hw, 0.04, -hl),
      new THREE.Vector3(hw, 0.04, hl),
      new THREE.Vector3(-hw, 0.04, hl),
      new THREE.Vector3(-hw, 0.04, -hl),
    ];
    const lineGeo = track(new THREE.BufferGeometry().setFromPoints(rectPts));
    const frameLine = new THREE.Line(lineGeo, isZio ? arZioFrameMat : arFrameMat);
    frameLine.position.set(comp.xMm * MM_TO_UNIT, 0, comp.zMm * MM_TO_UNIT);
    arFramesGroup.add(frameLine);
  }
  arFramesGroup.visible = false;
  arOverlayLayer.add(arFramesGroup);

  const clickableObjects: THREE.Object3D[] = [];
  const pinMarkers = new Map<string, THREE.Mesh>();
  const componentProxies = new Map<string, THREE.Mesh>();

  for (const comp of NUCLEO_COMPONENTS) {
    const proxyGeo = track(
      new THREE.BoxGeometry(
        comp.widthMm * MM_TO_UNIT,
        Math.max(comp.heightMm * MM_TO_UNIT, 0.3),
        comp.lengthMm * MM_TO_UNIT
      )
    );
    const proxyMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(
      comp.xMm * MM_TO_UNIT,
      Math.max(comp.heightMm * MM_TO_UNIT, 0.3) * 0.5 + 0.18,
      comp.zMm * MM_TO_UNIT
    );
    proxy.userData = { type: 'component', component: comp };
    proxy.layers.enable(1);
    arOverlayLayer.add(proxy);
    componentProxies.set(comp.id, proxy);
    clickableObjects.push(proxy);
  }

  const beaconGeo = track(new THREE.CylinderGeometry(0.068, 0.068, 0.34, 14));
  for (const pin of NUCLEO_PINS) {
    const primaryBus = pin.buses[0] ?? 'GPIO';
    const baseColor = new THREE.Color(BUS_META[primaryBus].colorHex);
    const markerMat = track(
      new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.2,
        transparent: true,
        opacity: 0.92,
      })
    );
    const marker = new THREE.Mesh(beaconGeo, markerMat);
    const yBase = pin.connector === 'CN11' || pin.connector === 'CN12' ? 0.36 : 1.06;
    marker.position.set(pin.xMm * MM_TO_UNIT, yBase, pin.zMm * MM_TO_UNIT);
    marker.userData = { type: 'pin', pin };
    marker.layers.enable(1);
    arOverlayLayer.add(marker);
    pinMarkers.set(pin.id, marker);
    clickableObjects.push(marker);
  }

  function updatePinHighlights(
    activeBus: PeripheralBus | null,
    selectedPinId: string | null,
    selectedComponentId: string | null,
    showArOverlay: boolean,
    cameraArActive = false
  ) {
    // In Live Camera AR mode, hide the solid 3D Nucleo board & components so the real
    // physical STM32 Nucleo-144 in the camera feed shows through cleanly with only pinout overlays!
    pcbLayer.visible = !cameraArActive;
    smdLayer.visible = !cameraArActive;
    connectorsLayer.visible = !cameraArActive;
    arFramesGroup.visible = cameraArActive;
    reticleLine.visible = showArOverlay || cameraArActive;

    pinMarkers.forEach((mesh, id) => {
      const pin = mesh.userData.pin as NucleoPin;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const matches = !activeBus || pin.buses.includes(activeBus);
      const isSelected = selectedPinId === id;

      mesh.visible = showArOverlay || isSelected || Boolean(activeBus && matches);

      const isMorpho = pin.connector === 'CN11' || pin.connector === 'CN12';
      mesh.position.y = cameraArActive ? (isMorpho ? 0.08 : 0.14) : isMorpho ? 0.36 : 1.06;

      const displayBus = activeBus && pin.buses.includes(activeBus) ? activeBus : pin.buses[0];
      const busColor = new THREE.Color(BUS_META[displayBus].colorHex);
      mat.color.copy(busColor);
      mat.emissive.copy(busColor);

      if (isSelected) {
        mesh.scale.set(1.55, cameraArActive ? 1.0 : 1.8, 1.55);
        mat.emissiveIntensity = 1.8;
        mat.opacity = 1.0;
      } else if (matches) {
        mesh.scale.set(1.0, cameraArActive ? 0.55 : 1.0, 1.0);
        mat.emissiveIntensity = cameraArActive ? 0.95 : 0.55;
        mat.opacity = 0.95;
      } else {
        mesh.scale.set(0.65, 0.35, 0.65);
        mat.emissiveIntensity = 0.05;
        mat.opacity = 0.18;
      }
    });

    componentProxies.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const comp = mesh.userData.component as NucleoComponent;
      const isSelected = selectedComponentId === id;
      mat.opacity = isSelected ? 0.24 : 0.0;
      mat.color.setHex(comp.category === 'MCU' ? 0x38bdf8 : 0x10b981);
    });
  }

  return {
    root,
    pcbLayer,
    smdLayer,
    connectorsLayer,
    arOverlayLayer,
    pinMarkers,
    componentProxies,
    clickableObjects,
    updatePinHighlights,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
