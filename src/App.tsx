import { useCallback, useMemo, useRef, useState } from 'react';
import { CloseServiceModal } from './components/CloseServiceModal';
import { DailyOrdersView } from './components/DailyOrdersView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MenuManagerView } from './components/MenuManagerView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrderPosView } from './components/OrderPosView';
import { PrintComandaModal, PrintTarget } from './components/PrintComandaModal';
import { PrinterSettingsModal } from './components/PrinterSettingsModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TopNav } from './components/TopNav';
import { useDailyOrders } from './hooks/useDailyOrders';
import { useDirectPrinter } from './hooks/useDirectPrinter';
import { useMenu } from './hooks/useMenu';
import { useOrderCart } from './hooks/useOrderCart';
import { useRappiInvoices } from './hooks/useRappiInvoices';
import { useServiceCounter } from './hooks/useServiceCounter';
import {
  createMenuItem,
  deleteMenuItem,
  seedSampleColombianMenu,
  toggleMenuItemAvailability,
  updateMenuItem,
} from './services/menuService';
import {
  advanceOrderStatus,
  closeDailyService,
  createDailyOrderAtomic,
  deleteDailyOrder,
  updateOrderPaymentMethod,
  updateStoreName,
} from './services/ordersService';
import { addRappiInvoice, deleteRappiInvoice } from './services/rappiService';
import {
  AppView,
  BasePaymentMethod,
  DailyOrder,
  DailySummaryReport,
  LOCAL_STORE_ID,
  MenuItem,
  MenuItemDraft,
} from './types/pos';
import { getTodayServiceDate, PAYMENT_METHOD_LABEL } from './utils/formatters';
import { buildDailySummaryReport, downloadShiftSummaryCSV } from './utils/shiftSummary';

