# Security Specification — Comanda Fácil (Local Direct Access Mode)

## 1. Data Invariants
1. **Single-Store Scope (User-Requested Direct Local Access)**: Per explicit user request for internal restaurant usage without account sign-in, all `menuItems`, `serviceCounters`, `dailyOrders`, and `dailyRappiOrders` documents are strictly scoped to `ownerId == 'local_principal'` and `serviceCounters/local_principal`. Unmatched collections remain default-denied.
2. **Atomic Consecutive Order Numbering**: Creating `dailyOrders/{orderId}` requires `existsAfter(/databases/$(database)/documents/serviceCounters/local_principal)` with `currentOrderNumber == incoming().orderNumber`.
3. **Immutable Audit & Identity Fields**: `ownerId` and `createdAt` are immutable on `menuItems`, `dailyOrders`, and `dailyRappiOrders`; `orderNumber` and `serviceDate` are immutable on `dailyOrders`.
4. **Server Timestamp Enforcement**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Sequential State Machine & Terminal Locking**: `dailyOrders.status` starts at `'pendiente'`, advances strictly step-by-step (`pendiente -> preparando -> listo -> entregado`), and locks at `'entregado'`.
6. **Delivery, Split Payment & Rappi Invariants**: `dailyOrders` validates optional `deliveryAddress`, `deliveryPhone`, `deliveryFee`, `cashReceived`, and `paymentSplit` (when `paymentMethod == 'mixto'`, two distinct base payment methods summing to `total`). `dailyRappiOrders` validates bounded `productName` and `amount` (`1..50000000`) and allows create/delete during active shift closure.
7. **Volumetric & Key Bounds**: All IDs, strings, numbers, and bounded `items` arrays (`1..30`) enforce strict size caps and `hasAll` / `hasOnly` allowlists.
