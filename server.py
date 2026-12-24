"""
Бэкенд для Telegram Mini App игры «Не урони!» (epi-c).
Фиксирует игроков, хранит игровой прогресс и формирует рейтинги:
день / неделя / месяц / год.

Запуск:
  export BOT_TOKEN="123456:ABC..."
  export ALLOWED_ORIGINS="https://don254av-lang.github.io"
  uvicorn server:app --host 0.0.0.0 --port 8080
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import sqlite3
from datetime import datetime, timezone
from typing import Any, Literal, Optional
from urllib.parse import parse_qsl

from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DB_PATH = os.getenv("DB_PATH", "game.db")
BOT_TOKEN = os.getenv("BOT_TOKEN", "")
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "https://don254av-lang.github.io").split(",")
    if o.strip()
]

app = FastAPI(title="Epi-C Game Backend", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS players (
                tg_id       INTEGER PRIMARY KEY,
                username    TEXT,
                first_name  TEXT,
                last_name   TEXT,
                best_score  INTEGER NOT NULL DEFAULT 0,
                total_games INTEGER NOT NULL DEFAULT 0,
                coins       INTEGER NOT NULL DEFAULT 0,
                skin        INTEGER NOT NULL DEFAULT 0,
                color       INTEGER NOT NULL DEFAULT 0,
                state_json  TEXT    NOT NULL DEFAULT '{}',
                created_at  TEXT    NOT NULL,
                updated_at  TEXT    NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                tg_id        INTEGER NOT NULL,
                score        INTEGER NOT NULL,
                coins_earned INTEGER NOT NULL DEFAULT 0,
                duration_sec REAL    NOT NULL DEFAULT 0,
                played_at    TEXT    NOT NULL,
                FOREIGN KEY (tg_id) REFERENCES players(tg_id)
            );

            CREATE INDEX IF NOT EXISTS idx_sessions_played_at ON sessions(played_at);
            CREATE INDEX IF NOT EXISTS idx_sessions_tg_id ON sessions(tg_id);
            CREATE INDEX IF NOT EXISTS idx_players_best ON players(best_score DESC);
            """
        )


init_db()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def verify_init_data(init_data: str) -> dict[str, Any]:
    """
    Проверяет подпись Telegram WebApp initData (HMAC-SHA256) и возвращает объект user.
    """
    if not BOT_TOKEN:
        raise HTTPException(status_code=500, detail="BOT_TOKEN is not configured")
    if not init_data:
        raise HTTPException(status_code=401, detail="Missing initData")

    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", None)
    if not received_hash:
        raise HTTPException(status_code=401, detail="Missing hash in initData")

    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
    secret_key = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
    calculated_hash = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()

    if not hmac.compare_digest(calculated_hash, received_hash):
        raise HTTPException(status_code=401, detail="Invalid initData signature")

    user_raw = pairs.get("user")
    if not user_raw:
        raise HTTPException(status_code=401, detail="No user in initData")
    return json.loads(user_raw)


def upsert_player(conn: sqlite3.Connection, user: dict[str, Any]) -> int:
    tg_id = int(user["id"])
    ts = now_iso()
    conn.execute(
        """
        INSERT INTO players (tg_id, username, first_name, last_name, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(tg_id) DO UPDATE SET
            username   = excluded.username,
            first_name = excluded.first_name,
            last_name  = excluded.last_name,
            updated_at = excluded.updated_at
        """,
        (
            tg_id,
            user.get("username"),
            user.get("first_name"),
            user.get("last_name"),
            ts,
            ts,
        ),
    )
    return tg_id


def period_start_iso(period: Literal["day", "week", "month", "year"]) -> str:
    now = datetime.now(timezone.utc)
    if period == "day":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "week":
        start = (now.replace(hour=0, minute=0, second=0, microsecond=0))
        start = start.fromordinal(start.toordinal() - now.weekday())
        start = start.replace(tzinfo=timezone.utc)
    elif period == "month":
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    else:  # year
        start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    return start.isoformat(timespec="seconds")


class SyncPayload(BaseModel):
    initData: str
    best: int = Field(default=0, ge=0, le=100000)
    coins: int = Field(default=0, ge=0, le=10000000)
    skin: int = Field(default=0, ge=0, le=100)
    color: int = Field(default=0, ge=0, le=100)
    state: dict[str, Any] = Field(default_factory=dict)


class ScorePayload(BaseModel):
    initData: str
    score: int = Field(ge=0, le=100000)
    coins_earned: int = Field(default=0, ge=0, le=10000)
    duration_sec: float = Field(default=0.0, ge=0.0, le=7200.0)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/game/sync")
