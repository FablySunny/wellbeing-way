# The Wellbeing Way: Better Sleep sales page, Antigravity brief

**How to use:** paste everything below the line into Antigravity's agent chat in an empty folder. Swap the `[PLACEHOLDER]` values later in `config.js`.

---

## Task

Build a single-page, mobile-first sales page for **The Wellbeing Way**, a digital health education brand selling downloadable PDF sleep guides to adults aged 40 to 65+ in the US, UK, Canada and Australia. Visitors arrive from Facebook video ads, mostly on phones.

The page has one goal: **the visitor chooses a package and taps through to an external Whop checkout.** There is no cart, signup, login, membership, backend or database. Whop takes the payment and delivers the PDFs.

**Technical rules**
- Plain HTML, CSS and vanilla JS only. Put `index.html` at the root, with no build step and no framework. The page will be hosted on Cloudflare Pages straight from GitHub.
- Files: `index.html`, `styles.css`, `config.js`, `main.js`, `/images`.
- All prices, package contents and checkout links live in `config.js`. Render the package cards from it, so editing that one file updates the whole page.
- When finished, preview at 375px and 1280px wide, fix any issues, then commit and push to GitHub.

## Brand

- **Colours:** Deep Navy `#17274A` (headings, primary button), Sage Green `#4A6B55` (accents, badges, links), Warm Cream `#FAF6EC` (page background), Soft Sage `#C9D8BF` (section backgrounds, card highlights), and white for cards.
- **Type:** Playfair Display for headings and Lato for body text, both from Google Fonts with `display=swap` and preconnect. Body text is at least 18px on mobile, with line height 1.6. The audience is 40+, so keep everything readable and the tap targets large (48px minimum).
- **Feel:** a premium, calm, trustworthy digital wellness brand, like a quality health magazine. Use generous whitespace, thin rules, soft rounded cards and subtle shadows. Avoid countdown timers, flashing badges, aggressive red, clutter and anything that looks like a template.
- **Images:** PDF cover mockups from `/images` (use tasteful placeholder mockups in brand colours until real covers are added), plus calm night or morning lifestyle imagery. No medical or before-and-after imagery.
- **Contrast:** WCAG AA. Navy on cream and white on navy are both safe.

## config.js

```js
export const PACKAGES = [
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
    checkoutUrl: "[WHOP_BASIC_CHECKOUT_URL]",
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
    checkoutUrl: "[WHOP_COMPLETE_CHECKOUT_URL]",
    recommended: true,
    badge: "Best value"
  }
];
export const CURRENCY = "USD";
export const SUPPORT_EMAIL = "[support@yourdomain.com]";
export const META_PIXEL_ID = ""; // leave empty until ready; skip the pixel when empty
```

While a `checkoutUrl` still starts with `[`, its buy button should show a small "Checkout coming soon" alert instead of navigating.

## Page structure, top to bottom

1. **Header:** a slim bar with "The Wellbeing Way" wordmark in Playfair and a small "Choose your package" button that scrolls to the picker. No menu.

2. **Hero**
   - Eyebrow: "The Better Sleep Programme · Downloadable PDF guides"
   - Headline (suggested): "Better nights start with better habits."
   - Subhead: a practical 14-day programme, a daily tracker and clear guidance, so you can understand your sleep and build a calmer routine, one manageable step at a time.
   - Visual: a fanned stack of the five PDF covers.
   - Trust row: Instant download · 5 PDF guides · One-time purchase · Read on any device
   - Primary button: "Get the Complete Sleep Package · $24.99". Secondary link: "or see both options".

3. **Recognition ("Does this sound familiar?"):** a calm list of struggles without fearmongering. Lying awake at night. Waking at 3am. Feeling unrefreshed. Routines that change every night. Not knowing which habits are working against you. Close with: "You don't need a complicated fix. You need a clear, structured place to start."

4. **Package picker (the core section; give it `id="packages"`)**
   - Two cards. On mobile, stack them with **Complete first**. On desktop, place them side by side with Complete on the right, slightly larger, with a navy border and a "Best value" badge in sage.
   - Each card shows the name, tagline, price, "X PDF guides" and a checklist of what's included.
   - On the Basic card, also list the three guides it does *not* include, greyed out with a dash, so the difference is obvious.
   - On the Complete card, add the line "3 extra guides for just $10 more".
   - Each card has its own full-width buy button linking to its `checkoutUrl`: "Buy Complete · $24.99" (navy, solid) and "Buy Basic · $14.99" (outlined).
   - Under the cards: "🔒 Secure checkout by Whop · Card, Apple Pay or Google Pay · Instant PDF download after payment".

