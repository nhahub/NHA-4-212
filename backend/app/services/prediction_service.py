"""Prediction service — orchestrates feature engineering, ML inference, and DB persistence."""
import logging
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func
from app.ml.feature_engineering import build_feature_vector
from app.ml.predictor import predict
from app.models.prediction import Prediction
from app.schemas.prediction import PredictionRequest, PredictionResponse

logger = logging.getLogger(__name__)


async def run_prediction(
    request: PredictionRequest, db: AsyncSession
) -> PredictionResponse:
    """Build features, run inference, persist to DB, return result."""
    # 1. Build the 29-feature vector
    feature_dict = build_feature_vector(
        store=request.store,
        store_type=request.store_type,
        assortment=request.assortment,
        competition_distance=request.competition_distance,
        prediction_date=request.date,
        promo=request.promo,
        promo2=request.promo2,
        state_holiday=request.state_holiday,
        school_holiday=request.school_holiday,
        lag_7=request.lag_7,
        lag_14=request.lag_14,
        lag_30=request.lag_30,
        rolling_mean_7=request.rolling_mean_7,
        rolling_mean_30=request.rolling_mean_30,
        rolling_std_7=request.rolling_std_7,
        promo_interval=request.promo_interval,
        competition_open_since_month=request.competition_open_since_month,
        competition_open_since_year=request.competition_open_since_year,
    )

    # 2. Run model inference
    result = predict(feature_dict)

    # 3. Persist to database
    db_record = Prediction(
        store=request.store,
        store_type=request.store_type,
        assortment=request.assortment,
        date=request.date,
        day_of_week=feature_dict.get("DayOfWeek"),
        promo=request.promo,
        promo2=request.promo2,
        state_holiday=request.state_holiday,
        school_holiday=request.school_holiday,
        competition_distance=request.competition_distance,
        lag_7=request.lag_7,
        lag_14=request.lag_14,
        lag_30=request.lag_30,
        rolling_mean_7=request.rolling_mean_7,
        rolling_mean_30=request.rolling_mean_30,
        rolling_std_7=request.rolling_std_7,
        predicted_sales=result["predicted_sales"],
        confidence_lower=result["confidence_lower"],
        confidence_upper=result["confidence_upper"],
        risk_level=result["risk_level"],
        notes=request.notes,
        input_features=feature_dict,
    )
    db.add(db_record)
    await db.flush()
    await db.refresh(db_record)

    from app.schemas.prediction import FeatureImportance
    return PredictionResponse(
        id=db_record.id,
        predicted_sales=result["predicted_sales"],
        confidence_lower=result["confidence_lower"],
        confidence_upper=result["confidence_upper"],
        confidence_pct=result["confidence_pct"],
        risk_level=result["risk_level"],
        recommendations=result["recommendations"],
        explanation=result["explanation"],
        feature_importances=[
            FeatureImportance(**fi) for fi in result["feature_importances"]
        ],
        store=request.store,
        date=request.date,
        created_at=db_record.created_at.isoformat() if db_record.created_at else None,
    )


async def get_prediction_history(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    store: int = None,
    risk_level: str = None,
    date_from: str = None,
    date_to: str = None,
) -> dict:
    """Retrieve paginated prediction history with optional filters."""
    query = select(Prediction).order_by(desc(Prediction.created_at))

    if store:
        query = query.where(Prediction.store == store)
    if risk_level:
        query = query.where(Prediction.risk_level == risk_level.upper())
    if date_from:
        query = query.where(Prediction.date >= date_from)
    if date_to:
        query = query.where(Prediction.date <= date_to)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Paginate
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)
    result = await db.execute(query)
    items = result.scalars().all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


async def delete_prediction(prediction_id: int, db: AsyncSession) -> bool:
    """Delete a prediction by ID."""
    result = await db.execute(
        select(Prediction).where(Prediction.id == prediction_id)
    )
    prediction = result.scalar_one_or_none()
    if not prediction:
        return False
    await db.delete(prediction)
    return True
