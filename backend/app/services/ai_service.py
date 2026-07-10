"""AI Assistant service — wraps OpenAI with Rossmann-specific system prompt."""
import logging
from datetime import datetime, timezone
from app.core.config import settings
from app.ml.model_loader import load_model_info

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are RossmannAI, an expert AI assistant for the Rossmann Sales Forecasting platform.

You have deep knowledge about:
1. **The Dataset**: Rossmann store chain (Germany), 1,115 stores, daily sales data from 2013-2015
2. **The Model**: LightGBM Regressor tuned with Optuna (50 trials), achieving R²=96.9%, RMSPE=9.6%, MAE=€393/day
3. **Features**: 29 features including store type, promotions, holidays, lag features (7/14/30 days), rolling statistics, cyclical encoding, and competition age
4. **Business Context**: Retail sales forecasting for inventory, staffing, and promotion planning

Key insights you know:
- Promotions boost sales by ~40% (from ~€4,400 to ~€6,100 average)
- Store type 'b' has the highest average sales
- December peaks (Christmas), February is lowest
- Monday sales are highest; Sundays are lowest
- Strong correlation between customer count and sales (0.89)
- Lag_7 (same day last week) is typically the most predictive feature

You can help with:
- Explaining predictions and what drives them
- Interpreting model metrics (MAE, RMSE, R², RMSPE)
- Business recommendations based on forecasts
- Feature importance and what each feature means
- Time series analysis insights
- Improvement suggestions for the forecasting system

