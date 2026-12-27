// Bilingual i18n module — Burmese (default Unicode) + English instant toggle.

const LANG_KEY = 'farm_manager_lang';

const DICT = {
  my: {
    app: {
      title: 'စိုက်ပျိုးရေးမှတ်တမ်း',
      subtitle: 'အော့ဖ်လိုင်းသုံး စီမံခန့်ခွဲမှုစနစ်',
      loading: 'ဒေတာများ ဖွင့်နေသည်...'
    },
    nav: {
      dashboard: 'ပင်မ',
      ledger: 'ငွေစာရင်း',
      calendar: 'ချိန်ဇယား',
      inventory: 'မြေယာ/ဂိုဒေါင်'
    },
    common: {
      add: 'အသစ်ထည့်',
      save: 'သိမ်းဆည်းမည်',
      cancel: 'မလုပ်တော့ပါ',
      edit: 'ပြင်ဆင်မည်',
      delete: 'ဖျက်မည်',
      confirm: 'အတည်ပြုမည်',
      close: 'ပိတ်မည်',
      all: 'အားလုံး',
      allSeasons: 'ရာသီအားလုံး',
      allPlots: 'ကွင်းအားလုံး',
      noPlot: 'ကွင်းမသတ်မှတ်ပါ',
      none: 'မရှိပါ',
      date: 'ရက်စွဲ',
      note: 'မှတ်ချက်',
      notePlaceholder: 'အသေးစိတ် မှတ်ချက် (ရှိလျှင်)',
      optional: '(မဖြစ်မနေမလို)',
      currency: 'ကျပ်',
      acres: 'ဧက',
      today: 'ယနေ့',
      overdue: 'ရက်လွန်',
      upcoming: 'လာမည့်ရက်',
      daysAgo: '{n} ရက်ကျော်',
      inDays: '{n} ရက်အကြာ',
      confirmDeleteTitle: 'ဖျက်ရန် အတည်ပြုပါ',
      confirmDeleteMsg: 'ဤမှတ်တမ်းကို ဖျက်လိုက်ပါက ပြန်လည်ရယူနိုင်မည် မဟုတ်ပါ။ သေချာပါသလား?',
      requiredError: 'လိုအပ်သော အချက်အလက်များကို ပြည့်စုံစွာ ဖြည့်ပါ။',
      saved: 'သိမ်းဆည်းပြီးပါပြီ',
      updated: 'ပြင်ဆင်ပြီးပါပြီ',
      deleted: 'ဖျက်ပြီးပါပြီ'
    },
    dashboard: {
      seasonSummary: 'ရာသီချုပ် ငွေစာရင်းအကျဉ်း',
      totalIncome: 'စုစုပေါင်းဝင်ငွေ',
      totalExpense: 'စုစုပေါင်းကုန်ကျစရိတ်',
      netProfit: 'အသားတင် အမြတ်',
      netLoss: 'အသားတင် အရှုံး',
      netZero: 'အသားတင် (အမြတ်/အရှုံးမရှိ)',
      quickActions: 'အမြန်စာရင်းသွင်းရန်',
      addExpense: 'ကုန်ကျစရိတ်ထည့်',
      addIncome: 'ဝင်ငွေထည့်',
      remindersTitle: 'လာမည့် ၇ ရက်နှင့် ရက်လွန် သတိပေးချက်များ',
      seeAllCalendar: 'ချိန်ဇယားအားလုံး',
      noReminders: 'လာမည့် ၇ ရက်အတွင်း ဆောင်ရွက်ရန် အရေးကြီးအလုပ် မရှိပါ။',
      recentTransactions: 'နောက်ဆုံး ငွေစာရင်းများ',
      seeAllLedger: 'ငွေစာရင်းအားလုံး',
      statsPlots: 'စိုက်ပျိုးမြေကွင်း',
      statsAcres: 'စုစုပေါင်း ဧက',
      statsLowStock: 'ဂိုဒေါင် လက်ကျန်နည်း'
    },
    ledger: {
      title: 'ကုန်ကျစရိတ်နှင့် ဝင်ငွေမှတ်တမ်း',
      addTx: 'စာရင်းအသစ်',
      editTx: 'ငွေစာရင်း ပြင်ဆင်ရန်',
      newExpense: 'ကုန်ကျစရိတ် အသစ်ထည့်ရန်',
      newIncome: 'ဝင်ငွေ အသစ်ထည့်ရန်',
      type: 'အမျိုးအစား',
      expense: 'ကုန်ကျစရိတ်',
      income: 'ဝင်ငွေ',
      category: 'ခေါင်းစဉ်',
      amount: 'ပမာဏ (ကျပ်)',
      season: 'စိုက်ပျိုးရာသီ',
      plot: 'မြေကွင်း',
      filterTitle: 'အမြတ်/အရှုံး စစ်ထုတ်ကြည့်ရန်',
      categoryBreakdown: 'ခေါင်းစဉ်အလိုက် စုစုပေါင်း (P&L)',
      transactionsList: 'နေ့စဉ် ငွေစာရင်းမှတ်တမ်း',
      noTransactions: 'ရွေးချယ်ထားသော အခြေအနေအတွက် ငွေစာရင်း မရှိသေးပါ။',
      manageSeasons: 'ရာသီစီမံရန်',
      addSeason: 'ရာသီအသစ်ထည့်',
      seasonName: 'ရာသီအမည်',
      seasonNamePlaceholder: 'ဥပမာ - ၂၀၂၆ ဆောင်းရာသီ',
      activeSeason: 'လက်ရှိရာသီ',
      setActive: 'လက်ရှိအဖြစ်သတ်မှတ်',
      categories: {
        seeds: 'မျိုးစေ့',
        fertilizer: 'မြေဩဇာ',
        pesticides: 'ပိုးသတ်ဆေး',
        labor: 'လုပ်သားခ',
        equipment: 'စက်ငှားခ',
        other: 'အခြား',
        crop_sales: 'သီးနှံရောင်းရငွေ',
        other_income: 'အခြားဝင်ငွေ'
      }
    },
    calendar: {
      title: 'စိုက်ပျိုးချိန်ဇယားနှင့် သတိပေးချက်',
      addTask: 'အလုပ်အသစ်',
      newTask: 'ချိန်ဇယားအလုပ် အသစ်ထည့်ရန်',
      editTask: 'ချိန်ဇယားအလုပ် ပြင်ဆင်ရန်',
      taskTitle: 'လုပ်ဆောင်ရမည့်အလုပ်',
      taskTitlePlaceholder: 'ဥပမာ - ယူရီးယားမြေဩဇာကျွေးရန်',
      stage: 'စိုက်ပျိုးအဆင့်',
      dueDate: 'ဆောင်ရွက်ရမည့်ရက်',
      overdueBanner: 'ရက်လွန်အလုပ် {n} ခု ရှိနေပါသည်!',
      todayBanner: 'ယနေ့ ဆောင်ရွက်ရမည့်အလုပ် {n} ခု ရှိပါသည်!',
      groupOverdue: 'ရက်လွန်',
      groupToday: 'ယနေ့',
      groupUpcoming: 'လာမည့်ရက်များ',
      groupCompleted: 'ပြီးစီး',
      markDone: 'ပြီးစီးပြီ',
      reopen: 'ပြန်ဖွင့်မည်',
      noTasks: 'ဤအုပ်စုတွင် ချိန်ဇယားမရှိပါ။',
      emptyAll: 'စိုက်ပျိုးချိန်ဇယား မထည့်သွင်းရသေးပါ။',
      stages: {
        land_prep: 'မြေပြင်ချိန်',
        sowing: 'မျိုးကြဲချိန်',
        fertilizing: 'မြေဩဇာကျွေးချိန်',
        spraying: 'ဆေးဖျန်းချိန်',
        harvesting: 'ရိတ်သိမ်းချိန်'
      }
    },
    inventory: {
      title: 'မြေယာနှင့် သိုလှောင်မှု မှတ်တမ်း',
      tabPlots: 'မြေယာမှတ်တမ်း',
      tabWarehouse: 'ဂိုဒေါင်လက်ကျန်',
      addPlot: 'မြေကွင်းအသစ်',
      editPlot: 'မြေကွင်း ပြင်ဆင်ရန်',
      plotName: 'ကွင်းအမည်',
      plotNamePlaceholder: 'ဥပမာ - တောင်ဘက်ကွင်း',
      areaAcres: 'ဧရိယာ (ဧက)',
      currentCrop: 'စိုက်ပျိုးသီးနှံ',
      cropPlaceholder: 'ဥပမာ - စပါး (ပေါ်ဆန်းမွှေး)',
      plantingDate: 'စိုက်ပျိုးရက်စွဲ',
      soilNote: 'မြေဆီလွှာ/မှတ်ချက်',
      noPlots: 'မြေကွင်းမှတ်တမ်း မရှိသေးပါ။',
      addItem: 'ပစ္စည်းအသစ်',
      editItem: 'ဂိုဒေါင်ပစ္စည်း ပြင်ဆင်ရန်',
      itemName: 'သီးနှံ / ပစ္စည်းအမည်',
      itemNamePlaceholder: 'ဥပမာ - ပေါ်ဆန်းမွှေးစပါး / ယူရီးယား',
      itemType: 'အမျိုးအစား',
      typeCrop: 'ရိတ်သိမ်းသီးနှံ',
      typeSupply: 'သွင်းအားစုပစ္စည်း',
      unit: 'ယူနစ်',
      openingStock: 'လက်ရှိစတင်လက်ကျန်',
      minAlert: 'လက်ကျန်နည်း သတိပေးပမာဏ',
      currentBalance: 'လက်ကျန်',
      lowStock: 'လက်ကျန်နည်း!',
      stockIn: 'အဝင်',
      stockOut: 'အထွက်',
      stockInTitle: 'ဂိုဒေါင် အဝင်မှတ်တမ်း',
      stockOutTitle: 'ဂိုဒေါင် အထွက်မှတ်တမ်း',
      quantity: 'အရေအတွက်',
      logsTitle: 'အဝင်/အထွက် မှတ်တမ်းများ',
      noItems: 'ဂိုဒေါင်ပစ္စည်း မရှိသေးပါ။',
      noLogs: 'အဝင်/အထွက် မှတ်တမ်း မရှိသေးပါ။',
      insufficientStock: 'လက်ကျန်ပမာဏ မလုံလောက်ပါ။',
      stockLogged: 'ဂိုဒေါင်လက်ကျန် ပြင်ဆင်ပြီးပါပြီ',
      viewLogs: 'မှတ်တမ်း',
      totalPlots: 'စုစုပေါင်းကွင်း',
      totalArea: 'စုစုပေါင်းဧရိယာ',
      units: {
        baskets: 'တင်း',
        bags: 'အိတ်',
        viss: 'ပိဿာ'
      }
    },
    settings: {
      title: 'ဆက်တင်နှင့် ဒေတာသိမ်းဆည်းမှု',
      backupSection: 'ဒေတာ အရန်သိမ်းဆည်းခြင်း (Backup & Restore)',
      backupDesc: 'ဖုန်းပြောင်းလဲခြင်း သို့မဟုတ် ဒေတာပျောက်ဆုံးမှု ကာကွယ်ရန် JSON ဖိုင်အဖြစ် အရန်သိမ်းဆည်းထားနိုင်ပါသည်။',
      exportBtn: 'JSON အဖြစ် ဒေတာထုတ်ယူမည်',
      importBtn: 'JSON ဖိုင်မှ ပြန်သွင်းမည်',
      exportSuccess: 'အရန်ဖိုင်ကို သိမ်းဆည်းထုတ်ယူပြီးပါပြီ။',
      importSuccess: 'ဒေတာများကို အောင်မြင်စွာ ပြန်သွင်းပြီးပါပြီ။',
      importError: 'ဖိုင်ပုံစံ မမှန်ကန်ပါ။ မှန်ကန်သော Farm Manager JSON ဖိုင်ကို ရွေးပါ။',
      importConfirmTitle: 'ဒေတာ ပြန်သွင်းရန် အတည်ပြုပါ',
      importConfirmMsg: 'လက်ရှိဖုန်းထဲရှိ ဒေတာအားလုံးကို JSON ဖိုင်မှ ဒေတာများဖြင့် အစားထိုးပါမည်။ ဆက်လုပ်မလား?',
      seedSection: 'နမူနာဒေတာနှင့် စမ်းသပ်မှု',
      seedBtn: 'မြန်မာ နမူနာဒေတာ ပြန်ထည့်မည်',
      seedConfirmMsg: 'လက်ရှိဒေတာများအားလုံးကို ဖျက်ပြီး နမူနာဒေတာအသစ်များဖြင့် အစားထိုးပါမည်။ သေချာပါသလား?',
      seedSuccess: 'နမူနာဒေတာများ ထည့်သွင်းပြီးပါပြီ။',
      offlineInfo: '၁၀၀% အော့ဖ်လိုင်းစနစ်',
      offlineDesc: 'ဒေတာအားလုံးသည် သင့်ဖုန်းအတွင်း (IndexedDB) တွင်သာ သိမ်းဆည်းထားပြီး အင်တာနက်မလိုဘဲ အသုံးပြုနိုင်ပါသည်။',
      languageLabel: 'ဘာသာစကား / Language'
    }
  },
  en: {
    app: {
      title: 'Farm Manager',
      subtitle: 'Offline Farm Records & Ledger',
      loading: 'Loading farm data...'
    },
    nav: {
      dashboard: 'Dashboard',
      ledger: 'Ledger',
      calendar: 'Calendar',
      inventory: 'Farm & Stock'
    },
    common: {
      add: 'Add New',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      confirm: 'Confirm',
      close: 'Close',
      all: 'All',
      allSeasons: 'All Seasons',
      allPlots: 'All Plots',
      noPlot: 'No Plot',
      none: 'None',
      date: 'Date',
      note: 'Note',
      notePlaceholder: 'Optional notes or details',
      optional: '(optional)',
      currency: 'MMK',
      acres: 'Acres',
      today: 'Today',
      overdue: 'Overdue',
      upcoming: 'Upcoming',
      daysAgo: '{n}d overdue',
      inDays: 'In {n}d',
      confirmDeleteTitle: 'Confirm Delete',
      confirmDeleteMsg: 'This record will be permanently removed. Are you sure?',
      requiredError: 'Please fill in all required fields.',
      saved: 'Saved successfully',
      updated: 'Updated successfully',
      deleted: 'Deleted successfully'
    },
    dashboard: {
      seasonSummary: 'Season Financial Summary',
      totalIncome: 'Total Income',
      totalExpense: 'Total Expense',
      netProfit: 'Net Profit',
      netLoss: 'Net Loss',
      netZero: 'Net Break-even',
      quickActions: 'Quick Actions',
      addExpense: 'Add Expense',
      addIncome: 'Add Income',
      remindersTitle: 'Overdue & Next 7 Days Reminders',
      seeAllCalendar: 'Full Calendar',
      noReminders: 'No overdue or upcoming tasks in the next 7 days.',
      recentTransactions: 'Recent Transactions',
      seeAllLedger: 'Full Ledger',
      statsPlots: 'Farm Plots',
      statsAcres: 'Total Acres',
      statsLowStock: 'Low Stock Items'
    },
    ledger: {
      title: 'Expense & Income Ledger',
      addTx: 'Add Entry',
      editTx: 'Edit Transaction',
      newExpense: 'New Expense',
      newIncome: 'New Income',
      type: 'Type',
      expense: 'Expense',
      income: 'Income',
      category: 'Category',
      amount: 'Amount (MMK)',
      season: 'Season',
      plot: 'Farm Plot',
      filterTitle: 'Profit & Loss Filter',
      categoryBreakdown: 'Category Totals (P&L)',
      transactionsList: 'Daily Transactions',
      noTransactions: 'No transactions match the selected filter.',
      manageSeasons: 'Seasons',
      addSeason: 'Add Season',
      seasonName: 'Season Name',
      seasonNamePlaceholder: 'e.g. 2026 Winter Season',
      activeSeason: 'Active',
      setActive: 'Set Active',
      categories: {
        seeds: 'Seeds',
        fertilizer: 'Fertilizer',
        pesticides: 'Pesticides',
        labor: 'Labor',
        equipment: 'Equipment Rental',
        other: 'Other',
        crop_sales: 'Crop Sales',
        other_income: 'Other Income'
      }
    },
    calendar: {
      title: 'Crop Calendar & Reminders',
      addTask: 'Add Task',
      newTask: 'New Calendar Task',
      editTask: 'Edit Calendar Task',
      taskTitle: 'Task Description',
      taskTitlePlaceholder: 'e.g. Apply Urea fertilizer',
      stage: 'Farming Stage',
      dueDate: 'Due Date',
      overdueBanner: '{n} overdue task(s) need attention!',
      todayBanner: '{n} task(s) scheduled for today!',
      groupOverdue: 'Overdue',
      groupToday: 'Today',
      groupUpcoming: 'Upcoming',
      groupCompleted: 'Completed',
      markDone: 'Complete',
      reopen: 'Reopen',
      noTasks: 'No tasks in this group.',
      emptyAll: 'No crop calendar tasks scheduled yet.',
      stages: {
        land_prep: 'Land Preparation',
        sowing: 'Sowing',
        fertilizing: 'Fertilizing',
        spraying: 'Spraying',
        harvesting: 'Harvesting'
      }
    },
    inventory: {
      title: 'Land & Storage Inventory',
      tabPlots: 'Farm Plots',
      tabWarehouse: 'Warehouse',
      addPlot: 'Add Plot',
      editPlot: 'Edit Farm Plot',
      plotName: 'Plot Name',
      plotNamePlaceholder: 'e.g. South Field',
      areaAcres: 'Area (Acres)',
      currentCrop: 'Current Crop',
      cropPlaceholder: 'e.g. Pawsan Paddy',
      plantingDate: 'Planting Date',
      soilNote: 'Soil / Notes',
      noPlots: 'No farm plots added yet.',
      addItem: 'Add Item',
      editItem: 'Edit Inventory Item',
      itemName: 'Crop / Supply Name',
      itemNamePlaceholder: 'e.g. Pawsan Paddy / Urea',
      itemType: 'Item Type',
      typeCrop: 'Harvested Crop',
      typeSupply: 'Farm Supply',
      unit: 'Unit',
      openingStock: 'Initial Stock Balance',
      minAlert: 'Low Stock Alert Level',
      currentBalance: 'Balance',
      lowStock: 'Low Stock!',
      stockIn: 'Stock In',
      stockOut: 'Stock Out',
      stockInTitle: 'Log Stock-In',
      stockOutTitle: 'Log Stock-Out',
      quantity: 'Quantity',
      logsTitle: 'Stock Movement Logs',
      noItems: 'No warehouse items added yet.',
      noLogs: 'No stock movement logs yet.',
      insufficientStock: 'Not enough stock available for this outflow.',
      stockLogged: 'Warehouse balance updated',
      viewLogs: 'History',
      totalPlots: 'Total Plots',
      totalArea: 'Total Area',
      units: {
        baskets: 'Baskets',
        bags: 'Bags',
        viss: 'Viss'
      }
    },
    settings: {
      title: 'Settings & Data Backup',
      backupSection: 'Data Backup & Restore (JSON)',
      backupDesc: 'Export all records as a JSON file to keep a safe backup or restore on another phone.',
      exportBtn: 'Export Backup to JSON',
      importBtn: 'Import Backup from JSON',
      exportSuccess: 'Backup JSON file downloaded.',
      importSuccess: 'Backup restored successfully.',
      importError: 'Invalid backup file. Please choose a valid Farm Manager JSON file.',
      importConfirmTitle: 'Confirm Restore',
      importConfirmMsg: 'This will replace all current records with the selected JSON backup. Continue?',
      seedSection: 'Demo Data',
      seedBtn: 'Reset with Burmese Demo Data',
      seedConfirmMsg: 'This will clear current data and reload sample Burmese records. Continue?',
      seedSuccess: 'Demo data loaded.',
      offlineInfo: '100% Offline-First',
      offlineDesc: 'All data stays securely on your device (IndexedDB). No internet connection required.',
      languageLabel: 'Language / ဘာသာစကား'
    }
  }
};

