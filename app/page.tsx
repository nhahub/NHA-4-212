"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  TrendingUp, Brain, BarChart3, Zap, ArrowRight, CheckCircle,
  History, Bot, Shield, Sparkles, ChevronDown
} from "lucide-react";

const fadeUp = { hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.6 } } };

const features = [
  {
    icon: Brain,
    title: "LightGBM Model",
    desc: "Production-grade gradient boosting with 992 estimators, tuned via Optuna across 50 trials.",
    color: "violet",
  },
  {
    icon: TrendingUp,
    title: "96.9% R² Accuracy",
    desc: "Industry-leading forecasting accuracy with RMSPE of 9.6% on Rossmann's 1,115 stores.",
    color: "cyan",
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    desc: "Interactive charts for prediction trends, feature importance, and risk distribution.",
    color: "orange",
  },
  {
    icon: History,
    title: "Prediction History",
    desc: "Full audit trail with search, filter, export to CSV, and detailed analysis.",
    color: "green",
  },
  {
    icon: Bot,
    title: "AI Assistant",
    desc: "ChatGPT-style assistant with deep knowledge of the model, dataset, and business insights.",
    color: "pink",
  },
  {
    icon: Shield,
    title: "Production Ready",
    desc: "FastAPI backend with async SQLAlchemy, comprehensive error handling, and API documentation.",
    color: "blue",
  },
];

const metrics = [
  { label: "R² Score", value: "96.9%", sub: "Variance explained" },
  { label: "RMSPE", value: "9.6%", sub: "Kaggle metric" },
  { label: "MAE", value: "€393", sub: "Average error/day" },
  { label: "Stores", value: "1,115", sub: "Rossmann locations" },
];

const workflow = [
  { step: "01", title: "Input Store Data", desc: "Enter store ID, date, promotions, holidays, and recent sales history." },
  { step: "02", title: "Feature Engineering", desc: "29 features automatically computed: lag features, cyclical encoding, competition age." },
  { step: "03", title: "LightGBM Inference", desc: "Tuned model predicts daily sales in milliseconds." },
  { step: "04", title: "Actionable Insights", desc: "Get predicted sales, confidence intervals, risk level, and business recommendations." },
];

