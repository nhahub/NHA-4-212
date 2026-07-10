"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Settings, Globe, Cpu, Key, Palette, Info } from "lucide-react";

export default function SettingsPage() {
  const [apiUrl, setApiUrl] = useState("http://localhost:8000");
  const [openaiKey, setOpenaiKey] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("api_url", apiUrl);
      localStorage.setItem("openai_key", openaiKey);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <p className="text-slate-400 text-sm mt-1">Configure your Rossmann AI platform</p>
      </div>

      {/* API Configuration */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Globe className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">API Configuration</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1.5">Backend API URL</label>
            <input
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="input-field"
              placeholder="http://localhost:8000"
            />
            <p className="text-xs text-slate-500 mt-1">The URL where the FastAPI backend is running</p>
          </div>
        </div>
      </div>

      {/* OpenAI */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Key className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-semibold text-white">AI Assistant</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 block mb-1.5">OpenAI API Key</label>
            <input
              type="password"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              className="input-field font-mono"
              placeholder="sk-..."
            />
            <p className="text-xs text-slate-500 mt-1">
              Configure in <code className="text-cyan-400">.env</code> file on the backend for production use.
              The AI assistant works without a key using built-in responses.
            </p>
          </div>
        </div>
      </div>

      {/* Model Info */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Cpu className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-semibold text-white">Model Configuration</h3>
        </div>
        <div className="space-y-3">
          {[
            { label: "Model Type", value: "LightGBM (LGBMRegressor)" },
            { label: "Model File", value: "models/final_lgbm_model.pkl" },
            { label: "Features File", value: "processed_data/features.json" },
            { label: "Scaler File", value: "models/scaler.pkl" },
            { label: "Target Variable", value: "Sales (continuous regression)" },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between py-2 border-b border-white/[0.04]">
              <span className="text-xs text-slate-400">{label}</span>
              <code className="text-xs text-cyan-400">{value}</code>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="card border border-violet-500/20">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-semibold text-white">About</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          RossmannAI is a production-grade ML forecasting platform built on the Rossmann Store Sales dataset.
          The LightGBM model was trained and optimized with Optuna achieving{" "}
          <span className="text-violet-400 font-semibold">R² = 96.9%</span> and{" "}
          <span className="text-violet-400 font-semibold">RMSPE = 9.6%</span>.
        </p>
        <div className="mt-3 flex gap-3 text-xs">
          <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
            API Docs
          </a>
          <a href="http://localhost:8000/redoc" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
            ReDoc
          </a>
        </div>
      </div>

      <button onClick={handleSave} className="btn-primary">
        {saved ? "✓ Saved!" : "Save Settings"}
      </button>
    </div>
  );
}
