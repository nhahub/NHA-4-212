"""Application configuration and settings."""
from pydantic_settings import BaseSettings
from pathlib import Path
import os


class Settings(BaseSettings):
    # App
    app_name: str = "Rossmann Sales Forecasting AI"
    app_version: str = "1.0.0"
    debug: bool = True

    # Database
    database_url: str = "sqlite+aiosqlite:///./data/forecasting.db"

    # Model paths — resolved relative to backend/
    model_path: str = "../models/final_lgbm_model.pkl"
    scaler_path: str = "../models/scaler.pkl"
    model_info_path: str = "../models/model_info.json"
    features_path: str = "../processed_data/features.json"

    # Groq API
    groq_api_key: str | None = None
    groq_model: str = "llama-3.1-8b-instant"

    # CORS
    allowed_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
