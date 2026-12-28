import base64
import hashlib
import hmac
import json
import os
import time

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer


security = HTTPBearer(auto_error=False)

TOKEN_LIFETIME = 3600


def create_token(username: str) -> str:
    secret = os.getenv("ADMIN_TOKEN_SECRET")

    if not secret:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured.",
        )

    payload = {
        "sub": username,
        "exp": int(time.time()) + TOKEN_LIFETIME,
    }

    encoded = base64.urlsafe_b64encode(
        json.dumps(payload).encode()
    ).decode().rstrip("=")

    signature = hmac.new(
        secret.encode(),
        encoded.encode(),
        hashlib.sha256,
    ).digest()

    signed = base64.urlsafe_b64encode(signature).decode().rstrip("=")

    return f"{encoded}.{signed}"


def require_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Admin authentication required.",
        )

    secret = os.getenv("ADMIN_TOKEN_SECRET")

    if not secret:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured.",
        )

    try:
        encoded, supplied_signature = credentials.credentials.split(".")

        expected_signature = base64.urlsafe_b64encode(
            hmac.new(
                secret.encode(),
                encoded.encode(),
                hashlib.sha256,
            ).digest()
        ).decode().rstrip("=")

        if not hmac.compare_digest(
            supplied_signature,
            expected_signature,
        ):
            raise ValueError("Invalid signature")

        padded = encoded + "=" * (-len(encoded) % 4)
        payload = json.loads(
            base64.urlsafe_b64decode(padded)
        )

        if payload.get("exp", 0) < time.time():
            raise ValueError("Token expired")

        if payload.get("sub") != os.getenv("ADMIN_USERNAME"):
            raise ValueError("Invalid user")

        return payload["sub"]

    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired admin token.",
        )
