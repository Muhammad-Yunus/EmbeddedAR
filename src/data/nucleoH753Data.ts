import { BoardCameraPreset, BUS_META, PeripheralBus } from './boardTypes';
export { BUS_META, type PeripheralBus };

export type IoTolerance = 'FT (5V)' | 'FT_a (5V Analog)' | 'TT (3.3V)' | 'POWER' | 'NRST';

export type ConnectorId = 'CN7' | 'CN8' | 'CN9' | 'CN10' | 'CN11' | 'CN12';

export interface NucleoPin {
  id: string;
  connector: ConnectorId;
  pinNumber: number;
  arduinoLabel?: string;
  stm32Pin: string;
  primarySignal: string;
  alternateFunctions: string[];
  buses: PeripheralBus[];
  tolerance: IoTolerance;
  voltage: string;
  /** Physical X offset in mm from board center (-35 .. +35) on MB1364B */
  xMm: number;
  /** Physical Z offset in mm from board center (-66.5 .. +66.5) on MB1364B */
  zMm: number;
  notesId: string;
  notesEn: string;
}

export interface NucleoComponent {
  id: string;
  designator: string;
  name: string;
  category: 'MCU' | 'DEBUG' | 'CONNECTIVITY' | 'POWER' | 'IO' | 'CLOCK';
  xMm: number;
  zMm: number;
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  summaryId: string;
  summaryEn: string;
  specs: { label: string; value: string }[];
  relatedPins: string[];
}

export const BOARD_DIMENSIONS = {
  widthMm: 70.0,
  lengthMm: 133.0,
  pcbThicknessMm: 1.6,
  modelName: 'NUCLEO-H753ZI (MB1364B)',
  pcbRef: 'MB1364B / MB1364E · PCB Putih · 244 Pin Lengkap',
  mcu: 'STM32H753ZIT6 (LQFP144)',
};

export const NUCLEO_PRESETS: BoardCameraPreset[] = [
  { id: 'iso', label: 'Isometrik', pos: [7.8, 9.2, 8.6], target: [0, 0.3, 0] },
  { id: 'top', label: 'Tampak Atas', pos: [0.01, 15.5, 0.2], target: [0, 0.2, 0] },
  { id: 'bottom', label: 'Tampak Bawah', pos: [0.01, -15.5, 0.2], target: [0, 0.0, 0] },
  { id: 'zio-left', label: 'Zio CN8/CN9', pos: [-8.5, 5.4, 1.8], target: [-2.32, 0.5, 0.2] },
  { id: 'zio-right', label: 'Zio CN7/CN10', pos: [8.5, 5.4, 1.2], target: [2.34, 0.5, -0.2] },
  { id: 'io-bottom', label: 'ETH & USB', pos: [-2.5, 4.8, 10.6], target: [0.2, 0.5, 5.4] },
];