const MY_MONTHS = ['ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်', 'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let currentLang = 'my';
try {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'en' || saved === 'my') currentLang = saved;
} catch {
  currentLang = 'my';
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'my';
  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch {
    // ignore storage errors
  }
  document.documentElement.lang = currentLang;
  return currentLang;
}

export function toggleLang() {
  return setLang(currentLang === 'my' ? 'en' : 'my');
}

export function t(key, vars = {}) {
  const parts = key.split('.');
  let node = DICT[currentLang];
  for (const part of parts) {
    if (node && Object.prototype.hasOwnProperty.call(node, part)) {
      node = node[part];
    } else {
      // Fallback to English if missing
      let fallback = DICT.en;
      for (const fp of parts) {
        fallback = fallback && fallback[fp];
      }
      node = fallback || key;
      break;
    }
  }
  if (typeof node !== 'string') return key;
  return node.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

export function applyStaticTranslations() {
  const titleEl = document.getElementById('app-title');
  const subtitleEl = document.getElementById('app-subtitle');
  if (titleEl) titleEl.textContent = t('app.title');
  if (subtitleEl) subtitleEl.textContent = t('app.subtitle');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  const myLabel = document.getElementById('lang-label-my');
  const enLabel = document.getElementById('lang-label-en');
  if (myLabel && enLabel) {
    myLabel.classList.toggle('active', currentLang === 'my');
    enLabel.classList.toggle('active', currentLang === 'en');
  }
}

export function formatNumber(num, maxFraction = 2) {
  const n = Number(num || 0);
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFraction
  });
}

export function formatMMK(amount, { showSign = false } = {}) {
  const n = Math.round(Number(amount || 0));
  const abs = Math.abs(n).toLocaleString('en-US');
  const unit = t('common.currency');
  if (n < 0) return `-${abs} ${unit}`;
  if (showSign && n > 0) return `+${abs} ${unit}`;
  return `${abs} ${unit}`;
}

export function todayISO() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function daysFromToday(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 9999;
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86400000);
}

export function formatDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (currentLang === 'my') {
    return `${d} ${MY_MONTHS[m - 1] || ''} ${y}`;
  }
  return `${d} ${EN_MONTHS[m - 1] || ''} ${y}`;
}

export function formatRelativeDay(dateStr) {
  const diff = daysFromToday(dateStr);
  if (diff === 0) return t('common.today');
  if (diff < 0) return t('common.daysAgo', { n: Math.abs(diff) });
  return t('common.inDays', { n: diff });
}

export function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
