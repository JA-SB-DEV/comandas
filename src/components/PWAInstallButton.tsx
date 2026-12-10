import { Download, Monitor, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'banner' | 'button';
}

export function PWAInstallButton({ variant = 'button' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  if (isInstalled) {
    return null;
  }

  // Banner variant appears automatically only when Chromium/Edge signals native installability
  if (variant === 'banner') {
    if (!isInstallable || dismissedBanner) return null;
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4">
        <div className="bg-white border border-neutral-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
              <Monitor className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-neutral-900">
                Instala Comanda Fácil en este equipo
              </p>
              <p className="text-xs text-neutral-500">
                Ábrela directo desde tu escritorio en ventana propia sin barras del navegador.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void install()}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-semibold hover:bg-[#C2410C] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Instalar en PC
            </button>
            <button
              type="button"
              onClick={() => setDismissedBanner(true)}
              aria-label="Ocultar aviso de instalación"
              className="min-h-[40px] min-w-[40px] rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-xs sm:text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 text-[#EA580C]" />
        <span>{isIOS ? 'Instalar en iPhone / iPad' : 'Instalar en PC'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
              <h3 id="pwa-guide-title" className="text-base font-bold text-neutral-900">
                {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar Comanda Fácil en tu PC'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar instrucciones"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-neutral-700 leading-relaxed">
              {isIOS ? (
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    Toca el botón <strong>Compartir</strong> en la barra de Safari.
                  </li>
                  <li>
                    Desliza hacia abajo y selecciona <strong>Agregar a pantalla de inicio</strong>.
                  </li>
                  <li>
                    Pulsa <strong>Agregar</strong> para abrirla como aplicación.
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    Abre la dirección directa de esta aplicación en <strong>Google Chrome</strong> o{' '}
                    <strong>Microsoft Edge</strong> (fuera de vistas previas embebidas).
                  </li>
                  <li>
                    Haz clic en el botón <strong>Instalar en PC</strong> que aparecerá aquí o en el
                    ícono de pantalla con flecha en la barra de direcciones.
                  </li>
                  <li>
                    Confirma <strong>Instalar</strong> para crear el acceso directo en tu escritorio
                    y usarla en ventana independiente.
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
