# PacketReady — Build Plan

> Working name. Status: **plan for review**, nothing built yet.
> Last updated: 2026-12-17.

## 0. Facts this plan rests on (checked 2026-12-17)

| Claim | Status | Source |
|---|---|---|
| DOJ ADA Title II web rule (Apr 24, 2024) requires WCAG 2.1 AA for state/local governments, including special districts | Confirmed | 28 CFR part 35 subpart H |
| April 2026 interim final rule (91 Fed. Reg. 20902, Apr 20, 2026) moved dates by one year: **≥50,000 pop. → Apr 26, 2027; <50,000 and special districts → Apr 26, 2028** | Confirmed | Reed Smith, Jackson Lewis, NFB summaries |
| *NFB v. DOJ*, D. Md. No. 1:26-cv-02007 (filed May 21, 2026) asks the court to vacate the extension and restore the original dates | Confirmed filed; **no ruling found** as of today | NFB, Seyfarth (adatitleiii.com), Clearinghouse |
| HHS issued a parallel extension of its Section 504 web rule; NFB's suit challenges both | Confirmed | Deque, NFB |

Implications for the product:
- Marketing must show the 2028 date **with the caveat that a court could restore earlier dates**, and the deadline watcher (§5) is a real feature, not a nice-to-have.
- **Hospital/health-care districts** that receive HHS money may also be covered by the HHS Section 504 rule, with a different schedule. We'll flag those districts rather than quote them one date.
- The extension does not stop private lawsuits under the existing ADA. That's an honest selling point.

## 1. Name check (PacketReady)

- A web search found **no company or product called "PacketReady" or "Packet Ready"**. Results were only unrelated networking code identifiers.
- **`packetready.com` is taken.** RDAP shows it was registered 2025-12-29 via Name.com, with nameservers on **Vercel DNS**, so someone is likely running a site on it. It **expires 2026-12-29**. If it isn't yours, treat the name as unavailable: a live product on the exact-match .com is a real confusion and trademark risk. If it **is** yours, renew it before Dec 29.
- **USPTO trademark search** could not be scripted (the public search UI has no usable API from here). Do it in a browser at tmsearch.uspto.gov, or have your lawyer run a clearance search, before you spend money on branding.
- **Competitor to know about:** CivicPlus, the largest local-government website vendor, sells **DocAccess** (document remediation). Many districts already use CivicPlus sites. That's a threat, and also a reason to make the partner kit target *other* website vendors.
- Five alternatives (.com status checked via Verisign RDAP on 2026-12-17; no trademark search yet):

| Name | .com | Notes |
|---|---|---|
| **AccessPacket** | **available** | Plain and descriptive. Descriptive marks are weaker but easy to understand. |
| **Boardwise Access** (boardwiseaccess.com) | **available** | More distinctive; also covers non-packet documents. |
| **GetPacketReady** (getpacketready.com) | **available** | Keeps the name, but the conflict with the live packetready.com remains. Not recommended unless packetready.com is yours. |
| ClerkReady | taken | Also close to ClerkBase (existing agenda product). |
| OpenPacket / PlainPacket | taken | |

## 2. Stack choices

