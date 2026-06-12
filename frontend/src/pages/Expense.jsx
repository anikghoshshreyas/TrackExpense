import React, { useEffect, useState, useMemo } from "react";
import { expensePageStyles } from "../assets/dummyStyles";
import { EXPENSE_CATEGORY_ICONS } from "../assets/color.jsx";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  ArrowDown, Download, Plus, RefreshCw, DollarSign,
  ChevronDown, ChevronUp, Pencil, Trash2, Check, X as XIcon,
  TrendingDown, AlertCircle, BarChart2
} from "lucide-react";

const API = "https://trackexpense-rhuq.onrender.com/api";
const getToken = () => localStorage.getItem("token") || sessionStorage.getItem("token");
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

const CATEGORIES = ["Food", "Housing", "Transport", "Shopping", "Entertainment", "Utilities", "Healthcare", "Other"];

const Expense = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "", category: "", date: "" });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ description: "", amount: "" });
  const [editError, setEditError] = useState("");

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/expense/get`, { headers: authHeaders() });
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setExpenses(data.map(e => ({ ...e, type: "expense" })));
    } catch (err) {
      console.error("Failed to fetch expenses", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExpenses(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.description || !form.amount || !form.category || !form.date) {
      setFormError("All fields are required.");
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API}/expense/add`, { ...form, amount: Number(form.amount) }, { headers: authHeaders() });
      setShowModal(false);
      setForm({ description: "", amount: "", category: "", date: "" });
      fetchExpenses();
    } catch (err) {
      setFormError(err?.response?.data?.message || "Failed to add expense.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await axios.delete(`${API}/expense/delete/${id}`, { headers: authHeaders() });
      fetchExpenses();
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const startEdit = (expense) => {
    setEditId(expense._id);
    setEditForm({ description: expense.description, amount: expense.amount });
    setEditError("");
  };

  const saveEdit = async (id) => {
    if (!editForm.description || !editForm.amount) {
      setEditError("Description and amount required.");
      return;
    }
    try {
      await axios.put(`${API}/expense/update/${id}`, { ...editForm, amount: Number(editForm.amount) }, { headers: authHeaders() });
      setEditId(null);
      fetchExpenses();
    } catch (err) {
      setEditError(err?.response?.data?.message || "Update failed.");
    }
  };

  const handleDownload = async () => {
    try {
      const res = await axios.get(`${API}/expense/downloadexcel`, {
        headers: authHeaders(),
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "expense_details.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed", err);
    }
  };

  const filtered = useMemo(() => {
    if (filterCategory === "All") return expenses;
    return expenses.filter(e => e.category === filterCategory);
  }, [expenses, filterCategory]);

  const displayed = showAll ? filtered : filtered.slice(0, 8);

  const stats = useMemo(() => {
    const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const avg = expenses.length ? total / expenses.length : 0;
    const now = new Date();
    const thisMonth = expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, e) => s + Number(e.amount), 0);
    return { total, avg, thisMonth };
  }, [expenses]);

  const chartData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const label = d.toLocaleDateString("en-US", { month: "short" });
      const total = expenses.filter(exp => {
        const ed = new Date(exp.date);
        return ed.getMonth() === d.getMonth() && ed.getFullYear() === d.getFullYear();
      }).reduce((s, exp) => s + Number(exp.amount), 0);
      months.push({ name: label, Expense: total });
    }
    return months;
  }, [expenses]);

  return (
    <div className={expensePageStyles.container}>
      {/* Header */}
      <div className={expensePageStyles.headerCard}>
        <div className={expensePageStyles.headerContainer}>
          <div>
            <h1 className={expensePageStyles.headerTitle}>Expenses</h1>
            <p className={expensePageStyles.headerSubtitle}>Monitor and manage your spending</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={handleDownload} className={expensePageStyles.exportButton}>
              <Download className="w-4 h-4" /> Export
            </button>
            <button onClick={() => setShowModal(true)} className={expensePageStyles.addButton}>
              <Plus className="w-4 h-4" /> Add Expense
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className={expensePageStyles.cardsGrid}>
          {[
            { label: "Total Expenses", value: `$${stats.total.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, icon: <DollarSign className="w-5 h-5 text-orange-600" />, cls: expensePageStyles.iconOrange },
            { label: "This Month", value: `$${stats.thisMonth.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, icon: <TrendingDown className="w-5 h-5 text-amber-600" />, cls: expensePageStyles.iconAmber },
            { label: "Avg per Entry", value: `$${stats.avg.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, icon: <BarChart2 className="w-5 h-5 text-yellow-600" />, cls: expensePageStyles.iconYellow },
          ].map(card => (
            <div key={card.label} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-gray-500">{card.label}</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{card.value}</p>
                </div>
                <div className={card.cls}>{card.icon}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className={expensePageStyles.chartContainer}>
        <div className={expensePageStyles.chartHeader}>
          <h3 className={expensePageStyles.chartTitle}>
            <ArrowDown className="w-5 h-5 text-orange-500" /> Monthly Expense Trend
          </h3>
          <button onClick={handleDownload} className={expensePageStyles.chartExportButton}>
            <Download className="w-4 h-4" /> Download Excel
          </button>
        </div>
        <div className={expensePageStyles.chartHeight}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9ca3af" }} />
              <YAxis tick={{ fontSize: 12, fill: "#9ca3af" }} />
              <Tooltip contentStyle={{ borderRadius: "0.75rem", border: "1px solid #e5e7eb" }} />
              <Bar dataKey="Expense" fill="#f97316" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* List */}
      <div className={expensePageStyles.transactionsContainer}>
        <div className={expensePageStyles.transactionsHeader}>
          <h3 className={expensePageStyles.transactionsTitle}>
            <ArrowDown className="w-5 h-5 text-orange-500" />
            All Expenses
            <span className="text-sm bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full font-normal">{filtered.length}</span>
          </h3>
          <div className="flex gap-2 items-center">
            <button onClick={fetchExpenses} disabled={loading} className="p-2 rounded-lg hover:bg-gray-100">
              <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
            </button>
            <div className="relative">
              <select
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="appearance-none bg-white border border-gray-300 rounded-lg pl-3 pr-8 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className={expensePageStyles.emptyState}>
            <div className={expensePageStyles.emptyStateIcon}>
              <AlertCircle className="w-8 h-8 text-orange-500" />
            </div>
            <p className={expensePageStyles.emptyStateText}>No expense records</p>
            <p className={expensePageStyles.emptyStateSubtext}>Start tracking your expenses</p>
          </div>
        ) : (
          <>
            <div className={expensePageStyles.transactionsList}>
              {displayed.map(expense => (
                <div key={expense._id} className={expensePageStyles.transactionItemContainer}>
                  {editId === expense._id ? (
                    <div className="flex flex-col gap-2 flex-1 p-1">
                      {editError && <p className="text-xs text-red-600">{editError}</p>}
                      <input
                        className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                        value={editForm.description}
                        onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="Description"
                      />
                      <input
                        type="number"
                        className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 max-w-[150px]"
                        value={editForm.amount}
                        onChange={e => setEditForm(f => ({ ...f, amount: e.target.value }))}
                        placeholder="Amount"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => saveEdit(expense._id)} className="p-1.5 bg-orange-500 text-white rounded-lg hover:bg-orange-600"><Check className="w-4 h-4" /></button>
                        <button onClick={() => setEditId(null)} className="p-1.5 bg-gray-200 rounded-lg hover:bg-gray-300"><XIcon className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`${expensePageStyles.transactionIcon} bg-orange-100`}>
                          {EXPENSE_CATEGORY_ICONS[expense.category] || <DollarSign className="w-5 h-5 text-orange-500" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-800 truncate">{expense.description}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {new Date(expense.date).toLocaleDateString()} · {expense.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-orange-600">-${Number(expense.amount).toLocaleString()}</span>
                        <button onClick={() => startEdit(expense)} className="p-1.5 text-gray-400 hover:text-blue-500 rounded-lg hover:bg-blue-50">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(expense._id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {filtered.length > 8 && (
              <button onClick={() => setShowAll(s => !s)} className={expensePageStyles.viewAllButton}>
                {showAll ? <><ChevronUp className="w-4 h-4" /> Show Less</> : <><ChevronDown className="w-4 h-4" /> View All ({filtered.length})</>}
              </button>
            )}
          </>
        )}
      </div>

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-800">Add Expense</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-700 text-xl">&times;</button>
            </div>
            {formError && <p className="text-sm text-red-600 mb-3 bg-red-50 p-2 rounded-lg">{formError}</p>}
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  placeholder="e.g. Grocery shopping" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                  <input type="number" min="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300">
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <button type="submit" disabled={submitting}
                className={`w-full py-3 rounded-xl font-medium text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 transition-all ${submitting ? "opacity-70 cursor-not-allowed" : ""}`}>
                {submitting ? "Saving..." : "Add Expense"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expense;
