import {
  ConnectedPrinterInfo,
  DEFAULT_PRINTER_SETTINGS,
  PrinterCapabilities,
  PrinterSettings,
  SERIAL_BAUD_RATES,
  SerialBaudRate,
  WebSerialNavigator,
  WebSerialPort,
  WebUsbDevice,
  WebUsbNavigator,
} from '../types/printer';

const STORAGE_KEY = 'comanda_facil_direct_printer_v1';

interface ActiveUsbConnection {
  device: WebUsbDevice;
  interfaceNumber: number;
  endpointNumber: number;
}

let activeSerialPort: WebSerialPort | null = null;
let activeUsb: ActiveUsbConnection | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function getSerialApi(): WebSerialNavigator | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as { serial?: WebSerialNavigator };
  return nav.serial ?? null;
}

function getUsbApi(): WebUsbNavigator | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as { usb?: WebUsbNavigator };
  return nav.usb ?? null;
}

function detectEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getPrinterCapabilities(): PrinterCapabilities {
  return {
    serial: getSerialApi() !== null,
    usb: getUsbApi() !== null,
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    isEmbeddedIframe: detectEmbeddedIframe(),
  };
}

export function loadPrinterSettings(): PrinterSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_PRINTER_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRINTER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<PrinterSettings>;
    const baud = SERIAL_BAUD_RATES.includes(parsed.baudRate as SerialBaudRate)
      ? (parsed.baudRate as SerialBaudRate)
      : DEFAULT_PRINTER_SETTINGS.baudRate;

    return {
      transport: parsed.transport === 'usb' ? 'usb' : 'serial',
      paperWidth: parsed.paperWidth === '58mm' ? '58mm' : '80mm',
      baudRate: baud,
      encoding: parsed.encoding === 'ascii' ? 'ascii' : 'pc858',
      autoPrint: typeof parsed.autoPrint === 'boolean' ? parsed.autoPrint : true,
      autoCut: typeof parsed.autoCut === 'boolean' ? parsed.autoCut : true,
      openCashDrawer: typeof parsed.openCashDrawer === 'boolean' ? parsed.openCashDrawer : false,
      feedLines:
        typeof parsed.feedLines === 'number' && parsed.feedLines >= 0 && parsed.feedLines <= 10
          ? Math.round(parsed.feedLines)
          : DEFAULT_PRINTER_SETTINGS.feedLines,
    };
  } catch {
    return { ...DEFAULT_PRINTER_SETTINGS };
  }
}

