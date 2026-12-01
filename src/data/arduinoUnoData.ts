import { BoardCameraPreset, BoardComponent, BoardPin, PeripheralBus } from './boardTypes';

function makePin(
  connector: string,
  pinNumber: number,
  xMm: number,
  zMm: number,
  stm32Pin: string,
  primarySignal: string,
  buses: PeripheralBus[],
  tolerance = '5V Native',
  voltage = '5.0V',
  arduinoLabel?: string,
  afs?: string[]
): BoardPin {
  return {
    id: `${connector}-${pinNumber}`,
    connector,
    pinNumber,
    arduinoLabel,
    stm32Pin,
    primarySignal,
    alternateFunctions: afs && afs.length > 0 ? afs : [primarySignal],
    buses,
    tolerance,
    voltage,
    xMm: Number(xMm.toFixed(2)),
    zMm: Number(zMm.toFixed(2)),
    notesId: `${connector} Pin ${pinNumber} (${stm32Pin}${arduinoLabel ? ` / ${arduinoLabel}` : ''}): ${primarySignal}.`,
    notesEn: `${connector} Pin ${pinNumber} (${stm32Pin}${arduinoLabel ? ` / ${arduinoLabel}` : ''}): ${primarySignal}.`,
  };
}

// Arduino Uno R3 vertical orientation: width 53.3 mm (-26.65..+26.65), length 68.6 mm (-34.3..+34.3)
// Top edge (-Z): USB Type-B (left-center) & DC Barrel Jack (right)
// Left edge (-X): POWER (8-pin) + ANALOG IN (6-pin)
// Right edge (+X): DIGITAL HIGH (10-pin) + DIGITAL LOW (8-pin)
export const ARDUINO_UNO_PINS: BoardPin[] = [
  // POWER Header (Left-Upper, x = -23.5 mm)
  makePin('POWER', 1, -23.5, -10.5, 'NC', 'Not Connected (Reserved)', ['GPIO'], 'POWER', '—', 'NC'),
  makePin('POWER', 2, -23.5, -7.96, 'IOREF', 'I/O Reference Voltage (5V)', ['POWER'], 'POWER', '5.0V', 'IOREF'),
  makePin('POWER', 3, -23.5, -5.42, 'RESET', 'Hardware Reset (Active LOW)', ['DEBUG', 'POWER'], '5V Native', '5.0V Active LOW', 'RESET'),
  makePin('POWER', 4, -23.5, -2.88, '3V3', '+3.3V Regulated Output (50 mA)', ['POWER'], 'POWER', '3.3V', '3.3V'),
  makePin('POWER', 5, -23.5, -0.34, '5V', '+5V Regulated Rail', ['POWER'], 'POWER', '5.0V', '5V'),
  makePin('POWER', 6, -23.5, 2.2, 'GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V', 'GND'),
  makePin('POWER', 7, -23.5, 4.74, 'GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V', 'GND'),
  makePin('POWER', 8, -23.5, 7.28, 'VIN', 'External Input (7V–12V DC)', ['POWER'], 'POWER', '7V – 12V DC', 'VIN'),

  // ANALOG Header (Left-Lower, x = -23.5 mm)
  makePin('ANALOG', 1, -23.5, 13.5, 'PC0', 'ADC0 / Analog Input A0', ['ADC', 'GPIO'], '5V Native', '5.0V', 'A0', ['ADC0', 'PCINT8', 'GPIO14']),
  makePin('ANALOG', 2, -23.5, 16.04, 'PC1', 'ADC1 / Analog Input A1', ['ADC', 'GPIO'], '5V Native', '5.0V', 'A1', ['ADC1', 'PCINT9', 'GPIO15']),
  makePin('ANALOG', 3, -23.5, 18.58, 'PC2', 'ADC2 / Analog Input A2', ['ADC', 'GPIO'], '5V Native', '5.0V', 'A2', ['ADC2', 'PCINT10', 'GPIO16']),
  makePin('ANALOG', 4, -23.5, 21.12, 'PC3', 'ADC3 / Analog Input A3', ['ADC', 'GPIO'], '5V Native', '5.0V', 'A3', ['ADC3', 'PCINT11', 'GPIO17']),
  makePin('ANALOG', 5, -23.5, 23.66, 'PC4', 'ADC4 / I2C SDA', ['I2C', 'ADC', 'GPIO'], '5V Native', '5.0V', 'A4 (SDA)', ['ADC4', 'I2C_SDA', 'GPIO18']),
  makePin('ANALOG', 6, -23.5, 26.2, 'PC5', 'ADC5 / I2C SCL', ['I2C', 'ADC', 'GPIO'], '5V Native', '5.0V', 'A5 (SCL)', ['ADC5', 'I2C_SCL', 'GPIO19']),

  // DIGITAL HIGH Header (Right-Upper, x = +23.5 mm)
  makePin('DIGITAL_H', 1, 23.5, -16.8, 'PC5', 'I2C SCL (Dedicated Header)', ['I2C', 'GPIO'], '5V Native', '5.0V', 'SCL', ['I2C_SCL', 'ADC5']),
  makePin('DIGITAL_H', 2, 23.5, -14.26, 'PC4', 'I2C SDA (Dedicated Header)', ['I2C', 'GPIO'], '5V Native', '5.0V', 'SDA', ['I2C_SDA', 'ADC4']),
  makePin('DIGITAL_H', 3, 23.5, -11.72, 'AREF', 'ADC Analog Reference Input', ['ADC', 'POWER'], '5V Native', '0–5.0V', 'AREF'),
  makePin('DIGITAL_H', 4, 23.5, -9.18, 'GND', 'System Ground (0V)', ['POWER'], 'POWER', '0V', 'GND'),
  makePin('DIGITAL_H', 5, 23.5, -6.64, 'PB5', 'SPI_SCK / Built-in LED L', ['SPI', 'GPIO'], '5V Native', '5.0V', 'D13 (SCK)', ['SPI_SCK', 'LED_BUILTIN', 'PCINT5']),
  makePin('DIGITAL_H', 6, 23.5, -4.1, 'PB4', 'SPI_MISO', ['SPI', 'GPIO'], '5V Native', '5.0V', 'D12 (MISO)', ['SPI_MISO', 'PCINT4']),
  makePin('DIGITAL_H', 7, 23.5, -1.56, 'PB3', 'SPI_MOSI / OC2A PWM', ['SPI', 'TIMER', 'GPIO'], '5V Native', '5.0V', 'D11 (~PWM)', ['SPI_MOSI', 'OC2A_PWM', 'PCINT3']),
  makePin('DIGITAL_H', 8, 23.5, 0.98, 'PB2', 'SPI_SS / OC1B PWM', ['SPI', 'TIMER', 'GPIO'], '5V Native', '5.0V', 'D10 (~PWM)', ['SPI_SS', 'OC1B_PWM', 'PCINT2']),
  makePin('DIGITAL_H', 9, 23.5, 3.52, 'PB1', 'OC1A PWM', ['TIMER', 'GPIO'], '5V Native', '5.0V', 'D9 (~PWM)', ['OC1A_PWM', 'PCINT1']),
  makePin('DIGITAL_H', 10, 23.5, 6.06, 'PB0', 'Digital IO / ICP1', ['GPIO', 'TIMER'], '5V Native', '5.0V', 'D8', ['ICP1', 'CLKO', 'PCINT0']),

  // DIGITAL LOW Header (Right-Lower, x = +23.5 mm)
  makePin('DIGITAL_L', 1, 23.5, 10.6, 'PD7', 'Digital IO / AIN1', ['GPIO'], '5V Native', '5.0V', 'D7', ['AIN1', 'PCINT23']),
  makePin('DIGITAL_L', 2, 23.5, 13.14, 'PD6', 'OC0A PWM / AIN0', ['TIMER', 'GPIO'], '5V Native', '5.0V', 'D6 (~PWM)', ['OC0A_PWM', 'AIN0', 'PCINT22']),
  makePin('DIGITAL_L', 3, 23.5, 15.68, 'PD5', 'OC0B PWM / T1', ['TIMER', 'GPIO'], '5V Native', '5.0V', 'D5 (~PWM)', ['OC0B_PWM', 'T1', 'PCINT21']),
  makePin('DIGITAL_L', 4, 23.5, 18.22, 'PD4', 'Digital IO / T0 / XCK', ['GPIO'], '5V Native', '5.0V', 'D4', ['T0', 'XCK', 'PCINT20']),
  makePin('DIGITAL_L', 5, 23.5, 20.76, 'PD3', 'INT1 / OC2B PWM', ['TIMER', 'GPIO'], '5V Native', '5.0V', 'D3 (~PWM)', ['INT1', 'OC2B_PWM', 'PCINT19']),
  makePin('DIGITAL_L', 6, 23.5, 23.3, 'PD2', 'INT0 External Interrupt', ['GPIO'], '5V Native', '5.0V', 'D2 (INT0)', ['INT0', 'PCINT18']),
  makePin('DIGITAL_L', 7, 23.5, 25.84, 'PD1', 'USART0_TX (Serial)', ['UART', 'GPIO'], '5V Native', '5.0V', 'D1 (TX)', ['TXD', 'PCINT17']),
  makePin('DIGITAL_L', 8, 23.5, 28.38, 'PD0', 'USART0_RX (Serial)', ['UART', 'GPIO'], '5V Native', '5.0V', 'D0 (RX)', ['RXD', 'PCINT16']),

  // ICSP 2x3 Header (Bottom-Center, z = +26..+31 mm)
  makePin('ICSP', 1, -1.27, 26.5, 'PB4', 'SPI_MISO (ICSP)', ['SPI', 'DEBUG'], '5V Native', '5.0V', 'MISO'),
  makePin('ICSP', 2, 1.27, 26.5, '5V', '+5V ICSP Power', ['POWER', 'DEBUG'], 'POWER', '5.0V', 'VCC'),
  makePin('ICSP', 3, -1.27, 29.04, 'PB5', 'SPI_SCK (ICSP)', ['SPI', 'DEBUG'], '5V Native', '5.0V', 'SCK'),
  makePin('ICSP', 4, 1.27, 29.04, 'PB3', 'SPI_MOSI (ICSP)', ['SPI', 'DEBUG'], '5V Native', '5.0V', 'MOSI'),
  makePin('ICSP', 5, -1.27, 31.58, 'RESET', 'ICSP Reset', ['DEBUG'], '5V Native', '5.0V', 'RST'),
  makePin('ICSP', 6, 1.27, 31.58, 'GND', 'ICSP Ground', ['POWER', 'DEBUG'], 'POWER', '0V', 'GND'),
];

