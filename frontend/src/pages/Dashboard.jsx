import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

const Dashboard = () => {
  const context = useOutletContext() || {};
  const {
    transactions = [],
    timeFrame = "monthly",
    setTimeFrame,
    addTransaction,
    deleteTransaction,
    editTransaction,
  } = context;

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ type: "income", description: "", amount: "", category: "", date: "" });
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const INCOME_CATEGORIES = ["Salary", "Freelance", "Investment", "Bonus", "Other"];
  const EXPENSE_CATEGORIES = ["Food", "Housing", "Transport", "Shopping", "Entertainment", "Utilities", "Healthcare", "Other"];

  // Build chart data — last 7 days
  const buildChartData = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      const dateStr = d.toDateString();
      const income = transactions
        .filter(t => t.type === "income" && new Date(t.date).toDateString() === dateStr)
        .reduce((s, t) => s + Number(t.amount), 0);
      const expense = transactions
        .filter(t => t.type === "expense" && new Date(t.date).toDateString() === dateStr)
        .reduce((s, t) => s + Number(t.amount), 0);
      days.push({ name: label, Income: income, Expense: expense });
    }
    return days;
  };

  const chartData = buildChartData();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.description || !form.amount || !form.category || !form.date) {
      setFormError("All fields are required.");
      return;
    }
    setSubmitting(true);
    try {
      await addTransaction({ ...form, amount: Number(form.amount) });
      setShowModal(false);
      setForm({ type: "income", description: "", amount: "", category: "", date: "" });
    } catch (err) {
      setFormError(err?.response?.data?.message || "Failed to add transaction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Time Frame Selector */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">Showing data for the selected period</p>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {["daily", "weekly", "monthly"].map(f => (
            <button
              key={f}
              onClick={() => setTimeFrame && setTimeFrame(f)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-all capitalize ${
                timeFrame === f ? "bg-teal-500 text-white shadow" : "text-gray-600 hover:bg-gray-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Area Chart */}
      <div>
        <h4 className="text-sm font-semibold text-gray-600 mb-3">7-Day Overview</h4>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9ca3af" }} />
            <YAxis tick={{ fontSize: 12, fill: "#9ca3af" }} />
            <Tooltip
              contentStyle={{ borderRadius: "0.75rem", border: "1px solid #e5e7eb", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
            />
            <Legend />
            <Area type="monotone" dataKey="Income" stroke="#0d9488" fill="url(#incGrad)" strokeWidth={2} dot={{ r: 3 }} />
            <Area type="monotone" dataKey="Expense" stroke="#f97316" fill="url(#expGrad)" strokeWidth={2} dot={{ r: 3 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Quick Add Button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all shadow"
        >
          + Add Transaction
        </button>
      </div>

      {/* Add Transaction Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-800">New Transaction</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-700 text-xl">&times;</button>
            </div>

            {formError && <p className="text-sm text-red-600 mb-3 bg-red-50 p-2 rounded-lg">{formError}</p>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-3">
                {["income", "expense"].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, type: t, category: "" }))}
                    className={`flex-1 py-2 rounded-xl font-medium capitalize text-sm transition-all ${
                      form.type === t
                        ? t === "income" ? "bg-teal-500 text-white" : "bg-orange-500 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
                  placeholder="e.g. Monthly salary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.amount}
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
                >
                  <option value="">Select category</option>
                  {(form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-3 rounded-xl font-medium text-white transition-all ${
                  form.type === "income"
                    ? "bg-teal-500 hover:bg-teal-600"
                    : "bg-orange-500 hover:bg-orange-600"
                } ${submitting ? "opacity-70 cursor-not-allowed" : ""}`}
              >
                {submitting ? "Saving..." : "Add Transaction"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