interface ToastState {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

function PosApplication() {
  const uid = LOCAL_STORE_ID;

  const { items: menuItems, categories, loading: menuLoading, error: menuError } = useMenu(
    true,
    uid
  );
  const {
    orders,
    stats,
    loading: ordersLoading,
    error: ordersError,
  } = useDailyOrders(true, uid);
  const { invoices: rappiInvoices } = useRappiInvoices(true, uid);
  const { storeName, currentOrderNumber, nextOrderNumber, serviceDate } = useServiceCounter(
    true,
    uid
  );
  const cart = useOrderCart();
  const directPrinter = useDirectPrinter();

  const [activeView, setActiveView] = useState<AppView>('pos');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const submittingOrderRef = useRef(false);
  const [seedingMenu, setSeedingMenu] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closingService, setClosingService] = useState(false);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<PrintTarget | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, tone, message });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3500);
  }, []);

  const handlePrintOrder = useCallback(
    async (order: DailyOrder) => {
      if (directPrinter.connectedPrinter && directPrinter.settings.autoPrint) {
        const printed = await directPrinter.printOrderDirect(order, storeName);
        if (printed) {
          showToast(`Comanda #${order.orderNumber} impresa en impresora térmica.`);
          return;
        }
        showToast(
          'No se pudo imprimir directo en la térmica. Abriendo respaldo del navegador.',
          'error'
        );
      }
      setPrintTarget({ kind: 'order', order });
    },
    [directPrinter, storeName, showToast]
  );

  const handlePrintSummary = useCallback(
    async (summary: DailySummaryReport) => {
      if (directPrinter.connectedPrinter && directPrinter.settings.autoPrint) {
        const printed = await directPrinter.printSummaryDirect(summary);
        if (printed) {
          showToast('Consolidado de turno impreso en impresora térmica.');
          return;
        }
        showToast(
          'No se pudo imprimir directo en la térmica. Abriendo respaldo del navegador.',
          'error'
        );
      }
      setCloseModalOpen(false);
      setPrintTarget({ kind: 'summary', summary });
    },
    [directPrinter, showToast]
  );

  const handleDirectPrintFromModal = useCallback(
    async (target: PrintTarget) => {
      const printed =
        target.kind === 'order'
          ? await directPrinter.printOrderDirect(target.order, storeName)
          : await directPrinter.printSummaryDirect(target.summary);

      if (printed) {
        showToast(
          target.kind === 'order'
            ? `Comanda #${target.order.orderNumber} enviada a impresora térmica.`
            : 'Consolidado enviado a impresora térmica.'
        );
        setPrintTarget(null);
      } else {
        showToast(
          'Error al imprimir directo. Puedes usar "Navegador" como respaldo.',
          'error'
        );
      }
    },
    [directPrinter, storeName, showToast]
  );

  const summaryReport: DailySummaryReport = useMemo(
    () =>
      buildDailySummaryReport(
        orders,
        rappiInvoices,
        storeName,
        serviceDate || getTodayServiceDate(),
        currentOrderNumber
      ),
    [orders, rappiInvoices, storeName, serviceDate, currentOrderNumber]
  );

  const handleSubmitOrder = async (shouldPrint: boolean) => {
    if (!uid || cart.items.length === 0 || submittingOrderRef.current) return;
    submittingOrderRef.current = true;
    setSubmittingOrder(true);
    try {
      const createdOrder = await createDailyOrderAtomic({
        ownerId: uid,
        storeName,
        customerOrTable: cart.customerOrTable,
        orderType: cart.orderType,
        paymentMethod: cart.paymentMethod,
        paymentSplit: cart.paymentSplit,
        deliveryAddress: cart.deliveryAddress,
        deliveryPhone: cart.deliveryPhone,
        deliveryFee: cart.deliveryFee,
        cashReceived: cart.cashReceived > 0 ? cart.cashReceived : undefined,
        items: cart.items,
        notes: cart.notes,
      });
      cart.clearCart();
      if (shouldPrint) {
        if (directPrinter.connectedPrinter && directPrinter.settings.autoPrint) {
          const printed = await directPrinter.printOrderDirect(createdOrder, storeName);
          if (printed) {
            showToast(`Pedido #${createdOrder.orderNumber} enviado e impreso en térmica.`);
          } else {
            showToast(
              `Pedido #${createdOrder.orderNumber} guardado. Error en térmica, usando respaldo.`,
              'error'
            );
            setPrintTarget({ kind: 'order', order: createdOrder });
          }
        } else {
          showToast(`Pedido #${createdOrder.orderNumber} enviado a cocina.`);
          setPrintTarget({ kind: 'order', order: createdOrder });
        }
      } else {
        showToast(`Pedido #${createdOrder.orderNumber} enviado a cocina.`);
      }
    } catch {
      showToast('No se pudo guardar el pedido. Verifica tu conexión.', 'error');
    } finally {
      submittingOrderRef.current = false;
      setSubmittingOrder(false);
    }
  };

  const handleSeedSampleMenu = async () => {
    if (!uid) return;
    setSeedingMenu(true);
    try {
      const count = await seedSampleColombianMenu(uid);
      showToast(`Se cargaron ${count} productos de ejemplo en COP.`);
    } catch {
      showToast('No se pudo cargar el menú de ejemplo.', 'error');
    } finally {
      setSeedingMenu(false);
    }
  };

  const handleCreateMenuItem = async (draft: MenuItemDraft) => {
    if (!uid) return;
    try {
      await createMenuItem(uid, draft);
      showToast(`"${draft.name}" agregado al menú.`);
    } catch {
      showToast('Error al guardar el producto.', 'error');
      throw new Error('createMenuItem failed');
    }
  };

  const handleUpdateMenuItem = async (itemId: string, draft: MenuItemDraft) => {
    try {
      await updateMenuItem(itemId, draft);
      showToast(`"${draft.name}" actualizado.`);
    } catch {
      showToast('Error al actualizar el producto.', 'error');
      throw new Error('updateMenuItem failed');
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      await toggleMenuItemAvailability(item.id, !item.available);
      showToast(
        !item.available
          ? `"${item.name}" marcado como disponible.`
          : `"${item.name}" marcado como agotado.`
      );
    } catch {
      showToast('No se pudo cambiar la disponibilidad.', 'error');
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    try {
      await deleteMenuItem(itemId);
      showToast('Producto eliminado del menú.');
    } catch {
      showToast('No se pudo eliminar el producto.', 'error');
    }
  };

  const handleAdvanceStatus = async (order: DailyOrder) => {
    try {
      await advanceOrderStatus(order.id, order.status);
    } catch {
      showToast('No se pudo actualizar el estado del pedido.', 'error');
    }
  };

  const handleChangeOrderPaymentMethod = async (orderId: string, method: BasePaymentMethod) => {
    try {
      await updateOrderPaymentMethod(orderId, method);
      showToast(`Pago actualizado a ${PAYMENT_METHOD_LABEL[method]}.`);
    } catch {
      showToast('No se pudo cambiar el medio de pago.', 'error');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteDailyOrder(orderId);
      showToast('Pedido anulado correctamente.');
    } catch {
      showToast('No se pudo anular el pedido.', 'error');
    }
  };

  const handleAddRappiInvoice = async (product: string, amount: number) => {
    try {
      await addRappiInvoice(uid, product, amount);
      showToast(`Factura Rappi "${product}" sumada al consolidado.`);
    } catch {
      showToast('No se pudo registrar la factura Rappi.', 'error');
    }
  };

  const handleDeleteRappiInvoice = async (invoiceId: string) => {
    try {
      await deleteRappiInvoice(invoiceId);
      showToast('Factura Rappi eliminada.');
    } catch {
      showToast('No se pudo eliminar la factura Rappi.', 'error');
    }
  };

  const handleSaveStoreName = async (nextName: string) => {
    if (!uid) return;
    try {
      await updateStoreName(uid, nextName);
      showToast('Nombre del local actualizado para tus comandas.');
    } catch {
      showToast('No se pudo guardar el nombre del local.', 'error');
    }
  };

  const handleConfirmCloseService = async () => {
    if (!uid) return;
    setClosingService(true);
    try {
      const { deletedOrders, deletedRappi } = await closeDailyService(uid, storeName);
      setCloseModalOpen(false);
      const totalDeleted = deletedOrders + deletedRappi;
      showToast(
        totalDeleted > 0
          ? `Servicio cerrado: ${deletedOrders} pedidos y ${deletedRappi} facturas Rappi borrados. Próximo pedido #1.`
          : 'Servicio cerrado. Consecutivo listo en #1.'
      );
    } catch {
      showToast('Error al cerrar servicio. Intenta nuevamente.', 'error');
    } finally {
      setClosingService(false);
    }
  };

  const syncError = menuError || ordersError;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827]">
      <TopNav
        activeView={activeView}
        printerConnected={Boolean(directPrinter.connectedPrinter)}
        onSelectView={setActiveView}
        onOpenPrinterSettings={() => setPrinterModalOpen(true)}
        onOpenCloseService={() => setCloseModalOpen(true)}
      />

      <PWAInstallButton variant="banner" />

      {syncError && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            Problema de sincronización con Firebase. Revisa tu conexión a internet e intenta
            recargar la página.
          </div>
        </div>
      )}

      <main>
        {activeView === 'pos' && (
          <OrderPosView
            storeName={storeName}
            nextOrderNumber={nextOrderNumber}
            menuItems={menuItems}
            categories={categories}
            menuLoading={menuLoading}
            cartItems={cart.items}
            cartItemCount={cart.itemCount}
            itemsSubtotal={cart.itemsSubtotal}
            effectiveDeliveryFee={cart.effectiveDeliveryFee}
            cartTotal={cart.total}
            quantityByMenuId={cart.quantityByMenuId}
            customerOrTable={cart.customerOrTable}
            onChangeCustomerOrTable={cart.setCustomerOrTable}
            orderType={cart.orderType}
            onChangeOrderType={cart.setOrderType}
            deliveryAddress={cart.deliveryAddress}
            onChangeDeliveryAddress={cart.setDeliveryAddress}
            deliveryPhone={cart.deliveryPhone}
            onChangeDeliveryPhone={cart.setDeliveryPhone}
            deliveryFee={cart.deliveryFee}
            onChangeDeliveryFee={cart.setDeliveryFee}
            paymentMethod={cart.paymentMethod}
            onChangePaymentMethod={cart.setPaymentMethod}
            splitPrimaryMethod={cart.splitPrimaryMethod}
            onChangeSplitPrimaryMethod={cart.setSplitPrimaryMethod}
            splitSecondaryMethod={cart.splitSecondaryMethod}
            onChangeSplitSecondaryMethod={cart.setSplitSecondaryMethod}
            splitPrimaryAmount={cart.splitPrimaryAmount}
            onChangeSplitPrimaryAmount={cart.setSplitPrimaryAmount}
            paymentSplit={cart.paymentSplit}
            cashDue={cart.cashDue}
            cashReceived={cart.cashReceived}
            onChangeCashReceived={cart.setCashReceived}
            notes={cart.notes}
            onChangeNotes={cart.setNotes}
            submittingOrder={submittingOrder}
            seedingMenu={seedingMenu}
            onAddItem={cart.addItem}
            onUpdateQuantity={cart.updateQuantity}
            onUpdateItemNote={cart.updateItemNote}
            onRemoveItem={cart.removeItem}
            onClearCart={cart.clearCart}
            onSubmitOrder={handleSubmitOrder}
            onSeedSampleMenu={handleSeedSampleMenu}
            onGoToMenu={() => setActiveView('menu')}
          />
        )}

        {activeView === 'orders' && (
          <DailyOrdersView
            orders={orders}
            stats={stats}
            nextOrderNumber={nextOrderNumber}
            loading={ordersLoading}
            onAdvanceStatus={handleAdvanceStatus}
            onChangePaymentMethod={handleChangeOrderPaymentMethod}
            onDeleteOrder={handleDeleteOrder}
            onPrintOrder={(order) => void handlePrintOrder(order)}
            onOpenCloseService={() => setCloseModalOpen(true)}
            onGoToPos={() => setActiveView('pos')}
          />
        )}

        {activeView === 'menu' && (
          <MenuManagerView
            storeName={storeName}
            menuItems={menuItems}
            categories={categories}
            loading={menuLoading}
            seedingMenu={seedingMenu}
            printerConnected={Boolean(directPrinter.connectedPrinter)}
            onCreateItem={handleCreateMenuItem}
            onUpdateItem={handleUpdateMenuItem}
            onToggleAvailability={handleToggleAvailability}
            onDeleteItem={handleDeleteMenuItem}
            onSeedSampleMenu={handleSeedSampleMenu}
            onSaveStoreName={handleSaveStoreName}
            onOpenPrinterSettings={() => setPrinterModalOpen(true)}
          />
        )}
      </main>

      <MobileBottomNav
        activeView={activeView}
        pendingOrdersCount={stats.activeKitchenCount}
        onSelectView={setActiveView}
      />

      <CloseServiceModal
        open={closeModalOpen}
        summary={summaryReport}
        closing={closingService}
        onClose={() => setCloseModalOpen(false)}
        onAddRappiInvoice={handleAddRappiInvoice}
        onDeleteRappiInvoice={handleDeleteRappiInvoice}
        onPrintSummary={(summary) => void handlePrintSummary(summary)}
        onDownloadCSV={(summary) => {
          downloadShiftSummaryCSV(summary);
          showToast('Consolidado descargado en formato CSV.');
        }}
        onConfirmCloseService={handleConfirmCloseService}
      />

      <PrintComandaModal
        target={printTarget}
        storeName={storeName}
        defaultPaperWidth={directPrinter.settings.paperWidth}
        directPrinterConnected={Boolean(directPrinter.connectedPrinter)}
        directPrinting={directPrinter.printing}
        onDirectPrint={handleDirectPrintFromModal}
        onOpenPrinterSettings={() => setPrinterModalOpen(true)}
        onClose={() => setPrintTarget(null)}
      />

      <PrinterSettingsModal
        open={printerModalOpen}
        storeName={storeName}
        printer={directPrinter}
        onClose={() => setPrinterModalOpen(false)}
        onToast={showToast}
      />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg transition-all ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white'
              : 'bg-neutral-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PosApplication />
    </ErrorBoundary>
  );
}
