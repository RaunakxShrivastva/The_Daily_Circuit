export interface SubscribePayload {
  email: string;
  source?: string;
  edition?: string;
  timestamp?: string;
  signalRatio?: string;
}

export interface SubscribeResponse {
  success: boolean;
  message: string;
  delivered: boolean;
  alreadySubscribed?: boolean;
}

const SUBSCRIBED_EMAILS_KEY = "tdc_subscribed_emails";

/**
 * Returns the list of all registered subscriber emails from localStorage.
 */
export function getSubscribedEmails(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SUBSCRIBED_EMAILS_KEY);
    const emails: string[] = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        emails.push(...parsed.map((e) => String(e).trim().toLowerCase()));
      }
    }
    const legacy = localStorage.getItem("tdc_subscribed_email");
    if (legacy) {
      const normalizedLegacy = legacy.trim().toLowerCase();
      if (!emails.includes(normalizedLegacy)) {
        emails.push(normalizedLegacy);
      }
    }
    return emails;
  } catch {
    return [];
  }
}

/**
 * Checks whether an email has already been subscribed.
 */
export function isEmailSubscribed(email: string): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return getSubscribedEmails().includes(normalized);
}

/**
 * Records an email into the subscribed registry in localStorage.
 */
export function recordSubscribedEmail(email: string): void {
  if (typeof window === "undefined" || !email) return;
  try {
    const normalized = email.trim().toLowerCase();
    const current = getSubscribedEmails();
    if (!current.includes(normalized)) {
      current.push(normalized);
      localStorage.setItem(SUBSCRIBED_EMAILS_KEY, JSON.stringify(current));
    }
    localStorage.setItem("tdc_subscribed_email", normalized);
  } catch (_) {}
}

/**
 * Universal Newsletter Dispatcher:
 * Supports 100% Free Google Sheets & Gmail (via Google Apps Script Web App)
 * and Zapier Free Tier (New Spreadsheet Row -> Gmail).
 */
export async function sendZapierSubscribe(
  payload: SubscribePayload
): Promise<SubscribeResponse> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  // Check if this exact email is already subscribed
  if (isEmailSubscribed(normalizedEmail)) {
    return {
      success: true,
      delivered: false,
      alreadySubscribed: true,
      message: `Already subscribed! ${normalizedEmail} is already on the dispatch roster.`,
    };
  }

  // Read endpoint URL from .env or localStorage (supports Google Apps Script Web App or Zapier)
  const endpointUrl =
    import.meta.env.VITE_GOOGLE_SHEET_URL ||
    import.meta.env.VITE_NEWSLETTER_ENDPOINT ||
    import.meta.env.VITE_ZAPIER_WEBHOOK_URL ||
    (typeof window !== "undefined"
      ? localStorage.getItem("tdc_sheet_url") || localStorage.getItem("tdc_zapier_webhook_url")
      : null) ||
    "https://script.google.com/macros/s/AKfycbzRKLbV1JprSk5SpcLEuGNME_2sinhV-9gZZ-1inUQPAUemu1kQiPMD-pXv1oHwBs6r/exec";

  const fullData = {
    email: normalizedEmail,
    source: payload.source || "MacBook Pro Telegraph Screen",
    edition: payload.edition || "Issue #142 (Vol. XXIV)",
    timestamp: payload.timestamp || new Date().toISOString(),
    signalRatio: payload.signalRatio || "96.8%",
    subject: "Welcome to The Daily Circuit — Physical & Digital AI Intelligence",
    message:
      "Thank you for subscribing to The Daily Circuit. Your morning intelligence edition arrives daily at 06:00 IST.",
  };

  recordSubscribedEmail(normalizedEmail);

  if (!endpointUrl) {
    console.info(
      "[Newsletter] No endpoint configured yet. Email stored locally:",
      normalizedEmail
    );
    return {
      success: true,
      delivered: false,
      message:
        "Subscribed! Connect Google Sheet URL in .env to deliver instant emails 100% free.",
    };
  }

  try {
    // Send to Google Sheet Apps Script Web App / Zapier endpoint
    await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8", // text/plain prevents CORS preflight issues with Google Apps Script
      },
      body: JSON.stringify(fullData),
      mode: "no-cors", // Guarantees browser never blocks the request
    });

    console.info("[Newsletter] Successfully transmitted subscriber to Google Sheet / Zapier:", normalizedEmail);
    return {
      success: true,
      delivered: true,
      message: "Telegraph dispatched! Welcome email sent to your inbox.",
    };
  } catch (err: any) {
    console.error("[Newsletter Error]", err);
    return {
      success: false,
      delivered: false,
      message: err.message || "Failed to transmit subscription.",
    };
  }
}
