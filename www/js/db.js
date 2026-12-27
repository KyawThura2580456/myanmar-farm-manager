// Offline-first IndexedDB database wrapper for Farm Manager.
// All record IDs use crypto.randomUUID() with created_at / updated_at timestamps.

const DB_NAME = 'myanmar_farm_manager_db';
const DB_VERSION = 1;

export const STORES = {
  seasons: 'seasons',
  plots: 'plots',
  transactions: 'transactions',
  tasks: 'tasks',
  inventory_items: 'inventory_items',
  inventory_logs: 'inventory_logs',
  meta: 'meta'
};

const DATA_STORES = [
  STORES.seasons,
  STORES.plots,
  STORES.transactions,
  STORES.tasks,
  STORES.inventory_items,
  STORES.inventory_logs
];

let dbPromise = null;

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback UUID v4 for older WebViews
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function nowISO() {
  return new Date().toISOString();
}

export function localDateOffsetISO(offsetDays = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function reqToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });
}

function txComplete(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.seasons)) {
        const s = db.createObjectStore(STORES.seasons, { keyPath: 'id' });
        s.createIndex('is_active', 'is_active', { unique: false });
        s.createIndex('start_date', 'start_date', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.plots)) {
        const s = db.createObjectStore(STORES.plots, { keyPath: 'id' });
        s.createIndex('crop', 'crop', { unique: false });
        s.createIndex('created_at', 'created_at', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.transactions)) {
        const s = db.createObjectStore(STORES.transactions, { keyPath: 'id' });
        s.createIndex('type', 'type', { unique: false });
        s.createIndex('category', 'category', { unique: false });
        s.createIndex('date', 'date', { unique: false });
        s.createIndex('plot_id', 'plot_id', { unique: false });
        s.createIndex('season_id', 'season_id', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.tasks)) {
        const s = db.createObjectStore(STORES.tasks, { keyPath: 'id' });
        s.createIndex('plot_id', 'plot_id', { unique: false });
        s.createIndex('due_date', 'due_date', { unique: false });
        s.createIndex('stage', 'stage', { unique: false });
        s.createIndex('completed', 'completed', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.inventory_items)) {
        const s = db.createObjectStore(STORES.inventory_items, { keyPath: 'id' });
        s.createIndex('item_type', 'item_type', { unique: false });
        s.createIndex('unit', 'unit', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.inventory_logs)) {
        const s = db.createObjectStore(STORES.inventory_logs, { keyPath: 'id' });
        s.createIndex('item_id', 'item_id', { unique: false });
        s.createIndex('date', 'date', { unique: false });
        s.createIndex('direction', 'direction', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

export async function getAll(storeName) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  const rows = await reqToPromise(store.getAll());
  return Array.isArray(rows) ? rows : [];
}

export async function getById(storeName, id) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  return reqToPromise(tx.objectStore(storeName).get(id));
}

export async function addRecord(storeName, data) {
  const db = await openDB();
  const now = nowISO();
  const record = {
    ...data,
    id: data.id || generateId(),
    created_at: data.created_at || now,
    updated_at: now
  };
  const tx = db.transaction(storeName, 'readwrite');
  await reqToPromise(tx.objectStore(storeName).add(record));
  await txComplete(tx);
  return record;
}

export async function putRecord(storeName, data) {
  const db = await openDB();
  const now = nowISO();
  const record = {
    ...data,
    id: data.id || generateId(),
    created_at: data.created_at || now,
    updated_at: now
  };
  const tx = db.transaction(storeName, 'readwrite');
  await reqToPromise(tx.objectStore(storeName).put(record));
  await txComplete(tx);
  return record;
}

export async function updateRecord(storeName, id, patch) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  const existing = await reqToPromise(store.get(id));
  if (!existing) {
    tx.abort();
    throw new Error(`Record not found in ${storeName}: ${id}`);
  }
  const updated = {
    ...existing,
    ...patch,
    id: existing.id,
    created_at: existing.created_at,
    updated_at: nowISO()
  };
  await reqToPromise(store.put(updated));
  await txComplete(tx);
  return updated;
}

export async function deleteRecord(storeName, id) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await reqToPromise(tx.objectStore(storeName).delete(id));
  await txComplete(tx);
  return true;
}

