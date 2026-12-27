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

export async function deletePlotCascade(plotId) {
  const db = await openDB();
  const tx = db.transaction([STORES.plots, STORES.tasks, STORES.transactions], 'readwrite');
  const plotStore = tx.objectStore(STORES.plots);
  const taskStore = tx.objectStore(STORES.tasks);
  const txStore = tx.objectStore(STORES.transactions);

  await reqToPromise(plotStore.delete(plotId));

  // Remove linked tasks
  const tasks = await reqToPromise(taskStore.getAll());
  for (const t of tasks) {
    if (t.plot_id === plotId) {
      await reqToPromise(taskStore.delete(t.id));
    }
  }

  // Unlink transactions instead of deleting financial history
  const transactions = await reqToPromise(txStore.getAll());
  const now = nowISO();
  for (const entry of transactions) {
    if (entry.plot_id === plotId) {
      await reqToPromise(txStore.put({ ...entry, plot_id: '', updated_at: now }));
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
  await reqToPromise(metaStore.put({ key: 'seeded', value: true, updated_at: now }));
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

export async function seedDemoData({ force = false } = {}) {
  const alreadySeeded = await getMeta('seeded');
  if (alreadySeeded && !force) return false;

  const existingPlots = await getAll(STORES.plots);
  if (existingPlots.length > 0 && !force) {
    await setMeta('seeded', true);
    return false;
  }

  const now = nowISO();
  const seasonMonsoonId = generateId();
  const seasonWinterId = generateId();

  const plotSouthId = generateId();
  const plotNorthId = generateId();
  const plotPondId = generateId();

  const seasons = [
    {
      id: seasonMonsoonId,
      name: '၂၀၂၆ မိုးရာသီ',
      start_date: localDateOffsetISO(-75),
      end_date: localDateOffsetISO(45),
      is_active: true,
      created_at: now,
      updated_at: now
    },
    {
      id: seasonWinterId,
      name: '၂၀၂၅-၂၆ ဆောင်းရာသီ',
      start_date: localDateOffsetISO(-200),
      end_date: localDateOffsetISO(-80),
      is_active: false,
      created_at: now,
      updated_at: now
    }
  ];

  const plots = [
    {
      id: plotSouthId,
      name: 'တောင်ဘက်ကွင်း',
      area_acres: 3.5,
      crop: 'စပါး (ပေါ်ဆန်းမွှေး)',
      planting_date: localDateOffsetISO(-52),
      soil_note: 'ရေသွင်းရေထုတ် ကောင်းမွန်သော လယ်မြေ',
      created_at: now,
      updated_at: now
    },
    {
      id: plotNorthId,
      name: 'မြောက်ဘက်ကွင်း',
      area_acres: 2.0,
      crop: 'မတ်ပဲ',
      planting_date: localDateOffsetISO(-35),
      soil_note: 'နုန်းမြေ၊ အစိုဓာတ်ထိန်းအားကောင်း',
      created_at: now,
      updated_at: now
    },
    {
      id: plotPondId,
      name: 'ရေကန်နားကွင်း',
      area_acres: 1.5,
      crop: 'နှမ်းနက်',
      planting_date: localDateOffsetISO(-28),
      soil_note: 'ယာမြေ၊ ရေမဝပ်စေရန် ဂရုပြုရန်',
      created_at: now,
      updated_at: now
    }
  ];

  const transactions = [
    // Current Monsoon season income
    {
      id: generateId(),
      type: 'income',
      category: 'crop_sales',
      amount: 1950000,
      date: localDateOffsetISO(-6),
      plot_id: plotSouthId,
      season_id: seasonMonsoonId,
      note: 'ပေါ်ဆန်းမွှေးစပါး ၆၅ တင်း ရောင်းချခြင်း (ပွဲစားရုံ)',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'income',
      category: 'crop_sales',
      amount: 720000,
      date: localDateOffsetISO(-2),
      plot_id: plotNorthId,
      season_id: seasonMonsoonId,
      note: 'မတ်ပဲ ၁၂ တင်း လက်လီရောင်းရငွေ',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'income',
      category: 'other_income',
      amount: 150000,
      date: localDateOffsetISO(-11),
      plot_id: '',
      season_id: seasonMonsoonId,
      note: 'ကောက်ရိုးထုံး ရောင်းရငွေ',
      created_at: now,
      updated_at: now
    },
    // Current Monsoon season expenses
    {
      id: generateId(),
      type: 'expense',
      category: 'seeds',
      amount: 210000,
      date: localDateOffsetISO(-52),
      plot_id: plotSouthId,
      season_id: seasonMonsoonId,
      note: 'ပေါ်ဆန်းမွှေး မျိုးစပါး ၇ တင်း ဝယ်ယူ',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'equipment',
      amount: 180000,
      date: localDateOffsetISO(-48),
      plot_id: plotSouthId,
      season_id: seasonMonsoonId,
      note: 'ထွန်စက်ငှားရမ်းခ (၃.၅ ဧက)',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'fertilizer',
      amount: 340000,
      date: localDateOffsetISO(-30),
      plot_id: plotSouthId,
      season_id: seasonMonsoonId,
      note: 'ယူရီးယားနှင့် ကွန်ပေါင်းမြေဩဇာ ၄ အိတ်',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'labor',
      amount: 260000,
      date: localDateOffsetISO(-22),
      plot_id: plotNorthId,
      season_id: seasonMonsoonId,
      note: 'ကောက်စိုက်နှင့် ပေါင်းနှုတ်လုပ်သားခ',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'pesticides',
      amount: 95000,
      date: localDateOffsetISO(-14),
      plot_id: plotPondId,
      season_id: seasonMonsoonId,
      note: 'ပိုးသတ်ဆေးနှင့် မှိုသတ်ဆေး ဝယ်ယူ',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'other',
      amount: 65000,
      date: localDateOffsetISO(-4),
      plot_id: plotSouthId,
      season_id: seasonMonsoonId,
      note: 'ရေစုပ်စက် ဒီဇယ်ဆီဖိုးနှင့် သယ်ယူခ',
      created_at: now,
      updated_at: now
    },
    // Previous Winter season records
    {
      id: generateId(),
      type: 'income',
      category: 'crop_sales',
      amount: 1450000,
      date: localDateOffsetISO(-92),
      plot_id: plotNorthId,
      season_id: seasonWinterId,
      note: 'ဆောင်းမတ်ပဲ ရိတ်သိမ်းရောင်းရငွေ',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'seeds',
      amount: 140000,
      date: localDateOffsetISO(-170),
      plot_id: plotNorthId,
      season_id: seasonWinterId,
      note: 'ဆောင်းမတ်ပဲ မျိုးစေ့ဖိုး',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      type: 'expense',
      category: 'labor',
      amount: 210000,
      date: localDateOffsetISO(-105),
      plot_id: plotNorthId,
      season_id: seasonWinterId,
      note: 'ရိတ်သိမ်းချွေလှေ့ လုပ်သားခ',
      created_at: now,
      updated_at: now
    }
  ];

  const tasks = [
    {
      id: generateId(),
      plot_id: plotSouthId,
      stage: 'spraying',
      title: 'ပိုးသတ်ဆေးနှင့် အားဆေးဖျန်းရန်',
      due_date: localDateOffsetISO(-2),
      note: 'မနက်စောစော လေငြိမ်ချိန် ဖျန်းရန်',
      completed: false,
      completed_at: null,
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      plot_id: plotNorthId,
      stage: 'fertilizing',
      title: 'ပုလဲမြေဩဇာ ဒုတိယအကြိမ်ကျွေးရန်',
      due_date: localDateOffsetISO(0),
      note: 'တစ်ဧကလျှင် တစ်အိတ်နှုန်း ကျွေးမည်',
      completed: false,
      completed_at: null,
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      plot_id: plotPondId,
      stage: 'spraying',
      title: 'နှမ်းပွင့်ချိန် မှိုသတ်ဆေးဖျန်းရန်',
      due_date: localDateOffsetISO(2),
      note: 'ရေကန်ဘက်မှ စတင်ဖျန်းရန်',
      completed: false,
      completed_at: null,
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      plot_id: plotSouthId,
      stage: 'harvesting',
      title: 'ပေါ်ဆန်းမွှေး ရိတ်သိမ်းစက် ကြိုချိတ်ရန်',
      due_date: localDateOffsetISO(5),
      note: 'တောင်ဘက်ကွင်း အနှံများ ရင့်မှည့်မှု စစ်ဆေးပြီး ရိတ်သိမ်းရန်',
      completed: false,
      completed_at: null,
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      plot_id: plotPondId,
      stage: 'land_prep',
      title: 'နောက်သီးနှံအတွက် မြေပြင်ရန် စီစဉ်',
      due_date: localDateOffsetISO(14),
      note: 'ထွန်စက်ဆရာနှင့် ကြိုတင်ညှိနှိုင်းရန်',
      completed: false,
      completed_at: null,
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      plot_id: plotSouthId,
      stage: 'sowing',
      title: 'ပေါ်ဆန်းမွှေး မျိုးစေ့ကြဲပြီး',
      due_date: localDateOffsetISO(-18),
      note: 'မျိုးညှောင့်ပေါက်နှုန်း ကောင်းမွန်',
      completed: true,
      completed_at: localDateOffsetISO(-18),
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      plot_id: plotNorthId,
      stage: 'land_prep',
      title: 'မြောက်ဘက်ကွင်း ထွန်ယက်ပြုပြင်ပြီး',
      due_date: localDateOffsetISO(-25),
      note: 'မြေညှိပြီး ရေမြောင်းဖော်ပြီး',
      completed: true,
      completed_at: localDateOffsetISO(-25),
      created_at: now,
      updated_at: now
    }
  ];

  const itemPaddyId = generateId();
  const itemBeanId = generateId();
  const itemUreaId = generateId();
  const itemPesticideId = generateId();
  const itemSesameId = generateId();

  const inventory_items = [
    {
      id: itemPaddyId,
      name: 'ပေါ်ဆန်းမွှေး စပါး',
      item_type: 'crop',
      unit: 'baskets',
      current_stock: 120,
      min_alert: 30,
      note: 'အခြောက်ခံပြီး ဂိုဒေါင်အတွင်း သိမ်းထားသည်',
      created_at: now,
      updated_at: now
    },
    {
      id: itemBeanId,
      name: 'မတ်ပဲ',
      item_type: 'crop',
      unit: 'baskets',
      current_stock: 45,
      min_alert: 15,
      note: 'အရည်အသွေးကောင်း ရောင်းရန်အဆင်သင့်',
      created_at: now,
      updated_at: now
    },
    {
      id: itemUreaId,
      name: 'ယူရီးယား မြေဩဇာ',
      item_type: 'supply',
      unit: 'bags',
      current_stock: 18,
      min_alert: 5,
      note: '၅၀ ကီလို အိတ်များ',
      created_at: now,
      updated_at: now
    },
    {
      id: itemPesticideId,
      name: 'ပိုးသတ်ဆေး',
      item_type: 'supply',
      unit: 'viss',
      current_stock: 6,
      min_alert: 2,
      note: 'ကလေးများ လက်လှမ်းမမီသောနေရာတွင် ထားရန်',
      created_at: now,
      updated_at: now
    },
    {
      id: itemSesameId,
      name: 'နှမ်းနက်',
      item_type: 'crop',
      unit: 'viss',
      current_stock: 85,
      min_alert: 20,
      note: 'ဆီကြိတ်ရန်နှင့် ရောင်းရန်',
      created_at: now,
      updated_at: now
    }
  ];

  const inventory_logs = [
    {
      id: generateId(),
      item_id: itemPaddyId,
      direction: 'in',
      quantity: 185,
      balance_after: 185,
      date: localDateOffsetISO(-15),
      plot_id: plotSouthId,
      note: 'တောင်ဘက်ကွင်း ရိတ်သိမ်းအဝင်',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemPaddyId,
      direction: 'out',
      quantity: 65,
      balance_after: 120,
      date: localDateOffsetISO(-6),
      plot_id: plotSouthId,
      note: 'ပွဲစားရုံသို့ ရောင်းချထွက်',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemBeanId,
      direction: 'in',
      quantity: 57,
      balance_after: 57,
      date: localDateOffsetISO(-10),
      plot_id: plotNorthId,
      note: 'မတ်ပဲ သိမ်းဆည်းအဝင်',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemBeanId,
      direction: 'out',
      quantity: 12,
      balance_after: 45,
      date: localDateOffsetISO(-2),
      plot_id: plotNorthId,
      note: 'လက်လီရောင်းချထွက်',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemUreaId,
      direction: 'in',
      quantity: 22,
      balance_after: 22,
      date: localDateOffsetISO(-34),
      plot_id: '',
      note: 'ဆိုင်မှ ဝယ်ယူဖြည့်တင်း',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemUreaId,
      direction: 'out',
      quantity: 4,
      balance_after: 18,
      date: localDateOffsetISO(-30),
      plot_id: plotSouthId,
      note: 'တောင်ဘက်ကွင်း အသုံးပြု',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemPesticideId,
      direction: 'in',
      quantity: 8,
      balance_after: 8,
      date: localDateOffsetISO(-16),
      plot_id: '',
      note: 'ဝယ်ယူအဝင်',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemPesticideId,
      direction: 'out',
      quantity: 2,
      balance_after: 6,
      date: localDateOffsetISO(-12),
      plot_id: plotPondId,
      note: 'ရေကန်နားကွင်း ဖျန်းဆေး',
      created_at: now,
      updated_at: now
    },
    {
      id: generateId(),
      item_id: itemSesameId,
      direction: 'in',
      quantity: 85,
      balance_after: 85,
      date: localDateOffsetISO(-9),
      plot_id: plotPondId,
      note: 'နှမ်းနက် အခြောက်ခံ သိုလှောင်',
      created_at: now,
      updated_at: now
    }
  ];

  const db = await openDB();
  const tx = db.transaction([...DATA_STORES, STORES.meta], 'readwrite');

  for (const storeName of DATA_STORES) {
    await reqToPromise(tx.objectStore(storeName).clear());
  }

  for (const row of seasons) await reqToPromise(tx.objectStore(STORES.seasons).put(row));
  for (const row of plots) await reqToPromise(tx.objectStore(STORES.plots).put(row));
  for (const row of transactions) await reqToPromise(tx.objectStore(STORES.transactions).put(row));
  for (const row of tasks) await reqToPromise(tx.objectStore(STORES.tasks).put(row));
  for (const row of inventory_items) await reqToPromise(tx.objectStore(STORES.inventory_items).put(row));
  for (const row of inventory_logs) await reqToPromise(tx.objectStore(STORES.inventory_logs).put(row));
  await reqToPromise(tx.objectStore(STORES.meta).put({ key: 'seeded', value: true, updated_at: now }));

  await txComplete(tx);
  return true;
}
