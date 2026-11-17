'use client';
import { useState, useEffect, useCallback } from 'react';
import AuthGuard from '@/components/AuthGuard';
import BottomNav from '@/components/BottomNav';
import { supabase } from '@/lib/supabase';
import { MONTHS, getMonthLabel } from '@/lib/constants';
import { fmt$ } from '@/lib/calculations';
import type { Category, Expense } from '@/types';
import { Trash2, Pencil, Check, X } from 'lucide-react';

export default function ExpensesPage() {
  return (
    <AuthGuard>
      <ExpenseHistory />
    </AuthGuard>
  );
}

function ExpenseHistory() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filterMonth, setFilterMonth] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('expenses').select('*').order('created_at', { ascending: false });
    if (filterMonth) q = q.eq('month_key', filterMonth);
    if (filterCat) q = q.eq('category_id', filterCat);
    const { data } = await q;
    if (data) setExpenses(data);
    setLoading(false);
  }, [filterMonth, filterCat]);

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => {
      if (data) setCategories(data);
    });
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this expense?')) return;
    setDeleting(id);
    await supabase.from('expenses').delete().eq('id', id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setDeleting(null);
  };

  const startEdit = (exp: Expense) => {
    setEditingId(exp.id);
    setEditAmount(String(exp.amount_usd));
    setEditCategoryId(exp.category_id);
    setEditDescription(exp.description ?? '');
  };

  const cancelEdit = () => setEditingId(null);

  const saveEdit = async (id: string) => {
    if (!editAmount) return;
    setSaving(true);
    const { error } = await supabase
      .from('expenses')
      .update({
        amount_usd: parseFloat(editAmount),
        category_id: editCategoryId,
        description: editDescription.trim() || null,
      })
      .eq('id', id);

    if (!error) {
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === id
            ? { ...e, amount_usd: parseFloat(editAmount), category_id: editCategoryId, description: editDescription.trim() || null }
            : e,
        ),
      );
      setEditingId(null);
    }
    setSaving(false);
  };

  const getCatName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;

  const inputCls = 'w-full px-2 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-24">
      <header className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 z-40 px-4 py-3">
        <h1 className="font-bold text-gray-800 dark:text-gray-100 text-center">Expense History</h1>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Filters */}
        <div className="flex gap-2">
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All months</option>
            {MONTHS.map((m) => (
              <option key={m.key} value={m.key}>{m.label}</option>
            ))}
          </select>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : expenses.length === 0 ? (
          <p className="text-center text-gray-400 py-12 text-sm">No expenses found</p>
        ) : (
          <div className="space-y-2">
            {expenses.map((exp) =>
              editingId === exp.id ? (
                /* ── Edit mode ── */
                <div key={exp.id} className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow-sm border-2 border-blue-400 dark:border-blue-500 space-y-2">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-xs text-gray-500 mb-0.5 block">Amount ($)</label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-gray-500 mb-0.5 block">Category</label>
                      <select
                        value={editCategoryId}
                        onChange={(e) => setEditCategoryId(e.target.value)}
                        className={inputCls}
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 mb-0.5 block">Description</label>
                    <input
                      type="text"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Optional"
                      className={inputCls}
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={cancelEdit}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <X className="w-4 h-4" /> Cancel
                    </button>
                    <button
                      onClick={() => saveEdit(exp.id)}
                      disabled={saving || !editAmount}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors"
                    >
                      <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                /* ── View mode ── */
                <div
                  key={exp.id}
                  className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-xl p-3 shadow-sm border border-gray-100 dark:border-gray-700"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 dark:text-gray-100 text-sm truncate">
                      {getCatName(exp.category_id)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {getMonthLabel(exp.month_key)} · by {exp.entered_by}
                    </p>
                    {exp.description && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{exp.description}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm">{fmt$(exp.amount_usd)}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(exp.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(exp)}
                    className="p-2 text-gray-400 hover:text-blue-500 transition-colors flex-shrink-0"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(exp.id)}
                    disabled={deleting === exp.id}
                    className="p-2 text-gray-400 hover:text-red-500 disabled:opacity-50 transition-colors flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )
            )}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