// Delete a season, unlink it from transactions, and promote another season if active.
export async function deleteSeasonCascade(seasonId) {
  const db = await openDB();
  const tx = db.transaction([STORES.seasons, STORES.transactions], 'readwrite');
  const seasonStore = tx.objectStore(STORES.seasons);
  const txStore = tx.objectStore(STORES.transactions);

  const existing = await reqToPromise(seasonStore.get(seasonId));
  await reqToPromise(seasonStore.delete(seasonId));

  const now = nowISO();
  const transactions = await reqToPromise(txStore.getAll());
  for (const entry of transactions) {
    if (entry.season_id === seasonId) {
      await reqToPromise(txStore.put({ ...entry, season_id: '', updated_at: now }));
    }
  }

  if (existing && existing.is_active) {
    const remaining = await reqToPromise(seasonStore.getAll());
    if (remaining.length > 0 && !remaining.some((s) => s.is_active)) {
      remaining.sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
      await reqToPromise(seasonStore.put({ ...remaining[0], is_active: true, updated_at: now }));
    }
  }

  await txComplete(tx);
}

export async function deletePlotCascade(plotId) {
  const db = await openDB();
  const tx = db.transaction([STORES.plots, STORES.tasks, STORES.transactions, STORES.inventory_logs], 'readwrite');
  const plotStore = tx.objectStore(STORES.plots);
  const taskStore = tx.objectStore(STORES.tasks);
  const txStore = tx.objectStore(STORES.transactions);
  const logStore = tx.objectStore(STORES.inventory_logs);

  await reqToPromise(plotStore.delete(plotId));

  // Remove linked tasks
  const tasks = await reqToPromise(taskStore.getAll());
  for (const t of tasks) {
    if (t.plot_id === plotId) {
      await reqToPromise(taskStore.delete(t.id));
    }
  }

  // Unlink transactions and inventory logs instead of deleting financial/stock history
  const now = nowISO();
  const transactions = await reqToPromise(txStore.getAll());
  for (const entry of transactions) {
    if (entry.plot_id === plotId) {
      await reqToPromise(txStore.put({ ...entry, plot_id: '', updated_at: now }));
    }
  }

  const logs = await reqToPromise(logStore.getAll());
  for (const log of logs) {
    if (log.plot_id === plotId) {
      await reqToPromise(logStore.put({ ...log, plot_id: '', updated_at: now }));
    }
  }

  await txComplete(tx);
}

export async function getMeta(key) {
  const rec = await getById(STORES.meta, key);
  return rec ? rec.value : undefined;
}

export async function setMeta(key, value) {
  const db = await openDB();
  const tx = db.transaction(STORES.meta, 'readwrite');
  await reqToPromise(tx.objectStore(STORES.meta).put({
    key,
    value,
    updated_at: nowISO()
  }));
  await txComplete(tx);
}

// Atomically log a stock movement (in/out) and update the item's balance.
export async function recordStockMovement({ item_id, direction, quantity, date, note = '', plot_id = '' }) {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Quantity must be greater than zero');
  }
  if (direction !== 'in' && direction !== 'out') {
    throw new Error('Direction must be "in" or "out"');
  }

  const db = await openDB();
  const tx = db.transaction([STORES.inventory_items, STORES.inventory_logs], 'readwrite');
  const itemStore = tx.objectStore(STORES.inventory_items);
  const logStore = tx.objectStore(STORES.inventory_logs);

  const item = await reqToPromise(itemStore.get(item_id));
  if (!item) {
    tx.abort();
    throw new Error('Inventory item not found');
  }

  const current = Number(item.current_stock || 0);
  const nextBalance = direction === 'in' ? current + qty : current - qty;
  if (nextBalance < 0) {
    tx.abort();
    throw new Error('INSUFFICIENT_STOCK');
  }

  const now = nowISO();
  const roundedBalance = Math.round(nextBalance * 1000) / 1000;

  const log = {
    id: generateId(),
    item_id,
    direction,
    quantity: Math.round(qty * 1000) / 1000,
    balance_after: roundedBalance,
    date: date || localDateOffsetISO(0),
    note: note.trim(),
    plot_id,
    created_at: now,
    updated_at: now
  };

  const updatedItem = {
    ...item,
    current_stock: roundedBalance,
    updated_at: now
  };

  await reqToPromise(logStore.add(log));
  await reqToPromise(itemStore.put(updatedItem));
  await txComplete(tx);

  return { item: updatedItem, log };
}

// Delete an inventory item and all its movement logs atomically.
export async function deleteInventoryItemCascade(itemId) {
  const db = await openDB();
  const tx = db.transaction([STORES.inventory_items, STORES.inventory_logs], 'readwrite');
  const itemStore = tx.objectStore(STORES.inventory_items);
  const logStore = tx.objectStore(STORES.inventory_logs);

  await reqToPromise(itemStore.delete(itemId));
  const logs = await reqToPromise(logStore.getAll());
  for (const log of logs) {
    if (log.item_id === itemId) {
      await reqToPromise(logStore.delete(log.id));
    }
  }
  await txComplete(tx);
}

