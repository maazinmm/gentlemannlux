import { BRAND_CONFIG } from './brand';

export interface OrderReceiptEmailParams {
  to: string;
  orderNumber: string;
  totalDisplay: string;
  items: Array<{ productName: string; size: string; color: string; quantity: number }>;
  shippingMethod: string;
}

async function sendEmail(to: string, subject: string, html: string) {
  const from = process.env.EMAIL_FROM || BRAND_CONFIG.supportEmail;

  if (process.env.RESEND_API_KEY) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to, subject, html }),
      });
      return { sent: true, mode: 'resend' as const };
    } catch (err) {
      console.error('[EMAIL ERROR]', err);
    }
  }

  // Dev preview log
  console.log(`[EMAIL PREVIEW] To: ${to} | Subject: ${subject}`);
  return { sent: true, mode: 'console' as const };
}

export async function sendOrderReceiptEmail(params: OrderReceiptEmailParams) {
  const itemsHtml = params.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e5e5e7;">${i.productName} (${i.color} / ${i.size})</td><td style="padding:8px 0;border-bottom:1px solid #e5e5e7;text-align:right;">×${i.quantity}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif;max-width:560px;margin:0 auto;color:#1d1d1f;padding:32px;">
      <p style="letter-spacing:0.16em;font-size:11px;text-transform:uppercase;color:#6e6e73;">${BRAND_CONFIG.name}</p>
      <h1 style="font-size:28px;font-weight:500;letter-spacing:-0.02em;margin:8px 0 20px;">Order confirmed.</h1>
      <p style="font-size:14px;color:#6e6e73;line-height:1.6;">Reference <strong>${params.orderNumber}</strong> is now being prepared in our atelier.</p>
      <table style="width:100%;border-collapse:collapse;margin:24px 0;font-size:14px;">${itemsHtml}</table>
      <p style="font-size:15px;"><strong>Total:</strong> ${params.totalDisplay} · ${params.shippingMethod}</p>
    </div>
  `;
  return sendEmail(params.to, `${BRAND_CONFIG.name} — Order ${params.orderNumber} Confirmed`, html);
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif;max-width:560px;margin:0 auto;color:#1d1d1f;padding:32px;">
      <p style="letter-spacing:0.16em;font-size:11px;text-transform:uppercase;color:#6e6e73;">${BRAND_CONFIG.name}</p>
      <h1 style="font-size:24px;font-weight:500;margin:12px 0;">Reset your password</h1>
      <p style="font-size:14px;color:#6e6e73;line-height:1.6;">Use the link below within 60 minutes to update your password.</p>
      <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#000;color:#fff;padding:12px 24px;text-decoration:none;border-radius:999px;font-size:14px;">Reset Password</a></p>
    </div>
  `;
  return sendEmail(to, `${BRAND_CONFIG.name} — Password Reset Request`, html);
}
