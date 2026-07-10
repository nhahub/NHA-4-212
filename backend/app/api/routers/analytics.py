"""Analytics API router."""
from fastapi import APIRouter, Depends
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.base import get_db
from app.services.analytics_service import get_analytics
from app.ml.model_loader import load_model_info, load_features

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview", summary="Get Analytics Overview")
async def analytics_overview(store_id: Optional[int] = None, db: AsyncSession = Depends(get_db)):
    """Return full analytics including model metrics, feature importance, trends, and store breakdown."""
    return await get_analytics(db, store_id=store_id)


@router.get("/model-info", summary="Get Model Information")
async def model_info():
    """Return model metadata, hyperparameters, and metrics."""
    info = load_model_info()
    features = load_features()
    return {
        "model_type": info["model_type"],
        "metrics": info["metrics"],
        "best_params": info["best_params"],
        "best_rmspe": info["best_rmspe"],
        "features": features,
        "n_features": len(features),
        "target": "Sales",
        "training_details": {
            "framework": "LightGBM",
            "tuning": "Optuna (50 trials)",
            "validation": "TimeSeriesSplit (5 folds)",
            "metric": "RMSPE (Root Mean Squared Percentage Error)",
            "split": "80/20 time-based",
        },
        "dataset": {
            "name": "Rossmann Store Sales",
            "stores": 1115,
            "period": "Jan 2013 — Jul 2015",
            "source": "Kaggle Competition",
        }
    }
