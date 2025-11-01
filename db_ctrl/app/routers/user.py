from __future__ import annotations
from typing import Optional, List, Dict, Any, Tuple
from fastapi import APIRouter, Depends, HTTPException, Body, Query, Path
from pydantic import BaseModel, Field
from ..storage import fetch_json_rows, execute_sql, fetch_sql
from app.auth import clerk_auth_guard, _is_admin, _identity
from datetime import datetime, timezone, date, timedelta
import os

router = APIRouter(prefix="", tags=["user"])

# ---------- Models ----------
class ProfileIn(BaseModel):
    title: Optional[str] = None
    firstname: Optional[str] = None
    middlename: Optional[str] = None
    lastname: Optional[str] = None
    email: Optional[str] = None
    organisation: Optional[str] = None
    department: Optional[str] = None
    position: Optional[str] = None
    orcid: Optional[str] = None
    member_since: Optional[str] = Field(None, description="YYYY-MM-DD")
    bio: Optional[str] = None
    preferred_queue: Optional[str] = None

class InterestsIn(BaseModel):
    interests: List[str] = Field(..., min_items=1)

class MarkReadIn(BaseModel):
    ids: Optional[List[int]] = Field(None, description="Notification IDs to mark read")
    all: Optional[bool] = Field(False, description="Mark ALL notifications as read")

class NotificationCreate(BaseModel):
    message: str = Field(..., min_length=1)
    job_id: Optional[str] = Field(None, description="Public job id, e.g. ss5270.gadi-pbs")

class NotificationBulkCreate(BaseModel):
    notifications: List[NotificationCreate] = Field(..., min_items=1)

class ActivityCreate(BaseModel):
    activity_type: str = Field(..., min_length=1, description="Short, e.g. 'profile updated'")

class ActivityBulkCreate(BaseModel):
    activities: List[ActivityCreate] = Field(..., min_items=1)

# ---------- Helpers ----------
def _require_auth(credentials) -> dict:
    if not clerk_auth_guard or not credentials:
        raise HTTPException(401, "Auth required")
    return credentials.decoded

def _get_uid(user_id_lc: str) -> Optional[int]:
    rows = fetch_json_rows("hpc_user", where_sql="LOWER(user_id) = %s", params=[user_id_lc], order_sql="LIMIT 1")
    return rows[0]["uid"] if rows else None

_ALLOWED_FIELDS = [
    "title", "firstname", "middlename", "lastname", "email",
    "organisation", "department", "position", "orcid",
    "member_since", "bio", "preferred_queue"
]

def _upsert_user(user_id_lc: str, data: Dict[str, Any]) -> None:
    cols, vals, sets = [], [], []
    for k in _ALLOWED_FIELDS:
        if k in data and data[k] is not None:
            cols.append(k)
            vals.append(data[k])
            sets.append(f"{k}=EXCLUDED.{k}")
    if not cols:
        # ensure row exists
        execute_sql(
            "INSERT INTO hpc_user (user_id) VALUES (LOWER(%s)) ON CONFLICT (user_id) DO NOTHING",
            (user_id_lc,)
        )
        return
    
    cols_sql = ", ".join(["user_id"] + cols)
    ph = ", ".join(["%s"] * (1 + len(cols)))
    sets_sql = ", ".join(sets + ["last_modify_on = NOW()"])
    sql = f"""
    INSERT INTO hpc_user ({cols_sql})
    VALUES ({ph})
    ON CONFLICT (user_id) DO UPDATE SET {sets_sql}
    """
    execute_sql(sql, tuple([user_id_lc] + vals))

def _profile_payload(user_id_lc: str) -> dict:
    dash = fetch_json_rows("vw_hpc_user_dashboard", where_sql="LOWER(user_id) = %s", params=[user_id_lc], order_sql="LIMIT 1")
    summary = fetch_json_rows("vw_user_summary", where_sql="LOWER(user_id) = %s", params=[user_id_lc], order_sql="LIMIT 1")
    cpu7 = fetch_json_rows("vw_cpu_efficiency_last7d", where_sql="LOWER(user_id) = %s", params=[user_id_lc], order_sql="ORDER BY day ASC")
    mem7 = fetch_json_rows("vw_mem_ratio_last7d", where_sql="LOWER(user_id) = %s", params=[user_id_lc], order_sql="ORDER BY day ASC")

    # Also fetch current interests for quick editing
    uid = _get_uid(user_id_lc)
    interests = []
    if uid is not None:
        interests = [r["interest"] for r in fetch_json_rows("hpc_user_interest", where_sql="uid = %s", params=[uid], order_sql="ORDER BY interest ASC")]

    return {
        "dashboard": dash[0] if dash else {"user_id": user_id_lc},
        "summary": summary[0] if summary else {"user_id": user_id_lc, "total_jobs": 0, "active_jobs": 0, "avg_cpu_efficiency": None, "avg_mem_utilized": None},
        "metrics_last7d": {
            "cpu_efficiency": cpu7,
            "mem_utilization": mem7,
        },
        "interests": interests,
    }


def _ensure_user_exists(user_id_lc: str) -> int:
    # Ensure a row exists in hpc_user and return uid.
    uid = _get_uid(user_id_lc)
    if uid is None:
        _upsert_user(user_id_lc, {})  # creates minimal row
        uid = _get_uid(user_id_lc)
    return uid

# ---------- Endpoints ----------

