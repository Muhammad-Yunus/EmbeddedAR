<div align="center">

# EmbeddedAR

**Interactive Multi-Board 3D & Live Camera Augmented Reality Pinout Inspector**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL2-111827?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![WebRTC AR](https://img.shields.io/badge/Live_AR-WebRTC_%2B_CV-10B981?style=for-the-badge)](#apps-system-architecture)

<br />

`STM32 Nucleo-144 H753ZI` · `ESP32-S3-DevKitC-1` · `Raspberry Pi Pico (RP2040)` · `Arduino Uno R3`

</div>

---

**EmbeddedAR** adalah aplikasi web inspeksi perangkat keras *embedded systems* berbasis **Three.js 3D Studio** dan **Live Camera Augmented Reality**. Arahkan kamera ke papan mikrokontroler fisik untuk memproyeksikan pinout, jalur bus periferal (`SPI`, `I2C`, `UART`, `ADC`, `PWM`, `CAN`, `Ethernet`), dan identitas komponen secara *real-time* langsung di atas PCB, atau eksplorasi model 3D interaktif lengkap dengan tampilan *exploded layer*.

## Showcase

### Live Camera AR Detection (Real-Time Hardware Tracking)

<p align="center">
  <img src="docs/Screenshot_2026-12-01_132337.png" alt="EmbeddedAR Live Camera AR Detection on STM32 Nucleo-144 H753ZI" width="100%" />
</p>

### 3D Inspector, Pinout Matrix & Board Parts

<table>
  <tr>
    <td width="33.33%" align="center">
      <img src="docs/Screenshot_2026-12-01_131441.png" alt="EmbeddedAR 3D Viewport Inspector" width="100%" />
      <br />
      <sub><b>Inspector 3D &amp; AR</b> — Eksplorasi model PCB, preset kamera, bus filter &amp; <i>exploded view</i></sub>
    </td>
    <td width="33.33%" align="center">
      <img src="docs/Screenshot_2026-12-01_131445.png" alt="EmbeddedAR Pinout Matrix" width="100%" />
      <br />
      <sub><b>Matriks Pinout</b> — Pencarian pin, alternate function, toleransi 3.3V/5V &amp; koordinat mm</sub>
    </td>
    <td width="33.33%" align="center">
      <img src="docs/Screenshot_2026-12-01_131452.png" alt="EmbeddedAR Board Components Catalog" width="100%" />
      <br />
      <sub><b>Bagian Papan</b> — Katalog IC, konektor, jumper daya &amp; komponen hardware</sub>
    </td>
  </tr>
</table>

---

## Supported Development Boards

| Board | MCU / SoC | Footprint | Total Pin | Highlight Fitur |
| :--- | :--- | :---: | :---: | :--- |
| **STM32 Nucleo-144 H753ZI** | `STM32H753ZIT6` (Cortex-M7 480 MHz) | `70 × 133 mm` | **244 Pin** | ST Zio (`CN7–CN10`), ST Morpho (`CN11–CN12`), Ethernet RMII, ST-LINK/V3E |
| **ESP32-S3-DevKitC-1** | `ESP32-S3-WROOM-1` (Xtensa LX7 Dual) | `25.4 × 69 mm` | **44 Pin** | Header `J1/J3`, Dual USB-C (Native OTG + CP2102N), Wi-Fi + BLE 5, RGB WS2812 |
| **Raspberry Pi Pico** | `RP2040` (Dual Cortex-M0+ 133 MHz) | `21 × 51 mm` | **43 Pin** | Castellated `LEFT/RIGHT` 40-pin, header debug `SWD`, tombol `BOOTSEL`, PIO |
| **Arduino Uno R3** | `ATmega328P-PU` (AVR 8-bit 16 MHz) | `53.3 × 68.6 mm` | **38 Pin** | Header `POWER`, `ANALOG`, `DIGITAL_H/L`, `ICSP` 2×3, logika 5V native |

---

## Project Structure

```text
embedded-ar/
├── docs/                                # Dokumentasi & screenshot README
│   ├── Screenshot_2026-12-01_132337.png # Live Camera AR overlay showcase
│   ├── Screenshot_2026-12-01_131441.png # 3D Studio Viewport & Pin Inspector
│   ├── Screenshot_2026-12-01_131445.png # Matriks Pinout & Filter Bus
│   └── Screenshot_2026-12-01_131452.png # Katalog Komponen Bagian Papan
├── public/
│   └── textures/                        # Tekstur foto PCB top/bottom MB1364B/E
│       ├── nucleo-mb1364b-top.png
│       └── nucleo-mb1364e-bottom.png
├── src/
│   ├── components/
│   │   ├── Nucleo3DViewport.tsx         # Kanvas WebGL Three.js, WebRTC AR & Dock Kontrol
│   │   └── PinoutMatrixView.tsx         # Matriks Pinout & Katalog Bagian Papan Multi-Board
│   ├── data/
│   │   ├── boardTypes.ts                # Kontrak tipe BoardDefinition, BoardPin, BUS_META
│   │   ├── boardsRegistry.ts            # Registry terpusat semua development board
│   │   ├── nucleoH753Data.ts            # Dataset 244 pin & 16 komponen Nucleo-144 H753ZI
│   │   ├── esp32S3Data.ts               # Dataset 44 pin & 9 komponen ESP32-S3-DevKitC-1
│   │   ├── rpiPicoData.ts               # Dataset 43 pin & 7 komponen Raspberry Pi Pico
│   │   └── arduinoUnoData.ts            # Dataset 38 pin & 7 komponen Arduino Uno R3
│   ├── three/
│   │   ├── buildBoardModel.ts           # Builder 3D multi-board & silkscreen prosedural
│   │   └── buildNucleoBoardModel.ts     # Builder khusus Nucleo-144 bertekstur foto PCB nyata
│   ├── vision/
│   │   └── nucleoBoardDetector.ts       # Computer Vision Two-Stage Detector & Temporal Lock
│   ├── App.tsx                          # Shell navigasi, state board aktif & routing tab
│   ├── index.css                        # Konfigurasi tema pastel & Tailwind CSS v4
│   └── main.tsx                         # Entry point React 19
├── index.html                           # Metadata HTML & Google Fonts
├── package.json                         # Dependensi & script build/lint
├── tsconfig.json                        # Konfigurasi TypeScript
└── vite.config.ts                       # Konfigurasi Vite bundler
```

---

## Apps System Architecture

EmbeddedAR berjalan sepenuhnya di sisi klien (*zero-backend static SPA*) sehingga latensi kamera AR tetap rendah dan seluruh pemrosesan frame video dilakukan secara lokal di perangkat pengguna.

```mermaid
flowchart LR
  subgraph Data["1. Board Registry Layer (src/data/)"]
    REG["boardsRegistry.ts"]
    DEFS["nucleoH753 / esp32S3 / rpiPico / arduinoUno"]
    DEFS --> REG
  end

  subgraph UI["2. React UI & State (src/App.tsx)"]
    APP["App State (activeBoard, activeBus, selection)"]
    MAT["PinoutMatrixView.tsx"]
    VP["Nucleo3DViewport.tsx"]
    REG --> APP
    APP <--> MAT
    APP <--> VP
  end

  subgraph Three["3. 3D & AR Overlay Engine (src/three/)"]
    BLD["buildBoardModel.ts / buildNucleoBoardModel.ts"]
    SCENE["WebGL2 Scene + RoomEnvironment PBR + Raycaster"]
    PROJ["2D Screen-Space Callout Projector"]
    BLD --> SCENE --> PROJ
  end

  subgraph Vision["4. Live Camera CV Pipeline (src/vision/)"]
    CAM["WebRTC Video Stream"]
    S1["Stage 1: Structural / Silhouette + PCA Pose"]
    S2["Stage 2: ROI MAD Stillness Freeze + Deadband Lock"]
    CAM --> S1 --> S2
  end

  VP <--> BLD
  VP --> CAM
  S2 -->|"Pose (cx, cy, L, W, angle)"| VP
```

### Alur Kerja Subsistem Utama

1. **Unified Board Schema (`src/data/boardTypes.ts` & `boardsRegistry.ts`)**
   Setiap papan didefinisikan dengan koordinat fisik aktual dalam milimeter (`xMm`, `zMm` relatif pusat PCB), daftar konektor, fungsi alternatif, toleransi IO, daftar komponen, serta *camera presets*. Pemilihan papan di UI langsung memperbarui model 3D, filter bus, matriks pinout, dan profil detektor CV.
2. **3D Studio & Procedural/Photo PCB Renderer (`src/three/`)**
   - **STM32 Nucleo-144** memadukan tekstur foto PCB asli (`MB1364B/E`) dengan mesh 3D konektor ST Zio/Morpho, RJ45, kristal, tombol, dan *instanced gold pins*.
   - **ESP32-S3, RPi Pico, & Arduino Uno R3** menghasilkan tekstur *silkscreen* prosedural `CanvasTexture` lengkap dengan label pin dan komponen 3D spesifik (RF shield, dual USB-C, Micro-USB, DIP-28 socket, USB-B, DC barrel jack).
   - Saat **Kamera AR Live** aktif, layer PCB solid otomatis disembunyikan dan hanya marker pin AR, *wireframe* subsistem, serta label interaktif yang diproyeksikan di atas video kamera nyata.
3. **Two-Stage Board Detector & Temporal Lock (`src/vision/nucleoBoardDetector.ts`)**
   - **Stage 1 (Acquisition):** Melakukan ekstraksi fitur adaptif berbasis tipe papan — struktur header Zio paralel + inti MCU U14 via *integral image* untuk Nucleo-144, serta segmentasi siluet PCB (*matte-black + RF shield*, *green FR4 + Micro-USB*, *teal FR4 + USB-B/DIP-28*) dan analisis PCA untuk orientasi 360°. Membutuhkan 3 frame konsisten sebelum mengunci papan.
   - **Stage 2 (Temporal Lock):** Menghitung *Mean Absolute Difference (MAD)* luminansi di dalam ROI papan. Saat perangkat dan papan diam (`MAD < 3.6`), pose dikunci penuh (**0 px jitter**); saat bergerak, hanya dilakukan *local pose refinement* + *deadband* agar overlay tidak pernah melompat ke latar belakang.

---

## Tech Stack

| Kategori | Teknologi | Peran dalam Aplikasi |
| :--- | :--- | :--- |
| **UI Framework** | React 19 + TypeScript | Manajemen state multi-board, panel inspektor & matriks pinout |
| **3D Graphics** | Three.js (`WebGL2`, `OrbitControls`, `RoomEnvironment`) | Rendering PBR, instancing 244+ pin, raycasting & animasi *exploded view* |
| **Computer Vision** | Custom Canvas 2D Pipeline + WebRTC `getUserMedia` | Deteksi pose PCB real-time, orientasi PCA & *temporal stillness freeze* |
| **Styling & Icons** | Tailwind CSS v4 + Lucide React | Tema *soft pastel light*, tipografi monospace & kontrol dock responsif |
| **Bundler** | Vite 8 (`@vitejs/plugin-react`, `@tailwindcss/vite`) | Dev server cepat & optimasi bundle statis produksi |

---

## How to Build

### Prasyarat
- **Node.js** `>= 20.x` (atau **Bun** `>= 1.1`)
- Browser modern dengan dukungan **WebGL2** dan **WebRTC** (Chrome, Edge, Safari, atau Firefox)

### Langkah Instalasi & Menjalankan Lokal

```bash
# 1. Clone repositori
git clone https://github.com/<username>/embedded-ar.git
cd embedded-ar

# 2. Install seluruh dependensi
npm install

# 3. Jalankan development server (port 3000)
npm run dev

# 4. Validasi TypeScript & build produksi
npm run lint
npm run build
```

Setelah `npm run build` selesai, hasil kompilasi statis siap-pakai akan tersedia di direktori `dist/`. Anda dapat memverifikasi hasil build produksi secara lokal dengan:

```bash
npm run preview
```

---

## How to Deploy

Karena **EmbeddedAR** merupakan *Static Single-Page Application (SPA)* tanpa ketergantungan backend atau API key rahasia, aplikasi dapat di-deploy ke layanan hosting statis maupun kontainer apa saja.

> **Penting untuk Fitur Kamera AR Live:** Browser mewajibkan **HTTPS** (kecuali `http://localhost`) agar `navigator.mediaDevices.getUserMedia` dapat mengakses kamera perangkat desktop maupun smartphone.

### Opsi 1 — Vercel / Netlify / Cloudflare Pages (Direkomendasikan)

1. Hubungkan repositori GitHub ke platform pilihan Anda.
2. Gunakan konfigurasi build berikut:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
3. Deploy — SSL/HTTPS otomatis aktif sehingga fitur **Kamera AR Live** langsung berjalan di mobile browser.

### Opsi 2 — Static Container (Nginx / Docker / Google Cloud Run)

Buat `Dockerfile` minimal berikut untuk menyajikan folder `dist/` melalui Nginx:

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["sh", "-c", "sed -i 's/listen  *80;/listen 8080;/g' /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
```

Build dan jalankan container:

```bash
docker build -t embedded-ar .
docker run -p 8080:8080 embedded-ar
```