| Concern | Choice | Why |
|---|---|---|
| Pipeline worker | Python 3.12, **RQ + Redis** | RQ has job timeouts, `Retry(max, interval=[...])` backoff, and a failed-job registry we use as the dead-letter queue. That covers every requirement with far less machinery than Celery. Jobs are keyed by `sha256(document)+pipeline_version` for idempotency. |
| PDF parsing/OCR | pikepdf, pdfplumber/PyMuPDF, **ocrmypdf + Tesseract** | Standard, open source. |
| Structure + alt text | Anthropic Messages API on page images, **model configurable** | The default is `claude-opus-5-5` at low/medium effort. Phase 0 will measure Sonnet 5.5 and Haiku 5.5 as cheaper options; the choice is yours. Uses structured outputs (JSON schema) and the **Batch API (50% off)** where the 1-business-day SLA allows. |
| Output building | Decided by Phase 0 (A: tag original, or B: rebuild) | See §3. |
| Validation | **veraPDF** (PDF/UA-1 profile) and custom pikepdf checks; **axe-core** via Playwright for HTML | In production, veraPDF is installed inside the worker image (Java), not Docker-in-Docker. |
| Web app | Next.js (App Router) + TypeScript on **Vercel** | As specified. |
| DB + auth | **Supabase** (Postgres + Auth) | One vendor for both; Row-Level Security per district. |
| Document storage | **Cloudflare R2** | No egress fees (customers download often). Lifecycle rules make 7-year retention cheap. Supabase Storage is used only for small assets. |
| Worker hosting | **Fly.io** (worker machines + Upstash/Fly Redis) | Per-second machines suit bursty OCR work. |
| Billing | Stripe Billing + Invoicing (ACH and check, net-30), Stripe Checkout for cards | As specified. "Paid by check" uses Stripe's paid-out-of-band invoice flag. |
| Email | **Resend** (transactional and outreach on a separate subdomain); **Postmark inbound** as fallback if Resend inbound is limiting | Decided once accounts exist. |
| Errors/uptime | Sentry, plus a free uptime monitor (e.g. Better Stack free tier) | |
| CI | GitHub Actions: unit tests, pipeline regression on the 20-packet set, axe on every page | |

## 3. Phases

Each phase ends with: all tests passing, axe run on every page, README and RUNBOOK updated, a commit, and a 5-line summary for you.

**Phase 0: research spike (stop for your decision)**
1. Approach A (tag the original): open-source options (pikepdf tag-tree writing, OCRmyPDF), plus commercial trials of PDFix SDK, Apryse, and Adobe PDF Services Autotag. Needs your OK for trial accounts.
2. Approach B (rebuild): WeasyPrint `--pdf-variant pdf/ua-1`, **Typst** (which has PDF/UA-1 export), and LaTeX + tagpdf; plus semantic HTML.
3. LLM vision pass for headings, reading order, tables, lists, figures, alt text, and artifacts.
4. Validate everything with veraPDF PDF/UA-1, our extra checks, and axe-core.
5. A test set of **20 public board packets from ≥4 states** (scanned, budget tables, signatures/maps), sources in `testdata/SOURCES.md`, collected with robots.txt respected and a delay between requests.
6. A report covering pass rate, cost per page, time per page, failure types, and screenshots, plus a recommendation.

**Phase 1: production pipeline.** ingest → split → text/scan detection → OCR → LLM structure → build → validate → confidence score → review queue. Outputs are PDF, HTML, and a conformance report (PDF + JSON), with an audit log kept 7 years. Cost tracking per page. Unit tests and a regression suite in CI.

**Phase 2: customer product.** Marketing site, signup/onboarding, portal upload, dashboard, compliance log, review screen, delivery emails.

**Phase 3: billing.** Plans in the database (editable), quotas, overage at month end, annual prepay, invoices/ACH/check, dunning, a 60-day pause with warning, the W-9 page, and a sole-source justification PDF.

**Phase 4: Free Site Scan.** Same-domain crawler (robots.txt, 500-page cap, polite rate), PDF checks, an accessible PDF report, and lead capture.

**Phase 5: outreach tooling.** State lead builders (IL, CA, TX, CO, FL), auto-scan, drafts in an **approval queue (nothing sends without you)**, CAN-SPAM compliance, 50/day cap, one follow-up, a replies view, the partner kit, and 10 SEO article drafts for your review.

**Phase 6: automation and monitoring.** Daily/weekly cron jobs, the deadline and court-case watcher, backups with a tested restore, lifecycle rules, and RUNBOOK.md.

## 4. Things I'm telling you plainly now (per §7.7 of your brief)

