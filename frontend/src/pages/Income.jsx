import React, { useEffect, useState, useMemo } from "react";
import { incomeStyles } from "../assets/dummyStyles";
import { INCOME_CATEGORY_ICONS } from "../assets/color.jsx";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  ArrowUp, Download, Plus, RefreshCw, TrendingUp, DollarSign,
  BarChart2, ChevronDown, ChevronUp, Pencil, Trash2, Check, X as XIcon
} from "lucide-react";

const API = "https://trackexpense-rhuq.onrender.com/api";

const getToken = () => localStorage.getItem("token") || sessionStorage.getItem("token");
const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

const CATEGORIES = ["Salary", "Freelance", "Investment", "Bonus", "Other"];

const Income = () => {
  const [incomes, setIncomes] = useState([]);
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

  const fetchIncomes = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/income/get`, { headers: authHeaders() });
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setIncomes(data.map(i => ({ ...i, type: "income" })));
    } catch (err) {
      console.error("Failed to fetch incomes", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchIncomes(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.description || !form.amount || !form.category || !form.date) {
      setFormError("All fields are required.");
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API}/income/add`, { ...form, amount: Number(form.amount) }, { headers: authHeaders() });
      setShowModal(false);
      setForm({ description: "", amount: "", category: "", date: "" });
      fetchIncomes();
    } catch (err) {
      setFormError(err?.response?.data?.message || "Failed to add income.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this income entry?")) return;
    try {
      await axios.delete(`${API}/income/delete/${id}`, { headers: authHeaders() });
      fetchIncomes();
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const startEdit = (income) => {
    setEditId(income._id);
    setEditForm({ description: income.description, amount: income.amount });
    setEditError("");
  };

  const saveEdit = async (id) => {
    if (!editForm.description || !editForm.amount) {
      setEditError("Description and amount required.");
      return;
    }
    try {
      await axios.put(`${API}/income/update/${id}`, { ...editForm, amount: Number(editForm.amount) }, { headers: authHeaders() });
      setEditId(null);
      fetchIncomes();
    } catch (err) {
      setEditError(err?.response?.data?.message || "Update failed.");
    }
  };

  const handleDownload = async () => {
    try {
      const res = await axios.get(`${API}/income/downloadexcel`, {
        headers: authHeaders(),
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "income_details.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed", err);
    }
  };

  const filtered = useMemo(() => {
    if (filterCategory === "All") return incomes;
    return incomes.filter(i => i.category === filterCategory);
  }, [incomes, filterCategory]);

  const displayed = showAll ? filtered : filtered.slice(0, 8);

  const stats = useMemo(() => {
    const total = incomes.reduce((s, i) => s + Number(i.amount), 0);
    const avg = incomes.length ? total / incomes.length : 0;
    const now = new Date();
    const thisMonth = incomes.filter(i => {
      const d = new Date(i.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, i) => s + Number(i.amount), 0);
    return { total, avg, thisMonth };
  }, [incomes]);

  // Chart: last 6 months
  const chartData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const label = d.toLocaleDateString("en-US", { month: "short" });
      const total = incomes.filter(inc => {
        const id = new Date(inc.date);
        return id.getMonth() === d.getMonth() && id.getFullYear() === d.getFullYear();
      }).reduce((s, inc) => s + Number(inc.amount), 0);
      months.push({ name: label, Income: total });
    }
    return months;
  }, [incomes]);

  return (
    <div className={incomeStyles.wrapper}>
      {/* Header */}
      <div className={incomeStyles.headerContainer}>
        <div className={incomeStyles.header}>
          <div>
            <h1 className={incomeStyles.headerTitle}>Income</h1>
            <p className={incomeStyles.headerSubtitle}>Track all your income sources</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={handleDownload} className="flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-2 rounded-xl text-sm transition-all">
              <Download className="w-4 h-4" /> Export
            </button>
            <button onClick={() => setShowModal(true)} className={incomeStyles.addButton}>
              <Plus className="w-4 h-4" /> Add Income
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className={incomeStyles.summaryGrid}>
          {[
            { label: "Total Income", value: `$${stats.total.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, icon: <DollarSign className="w-5 h-5 text-green-600" />, cls: incomeStyles.iconGreen },
            { label: "This Month", value: `$${stats.thisMonth.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, icon: <TrendingUp className="w-5 h-5 text-blue-600" />, cls: incomeStyles.iconBlue },
            { label: "Avg per Entry", value: `$${stats.avg.toLocaleString("en-US", { maximumFractionDigits: 2 })}`, icon: <BarChart2 className="w-5 h-5 text-purple-600" />, cls: incomeStyles.iconPurple },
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
      <div className={incomeStyles.chartContainer}>
        <h3 className={incomeStyles.chartTitle}>
          <ArrowUp className="w-5 h-5 text-green-500" /> Monthly Income Trend
        </h3>
        <div className={incomeStyles.chartHeight}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9ca3af" }} />
              <YAxis tick={{ fontSize: 12, fill: "#9ca3af" }} />
              <Tooltip contentStyle={{ borderRadius: "0.75rem", border: "1px solid #e5e7eb" }} />
              <Bar dataKey="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* List */}
      <div className={incomeStyles.listContainer}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
          <h3 className={incomeStyles.sectionTitle}>
            <ArrowUp className="w-5 h-5 text-green-500" />
            All Income
            <span className="text-sm bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-normal">{filtered.length}</span>
          </h3>
          <div className="flex gap-2 items-center">
            <button onClick={fetchIncomes} disabled={loading} className="p-2 rounded-lg hover:bg-gray-100">
              <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? "animate-spin" : ""}`} />
            </button>
            <div className="relative">
              <select
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className={incomeStyles.filterSelect}
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className={incomeStyles.emptyStateContainer}>
            <div className={incomeStyles.emptyStateIcon}>
              <ArrowUp className="w-8 h-8 text-green-500" />
            </div>
            <p className={incomeStyles.emptyStateText}>No income records yet</p>
            <p className={incomeStyles.emptyStateSubtext}>Add your first income entry to get started</p>
            <button onClick={() => setShowModal(true)} className={incomeStyles.emptyStateButton}>
              <Plus className="w-4 h-4" /> Add Income
            </button>
          </div>
        ) : (
          <>
            <div className={incomeStyles.transactionList}>
              {displayed.map(income => (
                <div key={income._id} className="flex flex-col md:flex-row items-stretch justify-between gap-3 p-4 rounded-xl border border-gray-100 mb-2 hover:bg-green-50 transition-all">
                  {editId === income._id ? (
                    <div className="flex flex-col gap-2 flex-1">
                      {editError && <p className="text-xs text-red-600">{editError}</p>}
                      <input
                        className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-300"
                        value={editForm.description}
                        onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="Description"
                      />
                      <input
                        type="number"
                        className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-300 max-w-[150px]"
                        value={editForm.amount}
                        onChange={e => setEditForm(f => ({ ...f, amount: e.target.value }))}
                        placeholder="Amount"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => saveEdit(income._id)} className="p-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600"><Check className="w-4 h-4" /></button>
                        <button onClick={() => setEditId(null)} className="p-1.5 bg-gray-200 rounded-lg hover:bg-gray-300"><XIcon className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="p-2 bg-green-100 rounded-lg">
                          {INCOME_CATEGORY_ICONS[income.category] || <DollarSign className="w-5 h-5 text-green-500" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-800 truncate">{income.description}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {new Date(income.date).toLocaleDateString()} · {income.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-green-600">+${Number(income.amount).toLocaleString()}</span>
                        <button onClick={() => startEdit(income)} className="p-1.5 text-gray-400 hover:text-blue-500 rounded-lg hover:bg-blue-50">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(income._id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {filtered.length > 8 && (
              <button onClick={() => setShowAll(s => !s)} className={incomeStyles.viewAllButton}>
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
              <h3 className="text-lg font-bold text-gray-800">Add Income</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-700 text-xl">&times;</button>
            </div>
            {formError && <p className="text-sm text-red-600 mb-3 bg-red-50 p-2 rounded-lg">{formError}</p>}
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-300"
                  placeholder="e.g. Monthly salary" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                  <input type="number" min="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-300"
                    placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-300" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-300">
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <button type="submit" disabled={submitting}
                className={`w-full py-3 rounded-xl font-medium text-white bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 transition-all ${submitting ? "opacity-70 cursor-not-allowed" : ""}`}>
                {submitting ? "Saving..." : "Add Income"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Income;
