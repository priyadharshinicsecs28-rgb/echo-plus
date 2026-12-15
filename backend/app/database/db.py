from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


db = SQLAlchemy(model_class=Base)

DEFAULT_SETTINGS = {
    "signal_volume": "0.85",
    "baud_rate": "16",
    "max_timestamp_skew_sec": "300",
    "auto_save_alerts": "true",
    "sound_feedback": "true",
}


def init_db(app):
    """Initialize SQLite database tables and seed default non-secret settings."""
    db.init_app(app)
    with app.app_context():
        from app.models.alert import Alert  # noqa: F401
        from app.models.security_event import SecurityEvent  # noqa: F401
        from app.models.setting import Setting

        db.create_all()

        for key, value in DEFAULT_SETTINGS.items():
            existing = db.session.query(Setting).filter_by(setting_key=key).first()
            if not existing:
                db.session.add(Setting(setting_key=key, setting_value=value))
        db.session.commit()
