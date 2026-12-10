import { useCallback, useEffect, useMemo, useState } from 'react';
import { DailyOrder, DailySummaryReport } from '../types/pos';
import {
  ConnectedPrinterInfo,
  PrinterCapabilities,
  PrinterSettings,
} from '../types/printer';
import {
  connectSerialPrinter,
  connectUsbPrinter,
  disconnectPrinter,
  getPrinterCapabilities,
  isPrinterConnected,
  loadPrinterSettings,
  reconnectSerialPrinter,
  reconnectUsbPrinter,
  savePrinterSettings,
  sendEscPosBytes,
  subscribeHardwareDisconnect,
  translatePrinterError,
} from '../services/directPrinterService';
import {
  buildCashDrawerPulseEscPos,
  buildOrderComandaEscPos,
  buildSummaryEscPos,
  buildTestTicketEscPos,
} from '../services/escposBuilder';

export interface DirectPrinterState {
  settings: PrinterSettings;
  capabilities: PrinterCapabilities;
  connectedPrinter: ConnectedPrinterInfo | null;
  connecting: boolean;
  printing: boolean;
  error: string | null;
  updateSettings: (patch: Partial<PrinterSettings>) => void;
  connect: () => Promise<boolean>;
  disconnect: () => Promise<void>;
  printOrderDirect: (order: DailyOrder, storeName: string) => Promise<boolean>;
  printSummaryDirect: (summary: DailySummaryReport) => Promise<boolean>;
  printTestTicket: (storeName: string) => Promise<boolean>;
  kickCashDrawer: () => Promise<boolean>;
  clearError: () => void;
}

export function useDirectPrinter(): DirectPrinterState {
  const capabilities = useMemo(() => getPrinterCapabilities(), []);
  const [settings, setSettings] = useState<PrinterSettings>(() => loadPrinterSettings());
  const [connectedPrinter, setConnectedPrinter] = useState<ConnectedPrinterInfo | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateSettings = useCallback((patch: Partial<PrinterSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      savePrinterSettings(next);
      return next;
    });
  }, []);

  // Attempt silent auto-reconnect for previously authorized printer on mount
  useEffect(() => {
    let cancelled = false;
    const tryReconnect = async () => {
      if (capabilities.isEmbeddedIframe) return;
      try {
        const initial = loadPrinterSettings();
        let info: ConnectedPrinterInfo | null = null;
        if (initial.transport === 'serial' && capabilities.serial) {
          info = await reconnectSerialPrinter(initial.baudRate);
        } else if (initial.transport === 'usb' && capabilities.usb) {
          info = await reconnectUsbPrinter();
        }
        if (!cancelled && info) {
          setConnectedPrinter(info);
        }
      } catch {
        // Silently ignore auto-reconnect errors (e.g., restricted permissions policy)
      }
    };
    void tryReconnect();

    const unsubscribe = subscribeHardwareDisconnect(() => {
      if (!cancelled) {
        setConnectedPrinter(null);
        setError('La impresora térmica se desconectó.');
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [capabilities.isEmbeddedIframe, capabilities.serial, capabilities.usb]);

  const connect = useCallback(async (): Promise<boolean> => {
    setConnecting(true);
    setError(null);
    try {
      const info =
        settings.transport === 'serial'
          ? await connectSerialPrinter(settings.baudRate)
          : await connectUsbPrinter();
      setConnectedPrinter(info);
      return true;
    } catch (err) {
      setError(translatePrinterError(err, settings.transport));
      return false;
    } finally {
      setConnecting(false);
    }
  }, [settings.baudRate, settings.transport]);

  const disconnect = useCallback(async () => {
    setError(null);
    await disconnectPrinter();
    setConnectedPrinter(null);
  }, []);

  const transmit = useCallback(
    async (payload: Uint8Array): Promise<boolean> => {
      if (!isPrinterConnected()) {
        setConnectedPrinter(null);
        setError('La impresora térmica no está conectada.');
        return false;
      }
      setPrinting(true);
      setError(null);
      try {
        await sendEscPosBytes(payload);
        return true;
      } catch (err) {
        const message = translatePrinterError(err, settings.transport);
        setError(message);
        if (!isPrinterConnected()) {
          setConnectedPrinter(null);
        }
        return false;
      } finally {
        setPrinting(false);
      }
    },
    [settings.transport]
  );

  const printOrderDirect = useCallback(
    async (order: DailyOrder, storeName: string): Promise<boolean> => {
      const bytes = buildOrderComandaEscPos(order, storeName, settings);
      return transmit(bytes);
    },
    [settings, transmit]
  );

  const printSummaryDirect = useCallback(
    async (summary: DailySummaryReport): Promise<boolean> => {
      const bytes = buildSummaryEscPos(summary, settings);
      return transmit(bytes);
    },
    [settings, transmit]
  );

  const printTestTicket = useCallback(
    async (storeName: string): Promise<boolean> => {
      const bytes = buildTestTicketEscPos(storeName, settings);
      return transmit(bytes);
    },
    [settings, transmit]
  );

  const kickCashDrawer = useCallback(async (): Promise<boolean> => {
    const bytes = buildCashDrawerPulseEscPos();
    return transmit(bytes);
  }, [transmit]);

  const clearError = useCallback(() => setError(null), []);

  return {
    settings,
    capabilities,
    connectedPrinter,
    connecting,
    printing,
    error,
    updateSettings,
    connect,
    disconnect,
    printOrderDirect,
    printSummaryDirect,
    printTestTicket,
    kickCashDrawer,
    clearError,
  };
}
