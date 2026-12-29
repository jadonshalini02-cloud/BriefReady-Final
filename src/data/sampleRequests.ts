export interface SamplePreset {
  id: string;
  label: string;
  domain: string;
  summary: string;
  requestText: string;
}

export const SAMPLE_REQUEST_PRESETS: SamplePreset[] = [
  {
    id: 'preset-saas-fleet',
    label: 'B2B SaaS Fleet Analytics Portal',
    domain: 'B2B Logistics SaaS',
    summary: 'Multi-tenant operations portal for dispatchers with live route tracking and billing alerts.',
    requestText: `Hi team,

We need a web-based fleet analytics and dispatch portal for our mid-market logistics clients (around 40 to 250 vehicles per customer). Right now dispatchers export CSV files from three legacy GPS vendors and stitch spreadsheets together every morning.

Must-haves we already agreed on with leadership:
- Support multiple company workspaces so each client only sees their own vehicles and drivers.
- Live map dashboard showing active vehicles, current route status, and idle time alerts.
- Automated weekly PDF utilization reports emailed to fleet managers every Monday at 7:00 AM.
- Role-based access for Admins, Dispatchers, and Read-Only Finance reviewers.

Things we still need to figure out:
- It needs to feel fast and modern, especially when loading lots of historical trip data.
- We probably want single sign-on for bigger enterprise accounts later, and maybe an integration with their accounting or ERP software.
- Mobile support would be nice so managers can check KPIs on the road, though we are not sure if a responsive web app is enough or if we need native apps.

Let us know what else you need from us to scope phase 1 and get a proposal put together.`,
  },
  {
    id: 'preset-telehealth-mobile',
    label: 'Telehealth & Clinic Booking App',
    domain: 'Healthcare Mobile',
    summary: 'Patient appointment booking, secure intake forms, and clinician follow-up notes.',
    requestText: `Hey, following up on our call earlier about building a patient-facing app for our regional physiotherapy & wellness clinics (we currently have 6 locations).

Here is what patients should be able to do:
1. Search available clinicians by specialty and clinic location, and book 30- or 60-minute appointments.
2. Fill out digital medical intake and consent forms before arriving so the front desk stops scanning paper packets.
3. Receive SMS and push reminders 24 hours before their visit, with one-tap reschedule or cancel.
4. View post-visit exercise plans uploaded by their therapist.

A few constraints and open questions on our side:
- Patients sometimes visit clinics with spotty cell reception in the basement rooms, so intake forms shouldn't lose progress if connection drops.
- We store patient health records so security and compliance have to be rock solid, though our IT contractor hasn't confirmed which cloud environment we're approved for.
- Our booking calendar currently runs on an older clinic scheduling tool—we'll need two-way sync if possible, or we might replace it next year.
- Hoping to launch an initial pilot before our busy autumn season, budget is flexible depending on whether iOS and Android ship together.`,
  },
  {
    id: 'preset-ecommerce-erp',
    label: 'Headless E-Commerce & ERP Sync',
    domain: 'Omnichannel Retail',
    summary: 'B2B/D2C storefront redesign with custom tiered pricing and warehouse inventory sync.',
    requestText: `Request for Proposal: Storefront Modernization & Wholesale Portal

Brand: Northwind Architectural Hardware (selling both direct-to-consumer and to trade contractors/architects).

Confirmed Business Requirements:
- Replace our slow legacy WooCommerce storefront with a modern storefront supporting both retail shoppers and logged-in trade accounts.
- Trade accounts must see custom contract pricing tiers, net-30 invoice checkout, and downloadable spec sheets on every product page.
- Real-time stock availability per regional warehouse (East Coast and Midwest hubs) before checkout.
- Preserve existing SEO product URLs and migrate roughly 4,200 active SKUs plus customer order history from the past 3 years.

Unclear / Pending Internal Alignment:
- Our warehouse team uses NetSuite for inventory and fulfillment, and someone mentioned webhooks or middleware, so we need a clean sync approach without overselling during peak promos.
- We want richer product filtering (finish, load rating, fire certification) and maybe a 3D/CAD file previewer, depending on complexity.
- Design should match our updated print catalog aesthetic.
- Target budget range is roughly $45k-$70k for Phase 1, ideally live within 4 months, though multi-currency support for Canada is still being debated by finance.`,
  },
];