export const NUCLEO_COMPONENTS: NucleoComponent[] = [
  {
    id: 'mcu-stm32h753',
    designator: 'U14 (MCU)',
    name: 'STM32H753ZIT6 (LQFP144)',
    category: 'MCU',
    xMm: 0.26,
    zMm: -4.41,
    widthMm: 20.5,
    lengthMm: 20.5,
    heightMm: 1.6,
    summaryId:
      'Mikrokontroler utama Arm Cortex-M7 32-bit hingga 480 MHz dengan akselerator kriptografi hardware, DP-FPU, Flash 2 MB Dual-Bank, dan SRAM 1 MB.',
    summaryEn:
      'Main 32-bit Arm Cortex-M7 MCU running up to 480 MHz with hardware crypto accelerator, DP-FPU, 2 MB Dual-Bank Flash, and 1 MB SRAM.',
    specs: [
      { label: 'Core', value: 'Arm Cortex-M7 @ 480 MHz' },
      { label: 'Flash / SRAM', value: '2 MB Flash · 1 MB SRAM' },
      { label: 'Paket', value: 'LQFP-144 (20 × 20 mm)' },
      { label: 'Tegangan IO', value: '3.3V VDD (Pin FT toleran 5V)' },
      { label: 'Kriptografi', value: 'AES-128/256, TDES, SHA-256, HMAC' },
    ],
    relatedPins: ['PB0', 'PE1', 'PB14', 'PC13', 'PA5', 'PB8', 'PB9'],
  },
  {
    id: 'stlink-v3',
    designator: 'U7 · ST-LINK V3',
    name: 'ST-LINK/V3E Debugger (STM32F723IEK6)',
    category: 'DEBUG',
    xMm: -3.51,
    zMm: -53.75,
    widthMm: 9.2,
    lengthMm: 11.8,
    heightMm: 1.4,
    summaryId:
      'Chip debugger ST-LINK/V3E berkecepatan tinggi di bagian atas papan (snap-off), mendukung SWD/JTAG, Virtual COM Port (USART3 PD8/PD9), dan flashing drag-and-drop.',
    summaryEn:
      'High-speed ST-LINK/V3E debugger MCU on the top snap-off section supporting SWD/JTAG and Virtual COM Port (PD8/PD9).',
    specs: [
      { label: 'Controller', value: 'STM32F723IEK6 (BGA)' },
      { label: 'Konektor USB', value: 'CN1 Micro-B USB' },
      { label: 'VCP UART', value: 'USART3_TX = PD8 · USART3_RX = PD9' },
      { label: 'LED Status', value: 'LD4 (COM) · LD6 (OVCR) · LD5 (5V PWR)' },
    ],
    relatedPins: ['PD8', 'PD9', 'PA13', 'PA14'],
  },
  {
    id: 'mipi10-cn5',
    designator: 'CN5 (MIPI10)',
    name: 'Konektor Debug Eksternal MIPI-10',
    category: 'DEBUG',
    xMm: -29.25,
    zMm: -51.57,
    widthMm: 6.9,
    lengthMm: 12.4,
    heightMm: 5.2,
    summaryId:
      'Header 10-pin standar ARM Cortex MIPI-10 di sisi kiri atas untuk menghubungkan debugger eksternal (J-Link / ST-LINK eksternal) atau debugging target luar.',
    summaryEn:
      '10-pin ARM Cortex MIPI-10 debug header on top-left for external SWD/JTAG probes.',
    specs: [
      { label: 'Antarmuka', value: 'SWD / JTAG 1.27 mm pitch' },
      { label: 'Pin Target', value: 'PA13 (SWDIO) · PA14 (SWCLK) · NRST' },
    ],
    relatedPins: ['NRST', 'PA13', 'PA14'],
  },
  {
    id: 'usb-cn1',
    designator: 'CN1 (USB PWR)',
    name: 'USB Micro-B ST-LINK/V3E',
    category: 'DEBUG',
    xMm: 14.7,
    zMm: -63.6,
    widthMm: 11.0,
    lengthMm: 7.6,
    heightMm: 3.2,
    summaryId:
      'Port USB Micro-B di tepi kanan-atas untuk pemrograman firmware, debug SWD, komunikasi Virtual COM Port, serta suplai daya 5V (STLK).',
    summaryEn:
      'Micro-B USB connector at top-right-center for ST-LINK/V3E programming, VCP serial, and 5V STLK power.',
    specs: [
      { label: 'Standar', value: 'USB 2.0 High-Speed (Micro-B)' },
      { label: 'Suplai Daya', value: '5V STLINK via JP2' },
    ],
    relatedPins: ['PD8', 'PD9'],
  },
  {
    id: 'power-jp2',
    designator: 'JP2 (5V PWR)',
    name: 'Pemilih Sumber Daya JP2 & Regulator U12',
    category: 'POWER',
    xMm: 22.13,
    zMm: -51.26,
    widthMm: 7.0,
    lengthMm: 11.4,
    heightMm: 6.0,
    summaryId:
      'Header jumper 2×4 (STLINK, VIN, EXT, CHGR) untuk memilih sumber daya 5V papan, bekerja bersama regulator 5V_VIN (U12) serta jumper JP4 (3V3 IDD) dan JP5 (VDD MCU).',
    summaryEn:
      '2×4 power selection header (STLINK, VIN, EXT, CHGR) paired with U12 5V_VIN LDO, JP4 IDD, and JP5 VDD_MCU jumpers.',
    specs: [
      { label: 'STLINK (1-2)', value: 'Daya 5V dari USB CN1 (default)' },
      { label: 'VIN (3-4)', value: 'Input 7V–12V via CN8 Pin 16' },
      { label: 'EXT (5-6)', value: 'Input 5V eksternal via CN8/CN11 E5V' },
      { label: 'JP4 / JP5', value: 'Ukur arus IDD & pilih VDD 3V3 / 1V8' },
    ],
    relatedPins: ['3V3', '5V', 'VIN', 'GND'],
  },
  {
    id: 'user-leds',
    designator: 'LD3 · LD2 · LD1',
    name: 'Trio LED Pengguna (Merah, Kuning, Hijau)',
    category: 'IO',
    xMm: 2.85,
    zMm: -37.89,
    widthMm: 10.0,
    lengthMm: 4.5,
    heightMm: 1.2,
    summaryId:
      'Tiga LED indikator pengguna di tengah-atas di atas logo ESD: LD3 Merah (PB14), LD2 Kuning (PE1 pada MB1364), dan LD1 Hijau (PB0).',
    summaryEn:
      'Three user SMD LEDs above the ESD triangle: LD3 Red (PB14), LD2 Yellow (PE1 on MB1364), and LD1 Green (PB0).',
    specs: [
      { label: 'LD1 (Hijau)', value: 'PB0 (Active HIGH)' },
      { label: 'LD2 (Kuning)', value: 'PE1 (MB1364B/E)' },
      { label: 'LD3 (Merah)', value: 'PB14 (Active HIGH)' },
    ],
    relatedPins: ['PB0', 'PE1', 'PB14'],
  },
  {
    id: 'eth-rj45',
    designator: 'CN14 + U17 + U15',
    name: 'Ethernet 10/100 (RJ45 + KMS-1102NL + LAN8742A)',
    category: 'CONNECTIVITY',
    xMm: 10.41,
    zMm: 60.5,
    widthMm: 19.5,
    lengthMm: 18.0,
    heightMm: 13.5,
    summaryId:
      'Port Ethernet RJ45 di tepi kanan-bawah lengkap dengan trafo isolasi magnetik KMS-1102NL (U17) dan chip PHY RMII LAN8742A (U15).',
    summaryEn:
      'Bottom-right RJ45 Ethernet port paired with KMS-1102NL magnetics (U17) and LAN8742A RMII PHY (U15).',
    specs: [
      { label: 'PHY & Trafo', value: 'U15 LAN8742A + U17 KMS-1102NL' },
      { label: 'Pin RMII', value: 'PA1, PA2, PC1, PA7, PC4, PC5, PG11, PG13, PB13' },
      { label: 'Jumper JP6', value: 'RMII TXD1 (PB13) konfigurasi solder/jumper' },
    ],
    relatedPins: ['PA1', 'PA2', 'PC1', 'PA7', 'PC4', 'PC5', 'PG11', 'PG13', 'PB13'],
  },
  {
    id: 'usb-otg',
    designator: 'CN13 (User USB)',
    name: 'User USB OTG FS Micro-AB',
    category: 'CONNECTIVITY',
    xMm: -13.65,
    zMm: 64.5,
    widthMm: 11.2,
    lengthMm: 6.0,
    heightMm: 3.0,
    summaryId:
      'Port User USB OTG Full-Speed di tepi kiri-bawah antara tombol USER B1 dan RJ45 CN14, lengkap dengan LED OVCR (LD7) dan VBUS (LD8).',
    summaryEn:
      'User USB OTG FS Micro-AB port at bottom-left-center with LD7 OVCR and LD8 VBUS indicators.',
    specs: [
      { label: 'Data D- / D+', value: 'PA11 (USB_FS_DM) · PA12 (USB_FS_DP)' },
      { label: 'VBUS / ID', value: 'PA9 (VBUS Sense) · PA10 (OTG_ID)' },
      { label: 'Power Switch', value: 'PD10 / PG6 (VBUS EN) · PG7 (OVCR)' },
    ],
    relatedPins: ['PA9', 'PA10', 'PA11', 'PA12', 'PG6', 'PG7'],
  },
  {
    id: 'btn-user',
    designator: 'B1 (USER)',
    name: 'Tombol USER (Biru)',
    category: 'IO',
    xMm: -27.15,
    zMm: 61.01,
    widthMm: 6.2,
    lengthMm: 7.2,
    heightMm: 4.5,
    summaryId:
      'Tombol tekan pengguna berwarna biru di sudut kiri-bawah papan, terhubung ke pin PC13 (active HIGH).',
    summaryEn:
      'Blue user push-button at the bottom-left corner wired to PC13 (active HIGH).',
    specs: [
      { label: 'Pin MCU', value: 'PC13 (EXTI13)' },
      { label: 'Logika', value: 'Active HIGH (3.3V saat ditekan)' },
    ],
    relatedPins: ['PC13'],
  },
  {
    id: 'btn-reset',
    designator: 'B2 (RESET)',
    name: 'Tombol RESET (Hitam)',
    category: 'IO',
    xMm: 27.15,
    zMm: 61.11,
    widthMm: 6.8,
    lengthMm: 7.2,
    heightMm: 4.5,
    summaryId:
      'Tombol reset hardware berwarna hitam di sudut kanan-bawah papan untuk menarik jalur NRST mikrokontroler ke LOW.',
    summaryEn:
      'Black hardware reset button at the bottom-right corner pulling NRST LOW.',
    specs: [
      { label: 'Pin MCU', value: 'NRST' },
      { label: 'Logika', value: 'Active LOW' },
    ],
    relatedPins: ['NRST'],
  },
  {
    id: 'zio-cn8',
    designator: 'CN8 (Zio Kiri-Atas)',
    name: 'Konektor ST Zio CN8 Power & SDMMC (2×8 Pin)',
    category: 'POWER',
    xMm: -23.18,
    zMm: -15.45,
    widthMm: 5.0,
    lengthMm: 21.5,
    heightMm: 8.5,
    summaryId:
      'Header Zio di sisi kiri-atas papan berisi 16 pin: rel daya Arduino Uno V3 (IOREF, NRST, 3V3, 5V, GND, VIN) dan pin SDMMC1 di baris dalam.',
    summaryEn:
      'Upper-left 16-pin ST Zio header providing Arduino power rails and SDMMC1.',
    specs: [
      { label: 'Jumlah Pin', value: '16 Pin (2 baris × 8)' },
      { label: 'Baris Kiri', value: 'NC, IOREF, NRST, 3V3, 5V, GND, GND, VIN' },
      { label: 'Baris Kanan', value: 'PC8, PC9, PC10, PC11, PC12, PD2, PG2, PG3' },
    ],
    relatedPins: ['3V3', '5V', 'VIN', 'NRST', 'PC8', 'PC9', 'PC10', 'PC11', 'PC12', 'PD2'],
  },
  {
    id: 'zio-cn9',
    designator: 'CN9 (Zio Kiri-Bawah)',
    name: 'Konektor ST Zio CN9 Analog & CAN (2×15 Pin)',
    category: 'IO',
    xMm: -23.18,
    zMm: 16.83,
    widthMm: 5.0,
    lengthMm: 39.2,
    heightMm: 8.5,
    summaryId:
      'Header Zio di sisi kiri-bawah papan berisi 30 pin: input Analog Arduino A0–A5 serta USART2, SAI_A, SAI_B, I2C2, dan FDCAN1.',
    summaryEn:
      'Lower-left 30-pin ST Zio header providing Arduino A0–A5 analog channels, USART2, SAI_A/B, I2C2, and FDCAN1.',
    specs: [
      { label: 'Jumlah Pin', value: '30 Pin (2 baris × 15)' },
      { label: 'Analog A0–A5', value: 'PA3, PC0, PC3, PB1, PC2, PF10' },
      { label: 'Serial & CAN', value: 'USART2 (PD5/PD6), FDCAN1 (PD0/PD1)' },
    ],
    relatedPins: ['PA3', 'PC0', 'PC3', 'PB1', 'PC2', 'PF10', 'PD5', 'PD6', 'PD0', 'PD1'],
  },
  {
    id: 'zio-cn7',
    designator: 'CN7 (Zio Kanan-Atas)',
    name: 'Konektor ST Zio CN7 SPI / I2C / D8–D15 (2×10 Pin)',
    category: 'CONNECTIVITY',
    xMm: 23.38,
    zMm: -21.93,
    widthMm: 5.0,
    lengthMm: 26.6,
    heightMm: 8.5,
    summaryId:
      'Header Zio di sisi kanan-atas papan berisi 20 pin: Arduino D15–D8 (I2C1 PB8/PB9, SPI1 PA5/PA6/PB5/PD14) serta I2S_A, I2S_B, dan SPI_B.',
    summaryEn:
      'Upper-right 20-pin ST Zio header carrying Arduino D15–D8 and I2S/SPI_B.',
    specs: [
      { label: 'Jumlah Pin', value: '20 Pin (2 baris × 10)' },
      { label: 'Arduino D15–D8', value: 'PB8, PB9, AVDD, GND, PA5, PA6, PB5, PD14, PD15, PF12' },
    ],
    relatedPins: ['PB8', 'PB9', 'PA5', 'PA6', 'PB5', 'PD14', 'PD15', 'PF12', 'PB13'],
  },
  {
    id: 'zio-cn10',
    designator: 'CN10 (Zio Kanan-Bawah)',
    name: 'Konektor ST Zio CN10 Digital D0–D7, QSPI & Timer (2×17 Pin)',
    category: 'IO',
    xMm: 23.38,
    zMm: 14.21,
    widthMm: 5.0,
    lengthMm: 44.3,
    heightMm: 8.5,
    summaryId:
      'Header Zio di sisi kanan-bawah papan berisi 34 pin: Arduino D7–D0 (PE9/PE11/PE13 PWM, PG14/PG9 Serial), ADC_IN, QSPI, dan TIMER PWM.',
    summaryEn:
      'Lower-right 34-pin ST Zio header carrying Arduino D7–D0, TIM1 PWM, ADC_IN, QSPI, and TIMER.',
    specs: [
      { label: 'Jumlah Pin', value: '34 Pin (2 baris × 17)' },
      { label: 'Arduino D7–D0', value: 'PF13, PE9, PE11, PF14, PE13, PF15, PG14, PG9' },
      { label: 'Bus Tambahan', value: 'QSPI, ADC_IN, TIM1/TIM2/TIM4 PWM' },
    ],
    relatedPins: ['PF13', 'PE9', 'PE11', 'PF14', 'PE13', 'PF15', 'PG14', 'PG9'],
  },
  {
    id: 'morpho-cn11',
    designator: 'CN11 (Morpho Kiri)',
    name: 'ST Morpho Footprint CN11 (2×36 = 72 Pin)',
    category: 'CONNECTIVITY',
    xMm: -30.7,
    zMm: 9.22,
    widthMm: 5.0,
    lengthMm: 90.0,
    heightMm: 0.4,
    summaryId:
      'Seluruh 72 pin ST Morpho (2×36) di tepi paling kiri PCB putih MB1364B untuk akses penuh port kiri STM32H753ZIT6, SWD, BOOT0, dan rel daya.',
    summaryEn:
      'All 72 ST Morpho pins (2×36) along the leftmost edge of MB1364B.',
    specs: [
      { label: 'Konfigurasi', value: '72 Pin (2 baris × 36, pitch 2.54 mm)' },
      { label: 'Akses Khusus', value: 'PC13 (B1), PA13/PA14 (SWD), E5V, BOOT0' },
    ],
    relatedPins: ['PC13', 'PA1', 'PA13', 'PA14', 'PE1'],
  },
  {
    id: 'morpho-cn12',
    designator: 'CN12 (Morpho Kanan)',
    name: 'ST Morpho Footprint CN12 (2×36 = 72 Pin)',
    category: 'CONNECTIVITY',
    xMm: 30.7,
    zMm: 9.22,
    widthMm: 5.0,
    lengthMm: 90.0,
    heightMm: 0.4,
    summaryId:
      'Seluruh 72 pin ST Morpho (2×36) di tepi paling kanan PCB putih MB1364B untuk akses penuh port kanan STM32H753ZIT6 termasuk PB14, PD8/PD9 VCP, dan USB/ETH.',
    summaryEn:
      'All 72 ST Morpho pins (2×36) along the rightmost edge of MB1364B.',
    specs: [
      { label: 'Konfigurasi', value: '72 Pin (2 baris × 36, pitch 2.54 mm)' },
      { label: 'Akses Khusus', value: 'PB14 (LD3), PD8/PD9 (VCP), PA11/PA12 (USB)' },
    ],
    relatedPins: ['PB14', 'PD8', 'PD9', 'PA11', 'PA12', 'PA7', 'PB5'],
  },
];