Always be concise, professional, and actionable. Format responses with markdown when helpful."""


async def chat(message: str, history: list, context: dict = None) -> str:
    """Send message to Groq API and get response with Rossmann context."""
    if not getattr(settings, "groq_api_key", None):
        return _local_fallback(message, context)

    try:
        import httpx
        
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        
        # Convert history to standard messages format
        for msg in history[-10:]:
            if msg["role"] == "system":
                continue
            messages.append({"role": msg["role"], "content": msg["content"]})
            
        full_message = message
        if context:
            full_message = f"Current prediction context: {context}\n\nUser Message: {message}"
            
        messages.append({"role": "user", "content": full_message})

        payload = {
            "model": getattr(settings, "groq_model", "llama-3.1-8b-instant"),
            "messages": messages,
            "stream": False
        }
        
        headers = {
            "Authorization": f"Bearer {settings.groq_api_key}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                json=payload,
                headers=headers
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]

    except Exception as e:
        logger.error(f"Groq API error: {e}")
        return _local_fallback(message, context)


def _local_fallback(message: str, context: dict = None) -> str:
    """Fallback responses when OpenAI is not configured."""
    msg_lower = message.lower()

    if any(w in msg_lower for w in ["accuracy", "metric", "rmspe", "r2", "mae", "rmse"]):
        info = load_model_info()
        return (
            f"## Model Performance Metrics\n\n"
            f"The LightGBM model achieves excellent performance:\n\n"
            f"| Metric | Value | Meaning |\n"
            f"|--------|-------|--------|\n"
            f"| **R²** | {info['metrics']['R2']:.4f} | 96.9% of sales variance explained |\n"
            f"| **RMSPE** | {info['metrics']['RMSPE']:.4f} | ~9.6% relative error (Kaggle metric) |\n"
            f"| **MAE** | €{info['metrics']['MAE']:.0f} | Average error per day |\n"
            f"| **RMSE** | €{info['metrics']['RMSE']:.0f} | Root mean squared error |\n\n"
            f"The model was tuned using Optuna with 50 trials, optimizing for RMSPE."
        )

    if any(w in msg_lower for w in ["promo", "promotion"]):
        return (
            "## Promotion Impact Analysis\n\n"
            "Promotions are one of the **strongest sales drivers** in the Rossmann dataset:\n\n"
            "- **+40% average sales increase** when a promotion is active\n"
            "- Average sales: ~€4,400 (no promo) → ~€6,100 (with promo)\n"
            "- **Most impactful days**: Mondays and Sundays\n"
            "- **Best store type for promotions**: Type 'b' stores see the highest absolute gains\n\n"
            "> 💡 **Recommendation**: If your store is not running a promotion on a high-traffic day, "
            "consider activating one to maximize revenue."
        )

    if any(w in msg_lower for w in ["feature", "import", "lag", "rolling"]):
        return (
            "## Feature Importance Insights\n\n"
            "The LightGBM model uses **29 features** across 8 groups:\n\n"
            "**Most Important Features (typically):**\n"
            "1. `lag_7` — Sales 7 days ago (same weekday last week) — captures weekly patterns\n"
            "2. `rolling_mean_7` — 7-day rolling average — captures short-term trend\n"
            "3. `rolling_mean_30` — 30-day average — captures long-term trend\n"
            "4. `Store` — Individual store performance varies significantly\n"
            "5. `Promo` — Promotion status has large direct impact\n\n"
            "**Cyclical features** (month_sin, month_cos, dow_sin, etc.) help the model understand "
            "the circular nature of time — December and January are 'close' in the seasonal cycle."
        )

    if any(w in msg_lower for w in ["improve", "better", "suggestion", "next step"]):
        return (
            "## Improvement Suggestions\n\n"
            "Here are key ways to improve the forecasting system:\n\n"
            "1. **More lag features**: Add lag_60, lag_365 (same day last year)\n"
            "2. **Weather data**: Temperature and precipitation affect retail traffic\n"
            "3. **Local events**: City-level events not captured in holidays\n"
            "4. **Price data**: Promotional discount depth affects demand\n"
            "5. **Online inventory integration**: Real-time stock levels\n"
            "6. **Ensemble stacking**: Combine LightGBM + XGBoost + CatBoost\n"
            "7. **Transformer models**: Temporal Fusion Transformer (TFT) for sequence modeling\n\n"
            "The current model already achieves R²=96.9%, so incremental gains require significant data enrichment."
        )

    if any(w in msg_lower for w in ["store type", "storetype", "type b", "type a"]):
        return (
            "## Store Type Analysis\n\n"
            "Rossmann has 4 store types (a, b, c, d):\n\n"
            "| Type | Performance | Description |\n"
            "|------|------------|-------------|\n"
            "| **b** | 🏆 Highest | Premium stores, ~50% more sales than average |\n"
            "| **a** | Good | Standard stores |\n"
            "| **c** | Moderate | Regular format |\n"
            "| **d** | Lower | Smaller format stores |\n\n"
            "Type 'b' stores respond best to promotions. Consider focusing expansion efforts there."
        )

    if any(w in msg_lower for w in ["holiday", "christmas", "december"]):
        return (
            "## Holiday & Seasonal Effects\n\n"
            "**State holidays** significantly impact sales:\n"
            "- 🎄 **Christmas (c)**: Largest sales spike of the year\n"
            "- 🐣 **Easter (b)**: Moderate boost\n"
            "- 📅 **Public holidays (a)**: Mixed effect — some stores close\n\n"
            "**Seasonal patterns:**\n"
            "- Peak: December (holiday shopping)\n"
            "- Low: February (post-holiday dip)\n"
            "- Christmas weeks (48-52) consistently show highest sales\n\n"
            "**School holidays**: +5-10% increase due to family shopping behavior."
        )

    # Default contextual response
    if context and context.get("predicted_sales"):
        sales = context["predicted_sales"]
        return (
            f"Based on your recent prediction of **€{sales:,.0f}**, I can help you interpret this result, "
            f"understand what's driving it, or explore improvement strategies.\n\n"
            f"You can ask me about:\n"
            f"- Why is this prediction high/low?\n"
            f"- How do promotions affect this store?\n"
            f"- What features are most important?\n"
            f"- How to interpret RMSPE and other metrics?"
        )

    return (
        "Hello! I'm **RossmannAI**, your sales forecasting assistant. 🏪\n\n"
        "I can help you with:\n"
        "- 📊 **Interpreting predictions** — What drives your forecast?\n"
        "- 🎯 **Model metrics** — R², RMSPE, MAE explained\n"
        "- 💡 **Business insights** — Promotions, holidays, store types\n"
        "- 🔍 **Feature analysis** — What each input feature means\n"
        "- 📈 **Improvement ideas** — How to make the model even better\n\n"
        "Try asking: *'Why did my prediction come out high?'* or *'What's the best way to boost sales?'*\n\n"
        "> **Note**: Configure your Gemini API key in `.env` for full AI capabilities."
    )
