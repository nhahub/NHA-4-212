"""
ML Predictor — runs inference using the saved LightGBM model.
Generates prediction, confidence intervals, risk level, and recommendations.
"""
import numpy as np
import pandas as pd
import logging
from typing import Any
from app.ml.model_loader import load_model, load_features

logger = logging.getLogger(__name__)


def _risk_level_and_intervals(predicted: float, feature_dict: dict) -> tuple[str, float, float, float]:
    """Calculate risk level based on historical standard deviation and prediction deviation."""
    std = feature_dict.get("rolling_std_7", 0)
    mean = feature_dict.get("rolling_mean_7", 0)
    
    # Coefficient of variation (historical volatility)
    cov = (std / mean) if mean > 0 else 0.1
    
    # Deviation of prediction from recent historical mean
    deviation = abs(predicted - mean) / mean if mean > 0 else 0.1
    
    # Composite risk score
    risk_score = (cov * 0.6) + (deviation * 0.4)
    
    if risk_score > 0.25:
        risk = "HIGH"
        uncertainty_pct = 0.20
    elif risk_score > 0.10:
        risk = "MEDIUM"
        uncertainty_pct = 0.10
    else:
        risk = "LOW"
        uncertainty_pct = 0.05
        
    lower = max(0.0, predicted * (1 - uncertainty_pct))
    upper = predicted * (1 + uncertainty_pct)
    return risk, lower, upper, uncertainty_pct

def _generate_recommendations(feature_dict: dict, predicted_sales: float) -> list[str]:
    """Generate actionable business recommendations from the prediction."""
    recs = []

    if feature_dict.get("Promo", 0) == 0:
        recs.append("Consider running a promotion — promotions boost sales by ~40% on average.")

    if feature_dict.get("IsWeekend", 0) == 1:
        recs.append("Weekend detected — schedule extra staff to handle reduced but steady traffic.")

    if feature_dict.get("StateHoliday", 0) in [1, 2, 3]:
        recs.append("State holiday active — expect a sales surge; ensure sufficient inventory.")

    if feature_dict.get("SchoolHoliday", 0) == 1:
        recs.append("School holiday — family shopping increases; stock up on family-friendly products.")

    dow = feature_dict.get("DayOfWeek", 1)
    if dow == 1:
        recs.append("Monday is historically the highest sales day — maximize store operations today.")

    if predicted_sales > 10000:
        recs.append("High-volume day forecast — deploy additional checkout staff and replenish shelves.")
    elif predicted_sales < 2000:
        recs.append("Low-volume day — ideal time for restocking, deep cleaning, or staff training.")

    comp_days = feature_dict.get("competition_open_days", -1)
    if 0 < comp_days < 180:
        recs.append("New competitor nearby — consider temporary promotions to retain customer loyalty.")

    if not recs:
        recs.append("Standard operations recommended — no special actions required for this forecast.")

    return recs[:4]  # cap at 4


def _explain_prediction(feature_dict: dict, predicted_sales: float) -> str:
    """Generate a natural language explanation of the prediction."""
    store_type_names = {0: "a (standard)", 1: "b (premium)", 2: "c (regular)", 3: "d (small)"}
    store_type = store_type_names.get(feature_dict.get("StoreType", 0), "standard")

    promo_text = "with a promotion running" if feature_dict.get("Promo") else "without any active promotion"
    holiday_text = "on a state holiday" if feature_dict.get("StateHoliday", 0) else ""

    day_names = {1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday", 6: "Saturday", 7: "Sunday"}
    day_name = day_names.get(feature_dict.get("DayOfWeek", 1), "Weekday")

    month_names = {1:"January",2:"February",3:"March",4:"April",5:"May",6:"June",
                   7:"July",8:"August",9:"September",10:"October",11:"November",12:"December"}
    month_name = month_names.get(feature_dict.get("Month", 1), "this month")

    lag7 = feature_dict.get("lag_7", 0)
    trend = "trending upward" if predicted_sales > lag7 else "trending downward"
    if abs(predicted_sales - lag7) < 200:
        trend = "stable"

    return (
        f"Based on the input data, Store {feature_dict.get('Store', '?')} (type {store_type}) "
        f"is forecast to generate €{predicted_sales:,.0f} in sales on {day_name} in {month_name} "
        f"{feature_dict.get('Year', 2015)}, {promo_text}{' ' + holiday_text if holiday_text else ''}. "
        f"Sales are {trend} compared to the same day last week (€{lag7:,.0f}). "
        f"The rolling 7-day average is €{feature_dict.get('rolling_mean_7', 0):,.0f}."
    )


def predict(feature_dict: dict) -> dict[str, Any]:
    """
    Run model inference and return structured prediction result.
    
    Args:
        feature_dict: Dict with all 29 features in correct order.

    Returns:
        Dict with predicted_sales, confidence, risk, recommendations, explanation.
    """
    model = load_model()
    features = load_features()

    # Build DataFrame in the exact feature order the model was trained on
    df = pd.DataFrame([feature_dict])[features]

    # Raw prediction
    raw_pred = float(np.clip(model.predict(df)[0], 0, None))

    # Calculate mathematically driven risk score and confidence intervals
    risk, lower, upper, uncertainty_pct = _risk_level_and_intervals(raw_pred, feature_dict)
    
    recs = _generate_recommendations(feature_dict, raw_pred)
    explanation = _explain_prediction(feature_dict, raw_pred)

    return {
        "predicted_sales": round(raw_pred, 2),
        "confidence_lower": round(lower, 2),
        "confidence_upper": round(upper, 2),
        "confidence_pct": round((1 - uncertainty_pct) * 100, 1),
        "risk_level": risk,
        "recommendations": recs,
        "explanation": explanation,
        "feature_importances": _get_top_features(model, features, feature_dict),
    }


def _get_top_features(model, features: list[str], feature_dict: dict) -> list[dict]:
    """Get top contributing features for this prediction."""
    try:
        importances = model.feature_importances_
        feature_importance_pairs = sorted(
            zip(features, importances), key=lambda x: x[1], reverse=True
        )[:8]
        result = []
        for feat, importance in feature_importance_pairs:
            result.append({
                "feature": feat,
                "importance": round(float(importance), 4),
                "value": feature_dict.get(feat, 0),
            })
        return result
    except Exception:
        return []
