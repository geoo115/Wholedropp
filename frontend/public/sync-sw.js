// Background Sync Worker for Offline Order Synchronization
// This file is imported by the main service worker

const SYNC_TAG = 'order-sync';
const DB_NAME = 'wholedropp-offline';
const STORE_NAME = 'orders';

// Listen for sync events
self.addEventListener('sync', (event) => {
    console.log('[Background Sync] Sync event triggered:', event.tag);

    if (event.tag === SYNC_TAG) {
        event.waitUntil(syncOfflineOrders());
    }
});

// Listen for messages from the app
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'QUEUE_ORDER') {
        console.log('[Background Sync] Order queued, registering sync');

        // Register background sync
        if ('sync' in self.registration) {
            self.registration.sync.register(SYNC_TAG)
                .then(() => {
                    console.log('[Background Sync] Sync registered successfully');
                    // Notify the client
                    event.ports[0]?.postMessage({ success: true });
                })
                .catch((error) => {
                    console.error('[Background Sync] Sync registration failed:', error);
                    event.ports[0]?.postMessage({ success: false, error: error.message });
                });
        } else {
            console.warn('[Background Sync] Background Sync API not supported');
            event.ports[0]?.postMessage({ success: false, error: 'Background Sync not supported' });
        }
    }
});

// Sync offline orders with the backend
async function syncOfflineOrders() {
    console.log('[Background Sync] Starting offline order sync');

    try {
        // Open IndexedDB
        const db = await openDatabase();
        const pendingOrders = await getPendingOrders(db);

        if (pendingOrders.length === 0) {
            console.log('[Background Sync] No pending orders to sync');
            return;
        }

        console.log(`[Background Sync] Found ${pendingOrders.length} pending orders`);

        // Get auth token from cookies or localStorage
        const token = await getAuthToken();
        if (!token) {
            console.error('[Background Sync] No auth token found, cannot sync');
            throw new Error('Authentication required');
        }

        // Prepare sync request
        const syncPayload = {
            orders: pendingOrders.map(order => order.payload)
        };

        // Call sync endpoint
        const response = await fetch('/api/orders/sync', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(syncPayload)
        });

        if (!response.ok) {
            throw new Error(`Sync failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        console.log('[Background Sync] Sync result:', result);

        // Update order statuses in IndexedDB
        await updateOrderStatuses(db, result, pendingOrders);

        // Notify clients about successful sync
        await notifyClients({
            type: 'SYNC_COMPLETE',
            synced: result.synced.length,
            failed: result.failed.length
        });

        console.log('[Background Sync] Sync completed successfully');

    } catch (error) {
        console.error('[Background Sync] Sync failed:', error);

        // Notify clients about sync failure
        await notifyClients({
            type: 'SYNC_FAILED',
            error: error.message
        });

        throw error; // Re-throw to trigger retry
    }
}

// Open IndexedDB
function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                store.createIndex('status', 'status', { unique: false });
                store.createIndex('createdAt', 'createdAt', { unique: false });
            }
        };
    });
}

// Get pending orders from IndexedDB
function getPendingOrders(db) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index('status');
        const request = index.getAll('pending');

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Update order statuses after sync
async function updateOrderStatuses(db, result, pendingOrders) {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    // Update synced orders
    for (const syncedOrder of result.synced) {
        const order = pendingOrders.find(o => o.payload.clientOrderId === syncedOrder.clientOrderId);
        if (order) {
            order.status = 'synced';
            order.orderId = syncedOrder.orderId;
            store.put(order);

            // Delete synced orders after 1 minute
            setTimeout(() => {
                const deleteTransaction = db.transaction([STORE_NAME], 'readwrite');
                const deleteStore = deleteTransaction.objectStore(STORE_NAME);
                deleteStore.delete(order.id);
            }, 60000);
        }
    }

    // Update failed orders
    for (const failedOrder of result.failed) {
        const order = pendingOrders.find(o => o.payload.clientOrderId === failedOrder.clientOrderId);
        if (order) {
            order.retryCount = (order.retryCount || 0) + 1;

            // Mark as failed if max retries exceeded
            if (order.retryCount >= 3 || failedOrder.status === 'duplicate') {
                order.status = 'failed';
                order.lastError = failedOrder.error;
            }

            store.put(order);
        }
    }

    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

// Get auth token from cookies
async function getAuthToken() {
    // Try to get from cookie
    const cookies = await self.clients.matchAll()
        .then(clients => {
            if (clients.length > 0) {
                return clients[0].postMessage({ type: 'GET_AUTH_TOKEN' });
            }
            return null;
        });

    // Fallback: parse from cookie string
    const cookieString = self.registration.scope;
    const tokenMatch = document?.cookie?.match(/token=([^;]+)/);
    return tokenMatch ? tokenMatch[1] : null;
}

// Notify all clients about sync status
async function notifyClients(message) {
    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    clients.forEach(client => {
        client.postMessage(message);
    });
}

console.log('[Background Sync] Worker loaded');
