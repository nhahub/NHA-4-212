// @ts-nocheck
"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  TrendingUp, BarChart3, AlertTriangle, CheckCircle, Clock, Brain, ArrowRight
} from "lucide-react";
import Link from "next/link";
import { getAnalytics } from "@/app/lib/api";
import { formatCurrency, formatPercent } from "@/app/lib/utils";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

const fadeUp = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

function SkeletonCard() {
  return <div className="skeleton h-32 rounded-2xl" />;
}

export default function DashboardPage() {
  const [storeId, setStoreId] = useState<number | "">("");
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", storeId],
    queryFn: () => getAnalytics(storeId === "" ? undefined : storeId),
  });

  const metrics = data?.overview;
  const modelM = data?.model_metrics;
  const trend = data?.daily_trend || [];

  const statCards = [
    {
      label: "Total Predictions",
      value: metrics?.total_predictions ?? 0,
      unit: "forecasts",
      icon: TrendingUp,
      color: "from-violet-500/20 to-violet-600/5",
      iconColor: "text-violet-400",
    },
    {
      label: "Avg Predicted Sales",
      value: metrics ? formatCurrency(metrics.avg_predicted_sales) : "—",
      unit: "per day",
      icon: BarChart3,
      color: "from-cyan-500/20 to-cyan-600/5",
      iconColor: "text-cyan-400",
    },
    {
      label: "Low Risk",
      value: metrics?.low_risk_count ?? 0,
      unit: "predictions",
      icon: CheckCircle,
      color: "from-green-500/20 to-green-600/5",
      iconColor: "text-green-400",
    },
    {
      label: "High Risk",
      value: metrics?.high_risk_count ?? 0,
      unit: "predictions",
      icon: AlertTriangle,
      color: "from-red-500/20 to-red-600/5",
      iconColor: "text-red-400",
    },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6 max-w-7xl"
    >
      {/* Header */}
      <motion.div variants={fadeUp}>
        <h2 className="text-2xl font-bold text-white">
          Welcome to <span className="gradient-text">RossmannAI</span>
        </h2>
        <p className="text-slate-400 mt-1 text-sm">
          LightGBM-powered sales forecasting platform — R² = 96.9%
        </p>
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={container} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading
          ? Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
          : statCards.map((card) => (
              <motion.div key={card.label} variants={fadeUp} className="metric-card">
                <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${card.color} pointer-events-none`} />
                <div className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <p className="text-xs text-slate-400 font-medium">{card.label}</p>
                    <card.icon className={`w-4 h-4 ${card.iconColor}`} />
                  </div>
                  <p className="text-2xl font-bold text-white">
                    {typeof card.value === "number" ? card.value.toLocaleString() : card.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{card.unit}</p>
                </div>
              </motion.div>
            ))}
      </motion.div>

      {/* Charts row */}
      <motion.div variants={container} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend Chart */}
        <motion.div variants={fadeUp} className="lg:col-span-2 chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Prediction Trend</h3>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 hidden sm:inline">Last 30 days</span>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400">Store:</label>
                <input
                  type="number"
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="All"
                  className="input-field py-1 px-2 text-xs w-16 h-8 bg-white/5 border border-white/10 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>
          </div>
          {trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `€${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: unknown) => [`€${v.toLocaleString()}`, "Predicted Sales"]} />
                <Area
                  type="monotone"
                  dataKey="predicted_sales"
                  stroke="#7c3aed"
                  strokeWidth={2}
                  fill="url(#salesGrad)"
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
            <div className="h-52 flex flex-col items-center justify-center text-slate-500">
              <Clock className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm">No predictions yet</p>
              <Link href="/dashboard/predict" className="mt-3 text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
                Make your first prediction <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </motion.div>

        {/* Model Summary */}
        <motion.div variants={fadeUp} className="card">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-white">Model Summary</h3>
          </div>
          <div className="space-y-3">
            {[
              { label: "Algorithm", value: "LightGBM" },
              { label: "R² Score", value: modelM ? formatPercent(modelM.r2 * 100) : "96.9%" },
              { label: "RMSPE", value: modelM ? formatPercent(modelM.rmspe * 100) : "9.6%" },
              { label: "MAE", value: modelM ? formatCurrency(modelM.mae) : "€393" },
              { label: "Estimators", value: modelM?.n_estimators?.toLocaleString() || "992" },
              { label: "Features", value: "29" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between items-center py-1.5 border-b border-white/[0.04]">
                <span className="text-xs text-slate-400">{label}</span>
                <span className="text-xs font-semibold text-white">{value}</span>
              </div>
            ))}
          </div>
          <Link
            href="/dashboard/model-info"
            className="mt-4 text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
          >
            View full details <ArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>

        {/* Risk Engine Mechanism */}
        <motion.div variants={fadeUp} className="card col-span-1 lg:col-span-3">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-4 h-4 text-orange-400" />
            <h3 className="text-sm font-semibold text-white">Risk Engine Mechanism</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Box 1: Historical Volatility */}
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 text-center relative">
              <h4 className="text-xs font-bold text-slate-300 mb-2">Historical Volatility (60% Weight)</h4>
              <div className="flex items-center justify-center gap-2 mb-2">
                 <TrendingUp className="w-5 h-5 text-cyan-400" />
              </div>
              <p className="text-[10px] text-slate-400">
                 Based on the Coefficient of Variation (Standard Deviation ÷ Mean over 7 days). High variation = unpredictable history.
              </p>
              {/* Plus sign */}
              <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-slate-800 rounded-full border border-white/[0.1] items-center justify-center text-slate-400 text-lg font-black">+</div>
            </div>

            {/* Box 2: Prediction Deviation */}
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 text-center relative">
              <h4 className="text-xs font-bold text-slate-300 mb-2">Prediction Deviation (40% Weight)</h4>
              <div className="flex items-center justify-center gap-2 mb-2">
                 <AlertTriangle className="w-5 h-5 text-orange-400" />
              </div>
              <p className="text-[10px] text-slate-400">
                 Measures how far the new prediction deviates from the recent rolling mean. Huge spikes/drops trigger higher risk.
              </p>
              {/* Equals sign */}
              <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-slate-800 rounded-full border border-white/[0.1] items-center justify-center text-slate-400 text-lg font-black">=</div>
            </div>

            {/* Box 3: Final Risk Score */}
            <div className="bg-gradient-to-br from-violet-500/10 to-orange-500/10 border border-violet-500/20 rounded-xl p-4 text-center">
              <h4 className="text-xs font-bold text-white mb-2">Composite Risk Score</h4>
              <div className="flex justify-center gap-2 mb-2">
                <span className="badge badge-low text-[9px]">LOW (&lt;0.10)</span>
                <span className="badge badge-medium text-[9px]">MED (0.1-0.25)</span>
                <span className="badge badge-high text-[9px]">HIGH (&gt;0.25)</span>
              </div>
              <p className="text-[10px] text-slate-300">
                 The final score determines the dynamic confidence interval (±5% to ±20%) and the prediction's reliability rating.
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Quick actions */}
      <motion.div variants={container} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            href: "/dashboard/predict",
            title: "Make Prediction",
            desc: "Forecast daily sales for any store and date",
            color: "from-violet-600 to-violet-700",
            icon: TrendingUp,
          },
          {
            href: "/dashboard/analytics",
            title: "View Analytics",
            desc: "Charts, metrics, and feature importance",
            color: "from-cyan-600 to-cyan-700",
            icon: BarChart3,
          },
          {
            href: "/dashboard/assistant",
            title: "Ask AI Assistant",
            desc: "Get insights about your predictions",
            color: "from-orange-500 to-orange-600",
            icon: Brain,
          },
        ].map((action) => (
          <motion.div key={action.href} variants={fadeUp}>
            <Link
              href={action.href}
              className="block p-5 rounded-2xl border border-white/[0.08] hover:border-white/[0.15] transition-all duration-200 hover:-translate-y-0.5 group"
              style={{
                background: `linear-gradient(135deg, rgba(${action.color.includes('violet') ? '124,58,237' : action.color.includes('cyan') ? '8,145,178' : '234,88,12'},0.1) 0%, transparent 100%)`,
              }}
            >
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-3`}>
                <action.icon className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">
                {action.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{action.desc}</p>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
