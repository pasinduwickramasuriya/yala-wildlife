import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

interface ConfirmBookingPayload {
    activityTitle: string;
    activitySlug?: string;
    date: string;
    guests: {
        adults: number;
        children: number;
        infants: number;
        total: number;
    };
    currency: string;
    totalAmount: number;
    discountPercent?: number | null;
    customer: {
        name: string;
        email: string;
        phone: string;
        pickupLocation?: string;
    };
}

function formatAmount(currency: string, amount: number): string {
    return `${currency}${Number(amount || 0).toLocaleString(undefined, {
        minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export async function POST(req: Request) {
    try {
        const body = (await req.json()) as ConfirmBookingPayload;

        const activityTitle = body.activityTitle?.trim();
        const date = body.date?.trim();
        const customerName = body.customer?.name?.trim();
        const customerEmail = body.customer?.email?.trim();
        const customerPhone = body.customer?.phone?.trim();
        const pickupLocation = body.customer?.pickupLocation?.trim() || "To be confirmed";
        const currency = body.currency || "$";
        const totalAmount = Number(body.totalAmount ?? 0);

        if (!activityTitle || !date || !customerName || !customerEmail || !customerPhone) {
            return NextResponse.json(
                { error: "Missing required booking or contact fields." },
                { status: 400 }
            );
        }

        const emailUser = process.env.EMAIL_USER;
        const emailPass = process.env.EMAIL_PASS;

        if (!emailUser || !emailPass) {
            return NextResponse.json(
                { error: "Email service is not configured on the server." },
                { status: 500 }
            );
        }

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: emailUser,
                pass: emailPass,
            },
        });

        const formattedTotal = formatAmount(currency, totalAmount);
        const totalGuests = body.guests?.total ?? 1;
        const guestBreakdown = [
            body.guests?.adults ? `${body.guests.adults} Adult(s)` : null,
            body.guests?.children ? `${body.guests.children} Child(ren)` : null,
            body.guests?.infants ? `${body.guests.infants} Infant(s)` : null,
        ]
            .filter(Boolean)
            .join(", ");

        const textBody = [
            `Yala Wildlife Safari — Booking Confirmation`,
            ``,
            `Hello ${customerName},`,
            ``,
            `Thank you for your reservation. Here are your complete booking details:`,
            ``,
            `Experience: ${activityTitle}`,
            body.activitySlug ? `Reference Slug: ${body.activitySlug}` : null,
            `Tour Date: ${date}`,
            `Guests: ${totalGuests}${guestBreakdown ? ` (${guestBreakdown})` : ""}`,
            `Pickup & Drop-off Location: ${pickupLocation}`,
            `Guest Name: ${customerName}`,
            `Guest Email: ${customerEmail}`,
            `Phone / WhatsApp: ${customerPhone}`,
            body.discountPercent ? `Flash Deal Discount: ${body.discountPercent}% off` : null,
            `Estimated Total: ${formattedTotal}`,
            ``,
            `Our team will follow up via email or WhatsApp with final pickup details.`,
        ]
            .filter((line): line is string => line !== null)
            .join("\n");

        const htmlBody = `
      <div bgcolor="#ffffff" style="background-color: #ffffff; padding: 32px 16px; font-family: 'Google Sans', Roboto, Arial, sans-serif; color: #000000;">
        <div bgcolor="#ffffff" style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
          <div bgcolor="#ffffff" style="padding: 24px 28px; background-color: #ffffff; border-bottom: 1px solid #e8eaed;">
            <div style="font-size: 13px; font-weight: 700; letter-spacing: 0.4px; color: #000000; margin-bottom: 8px;">
              Yala Wildlife Safari · Booking Confirmation
            </div>
            <h1 style="margin: 0; font-size: 24px; font-weight: 700; line-height: 1.3; color: #000000;">
              Reservation confirmed for ${escapeHtml(customerName)}
            </h1>
            <p style="margin: 10px 0 0; font-size: 15px; line-height: 1.6; color: #000000;">
              Your booking request has been received. Below is a clear summary of your experience, guest details, and total price.
            </p>
          </div>

          <div bgcolor="#ffffff" style="padding: 22px 28px; background-color: #ffffff;">
            <div style="font-size: 13px; font-weight: 700; color: #000000; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 12px;">
              Trip &amp; Guest Summary
            </div>

            <table style="width: 100%; border-collapse: collapse; font-size: 15px; background-color: #ffffff; color: #000000;">
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; width: 38%;">
                  Experience
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; font-weight: 700; text-align: right;">
                  ${escapeHtml(activityTitle)}
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff;">
                  Tour Date
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; font-weight: 700; text-align: right;">
                  ${escapeHtml(date)}
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff;">
                  Guests
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; text-align: right;">
                  <strong style="font-weight: 700; color: #000000;">${totalGuests} ${totalGuests === 1 ? "Guest" : "Guests"}</strong>${guestBreakdown
                ? `<br /><span style="font-size: 14px; color: #000000; font-weight: 700;">${escapeHtml(guestBreakdown)}</span>`
                : ""
            }
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff;">
                  Pickup / Drop-off
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; text-align: right;">
                  ${escapeHtml(pickupLocation)}
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff;">
                  Guest Contact
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; text-align: right;">
                  <span style="font-weight: 700; color: #000000;">${escapeHtml(customerName)}</span><br />
                  <span style="font-size: 14px; color: #000000;">${escapeHtml(customerEmail)}</span><br />
                   <span style="font-size: 14px; color: #000000;">${escapeHtml(customerPhone)}</span>
                </td>
              </tr>
              ${body.discountPercent
                ? `
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff;">
                  Flash Deal Offer
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #e8eaed; color: #000000; background-color: #ffffff; font-weight: 700; text-align: right;">
                  ${Number(body.discountPercent)}% discount applied
                </td>
              </tr>
              `
                : ""
            }
              <tr>
                <td style="padding: 18px 0 6px; color: #000000; background-color: #ffffff; font-size: 16px; font-weight: 700;">
                  Total Price
                </td>
                <td style="padding: 18px 0 6px; color: #000000; background-color: #ffffff; font-size: 22px; font-weight: 700; text-align: right;">
                  ${escapeHtml(formattedTotal)}
                </td>
              </tr>
            </table>

            <div bgcolor="#ffffff" style="margin-top: 22px; padding: 16px 18px; background-color: #ffffff; font-size: 14px; line-height: 1.6; color: #000000;">
              Our team will reach out via email or WhatsApp with final pickup timing and instructions. Keep this email for your records.
            </div>
          </div>

          <div bgcolor="#ffffff" style="padding: 16px 28px; background-color: #ffffff; border-top: 1px solid #e8eaed; font-size: 14px; color: #000000; text-align: center;">
            Yala Wildlife Safari · Sent to <span style="color: #000000; font-weight: 700;">${escapeHtml(customerEmail)}</span>
          </div>
        </div>
      </div>
    `;

        await transporter.sendMail({
            from: `"Yala Wildlife Safari" <${emailUser}>`,
            to: customerEmail,
            bcc: emailUser,
            subject: `Booking Confirmation: ${activityTitle} (${date})`,
            text: textBody,
            html: htmlBody,
        });

        return NextResponse.json({
            ok: true,
            message: `Confirmation email sent to ${customerEmail}.`,
        });
    } catch (err) {
        console.error("Error sending booking confirmation email:", err);
        return NextResponse.json(
            { error: "Failed to send confirmation email. Please try again." },
            { status: 500 }
        );
    }
}







