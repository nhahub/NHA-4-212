"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Search, Filter, Download, Trash2, Eye, ChevronLeft, ChevronRight, RefreshCw
} from "lucide-react";
import { getPredictionHistory, deletePrediction } from "@/app/lib/api";
import { formatCurrency, riskBadgeClass } from "@/app/lib/utils";
import { useAppStore } from "@/app/lib/store";

export default function HistoryPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const queryClient = useQueryClient();
  const { addToast } = useAppStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["history", page, riskFilter, dateFrom, dateTo, storeFilter],
    queryFn: () =>
      getPredictionHistory({
        page,
        page_size: 15,
        risk_level: riskFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        store: storeFilter ? Number(storeFilter) : undefined,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deletePrediction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["history"] });
      addToast("success", "Prediction deleted");
    },
    onError: () => addToast("error", "Failed to delete"),
  });

  const totalPages = data ? Math.ceil(data.total / 15) : 0;
  const items = data?.items || [];

  const filteredItems = search
    ? items.filter((item) => String(item.store).includes(search) || item.date.includes(search))
    : items;

  const exportUrl = `http://localhost:8000/api/v1/predictions/export?${new URLSearchParams({
    ...(riskFilter && { risk_level: riskFilter }),
    ...(storeFilter && { store: storeFilter }),
    ...(dateFrom && { date_from: dateFrom }),
    ...(dateTo && { date_to: dateTo }),
  }).toString()}`;

  return (
    <div className="max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Prediction History</h2>
          <p className="text-slate-400 text-sm mt-1">
            {data?.total || 0} total predictions
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => refetch()}
            className="btn-secondary px-3 py-2"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <a href={exportUrl} download className="btn-secondary text-sm">
            <Download className="w-4 h-4" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="md:col-span-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                placeholder="Store / Date..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field pl-9 text-xs"
              />
            </div>
          </div>
          <input
            type="number"
            placeholder="Store ID"
            value={storeFilter}
            onChange={(e) => { setStoreFilter(e.target.value); setPage(1); }}
            className="input-field text-xs"
          />
          <select
            value={riskFilter}
            onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }}
            className="input-field text-xs"
          >
            <option value="">All Risk Levels</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="input-field text-xs"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="input-field text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Store</th>
                <th>Date</th>
                <th>Predicted Sales</th>
                <th>Confidence Range</th>
                <th>Risk</th>
                <th>Promo</th>
                <th>Holiday</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array(8).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(10).fill(0).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="w-8 h-8 opacity-30" />
                      <p>No predictions found</p>
                      <a href="/dashboard/predict" className="text-xs text-violet-400 hover:underline">
                        Make your first prediction →
                      </a>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td className="text-slate-500 text-xs">#{item.id}</td>
                    <td className="font-medium text-white">Store {item.store}</td>
                    <td className="text-slate-300">{item.date}</td>
                    <td className="font-semibold text-white">{formatCurrency(item.predicted_sales)}</td>
                    <td className="text-slate-400 text-xs">
                      {formatCurrency(item.confidence_lower)} – {formatCurrency(item.confidence_upper)}
                    </td>
                    <td>
                      <span className={riskBadgeClass(item.risk_level)}>{item.risk_level}</span>
                    </td>
                    <td>
                      <span className={item.promo ? "text-green-400 text-xs" : "text-slate-500 text-xs"}>
                        {item.promo ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="text-slate-400 text-xs">{item.state_holiday}</td>
                    <td className="text-slate-500 text-xs">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        onClick={() => deleteMutation.mutate(item.id)}
                        className="text-red-400/50 hover:text-red-400 transition-colors"
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.06]">
            <span className="text-xs text-slate-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary px-2 py-1 text-xs disabled:opacity-40"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary px-2 py-1 text-xs disabled:opacity-40"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
