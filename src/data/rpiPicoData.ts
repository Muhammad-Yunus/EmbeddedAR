import { BoardCameraPreset, BoardComponent, BoardPin, PeripheralBus } from './boardTypes';

type CompactPin = [
  string, // pinLabel
  string, // primarySignal
  PeripheralBus[],
  string, // tolerance
  string, // voltage
  string[]?,
];

function buildPicoSide(
  connector: string,
  xMm: number,
  startZ: number,
  pitchZ: number,
  specs: CompactPin[],
  reversePinNums = false
): BoardPin[] {
  return specs.map((sp, idx) => {
    const [stm32Pin, primarySignal, buses, tolerance, voltage, afs] = sp;
    const pinNumber = reversePinNums ? 40 - idx : idx + 1;
    const zMm = Number((startZ + idx * pitchZ).toFixed(2));
    return {
      id: `${connector}-${pinNumber}`,
      connector,
      pinNumber,
      stm32Pin,
      primarySignal,
      alternateFunctions: afs && afs.length > 0 ? afs : [primarySignal],
      buses,
      tolerance,
      voltage,
      xMm,
      zMm,
      notesId: `Pin ${pinNumber} (${stm32Pin}): ${primarySignal}.`,
      notesEn: `Pin ${pinNumber} (${stm32Pin}): ${primarySignal}.`,
    };
  });
}

