import { ARDUINO_UNO_COMPONENTS, ARDUINO_UNO_PINS, ARDUINO_UNO_PRESETS } from './arduinoUnoData';
import { BoardDefinition, BoardId } from './boardTypes';
import { ESP32_S3_COMPONENTS, ESP32_S3_PINS, ESP32_S3_PRESETS } from './esp32S3Data';
import {
  NUCLEO_COMPONENTS,
  NUCLEO_PINS,
  NUCLEO_PRESETS,
} from './nucleoH753Data';
import { RPI_PICO_COMPONENTS, RPI_PICO_PINS, RPI_PICO_PRESETS } from './rpiPicoData';

export const DEFAULT_BOARD_ID: BoardId = 'stm32-nucleo-h753zi';

export const DEVELOPMENT_BOARDS: BoardDefinition[] = [
  {
    id: 'stm32-nucleo-h753zi',
    name: 'STM32 Nucleo-144 H753ZI',
    shortName: 'Nucleo H753ZI',
    mcuName: 'STM32H753ZIT6',
    packageInfo: 'LQFP144 · Cortex-M7 480 MHz',
    boardRef: 'MB1364B / MB1364E · PCB Putih · ST Zio + Morpho',
    widthMm: 70.0,
    lengthMm: 133.0,
    pcbThicknessMm: 1.6,
    pcbColorHex: '#F3F5F8',
    pcbFinish: 'white',
    connectors: ['CN7', 'CN8', 'CN9', 'CN10', 'CN11', 'CN12'],
    pins: NUCLEO_PINS,
    components: NUCLEO_COMPONENTS,
    cameraPresets: NUCLEO_PRESETS,
    arScanHintId: 'Arahkan kamera ke sisi atas PCB putih STM32 Nucleo-144 (70 × 133 mm)',
    arScanHintEn: 'Point camera at the top white STM32 Nucleo-144 PCB (70 × 133 mm)',
  },
  {
    id: 'esp32-s3-devkitc-1',
    name: 'ESP32-S3-DevKitC-1',
    shortName: 'ESP32-S3',
    mcuName: 'ESP32-S3-WROOM-1',
    packageInfo: 'Xtensa LX7 Dual · Wi-Fi + BLE 5',
    boardRef: 'DevKitC-1 v1.1 · PCB Hitam Matte · Header J1 & J3',
    widthMm: 25.4,
    lengthMm: 69.0,
    pcbThicknessMm: 1.6,
    pcbColorHex: '#1D222B',
    pcbFinish: 'matte-black',
    connectors: ['J1', 'J3'],
    pins: ESP32_S3_PINS,
    components: ESP32_S3_COMPONENTS,
    cameraPresets: ESP32_S3_PRESETS,
    arScanHintId: 'Arahkan kamera ke modul ESP32-S3-DevKitC-1 hitam dengan shield perak (25.4 × 69 mm)',
    arScanHintEn: 'Point camera at the matte-black ESP32-S3-DevKitC-1 board (25.4 × 69 mm)',
  },
  {
    id: 'rpi-pico',
    name: 'Raspberry Pi Pico (RP2040)',
    shortName: 'RPi Pico',
    mcuName: 'RP2040',
    packageInfo: 'Dual Cortex-M0+ · 133 MHz · PIO',
    boardRef: 'SC0915 · PCB Hijau FR4 · Castellated 40-Pin + SWD',
    widthMm: 21.0,
    lengthMm: 51.0,
    pcbThicknessMm: 1.0,
    pcbColorHex: '#1E7E48',
    pcbFinish: 'green',
    connectors: ['LEFT', 'RIGHT', 'SWD'],
    pins: RPI_PICO_PINS,
    components: RPI_PICO_COMPONENTS,
    cameraPresets: RPI_PICO_PRESETS,
    arScanHintId: 'Arahkan kamera ke papan Raspberry Pi Pico hijau (21 × 51 mm)',
    arScanHintEn: 'Point camera at the green Raspberry Pi Pico board (21 × 51 mm)',
  },
  {
    id: 'arduino-uno-r3',
    name: 'Arduino Uno R3',
    shortName: 'Arduino Uno R3',
    mcuName: 'ATmega328P-PU',
    packageInfo: 'AVR 8-bit · 16 MHz · Logika 5V',
    boardRef: 'A000066 · PCB Teal · DIP-28 + USB Type-B',
    widthMm: 53.3,
    lengthMm: 68.6,
    pcbThicknessMm: 1.6,
    pcbColorHex: '#0D7D8C',
    pcbFinish: 'teal',
    connectors: ['POWER', 'ANALOG', 'DIGITAL_H', 'DIGITAL_L', 'ICSP'],
    pins: ARDUINO_UNO_PINS,
    components: ARDUINO_UNO_COMPONENTS,
    cameraPresets: ARDUINO_UNO_PRESETS,
    arScanHintId: 'Arahkan kamera ke papan Arduino Uno R3 teal-biru (53.3 × 68.6 mm)',
    arScanHintEn: 'Point camera at the teal Arduino Uno R3 board (53.3 × 68.6 mm)',
  },
];

export function getBoardById(id: BoardId): BoardDefinition {
  return DEVELOPMENT_BOARDS.find((b) => b.id === id) ?? DEVELOPMENT_BOARDS[0];
}
