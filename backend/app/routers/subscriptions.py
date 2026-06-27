"""Subscription and pay-per-view purchase endpoints.

Payment providers (M-Pesa / Stripe) are mocked here behind a clean interface so
the flow works end-to-end in development. Swap `process_payment` for real
gateway calls in production.
"""

from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Match, PpvPurchase, Subscription, SubscriptionPlan, User
from ..schemas import PpvRequest, SubscribeRequest, SubscriptionOut
from ..services import PLAN_PRICES_KES, has_active_ppv, utcnow

router = APIRouter(prefix="/api/subscriptions", tags=["subscriptions"])


def process_payment(provider: str, amount: float, reference: str) -> bool:
    """Mock payment gateway. Returns True on success.

    Production: integrate Safaricom Daraja (M-Pesa STK push) and Stripe here.
    """
    return amount >= 0  # always succeeds in the mock


@router.get("/me", response_model=list[SubscriptionOut])
def my_subscriptions(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stmt = select(Subscription).where(Subscription.user_id == user.id).order_by(
        Subscription.started_at.desc()
    )
    return list(db.execute(stmt).scalars().all())


@router.post("/subscribe", response_model=SubscriptionOut)
def subscribe(payload: SubscribeRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if payload.plan == SubscriptionPlan.free:
        raise HTTPException(status_code=400, detail="Free plan does not require payment")

    amount = PLAN_PRICES_KES[payload.plan]
    if not process_payment(payload.provider, amount, f"sub:{user.id}:{payload.plan.value}"):
        raise HTTPException(status_code=402, detail="Payment failed")

    # Deactivate prior active subscriptions.
    for sub in user.subscriptions:
        sub.is_active = False

    sub = Subscription(
        user_id=user.id,
        plan=payload.plan,
        expiry_date=utcnow() + timedelta(days=30),
        amount=amount,
        provider=payload.provider,
        is_active=True,
    )
    user.subscription_plan = payload.plan
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


@router.post("/cancel")
def cancel(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    for sub in user.subscriptions:
        sub.is_active = False
    user.subscription_plan = SubscriptionPlan.free
    db.commit()
    return {"status": "cancelled", "plan": "free"}


@router.post("/ppv")
def buy_ppv(payload: PpvRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    match = db.get(Match, payload.match_id)
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    if has_active_ppv(db, user.id, match.id):
        return {"status": "already_purchased", "match_id": match.id}

    if not process_payment(payload.provider, match.ppv_price, f"ppv:{user.id}:{match.id}"):
        raise HTTPException(status_code=402, detail="Payment failed")

    purchase = PpvPurchase(
        user_id=user.id,
        match_id=match.id,
        amount=match.ppv_price,
        provider=payload.provider,
    )
    db.add(purchase)
    db.commit()
    return {"status": "purchased", "match_id": match.id, "amount": match.ppv_price}
