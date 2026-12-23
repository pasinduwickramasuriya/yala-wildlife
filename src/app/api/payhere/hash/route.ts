import { NextResponse } from "next/server";
import crypto from "crypto";

const PAYHERE_PRODUCTION_URL = "https://www.payhere.lk/pay/checkout";
const PAYHERE_SANDBOX_URL = "https://sandbox.payhere.lk/pay/checkout";
// const ALLOWED_CURRENCIES = new Set(["LKR", "USD", "GBP", "EUR", "AUD"]);
const ALLOWED_CURRENCIES = new Set([
  "LKR",
  "USD",
]);

function getBaseUrl(req: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  const origin = req.headers.get("origin") || "";
  return origin.replace(/\/+$/, "");
}

function getCheckoutUrl(): string {
  const env = process.env.PAYHERE_ENV?.trim().toLowerCase();
  if (env === "sandbox") return PAYHERE_SANDBOX_URL;
  if (env === "production") return PAYHERE_PRODUCTION_URL;

  const legacyUrl = process.env.NEXT_PUBLIC_PAYHERE_URL?.trim().toLowerCase();
  if (legacyUrl?.includes("sandbox")) return PAYHERE_SANDBOX_URL;

  return PAYHERE_PRODUCTION_URL;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { amount, orderId, currency = "LKR" } = body ?? {};

    if (!orderId || typeof orderId !== "string" || !orderId.trim()) {
      console.warn("[PayHere Hash] Missing or invalid orderId");
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const numericAmount = typeof amount === "number" ? amount : parseFloat(String(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      console.warn(`[PayHere Hash] Invalid amount for orderId=${orderId}`);
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 400 });
    }

    const normalizedCurrency = String(currency).trim().toUpperCase();
    if (!ALLOWED_CURRENCIES.has(normalizedCurrency)) {
      console.warn(`[PayHere Hash] Unsupported currency=${normalizedCurrency} for orderId=${orderId}`);
      return NextResponse.json({ error: "Unsupported currency" }, { status: 400 });
    }

    const merchantId = (
      process.env.PAYHERE_MERCHANT_ID || process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID
    )?.trim();
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET?.trim();

    if (!merchantId || !merchantSecret) {
      console.error("[PayHere Hash] PayHere credentials are not configured");
      return NextResponse.json({ error: "Payment gateway configuration error" }, { status: 500 });
    }

    const baseUrl = getBaseUrl(req);
    if (!baseUrl) {
      console.error("[PayHere Hash] Base URL is not configured");
      return NextResponse.json({ error: "Server URL configuration error" }, { status: 500 });
    }

    // PayHere requires amount formatted to 2 decimal places without thousands separators
    const formattedAmount = numericAmount.toFixed(2);
    const cleanOrderId = orderId.trim();

    // Hash: MD5(merchant_id + order_id + amount + currency + UPPERCASE(MD5(merchant_secret)))
    const hashedSecret = crypto
      .createHash("md5")
      .update(merchantSecret)
      .digest("hex")
      .toUpperCase();
    const hashString = `${merchantId}${cleanOrderId}${formattedAmount}${normalizedCurrency}${hashedSecret}`;
    const hash = crypto
      .createHash("md5")
      .update(hashString)
      .digest("hex")
      .toUpperCase();

    const checkoutUrl = getCheckoutUrl();

    console.log(
      `[PayHere Hash] Initialized orderId=${cleanOrderId} amount=${formattedAmount} currency=${normalizedCurrency} mode=${checkoutUrl.includes("sandbox") ? "sandbox" : "production"
      }`
    );

    return NextResponse.json({
      hash,
      merchantId,
      checkoutUrl,
      orderId: cleanOrderId,
      amount: formattedAmount,
      currency: normalizedCurrency,
      returnUrl: `${baseUrl}/safari-packages?payment=success`,
      cancelUrl: `${baseUrl}/safari-packages?payment=cancelled`,
      notifyUrl: `${baseUrl}/api/payhere/notify`,
    });
  } catch (error) {
    console.error("[PayHere Hash] Error generating hash:", error);
    return NextResponse.json({ error: "Unable to initialize payment" }, { status: 500 });
  }
}
