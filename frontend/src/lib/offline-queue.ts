/**
 * Offline Queue Manager
 * 
 * Manages order queuing when offline using IndexedDB.
 * Automatically syncs pending orders when connection is restored.
 */

'use client';

interface OfflineOrder {
    id: string;
    payload: any;
    createdAt: Date;
    status: 'pending' | 'syncing' | 'synced' | 'failed';
    retryCount: number;
    lastError?: string;
}

class OfflineQueueManager {
    private dbName = 'wholedropp-offline';
    private storeName = 'orders';
    private db: IDBDatabase | null = null;

    async init(): Promise<void> {
        if (typeof window === 'undefined' || !('indexedDB' in window)) {
            console.warn('IndexedDB not supported');
            return;
        }

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;

                if (!db.objectStoreNames.contains(this.storeName)) {
                    const store = db.createObjectStore(this.storeName, { keyPath: 'id' });
                    store.createIndex('status', 'status', { unique: false });
                    store.createIndex('createdAt', 'createdAt', { unique: false });
                }
            };
        });
    }

    async queueOrder(payload: any): Promise<string> {
        if (!this.db) await this.init();

        const order: OfflineOrder = {
            id: crypto.randomUUID(),
            payload: {
                ...payload,
                clientOrderId: crypto.randomUUID(), // Add client order ID for idempotency
            },
            createdAt: new Date(),
            status: 'pending',
            retryCount: 0,
        };

        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.add(order);

            request.onsuccess = () => {
                // Trigger background sync after queuing
                this.registerBackgroundSync();
                resolve(order.id);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async registerBackgroundSync(): Promise<void> {
        if (!('serviceWorker' in navigator) || !('sync' in ServiceWorkerRegistration.prototype)) {
            console.warn('Background Sync not supported');
            return;
        }

        try {
            const registration = await navigator.serviceWorker.ready;

            // Send message to service worker to register sync
            const messageChannel = new MessageChannel();

            return new Promise((resolve, reject) => {
                messageChannel.port1.onmessage = (event) => {
                    if (event.data.success) {
                        console.log('Background sync registered successfully');
                        resolve();
                    } else {
                        console.error('Background sync registration failed:', event.data.error);
                        reject(new Error(event.data.error));
                    }
                };

                registration.active?.postMessage(
                    { type: 'QUEUE_ORDER' },
                    [messageChannel.port2]
                );
            });
        } catch (error) {
            console.error('Failed to register background sync:', error);
        }
    }

    async getPendingOrders(): Promise<OfflineOrder[]> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const index = store.index('status');
            const request = index.getAll('pending');

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async updateOrderStatus(
        id: string,
        status: OfflineOrder['status'],
        error?: string
    ): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const getRequest = store.get(id);

            getRequest.onsuccess = () => {
                const order = getRequest.result as OfflineOrder;
                if (!order) {
                    reject(new Error('Order not found'));
                    return;
                }

                order.status = status;
                if (error) order.lastError = error;
                if (status === 'syncing') order.retryCount++;

                const updateRequest = store.put(order);
                updateRequest.onsuccess = () => resolve();
                updateRequest.onerror = () => reject(updateRequest.error);
            };

            getRequest.onerror = () => reject(getRequest.error);
        });
    }

    async deleteOrder(id: string): Promise<void> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async syncPendingOrders(apiClient: any): Promise<{ success: number; failed: number }> {
        const pending = await this.getPendingOrders();

        if (pending.length === 0) {
            return { success: 0, failed: 0 };
        }

        // Filter out orders that have exceeded max retries
        const ordersToSync = pending.filter(order => order.retryCount < 3);
        const maxRetriesExceeded = pending.filter(order => order.retryCount >= 3);

        // Mark max retry orders as failed
        for (const order of maxRetriesExceeded) {
            await this.updateOrderStatus(order.id, 'failed', 'Max retries exceeded');
        }

        if (ordersToSync.length === 0) {
            return { success: 0, failed: maxRetriesExceeded.length };
        }

        try {
            // Mark all as syncing
            for (const order of ordersToSync) {
                await this.updateOrderStatus(order.id, 'syncing');
            }

            // Call batch sync endpoint
            const response = await fetch('/api/orders/sync', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiClient.token || ''}`,
                },
                body: JSON.stringify({
                    orders: ordersToSync.map(order => order.payload)
                }),
            });

            if (!response.ok) {
                throw new Error(`Sync failed: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();

            // Update synced orders
            for (const syncedOrder of result.synced) {
                const order = ordersToSync.find(o => o.payload.clientOrderId === syncedOrder.clientOrderId);
                if (order) {
                    await this.updateOrderStatus(order.id, 'synced');
                    // Delete synced orders after 1 minute
                    setTimeout(() => this.deleteOrder(order.id), 60000);
                }
            }

            // Update failed orders
            for (const failedOrder of result.failed) {
                const order = ordersToSync.find(o => o.payload.clientOrderId === failedOrder.clientOrderId);
                if (order) {
                    // If duplicate, mark as synced (order already exists)
                    if (failedOrder.status === 'duplicate') {
                        await this.updateOrderStatus(order.id, 'synced');
                        setTimeout(() => this.deleteOrder(order.id), 60000);
                    } else {
                        await this.updateOrderStatus(order.id, 'pending', failedOrder.error);
                    }
                }
            }

            return {
                success: result.synced.length,
                failed: result.failed.filter((f: any) => f.status !== 'duplicate').length + maxRetriesExceeded.length
            };

        } catch (error: any) {
            // Revert all to pending on network error
            for (const order of ordersToSync) {
                await this.updateOrderStatus(order.id, 'pending', error.message);
            }

            return {
                success: 0,
                failed: ordersToSync.length + maxRetriesExceeded.length
            };
        }
    }

    async getQueueStats(): Promise<{ pending: number; synced: number; failed: number }> {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.getAll();

            request.onsuccess = () => {
                const orders = request.result as OfflineOrder[];
                const stats = {
                    pending: orders.filter(o => o.status === 'pending').length,
                    synced: orders.filter(o => o.status === 'synced').length,
                    failed: orders.filter(o => o.status === 'failed').length,
                };
                resolve(stats);
            };

            request.onerror = () => reject(request.error);
        });
    }
}

// Singleton instance
export const offlineQueue = new OfflineQueueManager();
