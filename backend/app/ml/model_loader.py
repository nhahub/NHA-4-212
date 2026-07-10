"""Load and cache the LightGBM model, scaler, and feature list."""
import joblib
import json
import logging
from pathlib import Path
from functools import lru_cache
from app.core.config import settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def load_model():
    """Load the trained LightGBM model (cached)."""
    path = Path(settings.model_path)
    if not path.exists():
        # Try relative to the script location
        path = Path(__file__).parent.parent.parent.parent / "models" / "final_lgbm_model.pkl"
    logger.info(f"Loading model from {path}")
    model = joblib.load(path)
    logger.info("Model loaded successfully")
    return model


@lru_cache(maxsize=1)
def load_scaler():
    """Load the scaler (cached)."""
    path = Path(settings.scaler_path)
    if not path.exists():
        path = Path(__file__).parent.parent.parent.parent / "models" / "scaler.pkl"
    logger.info(f"Loading scaler from {path}")
    return joblib.load(path)


@lru_cache(maxsize=1)
def load_features() -> list[str]:
    """Load feature list (cached)."""
    path = Path(settings.features_path)
    if not path.exists():
        path = Path(__file__).parent.parent.parent.parent / "processed_data" / "features.json"
    with open(path) as f:
        data = json.load(f)
    return data["features"]


@lru_cache(maxsize=1)
def load_model_info() -> dict:
    """Load model metadata (cached)."""
    path = Path(settings.model_info_path)
    if not path.exists():
        path = Path(__file__).parent.parent.parent.parent / "models" / "model_info.json"
    with open(path) as f:
        return json.load(f)
