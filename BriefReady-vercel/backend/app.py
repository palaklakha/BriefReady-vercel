"""Flask server: serves the frontend and exposes POST /api/analyze."""
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request

from ai_service import AIError, analyze

BASE = Path(__file__).resolve().parent
load_dotenv(BASE / ".env")

# Same origin for page and API, so CORS is not needed.
app = Flask(__name__, static_folder=str(BASE.parent / "public"), static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 100_000
MAX_CHARS = 12_000


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.post("/api/analyze")
def analyze_route():
    body = request.get_json(silent=True)
    text = body.get("text") if isinstance(body, dict) else None
    if not isinstance(text, str) or not text.strip():
        return jsonify(error="Paste the client's request first."), 400
    if len(text) > MAX_CHARS:
        return jsonify(error=f"Keep the request under {MAX_CHARS:,} characters."), 400
    try:
        return jsonify(analyze(text.strip()))
    except AIError as e:
        return jsonify(error=str(e)), e.status
    except Exception:
        app.logger.exception("Analysis failed")
        return jsonify(error="Something went wrong on the server."), 500


if __name__ == "__main__":
    app.run(port=5000)
