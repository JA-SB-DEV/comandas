import {
  AlertCircle,
  CheckCircle2,
  Plug,
  PlugZap,
  Printer,
  Unplug,
  Usb,
  Wallet,
  X,
} from 'lucide-react';
import { PaperWidth } from '../types/pos';
import {
  PrinterEncoding,
  PrinterTransport,
  SERIAL_BAUD_RATES,
  SerialBaudRate,
} from '../types/printer';
import { DirectPrinterState } from '../hooks/useDirectPrinter';

interface PrinterSettingsModalProps {
  open: boolean;
  storeName: string;
  printer: DirectPrinterState;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function PrinterSettingsModal({
  open,
  storeName,
  printer,
  onClose,
  onToast,
}: PrinterSettingsModalProps) {
  if (!open) return null;

  const { settings, capabilities, connectedPrinter, connecting, printing, error } = printer;
  const anySupported = capabilities.serial || capabilities.usb;
  const selectedSupported =
    settings.transport === 'serial' ? capabilities.serial : capabilities.usb;

  const handleConnect = async () => {
    const ok = await printer.connect();
    if (ok) {
      onToast('Impresora térmica conectada y lista para imprimir directo.');
    }
  };

  const handleDisconnect = async () => {
    await printer.disconnect();
    onToast('Impresora térmica desconectada.');
  };

  const handleTestPrint = async () => {
    const ok = await printer.printTestTicket(storeName);
    if (ok) {
      onToast('Ticket de prueba enviado a la impresora térmica.');
    } else {
      onToast('No se pudo imprimir el ticket de prueba.', 'error');
    }
  };

  const handleKickDrawer = async () => {
    const ok = await printer.kickCashDrawer();
    if (ok) {
      onToast('Pulso enviado al cajón monedero.');
    } else {
      onToast('No se pudo activar el cajón monedero.', 'error');
    }
  };

  const handleTransportChange = async (nextTransport: PrinterTransport) => {
    if (nextTransport === settings.transport) return;
    if (connectedPrinter) {
      await printer.disconnect();
    }
    printer.clearError();
    printer.updateSettings({ transport: nextTransport });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="printer-modal-title"
        className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800 shrink-0">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2 id="printer-modal-title" className="text-base font-bold text-neutral-900">
                Impresora térmica directa (ESC/POS)
              </h2>
              <p className="text-xs text-neutral-500">
                Imprime al instante por USB o puerto COM sin cuadro del navegador
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración de impresora"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Embedded iframe notice */}
          {capabilities.isEmbeddedIframe && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Estás en una vista previa embebida</p>
                <p>
                  Por seguridad del navegador, los puertos USB y Serial solo se pueden abrir desde
                  una <strong>pestaña independiente de Chrome/Edge</strong> o desde la{' '}
                  <strong>app instalada (PWA) en tu PC</strong>. Mientras tanto, la impresión normal
                  del navegador sigue funcionando aquí.
                </p>
              </div>
            </div>
          )}

          {/* Unsupported browser notice */}
          {!anySupported && !capabilities.isEmbeddedIframe && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Navegador sin acceso directo USB / Serial</p>
                <p>
                  La impresión térmica directa sin diálogo funciona en{' '}
                  <strong>Google Chrome o Microsoft Edge en PC</strong>. En este dispositivo puedes
                  seguir usando la impresión tradicional del navegador sin problema.
                </p>
              </div>
            </div>
          )}

          {/* Connection status card */}
          <div
            className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              connectedPrinter
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-neutral-200 bg-neutral-50'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {connectedPrinter ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Plug className="w-5 h-5 text-neutral-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-900">
                  {connectedPrinter ? 'Impresora conectada' : 'Sin impresora enlazada'}
                </p>
                <p className="text-xs text-neutral-600 truncate">
                  {connectedPrinter
                    ? connectedPrinter.name
                    : 'Conecta tu impresora térmica una vez para imprimir en silencio'}
                </p>
              </div>
            </div>

