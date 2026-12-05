"""
BP Tech Inventory Management System
Stripe Embedded Checkout Router
"""

import stripe
from fastapi import APIRouter, HTTPException
from app.config import STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, DOMAIN

stripe.api_key = STRIPE_SECRET_KEY
stripe.api_version = "2026-03-25.dahlia"

router = APIRouter(prefix="/api", tags=["Checkout"])


@router.post("/create-checkout-session")
def create_checkout_session():
    """Create a Stripe Checkout Session for the embedded payment form."""
    if not STRIPE_SECRET_KEY or STRIPE_SECRET_KEY.endswith("..."):
        raise HTTPException(
            status_code=500,
            detail="STRIPE_SECRET_KEY is not configured in backend/.env.",
        )

    # TODO: Set mode to "subscription" if selling recurring products.
    mode = "payment"

    session_params = {
        "ui_mode": "form",
        "mode": mode,
        "billing_address_collection": "required",
        "phone_number_collection": {"enabled": False},
        "automatic_tax": {"enabled": False},
        "submit_type": "auto",
        "shipping_address_collection": {"allowed_countries": ["MY"]},
        "name_collection": {"individual": {"enabled": True}},
        "integration_identifier": "custom_embedded_web_0001",
        "return_url": f"{DOMAIN}/return.html?session_id={{CHECKOUT_SESSION_ID}}",
        "line_items": [{"price": "price_...", "quantity": 1}],
    }

    if mode == "subscription":
        session_params["payment_method_collection"] = "always"

    try:
        session = stripe.checkout.Session.create(**session_params)
        return {
            "client_secret": session.client_secret,
            "publishable_key": STRIPE_PUBLISHABLE_KEY,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/checkout-session/{session_id}")
def get_checkout_session_status(session_id: str):
    """Retrieve Checkout Session status for the return page."""
    try:
        session = stripe.checkout.Session.retrieve(session_id)
        return {
            "status": session.status,
            "payment_status": session.payment_status,
            "customer_email": session.customer_details.email if session.customer_details else None,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
