import { PaperWidth } from './pos';

export type PrinterTransport = 'serial' | 'usb';

export type PrinterEncoding = 'pc858' | 'ascii';

export type SerialBaudRate = 9600 | 19200 | 38400 | 57600 | 115200;

export const SERIAL_BAUD_RATES: SerialBaudRate[] = [9600, 19200, 38400, 57600, 115200];

export interface PrinterSettings {
  transport: PrinterTransport;
  paperWidth: PaperWidth;
  baudRate: SerialBaudRate;
  encoding: PrinterEncoding;
  autoPrint: boolean;
  autoCut: boolean;
  openCashDrawer: boolean;
  feedLines: number;
}

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  transport: 'serial',
  paperWidth: '80mm',
  baudRate: 9600,
  encoding: 'pc858',
  autoPrint: true,
  autoCut: true,
  openCashDrawer: false,
  feedLines: 4,
};

export interface PrinterCapabilities {
  serial: boolean;
  usb: boolean;
  isSecureContext: boolean;
  isEmbeddedIframe: boolean;
}

export interface ConnectedPrinterInfo {
  transport: PrinterTransport;
  name: string;
}

// Minimal Web Serial & WebUSB ambient types for strict TypeScript compilation
export interface WebSerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
}

export interface WebSerialPort {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  getInfo(): WebSerialPortInfo;
}

export interface WebSerialNavigator {
  getPorts(): Promise<WebSerialPort[]>;
  requestPort(options?: { filters?: Array<{ usbVendorId?: number; usbProductId?: number }> }): Promise<WebSerialPort>;
  addEventListener(type: 'disconnect', listener: (event: Event) => void): void;
  removeEventListener(type: 'disconnect', listener: (event: Event) => void): void;
}

export interface WebUsbEndpoint {
  endpointNumber: number;
  direction: 'in' | 'out';
  type: 'bulk' | 'interrupt' | 'isochronous';
}

export interface WebUsbAlternateInterface {
  alternateSetting: number;
  interfaceClass: number;
  endpoints: WebUsbEndpoint[];
}

export interface WebUsbInterface {
  interfaceNumber: number;
  alternates: WebUsbAlternateInterface[];
}

export interface WebUsbConfiguration {
  configurationValue: number;
  interfaces: WebUsbInterface[];
}

export interface WebUsbDevice {
  readonly opened: boolean;
  readonly vendorId: number;
  readonly productId: number;
  readonly manufacturerName?: string;
  readonly productName?: string;
  readonly configuration: WebUsbConfiguration | null;
  open(): Promise<void>;
  close(): Promise<void>;
  selectConfiguration(configurationValue: number): Promise<void>;
  claimInterface(interfaceNumber: number): Promise<void>;
  releaseInterface(interfaceNumber: number): Promise<void>;
  selectAlternateInterface(interfaceNumber: number, alternateSetting: number): Promise<void>;
  transferOut(endpointNumber: number, data: BufferSource): Promise<{ status: string }>;
}

export interface WebUsbNavigator {
  getDevices(): Promise<WebUsbDevice[]>;
  requestDevice(options: { filters: Array<{ classCode?: number; vendorId?: number }> }): Promise<WebUsbDevice>;
  addEventListener(type: 'disconnect', listener: (event: Event) => void): void;
  removeEventListener(type: 'disconnect', listener: (event: Event) => void): void;
}
