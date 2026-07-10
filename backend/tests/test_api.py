"""Backend API tests."""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
import sys, os

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.main import app


@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


@pytest.mark.asyncio
async def test_root():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/")
    assert response.status_code == 200


@pytest.mark.asyncio
async def test_predict_valid():
    payload = {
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
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/predictions/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "predicted_sales" in data
    assert data["predicted_sales"] > 0
    assert data["risk_level"] in ["LOW", "MEDIUM", "HIGH"]
    assert len(data["recommendations"]) > 0


@pytest.mark.asyncio
async def test_predict_invalid_store():
    payload = {
        "store": 9999,  # Out of range
        "store_type": "a",
        "assortment": "a",
        "date": "2015-08-15",
        "competition_distance": 1270.0,
        "promo": 1,
        "lag_7": 5200.0,
        "lag_14": 5050.0,
        "lag_30": 4900.0,
        "rolling_mean_7": 5100.0,
        "rolling_mean_30": 5000.0,
        "rolling_std_7": 320.0,
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/predictions/predict", json=payload)
    assert response.status_code == 422  # Validation error


@pytest.mark.asyncio
async def test_predict_invalid_date():
    payload = {
        "store": 1,
        "store_type": "a",
        "assortment": "a",
        "date": "not-a-date",
        "competition_distance": 1270.0,
        "promo": 1,
        "lag_7": 5200.0,
        "lag_14": 5050.0,
        "lag_30": 4900.0,
        "rolling_mean_7": 5100.0,
        "rolling_mean_30": 5000.0,
        "rolling_std_7": 320.0,
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/predictions/predict", json=payload)
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_prediction_history_empty():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/v1/predictions/history")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data


@pytest.mark.asyncio
async def test_model_info():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/v1/analytics/model-info")
    assert response.status_code == 200
    data = response.json()
    assert data["model_type"] == "LightGBM"
    assert "metrics" in data
    assert data["metrics"]["R2"] > 0.9


@pytest.mark.asyncio
async def test_assistant_chat():
    payload = {"message": "What is the model accuracy?", "history": []}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/assistant/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert len(data["reply"]) > 0