5. **What's inside:** five cards numbered I to V, one per guide, each with its cover thumbnail, title, two lines from its description (below) and a tag: "Basic & Complete" or "Complete only".
   - **I. The 14-Day Better Sleep Programme:** a structured, practical programme of manageable daily steps to improve sleep routines and build healthier habits.
   - **II. The Daily Sleep Tracker:** a 14-day workbook to record bedtime, wake time, sleep quality, night-time awakenings, daytime energy and lifestyle habits, with weekly reflections.
   - **III. Evening Sleep & Wake Checklist:** practical evening and morning checklists for more consistent bedtime and wake-up routines.
   - **IV. Sleep-Disrupting Habits: A Practical Guide:** the common lifestyle habits and environmental factors that can interfere with sleep, and practical adjustments.
   - **V. When to Seek Medical Advice About Sleep:** warning signs, persistent concerns, when to consult a professional, what to expect at an appointment and how to prepare.

6. **How it works:** three steps: 1) Choose your package, 2) Pay securely with Whop, 3) Download your PDFs instantly by email. Add: "No account or membership needed. Read on your phone, tablet or computer, or print at home."

7. **Why it works:** a short editorial block. These guides are structured, practical and honest. They help you notice patterns, adjust habits and know when to talk to a professional. Benefit checklist: Clear daily steps · Track what changes · Spot habits working against you · Know when to seek advice · Yours to keep.

8. **Comparison table:** a simple Basic vs Complete table, listing the five guides with ✓ or —, the price row, and a buy button in each column.

9. **FAQ (accordion)**
   - What exactly do I get? *Downloadable PDF guides; no audio, video, membership or consultations.*
   - How do I receive the guides? *Instantly after payment, through Whop by email.*
   - Do I need an account? *No.*
   - Which devices work? *Any phone, tablet or computer, and the guides are printable.*
   - Is this medical advice? *No. These are educational guides and not a substitute for professional medical care. If you have persistent sleep problems, speak with a healthcare professional.*
   - Can I upgrade from Basic later? *Contact support at SUPPORT_EMAIL.*
   - What is your refund policy? *[REFUND_POLICY]* (Placeholder. Do not invent a guarantee.)
   - How do I get help? *Email SUPPORT_EMAIL.*

10. **Final call to action:** a navy band with the headline "Start your 14 days tonight." and the Complete button, plus a small Basic link beneath it.

11. **Footer:** "© The Wellbeing Way", the support email, and links to Privacy, Terms and Refund Policy, each opening a simple modal with placeholder text. Include the disclaimer: "The Wellbeing Way provides educational information only. Our guides are not medical advice, diagnosis or treatment and do not replace care from a qualified healthcare professional. Individual results vary."

**Sticky mobile buy bar:** once the picker scrolls out of view on screens under 768px, show a fixed bottom bar with the text "Complete Sleep Package · $24.99" and a "Buy now" button linking to the Complete checkout. Hide it while the picker is visible. Respect the iPhone safe area.

## Copy rules (strict)

- Educational PDFs only. **Never** promise to cure insomnia or guarantee better sleep, and never use the words "cure", "treat", "diagnose", "clinically proven" or "guaranteed results". Use "help", "support", "build habits" and "understand".
- Make no fake testimonials, star ratings, user counts, "as seen in" logos or fake scarcity. Leave a hidden `<!-- testimonials -->` slot to fill later with real reviews.
- Never mention audio, video, membership or consultations as included.
- Tone: warm, calm, plain and confident, in second person. Write short sentences for a 40 to 65+ reader.
- Position Complete as the recommended choice everywhere, while keeping Basic easy to find.

## Facebook ad traffic and tracking

- **Speed:** keep it fast on 4G. Use WebP images, lazy-load below the fold, preload the hero image, and keep the JS small. Target a Lighthouse mobile score of 90+.
- **Facebook in-app browser:** the page must work there, with no popups and no new tabs. Buy links open in the same tab.
- **UTM pass-through:** copy `utm_*` and `fbclid` query parameters from the page URL onto every checkout link.
- **Meta Pixel (only when `META_PIXEL_ID` is set):** `PageView` on load, `ViewContent` when `#packages` becomes visible, and `InitiateCheckout` with `{value, currency:"USD", content_name}` on any buy click. The purchase event is tracked by Whop, not this page.
- **SEO and sharing:** title "Better Sleep Programme | The Wellbeing Way", a meta description, Open Graph and Twitter tags with a 1200×630 share image (generate a simple branded one), a favicon, and `lang="en"`.

## Done when

- [ ] It looks premium and correct at 375px, 768px and 1280px
- [ ] Complete is visibly recommended, and the Basic vs Complete difference is obvious
- [ ] Every buy button uses the right `checkoutUrl` from `config.js`, with UTMs appended
- [ ] The sticky bar appears and hides correctly on mobile
- [ ] There are no console errors, and there's no build step: opening `index.html` works
- [ ] There are no forbidden claims anywhere in the copy
- [ ] The work is committed and pushed to GitHub
