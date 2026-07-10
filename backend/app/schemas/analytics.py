"""Pydantic schemas for analytics endpoints."""
from pydantic import BaseModel
from typing import List, Optional


class MetricCard(BaseModel):
    label: str
    value: float
    unit: str
    description: str
    trend: Optional[float] = None  # % change vs last period


class ModelMetrics(BaseModel):
    mae: float
    rmse: float
    r2: float
    rmspe: float
    model_type: str
    n_estimators: int
    learning_rate: float
    max_depth: int
    best_rmspe: float


class FeatureImportanceItem(BaseModel):
    feature: str
    importance: float
    group: str


class DailyTrend(BaseModel):
    date: str
    predicted_sales: float
    store: Optional[int] = None


class StoreBreakdown(BaseModel):
    store: int
    total_predictions: int
    avg_predicted_sales: float
    avg_risk: str


class AnalyticsOverview(BaseModel):
    total_predictions: int
    avg_predicted_sales: float
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    avg_confidence: float
    top_store: Optional[int] = None
    predictions_today: int


class AnalyticsResponse(BaseModel):
    overview: AnalyticsOverview
    model_metrics: ModelMetrics
    feature_importance: List[FeatureImportanceItem]
    daily_trend: List[DailyTrend]
    store_breakdown: List[StoreBreakdown]
