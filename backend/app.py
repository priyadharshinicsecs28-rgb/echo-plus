import os
from flask import Flask, jsonify
from flask_cors import CORS
from app.database.db import init_db
from app.routes.api import api_bp


def create_app(test_config=None):
    app = Flask(__name__)

    base_dir = os.path.abspath(os.path.dirname(__file__))
    default_db_path = os.path.join(base_dir, "echo_plus.db")

    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{default_db_path}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    if test_config:
        app.config.update(test_config)

    CORS(app, resources={r"/api/*": {"origins": "*"}})
    init_db(app)
    app.register_blueprint(api_bp)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "Internal server error"}), 500

    return app


if __name__ == "__main__":
    application = create_app()
    application.run(host="0.0.0.0", port=5000, debug=True)