            {connectedPrinter ? (
              <button
                type="button"
                onClick={handleDisconnect}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Unplug className="w-3.5 h-3.5" />
                <span>Desconectar</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!selectedSupported || connecting}
                onClick={handleConnect}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <PlugZap className="w-4 h-4" />
                <span>{connecting ? 'Conectando...' : 'Conectar impresora'}</span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Transport Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-neutral-700 block">
              Tipo de conexión
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleTransportChange('serial')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  settings.transport === 'serial'
                    ? 'border-[#EA580C] bg-orange-50/50'
                    : 'border-neutral-200 bg-white hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-900">Puerto Serial / COM</span>
                  <span className="text-[10px] font-semibold text-[#EA580C]">Recomendado</span>
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Ideal en Windows con driver COM virtual o Bluetooth serial
                </p>
              </button>

              <button
                type="button"
                onClick={() => void handleTransportChange('usb')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  settings.transport === 'usb'
                    ? 'border-[#EA580C] bg-orange-50/50'
                    : 'border-neutral-200 bg-white hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Usb className="w-3.5 h-3.5 text-neutral-700" />
                  <span className="text-xs font-bold text-neutral-900">USB directo (WebUSB)</span>
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Directo por cable USB si no está bloqueado por otro driver
                </p>
              </button>
            </div>
          </div>

          {/* Format & Hardware parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700 block">Ancho del papel</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100">
                {(['80mm', '58mm'] as PaperWidth[]).map((width) => (
                  <button
                    key={width}
                    type="button"
                    onClick={() => printer.updateSettings({ paperWidth: width })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      settings.paperWidth === width
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Tirilla {width}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700 block">
                Caracteres en español
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100">
                {(
                  [
                    { id: 'pc858', label: 'Tildes (PC858)' },
                    { id: 'ascii', label: 'Sin tildes' },
                  ] as Array<{ id: PrinterEncoding; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => printer.updateSettings({ encoding: opt.id })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      settings.encoding === opt.id
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {settings.transport === 'serial' && (
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="printer-baud-rate"
                  className="text-xs font-semibold text-neutral-700 block"
                >
                  Velocidad del puerto serial (baudios)
                </label>
                <select
                  id="printer-baud-rate"
                  value={settings.baudRate}
                  onChange={(e) =>
                    printer.updateSettings({ baudRate: Number(e.target.value) as SerialBaudRate })
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900"
                >
                  {SERIAL_BAUD_RATES.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate} bps {rate === 9600 ? '(estándar más común)' : ''}
                    </option>
                  ))}
                </select>
                {connectedPrinter?.transport === 'serial' && (
                  <p className="text-[11px] text-neutral-500">
                    Si cambias la velocidad, desconecta y vuelve a conectar la impresora.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Behavior Toggles */}
          <div className="space-y-2.5 border-t border-neutral-200 pt-4">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-neutral-900">
                  Impresión silenciosa automática
                </p>
                <p className="text-[11px] text-neutral-500">
                  Al pulsar &ldquo;Enviar e imprimir&rdquo; o &ldquo;Imprimir comanda&rdquo;, imprime
                  directo sin abrir ventana emergente.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPrint}
                onChange={(e) => printer.updateSettings({ autoPrint: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#EA580C] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-neutral-900">Corte automático de papel</p>
                <p className="text-[11px] text-neutral-500">
                  Envía comando ESC/POS de guillotina al finalizar cada comanda o consolidado.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoCut}
                onChange={(e) => printer.updateSettings({ autoCut: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#EA580C] rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-neutral-900">
                  Abrir cajón monedero al cobrar en efectivo
                </p>
                <p className="text-[11px] text-neutral-500">
                  Envía pulso RJ11 al imprimir pedidos en efectivo o mixto con efectivo.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.openCashDrawer}
                onChange={(e) => printer.updateSettings({ openCashDrawer: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#EA580C] rounded cursor-pointer shrink-0"
              />
            </label>
          </div>

          {/* Test Actions */}
          {connectedPrinter && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={printing}
                onClick={handleTestPrint}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-xs font-semibold hover:bg-neutral-50 disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>{printing ? 'Imprimiendo...' : 'Imprimir ticket de prueba'}</span>
              </button>

              <button
                type="button"
                disabled={printing}
                onClick={handleKickDrawer}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-xs font-semibold hover:bg-neutral-50 disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Wallet className="w-4 h-4 shrink-0" />
                <span>Probar cajón monedero</span>
              </button>
            </div>
          )}

          {/* Short Windows Tip */}
          <p className="text-[11px] text-neutral-500 leading-relaxed bg-neutral-50 border border-neutral-200 rounded-xl p-3">
            <strong>Consejo en Windows:</strong> Si tu impresora USB no aparece en Puerto Serial,
            activa el modo &ldquo;Virtual COM&rdquo; desde la utilidad de tu impresora (Epson,
            3nStar, SAT, Jaltech, Xprinter). Si se desconecta o falla, siempre tendrás la impresión
            normal del navegador como respaldo.
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50/70 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
