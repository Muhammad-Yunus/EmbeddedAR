import * as THREE from 'three';
import {
  BoardComponent,
  BoardDefinition,
  BoardPin,
  BUS_META,
  PeripheralBus,
} from '../data/boardTypes';
import { buildNucleoBoardModel } from './buildNucleoBoardModel';

export interface BoardModelHandles {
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

function createProceduralSilkscreenTexture(
  board: BoardDefinition,
  isBottom: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = Math.round((w * board.lengthMm) / board.widthMm);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const mmToPxX = (xMm: number) => ((xMm + board.widthMm * 0.5) / board.widthMm) * w;
  const mmToPxY = (zMm: number) => ((zMm + board.lengthMm * 0.5) / board.lengthMm) * h;

  // Base solder mask
  ctx.fillStyle = board.pcbColorHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle copper trace pattern beneath solder mask
  ctx.strokeStyle =
    board.pcbFinish === 'matte-black'
      ? 'rgba(255,255,255,0.045)'
      : board.pcbFinish === 'green'
      ? 'rgba(134, 239, 172, 0.14)'
      : 'rgba(203, 213, 225, 0.16)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 10; i++) {
    const y = h * (0.18 + i * 0.068);
    ctx.beginPath();
    ctx.moveTo(w * 0.16, y);
    ctx.lineTo(w * 0.42, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(w * 0.58, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(w * 0.84, y);
    ctx.stroke();
  }

  // Silkscreen border outline
  ctx.strokeStyle =
    board.pcbFinish === 'matte-black' ? 'rgba(226,232,240,0.45)' : 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Board branding & silkscreen pin names
  ctx.fillStyle =
    board.pcbFinish === 'matte-black' ? 'rgba(241,245,249,0.86)' : 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'center';

  if (board.id === 'esp32-s3-devkitc-1') {
    if (!isBottom) {
      // Top PCB antenna keep-out stripes
      ctx.fillStyle = '#2A303D';
      ctx.fillRect(w * 0.14, 20, w * 0.72, h * 0.11);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 8;
      ctx.strokeRect(w * 0.24, 38, w * 0.52, h * 0.065);
      ctx.fillStyle = 'rgba(241,245,249,0.88)';
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText('ESP32-S3-DevKitC-1', w * 0.5, h * 0.58);
      ctx.font = '24px "JetBrains Mono", monospace';
      ctx.fillText('USB          UART', w * 0.5, h * 0.93);
    } else {
      ctx.font = 'bold 36px "JetBrains Mono", monospace';
      ctx.fillText('ESP32-S3', w * 0.5, h * 0.46);
      ctx.font = '24px "JetBrains Mono", monospace';
      ctx.fillText('44 PIN · 2.54mm', w * 0.5, h * 0.52);
    }
  } else if (board.id === 'rpi-pico') {
    if (!isBottom) {
      ctx.font = 'bold 36px "JetBrains Mono", monospace';
      ctx.fillText('Raspberry Pi Pico', w * 0.5, h * 0.65);
      ctx.font = '24px "JetBrains Mono", monospace';
      ctx.fillText('RP2040', w * 0.5, h * 0.71);
      ctx.font = '20px "JetBrains Mono", monospace';
      ctx.fillText('SWCLK   GND   SWDIO', w * 0.5, h * 0.92);
    } else {
      ctx.font = 'bold 32px "JetBrains Mono", monospace';
      ctx.fillText('PICO · RP2040', w * 0.5, h * 0.48);
    }
  } else if (board.id === 'arduino-uno-r3') {
    if (!isBottom) {
      ctx.font = 'bold 52px "JetBrains Mono", monospace';
      ctx.fillText('UNO R3', w * 0.38, h * 0.43);
      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.fillText('ATmega328P', w * 0.38, h * 0.48);
      ctx.font = '22px "JetBrains Mono", monospace';
      ctx.fillText('POWER  /  ANALOG', w * 0.25, h * 0.27);
      ctx.fillText('DIGITAL (PWM~)', w * 0.75, h * 0.25);
    } else {
      ctx.font = 'bold 42px "JetBrains Mono", monospace';
      ctx.fillText('ARDUINO UNO R3', w * 0.5, h * 0.5);
    }
  }

  // Draw crisp pin silkscreen labels beside each physical pin coordinate
  if (!isBottom) {
    ctx.font = board.id === 'arduino-uno-r3' ? 'bold 19px "JetBrains Mono", monospace' : 'bold 21px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    for (const pin of board.pins) {
      if (pin.connector === 'ICSP' || pin.connector === 'SWD') continue;
      const px = mmToPxX(pin.xMm);
      const py = mmToPxY(pin.zMm);
      const label = pin.arduinoLabel ?? pin.stm32Pin;
      if (pin.xMm < 0) {
        ctx.textAlign = 'left';
        ctx.fillText(label, px + (board.id === 'arduino-uno-r3' ? 36 : 44), py + 7);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(label, px - (board.id === 'arduino-uno-r3' ? 36 : 44), py + 7);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createChipTopTex(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1B2029';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(64, 64, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 44px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 238);
  ctx.font = '28px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(subtitle, 256, 305);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildBoardModel(
  board: BoardDefinition,
  maxAnisotropy: number,
  onTextureLoaded?: () => void
): BoardModelHandles {
  if (board.id === 'stm32-nucleo-h753zi') {
    return buildNucleoBoardModel(maxAnisotropy, onTextureLoaded);
  }

  const MM_TO_UNIT = 0.1;
  const boardW = board.widthMm * MM_TO_UNIT;
  const boardL = board.lengthMm * MM_TO_UNIT;
  const boardH = board.pcbThicknessMm * MM_TO_UNIT;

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

  const pcbTopTex = track(createProceduralSilkscreenTexture(board, false, maxAnisotropy));
  const pcbBotTex = track(createProceduralSilkscreenTexture(board, true, maxAnisotropy));
  pcbBotTex.flipY = false;
  pcbBotTex.wrapS = THREE.RepeatWrapping;
  pcbBotTex.repeat.x = -1;

  const pcbTopMat = track(
    new THREE.MeshStandardMaterial({ map: pcbTopTex, roughness: 0.44, metalness: 0.05 })
  );
  const pcbBotMat = track(
    new THREE.MeshStandardMaterial({ map: pcbBotTex, roughness: 0.48, metalness: 0.05 })
  );
  const pcbEdgeMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(board.pcbColorHex),
      roughness: 0.65,
      metalness: 0.05,
    })
  );
  const blackPlasticMat = track(
    new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.55, metalness: 0.06 })
  );
  const goldPadMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.24, metalness: 0.9 })
  );
  const brushedSteelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.15,
    })
  );
  const whiteCapMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.04 })
  );

  // 1. Main FR4 PCB Substrate
  const pcbGeo = track(new THREE.BoxGeometry(boardW, boardH, boardL));
  const pcbMesh = new THREE.Mesh(pcbGeo, [
    pcbEdgeMat,
    pcbEdgeMat,
    pcbTopMat,
    pcbBotMat,
    pcbEdgeMat,
    pcbEdgeMat,
  ]);
  pcbMesh.position.y = boardH * 0.5;
  pcbMesh.castShadow = true;
  pcbMesh.receiveShadow = true;
  pcbLayer.add(pcbMesh);

  // Gold Through-Hole Pads for all pins
  const padGeo = track(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 12));
  const padsInst = new THREE.InstancedMesh(padGeo, goldPadMat, board.pins.length);
  const dummy = new THREE.Object3D();
  board.pins.forEach((pin, idx) => {
    dummy.position.set(pin.xMm * MM_TO_UNIT, boardH + 0.008, pin.zMm * MM_TO_UNIT);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    padsInst.setMatrixAt(idx, dummy.matrix);
  });
  padsInst.computeBoundingSphere();
  pcbLayer.add(padsInst);

  // 2. Board-specific 3D Hardware Components & Headers
  if (board.id === 'esp32-s3-devkitc-1') {
    // Aluminum RF shield ESP32-S3-WROOM-1
    const shieldGeo = track(new THREE.BoxGeometry(1.78, 0.31, 1.85));
    const shieldMesh = new THREE.Mesh(shieldGeo, brushedSteelMat);
    shieldMesh.position.set(0, boardH + 0.155, -1.72);
    shieldMesh.castShadow = true;
    smdLayer.add(shieldMesh);

    // CP2102N & AMS1117
    const cpGeo = track(new THREE.BoxGeometry(0.5, 0.09, 0.5));
    const cpMesh = new THREE.Mesh(cpGeo, blackPlasticMat);
    cpMesh.position.set(0.15, boardH + 0.045, 1.85);
    const ldoGeo = track(new THREE.BoxGeometry(0.65, 0.16, 0.45));
    const ldoMesh = new THREE.Mesh(ldoGeo, blackPlasticMat);
    ldoMesh.position.set(-0.52, boardH + 0.08, 1.5);
    smdLayer.add(cpMesh, ldoMesh);

    // WS2812 RGB LED
    const rgbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x6366f1,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    const rgbMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.09, 0.32)), rgbMat);
    rgbMesh.position.set(0.42, boardH + 0.045, 1.12);
    smdLayer.add(rgbMesh);

    // Dual USB-C ports at bottom edge (+Z)
    const usbcGeo = track(new THREE.BoxGeometry(0.88, 0.32, 0.72));
    const usbcOtg = new THREE.Mesh(usbcGeo, brushedSteelMat);
    usbcOtg.position.set(-0.58, boardH + 0.16, 3.1);
    usbcOtg.castShadow = true;
    const usbcUart = new THREE.Mesh(usbcGeo, brushedSteelMat);
    usbcUart.position.set(0.58, boardH + 0.16, 3.1);
    usbcUart.castShadow = true;
    connectorsLayer.add(usbcOtg, usbcUart);

    // Tactile BOOT & RST switches
    const swBaseGeo = track(new THREE.BoxGeometry(0.42, 0.16, 0.34));
    const swCapGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 14));
    for (const sx of [-0.62, 0.62]) {
      const sb = new THREE.Mesh(swBaseGeo, brushedSteelMat);
      sb.position.set(sx, boardH + 0.08, 2.45);
      const sc = new THREE.Mesh(swCapGeo, blackPlasticMat);
      sc.position.set(sx, boardH + 0.18, 2.45);
      connectorsLayer.add(sb, sc);
    }

    // 2x22 Black Header Strips + Gold Pins
    const stripGeo = track(new THREE.BoxGeometry(0.25, 0.25, 5.58));
    for (const hx of [-1.143, 1.143]) {
      const st = new THREE.Mesh(stripGeo, blackPlasticMat);
      st.position.set(hx, boardH + 0.125, 0.38);
      connectorsLayer.add(st);
    }
    const malePinGeo = track(new THREE.BoxGeometry(0.064, 0.68, 0.064));
    const malePins = new THREE.InstancedMesh(malePinGeo, goldPadMat, board.pins.length);
    board.pins.forEach((pin, idx) => {
      dummy.position.set(pin.xMm * MM_TO_UNIT, boardH + 0.34, pin.zMm * MM_TO_UNIT);
      dummy.updateMatrix();
      malePins.setMatrixAt(idx, dummy.matrix);
    });
    connectorsLayer.add(malePins);
  } else if (board.id === 'rpi-pico') {
    // Centered RP2040 MCU
    const rpTex = track(createChipTopTex('RP2040', 'DUAL M0+'));
    const rpMat = track(
      new THREE.MeshStandardMaterial({ map: rpTex, roughness: 0.4, metalness: 0.1 })
    );
    const rpGeo = track(new THREE.BoxGeometry(0.7, 0.09, 0.7));
    const rpMesh = new THREE.Mesh(rpGeo, [
      blackPlasticMat,
      blackPlasticMat,
      rpMat,
      blackPlasticMat,
      blackPlasticMat,
      blackPlasticMat,
    ]);
    rpMesh.position.set(0, boardH + 0.045, -0.05);
    rpMesh.castShadow = true;
    smdLayer.add(rpMesh);

    // W25Q16JV Flash & RT6150B Buck-Boost
    const flashMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.5, 0.09, 0.6)),
      blackPlasticMat
    );
    flashMesh.position.set(0, boardH + 0.045, -0.95);
    const smpsMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.32, 0.1, 0.32)),
      blackPlasticMat
    );
    smpsMesh.position.set(0.45, boardH + 0.05, -1.15);
    smdLayer.add(flashMesh, smpsMesh);

    // Onboard Green GP25 LED
    const gp25Mat = track(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      })
    );
    const ledMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.08, 0.12)), gp25Mat);
    ledMesh.position.set(-0.42, boardH + 0.04, -1.92);
    smdLayer.add(ledMesh);

    // Micro-USB Port (-Z top)
    const usbMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.76, 0.28, 0.56)),
      brushedSteelMat
    );
    usbMesh.position.set(0, boardH + 0.14, -2.26);
    usbMesh.castShadow = true;
    connectorsLayer.add(usbMesh);

    // White BOOTSEL tactile switch
    const bsBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.16, 0.34)),
      brushedSteelMat
    );
    bsBase.position.set(0, boardH + 0.08, -1.55);
    const bsCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16)),
      whiteCapMat
    );
    bsCap.position.set(0, boardH + 0.19, -1.55);
    connectorsLayer.add(bsBase, bsCap);
  } else if (board.id === 'arduino-uno-r3') {
    // ATmega328P-PU DIP-28 chip in socket
    const sockMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 0.32, 3.6)),
      blackPlasticMat
    );
    sockMesh.position.set(0.45, boardH + 0.16, 0.65);
    sockMesh.castShadow = true;
    const avrTex = track(createChipTopTex('ATMEGA328P', 'DIP-28 · 16MHz'));
    const avrMat = track(
      new THREE.MeshStandardMaterial({ map: avrTex, roughness: 0.45, metalness: 0.08 })
    );
    const avrMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.28, 3.45)), [
      blackPlasticMat,
      blackPlasticMat,
      avrMat,
      blackPlasticMat,
      blackPlasticMat,
      blackPlasticMat,
    ]);
    avrMesh.position.set(0.45, boardH + 0.36, 0.65);
    avrMesh.castShadow = true;
    smdLayer.add(sockMesh, avrMesh);

    // ATmega16U2 & 16 MHz Crystal
    const u2Mesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.7, 0.12, 0.7)),
      blackPlasticMat
    );
    u2Mesh.position.set(-0.7, boardH + 0.06, -1.35);
    const xtalMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.34, 1.12)),
      brushedSteelMat
    );
    xtalMesh.position.set(-0.4, boardH + 0.17, 0.65);
    smdLayer.add(u2Mesh, xtalMesh);

    // USB Type-B & DC Barrel Jack (-Z top)
    const usbbMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.2, 1.08, 1.6)),
      brushedSteelMat
    );
    usbbMesh.position.set(-1.2, boardH + 0.54, -2.75);
    usbbMesh.castShadow = true;
    const barrelMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.9, 1.1, 1.35)),
      blackPlasticMat
    );
    barrelMesh.position.set(1.45, boardH + 0.55, -2.8);
    barrelMesh.castShadow = true;
    connectorsLayer.add(usbbMesh, barrelMesh);

    // RESET button
    const rstBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.6, 0.24, 0.6)),
      brushedSteelMat
    );
    rstBase.position.set(-1.95, boardH + 0.12, -2.45);
    const rstCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 16)),
      whiteCapMat
    );
    rstCap.position.set(-1.95, boardH + 0.28, -2.45);
    connectorsLayer.add(rstBase, rstCap);

    // Female Black Headers (POWER, ANALOG, DIGITAL_H, DIGITAL_L)
    const hdrSpecs = [
      { x: -2.35, z: -0.16, len: 2.05 }, // POWER 8
      { x: -2.35, z: 1.985, len: 1.54 }, // ANALOG 6
      { x: 2.35, z: -0.537, len: 2.55 }, // DIGITAL_H 10
      { x: 2.35, z: 1.949, len: 2.05 }, // DIGITAL_L 8
    ];
    for (const hs of hdrSpecs) {
      const hm = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.28, 0.85, hs.len)),
        blackPlasticMat
      );
      hm.position.set(hs.x, boardH + 0.425, hs.z);
      hm.castShadow = true;
      connectorsLayer.add(hm);
    }
  }

  // 3. AR Tracking Reticle + Subsystem Wireframe Outlines
  const hw = boardW * 0.5 + 0.15;
  const hl = boardL * 0.5 + 0.15;
  const reticlePts = [
    new THREE.Vector3(-hw, boardH + 0.04, -hl),
    new THREE.Vector3(hw, boardH + 0.04, -hl),
    new THREE.Vector3(hw, boardH + 0.04, hl),
    new THREE.Vector3(-hw, boardH + 0.04, hl),
    new THREE.Vector3(-hw, boardH + 0.04, -hl),
  ];
  const reticleGeo = track(new THREE.BufferGeometry().setFromPoints(reticlePts));
  const reticleMat = track(
    new THREE.LineBasicMaterial({ color: 0x4f6fe8, transparent: true, opacity: 0.78 })
  );
  const reticleLine = new THREE.Line(reticleGeo, reticleMat);
  arOverlayLayer.add(reticleLine);

  const arFramesGroup = new THREE.Group();
  const arFrameMat = track(
    new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.78 })
  );
  const arMcuMat = track(
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
  );

  for (const comp of board.components) {
    const fw = comp.widthMm * MM_TO_UNIT;
    const fl = comp.lengthMm * MM_TO_UNIT;
    const cw = fw * 0.5;
    const cl = fl * 0.5;
    const pts = [
      new THREE.Vector3(-cw, 0.04, -cl),
      new THREE.Vector3(cw, 0.04, -cl),
      new THREE.Vector3(cw, 0.04, cl),
      new THREE.Vector3(-cw, 0.04, cl),
      new THREE.Vector3(-cw, 0.04, -cl),
    ];
    const lGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
    const fLine = new THREE.Line(lGeo, comp.category === 'MCU' ? arMcuMat : arFrameMat);
    fLine.position.set(comp.xMm * MM_TO_UNIT, 0, comp.zMm * MM_TO_UNIT);
    arFramesGroup.add(fLine);
  }
  arFramesGroup.visible = false;
  arOverlayLayer.add(arFramesGroup);

  // 4. Interactive Clickable Proxies & Pin Beacons
  const clickableObjects: THREE.Object3D[] = [];
  const pinMarkers = new Map<string, THREE.Mesh>();
  const componentProxies = new Map<string, THREE.Mesh>();

  for (const comp of board.components) {
    const proxyGeo = track(
      new THREE.BoxGeometry(
        comp.widthMm * MM_TO_UNIT,
        Math.max(comp.heightMm * MM_TO_UNIT, 0.3),
        comp.lengthMm * MM_TO_UNIT
      )
    );
    const proxyMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x4f6fe8,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(
      comp.xMm * MM_TO_UNIT,
      Math.max(comp.heightMm * MM_TO_UNIT, 0.3) * 0.5 + boardH,
      comp.zMm * MM_TO_UNIT
    );
    proxy.userData = { type: 'component', component: comp };
    proxy.layers.enable(1);
    arOverlayLayer.add(proxy);
    componentProxies.set(comp.id, proxy);
    clickableObjects.push(proxy);
  }

  const beaconGeo = track(new THREE.CylinderGeometry(0.068, 0.068, 0.32, 14));
  const defaultPinY =
    board.id === 'arduino-uno-r3'
      ? boardH + 0.96
      : board.id === 'esp32-s3-devkitc-1'
      ? boardH + 0.65
      : boardH + 0.22;

  for (const pin of board.pins) {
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
        opacity: 0.94,
      })
    );
    const marker = new THREE.Mesh(beaconGeo, markerMat);
    marker.position.set(pin.xMm * MM_TO_UNIT, defaultPinY, pin.zMm * MM_TO_UNIT);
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
    pcbLayer.visible = !cameraArActive;
    smdLayer.visible = !cameraArActive;
    connectorsLayer.visible = !cameraArActive;
    arFramesGroup.visible = cameraArActive;
    reticleLine.visible = showArOverlay || cameraArActive;

    pinMarkers.forEach((mesh, id) => {
      const pin = mesh.userData.pin as BoardPin;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const matches = !activeBus || pin.buses.includes(activeBus);
      const isSelected = selectedPinId === id;

      mesh.visible = showArOverlay || isSelected || Boolean(activeBus && matches);
      mesh.position.y = cameraArActive ? 0.12 : defaultPinY;

      const displayBus = activeBus && pin.buses.includes(activeBus) ? activeBus : pin.buses[0];
      const busColor = new THREE.Color(BUS_META[displayBus].colorHex);
      mat.color.copy(busColor);
      mat.emissive.copy(busColor);

      if (isSelected) {
        mesh.scale.set(1.55, cameraArActive ? 1.0 : 1.7, 1.55);
        mat.emissiveIntensity = 1.7;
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
      const comp = mesh.userData.component as BoardComponent;
      const isSelected = selectedComponentId === id;
      mat.opacity = isSelected ? 0.24 : 0.0;
      mat.color.setHex(comp.category === 'MCU' ? 0x4f6fe8 : 0x10b981);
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
