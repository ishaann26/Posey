import json
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from auth import (
    create_access_token,
    get_current_user_id,
    hash_password,
    verify_password,
)
from database import get_db, init_db
from models import (
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    SessionCreateRequest,
)

app = FastAPI(
    title="POSEY Biomechanics API",
    description="Privacy-first backend for POSEY athlete profiles, analysis sessions, and performance reports.",
    version="1.0.0",
)

_extra_origins = [
    o.strip()
    for o in os.environ.get("POSEY_CORS_ORIGINS", "").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        *_extra_origins,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


def _serialize_user(row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "age": row["age"],
        "preferred_sport": row["preferred_sport"],
        "playing_level": row["playing_level"],
        "avatar_data": row["avatar_data"],
        "created_at": row["created_at"],
    }


def _serialize_session(row, include_series: bool = True) -> Dict[str, Any]:
    data: Dict[str, Any] = {
        "id": row["id"],
        "user_id": row["user_id"],
        "title": row["title"],
        "session_type": row["session_type"],
        "sport": row["sport"],
        "source_type": row["source_type"],
        "started_at": row["started_at"],
        "ended_at": row["ended_at"],
        "duration_sec": row["duration_sec"],
        "avg_confidence": row["avg_confidence"],
        "sample_count": row["sample_count"],
        "summary": json.loads(row["summary_json"]),
        "observations": json.loads(row["observations_json"]),
        "insights": json.loads(row["insights_json"]),
        "limitations": json.loads(row["limitations_json"]),
        "snapshot_data": row["snapshot_data"],
        "created_at": row["created_at"],
    }
    if include_series:
        data["time_series"] = json.loads(row["time_series_json"])
    else:
        data["time_series"] = []
    return data


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "posey-api",
        "privacy_mode": "client-side-cv",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        cur = conn.execute(
            """
            INSERT INTO users (email, password_hash, name, age, preferred_sport, playing_level, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                email,
                hash_password(payload.password),
                payload.name.strip(),
                payload.age,
                payload.preferred_sport,
                payload.playing_level,
                now,
            ),
        )
        user_id = cur.lastrowid
        user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    token = create_access_token(user_id, email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    with get_db() as conn:
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@app.get("/api/auth/me")
def get_me(user_id: int = Depends(get_current_user_id)):
    with get_db() as conn:
        user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return _serialize_user(user)


@app.put("/api/profile")
def update_profile(payload: ProfileUpdateRequest, user_id: int = Depends(get_current_user_id)):
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.age is not None:
        updates["age"] = payload.age
    if payload.preferred_sport is not None:
        updates["preferred_sport"] = payload.preferred_sport
    if payload.playing_level is not None:
        updates["playing_level"] = payload.playing_level
    if payload.avatar_data is not None:
        # Guard against huge payloads (>2MB data url)
        if len(payload.avatar_data) > 2_500_000:
            raise HTTPException(status_code=413, detail="Avatar image is too large (max ~1.5 MB).")
        updates["avatar_data"] = payload.avatar_data

    with get_db() as conn:
        if updates:
            set_clause = ", ".join(f"{col} = ?" for col in updates.keys())
            values = list(updates.values()) + [user_id]
            conn.execute(f"UPDATE users SET {set_clause} WHERE id = ?", values)
        user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return _serialize_user(user)


@app.get("/api/sessions")
def list_sessions(
    sport: str = Query(default=""),
    session_type: str = Query(default=""),
    include_series: bool = Query(default=False),
    user_id: int = Depends(get_current_user_id),
):
    query = "SELECT * FROM sessions WHERE user_id = ?"
    params: list[Any] = [user_id]
    if sport:
        query += " AND sport = ?"
        params.append(sport)
    if session_type:
        query += " AND session_type = ?"
        params.append(session_type)
    query += " ORDER BY created_at DESC"
    with get_db() as conn:
        rows = conn.execute(query, params).fetchall()
    return [_serialize_session(r, include_series=include_series) for r in rows]


@app.get("/api/sessions/{session_id}")
def get_session(session_id: str, user_id: int = Depends(get_current_user_id)):
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM sessions WHERE id = ? AND user_id = ?",
            (session_id, user_id),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Session not found.")
    return _serialize_session(row, include_series=True)


@app.post("/api/sessions", status_code=status.HTTP_201_CREATED)
def create_session(payload: SessionCreateRequest, user_id: int = Depends(get_current_user_id)):
    sid = payload.id or str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO sessions (
                id, user_id, title, session_type, sport, source_type,
                started_at, ended_at, duration_sec, avg_confidence, sample_count,
                summary_json, time_series_json, observations_json, insights_json,
                limitations_json, snapshot_data, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sid,
                user_id,
                payload.title.strip(),
                payload.session_type,
                payload.sport,
                payload.source_type,
                payload.started_at,
                payload.ended_at,
                payload.duration_sec,
                payload.avg_confidence,
                payload.sample_count,
                json.dumps(payload.summary),
                json.dumps(payload.time_series),
                json.dumps(payload.observations),
                json.dumps(payload.insights),
                json.dumps(payload.limitations),
                payload.snapshot_data,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM sessions WHERE id = ?", (sid,)).fetchone()
    return _serialize_session(row, include_series=True)


@app.delete("/api/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(session_id: str, user_id: int = Depends(get_current_user_id)):
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM sessions WHERE id = ? AND user_id = ?",
            (session_id, user_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Session not found.")
    return None


@app.delete("/api/sessions", status_code=status.HTTP_204_NO_CONTENT)
def delete_all_sessions(user_id: int = Depends(get_current_user_id)):
    with get_db() as conn:
        conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
    return None