const faqs = [
  {
    q: "What data does the model need?",
    a: "The model needs store ID, date, promotion status, holiday type, competition distance, and recent sales history (lag features for 7, 14, and 30 days)."
  },
  {
    q: "How accurate is the model?",
    a: "The LightGBM model achieves R²=96.9%, meaning it explains 96.9% of the variance in daily Rossmann store sales. RMSPE is 9.6%, which is the official Kaggle competition metric."
  },
  {
    q: "Can I use this for any store?",
    a: "Yes, for any of the 1,115 Rossmann stores. You'll need historical sales data to provide the lag and rolling features."
  },
  {
    q: "What is the AI Assistant?",
    a: "The AI assistant is a context-aware chatbot that understands your predictions, the model, and the Rossmann business domain. Configure OpenAI in .env for full GPT-4 capabilities."
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen animated-bg">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 glass-strong border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-sm">RossmannAI</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#features" className="text-sm text-slate-400 hover:text-white transition-colors">Features</a>
            <a href="#metrics" className="text-sm text-slate-400 hover:text-white transition-colors">Metrics</a>
            <a href="#faq" className="text-sm text-slate-400 hover:text-white transition-colors">FAQ</a>
            <Link href="/dashboard" className="btn-primary text-sm py-2">
              Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-40 pb-32 px-6 overflow-hidden">
        {/* Animated orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 rounded-full bg-violet-600/10 blur-3xl animate-pulse" />
        <div className="absolute top-40 right-1/4 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div
            initial="hidden"
            animate="show"
            variants={fadeUp}
            className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-xs text-violet-300 mb-8"
          >
            <Sparkles className="w-3 h-3" />
            LightGBM · Optuna · FastAPI · Next.js
          </motion.div>

          <motion.h1
            initial="hidden"
            animate="show"
            variants={{ ...fadeUp, show: { ...fadeUp.show, transition: { duration: 0.7, delay: 0.1 } } }}
            className="text-6xl font-black text-white leading-[1.1] mb-6"
          >
            AI-Powered{" "}
            <span className="gradient-text">Sales Forecasting</span>
            <br />for Rossmann Stores
          </motion.h1>

          <motion.p
            initial="hidden"
            animate="show"
            variants={{ ...fadeUp, show: { ...fadeUp.show, transition: { duration: 0.7, delay: 0.2 } } }}
            className="text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Predict daily store sales with <strong className="text-white">96.9% accuracy</strong> using a
            production-grade LightGBM model trained on 1,115 Rossmann stores. Get instant forecasts,
            actionable insights, and AI-powered analysis.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="show"
            variants={{ ...fadeUp, show: { ...fadeUp.show, transition: { duration: 0.7, delay: 0.3 } } }}
            className="flex items-center justify-center gap-4"
          >
            <Link href="/dashboard" className="btn-primary text-base px-8 py-4">
              Launch Dashboard
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="btn-secondary text-base px-8 py-4">
              API Docs
            </a>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce text-slate-600">
          <ChevronDown className="w-5 h-5" />
        </div>
      </section>

      {/* Metrics */}
      <section id="metrics" className="py-20 px-6 border-y border-white/[0.06]">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {metrics.map((m) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="text-center glass rounded-2xl p-6"
            >
              <div className="text-4xl font-black gradient-text mb-1">{m.value}</div>
              <div className="text-sm font-semibold text-white">{m.label}</div>
              <div className="text-xs text-slate-500 mt-1">{m.sub}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Everything you need to{" "}
              <span className="gradient-text">forecast at scale</span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              A complete AI SaaS platform built on proven ML foundations.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card group"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br ${
                  f.color === "violet" ? "from-violet-600/30 to-violet-800/10" :
                  f.color === "cyan" ? "from-cyan-600/30 to-cyan-800/10" :
                  f.color === "orange" ? "from-orange-600/30 to-orange-800/10" :
                  f.color === "green" ? "from-green-600/30 to-green-800/10" :
                  f.color === "pink" ? "from-pink-600/30 to-pink-800/10" :
                  "from-blue-600/30 to-blue-800/10"
                }`}>
                  <f.icon className={`w-5 h-5 ${
                    f.color === "violet" ? "text-violet-400" : f.color === "cyan" ? "text-cyan-400" :
                    f.color === "orange" ? "text-orange-400" : f.color === "green" ? "text-green-400" :
                    f.color === "pink" ? "text-pink-400" : "text-blue-400"
                  }`} />
                </div>
                <h3 className="text-sm font-bold text-white mb-2 group-hover:text-violet-300 transition-colors">{f.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="py-24 px-6 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">How it works</h2>
            <p className="text-slate-400">Four steps from input to insight</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {workflow.map((w, i) => (
              <motion.div
                key={w.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center mx-auto mb-4">
                  <span className="text-white text-xs font-black">{w.step}</span>
                </div>
                <h3 className="text-sm font-bold text-white mb-2">{w.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{w.desc}</p>
                {i < 3 && (
                  <div className="hidden md:block absolute right-0 top-6 text-slate-700">→</div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 px-6 border-t border-white/[0.06]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">FAQ</h2>
          </div>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                className="glass rounded-2xl p-5"
              >
                <h3 className="text-sm font-semibold text-white mb-2">{faq.q}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{faq.a}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 border-t border-white/[0.06]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to forecast smarter?
          </h2>
          <p className="text-slate-400 mb-8">Start predicting Rossmann store sales with 96.9% accuracy today.</p>
          <Link href="/dashboard" className="btn-primary text-base px-10 py-4">
            Open Dashboard <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-8 px-6 text-center">
        <p className="text-xs text-slate-600">
          RossmannAI · Built with LightGBM, FastAPI, and Next.js · Rossmann Store Sales Dataset
        </p>
      </footer>
    </div>
  );
}
