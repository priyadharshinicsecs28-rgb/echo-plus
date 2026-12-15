from datetime import datetime, timezone
from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database.db import Base


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    message_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    timestamp: Mapped[int] = mapped_column(Integer, nullable=False)
    direction: Mapped[str] = mapped_column(String(16), nullable=False, index=True)  # 'sent' | 'received'
    transmission_status: Mapped[str] = mapped_column(String(32), nullable=False)
    authentication_status: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    def to_dict(self):
        return {
            "id": self.id,
            "message_id": self.message_id,
            "category": self.category,
            "message": self.message,
            "timestamp": self.timestamp,
            "direction": self.direction,
            "transmission_status": self.transmission_status,
            "authentication_status": self.authentication_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
