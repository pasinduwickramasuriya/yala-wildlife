import { NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";

// Bounded in-memory idempotency cache to prevent duplicate processing of identical IPN callbacks
const processedNotifications = new Set<string>();
const MAX_CACHE_SIZE = 1000;

function markProcessed(key: string): boolean {
  if (processedNotifications.has(key)) {
    return false;
  }
  if (processedNotifications.size >= MAX_CACHE_SIZE) {
    const firstKey = processedNotifications.values().next().value;
    if (firstKey) processedNotifications.delete(firstKey);
  }
  processedNotifications.add(key);
  return true;
}

const STATUS_LABELS: Record<string, string> = {
  "2": "SUCCESS",
  "0": "PENDING",
  "-1": "CANCELED",
  "-2": "FAILED",
  "-3": "CHARGEDBACK",
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const merchant_id = String(formData.get("merchant_id") ?? "").trim();
    const order_id = String(formData.get("order_id") ?? "").trim();
    const payment_id = String(formData.get("payment_id") ?? "").trim();
    const payhere_amount = String(formData.get("payhere_amount") ?? "").trim();
    const payhere_currency = String(formData.get("payhere_currency") ?? "").trim();
    const status_code = String(formData.get("status_code") ?? "").trim();
    const md5sig = String(formData.get("md5sig") ?? "").trim().toUpperCase();
    const custom_1 = String(formData.get("custom_1") ?? "").trim();
    const custom_2 = String(formData.get("custom_2") ?? "").trim();

    if (!merchant_id || !order_id || !payhere_amount || !payhere_currency || !status_code || !md5sig) {
      console.warn(`[PayHere Notify] Missing required notification fields for order_id=${order_id || "unknown"}`);
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const expectedMerchantId = (
      process.env.PAYHERE_MERCHANT_ID || process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID
    )?.trim();
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET?.trim();

    if (!merchantSecret || !expectedMerchantId) {
      console.error("[PayHere Notify] PayHere credentials are not configured");
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    if (merchant_id !== expectedMerchantId) {
      console.error(`[PayHere Notify] Merchant ID mismatch for order_id=${order_id}`);
      return NextResponse.json({ error: "Invalid merchant" }, { status: 400 });
    }

    // Verify signature: MD5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPERCASE(MD5(merchant_secret)))
    const hashedSecret = crypto
      .createHash("md5")
      .update(merchantSecret)
      .digest("hex")
      .toUpperCase();
    const hashString = `${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${hashedSecret}`;
    const expectedMd5sig = crypto
      .createHash("md5")
      .update(hashString)
      .digest("hex")
      .toUpperCase();

    if (expectedMd5sig !== md5sig) {
      console.error(`[PayHere Notify] Signature verification failed for order_id=${order_id}`);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const idempotencyKey = `${order_id}:${payment_id || "nopid"}:${status_code}`;
    if (!markProcessed(idempotencyKey)) {
      console.log(`[PayHere Notify] Duplicate notification ignored: ${idempotencyKey}`);
      return NextResponse.json({ success: true, duplicate: true });
    }

    const statusLabel = STATUS_LABELS[status_code] || `UNKNOWN(${status_code})`;
    console.log(
      `[PayHere Notify] Verified order_id=${order_id} payment_id=${payment_id} status=${statusLabel} amount=${payhere_amount} ${payhere_currency}`
    );

    if (status_code === "2") {
      const customerEmail = custom_1;
      const customData = custom_2 ? custom_2.split("|") : [];
      let customerName = custom_2;
      let customerPhone = "N/A";

      if (customData.length >= 2) {
        customerName = `${customData[0]} ${customData[1]}`.trim();
        if (customData.length >= 3) {
          customerPhone = customData[2] || "N/A";
        }
      }

      if (customerEmail && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: `Yala Wildlife <${process.env.EMAIL_USER}>`,
          to: customerEmail,
          subject: `Confirmed: Advance Payment #${order_id}`,
          html: `
    <div style="background-color: #f9f9f9; padding: 40px 20px; font-family: 'Google Sans', Arial, Helvetica, sans-serif; text-align: center; color: #1a1a1a;">
      <div style="max-width: 400px; margin: 0 auto; background-color: #ffffff; border: 1px solid #eeeeee; border-radius: 24px; padding: 30px; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
        
        <div style="margin-bottom: 20px;">
          <div style="display: inline-block; background-color: #e6ffed; padding: 12px; border-radius: 50%;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#28a745" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>
          </div>
        </div>

        <h2 style="text-transform: uppercase; letter-spacing: 2px; font-size: 14px; color: #28a745; margin: 0 0 10px 0; font-weight: 800;">Payment Received</h2>
        <p style="font-size: 13px; color: #666666; line-height: 1.6; margin-bottom: 25px;">
          Hi ${customerName || "Adventurer"}, your custom expedition deposit is secured. We're getting things ready for you.
        </p>

        <div style="background-color: #f1f3f5; border-radius: 16px; padding: 20px; margin-bottom: 25px;">
          <span style="display: block; font-size: 10px; text-transform: uppercase; color: #888888; margin-bottom: 5px; letter-spacing: 1px;">Total Paid</span>
          <span style="font-size: 24px; font-weight: 900; color: #1a1a1a;">${payhere_currency} ${payhere_amount}</span>
        </div>

        <div style="font-size: 11px; color: #999999; margin-bottom: 25px;">
          Order Reference: #${order_id}
        </div>

        <hr style="border: 0; border-top: 1px solid #eeeeee; margin-bottom: 25px;" />
        
        <div style="text-align: left; background-color: #f8fbfa; border-left: 3px solid #28a745; padding: 15px; margin-bottom: 25px; border-radius: 4px;">
          <h3 style="font-size: 11px; text-transform: uppercase; color: #555; margin: 0 0 10px 0; letter-spacing: 1px;">Customer Details</h3>
          <p style="font-size: 13px; color: #333; margin: 0 0 5px 0;"><strong>Name:</strong> ${customerName}</p>
          <p style="font-size: 13px; color: #333; margin: 0 0 5px 0;"><strong>Email:</strong> ${customerEmail}</p>
          <p style="font-size: 13px; color: #333; margin: 0;"><strong>Phone:</strong> ${customerPhone}</p>
        </div>

        <p style="font-size: 12px; color: #666666; margin-bottom: 5px;">Need to discuss your itinerary?</p>
        <a href="https://wa.me/94778158004" style="display: inline-block; font-size: 14px; color: #28a745; text-decoration: none; font-weight: bold;">
          +94 77 815 8004
        </a>

        <div style="margin-top: 30px;">
          <p style="font-size: 11px; color: #999999; margin: 0;">Best regards,</p>
          <p style="font-size: 12px; font-weight: bold; color: #1a1a1a; margin: 5px 0 0 0;">Yala Wildlife Team</p>
        </div>
      </div>
      
      <div style="margin-top: 20px; font-size: 10px; color: #bbbbbb; text-transform: uppercase; letter-spacing: 2px;">
        Wilderness Awaits
      </div>
    </div>
           `,
        };

        try {
          await transporter.sendMail(mailOptions);
          console.log(`[PayHere Notify] Confirmation email sent for order_id=${order_id}`);
        } catch (mailError: unknown) {
          const msg = mailError instanceof Error ? mailError.message : String(mailError);
          console.error(`[PayHere Notify] sendMail failed for order_id=${order_id}: ${msg}`);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PayHere Notify] Webhook error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