// Helper compact pin-row specification: [stm32Pin, primarySignal, buses, tolerance, arduinoLabel?, afs?]
type PinSpec = [
  string,
  string,
  PeripheralBus[],
  IoTolerance,
  string?,
  string[]?,
];

function inferVoltage(tol: IoTolerance, stm32Pin: string): string {
  if (stm32Pin === '5V' || stm32Pin === 'U5V' || stm32Pin === 'E5V') return '5.0V';
  if (stm32Pin === 'VIN') return '7V – 12V DC';
  if (stm32Pin === 'GND' || stm32Pin === 'AGND') return '0V';
  if (stm32Pin === 'NC') return '—';
  if (tol === 'POWER') return '3.3V';
  if (tol === 'NRST') return '3.3V Active LOW';
  if (tol === 'TT (3.3V)') return '3.3V ONLY';
  if (tol === 'FT_a (5V Analog)') return '3.3V (5V-Tol / 0–3.3V ADC)';
  return '3.3V (5V-Tol)';
}

function buildConnectorPins(
  connector: ConnectorId,
  oddX: number,
  evenX: number,
  startZ: number,
  pitchZ: number,
  rows: { odd: PinSpec; even: PinSpec }[]
): NucleoPin[] {
  const out: NucleoPin[] = [];
  rows.forEach((row, idx) => {
    const zMm = Number((startZ + idx * pitchZ).toFixed(2));
    const oddNum = idx * 2 + 1;
    const evenNum = idx * 2 + 2;

    const makePin = (pinNumber: number, xMm: number, spec: PinSpec): NucleoPin => {
      const [stm32Pin, primarySignal, buses, tolerance, arduinoLabel, afs] = spec;
      const afList = afs && afs.length > 0 ? afs : [primarySignal];
      const volt = inferVoltage(tolerance, stm32Pin);
      return {
        id: `${connector}-${pinNumber}`,
        connector,
        pinNumber,
        arduinoLabel,
        stm32Pin,
        primarySignal,
        alternateFunctions: afList,
        buses,
        tolerance,
        voltage: volt,
        xMm,
        zMm,
        notesId: `${connector} Pin ${pinNumber} (${stm32Pin}${arduinoLabel ? ` / ${arduinoLabel}` : ''}): ${primarySignal}.`,
        notesEn: `${connector} Pin ${pinNumber} (${stm32Pin}${arduinoLabel ? ` / ${arduinoLabel}` : ''}): ${primarySignal}.`,
      };
    };

    out.push(makePin(oddNum, oddX, row.odd));
    out.push(makePin(evenNum, evenX, row.even));
  });
  return out;
}