// Delete a single movement log and revert its effect on the item's balance.
export async function deleteStockLog(logId) {
  const db = await openDB();
  const tx = db.transaction([STORES.inventory_items, STORES.inventory_logs], 'readwrite');
  const itemStore = tx.objectStore(STORES.inventory_items);
  const logStore = tx.objectStore(STORES.inventory_logs);

  const log = await reqToPromise(logStore.get(logId));
  if (!log) {
    tx.abort();
    return false;
  }

  const item = await reqToPromise(itemStore.get(log.item_id));
  if (item) {
    const current = Number(item.current_stock || 0);
    const delta = log.direction === 'in' ? -Number(log.quantity) : Number(log.quantity);
    const nextBalance = Math.max(0, Math.round((current + delta) * 1000) / 1000);
    await reqToPromise(itemStore.put({
      ...item,
      current_stock: nextBalance,
      updated_at: nowISO()
    }));
  }

  await reqToPromise(logStore.delete(logId));
  await txComplete(tx);
  return true;
}

export async function loadAllData() {
  const [seasons, plots, transactions, tasks, inventory_items, inventory_logs] = await Promise.all([
    getAll(STORES.seasons),
    getAll(STORES.plots),
    getAll(STORES.transactions),
    getAll(STORES.tasks),
    getAll(STORES.inventory_items),
    getAll(STORES.inventory_logs)
  ]);

  seasons.sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
  plots.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  transactions.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created_at || '').localeCompare(a.created_at || ''));
  tasks.sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));
  inventory_items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  inventory_logs.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created_at || '').localeCompare(a.created_at || ''));

  return { seasons, plots, transactions, tasks, inventory_items, inventory_logs };
}

export async function exportAllData() {
  const [seasons, plots, transactions, tasks, inventory_items, inventory_logs, meta] = await Promise.all([
    getAll(STORES.seasons),
    getAll(STORES.plots),
    getAll(STORES.transactions),
    getAll(STORES.tasks),
    getAll(STORES.inventory_items),
    getAll(STORES.inventory_logs),
    getAll(STORES.meta)
  ]);

  return {
    app: 'com.myanmar.farmmanager',
    schema_version: DB_VERSION,
    exported_at: nowISO(),
    data: {
      seasons,
      plots,
      transactions,
      tasks,
      inventory_items,
      inventory_logs,
      meta
    }
  };
}

export async function importAllData(payload) {
  if (!payload || typeof payload !== 'object' || !payload.data || typeof payload.data !== 'object') {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const data = payload.data;
  for (const storeName of DATA_STORES) {
    if (data[storeName] !== undefined && !Array.isArray(data[storeName])) {
      throw new Error(`INVALID_STORE_${storeName}`);
    }
  }

  const db = await openDB();
  const tx = db.transaction([...DATA_STORES, STORES.meta], 'readwrite');
  const now = nowISO();

  for (const storeName of DATA_STORES) {
    const store = tx.objectStore(storeName);
    await reqToPromise(store.clear());
    const rows = Array.isArray(data[storeName]) ? data[storeName] : [];
    for (const raw of rows) {
      if (!raw || typeof raw !== 'object') continue;
      await reqToPromise(store.put({
        ...raw,
        id: raw.id || generateId(),
        created_at: raw.created_at || now,
        updated_at: raw.updated_at || now
      }));
    }
  }

  const metaStore = tx.objectStore(STORES.meta);
  if (Array.isArray(data.meta)) {
    for (const entry of data.meta) {
      if (entry && entry.key && entry.key !== 'seeded') {
        await reqToPromise(metaStore.put(entry));
      }
    }
  }

  await txComplete(tx);
  return {
    seasons: (data.seasons || []).length,
    plots: (data.plots || []).length,
    transactions: (data.transactions || []).length,
    tasks: (data.tasks || []).length,
    inventory_items: (data.inventory_items || []).length,
    inventory_logs: (data.inventory_logs || []).length
  };
}

export async function clearAllData() {
  const db = await openDB();
  const tx = db.transaction([...DATA_STORES, STORES.meta], 'readwrite');
  for (const storeName of DATA_STORES) {
    await reqToPromise(tx.objectStore(storeName).clear());
  }
  await reqToPromise(tx.objectStore(STORES.meta).clear());
  await txComplete(tx);
  return true;
}
