// frontend/src/scamGuard.js
// ---------------------------------------------------------------------------
// Client-side scam-LINK guard.
//
// Real UPI apps (GPay / PhonePe) already do a version of this: they block
// payments to known-fraud VPAs and warn on suspicious "collect"/deep-link
// intents, and NPCI maintains fraud-VPA lists. This is a demo-scale version of
// that same idea, aimed at the phishing that targets kids — "Free Fire free
// diamonds", "PUBG UC reward", "claim your prize" — where an outside link opens
// the payment app pre-filled to a scammer's VPA.
//
// HONEST NOTE (say this in the demo): the blocklist + keywords below are
// hardcoded. A real deployment would pull the list from NPCI / a threat feed and
// score it on the server. The DETECTION IDEA is real; the list is a demo stub.
// ---------------------------------------------------------------------------

// Known scam collection accounts (demo blocklist).
const SCAM_VPAS = new Set([
  "freefire.rewards@ybl",
  "freefire.diamonds@ybl",
  "freediamonds99@paytm",
  "pubg.uc.reward@paytm",
  "garena.reward@paytm",
  "diamond.topup@ybl",
  "unlock.reward@ybl",
  "claim.prize99@paytm",
]);

// Keyword patterns typical of game-reward / prize phishing.
const SCAM_KEYWORDS = [
  "freefire", "diamond", "reward", "prize", "lottery", "unlock",
  "gift", "redeem", "claim", "winner", "bonus", "pubg", "garena", "topupfree",
];

const strip = (s) => (s || "").toLowerCase().replace(/[._\-\s]/g, "");

/**
 * Decide whether a payee looks like a game-reward scam.
 * @param vpa       the payee UPI id
 * @param source    "manual" | "external-link" — a link/QR from outside is riskier
 * @param payeeName display name that came with the intent (also scanned)
 * @returns {scam:boolean, severity?, vpa?, source?, reason?}
 */
export function scamCheck(vpa, { source = "manual", payeeName = "" } = {}) {
  const v = (vpa || "").toLowerCase().trim();
  const hay = strip(v.split("@")[0]) + " " + strip(payeeName);

  if (SCAM_VPAS.has(v)) {
    return {
      scam: true, severity: "high", vpa: v, source,
      reason: "This account is on the fraud blocklist — a known Free Fire / game-reward scam.",
    };
  }

  const hit = SCAM_KEYWORDS.find((k) => hay.includes(strip(k)));
  if (hit) {
    const fromOutside = source !== "manual";
    return {
      scam: true, severity: fromOutside ? "high" : "medium", vpa: v, source,
      reason:
        `The payee looks like a game-reward scam (matched "${hit}")` +
        (fromOutside ? " and it opened from an untrusted outside link." : "."),
    };
  }

  return { scam: false };
}

/**
 * Parse a UPI intent out of the page URL. Supports either
 *   ?upi=upi://pay?pa=...&am=...&pn=...      (a full, url-encoded upi:// link)
 *   ?pa=...&am=...&pn=...                    (the params directly)
 * Returns {vpa, amount, name, source} or null if there is no payee.
 */
export function parseUpiIntent(search) {
  try {
    const params = new URLSearchParams(search || "");
    let q = params;
    const raw = params.get("upi");
    if (raw) {
      const qi = raw.indexOf("?");
      q = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : "");
    }
    const vpa = q.get("pa");
    if (!vpa) return null;
    return {
      vpa,
      amount: q.get("am") || "",
      name: q.get("pn") || "",
      source: "external-link",
    };
  } catch {
    return null;
  }
}