def sync_player(payload: SyncPayload) -> dict[str, Any]:
    """
    Вызывается при открытии игры и после покупок/смены скина.
    Сохраняет профиль и прогресс игрока в БД.
    """
    user = verify_init_data(payload.initData)
    ts = now_iso()

    with db() as conn:
        tg_id = upsert_player(conn, user)
        row = conn.execute("SELECT * FROM players WHERE tg_id = ?", (tg_id,)).fetchone()
        new_best = max(row["best_score"], payload.best)

        conn.execute(
            """
            UPDATE players
            SET best_score = ?,
                coins = ?,
                skin = ?,
                color = ?,
                state_json = ?,
                updated_at = ?
            WHERE tg_id = ?
            """,
            (
                new_best,
                payload.coins,
                payload.skin,
                payload.color,
                json.dumps(payload.state, ensure_ascii=False),
                ts,
                tg_id,
            ),
        )
        updated = conn.execute("SELECT * FROM players WHERE tg_id = ?", (tg_id,)).fetchone()

    return {
        "tg_id": updated["tg_id"],
        "best_score": updated["best_score"],
        "total_games": updated["total_games"],
        "coins": updated["coins"],
        "skin": updated["skin"],
        "color": updated["color"],
        "state": json.loads(updated["state_json"] or "{}"),
    }


@app.post("/api/game/score")
def submit_score(payload: ScorePayload) -> dict[str, Any]:
    """
    Вызывается по окончании каждой партии.
    Записывает сессию в sessions и обновляет рекорд и счётчик игр.
    """
    user = verify_init_data(payload.initData)
    ts = now_iso()

    with db() as conn:
        tg_id = upsert_player(conn, user)
        conn.execute(
            """
            INSERT INTO sessions (tg_id, score, coins_earned, duration_sec, played_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (tg_id, payload.score, payload.coins_earned, payload.duration_sec, ts),
        )
        conn.execute(
            """
            UPDATE players
            SET best_score = MAX(best_score, ?),
                total_games = total_games + 1,
                updated_at = ?
            WHERE tg_id = ?
            """,
            (payload.score, ts, tg_id),
        )
        row = conn.execute(
            "SELECT best_score, total_games FROM players WHERE tg_id = ?", (tg_id,)
        ).fetchone()

    return {
        "ok": True,
        "best_score": row["best_score"],
        "total_games": row["total_games"],
        "is_new_best": payload.score >= row["best_score"] and payload.score > 0,
    }


@app.get("/api/leaderboard")
def leaderboard(
    period: Literal["day", "week", "month", "year"] = Query(default="day"),
    limit: int = Query(default=20, ge=1, le=100),
    x_init_data: Optional[str] = Header(default=None, alias="X-Init-Data"),
) -> dict[str, Any]:
    """
    Таблица лидеров за выбранный период:
      - day:   сегодня (с 00:00 UTC)
      - week:  текущая неделя (с понедельника 00:00 UTC)
      - month: текущий месяц (с 1 числа 00:00 UTC)
      - year:  текущий год (с 1 января 00:00 UTC)
    """
    since = period_start_iso(period)
    with db() as conn:
        rows = conn.execute(
            """
            SELECT
                p.tg_id,
                p.username,
                p.first_name,
                MAX(s.score) AS best_score,
                COUNT(s.id)  AS games_count
            FROM sessions s
            JOIN players p ON p.tg_id = s.tg_id
            WHERE s.played_at >= ?
            GROUP BY p.tg_id
            ORDER BY best_score DESC, games_count DESC
            LIMIT ?
            """,
            (since, limit),
        ).fetchall()

        me: Optional[dict[str, Any]] = None
        if x_init_data:
            try:
                user = verify_init_data(x_init_data)
                my_id = int(user["id"])
                my_row = conn.execute(
                    """
                    SELECT MAX(score) AS best_score, COUNT(id) AS games_count
                    FROM sessions
                    WHERE tg_id = ? AND played_at >= ?
                    """,
                    (my_id, since),
                ).fetchone()
                if my_row and my_row["best_score"] is not None:
                    higher = conn.execute(
                        """
                        SELECT COUNT(*) AS cnt FROM (
                            SELECT tg_id, MAX(score) AS best
                            FROM sessions
                            WHERE played_at >= ?
                            GROUP BY tg_id
                            HAVING best > ?
                        )
                        """,
                        (since, my_row["best_score"]),
                    ).fetchone()["cnt"]
                    me = {
                        "rank": higher + 1,
                        "best_score": my_row["best_score"],
                        "games_count": my_row["games_count"],
                    }
            except HTTPException:
                me = None

    items = [
        {
            "rank": idx,
            "tg_id": r["tg_id"],
            "name": r["first_name"] or (f"@{r['username']}" if r["username"] else f"Игрок {r['tg_id']}"),
            "username": r["username"],
            "best_score": r["best_score"],
            "games_count": r["games_count"],
        }
        for idx, r in enumerate(rows, start=1)
    ]
    return {"period": period, "since": since, "items": items, "me": me}
