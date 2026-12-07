// Copy for /data-licensing: an exact copy of the public reference journey with
// the brand changed to XAPPX (Bill, 2026-11-30: "want an exact copy with the
// brand change"). Captured from the reference on 2026-11-30.

export const NOTICE_VERSION = "2026-11-30";
export const CONTACT_EMAIL = "info.xappx@gmail.com";
export const BRAND = "XAPPX";

export const HERO = {
  pill: "How is this possible?",
  title: "AI companies will pay you — in cash — for a copy of your business data.",
  body: "AI needs real-world business data to train on: real emails, real deals, real workflows. Your company already produces this every single day. We help you sell a de-identified, filtered copy of your historical records — you keep the originals, you keep operating, nothing changes.",
  points: [
    { b: "You keep everything.", t: "Your systems, your clients, your records stay exactly where they are." },
    { b: "We buy a filtered copy.", t: "Names, personal details, and sensitive info are stripped out before anything leaves." },
    { b: "You get paid — once.", t: "A one-time payment, often $100K to $5M, delivered to your business bank account." },
  ],
  jump: "↓ See what yours is worth",
  who: "XAPPX is a Las Vegas software company that builds AI apps, AI twins and media for businesses. Data Licensing is one of our five services.",
  whoLink: "About XAPPX",
  trust: "A person at XAPPX reads every inquiry. Nothing is shared without your signed agreement, and you can stop at any step.",
  headerCta: "See what my data is worth",
};

export const ESTIMATOR = {
  title: "Your business data could be worth $100K–$5M.",
  body: "AI companies pay for your operational business history. Find out what yours is worth in 60 seconds — free, no commitment.",
  badges: ["US-based", "Fully private", "No obligation"],
  kicker: "FREE ESTIMATE",
  cardTitle: "See what your business data is worth",
  industry: "Industry",
  desk: "Desk employees",
  nonDesk: "Non-desk / field staff",
  years: "Years of operating history",
  rangeLabel: "ESTIMATED ONE-TIME RANGE",
  rangeNote: "Modeled estimate · rounded to the nearest $10K",
  cta: "See if we qualify →",
  ctaNote: "Takes 60 seconds · an email address, no files, no logins",
};

export const HOW = {
  title: "How it works",
  sub: "Three simple steps. Under a minute to find out.",
  steps: [
    { icon: "shield", title: "Answer 5 quick questions", body: "Takes under a minute. We confirm the basics." },
    { icon: "doc", title: "Review your offer", body: "We give you a formal number — no surprises." },
    { icon: "cash", title: "Get paid", body: "We handle the de-identified data copy. Your records stay yours." },
  ],
};

export const DATA = {
  title: "What data we buy",
  sub: "Six categories. Most companies already have five or six connected.",
  tiles: [["mail", "Email"], ["folder", "Documents"], ["chat", "Chat"], ["phone", "Calls"], ["handshake", "CRM"], ["coins", "Billing"]] as [string, string][],
};

export const FAQ: { q: string; a: string }[] = [
  { q: "What's a data partnership?", a: `${BRAND} Data Licensing is a partnership program for established US businesses. If your company has years of operational history across the tools you use every day, that connected record has real value — and our data partner network is willing to pay a one-time fee, often in the six or seven figures, to license a de-identified copy of it.` },
  { q: "Who qualifies?", a: "US-based companies with at least 2 years of operating history. Minimum desk-employee thresholds vary by industry: 5+ for real estate, 5+ for small businesses, 6+ for law firms, 10+ for medical / accounting / finance, 30+ for other industries. If you own (or mostly own) the records, you qualify to apply." },
  { q: "How much could my company earn?", a: "Deals typically land between $100K and $5M depending on size, industry, record depth, and system coverage. The calculator above gives you a modeled range in seconds." },
  { q: "Will my data stay private?", a: "Yes. Nothing is shared without a signed agreement. When a deal moves forward, data is de-identified before it leaves your systems — company names, client names, and other identifiers are stripped." },
  { q: "Do I have to send files or logins now?", a: "No. The intake form only asks what systems you run on and roughly how much is in them. No files, no credentials — ever at this stage." },
  { q: "Why is this valuable?", a: "What makes a company valuable is the connected record: proposals, jobs, emails, calls, workpapers, invoices — all tied to the same engagements over years. That pattern is scarce and worth paying for." },
  { q: "Do I keep operating my business normally?", a: "Yes. This is a license on a de-identified copy of historical records. You keep your systems, your clients, and your business." },
  { q: "How long does the process take?", a: "Qualification: 2 minutes. Intake: 30–45 minutes. Review and offer: typically 1–3 weeks. Final delivery of the agreed-copy: coordinated after signing." },
  { q: "Is this binding?", a: "Nothing on this site is binding. Submitting the intake tells us how to prepare an offer. You review, negotiate, and only sign if the terms work." },
  { q: "Who's behind this?", a: `${BRAND} Data Licensing is an ${BRAND} initiative. We partner with established data-licensing operators to source the right companies and make the process straightforward.` },
];

