/**
 * BP Tech Inventory Management System
 * Stripe Embedded Checkout (Checkout Form SDK - Dahlia)
 */

let activeCheckoutInstance = null;

const STRIPE_APPEARANCE = {
    theme: "night",
    labels: "above",
    inputs: "spaced",
    variables: {
        borderRadius: "6px",
        colorBackground: "#1f2937",
        colorDanger: "#f87171",
        colorPrimary: "#3b82f6",
        colorSuccess: "#10b981",
        colorText: "#f9fafb",
        colorTextSecondary: "#d1d5db",
        colorTextPlaceholder: "#9ca3af",
        fontFamily: "Noto Sans, system-ui, sans-serif",
        fontSizeBase: "15px",
        spacingUnit: "4px",
    },
};

async function openStripeCheckout() {
    const cart = typeof getCart === "function" ? getCart() : [];
    if (!cart || cart.length === 0) {
        alert("Your cart is empty! Please add items before paying with Stripe.");
        return;
    }

    const modal = document.getElementById("stripeCheckoutModal");
    const container = document.getElementById("checkout-form");
    const errorEl = document.getElementById("stripeCheckoutError");
    if (!modal || !container) return;

    if (typeof toggleCartDrawer === "function") {
        const drawer = document.getElementById("cartDrawer");
        if (drawer && drawer.classList.contains("open")) {
            toggleCartDrawer();
        }
    }

    errorEl.style.display = "none";
    errorEl.textContent = "";
    container.innerHTML = `<p style="color: #9ca3af;">Loading Stripe Checkout...</p>`;
    modal.style.display = "flex";

    try {
        const apiBase = typeof CONFIG !== "undefined" ? CONFIG.API_BASE_URL : "http://127.0.0.1:8000/api";
        const items = cart.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
        }));
        const response = await fetch(`${apiBase}/create-checkout-session`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items }),
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Failed to initialize Stripe Checkout session.");
        }

        const publishableKey = data.publishable_key || "<your-publishable-key>";
        const stripe = Stripe(publishableKey);

        if (activeCheckoutInstance && typeof activeCheckoutInstance.destroy === "function") {
            activeCheckoutInstance.destroy();
        }

        container.innerHTML = "";
        const checkout = stripe.initCheckoutFormSdk({
            clientSecret: data.client_secret,
            appearance: STRIPE_APPEARANCE,
        });
        activeCheckoutInstance = checkout;

        const form = checkout.createForm({ layout: "expanded" });
        form.mount("#checkout-form");

        const loadActionsResult = await checkout.loadActions();
        if (loadActionsResult.type === "success") {
            form.on("confirm", async (event) => {
                errorEl.style.display = "none";
                errorEl.textContent = "";
                try {
                    const result = await loadActionsResult.actions.confirm({ formConfirmEvent: event });
                    if (result && result.type === "error" && result.error) {
                        errorEl.textContent = result.error.message || "Payment could not be confirmed.";
                        errorEl.style.display = "block";
                    }
                } catch (error) {
                    console.error("Payment confirmation error:", error);
                    errorEl.textContent = error.message || "Payment confirmation failed.";
                    errorEl.style.display = "block";
                }
            });
        } else if (loadActionsResult.type === "error") {
            errorEl.textContent = loadActionsResult.error?.message || "Unable to load checkout actions.";
            errorEl.style.display = "block";
        }
    } catch (err) {
        console.error("Stripe Checkout init error:", err);
        container.innerHTML = "";
        errorEl.textContent = err.message || "Unable to load Stripe Checkout.";
        errorEl.style.display = "block";
    }
}

function closeStripeCheckout() {
    const modal = document.getElementById("stripeCheckoutModal");
    if (modal) modal.style.display = "none";
}