// Raspberry Pi Pico physical footprint: 21.0 mm x 51.0 mm
// Left edge Pins 1..20 at x = -8.89 mm, Right edge Pins 40..21 at x = +8.89 mm
// Pitch = 2.54 mm, z from -24.13 mm (top) to +24.13 mm (bottom)
const PICO_LEFT: CompactPin[] = [
  ['GP0', 'UART0_TX / I2C0_SDA / SPI0_RX', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART0_TX', 'I2C0_SDA', 'SPI0_RX', 'PWM0_A']],
  ['GP1', 'UART0_RX / I2C0_SCL / SPI0_CSn', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART0_RX', 'I2C0_SCL', 'SPI0_CSn', 'PWM0_B']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GP2', 'I2C1_SDA / SPI0_SCK / PWM1_A', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SDA', 'SPI0_SCK', 'PWM1_A', 'PIO0']],
  ['GP3', 'I2C1_SCL / SPI0_TX / PWM1_B', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SCL', 'SPI0_TX', 'PWM1_B', 'PIO0']],
  ['GP4', 'UART1_TX / I2C0_SDA / SPI0_RX', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART1_TX', 'I2C0_SDA', 'SPI0_RX', 'PWM2_A']],
  ['GP5', 'UART1_RX / I2C0_SCL / SPI0_CSn', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART1_RX', 'I2C0_SCL', 'SPI0_CSn', 'PWM2_B']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GP6', 'I2C1_SDA / SPI0_SCK / PWM3_A', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SDA', 'SPI0_SCK', 'PWM3_A']],
  ['GP7', 'I2C1_SCL / SPI0_TX / PWM3_B', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SCL', 'SPI0_TX', 'PWM3_B']],
  ['GP8', 'UART1_TX / I2C0_SDA / SPI1_RX', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART1_TX', 'I2C0_SDA', 'SPI1_RX', 'PWM4_A']],
  ['GP9', 'UART1_RX / I2C0_SCL / SPI1_CSn', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART1_RX', 'I2C0_SCL', 'SPI1_CSn', 'PWM4_B']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GP10', 'I2C1_SDA / SPI1_SCK / PWM5_A', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SDA', 'SPI1_SCK', 'PWM5_A']],
  ['GP11', 'I2C1_SCL / SPI1_TX / PWM5_B', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SCL', 'SPI1_TX', 'PWM5_B']],
  ['GP12', 'UART0_TX / I2C0_SDA / SPI1_RX', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART0_TX', 'I2C0_SDA', 'SPI1_RX', 'PWM6_A']],
  ['GP13', 'UART0_RX / I2C0_SCL / SPI1_CSn', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART0_RX', 'I2C0_SCL', 'SPI1_CSn', 'PWM6_B']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GP14', 'I2C1_SDA / SPI1_SCK / PWM7_A', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SDA', 'SPI1_SCK', 'PWM7_A']],
  ['GP15', 'I2C1_SCL / SPI1_TX / PWM7_B', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SCL', 'SPI1_TX', 'PWM7_B']],
];

const PICO_RIGHT: CompactPin[] = [
  ['VBUS', '+5V USB Input Power', ['POWER', 'USB'], 'POWER', '5.0V'],
  ['VSYS', 'Main System Power Input (1.8–5.5V)', ['POWER'], 'POWER', '1.8–5.5V'],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['3V3_EN', 'Buck-Boost Regulator Enable', ['POWER'], 'POWER', '3.3V'],
  ['3V3_OUT', '+3.3V Regulated Output (300 mA)', ['POWER'], 'POWER', '3.3V'],
  ['ADC_VREF', 'ADC Reference Voltage (3.3V)', ['ADC', 'POWER'], '3.3V', '3.3V'],
  ['GP28', 'ADC2 (12-bit SAR) / PWM6_A', ['ADC', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['ADC2', 'SPI1_RX', 'UART0_TX', 'PWM6_A']],
  ['AGND', 'Analog Ground (ADC_VREF Return)', ['POWER', 'ADC'], 'POWER', '0V'],
  ['GP27', 'ADC1 / I2C1_SCL / PWM5_B', ['ADC', 'I2C', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['ADC1', 'I2C1_SCL', 'SPI1_TX', 'PWM5_B']],
  ['GP26', 'ADC0 / I2C1_SDA / PWM5_A', ['ADC', 'I2C', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['ADC0', 'I2C1_SDA', 'SPI1_SCK', 'PWM5_A']],
  ['RUN', 'RP2040 Hardware Reset (Active LOW)', ['DEBUG', 'POWER'], '3.3V', '3.3V'],
  ['GP22', 'General IO / PWM3_A / PIO', ['GPIO', 'TIMER'], '3.3V', '3.3V', ['PWM3_A', 'PIO0', 'PIO1']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GP21', 'I2C0_SCL / PWM2_B / PIO', ['I2C', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C0_SCL', 'PWM2_B', 'PIO0']],
  ['GP20', 'I2C0_SDA / PWM2_A / PIO', ['I2C', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C0_SDA', 'PWM2_A', 'PIO0']],
  ['GP19', 'I2C1_SCL / SPI0_TX / PWM1_B', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SCL', 'SPI0_TX', 'PWM1_B']],
  ['GP18', 'I2C1_SDA / SPI0_SCK / PWM1_A', ['I2C', 'SPI', 'TIMER', 'GPIO'], '3.3V', '3.3V', ['I2C1_SDA', 'SPI0_SCK', 'PWM1_A']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GP17', 'UART0_RX / I2C0_SCL / SPI0_CSn', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART0_RX', 'I2C0_SCL', 'SPI0_CSn', 'PWM0_B']],
  ['GP16', 'UART0_TX / I2C0_SDA / SPI0_RX', ['UART', 'I2C', 'SPI', 'GPIO'], '3.3V', '3.3V', ['UART0_TX', 'I2C0_SDA', 'SPI0_RX', 'PWM0_A']],
];

const PICO_SWD: BoardPin[] = [
  {
    id: 'SWD-1',
    connector: 'SWD',
    pinNumber: 1,
    stm32Pin: 'SWCLK',
    primarySignal: 'Serial Wire Debug Clock',
    alternateFunctions: ['SWCLK'],
    buses: ['DEBUG'],
    tolerance: '3.3V',
    voltage: '3.3V',
    xMm: -2.54,
    zMm: 23.0,
    notesId: 'SWD Pin 1: SWCLK untuk debugging via Picoprobe/CMSIS-DAP.',
    notesEn: 'SWD Pin 1: Serial Wire Clock for hardware debugging.',
  },
  {
    id: 'SWD-2',
    connector: 'SWD',
    pinNumber: 2,
    stm32Pin: 'GND',
    primarySignal: 'Debug Ground Reference',
    alternateFunctions: ['GND'],
    buses: ['POWER', 'DEBUG'],
    tolerance: 'POWER',
    voltage: '0V',
    xMm: 0,
    zMm: 23.0,
    notesId: 'SWD Pin 2: Ground referensi untuk kabel debug 3-pin.',
    notesEn: 'SWD Pin 2: Ground reference for 3-pin debug probe.',
  },
  {
    id: 'SWD-3',
    connector: 'SWD',
    pinNumber: 3,
    stm32Pin: 'SWDIO',
    primarySignal: 'Serial Wire Debug I/O',
    alternateFunctions: ['SWDIO'],
    buses: ['DEBUG'],
    tolerance: '3.3V',
    voltage: '3.3V',
    xMm: 2.54,
    zMm: 23.0,
    notesId: 'SWD Pin 3: Jalur data bi-directional SWDIO RP2040.',
    notesEn: 'SWD Pin 3: Bi-directional SWD data line.',
  },
];

export const RPI_PICO_PINS: BoardPin[] = [
  ...buildPicoSide('LEFT', -8.89, -24.13, 2.54, PICO_LEFT, false),
  ...buildPicoSide('RIGHT', 8.89, -24.13, 2.54, PICO_RIGHT, true),
  ...PICO_SWD,
];

export const RPI_PICO_COMPONENTS: BoardComponent[] = [
  {
    id: 'pico-rp2040',
    designator: 'U1 (RP2040)',
    name: 'Mikrokontroler RP2040 Dual Cortex-M0+',
    category: 'MCU',
    xMm: 0,
    zMm: -0.5,
    widthMm: 7.0,
    lengthMm: 7.0,
    heightMm: 0.9,
    summaryId:
      'SoC rancangan Raspberry Pi dengan dua core Arm Cortex-M0+ @ 133 MHz, 264 KB SRAM, dan 8 mesin state Programmable I/O (PIO) unik.',
    summaryEn:
      'Custom dual-core Arm Cortex-M0+ MCU @ 133 MHz with 264 KB SRAM and 8 Programmable I/O (PIO) state machines.',
    specs: [
      { label: 'Core', value: 'Dual Arm Cortex-M0+ @ 133 MHz' },
      { label: 'SRAM / Flash', value: '264 KB SRAM · 2 MB QSPI Flash' },
      { label: 'PIO', value: '2 × PIO Block (8 State Machines)' },
      { label: 'ADC', value: '3 × 12-bit (GP26–GP28)' },
    ],
    relatedPins: ['GP0', 'GP1', 'GP25', 'GP26', 'GP27', 'GP28'],
  },
  {
    id: 'pico-flash',
    designator: 'U2 (W25Q16JV)',
    name: 'Memori QSPI Flash 2 MB',
    category: 'MCU',
    xMm: 0,
    zMm: -9.5,
    widthMm: 5.0,
    lengthMm: 6.0,
    heightMm: 0.9,
    summaryId:
      'Chip memori eksternal 16-Mbit (2 MB) terhubung via antarmuka QSPI berkecepatan tinggi untuk menyimpan firmware MicroPython/C++.',
    summaryEn: '2 MB external QSPI NOR Flash storing firmware and MicroPython filesystem.',
    specs: [{ label: 'Kapasitas', value: '2 MB (16 Mbit) QSPI' }],
    relatedPins: ['RUN'],
  },
  {
    id: 'pico-usb',
    designator: 'J1 (Micro-USB)',
    name: 'Port Micro-USB B (Daya & UF2 Bootloader)',
    category: 'CONNECTIVITY',
    xMm: 0,
    zMm: -22.2,
    widthMm: 7.5,
    lengthMm: 5.6,
    heightMm: 2.8,
    summaryId:
      'Port USB 1.1 Host/Device di tepi atas untuk daya VBUS (5V), serial USB CDC, serta drag-and-drop firmware .uf2.',
    summaryEn: 'Top-edge Micro-USB 1.1 port supporting VBUS power, USB CDC, and UF2 drag-and-drop.',
    specs: [
      { label: 'Standar', value: 'USB 1.1 Full-Speed Host/Device' },
      { label: 'Power', value: 'VBUS 5.0V' },
    ],
    relatedPins: ['VBUS', 'VSYS'],
  },
  {
    id: 'pico-bootsel',
    designator: 'SW1 (BOOTSEL)',
    name: 'Tombol BOOTSEL (Flash USB Mass Storage)',
    category: 'IO',
    xMm: 0,
    zMm: -15.5,
    widthMm: 4.2,
    lengthMm: 3.4,
    heightMm: 2.2,
    summaryId:
      'Tahan tombol putih BOOTSEL saat mencolokkan USB untuk memunculkan drive RPI-RP2 dan menyalin file firmware .uf2.',
    summaryEn: 'Hold BOOTSEL while powering on to mount the RPI-RP2 UF2 mass-storage bootloader.',
    specs: [{ label: 'Fungsi', value: 'QSPI CS Boot Override' }],
    relatedPins: ['RUN'],
  },
  {
    id: 'pico-led',
    designator: 'LED (GP25)',
    name: 'LED Hijau Onboard (GP25)',
    category: 'IO',
    xMm: -4.2,
    zMm: -19.2,
    widthMm: 2.0,
    lengthMm: 1.2,
    heightMm: 0.8,
    summaryId: 'LED status hijau terhubung langsung ke GP25 (active HIGH) di sebelah kanan port USB.',
    summaryEn: 'Onboard green user LED driven by GP25.',
    specs: [{ label: 'Pin Kontrol', value: 'GP25 (Active HIGH)' }],
    relatedPins: ['GP25'],
  },
  {
    id: 'pico-buckboost',
    designator: 'U3 (RT6150B)',
    name: 'Regulator Buck-Boost 1.8V–5.5V → 3.3V',
    category: 'POWER',
    xMm: 4.5,
    zMm: -11.5,
    widthMm: 3.2,
    lengthMm: 3.2,
    heightMm: 1.0,
    summaryId:
      'Regulator switching efisien tinggi yang menghasilkan tegangan kerja 3.3V dari input VSYS rentang lebar 1.8V hingga 5.5V (baterai Li-ion / 2×AA / USB).',
    summaryEn: 'High-efficiency buck-boost SMPS regulating 1.8–5.5V VSYS to 3.3V.',
    specs: [
      { label: 'Input VSYS', value: '1.8V – 5.5V DC' },
      { label: 'Output', value: '3.3V hingga 300 mA beban eksternal' },
    ],
    relatedPins: ['VSYS', '3V3_OUT', '3V3_EN'],
  },
  {
    id: 'pico-swd',
    designator: 'SWD (3-Pin)',
    name: 'Header Debug SWD (SWCLK / GND / SWDIO)',
    category: 'DEBUG',
    xMm: 0,
    zMm: 23.0,
    widthMm: 7.5,
    lengthMm: 2.5,
    heightMm: 2.0,
    summaryId:
      'Header 3-pin di tepi bawah papan untuk debugging step-by-step OpenOCD/GDB menggunakan Raspberry Pi Debug Probe atau Pico lain.',
    summaryEn: 'Bottom-edge 3-pin SWD header for OpenOCD/GDB debugging.',
    specs: [{ label: 'Pinout', value: 'SWCLK · GND · SWDIO' }],
    relatedPins: ['SWCLK', 'GND', 'SWDIO'],
  },
];

export const RPI_PICO_PRESETS: BoardCameraPreset[] = [
  { id: 'iso', label: 'Isometrik', pos: [3.8, 4.6, 4.2], target: [0, 0.2, 0] },
  { id: 'top', label: 'Tampak Atas', pos: [0.01, 7.6, 0.1], target: [0, 0.1, 0] },
  { id: 'bottom', label: 'Tampak Bawah', pos: [0.01, -7.6, 0.1], target: [0, 0, 0] },
  { id: 'left-pins', label: 'Pin 1–20', pos: [-4.4, 3.0, 0.2], target: [-0.89, 0.2, 0] },
  { id: 'right-pins', label: 'Pin 21–40', pos: [4.4, 3.0, 0.2], target: [0.89, 0.2, 0] },
  { id: 'usb-swd', label: 'USB & BOOTSEL', pos: [0, 2.8, -5.0], target: [0, 0.2, -1.6] },
];
