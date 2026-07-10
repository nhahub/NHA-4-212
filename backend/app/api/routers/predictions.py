"""Prediction API router."""
import csv
import io
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.base import get_db
from app.schemas.prediction import (
    PredictionRequest, PredictionResponse, PredictionHistoryResponse, PredictionHistoryItem
)
from app.services.prediction_service import (
    run_prediction, get_prediction_history, delete_prediction
)

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.post("/predict", response_model=PredictionResponse, summary="Generate Sales Prediction")
async def predict_sales(
    request: PredictionRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a sales forecast for a specific store and date.
    
    Returns predicted sales with confidence intervals, risk level,
    actionable recommendations, and natural language explanation.
    """
    try:
        result = await run_prediction(request, db)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@router.get("/history", response_model=PredictionHistoryResponse, summary="Get Prediction History")
async def prediction_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: int = Query(None),
    risk_level: str = Query(None, pattern="^(LOW|MEDIUM|HIGH)$"),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve paginated prediction history with optional filters."""
    result = await get_prediction_history(
        db, page, page_size, store, risk_level, date_from, date_to
    )

    items = [
        PredictionHistoryItem(
            id=p.id,
            store=p.store,
            date=p.date,
            predicted_sales=p.predicted_sales,
            confidence_lower=p.confidence_lower or 0,
            confidence_upper=p.confidence_upper or 0,
            risk_level=p.risk_level or "MEDIUM",
            promo=p.promo or 0,
            state_holiday=p.state_holiday or "None",
            school_holiday=p.school_holiday or 0,
            created_at=p.created_at.isoformat() if p.created_at else "",
        )
        for p in result["items"]
    ]

    return PredictionHistoryResponse(
        items=items,
        total=result["total"],
        page=result["page"],
        page_size=result["page_size"],
    )


@router.delete("/{prediction_id}", summary="Delete a Prediction")
async def delete_prediction_endpoint(
    prediction_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Delete a prediction from history."""
    success = await delete_prediction(prediction_id, db)
    if not success:
        raise HTTPException(status_code=404, detail="Prediction not found")
    return {"message": "Prediction deleted successfully"}


@router.get("/export", summary="Export History as CSV")
async def export_predictions(
    store: int = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """Export prediction history as CSV download."""
    result = await get_prediction_history(
        db, page=1, page_size=10000, store=store,
        date_from=date_from, date_to=date_to
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID", "Store", "Date", "Predicted Sales", "Lower CI", "Upper CI",
        "Risk Level", "Promo", "State Holiday", "School Holiday", "Created At"
    ])
    for p in result["items"]:
        writer.writerow([
            p.id, p.store, p.date, p.predicted_sales,
            p.confidence_lower, p.confidence_upper, p.risk_level,
            p.promo, p.state_holiday, p.school_holiday,
            p.created_at.isoformat() if p.created_at else "",
        ])

    output.seek(0)
    filename = f"predictions_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
