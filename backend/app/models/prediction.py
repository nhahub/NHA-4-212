"""Prediction ORM model."""
from sqlalchemy import Column, Integer, Float, String, DateTime, JSON, Boolean
from sqlalchemy.sql import func
from app.database.base import Base


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Input features
    store = Column(Integer, nullable=False)
    store_type = Column(String(1))
    assortment = Column(String(1))
    date = Column(String(10), nullable=False)
    day_of_week = Column(Integer)
    promo = Column(Integer, default=0)
    promo2 = Column(Integer, default=0)
    state_holiday = Column(String(10), default="None")
    school_holiday = Column(Integer, default=0)
    competition_distance = Column(Float)
    lag_7 = Column(Float)
    lag_14 = Column(Float)
    lag_30 = Column(Float)
    rolling_mean_7 = Column(Float)
    rolling_mean_30 = Column(Float)
    rolling_std_7 = Column(Float)

    # Output
    predicted_sales = Column(Float, nullable=False)
    confidence_lower = Column(Float)
    confidence_upper = Column(Float)
    risk_level = Column(String(20))

    # Metadata
    model_version = Column(String(50), default="LightGBM-v1")
    notes = Column(String(500), nullable=True)
    input_features = Column(JSON)