export function savePrinterSettings(settings: PrinterSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function formatHexId(value?: number): string {
  if (typeof value !== 'number') return '----';
  return value.toString(16).toUpperCase().padStart(4, '0');
}

function describeSerialPort(port: WebSerialPort): string {
  const info = port.getInfo();
  if (info.usbVendorId || info.usbProductId) {
    return `Puerto Serial (USB ${formatHexId(info.usbVendorId)}:${formatHexId(info.usbProductId)})`;
  }
  return 'Puerto Serial / COM';
}

function describeUsbDevice(device: WebUsbDevice): string {
  const label = [device.manufacturerName, device.productName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  return label || `Impresora USB (${formatHexId(device.vendorId)}:${formatHexId(device.productId)})`;
}

export function translatePrinterError(err: unknown, transport: 'serial' | 'usb'): string {
  if (err instanceof DOMException) {
    if (err.name === 'NotFoundError') {
      return 'No seleccionaste ninguna impresora.';
    }
    if (err.name === 'SecurityError') {
      const msg = err.message.toLowerCase();
      if (msg.includes('permissions policy') || msg.includes('disallowed')) {
        return 'La vista previa embebida bloquea puertos USB/Serial por seguridad. Abre Comanda Fácil en una pestaña independiente o en la app instalada (PWA) en tu PC para conectar la impresora.';
      }
      return transport === 'usb'
        ? 'Windows bloqueó el acceso USB directo porque la impresora ya tiene driver instalado. Cambia a modo "Puerto Serial / COM" o usa un puerto COM virtual.'
        : 'Permiso denegado por el navegador para abrir el puerto.';
    }
    if (err.name === 'NetworkError' || err.name === 'InvalidStateError') {
      return 'El puerto está ocupado por otro programa o la impresora se desconectó. Verifica el cable y vuelve a intentar.';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'No se pudo comunicar con la impresora térmica.';
}

async function openSerialPortInternal(
  port: WebSerialPort,
  baudRate: SerialBaudRate
): Promise<ConnectedPrinterInfo> {
  await disconnectPrinter();
  if (!port.writable) {
    await port.open({ baudRate });
  }
  activeSerialPort = port;
  return {
    transport: 'serial',
    name: describeSerialPort(port),
  };
}

async function openUsbDeviceInternal(device: WebUsbDevice): Promise<ConnectedPrinterInfo> {
  await disconnectPrinter();
  if (!device.opened) {
    await device.open();
  }
  if (device.configuration === null) {
    await device.selectConfiguration(1);
  }

  const config = device.configuration;
  if (!config) {
    throw new Error('La impresora USB no expone una configuración activa.');
  }

  let selected: {
    interfaceNumber: number;
    alternateSetting: number;
    endpointNumber: number;
    isPrinterClass: boolean;
  } | null = null;

  for (const iface of config.interfaces) {
    for (const alt of iface.alternates) {
      const bulkOut = alt.endpoints.find((ep) => ep.direction === 'out' && ep.type === 'bulk');
      if (!bulkOut) continue;
      const isPrinterClass = alt.interfaceClass === 7;
      if (!selected || (isPrinterClass && !selected.isPrinterClass)) {
        selected = {
          interfaceNumber: iface.interfaceNumber,
          alternateSetting: alt.alternateSetting,
          endpointNumber: bulkOut.endpointNumber,
          isPrinterClass,
        };
      }
    }
  }

  if (!selected) {
    await device.close().catch(() => undefined);
    throw new Error('El dispositivo USB elegido no tiene canal de salida para impresión térmica.');
  }

  await device.claimInterface(selected.interfaceNumber);
  if (selected.alternateSetting !== 0) {
    await device.selectAlternateInterface(selected.interfaceNumber, selected.alternateSetting);
  }

  activeUsb = {
    device,
    interfaceNumber: selected.interfaceNumber,
    endpointNumber: selected.endpointNumber,
  };

  return {
    transport: 'usb',
    name: describeUsbDevice(device),
  };
}

export async function connectSerialPrinter(
  baudRate: SerialBaudRate
): Promise<ConnectedPrinterInfo> {
  const api = getSerialApi();
  if (!api) {
    throw new Error('Tu navegador no soporta Web Serial. Usa Google Chrome o Microsoft Edge en PC.');
  }
  const port = await api.requestPort();
  return openSerialPortInternal(port, baudRate);
}

export async function reconnectSerialPrinter(
  baudRate: SerialBaudRate
): Promise<ConnectedPrinterInfo | null> {
  if (detectEmbeddedIframe()) return null;
  const api = getSerialApi();
  if (!api) return null;
  try {
    const ports = await api.getPorts();
    if (ports.length === 0) return null;
    return await openSerialPortInternal(ports[0], baudRate);
  } catch {
    return null;
  }
}

export async function connectUsbPrinter(): Promise<ConnectedPrinterInfo> {
  const api = getUsbApi();
  if (!api) {
    throw new Error('Tu navegador no soporta WebUSB. Usa Google Chrome o Microsoft Edge en PC.');
  }
  const device = await api.requestDevice({ filters: [] });
  return openUsbDeviceInternal(device);
}

export async function reconnectUsbPrinter(): Promise<ConnectedPrinterInfo | null> {
  if (detectEmbeddedIframe()) return null;
  const api = getUsbApi();
  if (!api) return null;
  try {
    const devices = await api.getDevices();
    if (devices.length === 0) return null;
    return await openUsbDeviceInternal(devices[0]);
  } catch {
    return null;
  }
}

export async function disconnectPrinter(): Promise<void> {
  if (activeSerialPort) {
    const port = activeSerialPort;
    activeSerialPort = null;
    try {
      await port.close();
    } catch {
      // Port may already be physically disconnected
    }
  }

  if (activeUsb) {
    const usbConn = activeUsb;
    activeUsb = null;
    try {
      await usbConn.device.releaseInterface(usbConn.interfaceNumber);
    } catch {
      // Ignore if interface already released
    }
    try {
      if (usbConn.device.opened) {
        await usbConn.device.close();
      }
    } catch {
      // Ignore if device already disconnected
    }
  }
}

export function isPrinterConnected(): boolean {
  return Boolean(activeSerialPort?.writable || activeUsb?.device.opened);
}

export function subscribeHardwareDisconnect(onDisconnect: () => void): () => void {
  const serialApi = getSerialApi();
  const usbApi = getUsbApi();

  const handleSerialDisconnect = () => {
    if (activeSerialPort) {
      activeSerialPort = null;
      onDisconnect();
    }
  };

  const handleUsbDisconnect = () => {
    if (activeUsb) {
      activeUsb = null;
      onDisconnect();
    }
  };

  try {
    serialApi?.addEventListener('disconnect', handleSerialDisconnect);
  } catch {
    // Ignore when blocked by iframe permissions policy
  }
  try {
    usbApi?.addEventListener('disconnect', handleUsbDisconnect);
  } catch {
    // Ignore when blocked by iframe permissions policy
  }

  return () => {
    try {
      serialApi?.removeEventListener('disconnect', handleSerialDisconnect);
    } catch {
      // Ignore cleanup errors
    }
    try {
      usbApi?.removeEventListener('disconnect', handleUsbDisconnect);
    } catch {
      // Ignore cleanup errors
    }
  };
}

async function writeChunkedBytes(data: Uint8Array): Promise<void> {
  if (activeSerialPort) {
    if (!activeSerialPort.writable) {
      throw new Error('El puerto serial ya no está disponible.');
    }
    const writer = activeSerialPort.writable.getWriter();
    const chunkSize = 256;
    try {
      for (let offset = 0; offset < data.length; offset += chunkSize) {
        const chunk = data.slice(offset, offset + chunkSize);
        await writer.write(chunk);
        if (offset + chunkSize < data.length) {
          await new Promise((resolve) => window.setTimeout(resolve, 12));
        }
      }
    } finally {
      writer.releaseLock();
    }
    return;
  }

  if (activeUsb) {
    if (!activeUsb.device.opened) {
      throw new Error('La impresora USB se desconectó.');
    }
    const chunkSize = 512;
    for (let offset = 0; offset < data.length; offset += chunkSize) {
      const chunk = data.slice(offset, offset + chunkSize);
      const result = await activeUsb.device.transferOut(activeUsb.endpointNumber, chunk);
      if (result.status !== 'ok') {
        throw new Error(`Error al enviar datos USB (${result.status}).`);
      }
    }
    return;
  }

  throw new Error('No hay ninguna impresora térmica conectada.');
}

export function sendEscPosBytes(data: Uint8Array): Promise<void> {
  const job = writeQueue.then(() => writeChunkedBytes(data));
  writeQueue = job.catch(() => undefined);
  return job;
}
