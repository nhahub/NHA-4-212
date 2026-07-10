"""Analytics service — aggregates prediction statistics and model metrics."""
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta
from app.models.prediction import Prediction
from app.ml.model_loader import load_model_info, load_features

logger = logging.getLogger(__name__)


from typing import Optional

async def get_analytics(db: AsyncSession, store_id: Optional[int] = None) -> dict:
    """Aggregate prediction stats and return full analytics payload."""
    now = datetime.utcnow()
    today_str = now.strftime("%Y-%m-%d")

    # === Overview stats ===
    total_result = await db.execute(select(func.count(Prediction.id)))
    total_predictions = total_result.scalar() or 0

    avg_sales_result = await db.execute(select(func.avg(Prediction.predicted_sales)))
    avg_predicted_sales = float(avg_sales_result.scalar() or 0)

    # Risk counts
    risk_counts = {}
    for risk in ["LOW", "MEDIUM", "HIGH"]:
        r = await db.execute(
            select(func.count(Prediction.id)).where(Prediction.risk_level == risk)
        )
        risk_counts[risk] = r.scalar() or 0

    # Today's predictions
    today_count_result = await db.execute(
        select(func.count(Prediction.id)).where(
            func.date(Prediction.created_at) == today_str
        )
    )
    predictions_today = today_count_result.scalar() or 0

    # Top store
    top_store_result = await db.execute(
        select(Prediction.store, func.avg(Prediction.predicted_sales).label("avg_sales"))
        .group_by(Prediction.store)
        .order_by(desc("avg_sales"))
        .limit(1)
    )
    top_store_row = top_store_result.first()
    top_store = top_store_row[0] if top_store_row else None

    overview = {
        "total_predictions": total_predictions,
        "avg_predicted_sales": round(avg_predicted_sales, 2),
        "high_risk_count": risk_counts.get("HIGH", 0),
        "medium_risk_count": risk_counts.get("MEDIUM", 0),
        "low_risk_count": risk_counts.get("LOW", 0),
        "avg_confidence": 90.0,
        "top_store": top_store,
        "predictions_today": predictions_today,
    }

    # === Model metrics from model_info.json ===
    info = load_model_info()
    model_metrics = {
        "mae": info["metrics"]["MAE"],
        "rmse": info["metrics"]["RMSE"],
        "r2": info["metrics"]["R2"],
        "rmspe": info["metrics"]["RMSPE"],
        "model_type": info["model_type"],
        "n_estimators": info["best_params"]["n_estimators"],
        "learning_rate": info["best_params"]["learning_rate"],
        "max_depth": info["best_params"]["max_depth"],
        "best_rmspe": info["best_rmspe"],
    }

    # === Feature importance from model ===
    feature_groups = {
        "Store": ["Store", "StoreType", "Assortment", "CompetitionDistance"],
        "Time": ["DayOfWeek", "Year", "Month", "Day", "WeekOfYear", "Quarter", "IsWeekend"],
        "Cyclical": ["month_sin", "month_cos", "dow_sin", "dow_cos", "woy_sin", "woy_cos"],
        "Promotion": ["Promo", "Promo2", "promo2_active"],
        "Holiday": ["StateHoliday", "SchoolHoliday"],
        "Lag": ["lag_7", "lag_14", "lag_30"],
        "Rolling": ["rolling_mean_7", "rolling_mean_30", "rolling_std_7"],
        "Competition": ["competition_open_days"],
    }

    try:
        model = __import__("app.ml.model_loader", fromlist=["load_model"]).load_model()
        features = load_features()
        importances = model.feature_importances_
        feature_importance = []
        for feat, imp in zip(features, importances):
            group = next(
                (g for g, feats in feature_groups.items() if feat in feats), "Other"
            )
            feature_importance.append({
                "feature": feat,
                "importance": round(float(imp), 4),
                "group": group,
            })
        feature_importance.sort(key=lambda x: x["importance"], reverse=True)
    except Exception as e:
        logger.warning(f"Could not compute feature importance: {e}")
        feature_importance = []

    # === Daily trend (last 30 days of predictions) ===
    trend_query = select(
        Prediction.date,
        func.avg(Prediction.predicted_sales).label("avg_sales"),
        func.max(Prediction.risk_level).label("risk_level")
    )
    if store_id is not None:
        trend_query = trend_query.where(Prediction.store == store_id)
        
    trend_query = trend_query.group_by(Prediction.date).order_by(Prediction.date).limit(30)
    
    trend_result = await db.execute(trend_query)
    daily_trend = [
        {
            "date": str(row[0]), 
            "predicted_sales": round(float(row[1]), 2),
            "risk_level": row[2]
        }
        for row in trend_result.all()
    ]

    # === Store breakdown ===
    store_result = await db.execute(
        select(
            Prediction.store,
            func.count(Prediction.id).label("total"),
            func.avg(Prediction.predicted_sales).label("avg_sales"),
        )
        .group_by(Prediction.store)
        .order_by(desc("avg_sales"))
        .limit(10)
    )
    store_breakdown = [
        {
            "store": row[0],
            "total_predictions": row[1],
            "avg_predicted_sales": round(float(row[2]), 2),
            "avg_risk": "MEDIUM",
        }
        for row in store_result.all()
    ]

    return {
        "overview": overview,
        "model_metrics": model_metrics,
        "feature_importance": feature_importance,
        "daily_trend": daily_trend,
        "store_breakdown": store_breakdown,
    }