# === User Profile ===
@router.get("/profile", summary="Get my profile + dashboard + recent metrics")
def get_my_profile(credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    return _profile_payload(user)

@router.put("/profile", summary="Create or update my profile")
def put_my_profile(
    payload: ProfileIn,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    _upsert_user(user, payload.dict(exclude_unset=True))
    return {"status": "ok", "user_id": user, "profile": _profile_payload(user)}

@router.patch("/profile", summary="Update my profile")
def patch_my_profile(
    payload: ProfileIn,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    _upsert_user(user, payload.dict(exclude_unset=True))
    return {"status": "ok", "user_id": user, "profile": _profile_payload(user)}

# === User Interests ===
@router.post("/profile/interests", summary="Add one or more interests")
def add_my_interests(
    payload: InterestsIn,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _get_uid(user)
    if uid is None:
        # create a minimal user row first
        _upsert_user(user, {})
        uid = _get_uid(user)

    to_add = sorted({i.strip() for i in payload.interests if i and i.strip()})
    if not to_add:
        raise HTTPException(400, "No valid interests provided")

    for i in to_add:
        execute_sql(
            "INSERT INTO hpc_user_interest (uid, interest) VALUES (%s, %s) ON CONFLICT DO NOTHING",
            (uid, i)
        )
    return {"status": "ok", "user_id": user, "interests": to_add}

@router.delete("/profile/interests/{interest}", summary="Remove one interest")
def remove_my_interest(
    interest: str = Path(...),
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _get_uid(user)
    if uid is None:
        raise HTTPException(404, "Profile not found")
    execute_sql("DELETE FROM hpc_user_interest WHERE uid = %s AND interest = %s", (uid, interest))
    return {"status": "ok", "user_id": user, "removed": interest}

# === User Notifications ===
@router.get("/profile/notifications", summary="List my notifications")
def list_my_notifications(
    only_unread: bool = Query(False),
    limit: int = Query(20, ge=1, le=20),
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _get_uid(user)
    if uid is None:
        return {"items": [], "count": 0}
    where = "uid = %s" + (" AND read = FALSE" if only_unread else "")
    rows = fetch_json_rows("hpc_user_notification", where_sql=where, params=[uid], order_sql="ORDER BY created_at DESC")
    return {"items": rows[:limit], "count": len(rows[:limit])}

@router.post("/profile/notifications/mark-read", summary="Mark notifications as read")
def mark_my_notifications_read(
    payload: MarkReadIn,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _get_uid(user)
    if uid is None:
        raise HTTPException(404, "Profile not found")

    if payload.all:
        execute_sql("UPDATE hpc_user_notification SET read = TRUE WHERE uid = %s AND read = FALSE", (uid,))
        return {"status": "ok", "scope": "all"}
    if not payload.ids:
        raise HTTPException(400, "Provide ids or set all=true")

    # Build a safe IN (...) list
    placeholders = ", ".join(["%s"] * len(payload.ids))
    sql = f"UPDATE hpc_user_notification SET read = TRUE WHERE uid = %s AND notification_id IN ({placeholders})"
    execute_sql(sql, tuple([uid] + payload.ids))
    return {"status": "ok", "updated": len(payload.ids)}

@router.post("/profile/notifications", summary="Create a notification")
def create_my_notification(
    payload: NotificationCreate,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _ensure_user_exists(user)

    # Minimal schema insert (uid, message). Assuming no extra JSON fields needed.
    execute_sql(
        "INSERT INTO hpc_user_notification (uid, message) VALUES (%s, %s)",
        (uid, payload.message)
    )

    return { "status": "ok" }


@router.delete("/profile/notifications/{notification_id}", summary="Delete one notification")
def delete_my_notification(
    notification_id: int,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _get_uid(user)
    if uid is None:
        raise HTTPException(404, "Profile not found")

    # Ensure the notification belongs to me
    owned = fetch_sql(
        "SELECT 1 FROM hpc_user_notification WHERE notification_id = %s AND uid = %s LIMIT 1",
        (notification_id, uid),
    )
    if not owned:
        raise HTTPException(404, "Notification not found")

    execute_sql("DELETE FROM hpc_user_notification WHERE notification_id = %s AND uid = %s", (notification_id, uid))
    return {"status": "ok", "deleted_id": notification_id}

# === User Activities ===
@router.get("/profile/activity", summary="My recent activities")
def list_my_activity(
    limit: int = Query(20, ge=1, le=200),
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _get_uid(user)
    if uid is None:
        return {"items": [], "count": 0}
    rows = fetch_json_rows("hpc_user_activity", where_sql="uid = %s", params=[uid], order_sql="ORDER BY activity_time DESC")
    return {"items": rows[:limit], "count": len(rows[:limit])}

@router.post("/profile/activity", summary="Record an activity")
def add_my_activity(
    payload: ActivityCreate,
    credentials = Depends(clerk_auth_guard) if clerk_auth_guard else None
):
    decoded = _require_auth(credentials)
    user = _identity(decoded).lower()
    uid = _ensure_user_exists(user)

    # Minimal schema insert (uid, activity_type). Assuming no extra JSON fields needed.
    execute_sql(
        "INSERT INTO hpc_user_activity (uid, activity_type) VALUES (%s, %s)",
        (uid, payload.activity_type),
    )
    return {"status": "ok", "user_id": user, "activity_type": payload.activity_type}

