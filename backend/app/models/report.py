"""Report ORM model."""
from sqlalchemy import Column, Integer, String, DateTime, JSON
from sqlalchemy.sql import func
from app.database.base import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    title = Column(String(200))
    report_type = Column(String(50))  # "prediction", "analytics", "summary"
    data = Column(JSON)
    file_path = Column(String(500), nullable=True)
