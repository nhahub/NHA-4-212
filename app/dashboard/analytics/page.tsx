// @ts-nocheck
"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { getAnalytics } from "@/app/lib/api";
import { formatCurrency, formatPercent } from "@/app/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";

const COLORS = ["#7c3aed", "#06b6d4", "#f97316", "#22c55e", "#ef4444", "#f59e0b", "#8b5cf6", "#ec4899"];
const RISK_COLORS = { LOW: "#22c55e", MEDIUM: "#f59e0b", HIGH: "#ef4444" };

export default function AnalyticsPage() {
  const [storeId, setStoreId] = useState<number | "">("");
  const { data, isLoading } = useQuery({ 
    queryKey: ["analytics", storeId], 
    queryFn: () => getAnalytics(storeId === "" ? undefined : storeId) 
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {Array(6).fill(0).map((_, i) => (
          <div key={i} className="skeleton h-64 rounded-2xl" />
        ))}
      </div>
    );
  }

  const overview = data?.overview;
  const modelM = data?.model_metrics;
  const features = data?.feature_importance?.slice(0, 12) || [];
  const trend = data?.daily_trend || [];
  const stores = data?.store_breakdown?.slice(0, 8) || [];

  const riskData = [
    { name: "Low Risk", value: overview?.low_risk_count || 0, color: "#22c55e" },
    { name: "Medium Risk", value: overview?.medium_risk_count || 0, color: "#f59e0b" },
    { name: "High Risk", value: overview?.high_risk_count || 0, color: "#ef4444" },
  ];

  const metricsRadar = modelM ? [
    { metric: "R²", value: modelM.r2 * 100 },
    { metric: "Accuracy", value: (1 - modelM.rmspe) * 100 },
    { metric: "Precision", value: 93 },
    { metric: "Stability", value: 95 },
    { metric: "Coverage", value: 90 },
  ] : [];

  const groupedFeatures = features.reduce((acc, f) => {
    acc[f.group] = (acc[f.group] || 0) + f.importance;
    return acc;
  }, {} as Record<string, number>);
  const featureGroupData = Object.entries(groupedFeatures).map(([name, value]) => ({
    name, value: Number(value.toFixed(4))
  })).sort((a, b) => b.value - a.value);

  return (
    <div className="max-w-7xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Analytics Dashboard</h2>
        <p className="text-slate-400 text-sm mt-1">Model performance, prediction statistics, and insights</p>
      </div>

      {/* Model metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "R² Score", value: modelM ? formatPercent(modelM.r2 * 100) : "96.9%", sub: "Variance explained", color: "violet" },
          { label: "RMSPE", value: modelM ? formatPercent(modelM.rmspe * 100) : "9.6%", sub: "Kaggle metric", color: "cyan" },
          { label: "MAE", value: modelM ? formatCurrency(modelM.mae) : "€393", sub: "Avg error/day", color: "orange" },
          { label: "RMSE", value: modelM ? formatCurrency(modelM.rmse) : "€535", sub: "Root mean sq error", color: "green" },
        ].map((card) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="metric-card"
          >
            <p className="text-xs text-slate-400 mb-2">{card.label}</p>
            <p className="text-3xl font-black text-white">{card.value}</p>
            <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend */}
        <div className="lg:col-span-2 chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Prediction Trend</h3>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Filter by Store:</label>
              <input
                type="number"
                value={storeId}
                onChange={(e) => setStoreId(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="All stores"
                className="input-field py-1 px-2 text-xs w-24 h-8 bg-white/5 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>
          {trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                <YAxis tickFormatter={(v) => `€${(v/1000).toFixed(0)}k`} tick={{ fontSize: 9 }} />
                <Tooltip formatter={(v: unknown) => [`€${v.toLocaleString()}`, "Sales"]} />
                <Area 
                  type="monotone" 
                  dataKey="predicted_sales" 
                  stroke="#7c3aed" 
                  strokeWidth={2} 
                  fill="url(#trendGrad)" 
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    if (payload.risk_level === "HIGH") {
                      return <circle key={`dot-${payload.date}`} cx={cx} cy={cy} r={5} fill="#ef4444" stroke="#fff" strokeWidth={1} />;
                    } else if (payload.risk_level === "MEDIUM") {
                      return <circle key={`dot-${payload.date}`} cx={cx} cy={cy} r={5} fill="#f59e0b" stroke="#fff" strokeWidth={1} />;
                    } else if (payload.risk_level === "LOW") {
                      return <circle key={`dot-${payload.date}`} cx={cx} cy={cy} r={5} fill="#22c55e" stroke="#fff" strokeWidth={1} />;
                    }
                    return <circle key={`dot-${payload.date}`} cx={cx} cy={cy} r={3} fill="#7c3aed" stroke="none" />;
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-slate-500 text-sm">
              No prediction trend data yet
            </div>
          )}
        </div>

        {/* Risk Distribution */}
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={riskData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
                dataKey="value"
                label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {riskData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(v, name) => [v, name]} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Feature importance */}
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-4">Feature Importance (Top 12)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={features} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fontSize: 9 }} />
              <YAxis type="category" dataKey="feature" width={110} tick={{ fontSize: 9 }} />
              <Tooltip formatter={(v) => [Number(v).toFixed(4), "Importance"]} />
              <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                {features.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.8 + 0.2 * (1 - i / features.length)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Feature group importance */}
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-4">Importance by Feature Group</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={featureGroupData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip formatter={(v) => [Number(v).toFixed(4), "Total Importance"]} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {featureGroupData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Store breakdown */}
      {stores.length > 0 && (
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-4">Top Stores by Average Predicted Sales</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stores}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="store" tickFormatter={(v) => `#${v}`} tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `€${(v/1000).toFixed(0)}k`} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: unknown) => [`€${v.toLocaleString()}`, "Avg Sales"]} />
              <Bar dataKey="avg_predicted_sales" radius={[4, 4, 0, 0]} fill="#7c3aed" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