/** Worked example beside the estimator (computed live from the rules, so it always matches the calculator). */
export const EXAMPLE = { label: "a law firm with 30 desk staff, 5 field staff and 10 years of history", industry: "legal" as const, desk: 30, nonDesk: 5, years: 10 };

/** Shown before the intake: what the inquiry never asks for. */
export const NEVER = {
  title: "What we never ask for",
  items: [
    { icon: "lock", text: "Passwords or logins to any system" },
    { icon: "folder", text: "Files, exports or uploads" },
    { icon: "user", text: "Customer or employee names" },
    { icon: "bank", text: "Bank or payment details" },
  ],
};

export const CLOSE = { title: "Ready to see if you qualify?", sub: "Takes under a minute.", cta: "Start now →" };
export const FOOTER_NOTE = "Confidential. We never collect raw data at this stage.";

export const QUALIFY = {
  title: `See if ${BRAND} is a fit`,
  sub: "Five quick questions and your email. US-only right now.",
  q1: "1. What is your primary industry?",
  q2: "2. Country",
  q2Value: "United States",
  q2Note: "We're currently US-only.",
  q3: "3. How many full-time desk employees?",
  q3Note: "People who use your systems every day — email, chat, docs, CRM.",
  q4: "4. Years of operating history",
  q5: "5. Do you own your business records?",
  rights: [{ id: "yes", label: "Yes" }, { id: "partly", label: "Partly" }, { id: "no", label: "No, held for clients / licensed" }],
  q6: "6. Your email",
  q6Note: "Required. We use it to follow up on your estimate. No files, no logins.",
  cta: "See my estimate",
};

export const ESTIMATE = {
  banner: "You look like a great fit. Here's your estimated range.",
  title: "Your preliminary estimate",
  sub: "This is a modeled range, not an offer. The intake form on the next step is what our partner prices against.",
  industry: "Industry",
  desk: "Full-time desk employees",
  nonDesk: "Non-desk / field staff",
  years: "Years of operating history",
  rangeLabel: "ESTIMATED ONE-TIME RANGE",
  rangeNote: "Rounded to the nearest $10K · US-only",
  driversTitle: "What moves this up",
  drivers: [
    ["More desk employees.", "More operators = richer records."],
    ["More operating years.", "Depth of history compounds value."],
    ["Legal / medical / accounting / finance.", "Specialist industries carry a 1.3× multiplier."],
    ["More connected systems.", "Email + CRM + docs + calls + billing all tied to the same engagements."],
    ["You own the records.", "Clean ownership = higher offers."],
  ] as [string, string][],
  cta: "Looks like a fit — continue to full intake",
  ctaNote: "The intake form takes 30–45 minutes. You can save progress in your browser if you need to come back to it.",
  talk: "Prefer to talk to a person first?",
};

