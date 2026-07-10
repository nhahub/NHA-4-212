"""Pydantic schemas for prediction requests and responses."""
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import date


class PredictionRequest(BaseModel):
    """Input schema for a sales prediction request."""
    # Store identity
    store: int = Field(..., ge=1, le=1115, description="Store ID (1–1115)")
    store_type: str = Field(..., pattern="^[abcd]$", description="Store type: a, b, c, or d")
    assortment: str = Field(..., pattern="^[abc]$", description="Assortment level: a, b, or c")

    # Date & time
    date: str = Field(..., description="Forecast date (YYYY-MM-DD)")

    # Competition
    competition_distance: float = Field(
        ..., ge=0, le=100000, description="Distance to nearest competitor in meters"
    )
    competition_open_since_month: Optional[int] = Field(
        None, ge=1, le=12, description="Month competitor opened"
    )
    competition_open_since_year: Optional[int] = Field(
        None, ge=1900, le=2030, description="Year competitor opened"
    )

    # Promotions
    promo: int = Field(..., ge=0, le=1, description="Is Promo active today? 0=No, 1=Yes")
    promo2: int = Field(0, ge=0, le=1, description="Is store participating in Promo2? 0=No, 1=Yes")
    promo_interval: Optional[str] = Field(
        None, description="Promo2 months e.g. 'Jan,Apr,Jul,Oct'"
    )

    # Holidays
    state_holiday: str = Field(
        "None", description="State holiday: None, a (public), b (Easter), c (Christmas)"
    )
    school_holiday: int = Field(0, ge=0, le=1, description="Is school holiday? 0=No, 1=Yes")

    # Lag features (recent sales history)
    lag_7: float = Field(..., ge=0, description="Sales 7 days ago (same day last week)")
    lag_14: float = Field(..., ge=0, description="Sales 14 days ago")
    lag_30: float = Field(..., ge=0, description="Sales 30 days ago")

    # Rolling stats
    rolling_mean_7: float = Field(..., ge=0, description="7-day rolling average sales")
    rolling_mean_30: float = Field(..., ge=0, description="30-day rolling average sales")
    rolling_std_7: float = Field(0, ge=0, description="7-day rolling standard deviation")

    # Optional note
    notes: Optional[str] = Field(None, max_length=500)

    @field_validator("date")
    @classmethod
    def validate_date(cls, v):
        try:
            from datetime import datetime
            datetime.strptime(v, "%Y-%m-%d")
            return v
        except ValueError:
            raise ValueError("Date must be in YYYY-MM-DD format")

    @field_validator("state_holiday")
    @classmethod
    def validate_state_holiday(cls, v):
        allowed = {"None", "0", "a", "b", "c"}
        if str(v) not in allowed:
            raise ValueError(f"state_holiday must be one of {allowed}")
        return v

    model_config = {
        "json_schema_extra": {
            "example": {
                "store": 1,
                "store_type": "a",
                "assortment": "a",
                "date": "2015-08-15",
                "competition_distance": 1270.0,
                "promo": 1,
                "promo2": 0,
                "state_holiday": "None",
                "school_holiday": 0,
                "lag_7": 5200.0,
                "lag_14": 5050.0,
                "lag_30": 4900.0,
                "rolling_mean_7": 5100.0,
                "rolling_mean_30": 5000.0,
                "rolling_std_7": 320.0,
            }
        }
    }


class FeatureImportance(BaseModel):
    feature: str
    importance: float
    value: float


class PredictionResponse(BaseModel):
    """Output schema for a prediction result."""
    id: Optional[int] = None
    predicted_sales: float
    confidence_lower: float
    confidence_upper: float
    confidence_pct: float
    risk_level: str
    recommendations: List[str]
    explanation: str
    feature_importances: List[FeatureImportance]
    store: int
    date: str
    created_at: Optional[str] = None


class PredictionHistoryItem(BaseModel):
    id: int
    store: int
    date: str
    predicted_sales: float
    confidence_lower: float
    confidence_upper: float
    risk_level: str
    promo: int
    state_holiday: str
    school_holiday: int
    created_at: str

    model_config = {"from_attributes": True}


class PredictionHistoryResponse(BaseModel):
    items: List[PredictionHistoryItem]
    total: int
    page: int
    page_size: int
