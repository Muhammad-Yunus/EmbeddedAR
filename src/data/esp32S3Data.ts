import { BoardCameraPreset, BoardComponent, BoardPin, PeripheralBus } from './boardTypes';

type CompactPin = [
  string, // pinLabel (e.g. GPIO4, 3V3)
  string, // primarySignal
  PeripheralBus[],
  string, // tolerance
  string, // voltage
  string[]?, // alternateFunctions
];

function buildHeaderPins(
  connector: string,
  xMm: number,
  startZ: number,
  pitchZ: number,
  specs: CompactPin[]
): BoardPin[] {
  return specs.map((sp, idx) => {
    const [stm32Pin, primarySignal, buses, tolerance, voltage, afs] = sp;
    const pinNumber = idx + 1;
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
      notesId: `${connector} Pin ${pinNumber} (${stm32Pin}): ${primarySignal}.`,
      notesEn: `${connector} Pin ${pinNumber} (${stm32Pin}): ${primarySignal}.`,
    };
  });
}

// ESP32-S3-DevKitC-1 physical footprint: 25.4 mm x 69.0 mm
// J1 (Left 22 pins) at x = -11.43 mm, J3 (Right 22 pins) at x = +11.43 mm
// Pitch = 2.54 mm, rows z = -22.86 mm .. +30.48 mm
const J1_SPECS: CompactPin[] = [
  ['3V3', '+3.3V Regulated Power', ['POWER'], 'POWER', '3.3V'],
  ['3V3', '+3.3V Regulated Power', ['POWER'], 'POWER', '3.3V'],
  ['RST', 'Chip Enable / Reset (EN)', ['POWER', 'DEBUG'], '3.3V Active LOW', '3.3V'],
  ['GPIO4', 'ADC1_CH3 / TOUCH4', ['ADC', 'GPIO', 'TIMER'], '3.3V', '3.3V', ['ADC1_CH3', 'TOUCH4', 'LEDC_PWM']],
  ['GPIO5', 'ADC1_CH4 / TOUCH5', ['ADC', 'GPIO', 'TIMER'], '3.3V', '3.3V', ['ADC1_CH4', 'TOUCH5', 'LEDC_PWM']],
  ['GPIO6', 'ADC1_CH5 / TOUCH6', ['ADC', 'GPIO', 'SPI'], '3.3V', '3.3V', ['ADC1_CH5', 'TOUCH6', 'SUBSPI_CLK']],
  ['GPIO7', 'ADC1_CH6 / TOUCH7', ['ADC', 'GPIO', 'SPI'], '3.3V', '3.3V', ['ADC1_CH6', 'TOUCH7', 'FSPICLK']],
  ['GPIO15', 'ADC2_CH4 / XTAL_32K_P', ['ADC', 'GPIO', 'I2C'], '3.3V', '3.3V', ['ADC2_CH4', 'XTAL_32K_P', 'U0RTS']],
  ['GPIO16', 'ADC2_CH5 / XTAL_32K_N', ['ADC', 'GPIO', 'UART'], '3.3V', '3.3V', ['ADC2_CH5', 'XTAL_32K_N', 'U0CTS']],
  ['GPIO17', 'ADC2_CH6 / UART1_TX', ['UART', 'ADC', 'GPIO'], '3.3V', '3.3V', ['U1TXD', 'ADC2_CH6']],
  ['GPIO18', 'ADC2_CH7 / UART1_RX', ['UART', 'ADC', 'GPIO'], '3.3V', '3.3V', ['U1RXD', 'ADC2_CH7']],
  ['GPIO8', 'I2C0_SDA / ADC1_CH7', ['I2C', 'ADC', 'GPIO'], '3.3V', '3.3V', ['I2C_SDA', 'ADC1_CH7', 'TOUCH8']],
  ['GPIO3', 'ADC1_CH2 / Strapping', ['ADC', 'GPIO', 'DEBUG'], '3.3V', '3.3V', ['ADC1_CH2', 'TOUCH3', 'JTAG_SEL']],
  ['GPIO46', 'Strapping Pin (Input/Log)', ['GPIO', 'DEBUG'], '3.3V', '3.3V', ['LOG_CTRL', 'RTC_GPIO']],
  ['GPIO9', 'I2C0_SCL / ADC1_CH8', ['I2C', 'ADC', 'GPIO'], '3.3V', '3.3V', ['I2C_SCL', 'ADC1_CH8', 'FSPIHD']],
  ['GPIO10', 'SPI2_CS (FSPICS0) / ADC1_CH9', ['SPI', 'ADC', 'GPIO'], '3.3V', '3.3V', ['FSPICS0', 'ADC1_CH9', 'TOUCH10']],
  ['GPIO11', 'SPI2_MOSI (FSPID) / ADC2_CH0', ['SPI', 'ADC', 'GPIO'], '3.3V', '3.3V', ['FSPID', 'ADC2_CH0', 'TOUCH11']],
  ['GPIO12', 'SPI2_CLK (FSPICLK) / ADC2_CH1', ['SPI', 'ADC', 'GPIO'], '3.3V', '3.3V', ['FSPICLK', 'ADC2_CH1', 'TOUCH12']],
  ['GPIO13', 'SPI2_MISO (FSPIQ) / ADC2_CH2', ['SPI', 'ADC', 'GPIO'], '3.3V', '3.3V', ['FSPIQ', 'ADC2_CH2', 'TOUCH13']],
  ['GPIO14', 'SPI2_WP (FSPIWP) / ADC2_CH3', ['SPI', 'ADC', 'GPIO'], '3.3V', '3.3V', ['FSPIWP', 'ADC2_CH3', 'TOUCH14']],
  ['5V', '+5V VBUS Power Rail', ['POWER'], 'POWER', '5.0V'],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
];