1. **Automated checks ≠ accessible.** veraPDF only machine-checks part of PDF/UA; many Matterhorn Protocol checkpoints need human judgment (is the alt text meaningful, is the reading order right). axe-core catches roughly a third to half of WCAG issues. So the mandatory human review is load-bearing, and the conformance report will say exactly which checks were automated and which were human.
2. **Human review is the dominant cost, and it doesn't scale linearly.** At ~30 seconds of review per page, 10 customers is about 20 hours a month, but 1,000 customers is about 2,000 hours a month (~12 full-time people). The plan therefore includes per-customer **sampled review** once the pass-rate data supports it. That's your call, and the costs below show both cases.
3. **Rebuilding (B) changes the document's look.** Districts sometimes need the official original (signed minutes, engineer-stamped maps). B may still be the better engine, but we should offer "original + accessible version", and the Terms must cover it.
4. **Network:** this container can't reach district websites, ada.gov, or domain/trademark lookups right now. Phase 0 needs access to about 20 district hosts. I'll request exactly those hosts once I've chosen the packets.
5. **Phase 0 spends money:** about $50–$120 of Claude API usage to run both approaches on ~1,500–2,000 pages. I need your OK and an Anthropic API key before running it.
6. **Python:** the brief says 3.12; this container has 3.13. I'll pin 3.12 with `uv`, so CI and production match.
7. **Repo:** this work is going into the repo `college-tinder` (it was empty). You may want a dedicated private repo. I can create one if you ask.

## 5. Estimated monthly running costs

Assumptions: an average customer sends **250 pages/month** and pays about **$280/month** (a mix of plans). LLM cost is about **$0.036/page** on Opus 5.5 (~3k input tokens incl. page image, ~1.2k output incl. thinking at $4/$20 per MTok), and about **$0.018/page** with the Batch API. Sonnet 5.5 would be roughly half that; Phase 0 will measure the real figure. Commercial PDF SDK licensing is **excluded** until Phase 0 prices it. Prices are list prices as I understand them today; I'll confirm each when you create the accounts.

| | 10 customers | 100 customers | 1,000 customers |
|---|---|---|---|
| Pages/month | 2,500 | 25,000 | 250,000 |
| MRR (revenue) | ~$2,800 | ~$28,000 | ~$280,000 |
| Claude API (batch / non-batch) | $45 / $90 | $450 / $900 | $4,500 / $9,000 |
| Fly.io worker + Redis | $40 | $180 | $1,200 |
| Vercel Pro | $20 | $20 | $150 |
| Supabase | $25 | $60 | $600 |
| Cloudflare R2 (7-yr retention grows over time) | $5 | $20 | $300 |
| Resend | $20 | $20 | $90 |
| Sentry + uptime | $0 | $26 | $80 |
| Domains (main + outreach) | $3 | $3 | $3 |
| **Infrastructure + API subtotal** | **~$160** | **~$780** | **~$7,000** |
| Stripe (card ~3%; ACH 0.8% capped at $5; Invoicing 0.4%) | ~$95 | ~$900 | ~$6,000–$9,000 |
| **Human review at 30 s/page, $25/h** (full review) | ~$520 (≈21 h, likely you) | ~$5,200 | ~$52,000 |
| Human review with 10% sampling | n/a | ~$520 | ~$5,200 |
| **Gross margin with full review** | ~72% | ~76% | ~76% |

Infrastructure is cheap. **Review labour and payment fees are the real costs**, so the review-screen UX (keyboard-driven, problems highlighted, one-click approve) is a revenue feature.

## 6. Accounts you'll need (with steps when each phase needs them)

Phase 0: **Anthropic API key**, optional PDF SDK trials (PDFix, Apryse, Adobe PDF Services).
Phase 2+: GitHub (have), Vercel, Supabase, Cloudflare (DNS + R2), Fly.io, Stripe (Invoicing + ACH), Resend (+ inbound) or Postmark, Sentry.

## 7. Open decisions for you

1. Approve this plan (or change it).
2. Name: is packetready.com yours? If not, pick one (my pick: **AccessPacket** or **Boardwise Access**), then run a USPTO search.
3. Phase 0 budget: OK to spend up to ~$120 of Claude API, and to sign up for free trials of PDFix / Apryse / Adobe PDF Services?
4. Default LLM: start Phase 0 with Opus 5.5 and also benchmark Sonnet 5.5 and Haiku 5.5?
5. Keep building in `college-tinder`, or create a new private repo?
