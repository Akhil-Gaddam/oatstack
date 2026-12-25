import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Minus,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useOrders } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';
import { db } from '../lib/firebase';

const LEDGER_CACHE_PREFIX = 'oat_stack_ledger_v1_';
const DEFAULT_COSTS_KEY = 'oat_stack_default_item_costs_v1';

function getTodayDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey, deltaMonths) {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function getDateKeysForMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m || 1, 0).getDate();
  const keys = [];
  for (let d = 1; d <= daysInMonth; d++) {
    keys.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return keys;
}

function getWeekDateKeys(endDateKey) {
  const keys = [];
  for (let i = 6; i >= 0; i--) {
    keys.push(shiftDateKey(endDateKey, -i));
  }
  return keys;
}

function formatShortDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', weekday: 'short' });
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, 1);
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function getOrderDateKey(order) {
  const raw = order?.createdAtIso || order?.createdAtMs;
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function loadDefaultCosts() {
  try {
    const raw = window.localStorage.getItem(DEFAULT_COSTS_KEY);
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
}

function saveDefaultCosts(costsMap) {
  try {
    window.localStorage.setItem(DEFAULT_COSTS_KEY, JSON.stringify(costsMap));
  } catch {
    // Ignore storage errors gracefully
  }
}

function loadAllLocalLedgers() {
  const map = {};
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(LEDGER_CACHE_PREFIX)) {
        const dateKey = key.slice(LEDGER_CACHE_PREFIX.length);
        const parsed = JSON.parse(window.localStorage.getItem(key) || '{}');
        map[dateKey] = {
          items: parsed?.items && typeof parsed.items === 'object' ? parsed.items : {},
          expenses: Array.isArray(parsed?.expenses) ? parsed.expenses : [],
        };
      }
    }
  } catch {
    // Ignore storage read failures
  }
  return map;
}

function csvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function computeDayMetrics({ dateKey, ledger, products, orders, defaultCosts }) {
  const byProduct = {};
  let onlineUpiOrderCount = 0;
  let onlineUpiRevenue = 0;
  let codOrderCount = 0;
  let codRevenue = 0;
  let customStackQty = 0;
  let customStackRevenue = 0;

  (orders || []).forEach((order) => {
    if (!order || order.status === 'cancelled') return;
    if (getOrderDateKey(order) !== dateKey) return;

    const isOnlinePay = order.paymentMode === 'online';
    const orderTotal = Number(order.total) || 0;
    if (isOnlinePay) {
      onlineUpiOrderCount += 1;
      onlineUpiRevenue += orderTotal;
    } else {
      codOrderCount += 1;
      codRevenue += orderTotal;
    }

    (order.items || []).forEach((item) => {
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      const isCustom = Boolean(
        item.isCustomStack || item.productId?.startsWith('custom-')
      );
      if (isCustom) {
        customStackQty += qty;
        customStackRevenue += qty * unitPrice;
        return;
      }
      const pid = item.productId;
      if (!pid) return;
      if (!byProduct[pid]) {
        byProduct[pid] = { qty: 0, upiQty: 0, codQty: 0, revenue: 0 };
      }
      byProduct[pid].qty += qty;
      if (isOnlinePay) byProduct[pid].upiQty += qty;
      else byProduct[pid].codQty += qty;
      byProduct[pid].revenue += qty * unitPrice;
    });
  });

  const rows = products.map((product) => {
    const saved = ledger?.items?.[product.id] || {};
    const sellPrice = Number(product.price) || 0;
    const costPerItem =
      saved.cost !== undefined
        ? Number(saved.cost) || 0
        : defaultCosts[product.id] !== undefined
          ? Number(defaultCosts[product.id]) || 0
          : sellPrice;
    const openingQty = Number(saved.openingQty) || 0;
    const offlineSold = Number(saved.offlineSold) || 0;
    const online = byProduct[product.id] || { qty: 0, upiQty: 0, codQty: 0, revenue: 0 };
    const totalSold = online.qty + offlineSold;
    const remainingQty = openingQty - totalSold;
    const salesTotal = online.revenue + offlineSold * sellPrice;
    const itemCostTotal = totalSold * costPerItem;
    const profitTotal = salesTotal - itemCostTotal;

    return {
      product,
      sellPrice,
      costPerItem,
      openingQty,
      onlineQty: online.qty,
      upiQty: online.upiQty,
      codQty: online.codQty,
      offlineSold,
      totalSold,
      remainingQty,
      salesTotal,
      itemCostTotal,
      profitTotal,
    };
  });

  const totalExpenses = (ledger?.expenses || []).reduce(
    (sum, exp) => sum + (Number(exp.amount) || 0),
    0
  );
  const opening = rows.reduce((s, r) => s + r.openingQty, 0);
  const onlineQty = rows.reduce((s, r) => s + r.onlineQty, 0) + customStackQty;
  const offlineQty = rows.reduce((s, r) => s + r.offlineSold, 0);
  const sold = onlineQty + offlineQty;
  const remaining = opening - sold;
  const itemSales = rows.reduce((s, r) => s + r.salesTotal, 0) + customStackRevenue;
  const offlineRevenue = rows.reduce((s, r) => s + r.offlineSold * r.sellPrice, 0);
  const itemCosts = rows.reduce((s, r) => s + r.itemCostTotal, 0);
  const grossProfit = itemSales - itemCosts;
  const netProfit = grossProfit - totalExpenses;

  return {
    dateKey,
    rows,
    onlineUpiOrderCount,
    onlineUpiRevenue,
    codOrderCount,
    codRevenue,
    customStackQty,
    customStackRevenue,
    totalExpenses,
    opening,
    onlineQty,
    offlineQty,
    sold,
    remaining,
    itemSales,
    offlineRevenue,
    itemCosts,
    grossProfit,
    netProfit,
  };
}

