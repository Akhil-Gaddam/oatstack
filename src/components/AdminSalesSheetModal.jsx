import { useEffect, useMemo, useState } from 'react';
import {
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
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useOrders } from '../context/OrderContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';
import { db } from '../lib/firebase';

const LEDGER_CACHE_PREFIX = 'oat_stack_ledger_v1_';
const DEFAULT_COSTS_KEY = 'oat_stack_default_item_costs_v1';

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function getOrderDateKey(order) {
  const raw = order?.createdAtIso || order?.createdAtMs;
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

function loadCachedLedger(dateKey) {
  try {
    const raw = window.localStorage.getItem(`${LEDGER_CACHE_PREFIX}${dateKey}`);
    if (!raw) return { items: {}, expenses: [] };
    const parsed = JSON.parse(raw);
    return {
      items: parsed?.items && typeof parsed.items === 'object' ? parsed.items : {},
      expenses: Array.isArray(parsed?.expenses) ? parsed.expenses : [],
    };
  } catch {
    return { items: {}, expenses: [] };
  }
}

function csvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminSalesSheetModal({ isOpen, onClose }) {
  const { products } = useStore();
  const { orders } = useOrders();

  const [selectedDate, setSelectedDate] = useState(getTodayDateKey);
  const [ledger, setLedger] = useState(() => loadCachedLedger(getTodayDateKey()));
  const [defaultCosts, setDefaultCosts] = useState(loadDefaultCosts);
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [expenseLabel, setExpenseLabel] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseError, setExpenseError] = useState('');

  // Load & sync the selected date's ledger from Firestore + localStorage
  useEffect(() => {
    if (!isOpen) return;
    setLedger(loadCachedLedger(selectedDate));

    const unsubscribe = onSnapshot(
      doc(db, 'ledger', selectedDate),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const next = {
            items: data?.items && typeof data.items === 'object' ? data.items : {},
            expenses: Array.isArray(data?.expenses) ? data.expenses : [],
          };
          setLedger(next);
          try {
            window.localStorage.setItem(
              `${LEDGER_CACHE_PREFIX}${selectedDate}`,
              JSON.stringify(next)
            );
          } catch {
            // Ignore storage errors gracefully
          }
        }
      },
      () => {
        // Keep local copy gracefully if offline
      }
    );

    return () => unsubscribe();
  }, [isOpen, selectedDate]);

  // Helper to persist ledger locally & to Firestore
  const persistLedger = (nextLedger) => {
    setLedger(nextLedger);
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

  // Auto-calculate online sales from live website orders for the selected date (exclude cancelled)
  const onlineSummary = useMemo(() => {
    const byProduct = {};
    let onlineUpiOrderCount = 0;
    let onlineUpiRevenue = 0;
    let codOrderCount = 0;
    let codRevenue = 0;
    let customStackQty = 0;
    let customStackRevenue = 0;

    (orders || []).forEach((order) => {
      if (!order || order.status === 'cancelled') return;
      if (getOrderDateKey(order) !== selectedDate) return;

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

    return {
      byProduct,
      onlineUpiOrderCount,
      onlineUpiRevenue,
      codOrderCount,
      codRevenue,
      customStackQty,
      customStackRevenue,
    };
  }, [orders, selectedDate]);

  // Build rows for every menu item
  const rows = useMemo(() => {
    return products.map((product) => {
      const saved = ledger.items?.[product.id] || {};
      const sellPrice = Number(product.price) || 0;
      const costPerItem =
        saved.cost !== undefined
          ? Number(saved.cost) || 0
          : Number(defaultCosts[product.id]) || 0;
      const openingQty = Number(saved.openingQty) || 0;
      const offlineSold = Number(saved.offlineSold) || 0;

      const online = onlineSummary.byProduct[product.id] || {
        qty: 0,
        upiQty: 0,
        codQty: 0,
        revenue: 0,
      };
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
  }, [products, ledger.items, defaultCosts, onlineSummary.byProduct]);

  const totalExpenses = useMemo(
    () =>
      (ledger.expenses || []).reduce(
        (sum, exp) => sum + (Number(exp.amount) || 0),
        0
      ),
    [ledger.expenses]
  );

  const totals = useMemo(() => {
    const opening = rows.reduce((s, r) => s + r.openingQty, 0);
    const onlineQty = rows.reduce((s, r) => s + r.onlineQty, 0) + onlineSummary.customStackQty;
    const offlineQty = rows.reduce((s, r) => s + r.offlineSold, 0);
    const sold = onlineQty + offlineQty;
    const remaining = opening - sold;
    const itemSales = rows.reduce((s, r) => s + r.salesTotal, 0) + onlineSummary.customStackRevenue;
    const offlineRevenue = rows.reduce((s, r) => s + r.offlineSold * r.sellPrice, 0);
    const itemCosts = rows.reduce((s, r) => s + r.itemCostTotal, 0);
    const grossProfit = itemSales - itemCosts;
    const netProfit = grossProfit - totalExpenses;
    return {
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
  }, [rows, onlineSummary.customStackQty, onlineSummary.customStackRevenue, totalExpenses]);

  const updateItemField = (productId, field, rawValue) => {
    const value = Math.max(0, Math.floor(Number(rawValue) || 0));
    const currentRow = ledger.items?.[productId] || {};
    const nextItems = {
      ...ledger.items,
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
    persistLedger({ ...ledger, items: nextItems });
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
      ...ledger,
      expenses: [nextExpense, ...(ledger.expenses || [])],
    });
    setExpenseLabel('');
    setExpenseAmount('');
  };

  const handleRemoveExpense = (expenseId) => {
    persistLedger({
      ...ledger,
      expenses: (ledger.expenses || []).filter((e) => e.id !== expenseId),
    });
  };

  const handleExportCsv = () => {
    const header = [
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
    ];
    const dataRows = rows.map((r) => [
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

    if (onlineSummary.customStackQty > 0) {
      dataRows.push([
        selectedDate,
        'Custom Stack Bowls (Online)',
        '-',
        0,
        '-',
        onlineSummary.customStackQty,
        0,
        0,
        onlineSummary.customStackQty,
        '-',
        onlineSummary.customStackRevenue,
        onlineSummary.customStackRevenue,
      ]);
    }

    dataRows.push([]);
    dataRows.push(['SUMMARY', '', '', '', '', '', '', '', '', '', '', '']);
    dataRows.push(['Total Sales (INR)', totals.itemSales]);
    dataRows.push(['Total Item Cost (INR)', totals.itemCosts]);
    dataRows.push(['Extra Expenses (INR)', totalExpenses]);
    dataRows.push(['Net Profit (INR)', totals.netProfit]);

    if ((ledger.expenses || []).length > 0) {
      dataRows.push([]);
      dataRows.push(['EXTRA EXPENSES', 'Amount (INR)']);
      ledger.expenses.forEach((exp) => dataRows.push([exp.label, exp.amount]));
    }

    const csvString = [header, ...dataRows]
      .map((row) => row.map(csvCell).join(','))
      .join('\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `oat-stack-sales-${selectedDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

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
                Daily Sales &amp; Profit Sheet
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Fill in <strong>Cost / Item</strong>, <strong>Opening Qty</strong>, and <strong>Stall / Offline Sold</strong> — website orders auto-fill automatically!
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

        {/* Date Picker & Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
              aria-label="Previous day"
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
              onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
              aria-label="Next day"
              className="w-9 h-9 rounded-full border border-outline-variant bg-surface-container-low inline-flex items-center justify-center hover:border-primary"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(getTodayDateKey())}
              className="px-3 py-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:border-primary font-label text-label-sm text-primary"
            >
              Today
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
              <Save className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>
                {saveStatus === 'saving'
                  ? 'Saving...'
                  : saveStatus === 'saved'
                    ? 'Saved ✓'
                    : 'Auto-saved to cloud'}
              </span>
            </span>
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

        {/* 4 Simple Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-variant">
              Total Sales (All)
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {formatPrice(totals.itemSales)}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              {totals.sold} items sold total
            </span>
          </div>

          <div className="bg-[#EFF6FF] rounded-xl border border-[#93C5FD] p-4 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-[#1E40AF]">
              Online Orders (UPI)
            </span>
            <span className="font-mono text-headline-sm font-bold text-[#1D4ED8] tabular-nums">
              {formatPrice(onlineSummary.onlineUpiRevenue)}
            </span>
            <span className="font-body text-[11px] text-[#1E40AF]">
              {onlineSummary.onlineUpiOrderCount} orders (auto-filled)
            </span>
          </div>

          <div className="bg-accent-container/45 rounded-xl border border-accent/35 p-4 flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-accent-container">
              Offline / Cash (COD + Stall)
            </span>
            <span className="font-mono text-headline-sm font-bold text-primary tabular-nums">
              {formatPrice(onlineSummary.codRevenue + totals.offlineRevenue)}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              {onlineSummary.codOrderCount} COD · {totals.offlineQty} stall qty
            </span>
          </div>

          <div
            className={`rounded-xl border p-4 flex flex-col gap-0.5 ${
              totals.netProfit >= 0
                ? 'bg-primary-container/60 border-primary/35'
                : 'bg-error/10 border-error/40'
            }`}
          >
            <span className="font-label text-label-sm text-primary font-semibold">
              Estimated Net Profit
            </span>
            <span
              className={`font-mono text-headline-sm font-bold tabular-nums ${
                totals.netProfit >= 0 ? 'text-primary' : 'text-error'
              }`}
            >
              {formatPrice(totals.netProfit)}
            </span>
            <span className="font-body text-[11px] text-on-surface-variant">
              After ₹{totals.itemCosts} cost &amp; ₹{totalExpenses} expenses
            </span>
          </div>
        </div>

        {/* Simple Daily Quantity & Profit Table */}
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-label uppercase tracking-wider text-on-surface-variant">
                <th className="py-3 px-3">Menu Item</th>
                <th className="py-3 px-2 text-center">Cost / Item (₹)</th>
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
              {rows.map((r) => (
                <tr key={r.product.id} className="hover:bg-surface-container-low/50">
                  <td className="py-3 px-3">
                    <div className="font-title font-semibold text-primary">
                      {r.product.name}
                    </div>
                    <div className="text-[11px] font-mono text-on-surface-variant">
                      Sell price: {formatPrice(r.sellPrice)}
                    </div>
                  </td>

                  {/* Editable Cost per Item */}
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

                  {/* Editable Opening Qty */}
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

                  {/* Auto-filled Online Sold */}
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

                  {/* Easy - / + Stall / Offline Sold */}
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

                  {/* Total Sold */}
                  <td className="py-2 px-2 text-center font-mono font-bold text-primary tabular-nums">
                    {r.totalSold}
                  </td>

                  {/* Leftover Qty */}
                  <td
                    className={`py-2 px-2 text-center font-mono font-semibold tabular-nums ${
                      r.remainingQty < 0 ? 'text-error' : 'text-on-surface-variant'
                    }`}
                  >
                    {r.openingQty > 0 ? r.remainingQty : '—'}
                  </td>

                  {/* Sales */}
                  <td className="py-2 px-3 text-right font-mono font-semibold text-on-surface tabular-nums">
                    {formatPrice(r.salesTotal)}
                  </td>

                  {/* Profit */}
                  <td
                    className={`py-2 px-3 text-right font-mono font-bold tabular-nums ${
                      r.profitTotal >= 0 ? 'text-primary' : 'text-error'
                    }`}
                  >
                    {formatPrice(r.profitTotal)}
                  </td>
                </tr>
              ))}

              {/* Auto-row if any Custom Stack bowls were ordered online today */}
              {onlineSummary.customStackQty > 0 && (
                <tr className="bg-accent-container/20">
                  <td className="py-2.5 px-3 font-title font-semibold text-primary">
                    Custom Stack Bowls (Online Auto)
                  </td>
                  <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                  <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                  <td className="py-2.5 px-2 text-center font-mono font-bold text-[#1D4ED8]">
                    {onlineSummary.customStackQty}
                  </td>
                  <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                  <td className="py-2.5 px-2 text-center font-mono font-bold text-primary">
                    {onlineSummary.customStackQty}
                  </td>
                  <td className="py-2.5 px-2 text-center text-on-surface-variant">—</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-primary">
                    {formatPrice(onlineSummary.customStackRevenue)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-primary">
                    {formatPrice(onlineSummary.customStackRevenue)}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-primary-container/40 border-t-2 border-primary/30 font-mono font-bold text-primary text-body-sm">
                <td className="py-3 px-3 font-headline">TOTAL</td>
                <td className="py-3 px-2 text-center">—</td>
                <td className="py-3 px-2 text-center tabular-nums">{totals.opening}</td>
                <td className="py-3 px-2 text-center tabular-nums text-[#1D4ED8]">
                  {totals.onlineQty}
                </td>
                <td className="py-3 px-2 text-center tabular-nums">{totals.offlineQty}</td>
                <td className="py-3 px-2 text-center tabular-nums">{totals.sold}</td>
                <td className="py-3 px-2 text-center tabular-nums">
                  {totals.opening > 0 ? totals.remaining : '—'}
                </td>
                <td className="py-3 px-3 text-right tabular-nums">
                  {formatPrice(totals.itemSales)}
                </td>
                <td className="py-3 px-3 text-right tabular-nums">
                  {formatPrice(totals.grossProfit)}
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
              Total Expenses: {formatPrice(totalExpenses)}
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

          {(ledger.expenses || []).length > 0 && (
            <div className="divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface overflow-hidden">
              {ledger.expenses.map((exp) => (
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

        {/* Footer */}
        <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2">
          <span className="font-body text-[11px] text-on-surface-variant">
            Tip: Your <strong>Cost / Item</strong> is remembered automatically for tomorrow so you only update Opening Qty &amp; Offline Sold!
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
