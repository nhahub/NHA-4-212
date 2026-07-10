"""FastAPI application entry point."""
import logging
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.database.base import create_tables
from app.api.routers import predictions, analytics, assistant
from app.ml.model_loader import load_model, load_features, load_model_info

# Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info("🚀 Starting Rossmann Sales Forecasting API...")

    # Create DB tables
    await create_tables()
    logger.info("✅ Database tables created")

    # Pre-load model into cache
    try:
        load_model()
        load_features()
        load_model_info()
        logger.info("✅ ML model loaded and cached")
    except Exception as e:
        logger.error(f"❌ Model loading failed: {e}")

    yield

    logger.info("👋 Shutting down...")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="""
## Rossmann Sales Forecasting AI Platform

Production-grade ML API for predicting daily Rossmann store sales using a tuned LightGBM model.

### Key Features
- 🔮 **Sales Prediction** — LightGBM model with R²=96.9%
- 📊 **Analytics** — Prediction statistics, model metrics, feature importance
- 🤖 **AI Assistant** — Context-aware forecasting chatbot
- 📜 **History** — Persistent prediction log with export
    """,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# === CORS ===
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# === Request timing middleware ===
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.perf_counter()
    response = await call_next(request)
    process_time = time.perf_counter() - start_time
    response.headers["X-Process-Time"] = f"{process_time:.4f}s"
    return response


# === Global exception handler ===
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal error occurred. Please try again."},
    )


# === Routers ===
app.include_router(predictions.router, prefix="/api/v1")
app.include_router(analytics.router, prefix="/api/v1")
app.include_router(assistant.router, prefix="/api/v1")


# === Health check ===
@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.app_name,
        "version": settings.app_version,
    }


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Rossmann Sales Forecasting API",
        "version": settings.app_version,
        "docs": "/docs",
    }