const J3_SPECS: CompactPin[] = [
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['TX', 'GPIO43 · UART0_TX (CP2102N)', ['UART', 'DEBUG'], '3.3V', '3.3V', ['U0TXD', 'CLK_OUT1']],
  ['RX', 'GPIO44 · UART0_RX (CP2102N)', ['UART', 'DEBUG'], '3.3V', '3.3V', ['U0RXD', 'CLK_OUT2']],
  ['GPIO1', 'ADC1_CH0 / TOUCH1', ['ADC', 'GPIO', 'TIMER'], '3.3V', '3.3V', ['ADC1_CH0', 'TOUCH1', 'LEDC_PWM']],
  ['GPIO2', 'ADC1_CH1 / TOUCH2', ['ADC', 'GPIO', 'TIMER'], '3.3V', '3.3V', ['ADC1_CH1', 'TOUCH2', 'LEDC_PWM']],
  ['GPIO42', 'MTMS (JTAG)', ['DEBUG', 'GPIO'], '3.3V', '3.3V', ['MTMS', 'SPICLK']],
  ['GPIO41', 'MTDI (JTAG)', ['DEBUG', 'GPIO'], '3.3V', '3.3V', ['MTDI', 'CLK_OUT1']],
  ['GPIO40', 'MTDO (JTAG)', ['DEBUG', 'GPIO'], '3.3V', '3.3V', ['MTDO', 'CLK_OUT2']],
  ['GPIO39', 'MTCK (JTAG)', ['DEBUG', 'GPIO'], '3.3V', '3.3V', ['MTCK', 'CLK_OUT3']],
  ['GPIO38', 'RGB LED WS2812 / FSPIWP', ['GPIO', 'SPI'], '3.3V', '3.3V', ['RGB_LED_DATA', 'FSPIWP']],
  ['GPIO37', 'PSRAM / Octal SPI Reserved', ['SPI', 'GPIO'], '3.3V', '3.3V', ['SPIDQS', 'Octal_PSRAM']],
  ['GPIO36', 'PSRAM / Octal SPI Reserved', ['SPI', 'GPIO'], '3.3V', '3.3V', ['SPIIO7', 'Octal_PSRAM']],
  ['GPIO35', 'PSRAM / Octal SPI Reserved', ['SPI', 'GPIO'], '3.3V', '3.3V', ['SPIIO6', 'Octal_PSRAM']],
  ['GPIO0', 'BOOT Button / Strapping', ['DEBUG', 'GPIO'], '3.3V', '3.3V', ['BOOT_BTN', 'CLK_OUT1']],
  ['GPIO45', 'Strapping (VDD_SPI Voltage)', ['GPIO', 'DEBUG'], '3.3V', '3.3V', ['VDD_SPI_SEL']],
  ['GPIO48', 'Onboard WS2812 RGB (v1.1)', ['GPIO', 'TIMER'], '3.3V', '3.3V', ['RGB_LED_v11', 'SPICLK']],
  ['GPIO47', 'TWAI / CAN TX Alternate', ['CAN', 'GPIO', 'TIMER'], '3.3V', '3.3V', ['TWAI_TX', 'SPICLK_P']],
  ['GPIO21', 'TWAI / CAN RX / General IO', ['CAN', 'GPIO', 'I2C'], '3.3V', '3.3V', ['TWAI_RX', 'GPIO21']],
  ['GPIO20', 'USB_OTG_DP (D+)', ['USB', 'ADC', 'GPIO'], '3.3V', '3.3V', ['USB_D+', 'ADC2_CH9']],
  ['GPIO19', 'USB_OTG_DM (D-)', ['USB', 'ADC', 'GPIO'], '3.3V', '3.3V', ['USB_D-', 'ADC2_CH8']],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
  ['GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V'],
];