export const ARDUINO_UNO_COMPONENTS: BoardComponent[] = [
  {
    id: 'uno-atmega328p',
    designator: 'U1 (ATmega328P)',
    name: 'Mikrokontroler ATmega328P-PU (DIP-28)',
    category: 'MCU',
    xMm: 4.5,
    zMm: 6.5,
    widthMm: 9.0,
    lengthMm: 35.5,
    heightMm: 5.5,
    summaryId:
      'Mikrokontroler AVR 8-bit klasik dalam kemasan DIP-28 socket yang mudah dilepas/diganti, berjalan pada 16 MHz dengan 32 KB Flash dan logika 5V.',
    summaryEn:
      'Classic 8-bit AVR MCU in a replaceable 28-pin DIP socket running at 16 MHz with 32 KB Flash and 5V logic.',
    specs: [
      { label: 'Arsitektur', value: 'AVR 8-bit @ 16 MHz' },
      { label: 'Flash / SRAM', value: '32 KB Flash · 2 KB SRAM · 1 KB EEPROM' },
      { label: 'Tegangan Logika', value: '5.0V Native (20 mA/pin)' },
      { label: 'PWM & ADC', value: '6 × PWM (D3,5,6,9,10,11) · 6 × 10-bit ADC' },
    ],
    relatedPins: ['PB5', 'PC4', 'PC5', 'PD0', 'PD1', 'PC0'],
  },
  {
    id: 'uno-16u2',
    designator: 'U2 (ATmega16U2)',
    name: 'USB-to-Serial Bridge ATmega16U2',
    category: 'DEBUG',
    xMm: -7.0,
    zMm: -13.5,
    widthMm: 7.0,
    lengthMm: 7.0,
    heightMm: 1.2,
    summaryId:
      'Koprosesor USB yang menerjemahkan komunikasi USB Type-B menjadi serial UART TTL (D0/D1) serta mendukung emulasi HID/MIDI kustom.',
    summaryEn: 'USB-to-TTL serial bridge microcontroller driving D0/D1 UART and reset.',
    specs: [
      { label: 'Fungsi', value: 'USB CDC Serial + Auto-Reset' },
      { label: 'UART Terhubung', value: 'PD0 (RX) · PD1 (TX)' },
    ],
    relatedPins: ['PD0', 'PD1', 'RESET'],
  },
  {
    id: 'uno-usbb',
    designator: 'J1 (USB Type-B)',
    name: 'Port USB Type-B Standar',
    category: 'CONNECTIVITY',
    xMm: -12.0,
    zMm: -27.5,
    widthMm: 12.0,
    lengthMm: 16.0,
    heightMm: 10.8,
    summaryId:
      'Konektor USB Type-B kokoh di sisi kiri-atas untuk mengunggah sketch Arduino IDE dan menyediakan suplai 5V dengan sekring polyfuse 500 mA.',
    summaryEn: 'Rugged USB Type-B connector with 500 mA resettable polyfuse.',
    specs: [{ label: 'Proteksi', value: '500 mA Polyfuse (USB 5V)' }],
    relatedPins: ['5V', 'PD0', 'PD1'],
  },
  {
    id: 'uno-barrel',
    designator: 'J2 (DC Barrel)',
    name: 'Jack Daya DC 7V–12V',
    category: 'POWER',
    xMm: 14.5,
    zMm: -28.0,
    widthMm: 9.0,
    lengthMm: 13.5,
    heightMm: 11.0,
    summaryId:
      'Soket daya DC center-positive 2.1 mm di kanan-atas papan untuk memberi daya 7V–12V ke regulator NCP1117 5V.',
    summaryEn: 'Center-positive 2.1 mm barrel jack accepting 7V–12V DC.',
    specs: [{ label: 'Rentang Rekomendasi', value: '7V – 12V DC (Max 20V)' }],
    relatedPins: ['VIN', '5V', 'GND'],
  },
  {
    id: 'uno-reset',
    designator: 'PB1 (RESET)',
    name: 'Tombol Reset Hardware',
    category: 'IO',
    xMm: -19.5,
    zMm: -24.5,
    widthMm: 6.0,
    lengthMm: 6.0,
    heightMm: 4.0,
    summaryId: 'Tombol reset di sudut kiri-atas dekat port USB untuk memulai ulang program ATmega328P.',
    summaryEn: 'Tactile reset switch near the USB-B port.',
    specs: [{ label: 'Pin', value: 'RESET (Active LOW)' }],
    relatedPins: ['RESET'],
  },
  {
    id: 'uno-crystal',
    designator: 'X1 (16 MHz)',
    name: 'Kristal Osilator 16.000 MHz',
    category: 'CLOCK',
    xMm: -4.0,
    zMm: 6.5,
    widthMm: 4.5,
    lengthMm: 11.5,
    heightMm: 3.5,
    summaryId: 'Resonator kristal logam HC-49S 16 MHz sebagai sumber clock utama ATmega328P.',
    summaryEn: '16 MHz HC-49S crystal oscillator clocking ATmega328P.',
    specs: [{ label: 'Frekuensi', value: '16.000 MHz' }],
    relatedPins: [],
  },
  {
    id: 'uno-icsp',
    designator: 'ICSP (2×3)',
    name: 'Header Pemrograman SPI ICSP',
    category: 'DEBUG',
    xMm: 0,
    zMm: 29.0,
    widthMm: 5.2,
    lengthMm: 7.8,
    heightMm: 8.5,
    summaryId:
      'Header 6-pin (MISO, 5V, SCK, MOSI, RST, GND) untuk membakar bootloader AVR atau menghubungkan shield SPI seperti Ethernet/SD.',
    summaryEn: '6-pin In-Circuit Serial Programming & Shield SPI header.',
    specs: [{ label: 'Pinout', value: 'MISO, 5V, SCK, MOSI, RESET, GND' }],
    relatedPins: ['PB4', 'PB5', 'PB3', 'RESET'],
  },
];

export const ARDUINO_UNO_PRESETS: BoardCameraPreset[] = [
  { id: 'iso', label: 'Isometrik', pos: [6.2, 7.2, 6.6], target: [0, 0.3, 0] },
  { id: 'top', label: 'Tampak Atas', pos: [0.01, 11.4, 0.14], target: [0, 0.2, 0] },
  { id: 'bottom', label: 'Tampak Bawah', pos: [0.01, -11.4, 0.14], target: [0, 0, 0] },
  { id: 'power-analog', label: 'Power & Analog', pos: [-6.6, 4.4, 1.0], target: [-2.35, 0.4, 0.8] },
  { id: 'digital-io', label: 'Digital I/O', pos: [6.6, 4.4, 1.0], target: [2.35, 0.4, 0.6] },
  { id: 'usb-dc', label: 'USB & DC Jack', pos: [0, 4.0, -7.2], target: [0, 0.4, -2.5] },
];