/** Systems offered on the intake, in the reference's order: 8 common, then 20 more. */
export const SYSTEMS: { id: string; mark: string; label: string; kind: string; common: boolean }[] = [
  { id: "gmail", mark: "M", label: "Gmail", kind: "Email & chat", common: true },
  { id: "outlook", mark: "O", label: "Outlook (M365)", kind: "Email & chat", common: true },
  { id: "slack", mark: "S", label: "Slack", kind: "Chat", common: true },
  { id: "teams", mark: "T", label: "Microsoft Teams", kind: "Chat", common: true },
  { id: "salesforce", mark: "SF", label: "Salesforce", kind: "CRM", common: true },
  { id: "hubspot", mark: "H", label: "HubSpot", kind: "CRM & marketing", common: true },
  { id: "gdrive", mark: "G", label: "Google Drive", kind: "File storage", common: true },
  { id: "dropbox", mark: "D", label: "Dropbox", kind: "File storage", common: true },
  { id: "onedrive", mark: "OD", label: "OneDrive / SharePoint", kind: "File storage", common: false },
  { id: "quickbooks", mark: "qb", label: "QuickBooks", kind: "Finance & accounting", common: false },
  { id: "xero", mark: "X", label: "Xero", kind: "Finance & accounting", common: false },
  { id: "netsuite", mark: "NS", label: "NetSuite", kind: "Finance & accounting", common: false },
  { id: "shopify", mark: "Sh", label: "Shopify", kind: "E-commerce", common: false },
  { id: "zendesk", mark: "Z", label: "Zendesk", kind: "Support & ticketing", common: false },
  { id: "intercom", mark: "I", label: "Intercom", kind: "Support & chat", common: false },
  { id: "jira", mark: "J", label: "Jira", kind: "Project management", common: false },
  { id: "asana", mark: "A", label: "Asana", kind: "Project management", common: false },
  { id: "monday", mark: "m", label: "monday.com", kind: "Project management", common: false },
  { id: "notion", mark: "N", label: "Notion", kind: "Docs & wiki", common: false },
  { id: "confluence", mark: "C", label: "Confluence", kind: "Docs & wiki", common: false },
  { id: "github", mark: "Gh", label: "GitHub", kind: "Code & engineering", common: false },
  { id: "gitlab", mark: "Gl", label: "GitLab", kind: "Code & engineering", common: false },
  { id: "zoom", mark: "Zm", label: "Zoom", kind: "Calls & meetings", common: false },
  { id: "gong", mark: "Gn", label: "Gong", kind: "Calls & meetings", common: false },
  { id: "ringcentral", mark: "R", label: "RingCentral", kind: "Calls & meetings", common: false },
  { id: "stripe", mark: "St", label: "Stripe", kind: "Payments & finance", common: false },
  { id: "adp", mark: "ad", label: "ADP", kind: "Payroll & HR", common: false },
  { id: "gusto", mark: "Gu", label: "Gusto", kind: "Payroll & HR", common: false },
];

export const NOT_SURE = "Not sure yet";
export const US_DOMICILED = [NOT_SURE, "Yes", "No"];
export const OWNERSHIP_TYPES = [NOT_SURE, "Founder owned", "Family owned", "Private equity backed", "VC backed", "Public", "Other"];
export const STILL_OPERATING = [NOT_SURE, "Yes", "No — wound down", "Acquired / merged"];
export const OWNS_RECORDS = [NOT_SURE, "Yes", "Partially", "No"];
export const YES_NO_NOTES = [NOT_SURE, "No", "Yes — please describe in notes"];
export const SENSITIVE = [NOT_SURE, "No", "Yes — PII / PHI / payment / etc."];
export const AUTO_DELETE = [NOT_SURE, "No", "Yes — describe in notes"];
export const WORKFORCE = [NOT_SURE, "Only full-time", "Mix of FT and contractors", "Mostly contractors", "Other"];
export const SCOPE = [NOT_SURE, "Yes — all of it", "Partial — some teams", "No — excluded"];
export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "Other"];
export const DATA_TYPES = ["Email & chat", "Chat", "CRM", "File storage", "Finance & accounting", "Support & ticketing", "Project management", "Docs & wiki", "Code & engineering", "Calls & meetings", "Payments & finance", "Payroll & HR", "Other"];
export const COUNT_UNITS = ["messages", "threads", "documents", "files", "records", "calls", "hours of recordings", "tickets", "invoices", "GB"];
