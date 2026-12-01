export type BoardId =
  | 'stm32-nucleo-h753zi'
  | 'esp32-s3-devkitc-1'
  | 'rpi-pico'
  | 'arduino-uno-r3';

export type PeripheralBus =
  | 'POWER'
  | 'GPIO'
  | 'SPI'
  | 'I2C'
  | 'UART'
  | 'ADC'
  | 'TIMER'
  | 'CAN'
  | 'ETH'
  | 'USB'
  | 'DEBUG';

export interface BoardPin {
  id: string;
  connector: string;
  pinNumber: number;
  arduinoLabel?: string;
  stm32Pin: string;
  primarySignal: string;
  alternateFunctions: string[];
  buses: PeripheralBus[];
  tolerance: string;
  voltage: string;
  /** Physical X offset in mm from board center */
  xMm: number;
  /** Physical Z offset in mm from board center */
  zMm: number;
  notesId: string;
  notesEn: string;
}

export interface BoardComponent {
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

export interface BoardCameraPreset {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export interface BoardDefinition {
  id: BoardId;
  name: string;
  shortName: string;
  mcuName: string;
  packageInfo: string;
  boardRef: string;
  widthMm: number;
  lengthMm: number;
  pcbThicknessMm: number;
  pcbColorHex: string;
  pcbFinish: 'white' | 'matte-black' | 'green' | 'teal';
  connectors: string[];
  pins: BoardPin[];
  components: BoardComponent[];
  cameraPresets: BoardCameraPreset[];
  arScanHintId: string;
  arScanHintEn: string;
}

export const BUS_META: Record<
  PeripheralBus,
  { label: string; colorHex: string; textClass: string; dotClass: string }
> = {
  POWER: {
    label: 'Power / GND',
    colorHex: '#EF4444',
    textClass: 'text-red-700',
    dotClass: 'bg-red-500',
  },
  GPIO: {
    label: 'GPIO',
    colorHex: '#94A3B8',
    textClass: 'text-slate-600',
    dotClass: 'bg-slate-400',
  },
  SPI: {
    label: 'SPI / QSPI',
    colorHex: '#F59E0B',
    textClass: 'text-amber-700',
    dotClass: 'bg-amber-500',
  },
  I2C: {
    label: 'I2C',
    colorHex: '#10B981',
    textClass: 'text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
  UART: {
    label: 'USART / UART',
    colorHex: '#38BDF8',
    textClass: 'text-sky-700',
    dotClass: 'bg-sky-400',
  },
  ADC: {
    label: 'ADC / DAC',
    colorHex: '#EC4899',
    textClass: 'text-pink-700',
    dotClass: 'bg-pink-500',
  },
  TIMER: {
    label: 'Timer / PWM',
    colorHex: '#8B5CF6',
    textClass: 'text-violet-700',
    dotClass: 'bg-violet-500',
  },
  CAN: {
    label: 'CAN / TWAI',
    colorHex: '#FB923C',
    textClass: 'text-orange-700',
    dotClass: 'bg-orange-400',
  },
  ETH: {
    label: 'Ethernet',
    colorHex: '#14B8A6',
    textClass: 'text-teal-700',
    dotClass: 'bg-teal-400',
  },
  USB: {
    label: 'USB OTG',
    colorHex: '#60A5FA',
    textClass: 'text-blue-700',
    dotClass: 'bg-blue-400',
  },
  DEBUG: {
    label: 'SWD / Boot',
    colorHex: '#EAB308',
    textClass: 'text-yellow-700',
    dotClass: 'bg-yellow-400',
  },
};
