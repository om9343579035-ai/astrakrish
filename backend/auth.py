"""
ASTRAKRISH Authentication & Password Hashing Module.
Uses Python stdlib PBKDF2-HMAC-SHA256 + per-user random salt + hmac.compare_digest
and PyJWT (HS256) for 100% reliable Python 3.13 compatibility on Windows.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import threading
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Tuple

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from database import get_db

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

PBKDF2_ITERATIONS = 200_000
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24 * 7  # 7 days

_raw_secret = (os.getenv("JWT_SECRET") or "").strip().strip('"').strip("'")
if _raw_secret and _raw_secret != "change_this_to_a_long_random_secret":
    JWT_SECRET = _raw_secret
else:
    # Ephemeral secure fallback for local development when JWT_SECRET is not set
    JWT_SECRET = secrets.token_urlsafe(48)
    print(
        "[Auth] WARNING: JWT_SECRET not set in backend/.env — using ephemeral process secret. "
        "Set JWT_SECRET in backend/.env for persistent login sessions across restarts.",
        flush=True,
    )

bearer_scheme = HTTPBearer(auto_error=False)

# Per-account brute-force protection (6 consecutive failures -> 5-minute lockout)
MAX_FAILED_LOGINS = 6
LOGIN_LOCKOUT_SECONDS = 300
MAX_TRACKED_ACCOUNTS = 1024
_FAILED_LOGINS_LOCK = threading.Lock()
_FAILED_LOGINS: Dict[str, Dict[str, float]] = {}


def _prune_failed_logins(now: float) -> None:
    stale = [
        email
        for email, rec in _FAILED_LOGINS.items()
        if now > rec.get("locked_until", 0.0) and now - rec.get("last_attempt", 0.0) > LOGIN_LOCKOUT_SECONDS
    ]
    for email in stale:
        _FAILED_LOGINS.pop(email, None)
    if len(_FAILED_LOGINS) > MAX_TRACKED_ACCOUNTS:
        oldest = sorted(_FAILED_LOGINS.items(), key=lambda kv: kv[1].get("last_attempt", 0.0))
        for email, _ in oldest[: len(_FAILED_LOGINS) - MAX_TRACKED_ACCOUNTS]:
            _FAILED_LOGINS.pop(email, None)


def check_login_lockout(email: str) -> None:
    """Raise HTTP 429 if this email is currently under temporary brute-force lockout."""
    key = email.strip().lower()
    now = time.monotonic()
    with _FAILED_LOGINS_LOCK:
        _prune_failed_logins(now)
        rec = _FAILED_LOGINS.get(key)
        if not rec:
            return
        locked_until = rec.get("locked_until", 0.0)
        if now < locked_until:
            retry_after = max(1, int(locked_until - now))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many failed login attempts. Account temporarily locked — retry in {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )


def record_failed_login(email: str) -> None:
    key = email.strip().lower()
    now = time.monotonic()
    with _FAILED_LOGINS_LOCK:
        _prune_failed_logins(now)
        rec = _FAILED_LOGINS.get(key)
        if not rec or now - rec.get("last_attempt", 0.0) > LOGIN_LOCKOUT_SECONDS:
            rec = {"count": 0.0, "last_attempt": now, "locked_until": 0.0}
        rec["count"] = rec.get("count", 0.0) + 1.0
        rec["last_attempt"] = now
        if rec["count"] >= MAX_FAILED_LOGINS:
            rec["locked_until"] = now + LOGIN_LOCKOUT_SECONDS
        _FAILED_LOGINS[key] = rec


def clear_failed_logins(email: str) -> None:
    key = email.strip().lower()
    with _FAILED_LOGINS_LOCK:
        _FAILED_LOGINS.pop(key, None)


def hash_password(password: str) -> Tuple[str, str]:
    """Return (password_hash_hex, salt_hex) using PBKDF2-HMAC-SHA256."""
    salt_bytes = secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_bytes,
        PBKDF2_ITERATIONS,
    )
    return derived.hex(), salt_bytes.hex()


def verify_password(password: str, stored_hash_hex: str, stored_salt_hex: str) -> bool:
    """Constant-time password verification against stored PBKDF2 hash and salt."""
    try:
        salt_bytes = bytes.fromhex(stored_salt_hex)
        expected_bytes = bytes.fromhex(stored_hash_hex)
    except ValueError:
        return False

    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_bytes,
        PBKDF2_ITERATIONS,
    )
    return hmac.compare_digest(derived, expected_bytes)


def create_access_token(user_id: int, email: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=JWT_EXPIRE_HOURS)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return dict(payload)
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc


def safe_user_dict(row: Any) -> Dict[str, Any]:
    pref_lang = "en"
    try:
        pref_lang = row["preferred_language"] or "en"
    except (KeyError, IndexError, TypeError):
        pref_lang = "en"
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "preferred_mode": row["preferred_mode"],
        "preferred_theme": row["preferred_theme"],
        "preferred_language": pref_lang,
        "created_at": row["created_at"],
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """FastAPI dependency enforcing a valid Bearer JWT and returning the safe user dict."""
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_access_token(credentials.credentials)
    raw_sub = payload.get("sub")
    if raw_sub is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload.",
        )

    try:
        user_id = int(raw_sub)
    except (TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identifier in token.",
        ) from exc

    with get_db() as conn:
        row = conn.execute(
            """
            SELECT id, name, email, preferred_mode, preferred_theme, preferred_language, created_at
            FROM users
            WHERE id = ?
            """,
            (user_id,),
        ).fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account not found.",
        )

    return safe_user_dict(row)
