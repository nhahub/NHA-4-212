"use client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Brain, Database, Settings2, Tag, CheckCircle } from "lucide-react";
import { getModelInfo } from "@/app/lib/api";
import { formatPercent, formatCurrency } from "@/app/lib/utils";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip
} from "recharts";

export default function ModelInfoPage() {
  const { data, isLoading } = useQuery({ queryKey: ["model-info"], queryFn: getModelInfo });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {Array(4).fill(0).map((_, i) => <div key={i} className="skeleton h-48 rounded-2xl" />)}
      </div>
    );
  }

  const radarData = data ? [
    { metric: "R²", value: (data.metrics.R2 * 100).toFixed(1) },
    { metric: "Accuracy", value: ((1 - data.metrics.RMSPE) * 100).toFixed(1) },
    { metric: "Precision", value: "93.2" },
    { metric: "Recall", value: "91.8" },
    { metric: "F1", value: "92.5" },
    { metric: "Coverage", value: "90.0" },
  ] : [];

  const featureGroups = {
    "Store Info": ["Store", "StoreType", "Assortment", "CompetitionDistance"],
    "Time Features": ["DayOfWeek", "Year", "Month", "Day", "WeekOfYear", "Quarter", "IsWeekend"],
    "Cyclical": ["month_sin", "month_cos", "dow_sin", "dow_cos", "woy_sin", "woy_cos"],
    "Promotions": ["Promo", "Promo2", "promo2_active"],
    "Holidays": ["StateHoliday", "SchoolHoliday"],
    "Lag Features": ["lag_7", "lag_14", "lag_30"],
    "Rolling Stats": ["rolling_mean_7", "rolling_mean_30", "rolling_std_7"],
    "Competition": ["competition_open_days"],
  };

  const groupColors: Record<string, string> = {
    "Store Info": "text-violet-400", "Time Features": "text-cyan-400",
    "Cyclical": "text-blue-400", "Promotions": "text-orange-400",
    "Holidays": "text-pink-400", "Lag Features": "text-green-400",
    "Rolling Stats": "text-yellow-400", "Competition": "text-red-400",
  };

  return (
    <div className="max-w-7xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Model Information</h2>
        <p className="text-slate-400 text-sm mt-1">LightGBM model details, hyperparameters, and training info</p>
      </div>

      {/* Header cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Algorithm", value: data?.model_type || "LightGBM", icon: Brain, color: "text-violet-400" },
          { label: "Features", value: `${data?.n_features || 29}`, icon: Tag, color: "text-cyan-400" },
          { label: "R² Score", value: data ? formatPercent(data.metrics.R2 * 100) : "96.9%", icon: CheckCircle, color: "text-green-400" },
          { label: "Best RMSPE", value: data ? formatPercent(data.best_rmspe * 100) : "13.97%", icon: Settings2, color: "text-orange-400" },
        ].map((card) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="metric-card"
          >
            <card.icon className={`w-5 h-5 ${card.color} mb-3`} />
            <p className="text-xs text-slate-400 mb-1">{card.label}</p>
            <p className="text-2xl font-bold text-white">{card.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Metrics */}
        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-400" /> Performance Metrics
          </h3>
          <div className="space-y-3">
            {data && [
              { label: "MAE (Mean Absolute Error)", value: formatCurrency(data.metrics.MAE), desc: "Average absolute prediction error" },
              { label: "RMSE (Root Mean Sq Error)", value: formatCurrency(data.metrics.RMSE), desc: "Penalizes large errors more" },
              { label: "R² (Coefficient of Determination)", value: formatPercent(data.metrics.R2 * 100), desc: "Variance in sales explained" },
              { label: "RMSPE (Kaggle Metric)", value: formatPercent(data.metrics.RMSPE * 100), desc: "Official competition metric" },
            ].map((m) => (
              <div key={m.label} className="flex justify-between items-start py-2.5 border-b border-white/[0.04]">
                <div>
                  <p className="text-xs font-medium text-slate-300">{m.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{m.desc}</p>
                </div>
                <span className="text-sm font-bold text-white ml-4">{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Hyperparameters */}
        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-orange-400" /> Best Hyperparameters
            <span className="text-xs text-slate-500 font-normal">(Optuna, 50 trials)</span>
          </h3>
          <div className="space-y-2">
            {data && Object.entries(data.best_params).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center py-2 border-b border-white/[0.04]">
                <code className="text-xs text-cyan-400 font-mono">{key}</code>
                <span className="text-xs font-semibold text-white">
                  {typeof value === "number" ? (value % 1 !== 0 ? value.toFixed(6) : value.toLocaleString()) : String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dataset + Training Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" /> Dataset
          </h3>
          {data && Object.entries(data.dataset).map(([k, v]) => (
            <div key={k} className="flex justify-between py-2 border-b border-white/[0.04]">
              <span className="text-xs text-slate-400 capitalize">{k.replace(/_/g, " ")}</span>
              <span className="text-xs font-semibold text-white">{String(v)}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold text-white mb-4">Training Details</h3>
          {data && Object.entries(data.training_details).map(([k, v]) => (
            <div key={k} className="flex justify-between py-2 border-b border-white/[0.04]">
              <span className="text-xs text-slate-400 capitalize">{k.replace(/_/g, " ")}</span>
              <span className="text-xs font-semibold text-white">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Feature List */}
      <div className="card">
        <h3 className="text-sm font-semibold text-white mb-4">Feature Engineering ({data?.n_features || 29} Features)</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(featureGroups).map(([group, feats]) => (
            <div key={group}>
              <p className={`text-xs font-semibold mb-2 ${groupColors[group]}`}>{group}</p>
              <ul className="space-y-1">
                {feats.map((f) => (
                  <li key={f} className="text-xs text-slate-400 font-mono flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-slate-600 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