// Physical column X offsets (mm) calibrated pixel-exact against MB1364B top photo
const CN8_INNER_X = -21.82; // Odd pins 1,3,5..15
const CN8_OUTER_X = -24.54; // Even pins 2,4,6..16

const CN9_OUTER_X = -24.54; // Odd pins 1,3,5..29
const CN9_INNER_X = -21.82; // Even pins 2,4,6..30

const CN7_INNER_X = 22.13;  // Odd pins 1,3,5..19
const CN7_OUTER_X = 24.64;  // Even pins 2,4,6..20

const CN10_INNER_X = 22.13; // Odd pins 1,3,5..33
const CN10_OUTER_X = 24.64; // Even pins 2,4,6..34

const CN11_INNER_X = -29.45; // Odd pins 1..71
const CN11_OUTER_X = -31.95; // Even pins 2..72

const CN12_INNER_X = 29.45;  // Odd pins 1..71
const CN12_OUTER_X = 31.95;  // Even pins 2..72

// 1. CN8: 16 Pins (Zio Upper-Left)
const CN8_ROWS: { odd: PinSpec; even: PinSpec }[] = [
  { odd: ['PC8', 'SDMMC1_D0 / TIM3_CH3', ['GPIO', 'TIMER'], 'FT (5V)', undefined, ['SDMMC1_D0', 'TIM3_CH3', 'TIM8_CH3', 'UART5_RTS']], even: ['NC', 'Not Connected', ['GPIO'], 'POWER', 'NC'] },
  { odd: ['PC9', 'SDMMC1_D1 / I2C3_SDA', ['I2C', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SDMMC1_D1', 'I2C3_SDA', 'TIM3_CH4', 'TIM8_CH4']], even: ['3V3', 'IOREF (3.3V Reference)', ['POWER'], 'POWER', 'IOREF'] },
  { odd: ['PC10', 'SDMMC1_D2 / SPI3_SCK', ['SPI', 'UART', 'GPIO'], 'FT (5V)', undefined, ['SDMMC1_D2', 'SPI3_SCK', 'USART3_TX', 'UART4_TX']], even: ['NRST', 'MCU Hardware Reset', ['POWER', 'DEBUG'], 'NRST', 'RESET'] },
  { odd: ['PC11', 'SDMMC1_D3 / SPI3_MISO', ['SPI', 'UART', 'GPIO'], 'FT (5V)', undefined, ['SDMMC1_D3', 'SPI3_MISO', 'USART3_RX', 'UART4_RX']], even: ['3V3', '+3.3V Regulated Supply', ['POWER'], 'POWER', '3V3'] },
  { odd: ['PC12', 'SDMMC1_CK / SPI3_MOSI', ['SPI', 'UART', 'GPIO'], 'FT (5V)', undefined, ['SDMMC1_CK', 'SPI3_MOSI', 'UART5_TX']], even: ['5V', '+5V Supply Rail', ['POWER'], 'POWER', '5V'] },
  { odd: ['PD2', 'SDMMC1_CMD / UART5_RX', ['UART', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SDMMC1_CMD', 'UART5_RX', 'TIM3_ETR']], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'] },
  { odd: ['PG2', 'GPIO / FMC_A12', ['GPIO'], 'FT (5V)', undefined, ['FMC_A12', 'TIM8_BKIN']], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'] },
  { odd: ['PG3', 'GPIO / FMC_A13', ['GPIO'], 'FT (5V)', undefined, ['FMC_A13', 'TIM8_BKIN2']], even: ['VIN', 'External Input (7V–12V)', ['POWER'], 'POWER', 'VIN'] },
];

// 2. CN9: 30 Pins (Zio Lower-Left)
const CN9_ROWS: { odd: PinSpec; even: PinSpec }[] = [
  { odd: ['PA3', 'ADC12_INP15 / USART2_RX', ['ADC', 'UART', 'TIMER'], 'FT_a (5V Analog)', 'A0', ['ADC12_INP15', 'USART2_RX', 'TIM2_CH4', 'TIM5_CH4']], even: ['PD7', 'USART2_CK / SPI1_MOSI', ['UART', 'SPI', 'GPIO'], 'FT (5V)', undefined, ['USART2_CK', 'SPI1_MOSI', 'SDMMC2_CMD']] },
  { odd: ['PC0', 'ADC123_INP10', ['ADC', 'GPIO'], 'FT_a (5V Analog)', 'A1', ['ADC123_INP10', 'SAI2_FS_B', 'FMC_SDNWE']], even: ['PD6', 'USART2_RX / SAI1_D1', ['UART', 'SPI', 'GPIO'], 'FT (5V)', undefined, ['USART2_RX', 'SAI1_D1', 'SPI3_MOSI', 'DCMI_D10']] },
  { odd: ['PC3', 'ADC12_INP13 / SPI2_MOSI', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)', 'A2', ['ADC12_INP13', 'SPI2_MOSI', 'I2S2_SDO']], even: ['PD5', 'USART2_TX', ['UART', 'GPIO'], 'FT (5V)', undefined, ['USART2_TX', 'FMC_NWE']] },
  { odd: ['PB1', 'ADC12_INP5 / COMP1', ['ADC', 'TIMER', 'GPIO'], 'FT_a (5V Analog)', 'A3', ['ADC12_INP5', 'TIM3_CH4', 'TIM1_CH3N', 'ETH_MII_RXD3']], even: ['PD4', 'USART2_RTS / FMC_NOE', ['UART', 'GPIO'], 'FT (5V)', undefined, ['USART2_RTS', 'FMC_NOE']] },
  { odd: ['PC2', 'ADC123_INP12 / SPI2_MISO', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)', 'A4', ['ADC123_INP12', 'SPI2_MISO', 'I2S2_SDI']], even: ['PD3', 'USART2_CTS / SPI2_SCK', ['UART', 'SPI', 'GPIO'], 'FT (5V)', undefined, ['USART2_CTS', 'SPI2_SCK', 'DCMI_D5']] },
  { odd: ['PF10', 'ADC3_INP6 / QSPI_CLK', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)', 'A5', ['ADC3_INP6', 'QUADSPI_CLK', 'DCMI_D11']], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'] },
  { odd: ['PF4', 'ADC3_INP9 / COMP', ['ADC', 'GPIO'], 'FT_a (5V Analog)', undefined, ['ADC3_INP9', 'FMC_A4']], even: ['PE2', 'SAI1_MCLK_A / QSPI_BK1_IO2', ['SPI', 'GPIO'], 'FT (5V)', undefined, ['SAI1_MCLK_A', 'QUADSPI_BK1_IO2', 'ETH_MII_TXD3']] },
  { odd: ['PF6', 'SAI1_SD_B / ADC3_INP8', ['ADC', 'TIMER', 'GPIO'], 'FT_a (5V Analog)', undefined, ['ADC3_INP8', 'SAI1_SD_B', 'UART7_RX', 'QUADSPI_BK1_IO3']], even: ['PE4', 'SAI1_FS_A / SPI4_NSS', ['SPI', 'GPIO'], 'FT (5V)', undefined, ['SAI1_FS_A', 'SPI4_NSS', 'DCMI_D4']] },
  { odd: ['PF0', 'I2C2_SDA', ['I2C', 'GPIO'], 'FT (5V)', undefined, ['I2C2_SDA', 'FMC_A0']], even: ['PE5', 'SAI1_SCK_A / SPI4_MISO', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SAI1_SCK_A', 'SPI4_MISO', 'TIM15_CH1']] },
  { odd: ['PF1', 'I2C2_SCL', ['I2C', 'GPIO'], 'FT (5V)', undefined, ['I2C2_SCL', 'FMC_A1']], even: ['PE6', 'SAI1_SD_A / SPI4_MOSI', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SAI1_SD_A', 'SPI4_MOSI', 'TIM15_CH2']] },
  { odd: ['PF2', 'I2C2_SMBA', ['I2C', 'GPIO'], 'FT (5V)', undefined, ['I2C2_SMBA', 'FMC_A2']], even: ['PE3', 'SAI1_SD_B', ['GPIO'], 'FT (5V)', undefined, ['SAI1_SD_B', 'FMC_A19']] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'], even: ['PF8', 'TIM13_CH1 / QSPI_BK1_IO0', ['TIMER', 'SPI', 'ADC'], 'FT_a (5V Analog)', undefined, ['TIM13_CH1', 'QUADSPI_BK1_IO0', 'SPI5_MISO', 'ADC3_INP7']] },
  { odd: ['PD1', 'FDCAN1_TX', ['CAN', 'UART', 'GPIO'], 'FT (5V)', undefined, ['FDCAN1_TX', 'UART4_TX', 'FMC_D3']], even: ['PF7', 'SAI1_MCLK_B / QSPI_BK1_IO2', ['SPI', 'UART', 'ADC'], 'FT_a (5V Analog)', undefined, ['SAI1_MCLK_B', 'QUADSPI_BK1_IO2', 'UART7_TX', 'ADC3_INP3']] },
  { odd: ['PD0', 'FDCAN1_RX', ['CAN', 'UART', 'GPIO'], 'FT (5V)', undefined, ['FDCAN1_RX', 'UART4_RX', 'FMC_D2']], even: ['PF9', 'TIM14_CH1 / QSPI_BK1_IO1', ['TIMER', 'SPI', 'ADC'], 'FT_a (5V Analog)', undefined, ['TIM14_CH1', 'QUADSPI_BK1_IO1', 'SPI5_MOSI', 'ADC3_INP2']] },
  { odd: ['PG0', 'GPIO / FMC_A10', ['GPIO'], 'FT (5V)', undefined, ['FMC_A10']], even: ['PG1', 'GPIO / FMC_A11', ['GPIO'], 'FT (5V)', undefined, ['FMC_A11']] },
];

// 3. CN7: 20 Pins (Zio Upper-Right)
const CN7_ROWS: { odd: PinSpec; even: PinSpec }[] = [
  { odd: ['PC6', 'I2S2_MCK / TIM3_CH1', ['TIMER', 'UART', 'GPIO'], 'FT (5V)', undefined, ['TIM3_CH1', 'TIM8_CH1', 'USART6_TX', 'SDMMC1_D6']], even: ['PB8', 'I2C1_SCL', ['I2C', 'TIMER', 'CAN', 'GPIO'], 'FT (5V)', 'D15 (SCL)', ['I2C1_SCL', 'TIM4_CH3', 'FDCAN1_RX', 'SDMMC1_D4']] },
  { odd: ['PB15', 'SPI2_MOSI / I2S2_SDO', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SPI2_MOSI', 'I2S2_SDO', 'TIM1_CH3N', 'TIM12_CH2']], even: ['PB9', 'I2C1_SDA', ['I2C', 'TIMER', 'CAN', 'GPIO'], 'FT (5V)', 'D14 (SDA)', ['I2C1_SDA', 'TIM4_CH4', 'FDCAN1_TX', 'SPI2_NSS']] },
  { odd: ['PB13', 'SPI2_SCK / ETH_RMII_TXD1', ['SPI', 'ETH', 'CAN'], 'FT (5V)', undefined, ['SPI2_SCK', 'ETH_RMII_TXD1', 'FDCAN2_TX', 'USART3_CTS']], even: ['AVDD', 'VDDA / VREF+ (3.3V Analog)', ['POWER'], 'POWER', 'AVDD'] },
  { odd: ['PB12', 'SPI2_NSS / FDCAN2_RX', ['SPI', 'CAN', 'GPIO'], 'FT (5V)', undefined, ['SPI2_NSS', 'FDCAN2_RX', 'I2C2_SMBA', 'USART3_CK']], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'] },
  { odd: ['PA15', 'SPI1_NSS / TIM2_CH1', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SPI1_NSS', 'SPI3_NSS', 'TIM2_CH1_ETR', 'JTDI']], even: ['PA5', 'SPI1_SCK / DAC1_OUT2', ['SPI', 'ADC', 'TIMER', 'GPIO'], 'TT (3.3V)', 'D13 (SCK)', ['SPI1_SCK', 'DAC1_OUT2', 'TIM2_CH1', 'ADC12_INP19']] },
  { odd: ['PC7', 'TIM3_CH2 / USART6_RX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)', undefined, ['TIM3_CH2', 'TIM8_CH2', 'USART6_RX', 'SDMMC1_D7']], even: ['PA6', 'SPI1_MISO / TIM3_CH1', ['SPI', 'TIMER', 'ADC', 'GPIO'], 'FT_a (5V Analog)', 'D12 (MISO)', ['SPI1_MISO', 'TIM3_CH1', 'TIM13_CH1', 'ADC12_INP3']] },
  { odd: ['PB5', 'SPI1_MOSI / I2S1_SDO', ['SPI', 'TIMER', 'CAN', 'GPIO'], 'FT (5V)', undefined, ['SPI1_MOSI', 'SPI3_MOSI', 'FDCAN2_RX', 'TIM3_CH2']], even: ['PB5', 'SPI1_MOSI (Arduino D11)', ['SPI', 'TIMER', 'CAN', 'GPIO'], 'FT (5V)', 'D11 (MOSI)', ['SPI1_MOSI', 'SPI3_MOSI', 'TIM3_CH2', 'I2C1_SMBA']] },
  { odd: ['PB3', 'SPI1_SCK / SWO', ['SPI', 'DEBUG', 'TIMER'], 'FT (5V)', undefined, ['SPI1_SCK', 'SPI3_SCK', 'TIM2_CH2', 'TRACESWO']], even: ['PD14', 'SPI1_CS / TIM4_CH3', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', 'D10 (CS)', ['TIM4_CH3', 'UART8_CTS', 'FMC_D0']] },
  { odd: ['PA4', 'DAC1_OUT1 / SPI3_NSS', ['ADC', 'SPI', 'GPIO'], 'TT (3.3V)', undefined, ['DAC1_OUT1', 'SPI1_NSS', 'SPI3_NSS', 'ADC12_INP18']], even: ['PD15', 'TIM4_CH4 (PWM)', ['TIMER', 'GPIO'], 'FT (5V)', 'D9 (PWM)', ['TIM4_CH4', 'UART8_RTS', 'FMC_D1']] },
  { odd: ['PB4', 'SPI3_MISO / TIM3_CH1', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['SPI3_MISO', 'SPI1_MISO', 'TIM3_CH1']], even: ['PF12', 'GPIO / ADC1_INP6', ['GPIO', 'ADC'], 'FT_a (5V Analog)', 'D8', ['ADC1_INP6', 'FMC_A6']] },
];

// 4. CN10: 34 Pins (Zio Lower-Right)
const CN10_ROWS: { odd: PinSpec; even: PinSpec }[] = [
  { odd: ['AVDD', 'Analog VDD 3.3V', ['POWER'], 'POWER', 'AVDD'], even: ['PF13', 'GPIO / ADC2_INP2', ['GPIO', 'ADC'], 'FT_a (5V Analog)', 'D7', ['ADC2_INP2', 'FMC_A7']] },
  { odd: ['AGND', 'Analog Ground (0V)', ['POWER'], 'POWER', 'AGND'], even: ['PE9', 'TIM1_CH1 (PWM)', ['TIMER', 'GPIO'], 'FT (5V)', 'D6 (PWM)', ['TIM1_CH1', 'UART7_RTS', 'QUADSPI_BK2_IO2']] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'], even: ['PE11', 'TIM1_CH2 (PWM) / SPI4_NSS', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)', 'D5 (PWM)', ['TIM1_CH2', 'SPI4_NSS', 'FMC_D8']] },
  { odd: ['PB1', 'ADC12_INP5', ['ADC', 'TIMER', 'GPIO'], 'FT_a (5V Analog)', undefined, ['ADC12_INP5', 'TIM3_CH4']], even: ['PF14', 'GPIO / I2C4_SCL', ['I2C', 'ADC', 'GPIO'], 'FT_a (5V Analog)', 'D4', ['I2C4_SCL', 'ADC2_INP6', 'FMC_A8']] },
  { odd: ['PC2', 'ADC123_INP12', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)', undefined, ['ADC123_INP12', 'SPI2_MISO']], even: ['PE13', 'TIM1_CH3 (PWM) / SPI4_MISO', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)', 'D3 (PWM)', ['TIM1_CH3', 'SPI4_MISO', 'FMC_D10']] },
  { odd: ['PF4', 'ADC3_INP9', ['ADC', 'GPIO'], 'FT_a (5V Analog)', undefined, ['ADC3_INP9', 'FMC_A4']], even: ['PF15', 'GPIO / I2C4_SDA', ['I2C', 'GPIO'], 'FT (5V)', 'D2', ['I2C4_SDA', 'FMC_A9']] },
  { odd: ['PB6', 'QSPI_BK1_NCS / I2C1_SCL', ['SPI', 'I2C', 'UART'], 'FT (5V)', undefined, ['QUADSPI_BK1_NCS', 'USART1_TX', 'I2C1_SCL', 'TIM4_CH1']], even: ['PB6', 'LPUART1_TX / Arduino D1', ['UART', 'SPI', 'I2C'], 'FT (5V)', 'D1 (TX)', ['USART1_TX', 'QUADSPI_BK1_NCS', 'LPUART1_TX']] },
  { odd: ['PB2', 'QUADSPI_CLK', ['SPI', 'GPIO'], 'FT (5V)', undefined, ['QUADSPI_CLK', 'SAI1_D1']], even: ['PB7', 'USART1_RX / Arduino D0', ['UART', 'I2C', 'TIMER'], 'FT (5V)', 'D0 (RX)', ['USART1_RX', 'I2C1_SDA', 'TIM4_CH2']] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'], even: ['PE8', 'TIM1_CH1N / UART7_TX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)', undefined, ['TIM1_CH1N', 'UART7_TX', 'QUADSPI_BK2_IO1']] },
  { odd: ['PD13', 'QSPI_BK1_IO3 / TIM4_CH2', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['QUADSPI_BK1_IO3', 'TIM4_CH2', 'I2C4_SDA']], even: ['PE7', 'TIM1_ETR / UART7_RX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)', undefined, ['TIM1_ETR', 'UART7_RX', 'QUADSPI_BK2_IO0']] },
  { odd: ['PD12', 'QSPI_BK1_IO1 / TIM4_CH1', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)', undefined, ['QUADSPI_BK1_IO1', 'TIM4_CH1', 'I2C4_SCL']], even: ['PE10', 'TIM1_CH2N / QSPI_BK2_IO3', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)', undefined, ['TIM1_CH2N', 'QUADSPI_BK2_IO3']] },
  { odd: ['PD11', 'QSPI_BK1_IO0 / I2C4_SMBA', ['SPI', 'I2C', 'GPIO'], 'FT (5V)', undefined, ['QUADSPI_BK1_IO0', 'I2C4_SMBA']], even: ['PE12', 'TIM1_CH3N / SPI4_SCK', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)', undefined, ['TIM1_CH3N', 'SPI4_SCK']] },
  { odd: ['PE2', 'QSPI_BK1_IO2 / SAI1_MCLK_A', ['SPI', 'ETH', 'GPIO'], 'FT (5V)', undefined, ['QUADSPI_BK1_IO2', 'SAI1_MCLK_A', 'ETH_MII_TXD3']], even: ['PE14', 'TIM1_CH4 / SPI4_MOSI', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)', undefined, ['TIM1_CH4', 'SPI4_MOSI']] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER', 'GND'], even: ['PE15', 'TIM1_BKIN', ['TIMER', 'GPIO'], 'FT (5V)', undefined, ['TIM1_BKIN', 'FMC_D12']] },
  { odd: ['PA0', 'TIM2_CH1 / USART2_CTS', ['TIMER', 'UART', 'ADC'], 'FT_a (5V Analog)', undefined, ['TIM2_CH1_ETR', 'TIM5_CH1', 'USART2_CTS', 'ADC1_INP16']], even: ['PB10', 'TIM2_CH3 / I2C2_SCL / USART3_TX', ['TIMER', 'I2C', 'UART'], 'FT (5V)', undefined, ['TIM2_CH3', 'I2C2_SCL', 'USART3_TX', 'SPI2_SCK']] },
  { odd: ['PB0', 'LD1 Green / TIM3_CH3 / ADC12_INP9', ['GPIO', 'TIMER', 'ADC'], 'FT_a (5V Analog)', undefined, ['TIM3_CH3', 'TIM1_CH2N', 'ADC12_INP9']], even: ['PB11', 'TIM2_CH4 / I2C2_SDA / USART3_RX', ['TIMER', 'I2C', 'UART'], 'FT (5V)', undefined, ['TIM2_CH4', 'I2C2_SDA', 'USART3_RX', 'ETH_MII_TX_EN']] },
  { odd: ['PE0', 'TIM4_ETR / UART8_RX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)', undefined, ['TIM4_ETR', 'LPTIM1_ETR', 'UART8_RX']], even: ['PD8', 'USART3_TX (ST-LINK VCP)', ['UART', 'DEBUG'], 'FT (5V)', undefined, ['USART3_TX', 'FMC_D13']] },
];

// 5. CN11: 72 Pins (ST Morpho Left, 2x36)
const CN11_ROWS: { odd: PinSpec; even: PinSpec }[] = [
  { odd: ['PC10', 'SDMMC1_D2 / SPI3_SCK', ['SPI', 'UART', 'GPIO'], 'FT (5V)'], even: ['PC11', 'SDMMC1_D3 / SPI3_MISO', ['SPI', 'UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PC12', 'SDMMC1_CK / SPI3_MOSI', ['SPI', 'UART', 'GPIO'], 'FT (5V)'], even: ['PD2', 'SDMMC1_CMD / UART5_RX', ['UART', 'TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['VDD', 'MCU 3.3V VDD Rail', ['POWER'], 'POWER'], even: ['E5V', 'External +5V Power Input', ['POWER'], 'POWER'] },
  { odd: ['BOOT0', 'Boot Mode Selection', ['DEBUG', 'GPIO'], 'FT (5V)'], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PF6', 'ADC3_INP8 / SAI1_SD_B', ['ADC', 'TIMER', 'GPIO'], 'FT_a (5V Analog)'], even: ['NC', 'Not Connected', ['GPIO'], 'POWER'] },
  { odd: ['PF7', 'ADC3_INP3 / QSPI_BK1_IO2', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)'], even: ['3V3', 'IOREF (3.3V Reference)', ['POWER'], 'POWER'] },
  { odd: ['PA13', 'SYS_JTMS-SWDIO', ['DEBUG'], 'FT (5V)'], even: ['NRST', 'MCU Hardware Reset', ['POWER', 'DEBUG'], 'NRST'] },
  { odd: ['PA14', 'SYS_JTCK-SWCLK', ['DEBUG'], 'FT (5V)'], even: ['3V3', '+3.3V Regulated Power', ['POWER'], 'POWER'] },
  { odd: ['PA15', 'SPI1_NSS / TIM2_CH1', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'], even: ['5V', '+5V Supply Rail', ['POWER'], 'POWER'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PB7', 'USART1_RX / I2C1_SDA', ['UART', 'I2C', 'GPIO'], 'FT (5V)'], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PC13', 'B1 USER Button (EXTI13)', ['GPIO'], 'FT (5V)'], even: ['VIN', 'External Input (7V–12V)', ['POWER'], 'POWER'] },
  { odd: ['PC14', 'RCC_OSC32_IN (32.768 kHz)', ['GPIO'], 'TT (3.3V)'], even: ['NC', 'Not Connected', ['GPIO'], 'POWER'] },
  { odd: ['PC15', 'RCC_OSC32_OUT (32.768 kHz)', ['GPIO'], 'TT (3.3V)'], even: ['PA0', 'TIM2_CH1 / ADC1_INP16', ['TIMER', 'ADC', 'UART'], 'FT_a (5V Analog)'] },
  { odd: ['PH0', 'RCC_OSC_IN (HSE Clock)', ['GPIO'], 'FT (5V)'], even: ['PA1', 'ETH_RMII_REF_CLK (50 MHz)', ['ETH', 'TIMER', 'ADC'], 'FT_a (5V Analog)'] },
  { odd: ['PH1', 'RCC_OSC_OUT', ['GPIO'], 'FT (5V)'], even: ['PA4', 'DAC1_OUT1 / SPI1_NSS', ['ADC', 'SPI', 'GPIO'], 'TT (3.3V)'] },
  { odd: ['VBAT', 'RTC Backup Battery', ['POWER'], 'POWER'], even: ['PB0', 'LD1 Green LED / ADC12_INP9', ['GPIO', 'TIMER', 'ADC'], 'FT_a (5V Analog)'] },
  { odd: ['PC2', 'ADC123_INP12 / SPI2_MISO', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)'], even: ['PC1', 'ETH_RMII_MDC', ['ETH', 'GPIO'], 'FT (5V)'] },
  { odd: ['PC3', 'ADC12_INP13 / SPI2_MOSI', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)'], even: ['PC0', 'ADC123_INP10 (A1)', ['ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PD4', 'USART2_RTS / FMC_NOE', ['UART', 'GPIO'], 'FT (5V)'], even: ['PD3', 'USART2_CTS / SPI2_SCK', ['UART', 'SPI', 'GPIO'], 'FT (5V)'] },
  { odd: ['PD5', 'USART2_TX', ['UART', 'GPIO'], 'FT (5V)'], even: ['PG2', 'GPIO / FMC_A12', ['GPIO'], 'FT (5V)'] },
  { odd: ['PD6', 'USART2_RX / SAI1_D1', ['UART', 'GPIO'], 'FT (5V)'], even: ['PG3', 'GPIO / FMC_A13', ['GPIO'], 'FT (5V)'] },
  { odd: ['PD7', 'USART2_CK / SPI1_MOSI', ['UART', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PE2', 'SAI1_MCLK_A / QSPI_IO2', ['SPI', 'GPIO'], 'FT (5V)'] },
  { odd: ['PE3', 'SAI1_SD_B / GPIO', ['GPIO'], 'FT (5V)'], even: ['PE4', 'SAI1_FS_A / SPI4_NSS', ['SPI', 'GPIO'], 'FT (5V)'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['PE5', 'SAI1_SCK_A / SPI4_MISO', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PF1', 'I2C2_SCL', ['I2C', 'GPIO'], 'FT (5V)'], even: ['PF2', 'I2C2_SMBA', ['I2C', 'GPIO'], 'FT (5V)'] },
  { odd: ['PF0', 'I2C2_SDA', ['I2C', 'GPIO'], 'FT (5V)'], even: ['PF8', 'TIM13_CH1 / QSPI_IO0', ['TIMER', 'SPI', 'ADC'], 'FT_a (5V Analog)'] },
  { odd: ['PD1', 'FDCAN1_TX', ['CAN', 'UART', 'GPIO'], 'FT (5V)'], even: ['PF9', 'TIM14_CH1 / QSPI_IO1', ['TIMER', 'SPI', 'ADC'], 'FT_a (5V Analog)'] },
  { odd: ['PD0', 'FDCAN1_RX', ['CAN', 'UART', 'GPIO'], 'FT (5V)'], even: ['PG1', 'GPIO / FMC_A11', ['GPIO'], 'FT (5V)'] },
  { odd: ['PG0', 'GPIO / FMC_A10', ['GPIO'], 'FT (5V)'], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PE1', 'LD2 Yellow LED (MB1364B)', ['GPIO', 'UART'], 'FT (5V)'], even: ['PE6', 'SAI1_SD_A / SPI4_MOSI', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PG9', 'USART6_RX / QSPI_IO2', ['UART', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PG15', 'USART6_CTS / DCMI_D13', ['UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PG12', 'USART6_RTS / SPI6_MISO', ['UART', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PG10', 'FMC_NE3 / DCMI_D2', ['GPIO'], 'FT (5V)'] },
  { odd: ['NC', 'Not Connected', ['GPIO'], 'POWER'], even: ['PG13', 'ETH_RMII_TXD0', ['ETH', 'UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PD10', 'USB_FS_PWR_EN / USART3_CK', ['USB', 'UART', 'GPIO'], 'FT (5V)'], even: ['PG11', 'ETH_RMII_TX_EN', ['ETH', 'GPIO'], 'FT (5V)'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['GND', 'System Ground (CN16)', ['POWER'], 'POWER'] },
];

// 6. CN12: 72 Pins (ST Morpho Right, 2x36)
const CN12_ROWS: { odd: PinSpec; even: PinSpec }[] = [
  { odd: ['PC9', 'SDMMC1_D1 / I2C3_SDA', ['I2C', 'TIMER', 'GPIO'], 'FT (5V)'], even: ['PC8', 'SDMMC1_D0 / TIM3_CH3', ['TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PB8', 'I2C1_SCL (D15)', ['I2C', 'TIMER', 'CAN', 'GPIO'], 'FT (5V)'], even: ['PC6', 'TIM3_CH1 / USART6_TX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PB9', 'I2C1_SDA (D14)', ['I2C', 'TIMER', 'CAN', 'GPIO'], 'FT (5V)'], even: ['PC5', 'ETH_RMII_RXD1', ['ETH', 'ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['AVDD', 'VREF+ / VDDA (3.3V)', ['POWER'], 'POWER'], even: ['U5V', 'USB ST-LINK +5V Rail', ['POWER'], 'POWER'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['PD8', 'USART3_TX (ST-LINK VCP)', ['UART', 'DEBUG'], 'FT (5V)'] },
  { odd: ['PA5', 'SPI1_SCK / DAC1_OUT2 (D13)', ['SPI', 'ADC', 'TIMER'], 'TT (3.3V)'], even: ['PA12', 'USB_OTG_FS_DP (D+)', ['USB', 'CAN', 'TIMER'], 'FT (5V)'] },
  { odd: ['PA6', 'SPI1_MISO (D12)', ['SPI', 'TIMER', 'ADC'], 'FT_a (5V Analog)'], even: ['PA11', 'USB_OTG_FS_DM (D-)', ['USB', 'CAN', 'TIMER'], 'FT (5V)'] },
  { odd: ['PA7', 'ETH_RMII_CRS_DV / SPI1_MOSI', ['ETH', 'SPI', 'ADC'], 'FT_a (5V Analog)'], even: ['PB12', 'SPI2_NSS / FDCAN2_RX', ['SPI', 'CAN', 'GPIO'], 'FT (5V)'] },
  { odd: ['PB6', 'LPUART1_TX / QSPI_NCS', ['UART', 'SPI', 'I2C'], 'FT (5V)'], even: ['PB11', 'TIM2_CH4 / I2C2_SDA', ['TIMER', 'I2C', 'UART'], 'FT (5V)'] },
  { odd: ['PC7', 'TIM3_CH2 / USART6_RX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)'], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PA9', 'USB_OTG_FS_VBUS', ['USB', 'UART', 'TIMER'], 'FT (5V)'], even: ['PB2', 'QUADSPI_CLK', ['SPI', 'GPIO'], 'FT (5V)'] },
  { odd: ['PA8', 'RCC_MCO1 / TIM1_CH1', ['TIMER', 'I2C', 'GPIO'], 'FT (5V)'], even: ['PB1', 'ADC12_INP5 (A3)', ['ADC', 'TIMER', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PB10', 'TIM2_CH3 / I2C2_SCL', ['TIMER', 'I2C', 'UART'], 'FT (5V)'], even: ['PB15', 'SPI2_MOSI / I2S2_SDO', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PB4', 'SPI3_MISO / TIM3_CH1', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'], even: ['PB14', 'LD3 Red LED / SPI2_MISO', ['GPIO', 'SPI', 'TIMER'], 'FT (5V)'] },
  { odd: ['PB5', 'SPI1_MOSI (D11)', ['SPI', 'TIMER', 'CAN'], 'FT (5V)'], even: ['PB13', 'ETH_RMII_TXD1 / SPI2_SCK', ['ETH', 'SPI', 'CAN'], 'FT (5V)'] },
  { odd: ['PB3', 'SPI1_SCK / SWO', ['SPI', 'DEBUG', 'TIMER'], 'FT (5V)'], even: ['AGND', 'Analog Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PA10', 'USB_OTG_FS_ID / USART1_RX', ['USB', 'UART', 'TIMER'], 'FT (5V)'], even: ['PC4', 'ETH_RMII_RXD0', ['ETH', 'ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PA2', 'ETH_RMII_MDIO / USART2_TX', ['ETH', 'UART', 'ADC'], 'FT_a (5V Analog)'], even: ['PF5', 'ADC3_INP4 / FMC_A5', ['ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PA3', 'ADC12_INP15 / USART2_RX (A0)', ['ADC', 'UART', 'TIMER'], 'FT_a (5V Analog)'], even: ['PF4', 'ADC3_INP9 / FMC_A4', ['ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['PE8', 'TIM1_CH1N / UART7_TX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PD13', 'QSPI_IO3 / TIM4_CH2', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'], even: ['PF10', 'ADC3_INP6 / QSPI_CLK (A5)', ['ADC', 'SPI', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PD12', 'QSPI_IO1 / TIM4_CH1', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'], even: ['PE7', 'TIM1_ETR / UART7_RX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PD11', 'QSPI_IO0 / GPIO', ['SPI', 'GPIO'], 'FT (5V)'], even: ['PD14', 'SPI1_CS / TIM4_CH3 (D10)', ['SPI', 'TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PE10', 'TIM1_CH2N / QSPI_BK2_IO3', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PD15', 'TIM4_CH4 (D9)', ['TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PE12', 'TIM1_CH3N / SPI4_SCK', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PF14', 'I2C4_SCL (D4)', ['I2C', 'ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PE14', 'TIM1_CH4 / SPI4_MOSI', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PE9', 'TIM1_CH1 (D6)', ['TIMER', 'GPIO'], 'FT (5V)'] },
  { odd: ['PE15', 'TIM1_BKIN', ['TIMER', 'GPIO'], 'FT (5V)'], even: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'] },
  { odd: ['PE13', 'TIM1_CH3 (D3)', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PE11', 'TIM1_CH2 (D5)', ['TIMER', 'SPI', 'GPIO'], 'FT (5V)'] },
  { odd: ['PF13', 'ADC2_INP2 (D7)', ['GPIO', 'ADC'], 'FT_a (5V Analog)'], even: ['PF3', 'ADC3_INP5 / FMC_A3', ['ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['PF12', 'ADC1_INP6 (D8)', ['GPIO', 'ADC'], 'FT_a (5V Analog)'], even: ['PF15', 'I2C4_SDA (D2)', ['I2C', 'GPIO'], 'FT (5V)'] },
  { odd: ['PG14', 'USART6_TX / SPI6_MOSI', ['UART', 'SPI', 'GPIO'], 'FT (5V)'], even: ['PF11', 'ADC1_INP2 / DCMI_D12', ['ADC', 'GPIO'], 'FT_a (5V Analog)'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['PE0', 'TIM4_ETR / UART8_RX', ['TIMER', 'UART', 'GPIO'], 'FT (5V)'] },
  { odd: ['PD9', 'USART3_RX (ST-LINK VCP)', ['UART', 'DEBUG'], 'FT (5V)'], even: ['PG8', 'USART6_RTS / ETH_PPS_OUT', ['UART', 'ETH', 'GPIO'], 'FT (5V)'] },
  { odd: ['PG7', 'USB_FS_OVCR / FMC_INT', ['USB', 'GPIO'], 'FT (5V)'], even: ['PG5', 'FMC_A15 / FMC_BA1', ['GPIO'], 'FT (5V)'] },
  { odd: ['PG6', 'USB_FS_PWR_EN / FMC_NE3', ['USB', 'GPIO'], 'FT (5V)'], even: ['PG4', 'FMC_A14 / FMC_BA0', ['GPIO'], 'FT (5V)'] },
  { odd: ['GND', 'System Ground (0V)', ['POWER'], 'POWER'], even: ['GND', 'System Ground (CN15)', ['POWER'], 'POWER'] },
];

export const NUCLEO_PINS: NucleoPin[] = [
  ...buildConnectorPins('CN8', CN8_INNER_X, CN8_OUTER_X, -24.41, 2.56, CN8_ROWS),
  ...buildConnectorPins('CN9', CN9_OUTER_X, CN9_INNER_X, -1.09, 2.56, CN9_ROWS),
  ...buildConnectorPins('CN7', CN7_INNER_X, CN7_OUTER_X, -33.54, 2.58, CN7_ROWS),
  ...buildConnectorPins('CN10', CN10_INNER_X, CN10_OUTER_X, -6.27, 2.56, CN10_ROWS),
  ...buildConnectorPins('CN11', CN11_INNER_X, CN11_OUTER_X, -34.36, 2.49, CN11_ROWS),
  ...buildConnectorPins('CN12', CN12_INNER_X, CN12_OUTER_X, -34.36, 2.49, CN12_ROWS),
];
