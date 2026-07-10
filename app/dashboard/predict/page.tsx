// @ts-nocheck
"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, AlertTriangle, CheckCircle, XCircle, Info,
  ChevronDown, ChevronUp, Download, Lightbulb, Loader2, Zap
} from "lucide-react";
import { predictSales, PredictionRequest, PredictionResponse } from "@/app/lib/api";
import { useAppStore } from "@/app/lib/store";
import { formatCurrency, riskBadgeClass, riskColor } from "@/app/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";

// Zod validation schema
const schema = z.object({
  store: z.coerce.number().min(1).max(1115),
  store_type: z.enum(["a", "b", "c", "d"]),
  assortment: z.enum(["a", "b", "c"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  competition_distance: z.coerce.number().min(0).max(100000),
  competition_open_since_month: z.coerce.number().min(1).max(12).optional().or(z.literal("")),
  competition_open_since_year: z.coerce.number().min(1900).max(2030).optional().or(z.literal("")),
  promo: z.coerce.number().min(0).max(1),
  promo2: z.coerce.number().min(0).max(1),
  promo_interval: z.string().optional(),
  state_holiday: z.enum(["None", "a", "b", "c"]),
  school_holiday: z.coerce.number().min(0).max(1),
  lag_7: z.coerce.number().min(0),
  lag_14: z.coerce.number().min(0),
  lag_30: z.coerce.number().min(0),
  rolling_mean_7: z.coerce.number().min(0),
  rolling_mean_30: z.coerce.number().min(0),
  rolling_std_7: z.coerce.number().min(0),
  notes: z.string().max(500).optional(),
});

type FormData = z.infer<typeof schema>;

const fieldGroups = [
  {
    title: "Store Information",
    color: "violet",
    fields: [
      { name: "store", label: "Store ID", type: "number", placeholder: "1–1115", required: true, tooltip: "Unique store identifier (1 to 1115)" },
      { name: "store_type", label: "Store Type", type: "select", options: ["a", "b", "c", "d"], required: true, tooltip: "a=standard, b=premium (highest sales), c=regular, d=small" },
      { name: "assortment", label: "Assortment", type: "select", options: ["a", "b", "c"], required: true, tooltip: "Assortment level: a=basic, b=extra, c=extended" },
      { name: "competition_distance", label: "Competition Distance (m)", type: "number", placeholder: "1270", required: true, tooltip: "Distance to nearest competitor store in meters" },
      { name: "competition_open_since_month", label: "Competitor Open Month", type: "number", placeholder: "1–12", tooltip: "Month competitor opened (optional)" },
      { name: "competition_open_since_year", label: "Competitor Open Year", type: "number", placeholder: "2010", tooltip: "Year competitor opened (optional)" },
    ],
  },
  {
    title: "Date & Promotions",
    color: "cyan",
    fields: [
      { name: "date", label: "Forecast Date", type: "date", required: true, tooltip: "Date to forecast sales for" },
      { name: "promo", label: "Promotion Active", type: "select", options: ["0", "1"], labels: ["No (0)", "Yes (1)"], required: true, tooltip: "Is a promotion running today? Boosts sales ~40%" },
      { name: "promo2", label: "Promo2 Enrolled", type: "select", options: ["0", "1"], labels: ["No (0)", "Yes (1)"], tooltip: "Is this store enrolled in Promo2 program?" },
      { name: "promo_interval", label: "Promo2 Interval", type: "text", placeholder: "Jan,Apr,Jul,Oct", tooltip: "Months when Promo2 is active" },
      { name: "state_holiday", label: "State Holiday", type: "select", options: ["None", "a", "b", "c"], labels: ["None", "Public Holiday (a)", "Easter (b)", "Christmas (c)"], required: true, tooltip: "State holiday type — Christmas boosts sales significantly" },
      { name: "school_holiday", label: "School Holiday", type: "select", options: ["0", "1"], labels: ["No (0)", "Yes (1)"], tooltip: "Is today a school holiday?" },
    ],
  },
  {
    title: "Sales History (Lag Features)",
    color: "orange",
    fields: [
      { name: "lag_7", label: "Sales 7 Days Ago (€)", type: "number", placeholder: "5200", required: true, tooltip: "Same day last week — most important predictive feature" },
      { name: "lag_14", label: "Sales 14 Days Ago (€)", type: "number", placeholder: "5050", required: true, tooltip: "Sales two weeks ago" },
      { name: "lag_30", label: "Sales 30 Days Ago (€)", type: "number", placeholder: "4900", required: true, tooltip: "Sales approximately last month" },
      { name: "rolling_mean_7", label: "7-Day Rolling Average (€)", type: "number", placeholder: "5100", required: true, tooltip: "Average daily sales over the past 7 days" },
      { name: "rolling_mean_30", label: "30-Day Rolling Average (€)", type: "number", placeholder: "5000", required: true, tooltip: "Average daily sales over the past 30 days" },
      { name: "rolling_std_7", label: "7-Day Rolling Std Dev (€)", type: "number", placeholder: "320", tooltip: "Standard deviation of sales over the past 7 days (volatility measure)" },
    ],
  },
];

interface TooltipProps { text: string }
function FieldTooltip({ text }: TooltipProps) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative inline-block">
      <button
        type="button"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="text-slate-500 hover:text-slate-300 transition-colors"
      >
        <Info className="w-3 h-3" />
      </button>
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 rounded-lg text-xs text-slate-300 bg-slate-800 border border-white/10 shadow-xl"
          >
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RiskBadge({ risk }: { risk: string }) {
  const icons = { LOW: <CheckCircle className="w-3 h-3" />, MEDIUM: <AlertTriangle className="w-3 h-3" />, HIGH: <XCircle className="w-3 h-3" /> };
  return (
    <span className={riskBadgeClass(risk)}>
      {icons[risk as keyof typeof icons]}
      {risk}
    </span>
  );
}

export default function PredictPage() {
  const { addToast, setLastPrediction } = useAppStore();
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [expandedGroup, setExpandedGroup] = useState<string | null>("Store Information");

  const {
    register, handleSubmit, formState: { errors }, reset,
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: predictSales,
    onSuccess: (data) => {
      setResult(data);
      setLastPrediction(data);
      addToast("success", `Prediction generated: ${formatCurrency(data.predicted_sales)}`);
    },
    onError: (err: Error) => addToast("error", err.message),
  });

  const onSubmit = (data: FormData) => {
    const payload: PredictionRequest = {
      ...data,
      promo: Number(data.promo),
      promo2: Number(data.promo2),
      school_holiday: Number(data.school_holiday),
      competition_open_since_month: data.competition_open_since_month
        ? Number(data.competition_open_since_month) : undefined,
      competition_open_since_year: data.competition_open_since_year
        ? Number(data.competition_open_since_year) : undefined,
    };
    mutation.mutate(payload);
  };

  const colorMap: Record<string, string> = {
    violet: "border-violet-500/30 shadow-violet-500/5",
    cyan: "border-cyan-500/30 shadow-cyan-500/5",
    orange: "border-orange-500/30 shadow-orange-500/5",
  };
  const headerColorMap: Record<string, string> = {
    violet: "text-violet-400",
    cyan: "text-cyan-400",
    orange: "text-orange-400",
  };

  const loadExample = (type: "LOW" | "MEDIUM" | "HIGH") => {
    reset();
    setTimeout(() => {
      if (type === "LOW") {
        reset({
          store: 1, store_type: "c", assortment: "a", date: "2015-08-15",
          competition_distance: 1270, competition_open_since_month: 9, competition_open_since_year: 2008,
          promo: 0, promo2: 0, promo_interval: "", state_holiday: "None", school_holiday: 0,
          lag_7: 5000, lag_14: 5000, lag_30: 5000,
          rolling_mean_7: 5000, rolling_mean_30: 5000, rolling_std_7: 50
        });
      } else if (type === "MEDIUM") {
        reset({
          store: 1, store_type: "c", assortment: "a", date: "2015-08-16",
          competition_distance: 1270, competition_open_since_month: 9, competition_open_since_year: 2008,
          promo: 1, promo2: 0, promo_interval: "", state_holiday: "None", school_holiday: 0,
          lag_7: 5500, lag_14: 5000, lag_30: 4800,
          rolling_mean_7: 5200, rolling_mean_30: 4900, rolling_std_7: 500
        });
      } else if (type === "HIGH") {
        reset({
          store: 1, store_type: "c", assortment: "a", date: "2015-08-17",
          competition_distance: 1270, competition_open_since_month: 9, competition_open_since_year: 2008,
          promo: 1, promo2: 0, promo_interval: "", state_holiday: "a", school_holiday: 1,
          lag_7: 3000, lag_14: 8000, lag_30: 2000,
          rolling_mean_7: 5000, rolling_mean_30: 4000, rolling_std_7: 3000
        });
      }
    }, 10);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white">Sales Prediction</h2>
          <p className="text-slate-400 text-sm mt-1">Enter store and date details to forecast daily revenue</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => loadExample("LOW")} className="badge badge-low cursor-pointer hover:opacity-80 transition-opacity">Low Risk Example</button>
          <button type="button" onClick={() => loadExample("MEDIUM")} className="badge badge-medium cursor-pointer hover:opacity-80 transition-opacity">Medium Risk Example</button>
          <button type="button" onClick={() => loadExample("HIGH")} className="badge badge-high cursor-pointer hover:opacity-80 transition-opacity">High Risk Example</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {fieldGroups.map((group) => (
            <div
              key={group.title}
              className={`rounded-2xl border ${colorMap[group.color]} bg-white/[0.02] overflow-hidden`}
            >
              <button
                type="button"
                onClick={() => setExpandedGroup(expandedGroup === group.title ? null : group.title)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-white/[0.02] transition-colors"
              >
                <span className={`text-sm font-semibold ${headerColorMap[group.color]}`}>{group.title}</span>
                {expandedGroup === group.title ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              <AnimatePresence>
                {expandedGroup === group.title && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 grid grid-cols-2 gap-3">
                      {group.fields.map((field) => (
                        <div key={field.name} className={field.name === "date" ? "col-span-2" : ""}>
                          <label className="flex items-center gap-1 text-xs text-slate-400 mb-1.5 font-medium">
                            {field.label}
                            {field.required && <span className="text-red-400">*</span>}
                            {field.tooltip && <FieldTooltip text={field.tooltip} />}
                          </label>

                          {field.type === "select" ? (
                            <select
                              {...register(field.name as keyof FormData)}
                              className="input-field"
                            >
                              {(field.options || []).map((opt, idx) => (
                                <option key={opt} value={opt}>
                                  {(field.labels || field.options || [])[idx]}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              {...register(field.name as keyof FormData)}
                              type={field.type}
                              placeholder={field.placeholder}
                              className="input-field"
                            />
                          )}

                          {errors[field.name as keyof FormData] && (
                            <p className="text-xs text-red-400 mt-1">
                              {errors[field.name as keyof FormData]?.message as string}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}

          {/* Notes */}
          <div>
            <label className="text-xs text-slate-400 mb-1.5 block">Notes (optional)</label>
            <textarea
              {...register("notes")}
              placeholder="Any additional context..."
              rows={2}
              className="input-field resize-none"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="btn-primary flex-1 justify-center"
            >
              {mutation.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Predicting...</>
              ) : (
                <><Zap className="w-4 h-4" /> Generate Forecast</>
              )}
            </button>
            <button
              type="button"
              onClick={() => { reset(); setResult(null); }}
              className="btn-secondary px-4"
            >
              Clear
            </button>
          </div>
        </form>

        {/* Result */}
        <div>
          <AnimatePresence mode="wait">
            {!result && !mutation.isPending && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-center p-12 glass rounded-2xl"
              >
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mb-4">
                  <TrendingUp className="w-8 h-8 text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Ready to Forecast</h3>
                <p className="text-slate-400 text-sm max-w-xs">
                  Fill in the store details and click "Generate Forecast" to get an AI-powered sales prediction.
                </p>
              </motion.div>
            )}

            {mutation.isPending && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center glass rounded-2xl p-12"
              >
                <div className="w-16 h-16 rounded-full border-4 border-violet-500/30 border-t-violet-500 animate-spin mb-4" />
                <p className="text-white font-semibold">Running LightGBM inference...</p>
                <p className="text-slate-400 text-sm mt-1">Processing 29 features</p>
              </motion.div>
            )}

            {result && !mutation.isPending && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Main prediction card */}
                <div className="glass rounded-2xl p-6 border border-violet-500/20">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Predicted Sales</p>
                      <p className="text-4xl font-black text-white">
                        {formatCurrency(result.predicted_sales)}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Store #{result.store} · {result.date}
                      </p>
                    </div>
                    <RiskBadge risk={result.risk_level} />
                  </div>

                  {/* Confidence interval */}
                  <div className="bg-white/[0.04] rounded-xl p-4 mb-4">
                    <div className="flex justify-between text-xs text-slate-400 mb-2">
                      <span>{formatCurrency(result.confidence_lower)}</span>
                      <span className="text-white font-medium">{result.confidence_pct}% confidence</span>
                      <span>{formatCurrency(result.confidence_upper)}</span>
                    </div>
                    <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${result.confidence_pct}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500"
                      />
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4 mb-4">
                    <p className="text-xs text-cyan-300 leading-relaxed">{result.explanation}</p>
                  </div>
                </div>

                {/* Feature importances */}
                {result.feature_importances?.length > 0 && (
                  <div className="glass rounded-2xl p-5">
                    <h4 className="text-sm font-semibold text-white mb-3">Top Feature Contributions</h4>
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart
                        data={result.feature_importances.slice(0, 6)}
                        layout="vertical"
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="feature" width={100} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v) => [Number(v).toFixed(4), "Importance"]} />
                        <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                          {result.feature_importances.slice(0, 6).map((_, i) => (
                            <Cell key={i} fill={i === 0 ? "#7c3aed" : i === 1 ? "#06b6d4" : "#6366f1"} opacity={1 - i * 0.12} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Recommendations */}
                <div className="glass rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="w-4 h-4 text-yellow-400" />
                    <h4 className="text-sm font-semibold text-white">Recommendations</h4>
                  </div>
                  <ul className="space-y-2">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="flex gap-2 text-xs text-slate-300">
                        <span className="text-violet-400 mt-0.5 flex-shrink-0">→</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