export default function AdminSalesSheetModal({ isOpen, onClose }) {
  const { products } = useStore();
  const { orders } = useOrders();

  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(getTodayDateKey);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [allLedgers, setAllLedgers] = useState(loadAllLocalLedgers);
  const [defaultCosts, setDefaultCosts] = useState(loadDefaultCosts);
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [expenseLabel, setExpenseLabel] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseError, setExpenseError] = useState('');

  // Sync all saved ledgers from Firestore when modal opens (for Weekly & Monthly totals!)
  useEffect(() => {
    if (!isOpen) return;
    setAllLedgers((prev) => ({ ...prev, ...loadAllLocalLedgers() }));

    const unsubscribe = onSnapshot(
      collection(db, 'ledger'),
      (snap) => {
        const remoteMap = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          remoteMap[docSnap.id] = {
            items: data?.items && typeof data.items === 'object' ? data.items : {},
            expenses: Array.isArray(data?.expenses) ? data.expenses : [],
          };
          try {
            window.localStorage.setItem(
              `${LEDGER_CACHE_PREFIX}${docSnap.id}`,
              JSON.stringify(remoteMap[docSnap.id])
            );
          } catch {
            // Ignore storage write errors
          }
        });
        setAllLedgers((prev) => ({ ...prev, ...remoteMap }));
      },
      () => {
        // Keep local copy gracefully if Firestore ledger rule isn't published yet
      }
    );

    return () => unsubscribe();
  }, [isOpen]);

  const currentLedger = useMemo(
    () => allLedgers[selectedDate] || { items: {}, expenses: [] },
    [allLedgers, selectedDate]
  );

  const persistLedger = (nextLedger) => {
    setAllLedgers((prev) => ({ ...prev, [selectedDate]: nextLedger }));
    setSaveStatus('saving');
    try {
      window.localStorage.setItem(
        `${LEDGER_CACHE_PREFIX}${selectedDate}`,
        JSON.stringify(nextLedger)
      );
    } catch {
      // Ignore storage errors gracefully
    }
    setDoc(
      doc(db, 'ledger', selectedDate),
      {
        date: selectedDate,
        items: nextLedger.items,
        expenses: nextLedger.expenses,
        updatedAtMs: Date.now(),
      },
      { merge: true }
    )
      .then(() => {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      })
      .catch(() => {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      });
  };

  // Daily computed metrics
  const dailyMetrics = useMemo(
    () =>
      computeDayMetrics({
        dateKey: selectedDate,
        ledger: currentLedger,
        products,
        orders,
        defaultCosts,
      }),
    [selectedDate, currentLedger, products, orders, defaultCosts]
  );

  // Weekly / Monthly computed metrics
  const periodKeys = useMemo(
    () =>
      viewMode === 'weekly'
        ? getWeekDateKeys(selectedDate)
        : getDateKeysForMonth(selectedMonth),
    [viewMode, selectedDate, selectedMonth]
  );

  const periodDays = useMemo(
    () =>
      periodKeys.map((dk) =>
        computeDayMetrics({
          dateKey: dk,
          ledger: allLedgers[dk] || { items: {}, expenses: [] },
          products,
          orders,
          defaultCosts,
        })
      ),
    [periodKeys, allLedgers, products, orders, defaultCosts]
  );

  const periodTotals = useMemo(() => {
    return periodDays.reduce(
      (acc, d) => ({
        itemSales: acc.itemSales + d.itemSales,
        sold: acc.sold + d.sold,
        onlineQty: acc.onlineQty + d.onlineQty,
        offlineQty: acc.offlineQty + d.offlineQty,
        onlineUpiOrderCount: acc.onlineUpiOrderCount + d.onlineUpiOrderCount,
        onlineUpiRevenue: acc.onlineUpiRevenue + d.onlineUpiRevenue,
        codOrderCount: acc.codOrderCount + d.codOrderCount,
        codRevenue: acc.codRevenue + d.codRevenue,
        offlineRevenue: acc.offlineRevenue + d.offlineRevenue,
        itemCosts: acc.itemCosts + d.itemCosts,
        totalExpenses: acc.totalExpenses + d.totalExpenses,
        netProfit: acc.netProfit + d.netProfit,
      }),
      {
        itemSales: 0,
        sold: 0,
        onlineQty: 0,
        offlineQty: 0,
        onlineUpiOrderCount: 0,
        onlineUpiRevenue: 0,
        codOrderCount: 0,
        codRevenue: 0,
        offlineRevenue: 0,
        itemCosts: 0,
        totalExpenses: 0,
        netProfit: 0,
      }
    );
  }, [periodDays]);

  const updateItemField = (productId, field, rawValue) => {
    const value = Math.max(0, Math.floor(Number(rawValue) || 0));
    const currentRow = currentLedger.items?.[productId] || {};
    const nextItems = {
      ...currentLedger.items,
      [productId]: {
        ...currentRow,
        [field]: value,
      },
    };
    if (field === 'cost') {
      const nextCosts = { ...defaultCosts, [productId]: value };
      setDefaultCosts(nextCosts);
      saveDefaultCosts(nextCosts);
    }
    persistLedger({ ...currentLedger, items: nextItems });
  };

  const handleAddExpense = (event) => {
    event.preventDefault();
    const label = expenseLabel.trim();
    const amount = Number(expenseAmount);
    if (!label) {
      setExpenseError('Enter an expense name (e.g. Cups, Milk, Fuel).');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setExpenseError('Enter a valid amount greater than ₹0.');
      return;
    }
    setExpenseError('');
    const nextExpense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      amount: Math.round(amount),
      createdAtMs: Date.now(),
    };
    persistLedger({
      ...currentLedger,
      expenses: [nextExpense, ...(currentLedger.expenses || [])],
    });
    setExpenseLabel('');
    setExpenseAmount('');
  };

  const handleRemoveExpense = (expenseId) => {
    persistLedger({
      ...currentLedger,
      expenses: (currentLedger.expenses || []).filter((e) => e.id !== expenseId),
    });
  };

  const handleExportCsv = () => {
    let csvRows = [];
    let filename = `oat-stack-sales-${selectedDate}.csv`;

    if (viewMode === 'daily') {
      csvRows.push([
        'Date',
        'Item',
        'Sell Price (INR)',
        'Cost per Item (INR)',
        'Opening Qty',
        'Online Sold - UPI',
        'Online Sold - COD',
        'Stall / Offline Sold',
        'Total Sold',
        'Remaining Qty',
        'Sales (INR)',
        'Profit (INR)',
      ]);
      dailyMetrics.rows.forEach((r) => {
        csvRows.push([
          selectedDate,
          r.product.name,
          r.sellPrice,
          r.costPerItem,
          r.openingQty,
          r.upiQty,
          r.codQty,
          r.offlineSold,
          r.totalSold,
          r.remainingQty,
          r.salesTotal,
          r.profitTotal,
        ]);
      });
      if (dailyMetrics.customStackQty > 0) {
        csvRows.push([
          selectedDate,
          'Custom Stack Bowls (Online)',
          '-',
          0,
          '-',
          dailyMetrics.customStackQty,
          0,
          0,
          dailyMetrics.customStackQty,
          '-',
          dailyMetrics.customStackRevenue,
          dailyMetrics.customStackRevenue,
        ]);
      }
      csvRows.push([]);
      csvRows.push(['Total Sales (INR)', dailyMetrics.itemSales]);
      csvRows.push(['Total Item Cost (INR)', dailyMetrics.itemCosts]);
      csvRows.push(['Extra Expenses (INR)', dailyMetrics.totalExpenses]);
      csvRows.push(['Net Profit (INR)', dailyMetrics.netProfit]);
    } else {
      filename =
        viewMode === 'weekly'
          ? `oat-stack-weekly-${periodKeys[0]}-to-${periodKeys[6]}.csv`
          : `oat-stack-monthly-${selectedMonth}.csv`;
      csvRows.push([
        'Date',
        'Online Qty',
        'Offline Stall Qty',
        'Total Sold',
        'Online UPI (INR)',
        'COD + Stall Cash (INR)',
        'Total Sales (INR)',
        'Item Cost (INR)',
        'Extra Expenses (INR)',
        'Net Profit (INR)',
      ]);
      periodDays.forEach((d) => {
        csvRows.push([
          d.dateKey,
          d.onlineQty,
          d.offlineQty,
          d.sold,
          d.onlineUpiRevenue,
          d.codRevenue + d.offlineRevenue,
          d.itemSales,
          d.itemCosts,
          d.totalExpenses,
          d.netProfit,
        ]);
      });
      csvRows.push([
        'TOTAL',
        periodTotals.onlineQty,
        periodTotals.offlineQty,
        periodTotals.sold,
        periodTotals.onlineUpiRevenue,
        periodTotals.codRevenue + periodTotals.offlineRevenue,
        periodTotals.itemSales,
        periodTotals.itemCosts,
        periodTotals.totalExpenses,
        periodTotals.netProfit,
      ]);
    }

    const csvString = csvRows.map((row) => row.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  const activeTotals = viewMode === 'daily' ? dailyMetrics : periodTotals;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sales-sheet-title"
      className="fixed inset-0 z-50 bg-on-surface/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-container rounded-2xl border border-outline-variant shadow-2xl max-w-6xl w-full max-h-[94vh] overflow-y-auto p-4 sm:p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-outline-variant">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary-container text-primary shrink-0">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <h2
                id="sales-sheet-title"
                className="font-headline text-headline-sm text-primary"
              >
                Sales &amp; Profit Sheet (Daily · Weekly · Monthly)
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Synced live with your Menu — any item added or price changed updates here automatically!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sales and Profit Sheet"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* View Tabs: Daily | Weekly | Monthly */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-surface-container-low border border-outline-variant p-1 gap-1">
            {[
              { id: 'daily', label: 'Daily Sheet' },
              { id: 'weekly', label: 'Weekly (7 Days)' },
              { id: 'monthly', label: 'Monthly Profit' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-4 py-1.5 rounded-full font-label text-label-sm font-bold transition-colors ${
                  viewMode === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'daily' && (
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                <Save className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>
                  {saveStatus === 'saving'
                    ? 'Saving...'
                    : saveStatus === 'saved'
                      ? 'Saved ✓'
                      : 'Auto-saved'}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm font-bold hover:opacity-95"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Excel (CSV)</span>
            </button>
          </div>
        </div>

        {/* Date / Week / Month Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'monthly' ? (
            <>
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                aria-label="Previous month"
                className="w-9 h-9 rounded-full border border-outline-variant bg-surface-container-low inline-flex items-center justify-center hover:border-primary"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-body-sm text-primary font-semibold focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                aria-label="Next month"
                className="w-9 h-9 rounded-full border border-outline-variant bg-surface-container-low inline-flex items-center justify-center hover:border-primary"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedMonth(getCurrentMonthKey())}
                className="px-3 py-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:border-primary font-label text-label-sm text-primary"
              >
                This Month
              </button>
              <span className="ml-1 font-title text-body-sm font-bold text-primary inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>{formatMonthLabel(selectedMonth)}</span>
              </span>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => shiftDateKey(d, viewMode === 'weekly' ? -7 : -1))
                }
                aria-label={viewMode === 'weekly' ? 'Previous week' : 'Previous day'}
                className="w-9 h-9 rounded-full border border-outline-variant bg-surface-container-low inline-flex items-center justify-center hover:border-primary"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-body-sm text-primary font-semibold focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => shiftDateKey(d, viewMode === 'weekly' ? 7 : 1))
                }
                aria-label={viewMode === 'weekly' ? 'Next week' : 'Next day'}
                className="w-9 h-9 rounded-full border border-outline-variant bg-surface-container-low inline-flex items-center justify-center hover:border-primary"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(getTodayDateKey())}
                className="px-3 py-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:border-primary font-label text-label-sm text-primary"
              >
                {viewMode === 'weekly' ? 'This Week' : 'Today'}
              </button>
              {viewMode === 'weekly' && (
                <span className="ml-1 font-body text-body-sm font-semibold text-primary">
                  {formatShortDate(periodKeys[0])} – {formatShortDate(periodKeys[6])}
                </span>
              )}
            </>
          )}
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-variant">
              {viewMode === 'daily'
                ? 'Total Sales (Today)'
                : viewMode === 'weekly'
                  ? 'Weekly Total Sales'
                  : 'Monthly Total Sales'}
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {formatPrice(activeTotals.itemSales)}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              {activeTotals.sold} items sold total
            </span>
          </div>

          <div className="bg-[#EFF6FF] rounded-xl border border-[#93C5FD] p-4 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-[#1E40AF]">
              Online Orders (UPI)
            </span>
            <span className="font-mono text-headline-sm font-bold text-[#1D4ED8] tabular-nums">
              {formatPrice(activeTotals.onlineUpiRevenue)}
            </span>
            <span className="font-body text-[11px] text-[#1E40AF]">
              {activeTotals.onlineUpiOrderCount} orders (auto-filled)
            </span>
          </div>

          <div className="bg-accent-container/45 rounded-xl border border-accent/35 p-4 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-accent-container">
              Offline / Cash (COD + Stall)
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {formatPrice(activeTotals.codRevenue + activeTotals.offlineRevenue)}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              {activeTotals.codOrderCount} COD · {activeTotals.offlineQty} stall qty
            </span>
          </div>

          <div
            className={`rounded-xl border p-4 flex flex-col gap-0.5 ${
              activeTotals.netProfit >= 0
                ? 'bg-primary-container/60 border-primary/35'
                : 'bg-error/10 border-error/40'
            }`}
          >
            <span className="font-label text-label-sm text-primary font-semibold">
              {viewMode === 'daily'
                ? 'Daily Net Profit'
                : viewMode === 'weekly'
                  ? 'Weekly Net Profit'
                  : 'Monthly Net Profit'}
            </span>
            <span
              className={`font-mono text-headline-sm font-bold tabular-nums ${
                activeTotals.netProfit >= 0 ? 'text-primary' : 'text-error'
              }`}
            >
              {formatPrice(activeTotals.netProfit)}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              After ₹{activeTotals.itemCosts} cost &amp; ₹{activeTotals.totalExpenses} expenses
            </span>
          </div>
        </div>

        {/* DAILY EDITABLE TABLE */}
        {viewMode === 'daily' ? (
          <>
            <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-label uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-3">Menu Item</th>
                    <th className="py-3 px-2 text-center">
                      Cost / Item (₹)
                      <div className="text-[9px] font-normal normal-case tracking-normal opacity-80">
                        (menu price default)
                      </div>
                    </th>
                    <th className="py-3 px-2 text-center">Opening Qty</th>
                    <th className="py-3 px-2 text-center">Online (Auto)</th>
                    <th className="py-3 px-2 text-center">Stall / Offline Sold</th>
                    <th className="py-3 px-2 text-center">Total Sold</th>
                    <th className="py-3 px-2 text-center">Leftover</th>
                    <th className="py-3 px-3 text-right">Sales (₹)</th>
                    <th className="py-3 px-3 text-right">Profit (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant text-body-sm">
                  {dailyMetrics.rows.map((r) => (
                    <tr key={r.product.id} className="hover:bg-surface-container-low/50">
                      <td className="py-3 px-3">
                        <div className="font-title font-semibold text-primary">
                          {r.product.name}
                        </div>
                        <div className="text-[11px] font-mono text-on-surface-variant">
                          Sell price: {formatPrice(r.sellPrice)}
                        </div>
                      </td>

                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          min="0"
                          value={r.costPerItem}
                          onChange={(e) => updateItemField(r.product.id, 'cost', e.target.value)}
                          aria-label={`Cost per item for ${r.product.name}`}
                          className="w-20 text-center rounded-md border border-outline-variant bg-surface-container-low px-2 py-1.5 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 text-center">
                        <input
                          type="number"
                          min="0"
                          value={r.openingQty}
                          onChange={(e) =>
                            updateItemField(r.product.id, 'openingQty', e.target.value)
                          }
                          aria-label={`Opening quantity for ${r.product.name}`}
                          className="w-20 text-center rounded-md border border-outline-variant bg-surface-container-low px-2 py-1.5 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                      </td>

                      <td className="py-2 px-2 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1E3A8A] font-mono font-bold text-body-sm tabular-nums">
                            {r.onlineQty}
                          </span>
                          {r.onlineQty > 0 && (
                            <span className="text-[10px] text-on-surface-variant mt-0.5">
                              {r.upiQty} UPI · {r.codQty} COD
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2 px-2 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateItemField(
                                r.product.id,
                                'offlineSold',
                                Math.max(0, r.offlineSold - 1)
                              )
                            }
                            aria-label={`Decrease offline sold for ${r.product.name}`}
                            className="w-7 h-7 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary inline-flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={r.offlineSold}
                            onChange={(e) =>
                              updateItemField(r.product.id, 'offlineSold', e.target.value)
                            }
                            aria-label={`Offline sold for ${r.product.name}`}
                            className="w-14 text-center rounded-md border border-outline-variant bg-surface-container-low px-1 py-1 font-mono text-body-sm font-semibold text-primary focus:border-primary focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateItemField(r.product.id, 'offlineSold', r.offlineSold + 1)
                            }
                            aria-label={`Increase offline sold for ${r.product.name}`}
                            className="w-7 h-7 rounded-md border border-outline-variant bg-primary text-on-primary hover:opacity-90 inline-flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>

                      <td className="py-2 px-2 text-center font-mono font-bold text-primary tabular-nums">
                        {r.totalSold}
                      </td>

                      <td
                        className={`py-2 px-2 text-center font-mono font-semibold tabular-nums ${
                          r.remainingQty < 0 ? 'text-error' : 'text-on-surface-variant'
                        }`}
                      >
                        {r.openingQty > 0 ? r.remainingQty : '—'}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-semibold text-on-surface tabular-nums">
                        {formatPrice(r.salesTotal)}
                      </td>

                      <td
                        className={`py-2 px-3 text-right font-mono font-bold tabular-nums ${
                          r.profitTotal >= 0 ? 'text-primary' : 'text-error'
                        }`}
                      >
                        {formatPrice(r.profitTotal)}
                      </td>
                    </tr>
                  ))}

                  {dailyMetrics.customStackQty > 0 && (
                    <tr className="bg-accent-container/20">
                      <td className="py-2.5 px-3 font-title font-semibold text-primary">
                        Custom Stack Bowls (Online Auto)
                      </td>
                      <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                      <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-[#1D4ED8]">
                        {dailyMetrics.customStackQty}
                      </td>
                      <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-primary">
                        {dailyMetrics.customStackQty}
                      </td>
                      <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-primary">
                        {formatPrice(dailyMetrics.customStackRevenue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-primary">
                        {formatPrice(dailyMetrics.customStackRevenue)}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-primary-container/40 border-t-2 border-primary/30 font-mono font-bold text-primary text-body-sm">
                    <td className="py-3 px-3 font-headline">TOTAL</td>
                    <td className="py-3 px-2 text-center">—</td>
                    <td className="py-3 px-2 text-center tabular-nums">{dailyMetrics.opening}</td>
                    <td className="py-3 px-2 text-center tabular-nums text-[#1D4ED8]">
                      {dailyMetrics.onlineQty}
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums">{dailyMetrics.offlineQty}</td>
                    <td className="py-3 px-2 text-center tabular-nums">{dailyMetrics.sold}</td>
                    <td className="py-3 px-2 text-center tabular-nums">
                      {dailyMetrics.opening > 0 ? dailyMetrics.remaining : '—'}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {formatPrice(dailyMetrics.itemSales)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {formatPrice(dailyMetrics.grossProfit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Daily Extra Expenses Section */}
            <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-primary font-bold">
                    Daily Extra Expenses (Optional)
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    Add extra costs like cups, extra bananas, delivery fuel, or gas — deducted from Net Profit automatically.
                  </p>
                </div>
                <span className="font-mono font-bold text-body-md text-error tabular-nums">
                  Total Expenses: {formatPrice(dailyMetrics.totalExpenses)}
                </span>
              </div>

              <form
                onSubmit={handleAddExpense}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={expenseLabel}
                  onChange={(e) => {
                    setExpenseLabel(e.target.value);
                    if (expenseError) setExpenseError('');
                  }}
                  placeholder="e.g. Delivery petrol, Cups, Extra fruits"
                  className="flex-1 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <input
                  type="number"
                  min="1"
                  value={expenseAmount}
                  onChange={(e) => {
                    setExpenseAmount(e.target.value);
                    if (expenseError) setExpenseError('');
                  }}
                  placeholder="₹ Amount"
                  className="sm:w-32 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-accent text-on-accent font-label text-label-sm font-bold hover:opacity-95 shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Expense</span>
                </button>
              </form>

              {expenseError && (
                <p role="alert" className="text-body-sm text-error">
                  {expenseError}
                </p>
              )}

              {(currentLedger.expenses || []).length > 0 && (
                <div className="divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface overflow-hidden">
                  {currentLedger.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="px-3.5 py-2 flex items-center justify-between gap-2 text-body-sm"
                    >
                      <span className="font-body text-on-surface">{exp.label}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono font-semibold text-error tabular-nums">
                          -{formatPrice(exp.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExpense(exp.id)}
                          aria-label={`Delete expense ${exp.label}`}
                          className="text-on-surface-variant hover:text-error"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* WEEKLY / MONTHLY DAY-BY-DAY PROFIT TABLE */
          <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-label uppercase tracking-wider text-on-surface-variant">
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-2 text-center">Online Qty</th>
                  <th className="py-3 px-2 text-center">Offline Qty</th>
                  <th className="py-3 px-2 text-center">Total Sold</th>
                  <th className="py-3 px-3 text-right">Online UPI</th>
                  <th className="py-3 px-3 text-right">COD + Stall</th>
                  <th className="py-3 px-3 text-right">Total Sales</th>
                  <th className="py-3 px-3 text-right">Expenses</th>
                  <th className="py-3 px-3 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-body-sm">
                {periodDays.map((d) => {
                  const hasActivity = d.sold > 0 || d.totalExpenses > 0 || d.itemSales > 0;
                  return (
                    <tr
                      key={d.dateKey}
                      onClick={() => {
                        setSelectedDate(d.dateKey);
                        setViewMode('daily');
                      }}
                      title="Click to open and edit this day"
                      className={`cursor-pointer hover:bg-primary-container/25 transition-colors ${
                        hasActivity ? '' : 'opacity-60'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-title font-semibold text-primary">
                        {formatShortDate(d.dateKey)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-[#1D4ED8] tabular-nums">
                        {d.onlineQty}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono tabular-nums">
                        {d.offlineQty}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-primary tabular-nums">
                        {d.sold}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatPrice(d.onlineUpiRevenue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatPrice(d.codRevenue + d.offlineRevenue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-on-surface tabular-nums">
                        {formatPrice(d.itemSales)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-error tabular-nums">
                        {d.totalExpenses > 0 ? `-${formatPrice(d.totalExpenses)}` : '₹0'}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${
                          d.netProfit >= 0 ? 'text-primary' : 'text-error'
                        }`}
                      >
                        {formatPrice(d.netProfit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-primary-container/40 border-t-2 border-primary/30 font-mono font-bold text-primary text-body-sm">
                  <td className="py-3 px-3 font-headline">TOTAL</td>
                  <td className="py-3 px-2 text-center tabular-nums text-[#1D4ED8]">
                    {periodTotals.onlineQty}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums">{periodTotals.offlineQty}</td>
                  <td className="py-3 px-2 text-center tabular-nums">{periodTotals.sold}</td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatPrice(periodTotals.onlineUpiRevenue)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatPrice(periodTotals.codRevenue + periodTotals.offlineRevenue)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatPrice(periodTotals.itemSales)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-error">
                    -{formatPrice(periodTotals.totalExpenses)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatPrice(periodTotals.netProfit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2">
          <span className="font-body text-[11px] text-on-surface-variant">
            {viewMode === 'daily'
              ? 'Tip: Edit Cost / Item to your making cost for accurate daily, weekly & monthly profit.'
              : 'Tip: Click any date row above to jump in and edit that day’s quantities or expenses.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm font-bold hover:opacity-95 shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
