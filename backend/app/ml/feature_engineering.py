"""
Feature engineering pipeline that exactly replicates the notebook's preprocessing.

From the notebook (cells 35, 132, 136, 140, 144):
- Date features: Year, Month, Day, WeekOfYear, Quarter, IsWeekend
- Cyclical encoding: month_sin/cos, dow_sin/cos, woy_sin/cos
- Competition age: competition_open_days
- Promo2 active flag: promo2_active
- Categorical encoding: StoreType (a=0,b=1,c=2,d=3), Assortment (a=0,b=1,c=2),
  StateHoliday (None=0, a=1, b=2, c=3)
"""
import numpy as np
import pandas as pd
from datetime import datetime, date
from typing import Optional


# Encoding maps from notebook cell 144 (LabelEncoder fit on combined train+test)
STORE_TYPE_MAP = {"a": 0, "b": 1, "c": 2, "d": 3}
ASSORTMENT_MAP = {"a": 0, "b": 1, "c": 2}
STATE_HOLIDAY_MAP = {"None": 0, "0": 0, "a": 1, "b": 2, "c": 3}

# Promo2 interval abbreviation map (notebook cell 140)
MONTH_ABBR = {
    1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "May", 6: "Jun",
    7: "Jul", 8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec",
}


def compute_promo2_active(promo2: int, promo_interval: Optional[str], month: int) -> int:
    """Determine if Promo2 is active in the given month (notebook cell 140)."""
    if promo2 == 0 or not promo_interval or promo_interval.lower() == "none":
        return 0
    promo_months = [m.strip() for m in promo_interval.split(",")]
    current_month_abbr = MONTH_ABBR.get(month, "")
    return 1 if current_month_abbr in promo_months else 0


def compute_competition_open_days(
    prediction_date: date,
    competition_open_since_month: Optional[int],
    competition_open_since_year: Optional[int],
) -> float:
    """Compute days since competitor opened (notebook cell 136)."""
    if not competition_open_since_month or not competition_open_since_year:
        return -1.0
    if competition_open_since_month == 0 or competition_open_since_year == 0:
        return -1.0
    try:
        comp_open = date(int(competition_open_since_year), int(competition_open_since_month), 1)
        return float((prediction_date - comp_open).days)
    except Exception:
        return -1.0


def build_feature_vector(
    store: int,
    store_type: str,
    assortment: str,
    competition_distance: float,
    prediction_date: date,
    promo: int,
    promo2: int,
    state_holiday: str,
    school_holiday: int,
    lag_7: float,
    lag_14: float,
    lag_30: float,
    rolling_mean_7: float,
    rolling_mean_30: float,
    rolling_std_7: float,
    promo_interval: Optional[str] = None,
    competition_open_since_month: Optional[int] = None,
    competition_open_since_year: Optional[int] = None,
) -> dict:
    """
    Build the complete 29-feature vector matching the trained model.
    Replicates the notebook's feature engineering pipeline exactly.
    """
    if isinstance(prediction_date, str):
        prediction_date = datetime.strptime(prediction_date, "%Y-%m-%d").date()

    dt = pd.Timestamp(prediction_date)

    # === Time features (notebook cell 35) ===
    year = dt.year
    month = dt.month
    day = dt.day
    week_of_year = dt.isocalendar().week
    quarter = dt.quarter
    day_of_week = dt.dayofweek + 1  # notebook uses 1-7 (Mon=1, Sun=7)
    is_weekend = 1 if day_of_week >= 6 else 0

    # === Cyclical encoding (notebook cell 132) ===
    month_sin = float(np.sin(2 * np.pi * month / 12))
    month_cos = float(np.cos(2 * np.pi * month / 12))
    dow_sin = float(np.sin(2 * np.pi * day_of_week / 7))
    dow_cos = float(np.cos(2 * np.pi * day_of_week / 7))
    woy_sin = float(np.sin(2 * np.pi * week_of_year / 52))
    woy_cos = float(np.cos(2 * np.pi * week_of_year / 52))

    # === Categorical encoding (notebook cell 144) ===
    store_type_enc = STORE_TYPE_MAP.get(str(store_type).lower(), 0)
    assortment_enc = ASSORTMENT_MAP.get(str(assortment).lower(), 0)
    state_holiday_enc = STATE_HOLIDAY_MAP.get(str(state_holiday), 0)

    # === Promo2 active flag (notebook cell 140) ===
    promo2_active = compute_promo2_active(promo2, promo_interval, month)

    # === Competition age (notebook cell 136) ===
    competition_open_days = compute_competition_open_days(
        prediction_date, competition_open_since_month, competition_open_since_year
    )

    # === Assemble feature dict in the exact order from model_info.json ===
    return {
        "Store": int(store),
        "StoreType": store_type_enc,
        "Assortment": assortment_enc,
        "CompetitionDistance": float(competition_distance),
        "DayOfWeek": int(day_of_week),
        "Year": int(year),
        "Month": int(month),
        "Day": int(day),
        "WeekOfYear": int(week_of_year),
        "Quarter": int(quarter),
        "IsWeekend": int(is_weekend),
        "month_sin": month_sin,
        "month_cos": month_cos,
        "dow_sin": dow_sin,
        "dow_cos": dow_cos,
        "woy_sin": woy_sin,
        "woy_cos": woy_cos,
        "Promo": int(promo),
        "Promo2": int(promo2),
        "promo2_active": int(promo2_active),
        "StateHoliday": state_holiday_enc,
        "SchoolHoliday": int(school_holiday),
        "lag_7": float(lag_7),
        "lag_14": float(lag_14),
        "lag_30": float(lag_30),
        "rolling_mean_7": float(rolling_mean_7),
        "rolling_mean_30": float(rolling_mean_30),
        "rolling_std_7": float(rolling_std_7),
        "competition_open_days": competition_open_days,
    }
