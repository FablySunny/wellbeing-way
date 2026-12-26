/**
 * The Wellbeing Way — Site Configuration
 *
 * Edit the values below to update prices, package contents, checkout links,
 * support email and Meta Pixel across the entire page.
 *
 * Note: Kept as classic global constants (without `export`) so opening
 * index.html directly in a browser works with no build step and no CORS errors,
 * while also working identically on Cloudflare Pages.
 */

const PACKAGES = [
  {
    id: "basic",
    name: "Basic Sleep Package",
    price: 14.99,
    tagline: "The programme and your tracker",
    pdfCount: 2,
    includes: [
      "The 14-Day Better Sleep Programme",
      "The Daily Sleep Tracker"
    ],
    checkoutUrl: "https://whop.com/checkout/ch_Yaz4O0s4HtcT0eS/",
    recommended: false
  },
  {
    id: "complete",
    name: "Complete Sleep Package",
    price: 24.99,
    tagline: "All five guides, everything you need",
    pdfCount: 5,
    includes: [
      "The 14-Day Better Sleep Programme",
      "The Daily Sleep Tracker",
      "Evening Sleep & Wake Checklist",
      "Sleep-Disrupting Habits: A Practical Guide",
      "When to Seek Medical Advice About Sleep"
    ],
    checkoutUrl: "https://whop.com/checkout/ch_m5VJRLSnR1Ug8H7/",
    recommended: true,
    badge: "Best value"
  }
];

const CURRENCY = "USD";
const SUPPORT_EMAIL = "thewellbeingwaycontact@gmail.com";
const META_PIXEL_ID = ""; // leave empty until ready; skip the pixel when empty