export const ESP32_S3_PINS: BoardPin[] = [
  ...buildHeaderPins('J1', -11.43, -22.86, 2.54, J1_SPECS),
  ...buildHeaderPins('J3', 11.43, -22.86, 2.54, J3_SPECS),
];

export const ESP32_S3_COMPONENTS: BoardComponent[] = [
  {
    id: 'esp32-wroom',
    designator: 'U1 (SoC)',
    name: 'Modul ESP32-S3-WROOM-1 (Wi-Fi + BLE 5.0)',
    category: 'MCU',
    xMm: 0,
    zMm: -20.5,
    widthMm: 18.0,
    lengthMm: 25.5,
    heightMm: 3.1,
    summaryId:
      'Modul RF utama dengan dual-core Xtensa LX7 240 MHz, akselerator vektor AI, Wi-Fi 2.4 GHz, Bluetooth 5 LE, Flash Quad/Octal, serta antena PCB di ujung atas.',
    summaryEn:
      'Main RF module featuring dual-core Xtensa LX7 @ 240 MHz, vector AI instructions, 2.4 GHz Wi-Fi, BLE 5.0, and PCB trace antenna.',
    specs: [
      { label: 'CPU', value: 'Dual Xtensa LX7 @ 240 MHz' },
      { label: 'Konektivitas', value: 'Wi-Fi 802.11 b/g/n · BLE 5.0' },
      { label: 'Memori', value: '8/16 MB Flash · 512 KB SRAM + PSRAM' },
      { label: 'Tegangan IO', value: '3.3V (Tidak toleran 5V)' },
    ],
    relatedPins: ['GPIO4', 'GPIO8', 'GPIO9', 'GPIO10', 'GPIO11', 'GPIO12', 'GPIO13'],
  },
  {
    id: 'esp32-usb-uart',
    designator: 'U2 (CP2102N)',
    name: 'Bridge USB-to-UART CP2102N',
    category: 'DEBUG',
    xMm: 1.5,
    zMm: 18.5,
    widthMm: 5.0,
    lengthMm: 5.0,
    heightMm: 0.9,
    summaryId:
      'Konverter USB ke UART0 (TX GPIO43 / RX GPIO44) untuk flashing otomatis dan monitor serial melalui port USB-C UART.',
    summaryEn: 'USB-to-UART0 bridge connected to GPIO43/GPIO44 for auto-flashing and serial console.',
    specs: [
      { label: 'Baud Rate', value: 'Hingga 3 Mbps' },
      { label: 'Pin UART0', value: 'GPIO43 (TX) · GPIO44 (RX)' },
    ],
    relatedPins: ['TX', 'RX', 'RST', 'GPIO0'],
  },
  {
    id: 'esp32-ldo',
    designator: 'U3 (AMS1117)',
    name: 'Regulator Daya LDO 5V → 3.3V',
    category: 'POWER',
    xMm: -5.2,
    zMm: 15.0,
    widthMm: 6.5,
    lengthMm: 4.5,
    heightMm: 1.8,
    summaryId:
      'Regulator tegangan linear SOT-223 yang menurunkan 5V dari USB-C atau pin 5V menjadi rel 3.3V stabil hingga 800 mA.',
    summaryEn: 'SOT-223 3.3V linear voltage regulator stepping down 5V VBUS to 3.3V.',
    specs: [
      { label: 'Output', value: '3.3V @ ~800 mA' },
      { label: 'Input', value: '5.0V USB-C atau Pin 5V' },
    ],
    relatedPins: ['5V', '3V3', 'GND'],
  },
  {
    id: 'esp32-rgb',
    designator: 'D1 (RGB LED)',
    name: 'Addressable RGB LED WS2812',
    category: 'IO',
    xMm: 4.2,
    zMm: 11.2,
    widthMm: 3.5,
    lengthMm: 3.5,
    heightMm: 1.1,
    summaryId:
      'LED RGB NeoPixel terintegrasi di papan (GPIO48 pada v1.1 atau GPIO38 pada v1.0) yang dikontrol protokol 1-wire RMT.',
    summaryEn: 'Onboard addressable WS2812 RGB LED wired to GPIO48 (v1.1) or GPIO38 (v1.0).',
    specs: [
      { label: 'Data Pin', value: 'GPIO48 (v1.1) / GPIO38 (v1.0)' },
      { label: 'Protokol', value: 'WS2812 800 kHz via RMT' },
    ],
    relatedPins: ['GPIO48', 'GPIO38'],
  },
  {
    id: 'esp32-usbc-uart',
    designator: 'CN1 (USB-C UART)',
    name: 'Port USB Type-C UART Bridge',
    category: 'DEBUG',
    xMm: 5.8,
    zMm: 31.0,
    widthMm: 9.0,
    lengthMm: 7.4,
    heightMm: 3.2,
    summaryId:
      'Port USB-C kanan-bawah yang terhubung ke CP2102N untuk pemrograman standar, auto-reset, dan suplai daya 5V.',
    summaryEn: 'Bottom-right USB-C port routed to CP2102N for standard flashing and 5V power.',
    specs: [
      { label: 'Antarmuka', value: 'USB-C via CP2102N' },
      { label: 'Fungsi', value: 'Flash, Debug UART0, 5V Power' },
    ],
    relatedPins: ['TX', 'RX', '5V'],
  },
  {
    id: 'esp32-usbc-otg',
    designator: 'CN2 (USB-C OTG)',
    name: 'Port USB Type-C Native OTG',
    category: 'CONNECTIVITY',
    xMm: -5.8,
    zMm: 31.0,
    widthMm: 9.0,
    lengthMm: 7.4,
    heightMm: 3.2,
    summaryId:
      'Port USB-C kiri-bawah yang terhubung langsung ke periferal USB Full-Speed internal ESP32-S3 (GPIO19 D- / GPIO20 D+) + JTAG built-in.',
    summaryEn: 'Native ESP32-S3 USB OTG FS port wired directly to GPIO19 (D-) and GPIO20 (D+).',
    specs: [
      { label: 'Pin Native', value: 'GPIO19 (D-) · GPIO20 (D+)' },
      { label: 'Fitur', value: 'USB CDC / HID / MSC / Built-in JTAG' },
    ],
    relatedPins: ['GPIO19', 'GPIO20'],
  },
  {
    id: 'esp32-btn-boot',
    designator: 'SW1 (BOOT)',
    name: 'Tombol BOOT (GPIO0)',
    category: 'IO',
    xMm: 6.2,
    zMm: 24.5,
    widthMm: 4.5,
    lengthMm: 3.6,
    heightMm: 2.2,
    summaryId:
      'Menahan tombol BOOT saat menekan RST akan memaksa ESP32-S3 masuk ke ROM Download Mode (GPIO0 LOW).',
    summaryEn: 'Pulls GPIO0 LOW to enter ROM bootloader download mode when held during reset.',
    specs: [{ label: 'Pin', value: 'GPIO0 (Active LOW)' }],
    relatedPins: ['GPIO0'],
  },
  {
    id: 'esp32-btn-rst',
    designator: 'SW2 (RST)',
    name: 'Tombol Reset (EN)',
    category: 'IO',
    xMm: -6.2,
    zMm: 24.5,
    widthMm: 4.5,
    lengthMm: 3.6,
    heightMm: 2.2,
    summaryId: 'Tombol reset hardware yang menarik pin EN/CHIP_PU ke LOW untuk me-restart SoC.',
    summaryEn: 'Hardware reset button pulling CHIP_PU/RST LOW.',
    specs: [{ label: 'Pin', value: 'RST / EN (Active LOW)' }],
    relatedPins: ['RST'],
  },
  {
    id: 'esp32-headers',
    designator: 'J1 + J3 (44 Pin)',
    name: 'Header Breadboard 2×22 Pin (Pitch 2.54 mm)',
    category: 'CONNECTIVITY',
    xMm: 0,
    zMm: 3.8,
    widthMm: 24.8,
    lengthMm: 56.0,
    heightMm: 8.5,
    summaryId:
      'Sepasang header male 22-pin di kiri (J1) dan kanan (J3) papan dengan jarak antar baris 22.86 mm (kompatibel breadboard lebar).',
    summaryEn: 'Left (J1) and right (J3) 22-pin 2.54 mm male breadboard headers.',
    specs: [
      { label: 'Total Pin', value: '44 Pin (22 Kiri · 22 Kanan)' },
      { label: 'Jarak Baris', value: '22.86 mm (0.9 inci)' },
    ],
    relatedPins: ['3V3', '5V', 'GPIO4', 'GPIO8', 'GPIO9', 'GPIO10'],
  },
];

export const ESP32_S3_PRESETS: BoardCameraPreset[] = [
  { id: 'iso', label: 'Isometrik', pos: [4.6, 5.6, 5.2], target: [0, 0.25, 0] },
  { id: 'top', label: 'Tampak Atas', pos: [0.01, 9.2, 0.12], target: [0, 0.15, 0] },
  { id: 'bottom', label: 'Tampak Bawah', pos: [0.01, -9.2, 0.12], target: [0, 0, 0] },
  { id: 'j1-left', label: 'Header J1', pos: [-5.2, 3.6, 0.4], target: [-1.14, 0.3, 0.4] },
  { id: 'j3-right', label: 'Header J3', pos: [5.2, 3.6, 0.4], target: [1.14, 0.3, 0.4] },
  { id: 'usb-bottom', label: 'Dual USB-C', pos: [0, 3.2, 6.2], target: [0, 0.2, 2.8] },
];
