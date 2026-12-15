from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from sqlalchemy import or_
from app.database.db import db
from app.models.alert import Alert
from app.models.security_event import SecurityEvent
from app.models.setting import Setting

api_bp = Blueprint("api", __name__, url_prefix="/api")

FORBIDDEN_SETTING_SUBSTRINGS = ("secret", "password", "token", "private_key", "hmac_key")
VALID_DIRECTIONS = ("sent", "received")
VALID_AUTH_STATUSES = (
    "verified",
    "invalid_hmac",
    "expired_timestamp",
    "replay_detected",
    "invalid_frame",
    "pending",
)


@api_bp.route("/health", methods=["GET"])
def health_check():
    return jsonify(
        {
            "status": "ok",
            "service": "PROJECT ECHO+ Backend",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    ), 200


@api_bp.route("/alerts", methods=["GET"])
def get_alerts():
    query = db.session.query(Alert)

    direction = request.args.get("direction")
    if direction and direction in VALID_DIRECTIONS:
        query = query.filter(Alert.direction == direction)

    category = request.args.get("category")
    if category:
        query = query.filter(Alert.category == category)

    auth_status = request.args.get("authentication_status")
    if auth_status:
        query = query.filter(Alert.authentication_status == auth_status)

    search = request.args.get("search", "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Alert.message.ilike(pattern),
                Alert.message_id.ilike(pattern),
                Alert.category.ilike(pattern),
            )
        )

    limit = request.args.get("limit", type=int)
    query = query.order_by(Alert.created_at.desc())
    if limit and limit > 0:
        query = query.limit(min(limit, 500))

    alerts = query.all()
    return jsonify({"alerts": [a.to_dict() for a in alerts], "count": len(alerts)}), 200


@api_bp.route("/alerts/<int:alert_id>", methods=["GET"])
def get_alert_by_id(alert_id):
    alert = db.session.get(Alert, alert_id)
    if not alert:
        return jsonify({"error": "Alert not found"}), 404
    return jsonify({"alert": alert.to_dict()}), 200


@api_bp.route("/alerts", methods=["POST"])
def create_alert():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be valid JSON"}), 400

    required_fields = [
        "message_id",
        "category",
        "message",
        "timestamp",
        "direction",
        "transmission_status",
        "authentication_status",
    ]
    missing = [f for f in required_fields if f not in data or data[f] in (None, "")]
    if missing:
        return jsonify({"error": f"Missing required fields: {', '.join(missing)}"}), 400

    if data["direction"] not in VALID_DIRECTIONS:
        return jsonify({"error": "direction must be 'sent' or 'received'"}), 400

    if data["authentication_status"] not in VALID_AUTH_STATUSES:
        return jsonify({"error": "Invalid authentication_status"}), 400

    try:
        ts_val = int(data["timestamp"])
    except (TypeError, ValueError):
        return jsonify({"error": "timestamp must be an integer Unix epoch"}), 400

    alert = Alert(
        message_id=str(data["message_id"])[:64],
        category=str(data["category"])[:64],
        message=str(data["message"]),
        timestamp=ts_val,
        direction=data["direction"],
        transmission_status=str(data["transmission_status"])[:32],
        authentication_status=data["authentication_status"],
    )
    db.session.add(alert)

    # Record a corresponding security event
    event_data = data.get("security_event")
    if isinstance(event_data, dict):
        sec_event = SecurityEvent(
            message_id=alert.message_id,
            event_type=str(event_data.get("event_type", "ALERT_LOGGED"))[:64],
            description=str(event_data.get("description", f"Alert {alert.direction} ({alert.authentication_status})")),
            validation_status=str(event_data.get("validation_status", "valid" if alert.authentication_status == "verified" else "rejected"))[:32],
        )
    else:
        is_verified = alert.authentication_status == "verified"
        sec_event = SecurityEvent(
            message_id=alert.message_id,
            event_type="AUTH_SUCCESS" if is_verified else f"AUTH_{alert.authentication_status.upper()}",
            description=f"{alert.direction.capitalize()} alert [{alert.category}] - status: {alert.authentication_status}",
            validation_status="valid" if is_verified else "rejected",
        )
    db.session.add(sec_event)
    db.session.commit()

    return jsonify({"alert": alert.to_dict(), "security_event": sec_event.to_dict()}), 201


@api_bp.route("/security/events", methods=["GET"])
def get_security_events():
    query = db.session.query(SecurityEvent)

    validation_status = request.args.get("validation_status")
    if validation_status:
        query = query.filter(SecurityEvent.validation_status == validation_status)

    event_type = request.args.get("event_type")
    if event_type:
        query = query.filter(SecurityEvent.event_type == event_type)

    limit = request.args.get("limit", type=int)
    query = query.order_by(SecurityEvent.created_at.desc())
    if limit and limit > 0:
        query = query.limit(min(limit, 500))

    events = query.all()
    return jsonify({"events": [e.to_dict() for e in events], "count": len(events)}), 200


@api_bp.route("/statistics", methods=["GET"])
def get_statistics():
    total_sent = db.session.query(Alert).filter_by(direction="sent").count()
    total_received = db.session.query(Alert).filter_by(direction="received").count()
    verified_alerts = db.session.query(Alert).filter_by(authentication_status="verified").count()
    rejected_alerts = db.session.query(Alert).filter(
        Alert.authentication_status.in_(
            ["invalid_hmac", "expired_timestamp", "replay_detected", "invalid_frame"]
        )
    ).count()
    security_events_count = db.session.query(SecurityEvent).count()
    recent_alerts = db.session.query(Alert).order_by(Alert.created_at.desc()).limit(5).all()

    return jsonify(
        {
            "total_sent": total_sent,
            "total_received": total_received,
            "verified_alerts": verified_alerts,
            "rejected_alerts": rejected_alerts,
            "security_events_count": security_events_count,
            "recent_activity": [a.to_dict() for a in recent_alerts],
        }
    ), 200


@api_bp.route("/settings", methods=["GET"])
def get_settings():
    settings = db.session.query(Setting).order_by(Setting.setting_key.asc()).all()
    return jsonify(
        {
            "settings": {s.setting_key: s.setting_value for s in settings},
            "items": [s.to_dict() for s in settings],
        }
    ), 200


@api_bp.route("/settings", methods=["POST"])
def update_settings():
    data = request.get_json(silent=True)
    if not data or not isinstance(data, dict):
        return jsonify({"error": "Request body must be a JSON object"}), 400

    # Support either {"settings": {...}} or flat {"key": "value"}
    payload = data.get("settings") if isinstance(data.get("settings"), dict) else data

    updated = []
    for key, value in payload.items():
        key_str = str(key).strip()
        if not key_str:
            continue
        lower_key = key_str.lower()
        if any(sub in lower_key for sub in FORBIDDEN_SETTING_SUBSTRINGS):
            return (
                jsonify(
                    {
                        "error": f"Forbidden setting key '{key_str}': authentication secrets must never be stored in ordinary settings."
                    }
                ),
                400,
            )

        setting = db.session.query(Setting).filter_by(setting_key=key_str).first()
        if setting:
            setting.setting_value = str(value)
        else:
            setting = Setting(setting_key=key_str, setting_value=str(value))
            db.session.add(setting)
        updated.append(setting)

    db.session.commit()
    return jsonify({"updated": [s.to_dict() for s in updated]}), 200
