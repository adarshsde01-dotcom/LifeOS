import { useMemo, useState, type FormEvent } from 'react';
import { Edit3, IndianRupee, Plus, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, getMonthKey, getTodayDateStr } from '../lib/dateUtils.ts';
import type {
  CurrencyCode,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/lifeos.ts';

interface MoneyViewProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  monthlyBudget: number;
  onUpdateBudget: (budget: number) => Promise<void>;
  onCreateTransaction: (input: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateTransaction: (id: string, updates: Partial<Omit<Transaction, 'id' | 'userId'>>) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
}

const EXPENSE_CATEGORIES: TransactionCategory[] = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Bills',
  'Entertainment',
  'Others',
];

const INCOME_CATEGORIES: TransactionCategory[] = ['Salary', 'Freelance', 'Investments', 'Others'];

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#F59E0B',
  Travel: '#06B6D4',
  Shopping: '#EC4899',
  Education: '#8B5CF6',
  Bills: '#EF4444',
  Entertainment: '#3B82F6',
  Others: '#64748B',
};

export function MoneyView({
  transactions,
  currency,
  monthlyBudget,
  onUpdateBudget,
  onCreateTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
}: MoneyViewProps) {
  const today = getTodayDateStr();
  const currentMonth = getMonthKey(today);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Food');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [budgetInput, setBudgetInput] = useState(String(monthlyBudget));
  const [saving, setSaving] = useState(false);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => getMonthKey(t.date) === selectedMonth),
    [selectedMonth, transactions]
  );

  const totals = useMemo(() => {
    const income = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const expenses = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    return {
      income,
      expenses,
      balance: income - expenses,
      budgetUsedPct: monthlyBudget > 0 ? Math.min(100, Math.round((expenses / monthlyBudget) * 100)) : 0,
    };
  }, [monthTransactions, monthlyBudget]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    monthTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value * 100) / 100,
      color: CATEGORY_COLORS[name] || '#8B5CF6',
    }));
  }, [monthTransactions]);

  const monthlyHistory = useMemo(() => {
    const map = new Map<string, { month: string; income: number; expenses: number }>();
    transactions.forEach((t) => {
      const m = getMonthKey(t.date);
      const entry = map.get(m) || { month: m, income: 0, expenses: 0 };
      if (t.type === 'income') entry.income += t.amount;
      else entry.expenses += t.amount;
      map.set(m, entry);
    });
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [transactions]);

  const visibleTransactions = useMemo(() => {
    return monthTransactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filterType, monthTransactions, search]);

  const resetForm = () => {
    setEditingTx(null);
    setType('expense');
    setTitle('');
    setAmount('');
    setCategory('Food');
    setDate(today);
    setNotes('');
  };

  const startEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setType(tx.type);
    setTitle(tx.title);
    setAmount(String(tx.amount));
    setCategory(tx.category);
    setDate(tx.date);
    setNotes(tx.notes);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !num || num <= 0) return;
    setSaving(true);
    try {
      const payload = {
        type,
        amount: num,
        category,
        title: title.trim(),
        date,
        notes: notes.trim(),
      };
      if (editingTx) {
        await onUpdateTransaction(editingTx.id, payload);
      } else {
        await onCreateTransaction(payload);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const handleBudgetSave = async () => {
    const val = Math.max(0, Number(budgetInput) || 0);
    await onUpdateBudget(val);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Money &amp; Expense Tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Personal ledger · Default currency {currency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Filter by month"
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#11182E] border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 dark:text-slate-400" htmlFor="budget-input">
              Monthly Budget
            </label>
            <input
              id="budget-input"
              type="number"
              min={0}
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              className="w-28 px-3 py-1.5 rounded-xl bg-white dark:bg-[#11182E] border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleBudgetSave}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent text-xs font-medium text-slate-800 dark:text-white"
            >
              Set
            </button>
          </div>
        </div>
      </div>

      {/* Finance Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Total Income ({selectedMonth})</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totals.income, currency)}
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Total Expenses ({selectedMonth})</span>
            <TrendingDown className="w-4 h-4 text-pink-600 dark:text-pink-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-pink-600 dark:text-pink-400">
            {formatCurrency(totals.expenses, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Budget used:{' '}
            <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">{totals.budgetUsedPct}%</span> of{' '}
            {formatCurrency(monthlyBudget, currency)}
          </p>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Remaining Balance</span>
            <IndianRupee className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p
            className={`font-mono tabular-nums text-2xl font-bold ${
              totals.balance >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(totals.balance, currency)}
          </p>
        </div>
      </div>

      {/* Add/Edit Transaction + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {editingTx ? 'Edit Transaction' : 'Add Transaction'}
            </h2>
            {editingTx && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Cancel edit
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory('Food');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                type === 'expense'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory('Salary');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                type === 'income'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Income
            </button>
          </div>

          <div>
            <label className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={120}
              placeholder={type === 'expense' ? 'Groceries, Metro card, Books...' : 'Monthly salary, Freelance...'}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Amount ({currency})</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="500"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TransactionCategory)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            >
              {(type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              placeholder="Optional note"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : editingTx ? 'Update Transaction' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
          </button>
        </form>

        <div className="lg:col-span-7 grid grid-cols-1 gap-6">
          {/* Category Breakdown */}
          <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-1">
              Category Spending ({selectedMonth})
            </h2>
            {categoryBreakdown.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Add expenses for {selectedMonth} to inspect category breakdown.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                      >
                        {categoryBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatCurrency(Number(val), currency)}
                        contentStyle={{
                          backgroundColor: 'var(--chart-tooltip-bg)',
                          borderColor: 'var(--chart-tooltip-border)',
                          borderRadius: '12px',
                          color: 'var(--chart-tooltip-text)',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span
                          className="w-2.5 h-2.5 rounded-sm"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.name}</span>
                      </div>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white font-medium">
                        {formatCurrency(cat.value, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Monthly Income vs Expense Report */}
          <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Monthly Cashflow Report</h2>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyHistory} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val), currency)}
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      borderColor: 'var(--chart-tooltip-border)',
                      borderRadius: '12px',
                      color: 'var(--chart-tooltip-text)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="income" name="Income" fill="#22C55E" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#EC4899" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="rounded-2xl bg-white/90 dark:bg-[#11182E]/88 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Transaction History</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or category..."
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-xs text-slate-900 dark:text-white"
            />
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10">
              {(['all', 'expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${
                    filterType === t
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visibleTransactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching transactions found for {selectedMonth}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Title</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                {visibleTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">{tx.date}</td>
                    <td className="py-3 pr-4 text-slate-900 dark:text-white font-medium">
                      {tx.title}
                      {tx.notes && <span className="block text-xs text-slate-500 dark:text-slate-400 font-normal">{tx.notes}</span>}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{tx.category}</td>
                    <td
                      className={`py-3 pr-4 text-right font-mono tabular-nums font-semibold ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-pink-600 dark:text-pink-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(tx)}
                          aria-label={`Edit ${tx.title}`}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          aria-label={`Delete ${tx.title}`}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
