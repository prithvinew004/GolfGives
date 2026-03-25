// Email notification service
// In production, integrate with a provider like Resend, SendGrid, or AWS SES.
// For now, this logs notifications and provides the interface for future integration.

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export type NotificationType =
  | "welcome"
  | "subscription_created"
  | "subscription_cancelled"
  | "draw_result"
  | "winner_notification"
  | "payout_completed";

const TEMPLATES: Record<NotificationType, (data: Record<string, any>) => EmailPayload> = {
  welcome: (data) => ({
    to: data.email,
    subject: "Welcome to GolfGives!",
    html: `<h1>Welcome, ${data.name || "Golfer"}!</h1><p>Your account has been created. Start entering your scores and supporting charities today.</p>`,
  }),
  subscription_created: (data) => ({
    to: data.email,
    subject: `You're subscribed to the ${data.plan} plan!`,
    html: `<h1>Subscription Active</h1><p>Your ${data.plan} plan is now active. You can enter scores and participate in monthly draws.</p>`,
  }),
  subscription_cancelled: (data) => ({
    to: data.email,
    subject: "Subscription Cancelled",
    html: `<h1>Subscription Cancelled</h1><p>Your subscription has been cancelled. You'll retain access until ${data.periodEnd}.</p>`,
  }),
  draw_result: (data) => ({
    to: data.email,
    subject: `Monthly Draw Results — ${data.drawTitle}`,
    html: `<h1>Draw Results</h1><p>The winning numbers are: ${data.winningNumbers?.join(", ")}.</p><p>Check your dashboard to see if you won!</p>`,
  }),
  winner_notification: (data) => ({
    to: data.email,
    subject: "🏆 Congratulations — You Won!",
    html: `<h1>You're a Winner!</h1><p>You matched ${data.matchCount} numbers in the ${data.drawTitle} draw.</p><p>Prize: $${data.prizeAmount}</p><p>Please upload your score proof to claim your winnings.</p>`,
  }),
  payout_completed: (data) => ({
    to: data.email,
    subject: "Payout Completed",
    html: `<h1>Payout Processed</h1><p>Your prize of $${data.amount} has been processed. $${data.charityDonation} was donated to your selected charity.</p>`,
  }),
};

export async function sendNotification(type: NotificationType, data: Record<string, any>): Promise<boolean> {
  const template = TEMPLATES[type];
  if (!template) return false;

  const payload = template(data);

  // Check if email provider is configured
  const apiKey = process.env.EMAIL_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "noreply@golfgives.com";

  if (!apiKey) {
    // Dev mode: log the email
    console.log(`[EMAIL] ${type} → ${payload.to}: ${payload.subject}`);
    return true;
  }

  // Production: send via Resend (or swap for SendGrid/SES)
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: fromEmail, ...payload }),
    });
    return res.ok;
  } catch {
    console.error(`[EMAIL] Failed to send ${type} to ${payload.to}`);
    return false;
  }
}
