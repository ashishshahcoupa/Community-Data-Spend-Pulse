/* =============================================================================
   Spend Pulse Demo — Aug 26
   Responsive recreation of the Figma prototype
   file ucs3z1HpsFCDhXQkluHDEd, starting frame 37:25015.

   Structure
     1. data           – copy, table rows and chart series lifted from the file
     2. ui helpers      – small render primitives
     3. screens         – one render function per full-page prototype frame
     4. overlays        – drawers / modals / tooltips / toast (OVERLAY nodes)
     5. navi chat       – the agent flow an action hands off to (212:47337)
     6. router + wiring – NAVIGATE, OVERLAY, SWAP, BACK, CLOSE, ON_HOVER
   ========================================================================== */
'use strict';

/* ===========================================================================
   1. DATA
   ======================================================================== */

const NAV = [
  { label: 'Spend Pulse', route: 'landing', active: true },
  { label: 'Agent Studio', route: 'agent-studio' },
  /* Sourcing is where the event Navi drafts lives, so it is a real destination
     rather than a label: the event page lights it, and the item is the way back
     to the event from anywhere else. */
  { label: 'Sourcing', route: 'sourcing-draft' },
  /* Signal 3's second action reviews a contract, and the contract is read in the
     contracts list rather than in a panel — so Contracts is a destination too,
     and it sits next to Sourcing the way the reference orders them. */
  { label: 'Contracts', route: 'contracts' },
  { label: 'Requests' }, { label: 'Orders' }, { label: 'Invoices', route: 'invoice' },
  { label: 'Payments' }, { label: 'Category Planner' },
  { label: 'Reports', route: 'opportunities' },
  /* Same reasoning as Sourcing: demo signal 2's action lands on the supplier's
     certificates, so Suppliers is a destination and the page lights it. */
  { label: 'Suppliers', route: 'supplier-certificates' },
  { label: 'Setup', route: 'setup' },
];

/* ===========================================================================
   LANDING SIGNAL CARDS — EDIT COPY HERE
   ---------------------------------------------------------------------------
   One object per card on the landing page. Everything a card shows, and
   everything its Signal Details drawer shows, comes from here — nothing else
   needs to change to add, remove or reword a card.

     id        stable key; per-card runtime state is stored under it
     title     card heading. Clamped to ONE line with an ellipsis (Figma R46),
               so keep it to ~40 characters
     body      description. Clamped to FOUR lines on the card; the drawer
               always shows it in full
     navi      Navi-recommended text. Omit for cards with no recommendation
     cta       label of the primary footer button
     status    starting state — 'New' | 'Viewed' | 'Completed' | 'Dismissed'
     ago       relative timestamp
     pinned    true to start pinned. Nothing here sets it: a pin is the
               reader's own mark, so every card opens unpinned and in the
               authored order below
     actionTaken  true if the action has already been taken. Replaces the Navi
               box with the `Last Updated by:` line and enables Mark As Completed
     by / at   who last updated the signal and when. The card and drawer show
               them as one `Last Updated by: <by> at <at>` line (see metaLine);
               the All Signals list shows them as two columns. `at` is optional
     triggered when the signal fired — the list's `Signal Triggered On` column
     detail    id of a bespoke drawer in OVERLAYS. When omitted, the generic
               Signal Details drawer is built from the fields below
     impacts   [[heading, detail], …] rows for the drawer's Impacts block
     exposure  { title, text, stats:[[label, value], …] } — the numbers behind
               the impacts, rendered INSIDE the Impacts block
     series    { name, period, values, ticks, yTitle, note } — the index behind
               an index-driven signal, drawn on its drawer as evidence
     action    { title, text } for the drawer's Navi-recommended Actions block
     actions   [{ id, title, text, cta, icon, overlay, pick, doneTitle,
               doneText, doneCta }, …] — for a signal that offers several
               co-equal actions instead of one. Each renders as its own panel,
               and each is taken independently: `state.signals[id].actions[aid]`
               remembers which ones have been. `pick: true` marks Navi's
               recommended one, which leads the block. Authoring `actions`
               replaces `action`; `cta` on the card comes from the picked one
     doneCta   { label, icon, overlay | route } — a way back into what the action
               produced, shown in the Actions panel once it has been taken
     ctaOverlay  overlay the footer CTA opens instead of taking the action
                 inline (used by the bespoke transfer flow)
     source    { logo, name, label } — a third-party provider to credit on the card
               footer and the drawer's meta row (see sourceMark). `label` also
               gives the drawer the data-source layout: the mark and
               "Data source: <name>" on one row, the chips under it
     riskDomain  key in RISK_DOMAINS — the Semantic Visions risk domain, drawn as
               a tag in the drawer's meta row
     articles  [{ publisher, date, title, summary, topics }, …] —
               the news a web-scraped signal was built from. The first is the
               lead article (Source Article in the drawer, and the card's
               Article version); all of them list in the drawer's article list

   The first three cards are the reference set from the Figma file — their copy
   is verbatim and should not be reworded.
   ======================================================================== */

/* Chart series a signal card authors directly, so they have to be declared
   before the cards that reference them.

   BLS Industrial Chemicals Index — the series behind the bulk solvent signal.
   Apr 26 (133) down to Oct 26 (117) is the 12% drop the card reports, so the
   chart is the evidence for the headline rather than a decoration beside it. */
const SOLVENT_INDEX = [128, 130, 132, 131, 130, 133, 129, 126, 122, 120, 118, 117];

/* Methanol contract price per gallon over the same year, drawn on the sourcing
   event's Pricing Intelligence block. It lags the index — that gap is the point
   of the block: what the market did against what we last paid. */
const METHANOL_PRICE = [1.86, 1.88, 1.85, 1.84, 1.82, 1.83, 1.79, 1.74, 1.70, 1.66, 1.63, 1.62];

/* The event's other two lines, for the Analytics Agent's price trend artifact
   (212:57685). Both are mapped to the same index as methanol — that is why they
   are in the same event — so they move with it rather than on their own, and
   are derived from it instead of being hand-drawn into a different shape. The
   ratios land each line on the market benchmark its line item quotes. */
const IPA_PRICE = METHANOL_PRICE.map((v) => Number((v * 1.2716).toFixed(2)));
const ACETONE_PRICE = METHANOL_PRICE.map((v) => Number((v * 0.7901).toFixed(2)));

/* Pre-Approved Contract Spend over the same year, read against the community
   peer average rather than against our own history — the signal behind this
   card is a benchmark gap, not a movement, so the chart carries two lines
   instead of one. Nov 25's 58% sliding to Oct 26's 48% is the slow bleed the
   headline reports; the peer line holds near 86% throughout, which is the
   whole point: the gap is persistent, not a one-off dip. */
const CONTRACT_SPEND_SELF = [58, 57, 56, 55, 54, 53, 52, 51, 50, 49, 49, 48];
const CONTRACT_SPEND_PEER = [85, 86, 85, 87, 86, 85, 87, 86, 85, 87, 86, 86];

const LANDING_SIGNALS = [
  {
    /* Off-Contract Spend Detected with the Coupa Category Strategy (CCS)
       integration. The same finding as the rail's first card, read against
       the category strategies that already cover IT Hardware. It has four
       versions, switched from the bottom left while its drawer is open (see
       OCCS_VERSIONS): Multiple Strategies is the full flow, and the others
       each take part of it away. Impacts, actions and the Navi line are read
       off the selected version, so the card and drawer follow the switch. */
    id: 'off-contract-ccs',
    title: 'Off-Contract Spend Detected',
    body: '$45,000 in off-contract spend was detected for Commodity IT Hardware in North America across 9 suppliers outside the preferred list.',
    get navi() { return occsVersion().navi; },
    status: 'New', ago: '1h ago', cta: 'View Opportunity',
    by: 'Jason Wills', at: 'Oct 15, 2026 2:45 PM', triggered: 'Oct 15, 2026 1:45 PM',
    get impacts() { return OCCS_IMPACTS.concat(occsVersion().impact ? [occsVersion().impact] : []); },
    get actions() { return occsVersion().actions; },
  },
  {
    /* Supplier Health Level Changed (Supplier Risk Aware). The supplier's
       Supplier Health level moved up a band, and the drawer puts numbers on
       how much of the org's spend that supplier carries, so the change can be
       weighed against the exposure. One action, to the supplier's Supplier
       Health page (SCREENS['supplier-health-jack']), opened in a new tab. */
    id: 'supplier-health-jack',
    title: 'Supplier Health Level Changed',
    body: 'The Supplier Health level for supplier Jack-of-all-Trades has changed from Trusted Supplier to Best in Class Supplier (65 to 88).',
    navi: 'Navi recommends reviewing the Supplier Health profile to understand which factors are driving the change.',
    status: 'New', ago: '1h ago', cta: 'Review Supplier Health',
    by: 'Jason Wills', at: 'Oct 15, 2026 2:50 PM', triggered: 'Oct 15, 2026 2:49 PM',
    impacts: [
      ['Change in Supplier Health Profile',
        'A change in Supplier Health level indicates a shift in the supplier’s overall risk and performance, which may affect your organization’s exposure to this supplier.'],
    ],
    /* The spend the change touches: the last 12 months with the supplier,
       and the purchase orders and invoices behind it. */
    exposure: {
      title: 'Spend Exposure',
      text: 'Jack-of-all-Trades carried $2.46M of spend over the last 12 months, across 38 purchase orders and 114 invoices.',
      /* Amounts only; the counts are in the sentence above. */
      stats: [['Total Spend (Last 12 Months)', '$2.46M'], ['Purchase Orders', '$1.92M'],
        ['Invoices', '$1.78M']],
    },
    action: {
      title: 'Review Supplier Health',
      text: 'Go to the Supplier Health page to investigate which risk and performance factors triggered this change.',
      /* The supplier's Supplier Health page, in Coupa Suppliers, in a new tab;
         opening it is the review, so the action is marked taken. */
      cta: 'Review Supplier Health', ctaIcon: 'open_in_new', tab: 'supplier-health-jack',
      doneCta: { label: 'View Supplier Health', tab: 'supplier-health-jack', icon: 'open_in_new' },
      doneTitle: 'Supplier Health profile was reviewed on Oct 15, 2026',
      doneText: 'The Supplier Health profile for Jack-of-all-Trades was reviewed on Oct 15, 2026, '
        + 'with the change from Trusted Supplier to Best in Class Supplier (65 to 88)',
    },
  },
  {
    /* Semantic Visions (R48). A third-party signal from a web-scraping provider:
       SV classifies and deduplicates news about a Coupa supplier into an event,
       and sends it once it passes the thresholds the customer set in SV. That
       makes this the first signal whose evidence is a set of articles, and the
       first with a risk domain (one of SV's six: RISK_DOMAINS). Its story,
       figures and actions are from JK's drawer frame (2026-12-08).

       The card has two versions, switched from the bottom left of the landing
       page (SV_CARD_VARIANTS): Standard is the normal card with its Navi line,
       and Article shows the lead article in that box's place. */
    id: 'sv-first-brands',
    title: 'First Brands Group ordered into Chapter 7 liquidation',
    body: 'Semantic Visions detected a bankruptcy event for First Brands Group, a supplier with '
      + '$17.8M in annual spend. A judge rejected its Chapter 11 plan on Sep 4, 2026. 6 articles '
      + 'reported it in the last 14 days.',
    /* JK's card frame says $12.5M in annual spend and the drawer frame says $17.8M.
       Both use the drawer's figure so the card and drawer agree. */
    cardBody: 'Bankruptcy event detected for a supplier with $17.8M in annual spend. '
      + 'Estimated $2.4M at risk.',
    navi: 'Navi suggests creating a CSO event to qualify alternate suppliers before the liquidation stops supply.',
    status: 'New', ago: '3h ago', cta: 'Create CSO Event',
    by: 'Jason Wills', at: 'Oct 15, 2026 2:40 PM', triggered: 'Oct 15, 2026 11:40 AM',
    source: { logo: 'assets/semantic-visions-logo.svg', name: 'Semantic Visions', label: true },
    riskDomain: 'financial',
    supplierName: 'First Brands Group',
    /* What SV sends as evidence: each article with a brief, translated to the
       reader's language automatically, so the reader never sees a language tag.
       The first is the lead article, shown in full in Source Article; every
       article lists in the article drawer. None has a URL yet, so the article
       view embeds a stand-in. */
    articles: [
      { publisher: 'wfiwradio.com', date: 'Sep 4, 2026',
        title: 'Judge rejects First Brands bankruptcy plan',
        summary: 'A judge rejected the company’s Chapter 11 plan and ordered Chapter 7 liquidation '
          + 'after scrapping a litigation-funded repayment scheme.',
        topics: ['Bankruptcies', 'Corporate lawsuits'] },
      { publisher: 'truckpartsandservice.com', date: 'Sep 4, 2026',
        title: 'First Brands Group to liquidate after court rejects reorganization',
        summary: 'The aftermarket parts supplier will wind down its operations, leaving distributors '
          + 'to find other sources for filters, brakes and wipers.' },
      { publisher: 'insolvencyguardian.com.au', date: 'Sep 5, 2026',
        title: 'Auto parts maker First Brands converted to Chapter 7',
        summary: 'The court converted the case after creditors objected to the litigation-funded plan, '
          + 'and a trustee will now sell off the company’s assets.' },
      { publisher: 'autoteile-markt.de', date: 'Sep 5, 2026',
        title: 'First Brands: court orders liquidation',
        summary: 'European customers of the US parts group are reviewing open orders as the '
          + 'liquidation puts deliveries in doubt.' },
      { publisher: 'restructuring-daily.com', date: 'Sep 8, 2026',
        title: 'Creditors weigh recovery as First Brands heads to liquidation',
        summary: 'Unsecured creditors, including trade suppliers, expect low recoveries once '
          + 'secured lenders are repaid.' },
      { publisher: 'info-auto.fr', date: 'Sep 12, 2026',
        title: 'First Brands Group: suppliers face the liquidation',
        summary: 'Buyers are moving volume to alternative manufacturers ahead of the asset sale.' },
    ],
    impacts: [
      ['It will put supply from First Brands Group at risk',
        'A Chapter 7 liquidation winds the business down, so open orders may not be fulfilled and contracted supply may stop'],
      ['It will leave open spend exposed to a failing supplier',
        'Prepayments and unpaid invoices against First Brands Group may not be recovered once its assets are liquidated'],
    ],
    exposure: {
      title: 'Supplier Exposure',
      text: 'This supplier affects 2 Active Contracts, 14 Purchase Orders and 31 Invoices.',
      stats: [['Estimated Spend at Risk', '$2.4M'], ['Open PO Spend', '$1.9M'],
        ['Unpaid Invoices', '$0.5M']],
    },
    /* Actions from JK's drawer frame. None opens a form in this prototype, so
       each is taken in place, the way an action with no overlay is. */
    actions: [
      {
        id: 'cso-event', pick: true,
        title: 'Create a CSO Event',
        text: 'Navi suggests qualifying alternate suppliers for the categories First Brands Group '
          + 'covers, so open demand has somewhere to go if the liquidation stops supply.',
        cta: 'Create CSO Event',
        doneTitle: 'CSO event was created on Oct 15, 2026',
        doneText: 'A CSO event to qualify alternate suppliers for the categories First Brands Group covers was created on Oct 15, 2026',
      },
      {
        id: 'risk-assessment',
        title: 'Start a Supplier Risk Assessment',
        text: 'Reassess the supplier and record the bankruptcy in its risk profile.',
        cta: 'Start Assessment',
        doneTitle: 'Supplier risk assessment was started on Oct 15, 2026',
        doneText: 'A risk assessment for First Brands Group was started on Oct 15, 2026, with the bankruptcy recorded in its risk profile',
      },
      {
        id: 'review-pos',
        title: 'Review Open POs and Payment Terms',
        text: 'Hold prepayments and check the 14 open purchase orders.',
        cta: 'View POs',
        doneTitle: 'Open POs and payment terms were reviewed on Oct 15, 2026',
        doneText: 'The 14 open purchase orders with First Brands Group and their payment terms were reviewed on Oct 15, 2026',
      },
    ],
  },
  {
    /* The combined signal (Combined Opportunities, epic CD-619124; see
       COMBINED_OPPORTUNITIES in Spend Pulse Docs). An Off-Contract Spend
       opportunity that knows it is not alone: two other signals on the rail
       read the same commodity, so the drawer carries a Related Signals section
       pointing at them and the card says how many there are. `related` names
       them by id, so their titles and descriptions are read off the signals
       themselves and cannot drift from the cards they open. Third on the rail. */
    id: 'off-contract-it-hardware-na',
    title: 'Off-Contract Spend Detected',
    /* Where its spend was read from, as the Opportunities grid's Data Source
       column says it: its 9 lines mix Coupa and AIC (OPP_OFF_SRC). */
    dataSource: 'both',
    body: '$45,000 in off-contract spend was detected for Commodity IT Hardware in North America across 9 suppliers outside the preferred list.',
    navi: 'Navi suggests creating a new Category Strategy for IT Hardware to reduce risk and supplier fragmentation.',
    status: 'New', ago: '1h ago', cta: 'Create Strategy',
    by: 'Jason Wills', at: 'Oct 15, 2026 2:40 PM', triggered: 'Oct 15, 2026 1:40 PM',
    impacts: [
      ['Missed Cost Savings Opportunities',
        'Purchasing outside of contracts or POs bypasses negotiated discounts resulting higher overall category spend.'],
      ['Decreased Spend Visibility and Compliance',
        'Unmanaged spend bypasses standard approval workflows, reducing reporting accuracy for Chart of Accounts and Legal Entities.'],
      ['1 Active Category Strategy affected',
        'The $45,000 of off-contract spend falls under IT Hardware Strategy FY26, last updated Jul 28, 2026.'],
    ],
    action: {
      title: 'Create New Strategy',
      text: 'No category strategy covers Commodity IT Hardware yet. Navi’s Strategy Creation Agent '
        + 'can start one from this signal, using the $45,000 of off-contract spend and the 9 '
        + 'suppliers behind it as its starting context.',
      /* The strategy is built in Category Strategy, outside Spend Pulse, so the
         button carries the leaving-the-page glyph. There is no Category
         Strategy screen here, so taking it marks the action taken in place. */
      cta: 'Create Category Strategy', ctaIcon: 'open_in_new',
      doneTitle: 'Category strategy was started on Oct 15, 2026',
      doneText: 'Navi’s Strategy Creation Agent started a category strategy for IT Hardware on '
        + 'Oct 15, 2026, with the $45,000 of off-contract spend and its 9 suppliers as its '
        + 'starting context',
    },
    related: {
      label: 'Commodity: IT Hardware',
      ids: ['supplier-fragmentation-it-hardware', 'contract-expiring-it'],
    },
    /* The 9 suppliers, as the off-contract lines the Opportunities workbench
       lists for this signal. Amounts sum to the $45,000 in the description. */
    offContract: {
      region: 'North America', commodity: 'IT Hardware',
      from: 'Jul 1, 2026', to: 'Sep 30, 2026',
      lines: [
        ['Apex Tech Resellers', 1847.36], ['BrightPath Computing', 2412.90],
        ['Cobalt Systems Supply', 3168.45], ['Delta Office Tech', 3902.11],
        ['Evergreen IT Traders', 4571.80], ['Fairview Electronics', 5264.37],
        ['Granite Hardware Co.', 6288.04], ['Harbor Point Computers', 7795.62],
        ['Northline Digital', 9749.35],
      ],
    },
  },
  {
    id: 'asn-delayed',
    title: 'ASN Indicates Delayed Shipment',
    /* Six days late, off a promised date the demo has not reached yet. The
       original pair was three months apart, which read as a lost shipment
       rather than a delay worth transferring stock over. */
    body: 'Shipment with ASN #4587321 from Supplier Apex Chemicals is delayed and now expected to arrive on Oct 20, 2026 instead of Oct 14, 2026, impacting raw material availability.',
    navi: 'Transfer stock from Pincrest Logistics Hub to Northgate Distribution Center to keep this delay from reaching manufacturing.',
    status: 'New', ago: '1h ago', cta: 'Initiate Transfer',
    by: 'Jason Wills', at: 'Oct 15, 2026 1:30 PM', triggered: 'Oct 15, 2026 12:30 PM',
    impacts: [
      ['It will increase Average Fulfillment Time',
        'Average Fulfillment Time increased from 3 days to 3.5 days'],
      ['It will decrease Average Item Qty. Fill Rate',
        'Average Item Qty. Fill Rate decreased from 94% to 92%'],
    ],
    action: {
      title: 'Internal Warehouse Transfer',
      text: 'Navi suggests transferring stock from Pincrest Logistics Hub in Chicago to Northgate Distribution Center in Texas, based on where your network currently has available stock, keeping this delay from reaching manufacturing.',
      doneTitle: 'Internal Warehouse Transfer was initiated on Oct 15, 2026',
      doneText: 'Internal warehouse transfer from Pincrest Logistics Hub in Chicago to Northgate Distribution Center in Texas was initiated on Oct 15, 2026',
    },
    supplier: true, supplierName: 'Apex Chemicals', ctaOverlay: 'sd-transfer',
    transfer: { from: 'Pincrest Logistics Hub', fromLoc: 'Chicago',
      to: 'Northgate Distribution Center', toLoc: 'Texas' },
  },
  {
    /* Demo signal 2. Replaced the Steel Mill price-index card, which moved to
       EXTRA_SIGNALS — its drawer is shared with the Silver signal, so nothing
       was lost by taking it off the landing rail. */
    id: 'cert-expiry-meridian',
    title: 'Expiring Supplier Certificate',
    body: 'The Minority Business Enterprise certificate for supplier Meridian Packaging Solutions expires in 30 days, and no renewal evaluation has been initiated in the system.',
    navi: 'Review the expiring Minority Business Enterprise certificate and send a renewal request to Meridian Packaging Solutions.',
    status: 'New', ago: '1h ago', cta: 'Renew Certificate',
    by: 'Jason Wills', at: 'Oct 15, 2026 9:15 AM', triggered: 'Oct 15, 2026 8:15 AM',
    impacts: [
      ['It will put supplier diversity compliance reporting at risk',
        'The certificate supports your supplier diversity commitments and lapses in 30 days with no renewal evaluation started'],
      ['It will affect 2 active contracts',
        'Contract terms tied to this supplier’s diversity status are at risk once the certificate lapses'],
    ],
    action: {
      title: 'Review and Renew Certificate',
      text: 'Spend Pulse recommends reviewing the expiring certificate and initiating a renewal request directly to Meridian Packaging Solutions.',
      /* The certificate is read on the supplier record, not in a panel, so this
         action is a page rather than a form: `signal-action` leaves the drawer
         and lights Suppliers. The renewal form is still where the request is
         sent — the expiring row on that page opens it. */
      route: 'supplier-certificates',
      doneTitle: 'Certificate renewal request was sent on Oct 15, 2026',
      doneText: 'A renewal request for the Minority Business Enterprise certificate was sent to Meridian Packaging Solutions on Oct 15, 2026',
    },
    /* The request that went out stays reachable after the action — the renewal
       form carries the certificate's own fields, so nothing had to be duplicated
       onto the drawer to keep it available. */
    doneCta: { label: 'View Renewal Request', overlay: 'sd-cert-renewal' },
    exposure: {
      title: 'Supplier Exposure',
      text: 'Meridian Packaging Solutions has 3 invoices awaiting payment and 2 active contracts tied to this certificate.',
      stats: [['Spend YTD', '$284K'], ['Invoices Awaiting Payment', '$42.5K'],
        ['Active Contracts', '2']],
    },
    supplierName: 'Meridian Packaging Solutions',
    detail: 'sd-cert-expiry', ctaOverlay: 'sd-cert-renewal',
    certificate: {
      name: 'Minority Business Enterprise (MBE)',
      body: 'National Minority Supplier Development Council',
      number: 'MBE-2023-48117',
      issued: 'Nov 11, 2023',
      expires: 'Nov 10, 2026',
      remaining: '30 days',
    },
  },
  {
    /* Demo signal 0, the community-benchmark beat. Unlike the BLS card, the
       comparison is read off Coupa's own community data rather than a
       third-party index, so there is no `source` badge — the two lines on the
       chart (ours, the peer average) are the evidence instead of a provider
       mark. The gap concentrates in MRO and Office Supplies, which is why
       Navi's recommended sourcing event names those two categories. */
    id: 'low-contract-spend-community',
    title: 'Low Pre-Approved Contract Spend Compared to Community Peers',
    /* Reads off Coupa's own community data rather than a third-party index —
       `communityMark` is this card's equivalent of `source`'s BLS badge, a
       mark that credits where the insight came from rather than decoration. */
    communityInsight: true,
    body: 'Your on-contract spend is at 48%, which is significantly lower than the community peer average of 86%.',
    navi: 'Navi recommends initiating a sourcing event for MRO and Office Supplies categories with your preferred suppliers to manage the off-contract spend.',
    status: 'New', ago: '15m ago', cta: 'Create Sourcing Event',
    by: 'Jason Wills', at: 'Oct 15, 2026 2:30 PM', triggered: 'Oct 15, 2026 1:30 PM',
    series: {
      name: 'Pre-Approved Contract Spend: You vs. Community Peers', period: 'Last 1 Year',
      values: CONTRACT_SPEND_SELF, peerValues: CONTRACT_SPEND_PEER,
      peerLabel: 'Community Peer Average',
      ticks: [100, 80, 60, 40, 20], yTitle: '% of Total Spend',
      fmt: (t) => `${t}%`,
      note: 'Your on-contract spend has slid from *58%* to *48%* over the past year, while the '
        + 'community peer average has held near *86%* throughout — a gap that is widening rather '
        + 'than closing.',
    },
    impacts: [
      ['It will increase risk and compliance exposure',
        'Spend placed outside negotiated contracts bypasses the insurance, pricing and compliance terms built into those agreements'],
      ['It will reduce orders placed through structured buying channels',
        'Off-contract purchases skip catalogs and preferred suppliers, weakening visibility and control over the category'],
    ],
    exposure: {
      title: 'Community Benchmark Exposure',
      text: 'The gap concentrates in MRO and Office Supplies, led by North America and LATAM, where '
        + 'spend increasingly moves outside catalogs and preferred suppliers.',
      /* The three numeric KPIs carry a peer value and a trend the same way a
         Metrics-widget tile does (see `metricTile`) — this signal's whole
         argument is a comparison against the community, so its own exposure
         numbers read against peers too rather than sitting alone. Top
         Commodities has no number to read a peer or direction on, so instead
         it carries a hand-off to Navi for a closer look at the two categories
         named, and leads the block as its own full-width card (see
         `exposureKpiBlock`, 381:11043). */
      stats: [
        ['Off-Contract Spend', '$3.63M', { peer: '$210K', delta: '+18%', dir: 'up' }],
        ['Orders on Catalog', '26%', { peer: '91%', delta: '-6%', dir: 'down' }],
        ['Count of Suppliers', '150', { peer: '95', delta: '+12', dir: 'up' }],
        ['Top Commodities', 'MRO, Office Supplies', { cta: 'Analyze Further' }],
      ],
    },
    action: {
      title: 'Initiate a Sourcing Event',
      text: 'Navi recommends initiating a sourcing event for MRO and Office Supplies categories '
        + 'with your preferred suppliers to manage the off-contract spend.',
      doneTitle: 'Two sourcing events were drafted on October 15, 2026',
      doneText: 'A sourcing event for MRO and a separate one for Office Supplies were drafted by '
        + 'Navi, each inviting your preferred suppliers in North America and LATAM.',
      /* Same hand-off as Price Index Decreased: Bulk Solvent's own Create
         Sourcing Event — the drawer (or the card) goes, and the chat picks it
         up from here (see NAVI_FLOWS['sourcing-event-community']). */
      naviFlow: 'sourcing-event-community',
    },
    doneCta: { label: 'View Sourcing Events', route: 'sourcing-draft' },
    ctaOverlay: 'sd-sourcing-event',
    /* Two separate events, not one event with two line items — MRO and
       Office Supplies are different categories with different suppliers,
       and no business sources them as a single event. `seSourcing` picks
       one of these by `state.event.part`; the sourcing-draft page banners
       which one and links to the other (see `se-switch-part`). */
    sourcingEvents: [
      {
        eventId: 'SE-2026-0418', item: 'MRO',
        description: 'MRO consumables, preferred-supplier catalog items',
        volume: 'Standing catalog orders',
        benchmark: [['Off-Contract Spend', '$3.63M'], ['Orders on Catalog', '26%'],
          ['Count of Suppliers', '150'], ['Peer Average On-Contract', '86%']],
        suppliers: [
          ['Granite Peak Industrial Supply', 'Preferred • MRO • 3 contracts • 98% on-time'],
          ['Crestline MRO Partners', 'Preferred • MRO • 1 contract • 95% on-time'],
        ],
        lines: [
          {
            name: 'MRO Consumables',
            request: [
              ['Item Name', 'MRO consumables, preferred-supplier catalog items'],
              ['Justification', 'Pre-approved contract spend is 48% against a community peer '
                + 'average of 86%, concentrated first in MRO. Catalog items sourced off-contract '
                + 'carry none of the pricing or compliance terms already negotiated.'],
              ['Category', 'MRO'],
              ['Supplier', 'Granite Peak Industrial Supply, Crestline MRO Partners'],
            ],
            sourcing: [
              ['Contract Term', 'Annual'],
              ['Region', 'North America, LATAM'],
              ['Needed by Date', '12/ 01/ 2026'],
              ['Quantity', 'Standing catalog order'],
              ['Price/ Unit', 'Per preferred-supplier catalog'],
            ],
            draft: {
              commodity: 'MRO', coupaCommodity: 'MRO - Consumables',
              description: 'MRO consumables, preferred-supplier catalog items',
              quantity: '—', unit: 'Each', currency: 'USD',
              needBy: 'Dec 1, 2026', shipping: 'FOB Destination',
            },
          },
        ],
      },
      {
        eventId: 'SE-2026-0419', item: 'Office Supplies',
        description: 'Office supplies, preferred-supplier catalog items',
        volume: 'Standing catalog orders',
        benchmark: [['Off-Contract Spend', '$3.63M'], ['Orders on Catalog', '26%'],
          ['Count of Suppliers', '150'], ['Peer Average On-Contract', '86%']],
        suppliers: [
          ['Beacon Office Solutions', 'Preferred • Office Supplies • 2 contracts • 97% on-time'],
          ['Alder Workplace Supply', 'Preferred • Office Supplies • 1 contract • 96% on-time'],
        ],
        lines: [
          {
            name: 'Office Supplies',
            request: [
              ['Item Name', 'Office supplies, preferred-supplier catalog items'],
              ['Justification', 'Same benchmark gap, concentrated second in Office Supplies. '
                + 'Moving the category onto catalog recaptures the compliance and pricing terms '
                + 'off-contract spend is bypassing.'],
              ['Category', 'Office Supplies'],
              ['Supplier', 'Beacon Office Solutions, Alder Workplace Supply'],
            ],
            sourcing: [
              ['Contract Term', 'Annual'],
              ['Region', 'North America, LATAM'],
              ['Needed by Date', '12/ 01/ 2026'],
              ['Quantity', 'Standing catalog order'],
              ['Price/ Unit', 'Per preferred-supplier catalog'],
            ],
            draft: {
              commodity: 'Office Supplies', coupaCommodity: 'Office Supplies - General',
              description: 'Office supplies, preferred-supplier catalog items',
              quantity: '—', unit: 'Each', currency: 'USD',
              needBy: 'Dec 1, 2026', shipping: 'FOB Destination',
            },
          },
        ],
      },
    ],
  },
  {
    /* Demo signal 3. Replaced the SilverLine financial-risk card, which said the
       same thing with different numbers — two supplier-risk cards on one rail
       would have read as a duplicate rather than a second story. */
    id: 'supplier-risk-coastal',
    title: 'Supplier Risk Score Change',
    body: 'The risk score for supplier Coastal Fabrication Group has changed from Low to Moderate, driven by a weakening financial position.',
    navi: 'Flag the contract up for renewal for review and identify a backup supplier for upcoming orders.',
    status: 'New', ago: '2h ago', cta: 'Start Risk Reassessment',
    by: 'Jason Wills', at: 'Oct 15, 2026 2:05 PM', triggered: 'Oct 15, 2026 12:05 PM',
    impacts: [
      ['It will expose new spend to a higher-risk supplier',
        'Routing further spend to Coastal Fabrication Group without review carries risk if their financial position keeps deteriorating'],
      ['It will put the upcoming contract renewal at risk',
        'A contract renews in 45 days and 2 purchase orders are currently in flight'],
    ],
    exposure: {
      title: 'Supplier Exposure',
      text: 'Coastal Fabrication Group has 2 open purchase orders currently in flight and 1 contract up for renewal in 45 days.',
      stats: [['Spend YTD', '$612K'], ['Open Purchase Orders', '2'],
        ['Contract Renewal', '45 days']],
    },
    /* Two actions. The reassessment is the recommended one and leads; reviewing
       the contract is the alternative, and it is a plain second panel — no AI
       glyph and an outline button, the way signal 5's alternatives read. Each
       carries its own `doneCta`, since with several actions a signal-level one
       could only ever point back at the first. */
    actions: [
      {
        /* `dead`: drawn as Navi's pick but goes nowhere. The demo runs signal 3
           through Review Contracts, so the reassessment's form is never shown
           and the button is left in place only so the panel reads as it would. */
        id: 'risk-reassess', pick: true, dead: true,
        title: 'Start a Supplier Risk Reassessment',
        text: 'Reassess Coastal Fabrication Group on financial and delivery risk before the '
          + 'renewal comes up. Navi will surface two qualified alternate suppliers in the same '
          + 'category, based on past performance and available capacity.',
        cta: 'Start Risk Reassessment', overlay: 'sd-risk-reassess',
        doneTitle: 'Supplier risk reassessment was started on Oct 15, 2026',
        /* Only what this action did. Flagging the contract used to be part of
           the same sentence, back when the signal had one action; it is the
           second action's own line now, and claiming it here would contradict
           the panel below whenever the reassessment is the only one taken. */
        doneText: 'A risk reassessment for Coastal Fabrication Group was started on Oct 15, 2026, with two qualified alternates in the same category returned alongside it',
        /* The reassessment form is where the two suggested alternates live, so
           the panel keeps a way back to it once the action is taken. */
        doneCta: { label: 'View Risk Reassessment', overlay: 'sd-risk-reassess', icon: 'open_in_new' },
      },
      {
        id: 'review-contracts',
        title: 'Review Contracts',
        /* The script's beat for this action, then what opening it actually
           shows: no icon, so the AI glyph stays with Navi's pick above. */
        text: 'Spend Pulse recommends flagging this contract for review before renewal and '
          + 'considering a backup supplier for upcoming orders. Opening it shows the contract that '
          + 'renews in 45 days, the two purchase orders currently in flight against it, and what the '
          + 'risk change means for each.',
        cta: 'Review Contracts', overlay: 'sd-contract-review',
        /* Like signal 2's certificate: the contract is read on the contract
           record, so this action is a page rather than a form. `signal-action`
           takes the route ahead of the overlay, leaves the drawer and lights
           Contracts; the flag itself is still raised from the form, which the
           row's pencil opens.

           Unlike the certificate, the flag is the whole of what this action
           asks for, and being taken to the record is how it is raised — so the
           signal is marked acted on as the reader leaves, rather than waiting
           on a form they were never sent to. */
        route: 'contracts', commitOnRoute: true,
        doneTitle: 'Contract was flagged for review on Oct 15, 2026',
        doneText: 'Contract CTR-2024-0881 with Coastal Fabrication Group was flagged for review on '
          + 'Oct 15, 2026, ahead of its Nov 27, 2026 renewal',
        doneCta: { label: 'View Contract Review', overlay: 'sd-contract-review', icon: 'open_in_new' },
      },
    ],
    /* The contract the renewal clock is running on, and the two orders already
       placed against it — what `sd-contract-review` shows. */
    contracts: {
      id: 'CTR-2024-0881', scope: 'Fabricated Metal Components',
      /* The contract's own title and start date. Only the Contracts list shows
         them, but they belong to the contract rather than to that page — the
         drawer and the list read the same record. */
      name: 'Fabricated Metal Components Supply Agreement', starts: 'Nov 28, 2024',
      value: '$612K / yr', renews: 'Nov 27, 2026', notice: '30 days',
      orders: [
        ['PO-2026-4471', 'Weldments, mixed gauge', '$84,200', 'Nov 4, 2026'],
        ['PO-2026-4518', 'Pressure vessel brackets', '$47,650', 'Nov 19, 2026'],
      ],
    },
    supplierName: 'Coastal Fabrication Group',
    /* No `detail` — the generic drawer renders everything this signal has,
       including the exposure block. Only the action needs a bespoke form. */
    ctaOverlay: 'sd-risk-reassess',
    risk: {
      from: 'Low', to: 'Moderate',
      /* `Navi suggests two qualified alternate suppliers in the same category
         based on past performance and capacity` — the script's closing beat. */
      alternates: [
        ['Harbor Metalworks Inc.', 'Same category • 98% on-time over 24 months • capacity available'],
        ['Ironline Fabrication Co.', 'Same category • 96% on-time over 18 months • capacity available'],
      ],
    },
  },
  {
    /* Demo signal 4, the BLS beat. Replaced the HC WORLD off-contract card,
       which was a spend-leakage story rather than a market-movement one — the
       script's fourth signal is a price drop picked up from an index, so the
       drawer carries the index itself (`series`) as its evidence. */
    id: 'price-drop-bulk-solvent',
    title: 'Price Index Decreased: Bulk Solvent',
    /* Two lines in the drawer: the movement, then where it was read from. The
       break is a literal newline, kept by `white-space:pre-line`. The card
       carries the movement alone (`cardBody`) — the BLS mark beside its status
       already credits the source there. */
    body: 'Price Index for Bulk Solvent has decreased by 12% between April 2026 to October 2026.\n'
      + 'Data source: U.S. Bureau of Labor Statistics (BLS).',
    cardBody: 'Price Index for Bulk Solvent has decreased by 12% between April 2026 to October 2026.',
    navi: 'Navi recommends initiating a sourcing event for bulk solvent with your preferred suppliers while the market price remains below your contracted price.',
    status: 'New', ago: '1h ago', cta: 'Create Sourcing Event',
    by: 'Jason Wills', at: 'October 15, 2026 11:40 AM', triggered: 'October 15, 2026 10:40 AM',
    /* The only signal in the set whose evidence comes from outside Coupa, so
       the only one that credits a provider on its card (161:22433). The mark is
       the BLS logo exported from that frame — see `source` in signalCard. */
    source: { logo: 'assets/bls-logo.svg', name: 'U.S. Bureau of Labor Statistics' },
    /* The index the signal was picked up from, drawn above Impacts. Apr 26's
       peak of 133 down to 117 in Oct 26 is the 12% the card reports. */
    series: {
      name: 'BLS Price Index: Bulk Solvent', period: 'Last 1 Year',
      values: SOLVENT_INDEX, ticks: [140, 130, 120, 110, 100], yTitle: 'Index Value',
      /* `*marked*` runs come through `emph` as bold: the figures are what the
         reader is looking for once they have looked at the picture. */
      note: 'The index for Bulk Solvent held near *130* through the first half of the '
        + 'period, then fell steadily from its April peak of *133* to *117* in October, a '
        + '*12% decline over six months*.',
    },
    impacts: [
      ['It will leave contracted bulk solvent priced above market',
        '3 active contracts covering $1.9M of annual bulk solvent spend are priced against the pre-drop index'],
      ['It will overstate the cost of 4 open purchase orders',
        '4 purchase orders and 9 invoices in the category are still transacting at the old rate'],
    ],
    exposure: {
      title: 'Category Exposure',
      text: 'Bulk solvent spend is spread across 5 active suppliers, 3 active contracts, '
        + '2 expiring contracts in 90 days, 4 open purchase orders and 9 invoices.',
      stats: [['Estimated Spend Impact', '$228K'], ['Contracted Spend', '$1.9M'],
        ['Open PO Value', '$316K'], ['Invoices', '$74.2K']],
    },
    action: {
      title: 'Initiate a Sourcing Event',
      text: 'Navi’s event creation agent can draft a sourcing event for bulk solvent '
        + 'with your line items, the market benchmark and your invite list are already assembled.',
      doneTitle: 'Sourcing event was drafted on October 15, 2026',
      doneText: 'Sourcing event SE-2026-0417 for Bulk Solvent was drafted by Navi’s event '
        + 'creation agent on October 15, 2026 and invites 5 preferred solvent suppliers',
      /* Launching the event *is* the hand-off to the agent, so this action does
         not open a form — it opens the Navi chat and lets the agent draft it
         (212:47337). See NAVI_FLOWS. Once the event exists, `doneCta` goes to
         the Sourcing tab. */
      naviFlow: 'sourcing-event',
    },
    /* The event lives on the Sourcing tab once it is drafted, so the way back
       into it is that page, with Sourcing lit, not the event form drawn as a
       panel over the signal. */
    doneCta: { label: 'View Sourcing Event', route: 'sourcing-draft' },
    supplierName: 'Bulk Solvent category',
    ctaOverlay: 'sd-sourcing-event',
    /* Everything the sourcing event form shows. `benchmark` is the pricing
       intelligence, `lines` are what goes to market, and `bids` are what came
       back once the event was published. */
    sourcing: {
      eventId: 'SE-2026-0417', item: 'Bulk Solvent',
      description: 'Methanol, technical grade, 55-gal drum',
      volume: '180,000 gal / yr',
      /* Units live in the label, not the value — `$1.62 – $1.88 / gal` wraps
         onto a second line in a stat card and drags the row's height with it. */
      benchmark: [['Last Purchase Price ($/gal)', '$1.83'],
        ['12-Month Range ($/gal)', '$1.62 to $1.88'],
        ['Market Benchmark ($/gal)', '$1.62'],
        /* The index's own six-month move, not the line's: the series that
           triggered the signal fell 12.0%, methanol itself 11.5%, and the label
           says which of the two this is so the event page's per-line strip does
           not read as contradicting it. */
        ['Index Trend (6 Mo)', '−12.0%']],
      suppliers: [
        ['Cascade Solvents & Chemicals', 'Preferred • 4 contracts • 99% on-time'],
        ['Delta Industrial Chemicals', 'Preferred • 2 contracts • 97% on-time'],
        ['Northbridge Solvent Co.', 'Preferred • 1 contract • 96% on-time'],
        ['Verity Chemical Partners', 'Qualified • no current contract'],
        ['Sable Ridge Chemicals', 'Qualified • no current contract'],
      ],
      /* The event's line items, and the fields the agent filled in for each —
         what the Review Request page (212:43650) reads. `request` is the ask,
         `sourcing` is how it goes to market, which is the split the two cards
         in that frame make. Every value here follows from the signal: the
         index that moved, the contracts priced against it, and the preferred
         suppliers already under contract for the line. */
      lines: [
        {
          name: 'Methanol, Technical Grade',
          request: [
            ['Item Name', 'Methanol, technical grade, 55-gal drum'],
            ['Justification', 'The BLS Price Index for Bulk Solvent fell 12% over six months while '
              + '3 active contracts covering $1.9M of annual bulk solvent spend stayed priced '
              + 'against the pre-drop index. Taking the line to market now captures the drop '
              + 'before renewal.'],
            ['Category', 'Bulk Solvent'],
            ['Supplier', 'Cascade Solvents & Chemicals, Delta Industrial Chemicals, '
              + 'Northbridge Solvent Co.'],
          ],
          sourcing: [
            ['Contract Term', 'Annual'],
            ['Region', 'North America'],
            ['Needed by Date', '12/ 01/ 2026'],
            ['Quantity', '180,000 gal / yr'],
            ['Price/ Unit', '$1.62 / gal (market benchmark)'],
          ],
          /* The same line as the event's Details tab shows it once the event is
             in Draft (212:53121). The Review Request fields above are the ask
             in prose; these are the event's own fields, so they are the same
             facts in the shapes that page's controls take. There is no base
             price: the frame leaves that one field empty behind an AI sparkle,
             for the Analytics Agent to answer. */
          draft: {
            commodity: 'Industrial Chemicals', coupaCommodity: 'Bulk Solvent - Methanol',
            description: 'Methanol, technical grade, 55-gal drum',
            quantity: '180,000', unit: 'Gallons', currency: 'USD',
            needBy: 'Dec 1, 2026', shipping: 'FOB Destination',
          },
          /* What the Analytics Agent answers with when that sparkle is pressed
             (212:56139). `last` is what the line was last bought at — the
             pre-drop level, Apr 26 on the series — `range` is the series' own
             12-month span, and `rec` is the market benchmark the line is going
             to market at, so applying the recommendation agrees with the
             Price/ Unit above rather than contradicting it. */
          price: {
            last: '$1.83', range: '$1.62 to $1.88', rec: '1.62',
            basis: '5 similar events', confidence: 'Medium confidence',
            events: ['Solvent Supply #221 (Methanol, Technical Grade)',
              'Chemical Sourcing #309 (Methanol 99%)',
              'Bulk Solvents #401 (Industrial Methanol)',
              'Industrial Chemicals #187 (Methanol, Technical Grade)',
              'Process Solvents #254 (Methanol Blend)'],
            values: METHANOL_PRICE, ticks: [2, 1.9, 1.8, 1.7, 1.6, 1.5],
          },
        },
        {
          name: 'Isopropyl Alcohol, 99% USP',
          request: [
            ['Item Name', 'Isopropyl alcohol, 99% USP grade, 55-gal drum'],
            ['Justification', 'Mapped to the same index and covered by the same three contracts. '
              + 'The contracted rate is 9% above the October benchmark.'],
            ['Category', 'Bulk Solvent'],
            ['Supplier', 'Cascade Solvents & Chemicals, Verity Chemical Partners'],
          ],
          sourcing: [
            ['Contract Term', 'Annual'],
            ['Region', 'North America'],
            ['Needed by Date', '12/ 01/ 2026'],
            ['Quantity', '60,000 gal / yr'],
            ['Price/ Unit', '$2.06 / gal (market benchmark)'],
          ],
          draft: {
            commodity: 'Industrial Chemicals', coupaCommodity: 'Bulk Solvent - Alcohols',
            description: 'Isopropyl alcohol, 99% USP grade, 55-gal drum',
            quantity: '60,000', unit: 'Gallons', currency: 'USD',
            needBy: 'Dec 1, 2026', shipping: 'FOB Destination',
          },
          price: {
            last: '$2.33', range: '$2.06 to $2.39', rec: '2.06',
            basis: '4 similar events', confidence: 'Medium confidence',
            events: ['Chemical Sourcing #309 (Isopropyl Alcohol 99%)',
              'Bulk Solvents #401 (IPA, USP Grade)',
              'Cleanroom Supply #276 (Isopropyl Alcohol)',
              'Process Solvents #254 (IPA 99%)'],
            values: IPA_PRICE, ticks: [2.5, 2.4, 2.3, 2.2, 2.1, 2],
          },
        },
        {
          name: 'Acetone, Technical Grade',
          request: [
            ['Item Name', 'Acetone, technical grade, 55-gal drum'],
            ['Justification', 'Lowest volume of the three lines, but it renews with them, and '
              + 'sourcing it in the same event keeps the category on one contract cycle.'],
            ['Category', 'Bulk Solvent'],
            ['Supplier', 'Delta Industrial Chemicals, Sable Ridge Chemicals'],
          ],
          sourcing: [
            ['Contract Term', 'Annual'],
            ['Region', 'North America'],
            ['Needed by Date', '12/ 01/ 2026'],
            ['Quantity', '45,000 gal / yr'],
            ['Price/ Unit', '$1.28 / gal (market benchmark)'],
          ],
          draft: {
            commodity: 'Industrial Chemicals', coupaCommodity: 'Bulk Solvent - Ketones',
            description: 'Acetone, technical grade, 55-gal drum',
            quantity: '45,000', unit: 'Gallons', currency: 'USD',
            needBy: 'Dec 1, 2026', shipping: 'FOB Destination',
          },
          price: {
            last: '$1.45', range: '$1.28 to $1.49', rec: '1.28',
            basis: '3 similar events', confidence: 'Low confidence',
            events: ['Bulk Solvents #401 (Acetone, Technical Grade)',
              'Process Solvents #254 (Acetone)',
              'Industrial Chemicals #187 (Acetone Blend)'],
            values: ACETONE_PRICE, ticks: [1.6, 1.5, 1.4, 1.3, 1.2],
          },
        },
      ],
      /* Bids as they stand once the event is out: what each supplier put against
         every line, in the order the lines are declared above. Nothing else
         about a bid is authored — its total, what it saves and how it sits
         against the benchmark are all arithmetic on these numbers and the lines
         they answer (see seBid), so the Responses table, the drawer's
         comparison and the charts in the chat cannot disagree.

         The spread is the point of the signal: Cascade tracked the index most of
         the way down, Northbridge and Verity held near the old rate and are
         returning a fraction of the 12% the index says is available. */
      bids: [
        { supplier: 'Cascade Solvents & Chemicals', ref: '#4128',
          submitted: 'Oct 16, 2026 9:12 AM', lead: '5 days', capacity: '100%',
          units: [1.64, 2.09, 1.30] },
        { supplier: 'Delta Industrial Chemicals', ref: '#4131',
          submitted: 'Oct 16, 2026 2:48 PM', lead: '7 days', capacity: '100%',
          units: [1.67, 2.12, 1.32] },
        { supplier: 'Northbridge Solvent Co.', ref: '#4136',
          submitted: 'Oct 17, 2026 8:05 AM', lead: '6 days', capacity: '100%',
          units: [1.78, 2.26, 1.41] },
        { supplier: 'Verity Chemical Partners', ref: '#4142',
          submitted: 'Oct 17, 2026 11:30 AM', lead: '9 days', capacity: '85%',
          units: [1.81, 2.30, 1.43] },
      ],
      /* The five methanol events behind the Analytics Agent's recommendation,
         with what each one went to market at and where it landed, $ / gal. Same
         five names as the line's `price.events`, because it is the same basis
         seen as a table rather than as a list. */
      similarEvents: [
        ['Solvent Supply #221', 'May 15, 2026', 6, 1.86, 1.79],
        ['Chemical Sourcing #309', 'Mar 22, 2026', 4, 1.84, 1.77],
        ['Bulk Solvents #401', 'Jan 6, 2026', 6, 1.88, 1.83],
        ['Industrial Chemicals #187', 'Oct 28, 2025', 3, 1.85, 1.81],
        ['Process Solvents #254', 'Aug 12, 2025', 3, 1.83, 1.76],
      ],
    },
  },
  {
    /* Demo signal 5, the fragmentation beat. The one signal on the rail that
       offers three co-equal actions rather than a single recommendation, and
       the only one whose recommended action leaves Spend Pulse: refining the
       Opportunity Analysis agent happens in Agent Studio, and the opportunities
       it creates land on the CFO Dashboard. */
    id: 'supplier-fragmentation-it-hardware',
    title: 'Supplier Fragmentation: IT Hardware',
    body: 'The top 5 suppliers provide only 56% of IT Hardware spend. $1,789,520 was spent on IT Hardware in the first half of 2026, spread across 28 suppliers.',
    navi: 'Refine the Opportunity Analysis agent to focus on more granular commodities.',
    status: 'New', ago: '4h ago', cta: 'Refine Agent Parameters',
    by: 'Jason Wills', at: 'Oct 15, 2026 10:10 AM', triggered: 'Oct 15, 2026 6:10 AM',
    /* One impact rather than three (207:26699). Fragmentation is a single
       condition — the three rows were three consequences of it, and the donut
       below now shows the condition itself, so the rows were reading the chart
       out loud. Everything they carried is folded into the detail. */
    impacts: [
      ['High Supplier Fragmentation',
        '28 suppliers carry the $1,789,520 spent on IT Hardware in H1 2026, and the top 5 cover '
        + 'only 56% of it. Most are too small to earn volume pricing, and the category runs on '
        + '41 contracts and 312 invoices.'],
    ],
    /* Where the category spend actually sits, as a donut (206:26585). The five
       named shares are the same ones the sourcing event quotes for its
       incumbents, so the chart and the invite list cannot drift apart. The
       spends round to the $1,789,520 headline. */
    mix: {
      /* No centred value (207:26699). The 56% is already the impact's opening
         claim and a Category Spend Analysis card, so in the hole it was a third
         printing of the same number — and it read as the donut's total, which it
         is not: the ring divides the whole category, not the top 5. */
      label: 'IT Hardware Spend by Supplier',
      slices: [
        ['Vantage IT', 19, '$340,010'],
        ['Meridian Technology Group', 13, '$232,640'],
        ['Blue Ridge Systems', 11, '$196,850'],
        ['Halcyon Digital Supply', 8, '$143,160'],
        ['Ironwood Computing', 5, '$89,480'],
        ['Other Suppliers (23)', 44, '$787,380'],
      ],
    },
    exposure: {
      title: 'Category Spend Analysis',
      text: 'IT Hardware spend for the first six months of 2026 across all business units. '
        + 'With just over half of it held by the top 5 suppliers, the category buys without '
        + 'volume leverage and carries the admin of 28 supplier relationships.',
      /* Share before count, so the two headline figures of the signal — what was
         spent and how little of it the top 5 carry — are the first two cards. */
      stats: [['Spend (H1 2026)', '$1,789,520'], ['Top 5 Supplier Share', '56%'],
        ['Suppliers', '28']],
    },
    supplierName: 'IT Hardware category',
    /* Three actions, Navi's pick first. `route` sends an action to a full page
       rather than an overlay — the only action on the rail that does. */
    actions: [
      {
        id: 'refine-agent', pick: true,
        title: 'Refine Agent Parameters',
        text: 'Rather than sourcing the whole category at once, narrow the Supplier Fragmentation '
          + 'Opportunity Analysis agent to the subcategories worth consolidating first.',
        cta: 'Refine Agent Parameters', icon: 'tune', route: 'agent-fragmentation',
        doneTitle: 'Opportunity Analysis agent was refined and run on Oct 15, 2026',
        doneText: 'Supplier Fragmentation Opportunity Analysis (Laptops by Region) ran on '
          + 'Oct 15, 2026 and created 4 laptop fragmentation opportunities, one per region. They '
          + 'are on the CFO Dashboard - Summary.',
        doneCta: { label: 'View in Agent Studio', icon: 'open_in_new' },
      },
      {
        id: 'view-opportunity',
        title: 'View Opportunity',
        text: 'View the details associated with this opportunity.',
        /* No icon: the alternatives run without one so the AI glyph on Navi's
           pick is the only glyph in the section (207:26699). */
        cta: 'View Opportunity', overlay: 'sd-fragmentation-opportunity',
        /* Reviewing the breakdown is not a commitment, so this panel never
           moves to a taken state — there is nothing for it to record. */
        readOnly: true,
      },
      {
        id: 'sourcing-event',
        title: 'Initiate a Sourcing Event',
        text: 'Navi’s autonomous event creation agent can draft a sourcing event for IT Hardware.',
        cta: 'Initiate a Sourcing Event', overlay: 'sd-it-sourcing-event',
        doneTitle: 'IT Hardware sourcing event was drafted on Oct 15, 2026',
        doneText: 'Sourcing event SE-2026-0512 for IT Hardware was drafted on Oct 15, 2026 and '
          + 'invites the 8 suppliers that carry 71% of current category spend.',
        doneCta: { label: 'View Sourcing Event', icon: 'open_in_new' },
      },
    ],
    /* Everything the two IT Hardware action overlays show. `subcats` is the
       breakdown of the opportunity amount; `regions` is what the refined agent
       produces, and is also what the CFO Dashboard reads. */
    fragmentation: {
      total: '$1,789,520', suppliers: 28, top5: '56%', target: '80%',
      period: 'Jan 1 - Jun 30, 2026',
      addressable: '$429,485',
      /* [subcategory, spend, suppliers, top-2 share, addressable] — the spends
         sum to the $1,789,520 headline. */
      subcats: [
        ['Laptops & Notebooks', '$742,180', '11', '61%', '$193,000'],
        ['Desktops & Workstations', '$318,640', '6', '74%', '$62,400'],
        ['Monitors & Displays', '$246,900', '8', '52%', '$66,700'],
        ['Networking Hardware', '$214,300', '7', '58%', '$51,200'],
        ['Peripherals & Accessories', '$167,500', '12', '31%', '$46,185'],
        ['Servers & Storage', '$100,000', '4', '81%', '$10,000'],
      ],
      /* The event the second action drafts, if the category is taken to market
         as it stands rather than re-scoped first. */
      event: {
        eventId: 'SE-2026-0512', item: 'IT Hardware',
        description: 'Laptops, desktops, monitors, networking and peripherals',
        volume: '$3.6M / yr (annualised)',
        suppliers: [
          ['Vantage IT', 'Incumbent • 19% of category spend • 14 contracts'],
          ['Meridian Technology Group', 'Incumbent • 13% of category spend • 6 contracts'],
          ['Blue Ridge Systems', 'Incumbent • 11% of category spend • 4 contracts'],
          ['Halcyon Digital Supply', 'Incumbent • 8% of category spend • 3 contracts'],
          ['Ironwood Computing', 'Incumbent • 5% of category spend • 2 contracts'],
          ['Northgate Technology Partners', 'Qualified • no current contract'],
          ['Solstice Hardware Co.', 'Qualified • no current contract'],
          ['Cobalt IT Distribution', 'Qualified • no current contract'],
        ],
      },
      /* What the refined agent creates: one opportunity per region for laptops.
         [region, laptop spend, top-2 share, goal, suppliers, addressable,
         leading supplier] — North America's 70% against a 97% goal is the
         script's example, and the spends sum to the $742,180 laptop line above.

         The leading supplier is the incumbent the region would consolidate
         onto, drawn from the category's own invite list above; it is what the
         Opportunities workbench lists each opportunity against, and the
         addressable figure is the amount it carries there. Four rows here are
         the four opportunities everywhere else — the chart's bars, the
         dashboard's table, the workbench's grid and the save toast's count all
         count this array. */
      regions: [
        ['North America', '$312,400', '70%', '97%', '6', '$84,300', 'Vantage IT'],
        ['EMEA', '$214,900', '58%', '97%', '5', '$62,100', 'Meridian Technology Group'],
        ['APAC', '$148,600', '64%', '97%', '4', '$34,400', 'Blue Ridge Systems'],
        ['LATAM', '$66,280', '41%', '97%', '3', '$12,200', 'Halcyon Digital Supply'],
      ],
    },
  },
  /* A second ASN-delay card used to sit here — same title and same Initiate
     Transfer action as the first signal, differing only in supplier and dates.
     Read down the rail it looked like a duplicate rather than a sixth beat, so
     it is gone; the five demo signals each make their own point. */
  {
    id: 'stockout-packaging',
    title: 'Stock-Out Projected in 3 Days',
    body: 'Packaging & Assembly Components are projected to stock out within 3 days at the current consumption rate of 1,240 units per day. On-hand cover is 3,700 units.',
    navi: 'Navi recommends expediting PO #PO-88421 and splitting the balance to the Rotterdam hub.',
    status: 'New', ago: '3h ago', cta: 'Expedite PO',
    by: 'Jason Wills', at: 'Oct 15, 2026 12:20 PM', triggered: 'Oct 15, 2026 9:20 AM',
    impacts: [
      ['It will decrease Average Item Qty. Fill Rate',
        'Average Item Qty. Fill Rate is forecast to fall from 82% to 71%'],
      ['It will increase Lead Time',
        'Replenishment lead time increases from 7 days to 11 days'],
    ],
    action: {
      title: 'Expedite Purchase Order',
      text: 'Navi recommends expediting PO #PO-88421 and splitting the balance to the Rotterdam hub.',
    },
  },
  {
    id: 'contract-expiring-it',
    title: 'Contract Expiring: IT Hardware',
    body: 'Contract CN-10432 with Vantage IT covering $1.2M of annual IT Hardware spend expires in 28 days. No renewal or replacement sourcing event has been started.',
    navi: 'Navi recommends starting renewal now: historical renewals in this category take 34 days.',
    status: 'New', ago: '6h ago', cta: 'Start Renewal',
    by: 'Jason Wills', at: 'Oct 15, 2026 8:00 AM', triggered: 'Oct 15, 2026 6:00 AM',
    impacts: [
      ['It will reduce Pre-Approved Contract Spend',
        '$1.2M of annual spend falls out of contract coverage on expiry'],
      ['It will expose spend to list pricing',
        'Negotiated discounts of 11% lapse across 24 catalogue items'],
    ],
    action: {
      title: 'Start Contract Renewal',
      text: 'Navi recommends starting renewal now: historical renewals in this category take 34 days.',
    },
  },
  {
    id: 'invoice-variance',
    title: 'Invoice Price Variance Detected',
    body: '142 invoices from Orion Manufacturing Co. were billed 6.4% above contracted unit price over the last 60 days, a total variance of $58.7K awaiting resolution.',
    navi: 'Navi recommends raising a single consolidated dispute covering all 142 invoices.',
    status: 'New', ago: '1d ago', cta: 'Review Variance',
    by: 'Jason Wills', at: 'Oct 14, 2026 4:45 PM', triggered: 'Oct 14, 2026 2:45 PM',
    impacts: [
      ['It will increase realised unit cost',
        'Effective unit cost is 6.4% above the contracted rate'],
      ['It will delay invoice settlement',
        '142 invoices totalling $58.7K are held pending resolution'],
    ],
    action: {
      title: 'Raise a Consolidated Dispute',
      text: 'Navi recommends raising a single consolidated dispute covering all 142 invoices.',
    },
  },
];

/* --- landing metric strip ------------------------------------------------
   `lead` marks the tiles that carry the leading-indicator speedometer and the
   info affordance in the Figma file — only the first three do.

   `desc`, `objective` and `unit` are what the info modal adds on top of what
   the tile already shows; the modal takes its title, current value and peer
   average straight off the tile, so the two can never disagree.
   `id` keys the modal — `metric-info:<id>`.                                 */
const LANDING_METRICS = [
  { id: 'avg-fulfilment-time', label: 'Average Fulfillment Time',
    value: '3 Days', peer: '3.5 days', delta: '+0.3 Days Last Month', dir: 'up', lead: true,
    unit: 'Days', objective: 'The lower the better',
    desc: 'This metric captures the average time taken between a purchase order being issued and the goods being received. A lower score indicates a responsive supply base and reliable fulfillment performance.' },
  { id: 'item-qty-fill-rate', label: 'Average Item Qty. Fill Rate',
    value: '82%', peer: '89%', delta: '-1.5% Last Week', dir: 'down', lead: true,
    unit: '% of Ordered Quantity', objective: 'The higher the better',
    desc: 'This metric captures the proportion of ordered quantity that suppliers deliver in full on the first attempt. A higher score indicates dependable suppliers and fewer short shipments to reconcile.' },
  { id: 'turnover-ratio', label: 'Turnover Ratio',
    value: '6', peer: '8', delta: '+0.4 Last Month', dir: 'up', lead: true,
    unit: 'Ratio (times per year)', objective: 'The higher the better',
    desc: 'This metric captures how effectively inventory is converted into sales. A higher score indicates strong market demand and optimal stock management, signifying superior sales efficiency.' },
  { id: 'high-risk-suppliers', label: 'High-Risk Suppliers',
    value: '16%', peer: '18%', delta: 'No Change', dir: 'flat',
    unit: '% of Active Suppliers', objective: 'The lower the better',
    desc: 'This metric captures the share of active suppliers carrying an elevated risk score across financial, operational or ESG indicators. A lower score indicates a more resilient supply base.' },
  { id: 'pre-approved-contract-spend', label: 'Pre-Approved Contract Spend',
    value: '48%', peer: '86%', delta: '-2% Last Week', dir: 'down',
    unit: '% of Total Spend', objective: 'The higher the better',
    desc: 'This metric captures the share of total spend placed against a negotiated contract. A higher score indicates strong contract coverage and better realisation of agreed pricing.' },
  { id: 'lead-time', label: 'Lead Time',
    value: '7 Days', peer: '9 Days', delta: '-0.5 Days Last Month', dir: 'down',
    unit: 'Days', objective: 'The lower the better',
    desc: 'This metric captures the average time between raising a replenishment request and the stock becoming available to use. A lower score indicates shorter cycles and less buffer stock required.' },
];

/* --- price index trends chart -------------------------------------------
   `y` values are the Figma dot positions in chart-local pixels. The plot maps
   y=0 → +10% and y=250 → -10% (12.5px per point), exactly as in the file.   */
const MONTHS = ['Nov 25', 'Dec 25', 'Jan 26', 'Feb 26', 'Mar 26', 'Apr 26',
  'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26'];

const CHART_SERIES = [
  { label: 'Energy in U.S. city average, all urban consumers', color: '#0059d6',
    y: [116, 108, 79, 102, 79, 119, 103, 57, 25, 55, 46, 46] },
  { label: 'Information and information processing in U.S. city average, all urban consumers', color: '#ffbf6c',
    y: [148, 148, 139, 169, 137, 91, 75, 115, 92, 115, 86, 78] },
  { label: 'All items in U.S. city average, all urban consumers', color: '#ef91f3',
    y: [107, 127, 124, 158, 152, 149, 128, 149, 160, 151, 163, 166] },
  { label: 'Commodities less food and energy commodities in U.S. city average', color: '#ca073e',
    y: [137, 137, 119, 122, 125, 135, 118, 107, 103, 140, 113, 144] },
  { label: 'Apparel less footwear', color: '#5c0dc5',
    y: [166, 163, 151, 160, 149, 128, 149, 152, 158, 124, 127, 107] },
];

/* OnHover-Legends overlay (37:22890) — a fixed snapshot for Jan 2026 */
const LEGEND_HOVER = {
  month: 'Jan 2026',
  rows: [
    { label: 'Energy', value: '2.4%', color: '#0059d6' },
    { label: 'Durables', value: '4.6%', color: '#ffbf6c' },
    { label: 'Commodities less food', value: '1.3%', color: '#ca073e' },
    { label: 'Cereals and bakery products', value: '0.3%', color: '#ef91f3' },
    { label: 'Apparel less footwear', value: '-2.1%', color: '#5c0dc5' },
  ],
};

/* Steel Mill Products index chart, used inside the price-index signal detail */
const STEEL_INDEX = [22, 30, 41, 38, 52, 58, 44, 36, 33, 55, 71, 85];

/* Add-Alert step 2 preview chart (37:20928) */
const ALERT_PREVIEW = [24, 30, 22, 34, 28, 40, 33, 26, 31, 38, 42, 36];

/* --- extra signals, All Signals only ------------------------------------
   The landing widget shows the top N signals; Signals › All Signals shows
   those SAME signals plus the older ones below, in both Card and List view.
   Anything added here needs the same fields as a LANDING_SIGNALS entry.    */
const EXTRA_SIGNALS = [
  {
    id: 'tariff-aluminium',
    title: 'Tariff Change: Aluminium Imports',
    body: 'A 12% import duty on aluminium takes effect Nov 1, 2026. 6 open purchase orders worth $310K ship after that date and would be assessed at the new rate.',
    /* Was `Viewed` with the action already taken, and so had no Navi line and a
       placeholder `Action` CTA. A New card shows the Navi recommendation in
       place of the Last Updated line, so it needs a real one of each. */
    navi: 'Navi recommends pulling 6 open purchase orders forward to ship before the duty takes effect on Nov 1, 2026.',
    status: 'New', ago: '1d ago', cta: 'Pull Orders Forward',
    by: 'Jason Wills', at: 'Oct 14, 2026 10:30 AM', triggered: 'Oct 14, 2026 8:30 AM',
    impacts: [
      ['It will increase landed cost',
        'Landed cost on $310K of open orders rises by an estimated $37.2K'],
      ['It will affect 4 active contracts',
        '4 contracts contain no duty pass-through clause'],
    ],
    action: {
      title: 'Pull Orders Forward',
      text: 'Navi recommends pulling 6 open purchase orders forward to ship before Nov 1, 2026.',
    },
  },
  {
    id: 'payment-terms-mismatch',
    title: 'Payment Terms Mismatch',
    body: '38 suppliers are being paid on Net 30 while their contracts specify Net 60, pulling $210K of working capital forward each month.',
    /* Was the rail's `Completed` card, then its eleventh. Off the rail so the
       widget shows its top 10, but kept here so All Signals still lists it. */
    navi: 'Navi recommends bulk-updating the 38 supplier records to their contracted Net 60 terms.',
    status: 'New', ago: '2d ago', cta: 'Align Payment Terms',
    by: 'Jason Wills', at: 'Oct 13, 2026 5:10 PM', triggered: 'Oct 13, 2026 3:10 PM',
    impacts: [
      ['It will reduce available working capital',
        '$210K per month is disbursed ahead of contracted terms'],
      ['It affects 38 active suppliers',
        'Terms on 38 supplier records do not match their contract'],
    ],
    action: {
      title: 'Align Payment Terms',
      text: 'Navi recommends bulk-updating the 38 supplier records to their contracted Net 60 terms.',
    },
  },
  {
    /* Was the second landing card until the demo script put the expiring
       certificate there. Kept because its bespoke `sd-price-index` drawer is
       the one the Silver signal below also opens. */
    id: 'price-index-steel',
    title: 'Price Index increased: Steel Mill Products',
    body: 'Price index for Series: Steel Mill Products has increased 8.2% over the last 6 months.',
    navi: 'Market index are fluctuating. Review your current contracts and category strategy to mitigate the impact on your forecasted spend.',
    status: 'Viewed', ago: '2d ago', cta: 'Create Category Strategy',
    by: 'Jason Wills', at: 'Oct 13, 2026 9:15 AM', triggered: 'Oct 13, 2026 8:15 AM',
    detail: 'sd-price-index',
  },
  {
    id: 'off-po-it-services',
    title: 'Off-PO Spend Detected',
    body: '$350,000 in off-PO spend was detected for the IT Services category in North America, spread across 62 invoices with no supporting purchase order.',
    navi: 'Navi recommends consolidating this spend under a single contract with a preferred supplier.',
    status: 'New', ago: '2d ago', cta: 'Create Sourcing Event',
    by: 'Jason Wills', at: 'Oct 13, 2026 9:15 AM', triggered: 'Oct 13, 2026 7:15 AM',
    impacts: [
      ['It will reduce Pre-Approved Contract Spend',
        '$350K of category spend sits outside a negotiated agreement'],
      ['It will increase invoice exception handling',
        '62 invoices require manual matching without a PO'],
    ],
    action: {
      title: 'Consolidate Under Contract',
      text: 'Navi recommends consolidating this spend under a single contract with a preferred supplier.',
    },
  },
  {
    id: 'silver-price-increase',
    title: 'Price Increase Alert: Silver',
    body: 'Silver prices have increased week over week, rising to 5.9%. 14 open orders for electrical components are exposed to the new rate.',
    navi: 'Review your current contracts and category strategy to mitigate the impact on your forecasted spend.',
    status: 'New', ago: '3d ago', cta: 'Create Category Strategy',
    by: 'Jason Wills', at: 'Oct 12, 2026 11:00 AM', triggered: 'Oct 12, 2026 8:00 AM',
    detail: 'sd-price-index',
  },
  {
    id: 'demand-foot-pumps',
    title: 'Demand Increase: Digital Foot Pumps',
    body: 'Demand for Digital Foot Pumps in the Europe region has increased by 15% compared to the previous quarter, ahead of the current replenishment plan.',
    navi: 'Navi recommends raising the reorder point for the Europe region before the next planning cycle.',
    status: 'Viewed', ago: '4d ago', cta: 'Adjust Reorder Point',
    by: 'Jason Wills', at: 'Oct 11, 2026 3:40 PM', triggered: 'Oct 11, 2026 1:40 PM',
    impacts: [
      ['It will decrease Average Item Qty. Fill Rate',
        'Fill rate is forecast to fall from 82% to 76% in the Europe region'],
      ['It will increase Lead Time',
        'Replenishment lead time rises from 7 days to 9 days at the new volume'],
    ],
    action: {
      title: 'Raise the Reorder Point',
      text: 'Navi recommends raising the reorder point for the Europe region before the next planning cycle.',
    },
  },
  {
    id: 'off-contract-travel',
    title: 'Off-Contract Spend: Travel',
    body: '$100,000 in off-contract spend was detected for the Travel category, representing 18% of the total category spend this quarter.',
    status: 'Completed', ago: '5d ago', cta: 'Action', actionTaken: true,
    by: 'Jason Wills', at: 'Oct 10, 2026 10:05 AM', triggered: 'Oct 10, 2026 8:05 AM',
    impacts: [
      ['It reduced Pre-Approved Contract Spend',
        '18% of Travel category spend fell outside the negotiated agreement'],
      ['It affected 3 preferred agreements',
        'Volume commitments on 3 agreements were not met this quarter'],
    ],
    action: {
      title: 'Redirect Spend to Preferred Suppliers',
      text: 'Navi recommended redirecting Travel bookings to the two preferred agencies under contract.',
    },
  },
  {
    id: 'off-contract-it-hardware',
    title: 'Off-Contract Spend: IT Hardware',
    body: '$45,000 in off-contract spend was detected for IT Hardware & Equipment in North America across 9 suppliers outside the preferred list.',
    status: 'Completed', ago: '6d ago', cta: 'Action', actionTaken: true,
    by: 'Jason Wills', at: 'Oct 9, 2026 4:20 PM', triggered: 'Oct 9, 2026 2:20 PM',
    impacts: [
      ['It reduced Pre-Approved Contract Spend',
        '$45K was purchased outside the IT Hardware agreement'],
      ['It exposed spend to list pricing',
        'Negotiated discounts of 9% did not apply to these orders'],
    ],
    action: {
      title: 'Consolidate to Preferred Suppliers',
      text: 'Navi recommended consolidating the 9 suppliers down to the 2 under contract.',
    },
  },
  {
    id: 'off-contract-cloud-solutions',
    title: 'New Supplier Off-Contract: IT Software',
    body: 'A total of $10,000 was spent off-contract with a new supplier, "Cloud Solutions Inc.," for IT Software with no completed risk assessment.',
    navi: 'Navi recommends running supplier onboarding before any further spend is committed.',
    status: 'Dismissed', ago: '1w ago', cta: 'Start Onboarding',
    by: 'Jason Wills', at: 'Oct 8, 2026 1:30 PM', triggered: 'Oct 8, 2026 11:30 AM',
    impacts: [
      ['It will increase High-Risk Suppliers',
        'A new supplier is transacting without a completed risk assessment'],
      ['It bypassed preferred-supplier controls',
        '$10K was committed outside the IT Software agreement'],
    ],
    action: {
      title: 'Run Supplier Onboarding',
      text: 'Navi recommends running supplier onboarding before any further spend is committed.',
    },
  },
  {
    id: 'off-contract-it-telecom',
    title: 'Off-Contract Spend: IT Telecom',
    body: '$55,000 of off-contract spend was detected for IT Telecom in North America, up from $18,000 in the previous quarter.',
    navi: 'Navi recommends initiating a sourcing event to bring IT Telecom spend back under contract.',
    status: 'New', ago: '1w ago', cta: 'Create Sourcing Event',
    by: 'Jason Wills', at: 'Oct 8, 2026 8:45 AM', triggered: 'Oct 8, 2026 6:45 AM',
    impacts: [
      ['It will reduce Pre-Approved Contract Spend',
        'Off-contract Telecom spend tripled quarter over quarter'],
      ['It will increase unmanaged category spend',
        '$55K moved outside a negotiated agreement this cycle'],
    ],
    action: {
      title: 'Initiate a Sourcing Event',
      text: 'Navi recommends initiating a sourcing event to bring IT Telecom spend back under contract.',
    },
  },
];

/** Every signal in the product: the landing widget's set, then the older ones.
    Signals › All Signals renders THIS list in both Card and List view, so the
    two views and the landing widget can never drift apart. */
/* --- Off-Contract Spend Detected (CCS): its four versions -----------------
   One signal, `off-contract-ccs`, in four versions a reviewer switches
   between from the bottom left while its drawer is open (`occsCurrent`,
   see occsSwitch). Multiple Strategies is the whole flow (371:1967): Review
   Category Strategy lists the 4 strategies covering IT Hardware in the
   drawer, and each opens the Category Strategy page in a new tab. Single
   Strategy goes straight to that page. No CCS offers Create New Strategy in
   its place (157:2329), and CCS Off has no category strategy part at all. */
const OCCS_IMPACTS = [
  ['Missed Cost Savings Opportunities',
    'Purchasing outside of contracts or POs bypasses negotiated discounts resulting higher overall category spend.'],
  ['Decreased Spend Visibility and Compliance',
    'Unmanaged spend bypasses standard approval workflows, reducing reporting accuracy for Chart of Accounts and Legal Entities.'],
];
/* The category strategies the Multiple Strategies version lists, each with
   its own Category Strategy page (see CS_RECORDS, built from these), so the
   page's header names the strategy that was opened. The first is the one
   Single Strategy opens, and where View All Strategies lands. */
const OCCS_STRATEGIES = [
  ['IT Hardware Strategy FY26', 'category-strategy-it-hardware', '61040518'],
  ['Cloud Infrastructure Plan FY26', 'category-strategy-cloud', '61040522'],
  ['Data Center Optimization Strategy FY26', 'category-strategy-data-center', '61040527'],
  ['Network Security Enhancement FY26', 'category-strategy-network-security', '61040531'],
];
const OCCS_CCS_ROUTE = OCCS_STRATEGIES[0][1];

/* The actions every version shares, around the category strategy one. */
const OCCS_VIEW_OPP = {
  id: 'view-opportunity', pick: true, readOnly: true,
  title: 'View Opportunity',
  text: 'View the details associated with this opportunity.',
  cta: 'View Opportunity', route: 'opportunities',
  /* The workbench, on its Off Contract view: the 9 lines behind this signal. */
  before: () => {
    state.oppView = 'Off Contract'; state.oppConds = []; state.oppDraft = null;
    state.oppFilterOpen = false; state.oppFrom = false;
  },
};
const OCCS_SOURCING = {
  id: 'sourcing-event',
  title: 'Initiate a Sourcing Event',
  text: 'Navi suggests creating a new sourcing event to bring this unmanaged spend under a formal contract.',
  cta: 'Create Sourcing Event',
  doneTitle: 'Sourcing event was drafted on Oct 15, 2026',
  doneText: 'A sourcing event for IT Hardware in North America was drafted on Oct 15, 2026, to bring '
    + 'the $45,000 of off-contract spend under a formal contract',
};
const OCCS_REFINE = {
  id: 'refine-agent', readOnly: true,
  title: 'Refine Agent Parameters',
  text: 'Adjust the parameters used by the AI Agent to better target this category',
  cta: 'Refine Agent Parameters', route: 'agent-studio',
};

const OCCS_VERSIONS = {
  multiple: {
    label: 'Multiple Strategies',
    navi: 'Navi suggests reviewing this spend against the 4 category strategies that already cover IT Hardware before starting a new one.',
    impact: ['4 Active Category Strategies Affected',
      'This unmanaged spend impacts your IT Hardware category strategies.'],
    actions: [OCCS_VIEW_OPP, OCCS_SOURCING, {
      id: 'review-strategy',
      title: 'Review Category Strategy',
      text: 'Review your strategies for Commodity IT Hardware.',
      cta: 'Review Category Strategy',
      /* The drawer turns to the strategy list, and opening it is the review
         being taken up, so Mark As Completed unlocks there (371:1841). */
      overlay: 'sd-ccs-strategies', commitOnOpen: true,
      doneTitle: 'Category strategies were reviewed on Oct 15, 2026',
      doneText: 'The 4 category strategies covering IT Hardware were opened for review against this signal on Oct 15, 2026',
      doneCta: { label: 'View Strategies', overlay: 'sd-ccs-strategies', icon: 'list' },
    }, OCCS_REFINE],
  },
  single: {
    label: 'Single Strategy',
    navi: 'Navi suggests reviewing this spend against IT Hardware Strategy FY26, which already covers IT Hardware.',
    impact: ['1 Active Category Strategy Affected',
      'This unmanaged spend impacts your IT Hardware category strategy.'],
    actions: [OCCS_VIEW_OPP, OCCS_SOURCING, {
      id: 'review-strategy',
      title: 'Review Category Strategy',
      text: 'Review your strategy for Commodity IT Hardware.',
      /* Straight to the strategy in Category Strategy, a new tab, so the
         button carries the leaving-the-page glyph. */
      cta: 'Review Category Strategy', ctaIcon: 'open_in_new', tab: OCCS_CCS_ROUTE,
      doneTitle: 'Category strategy was reviewed on Oct 15, 2026',
      doneText: 'IT Hardware Strategy FY26 was opened for review against this signal on Oct 15, 2026',
      doneCta: { label: 'View Strategy', tab: OCCS_CCS_ROUTE, icon: 'open_in_new' },
    }, OCCS_REFINE],
  },
  'no-ccs': {
    label: 'No Existing Strategy',
    navi: 'Navi suggests creating a category strategy for IT Hardware, which no strategy covers yet.',
    actions: [OCCS_VIEW_OPP, OCCS_SOURCING, {
      id: 'create-strategy',
      title: 'Create New Strategy',
      text: 'There is no category strategy for Commodity IT Hardware yet. Create one to bring '
        + 'all your planning for the category into a single strategy.',
      cta: 'Create Category Strategy', ctaIcon: 'open_in_new',
      doneTitle: 'Category strategy was started on Oct 15, 2026',
      doneText: 'Navi’s Strategy Creation Agent started a category strategy for IT Hardware on '
        + 'Oct 15, 2026, with the $45,000 of off-contract spend and its 9 suppliers as its '
        + 'starting context',
    }, OCCS_REFINE],
  },
  'ccs-off': {
    label: 'CCS Off',
    navi: 'Navi suggests bringing this off-contract spend under a formal contract.',
    actions: [OCCS_VIEW_OPP, OCCS_SOURCING, OCCS_REFINE],
  },
};
/* The switch's order, CCS Off to the full flow. */
const OCCS_ORDER = ['ccs-off', 'no-ccs', 'single', 'multiple'];
/* The version shown. Multiple Strategies, the full flow, is where it starts. */
let occsCurrent = 'multiple';
const occsVersion = () => OCCS_VERSIONS[occsCurrent] || OCCS_VERSIONS.multiple;

const SIGNALS = LANDING_SIGNALS.concat(EXTRA_SIGNALS);

/* --- signals catalogue (Configure › Signals, admin › Signals) ------------ */
const SIGNAL_CATALOGUE = [
  ['Delayed Shipment', 'Inventory', "Alerts when a confirmed shipment's estimated arrival exceeds the original promise date.", true],
  ['Lower than promised quantity shipment', 'Inventory', 'Detects a discrepancy where the quantity received or in transit is less than the quantity specified in the Purchase Order or ASN.', true],
  ['Staggered shipment', 'Inventory', 'Identifies orders being delivered in multiple small installments rather than a single full shipment.', true],
  ['Off-PO Spend', 'Opportunity Analysis', 'Flags invoices or spend occurring without a supporting Purchase Order.', true],
  ['Off-Contract Spend', 'Opportunity Analysis', 'Detects purchasing from non-preferred suppliers or at prices that do not align with negotiated contract terms.', true],
  ['Expiring Supplier Certificate', 'SIRM', 'Alerts when a critical supplier document (e.g., Insurance, ISO, or Diversity certification) is nearing its expiration date.', false],
  ['Declining Risk Score', 'SIRM', "Detects a downward trend in a supplier's health based on financial, operational, or ESG indicators.", true],
  ['Price Index Fluctuations', 'Bureau of Labour Statistics (BLS)', "Detects monthly volatility, sudden spikes or drops in Bureau of Labor Statistics's CPI/PPI Index.", false, 'bls'],
];

/* --- metrics ------------------------------------------------------------- */
/* The Figma frame repeats one placeholder card four times. Each is its own
   pin, so each needs to be its own metric — the ids already scoped them by
   spend area, and the labels now say so too. They still truncate in the 202px
   card exactly as they do in the file. */
const RECOMMENDED_METRICS = [
  { id: 'rec-avg-fulfilment-time', label: 'Average Fulfillment Time', value: '3 Days', peer: '3.5 Days' },
  { id: 'rec-fill-rate-inventory', label: 'Average Item Qty. Fill Rate (Inventory)', value: '7.5%', peer: '8.25%' },
  { id: 'rec-fill-rate-direct', label: 'Average Item Qty. Fill Rate (Direct)', value: '7.5%', peer: '8.25%' },
  { id: 'rec-fill-rate-indirect', label: 'Average Item Qty. Fill Rate (Indirect)', value: '7.5%', peer: '8.25%' },
  { id: 'rec-fill-rate-services', label: 'Average Item Qty. Fill Rate (Services)', value: '7.5%', peer: '8.25%' },
];

/* [name, type, unit, current, peer, change, dir]

   The change is in the row's own unit and over its own period — a fill rate
   moves in points week to week, an inventory count in units month to month, a
   quarterly spend figure in thousands. A single shared step read as placeholder
   data. `dir` is the direction the number moved, not whether that is good news:
   the objective in the metric's modal is what says which way is better.
   Rows that are the same metric as a landing tile carry the same change. */
const ALL_METRICS = [
  ['High Risk Suppliers', 'KPI', 'Percentage(%)', '16%', '23%', 'No Change', 'flat'],
  ['Pre-Approved Contract Spend', 'KPI', 'Percentage(%)', '48%', '86%', '-2% Last Week', 'down'],
  ['Lead Time', 'KPI', 'Days', '7 Days', '10 Days', '-0.5 Days Last Month', 'down'],
  ['Inventory Value', 'KPI', 'USD($)', '$167,890.45', '$234,567.89', '+$4.2K Last Month', 'up'],
  ['Total Warehouse Inventory', 'KPI', 'Units', '185,000', '210,000', '-3.5K Units Last Month', 'down'],
  ['Total Inventory Items', 'KPI', 'Count', '4,200', '5,100', '+45 Last Month', 'up'],
  ['Total Inventory Commodity', 'KPI', 'Percentage(%)', '65%', '71%', '+2% Last Month', 'up'],
  ['Average Qty. Fill Rate', 'KPI', 'Percentage(%)', '92.5%', '95.6%', '+0.8% Last Week', 'up'],
  ['Total On Contract Spend', 'Leading Indicator', 'USD($)', '$75,575.57', '$98,765.43', '+$1.8K Last Week', 'up'],
  ['Contract Spend (No PO)', 'Leading Indicator', 'Percentage(%)', '62%', '62%', '+3% Last Month', 'up'],
  ['Pre-Approved Contract Spend', 'Leading Indicator', 'USD($)', '$2,100,000', '-', '+$120K Last Quarter', 'up'],
  ['Off Contract Invoice Spend', 'Leading Indicator', 'USD($)', '$450,000', '-', '-$35K Last Quarter', 'down'],
  ['Spend Per Supplier', 'Leading Indicator', 'USD($)', '$55,000', '-', '+$2.5K Last Month', 'up'],
  ['Suppliers on Catalog', 'Leading Indicator', 'Count', '150', '-', '+6 Last Month', 'up'],
  ['Orders on Catalog', 'Leading Indicator', 'Percentage(%)', '78%', '-', '+1.5% Last Week', 'up'],
];

/* Description and objective by metric name, shared by every place a metric can
   be opened from. A metric not listed here falls back to a generic line, so a
   new row in ALL_METRICS still opens a coherent modal. */
const METRIC_COPY = {
  'Average Fulfillment Time': ['The lower the better',
    'This metric captures the average time taken between a purchase order being issued and the goods being received. A lower score indicates a responsive supply base and reliable fulfillment performance.'],
  'Average Item Qty. Fill Rate': ['The higher the better',
    'This metric captures the proportion of ordered quantity that suppliers deliver in full on the first attempt. A higher score indicates dependable suppliers and fewer short shipments to reconcile.'],
  'Average Qty. Fill Rate': ['The higher the better',
    'This metric captures the proportion of ordered quantity that suppliers deliver in full on the first attempt. A higher score indicates dependable suppliers and fewer short shipments to reconcile.'],
  'Turnover Ratio': ['The higher the better',
    'This metric captures how effectively inventory is converted into sales. A higher score indicates strong market demand and optimal stock management, signifying superior sales efficiency.'],
  'High Risk Suppliers': ['The lower the better',
    'This metric captures the share of active suppliers carrying an elevated risk score across financial, operational or ESG indicators. A lower score indicates a more resilient supply base.'],
  'High-Risk Suppliers': ['The lower the better',
    'This metric captures the share of active suppliers carrying an elevated risk score across financial, operational or ESG indicators. A lower score indicates a more resilient supply base.'],
  'Pre-Approved Contract Spend': ['The higher the better',
    'This metric captures the share of total spend placed against a negotiated contract. A higher score indicates strong contract coverage and better realisation of agreed pricing.'],
  'Lead Time': ['The lower the better',
    'This metric captures the average time between raising a replenishment request and the stock becoming available to use. A lower score indicates shorter cycles and less buffer stock required.'],
  'Inventory Value': ['The lower the better',
    'This metric captures the total book value of stock currently on hand. A lower score indicates less working capital tied up in inventory for the same level of service.'],
  'Total Warehouse Inventory': ['The lower the better',
    'This metric captures the total number of units held across all warehouses. A lower score indicates leaner stock cover, provided fill rate holds.'],
  'Total Inventory Items': ['The lower the better',
    'This metric captures the number of distinct items carried in inventory. A lower score indicates a rationalised catalogue and less complexity to manage.'],
  'Total Inventory Commodity': ['The higher the better',
    'This metric captures the share of inventory mapped to a managed commodity. A higher score indicates better category coverage and more reliable spend analytics.'],
  'Total On Contract Spend': ['The higher the better',
    'This metric captures the absolute spend placed against negotiated contracts. A higher score indicates more of the wallet is under managed terms.'],
  'Contract Spend (No PO)': ['The lower the better',
    'This metric captures contracted spend invoiced without a supporting purchase order. A lower score indicates tighter process compliance and fewer invoice exceptions.'],
  'Off Contract Invoice Spend': ['The lower the better',
    'This metric captures invoiced spend with no supporting contract. A lower score indicates fewer leakage points and better price realisation.'],
  'Spend Per Supplier': ['The higher the better',
    'This metric captures the average spend placed with each active supplier. A higher score indicates a consolidated supply base with more negotiating leverage.'],
  'Suppliers on Catalog': ['The higher the better',
    'This metric captures how many suppliers publish a punchout or hosted catalogue. A higher score indicates more guided buying and fewer free-text requests.'],
  'Orders on Catalog': ['The higher the better',
    'This metric captures the share of orders raised from a catalogue rather than free text. A higher score indicates better buying-channel compliance.'],
};

/** Every metric the info modal can open, keyed by the id passed to it. Built
    from all three sources, so a modal always shows the values of the specific
    tile or row that opened it rather than a hard-coded set. */
const METRICS_BY_ID = {};
const registerMetric = (m) => {
  /* A label scoped by spend area — `… Fill Rate (Direct)` — shares its copy
     with the unscoped metric, so the parenthetical falls away for the lookup. */
  const [objective, desc] = METRIC_COPY[m.label]
    || METRIC_COPY[m.label.replace(/\s*\([^)]*\)$/, '')] || [];
  METRICS_BY_ID[m.id] = {
    objective: objective || 'Track against the peer average',
    desc: desc || `This metric captures ${m.label} for the current period, compared against the peer average for organisations of a similar profile.`,
    ...m,
  };
};
LANDING_METRICS.forEach(registerMetric);
RECOMMENDED_METRICS.forEach((m) => registerMetric({ ...m, unit: '-' }));
ALL_METRICS.forEach(([label, type, unit, value, peer, delta, dir], i) => registerMetric({
  id: `all-metric-${i}`, label, type, unit, value, peer, delta, dir,
}));

/* One metric can appear under more than one id — an All Metrics row and an
   authored landing tile can be the same thing (Lead Time, Pre-Approved
   Contract Spend). Pinning belongs to the metric, not to the row showing it,
   so the pin is keyed by label: every place that metric appears shows the same
   pin state, and the landing widget can never hold it twice. */
const metricKey = (m) => m.label;
/** The richest entry for a label — the authored landing metric if there is one,
    since that is what carries the unit, delta and trend chart. */
const metricByLabel = (label) => LANDING_METRICS.find((m) => m.label === label)
  || Object.values(METRICS_BY_ID).find((m) => m.label === label);

/* --- preferences --------------------------------------------------------- */
const PREF_COMMODITIES = ['Industrial Components', 'Raw Materials', 'Software Licenses', 'Marketing Services'];
const PREF_COMMODITIES_ADDED = PREF_COMMODITIES.concat(
  ['Industrial Steel', 'Electrical Components', 'Plumbing Fixtures', 'Safety Equipment']);
const PREF_SUPPLIERS = ['Initech', 'Globex Corporation', 'Vandelay Industries', 'Acme Corp', 'Soylent Inc'];
const PREF_SUPPLIERS_ADDED = PREF_SUPPLIERS.concat(
  ['Stryker Fabrication', 'Volta Electric', 'AquaFlow Systems']);

const TRACK_TIPS = {
  'commodity-selected': 'Receive signals only for the specific commodities you have added to your list.',
  'commodity-all': 'Receive signals for all commodities currently available in the system.',
  'commodity-none': 'Disable tracking entirely and stop receiving signals for any commodity.',
  'supplier-selected': 'Receive signals only for the specific suppliers you have added to your list.',
  'supplier-all': 'Receive signals for all suppliers currently available in the system.',
  'supplier-none': 'Disable tracking entirely and stop receiving signals for any supplier.',
};

const SUGGESTED_COMMODITIES = ['Industrial Steel', 'Electrical Components', 'Plumbing Fixtures',
  'Safety Equipment', 'HVAC Systems', 'Construction Materials'];
const SUGGESTED_SUPPLIERS = ['Stryker Fabrication', 'Volta Electric', 'AquaFlow Systems'];

/* --- admin --------------------------------------------------------------- */
const USERS = [
  ['Jason Wills', 'jason.wills@example.com', 'Spend Pulse Admin'],
  ['Ingrid Baumgartner', 'inventory@example.com', 'Spend Pulse User'],
  ["Niamh O'Connell", 'inventory@example.com', 'Spend Pulse User'],
  ['Kenji Tanaka', 'inventory@example.com', 'Spend Pulse User'],
  ['Omar Sharif', 'opportunity@example.com', 'Spend Pulse User'],
  ['Anya Petrova', 'opportunity@example.com', 'Spend Pulse User'],
  ['Zoya Hassan', 'sirm@example.com', 'Spend Pulse User'],
  ['Pavel Volkov', 'sirm@example.com', 'Spend Pulse User'],
  ['Sakura Yamamoto', 'bls@example.com', 'Spend Pulse User'],
  ['Lin Wei', 'bls@example.com', 'Spend Pulse User'],
  ['Rajesh Patel', 'bls@example.com', 'Spend Pulse User'],
];

const SERIES_LIB = [
  ['CU 564742', 'All items in U.S. city average, all urban consumers, seasonally adjusted'],
  ['CU 564743', 'Energy in U.S. city average, all urban consumers, seasonally adjusted'],
  ['CU 564749', 'Information and information processing in U.S. city average, all urban consumers'],
  ['CU 564744', 'Commodities less food and energy commodities in U.S. city average, all urban consumers'],
];

const ALERTS = [
  ['CU 564742', 'All items in U.S. city average, all urban consumers, seasonally adjusted', '% Change', '5', '3'],
  ['CU 564743', 'Energy in U.S. city average, all urban consumers, seasonally adjusted', 'Target Price', '192', '6'],
  ['CU 564749', 'Information and information processing in U.S. city average, all urban consumers', '% increased by', '10', '3'],
  ['CU 564744', 'Commodities less food and energy commodities in U.S. city average, all urban consumers', '% decreased by', '10', '2'],
];

const ALERT_HINTS = [
  'Alerts you when value changes by 5% over 3 months.',
  'Alerts you when target value reaches 192.',
  'Alerts you when value increases by 10% over 3 months.',
  'Alerts you when value decreases by 10% over 2 months.',
];

const MAPPINGS = [
  ['Steel Mill Products', 'CU 564742', 'All items in U.S. city average, all urban consumers', 'CPI', 'U.S. City Average', 'Seasonally Adjusted'],
  ['Crude Petroleum', 'CU 564743', 'Energy in U.S. city average, all urban consumers', 'CPI', 'U.S. City Average', 'Seasonally Adjusted'],
  ['Electronic Components', 'CU 564749', 'Information and information processing in U.S. city average', 'CPI', 'U.S. City Average', 'Seasonally Adjusted'],
  ['Chemicals', 'CU 564744', 'Commodities less food and energy commodities in U.S. city average', 'CPI', 'U.S. City Average', 'Seasonally Adjusted'],
  ['Wood Products', 'CU 564745', 'Durables in U.S. city average, all urban consumers', 'CPI', 'U.S. City Average', 'Not Seasonally Adjusted'],
  ['Transport Equipment', 'CU 564746', 'Durables in U.S. city average, all urban consumers', 'CPI', 'U.S. City Average', 'Not Seasonally Adjusted'],
  ['Consumer Price Index', 'CU 564747', 'All items in U.S. city average, all urban consumers', 'CPI', 'U.S. City Average', 'Seasonally Adjusted'],
  ['Agricultural Products', 'CU 564748', 'Food and beverages in U.S. city average, all urban consumers', 'CPI', 'U.S. City Average', 'Seasonally Adjusted'],
  ['Natural Gas', 'CU 564746', 'Energy in U.S. city average, all urban consumers', 'PPI', 'U.S. City Average', 'Not Seasonally Adjusted'],
  ['Precious Metals', 'CU 564747', 'Metals in U.S. city average, all urban consumers', 'PPI', 'U.S. City Average', 'Not Seasonally Adjusted'],
];

const AUTO_MAPPED = [
  ['Steel Mill Products', 'CU 987652 | Base Materials'],
  ['Crude Petroleum', 'CU 987653 | Base Materials'],
  ['Electronic Components', 'CU 987646 | Base Materials'],
  ['Chemicals', 'CU 987650 | Base Materials'],
  ['Wood Products', 'CU 987651 | Base Materials'],
  ['Transport Equipment', 'CU 987648 | Base Materials'],
  ['Consumer Price Index', 'CU 987649 | Base Materials'],
  ['Agricultural Products', 'CU 987654 | Base Materials'],
  ['Natural Gas', 'CU 987655 | Power'],
  ['Precious Metals', 'CU 987654 | Alloys'],
  ['S&P 500 Composite', 'CU 987657 | Directory'],
  ['S&P 500 Composite', 'CU 987657 | Directory'],
  ['S&P 500 Composite', 'CU 987657 | Directory'],
  ['S&P 500 Composite', 'CU 987657 | Directory'],
  ['S&P 500 Composite', 'CU 987657 | Directory'],
  ['NASDAQ Industrial Index', 'CU 564749 | Index'],
];

const COMMODITY_TREE = [
  ['Commodities', 0], ['Raw Materials', 1], ['Metals', 2], ['Ferrous Metals', 3],
  ['Chemical Additives', 1], ['Processed Materials', 1], ['Performance Enhancer', 1],
  ['Processing Aids', 1], ['Functional Materials', 1], ['Composite Materials', 1],
  ['Adhesives and Sealants', 1], ['Surface Treatments', 1],
];

const RECOMMENDED_INDICES = [
  ['CU 564738', 'Raw Materials'],
  ['CU 293847', 'Chemical Additives'],
  ['CU 847362', 'Processed Materials'],
];

const SELECTED_INDICES = [
  'Energy in U.S. city average, all urban consumers',
  'Information and information processing in U.S. city average, all urban consumers',
  'Commodities less food and energy commodities in U.S. city average',
  'All items in U.S. city average, all urban consumers',
  'Apparel less footwear',
];

const HISTORY = [
  'Jason Wills', 'Emily Clark', 'Emily Clark', 'Emily Clark', 'Emily Clark',
  'Emily Clark', 'Emily Clark', 'Emily Clark', 'Emily Clark', 'Emily Clark',
].map((name) => ({
  name,
  when: 'on Jun 21, 2026 at 10:57 PM',
  body: 'Enabled Delayed Shipment for All Users. \nSet Commodity Priority from Critical to Tactical',
}));

const SETUP_GROUPS = [
  ['Company Setup', ['Company Information', 'Locations', 'Departments', 'Cost Centers', 'Fiscal Calendars']],
  ['Analytics', ['Analytics Setup', 'Adoption Dashboard', { label: 'Spend Pulse Setup', route: 'admin-signals' }]],
  ['Procurement', ['Requisition Settings', 'Approval Chains', 'Punchout Sites', 'Forms']],
  ['Suppliers', ['Supplier Information', 'Supplier Portal', 'Supplier Risk', 'Diversity']],
  ['Services Procurement', ['Statements of Work', 'Rate Cards', 'Timesheets']],
  ['Items and Catalogs', ['Items', 'Catalogs', 'Commodities', 'Item Master']],
  ['Inventory', ['Warehouses', 'Stock Transfers', 'Cycle Counts', 'ASN Settings']],
  ['Platform', ['Single Sign-On', 'API Keys', 'Data Retention', 'Custom Fields']],
  ['Sourcing', ['Sourcing Events', 'Award Scenarios', 'Templates']],
  ['Invoicing', ['Invoice Settings', 'Coupa Pay Terms', 'Tax Codes']],
  ['Custom Objects', ['Object Definitions', 'Object Records']],
  ['Supply Chain Collaboration', ['Trading Partners', 'Documents', 'ASN Rules']],
  ['Payments', ['Payment Methods', 'Virtual Cards', 'Remit-To Addresses']],
  ['Opportunities', ['Savings Opportunities', 'Benchmarks']],
  ['History', ['Audit Trail', 'Change History']],
  ['Integrations', ['Integration Setup', 'Flat File Loads', 'Connectors']],
  ['Working Capital', ['Early Payment Discounts', 'Supply Chain Finance']],
  ['Home Page', ['Announcements', 'Quick Links']],
  ['Financial Setup', ['Chart of Accounts', 'Currencies', 'Exchange Rates']],
  ['Contracts', ['Contract Templates', 'Clause Library', 'Contract Types']],
  ['Smart Intake and Orchestration', ['Intake Forms', 'Orchestration Flows']],
  ['Reporting', ['Report Library', 'Scheduled Reports', 'Data Warehouse']],
];

/* ===========================================================================
   2. UI HELPERS
   ======================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mi = (name, cls = '') => `<span class="mi ${cls}" aria-hidden="true">${name}</span>`;

/** Escape, then promote `*marked*` runs to bold. A chart summary is a paragraph
    whose whole point is three or four numbers, and a reader who has just looked
    at the picture is scanning for exactly those — so the copy marks them and
    this renders the marks. Escaping first is what makes it safe: the copy cannot
    smuggle markup through, only ask for emphasis. */
const emph = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');

/** Mutable prototype state — mirrors the alternate frames in the Figma file. */
const state = {
  suggestionsApplied: false,   // 37:16689 → 37:16814
  prefAlertOpen: true,
  blsSignalOn: false,          // 37:19941 ↔ 37:20047
  mappingsMade: false,         // 37:20155/20569 → 37:20284
  autoMapBanner: false,        // 37:20155 → 37:20569
  signalsView: 'card',         // 37:24429 ↔ 37:24498
  signalsViewsOpen: null,      // null: the view's own default (see all-signals)
  signalsFilter: 'all',        // the Views list's choice
  chartRange: '1Y',
  hiddenSeries: new Set(),
  seriesTab: 'CPI',
  alertCondition: '% Change by',
  track: { commodity: 'selected', supplier: 'selected' },
  signalToggles: SIGNAL_CATALOGUE.map((r) => r[3]),
  priceChart: true,
  selectedCommodity: 'Ferrous Metals',

  /* Agent Studio, for signal 5's Refine Agent Parameters action. The built-in
     agent cannot be edited, so refining it is two steps — copy, then save the
     draft — and both have to survive navigating away to the CFO Dashboard and
     back. `agentRun` is the saved draft: saving is what publishes its
     opportunities, so it is what the dashboard reads. */
  agentCopied: false,
  agentRun: false,

  /* The two fields the draft agent lets you edit (227:20527). Empty means
     untouched, so a field falls back to the copy's shipped value and the state
     is only ever the edits. */
  agentEdits: { name: '', instructions: '' },

  /* Which region's opportunity the Opportunities workbench is filtered to, set
     by pressing that region's bar on the CFO Dashboard. `null` is the whole
     view — what the workbench shows when it is reached from the menu rather than
     drilled into, and what clearing the filter goes back to. */
  /* The Opportunities workbench: the view (an opportunity type, or all), the
     filters applied from Match Conditions, and whether that panel and the
     Views list are open. */
  oppView: null,
  oppConds: [],       // applied Match Conditions
  oppRelView: 'all',  // the Related Opportunities list's View dropdown
  oppDetailFor: null, // the opportunity the details page shows (a row id)
  oppDraft: null,     // the panel's rows while it is being edited
  oppMatch: 'all',
  oppFilterOpen: false,
  oppViewsOpen: false,
  /* Opportunities a sourcing event has been drafted from, by row id. */
  oppSourced: {},
  /* Whether the grid marks values other agents have opportunities for. */
  oppShowRel: true,
  /* The prototype's two designs for related opportunities: 'fields' (A) or
     'rows' (B). */
  /* Set by the CFO Dashboard's bars, so the workbench offers a way back there. */
  oppFrom: false,

  /* Which of signal 3's suggested alternate suppliers have been picked, by name.
     Nothing is selected to begin with: Navi suggests two, and choosing one is
     the reader's call — the form used to render them as already Selected and
     disabled, which claimed a decision nobody had made. */
  altSuppliers: new Set(),

  /* Base prices the Analytics Agent has filled in on the drafted sourcing
     event, keyed by line index. Empty to begin with, which is the state the
     Draft page is in when it opens (212:53121 leaves Base Price blank behind
     its sparkle) — pressing the sparkle is what puts a number here. */
  basePrice: {},

  /* Where the sourcing event has got to. It opens in Draft, Publish takes it to
     Production, and `response` is which supplier's response is open on top of it
     — null for the event itself. One object rather than three flags because the
     three are one position in the event's life: the journey, the tabs, the
     sections and the footer's actions all read it. */
  event: { status: 'Draft', response: null, signalId: 'price-drop-bulk-solvent', part: 0 },

  /* Per-card signal state, keyed by LANDING_SIGNALS[].id. This is the R46
     state machine's memory: the card renders from here, and every transition
     (view, pin, act, complete, dismiss) is a write followed by a re-render. */
  signals: Object.fromEntries(SIGNALS.map((s) => [s.id, {
    status: s.status,
    pinned: !!s.pinned,
    actionTaken: !!s.actionTaken,
    dismissed: s.status === 'Dismissed',
    /* Which of a multi-action signal's actions have been taken, keyed by
       action id. `actionTaken` above stays the signal-level answer — any one
       action unlocks Mark As Completed and swaps the card's Navi box for the
       Last Updated line — and this says which ones, so three panels can be in
       three different states inside one drawer. */
    actions: {},
  }])),

  /* What the landing Metrics widget shows, in pin order. Keyed by
     `metricKey()` rather than by id, because the same metric appears under
     three different ids (a landing tile, a Navi recommendation and an All
     Metrics row) and all of them are one pin. Seeded with the authored
     landing tiles, which is why 'Lead Time' and 'Pre-Approved Contract Spend'
     already read as pinned in the drawer — as they do in the Figma frame. */
  metricPins: new Set(LANDING_METRICS.map(metricKey)),
};

/** Live state for a signal, falling back to its authored defaults. */
const sig = (s) => state.signals[s.id]
  || { status: s.status, pinned: false, actionTaken: false, actions: {} };

/** The actions a signal offers, as a list. A signal authoring the singular
    `action` gets one entry built from it plus its card `cta`, so everything
    downstream — the drawer, the dispatch, the card — reads one shape. */
function signalActions(s) {
  if (s.actions && s.actions.length) return s.actions;
  if (!s.action) return [];
  return [{
    id: 'primary', pick: true, cta: s.cta,
    overlay: s.ctaOverlay, doneCta: s.doneCta, ...s.action,
  }];
}

/** Whether one action of a signal has been taken. A signal that authors a
    single `action` keeps answering from the signal-wide `actionTaken` flag; one
    that authors several answers per action id. */
const actionTaken = (s, a) => (s.actions && s.actions.length
  ? !!(sig(s).actions || {})[a.id]
  : sig(s).actionTaken);

/** Look a signal up by id — used by the drawer and the action dispatch. */
const signalById = (id) => SIGNALS.find((s) => s.id === id);

/** Pinned first, then authored order — the ordering both views share. */
const byPinned = (list) => list
  .map((s, i) => ({ s, i, pinned: sig(s).pinned }))
  .sort((a, b) => (b.pinned - a.pinned) || (a.i - b.i))
  .map((r) => r.s);

/** The landing rail: dismissed signals drop out of it, pinned ones lead it. */
const visibleSignals = () => byPinned((nsLive() ? [NS_SIGNAL] : []).concat(LANDING_SIGNALS)
  .filter((s) => !sig(s).dismissed));

/** Signals › All Signals: every signal, including dismissed ones (they have
    their own view in the rail), in the same pinned-first order as the rail. */
const allSignals = () => byPinned(SIGNALS.filter((s) => !s.createdInNavi || nsLive()));

/** The card and drawer's `Last Updated by:` line, assembled from by/at. */
const metaLine = (s) => (s.by
  ? `Last Updated by: ${s.by}${s.at ? ` at ${s.at}` : ''}`
  : '');

function statusChip(status) {
  const key = String(status).toLowerCase();
  return `<span class="status status--${key}">${esc(status)}</span>`;
}

/** Clarity 2.1 `Button`. `kind` maps to Kind × Variant (primary = Primary
    Contained, secondary = Secondary Contained, outline = Secondary Outlined,
    ghost = Primary Text); `sm`/`lg` pick the Small/Large size, which scale the
    radius, padding, type and icon together. */
function btn(label, opts = {}) {
  const { kind = 'primary', act = '', arg = '', icon = '', sm = false, lg = false,
    disabled = false, cls = '' } = opts;
  const size = sm ? ' btn--sm' : lg ? ' btn--lg' : '';
  return `<button class="btn btn--${kind}${size}${disabled ? ' is-disabled' : ''} ${cls}"
    ${act ? `data-act="${act}"` : ''} ${arg ? `data-arg="${esc(arg)}"` : ''}
    ${disabled ? 'disabled' : ''}>${icon ? mi(icon, sm ? 'mi--xs' : lg ? 'mi--20' : 'mi--sm') : ''}${esc(label)}</button>`;
}

function searchbox(placeholder, cls = '') {
  return `<label class="searchbox ${cls}">${mi('search', 'mi--sm')}
    <input type="search" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}"></label>`;
}

function infoIcon(tipKey) {
  return `<span class="info-i" data-tipkey="${esc(tipKey)}" tabindex="0" role="button"
    aria-label="More information">${mi('info', 'mi--xs')}</span>`;
}

function radio(name, value, label, tipKey) {
  const on = state.track[name] === value;
  return `<span class="radio-wrap"><button class="radio${on ? ' on' : ''}" role="radio"
      aria-checked="${on}" data-act="track" data-arg="${name}:${value}"><i></i>${esc(label)}</button>
    ${tipKey ? infoIcon(tipKey) : ''}</span>`;
}

function tabs(items, current) {
  return `<div class="tabs" role="tablist">${items.map((it) => `
    <button role="tab" aria-selected="${it.route === current}"
      class="${it.route === current ? 'active' : ''}"
      data-act="go" data-arg="${it.route}">${esc(it.label)}</button>`).join('')}</div>`;
}

/* A column is either a label or `{label, cls}` — the class lands on the `th`
   and on every `td` beneath it, which is how a table states its own column
   widths and alignment instead of relying on `:last-child` guesswork. */
function table(cols, rows) {
  const cs = cols.map((c) => (typeof c === 'string' ? { label: c, cls: '' } : c));
  const klass = (...parts) => {
    const c = parts.filter(Boolean).join(' ');
    return c ? ` class="${c}"` : '';
  };
  return `<div class="table-scroll"><table class="tbl">
    <thead><tr>${cs.map((c) => `<th${klass(c.cls)}>${esc(c.label)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr${r.attrs || ''}>${r.cells.map((c, i) =>
      `<td data-label="${esc((cs[i] || {}).label || '')}"${klass(c.cls, (cs[i] || {}).cls)}>${c.html}</td>`
    ).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const cell = (html, cls) => ({ html, cls });

function pager(text = 'Showing 1 -10 out of 30', pages = '1 of 24') {
  return `<div class="pager"><span>${esc(text)}</span><span class="spacer"></span>
    <button class="pager__btn" aria-label="Previous page">${mi('chevron_left', 'mi--sm')}</button>
    <span>${esc(pages)}</span>
    <button class="pager__btn" aria-label="Next page">${mi('chevron_right', 'mi--sm')}</button></div>`;
}

/** The third-party provider badge, the 28x28 mark that leads the footer in
    161:22433. Optional on every signal and set by one — the price index, which
    is the only story here sourced from outside Coupa — so a signal earns the
    badge by naming its provider rather than by being special-cased. It leads
    the card footer and the drawer's meta row identically: same mark, same box,
    same position, since it credits the same thing in both places. */
function sourceMark(s) {
  if (!s || !s.source) return '';
  return `<img class="source-mark" src="${esc(s.source.logo)}"
    alt="${esc(s.source.name)}" title="${esc(s.source.name)}" width="28" height="28">`;
}

/** The community-insight mark: `source`'s counterpart for a signal read off
    Coupa's own community data rather than a named outside provider. Same
    slot, before the status chip, but a filled glyph rather than a logo
    plate, since there is no third-party mark to show — the tooltip is the
    only credit. */
function communityMark(s) {
  if (!s || !s.communityInsight) return '';
  return `<span class="community-mark" title="Insight from Community"
    aria-label="Insight from Community">${mi('psychology', 'mi--sm')}</span>`;
}

/** The data-source mark: where a combined opportunity's spend was read
    from, AIC or Coupa + AIC (the Data Source column on Opportunities). Same
    slot and plate as the community mark, its own colour and glyph; a signal
    read only from Coupa carries none, as every other signal does. The glyph
    is the "Linked data" pair the PM review (R48) settled on. */
/* Clarity icons (DLS library, ~/Clarity Kit/icons), inlined so they take the
   text colour: AIC is `database-outline`, Coupa + AIC `Decision-Data-Model-
   outline`, the linked pair. They replace Material's dataset / dataset_linked. */
const CUI_ICON_PATHS = {
  'database-outline': "M12 20.5C9.57317 20.5 7.54975 20.1573 5.92975 19.472C4.30992 18.7868 3.5 17.9308 3.5 16.9038V7C3.5 6.03467 4.3295 5.21 5.9885 4.526C7.6475 3.842 9.65133 3.5 12 3.5C14.3487 3.5 16.3525 3.842 18.0115 4.526C19.6705 5.21 20.5 6.03467 20.5 7V16.9038C20.5 17.9308 19.6901 18.7868 18.0703 19.472C16.4502 20.1573 14.4268 20.5 12 20.5ZM12 8.95775C13.4577 8.95775 14.9253 8.75167 16.403 8.3395C17.8805 7.92733 18.7366 7.48275 18.9712 7.00575C18.7429 6.51608 17.8958 6.05933 16.4298 5.6355C14.9637 5.21183 13.4872 5 12 5C10.5153 5 9.04383 5.20608 7.5855 5.61825C6.12717 6.03042 5.2685 6.48008 5.0095 6.96725C5.26217 7.46725 6.11442 7.924 7.56625 8.3375C9.01825 8.751 10.4962 8.95775 12 8.95775ZM12 13.9615C12.6937 13.9615 13.3687 13.9282 14.025 13.8615C14.6813 13.7948 15.3086 13.6974 15.9068 13.5693C16.5048 13.4411 17.0647 13.2821 17.5865 13.0922C18.1083 12.9026 18.5795 12.6878 19 12.448V8.9C18.5795 9.13967 18.1083 9.35442 17.5865 9.54425C17.0647 9.73392 16.5048 9.89283 15.9068 10.021C15.3086 10.1493 14.6813 10.2468 14.025 10.3135C13.3687 10.3802 12.6937 10.4135 12 10.4135C11.2937 10.4135 10.6055 10.3785 9.9355 10.3085C9.26567 10.2387 8.63333 10.1397 8.0385 10.0115C7.44367 9.88333 6.8895 9.726 6.376 9.5395C5.8625 9.35283 5.40383 9.13967 5 8.9V12.448C5.40383 12.6878 5.8625 12.901 6.376 13.0875C6.8895 13.274 7.44367 13.4313 8.0385 13.5595C8.63333 13.6878 9.26567 13.7869 9.9355 13.8567C10.6055 13.9266 11.2937 13.9615 12 13.9615ZM12 19C12.8115 19 13.6083 18.9465 14.3905 18.8395C15.1725 18.7323 15.884 18.5862 16.525 18.401C17.166 18.2157 17.7067 18.0006 18.147 17.7557C18.5875 17.5109 18.8718 17.2538 19 16.9845V13.948C18.5795 14.1878 18.1083 14.4026 17.5865 14.5922C17.0647 14.7821 16.5048 14.9411 15.9068 15.0693C15.3086 15.1974 14.6813 15.2948 14.025 15.3615C13.3687 15.4282 12.6937 15.4615 12 15.4615C11.2937 15.4615 10.6055 15.4266 9.9355 15.3567C9.26567 15.2869 8.63333 15.1878 8.0385 15.0595C7.44367 14.9313 6.8895 14.774 6.376 14.5875C5.8625 14.401 5.40383 14.1878 5 13.948V17C5.12817 17.2757 5.40992 17.5317 5.84525 17.7682C6.28042 18.0047 6.8185 18.2157 7.4595 18.401C8.10067 18.5862 8.81483 18.7323 9.602 18.8395C10.3892 18.9465 11.1885 19 12 19Z",
  'decision-data-model-outline': "M15.25 19.2308V17.75H13.0577C12.5591 17.75 12.1331 17.5734 11.7797 17.2203C11.4266 16.8669 11.25 16.4409 11.25 15.9423V7.75H8.75V9.23075C8.75 9.65258 8.60225 10.0113 8.30675 10.3068C8.01125 10.6023 7.65258 10.75 7.23075 10.75H3.76925C3.34742 10.75 2.98875 10.6023 2.69325 10.3068C2.39775 10.0113 2.25 9.65258 2.25 9.23075V4.76925C2.25 4.34742 2.39775 3.98875 2.69325 3.69325C2.98875 3.39775 3.34742 3.25 3.76925 3.25H7.23075C7.65258 3.25 8.01125 3.39775 8.30675 3.69325C8.60225 3.98875 8.75 4.34742 8.75 4.76925V6.25H15.25V4.76925C15.25 4.34742 15.3977 3.98875 15.6932 3.69325C15.9887 3.39775 16.3474 3.25 16.7693 3.25H20.2307C20.6526 3.25 21.0113 3.39775 21.3068 3.69325C21.6023 3.98875 21.75 4.34742 21.75 4.76925V9.23075C21.75 9.65258 21.6023 10.0113 21.3068 10.3068C21.0113 10.6023 20.6526 10.75 20.2307 10.75H16.7693C16.3474 10.75 15.9887 10.6023 15.6932 10.3068C15.3977 10.0113 15.25 9.65258 15.25 9.23075V7.75H12.75V15.9423C12.75 16.0321 12.7788 16.1058 12.8365 16.1635C12.8942 16.2212 12.9679 16.25 13.0577 16.25H15.25V14.7692C15.25 14.3474 15.3977 13.9888 15.6932 13.6933C15.9887 13.3978 16.3474 13.25 16.7693 13.25H20.2307C20.6526 13.25 21.0113 13.3978 21.3068 13.6933C21.6023 13.9888 21.75 14.3474 21.75 14.7692V19.2308C21.75 19.6526 21.6023 20.0113 21.3068 20.3068C21.0113 20.6023 20.6526 20.75 20.2307 20.75H16.7693C16.3474 20.75 15.9887 20.6023 15.6932 20.3068C15.3977 20.0113 15.25 19.6526 15.25 19.2308ZM16.75 9.25H20.25V4.75H16.75V9.25ZM16.75 19.25H20.25V14.75H16.75V19.25ZM3.75 9.25H7.25V4.75H3.75V9.25Z",
};
const cuiIcon = (name) => `<svg class="cui-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${CUI_ICON_PATHS[name]}"/></svg>`;
const DATA_SOURCE_ICON = { both: 'decision-data-model-outline', aic: 'database-outline' };
const DATA_SOURCE_LABEL = { coupa: 'Coupa', aic: 'AIC', both: 'Coupa + AIC' };
/* The signal the data-source variant toggle drives (see syncVariants). */
const DS_SIGNAL = 'off-contract-it-hardware-na';

/** The mark itself; empty for Coupa alone. */
function dataSourceGlyph(src) {
  return DATA_SOURCE_ICON[src] ? `<span class="ds-mark">${cuiIcon(DATA_SOURCE_ICON[src])}</span>` : '';
}

/** The data-source mark on a card or drawer; the drawer adds the source in
    words (`withText`). Coupa alone draws nothing. */
function dataSourceMark(s, withText) {
  const src = s && s.dataSource;
  if (!DATA_SOURCE_ICON[src]) return '';
  const label = `Data source: ${DATA_SOURCE_LABEL[src]}`;
  return `<span class="data-source-mark" data-tipkey="data-source-${src}" aria-label="${esc(label)}">${
    dataSourceGlyph(src)}</span>${withText ? `<span class="ds-text">${esc(label)}</span>` : ''}`;
}

/* --- Semantic Visions: risk domains, chips, card versions ---------------
   SV groups its ~460 event types into six risk domains (BRD, 2026-12-08). A
   signal carries one of them as a tag. `events` and `covers` are SV's own
   figures, kept here so the vocabulary carries its definition. */
const RISK_DOMAINS = {
  operational: { label: 'Operational', events: 134, covers: 'Operations, supply chains, safety and business developments' },
  financial: { label: 'Financial', events: 40, covers: 'Credit, equity, markets and financial performance' },
  cyber: { label: 'Cyber', events: 29, covers: 'Cyber threats, incidents and vulnerabilities' },
  compliance: { label: 'Compliance', events: 71, covers: 'Legal proceedings, governance, sanctions and compliance' },
  esg: { label: 'ESG', events: 133, covers: 'Environmental, social and governance developments' },
  regional: { label: 'Regional', events: 53, covers: 'Political, economic, security and natural events' },
};
const RISK_DOMAIN_ORDER = ['financial', 'compliance', 'operational', 'esg', 'regional', 'cyber'];

/** Clarity Chip, small (Kit `.cui-chip--small`). `kind` is Clarity's outlined
    default (neutral) or primary, or `nofill` for the outlinedNoFill variant. */
const cuiChip = (label, kind = 'default', title = '') =>
  `<span class="cchip cchip--${kind}"${title ? ` title="${esc(title)}"` : ''}><span class="cchip__label">${esc(label)}</span></span>`;

/** The risk-domain tag: a primary outlined chip. Empty for a signal without one. */
function domainChip(s) {
  const d = s && RISK_DOMAINS[s.riskDomain];
  if (!d) return '';
  return cuiChip(d.label, 'primary', `${d.label} risk: ${d.covers}`);
}

/** An article's byline: the date, then the source. */
const byline = (a) => `${a.date} · ${a.publisher}`;

/* The SV card's two versions, a prototype control for comparing them: Standard
   is the normal card, and Article shows the lead article in place of the Navi
   recommendation. Only the card changes; the drawer is the
   same in both. */
const SV_CARD_VARIANTS = { standard: 'Standard', article: 'Article' };
const SV_SIGNAL = 'sv-first-brands';
let svCardCurrent = 'standard';

/** The card's lead-article box, in the Navi box's place, in the order every
    article takes: title, then date and source, then the brief. One line each,
    so the card keeps its 230px. */
function articleBox(s) {
  const a = s.articles && s.articles[0];
  if (!a) return '';
  return `<div class="art-box">
    <b class="art-box__title" title="${esc(a.title)}">${esc(a.title)}</b>
    <span class="art-box__byline">${esc(byline(a))}</span>
    ${a.summary ? `<span class="art-box__brief">${esc(a.summary)}</span>` : ''}
  </div>`;
}

/* --- signal card (Signal-Card-46, node 37:25109) -------------------------
   Renders one card from its authored copy plus its live state. The four Figma
   variants (New / Viewed / Completed / Hover) are a status class plus a CSS
   :hover rule; `Pinned Signal`, `Navi Recommended` and `Show Timestamp` are
   the booleans they are in the component.                                  */
function signalCard(s) {
  const st = sig(s);
  const key = String(st.status).toLowerCase();
  /* Once the action is taken the Navi recommendation is replaced by the
     `Last Updated by:` line — the "Action taken" column of the R46 flow. */
  /* The SV card's Article version puts the lead article where the Navi box
     goes, and gives way to the `Last Updated by:` line the same way. */
  const showArticle = s.id === SV_SIGNAL && svCardCurrent === 'article' && !st.actionTaken;
  const showNavi = !!s.navi && !st.actionTaken && !showArticle;
  const meta = metaLine(s);
  const showMeta = !!meta && st.actionTaken;

  /* `is-dismissing` is the collapse animation and is added by the dismiss
     action on the live node — never rendered from state, or the card would
     come back at opacity 0 in Signals › All Signals, which does list
     dismissed signals. The persistent look is the `--dismissed` variant.  */
  return `<article class="signal-card signal-card--${key}"
      data-signal="${s.id}" data-act="open-signal" data-arg="${s.id}"
      tabindex="0" role="button" aria-label="${esc(s.title)}, ${esc(st.status)}">
    <div class="signal-card__content">
      <div class="signal-card__head">
        <h4 class="signal-card__title" title="${esc(s.title)}">${esc(s.title)}</h4>
        <button class="pin${st.pinned ? ' is-pinned' : ''}" data-act="pin" data-arg="${s.id}"
          data-stop="1" aria-pressed="${st.pinned}"
          aria-label="${st.pinned ? 'Unpin' : 'Pin'} ${esc(s.title)}"
          >${mi('push_pin', 'mi--sm')}</button>
      </div>
      <p class="signal-card__body">${esc(s.cardBody || s.body)}</p>
    </div>
    ${showNavi ? `<div class="navi-box">${mi('auto_awesome', 'mi--sm')}
      <span>${esc(s.navi)}${relatedLine(s)}</span></div>` : ''}
    ${showArticle ? articleBox(s) : ''}
    ${showMeta ? `<div class="signal-card__meta">${esc(meta)}</div>` : ''}
    <div class="signal-card__foot">
      <div class="signal-card__foot-meta">
        ${sourceMark(s)}${communityMark(s)}${dataSourceMark(s)}${statusChip(st.status)}<span class="ago">${esc(s.ago)}</span>
      </div>
      <div class="signal-card__foot-acts">
        ${st.status === 'Completed' || st.status === 'Dismissed' ? '' : `
          <button class="btn btn--primary btn--sm" data-stop="1"
            data-act="signal-action" data-arg="${s.id}"
            >${st.actionTaken ? '' : mi('auto_awesome', 'mi--sm')}${esc(s.cta)}</button>`}
        ${st.dismissed ? '' : `
          <button class="icon-btn" data-act="dismiss-signal" data-arg="${s.id}" data-stop="1"
            aria-label="Dismiss ${esc(s.title)}">${mi('remove_circle_outline', 'mi--sm')}</button>`}
      </div>
    </div>
  </article>`;
}

/* --- Trend Chart (component set 104:15896) -------------------------------
   The 80x32.5 sparkline in the corner of a metric tile. `Property 1` in Figma
   is Positive / Negative / Neutral, and the state changes only the stroke and
   fill colour plus which curve is drawn — the three layers, their offsets and
   the 4px end dot are identical across variants.

   Each variant is three stacked vectors, all inset x=1 in the 80px frame:
     peer  a 2-2 dashed #d2d8de line — the peer benchmark
     area  the closed curve under `line`, filled with a 10%-opacity fade
     line  the metric's own trend, 1px round-capped, in the state colour
   `y` is the layer's own offset inside the frame, so the paths below are the
   raw Figma path data with no transform applied.                            */
const TREND_PATHS = {
  positive: {
    peerY: 6.094, peer: 'M 0 0 C 6.12 0 7.03 3.76 13.16 3.76 C 25.83 4.71 20.62 11.1 31.68 13.92 C 37.36 15.37 41.35 13.61 47.27 14.55 C 53.8 15.59 56.74 19.3 62.87 19.3 C 68.99 19.3 70.88 18.03 77 18.03',
    areaY: 0, area: 'M 0 0 C 6.28 0 9.32 6.22 15.6 6.22 C 21.88 6.22 24.92 17.18 31.2 17.18 C 37.48 17.18 40.52 9.36 46.8 9.36 C 53.08 9.36 56.12 21.86 62.4 21.86 C 68.68 21.86 71.72 18.72 78 18.72 L 78 32.5 L 0 32.5 L 0 0 Z',
    lineY: 1.016, line: 'M 0 0 C 6.12 0 10.05 6.07 16.17 6.07 C 22.3 6.07 25.25 16.76 31.37 16.76 C 37.5 16.76 40.45 9.13 46.57 9.13 C 52.7 9.13 55.65 21.33 61.77 21.33 C 67.9 21.33 69.88 17.5 76 17.5',
  },
  negative: {
    peerY: 15, peer: 'M 0 2 C 6.12 2 7.88 0 14 0 C 26.67 0.95 20.62 2.19 31.68 5.01 C 37.36 6.46 41.35 4.7 47.27 5.65 C 53.8 6.69 54.88 7 61 7 C 67.12 7 71.38 1 77.5 1',
    areaY: 9.5, area: 'M 0 0 C 6.28 0 22 6 22 6 C 22 6 24.72 8 31 8 C 37.28 8 41.72 5.5 48 5.5 C 54.28 5.5 56.12 12.2 62.4 12.2 C 68.68 12.2 71.72 9.01 78 9.01 L 78 23 L 0 23 L 0 0 Z',
    lineY: 9.5, line: 'M 0 0 C 6.12 0 16.5 4 16.5 4 C 16.5 4 25.25 8.28 31.37 8.28 C 37.5 8.28 40.38 5 46.5 5 C 52.62 5 55.65 12.84 61.77 12.84 C 67.9 12.84 69.88 9.02 76 9.02',
  },
  neutral: {
    peerY: 6.094, peer: 'M 0 0 C 6.12 0 7.03 3.76 13.16 3.76 C 25.83 4.71 20.62 11.1 31.68 13.92 C 37.36 15.37 41.35 13.61 47.27 14.55 C 53.8 15.59 56.74 19.3 62.87 19.3 C 68.99 19.3 70.88 18.03 77 18.03',
    areaY: 1, area: 'M 0 0 C 6.28 0 10.22 10.5 16.5 10.5 C 22.78 10.5 24.92 16.18 31.2 16.18 C 37.48 16.18 46 17.5 46 17.5 C 46 17.5 56.22 17.5 62.5 17.5 C 68.78 17.5 71.22 17 77.5 17 L 78 31.5 L 0 31.5 L 0 0 Z',
    lineY: 1.016, line: 'M 0 0 C 6.12 0 9.88 10.48 16 10.48 C 22.12 10.48 25.25 16.76 31.37 16.76 C 37.5 16.76 46.5 17.48 46.5 17.48 L 58.5 17.48 C 58.5 17.48 70.38 16.76 76.5 16.76',
  },
};

/** The tile's delta direction mapped to the Trend Chart variant. `flat` (the
    `No Change` chip) is the Neutral variant, matching High-Risk Suppliers in
    the Figma frame. A metric with no delta gets no chart, as in the file. */
const trendState = (dir) => (dir === 'up' ? 'positive' : dir === 'down' ? 'negative' : 'neutral');

/** One Trend Chart instance. Rendered inline rather than as an exported asset
    because the curve is a data shape and the stroke colour is state-driven —
    the geometry is the file's, taken verbatim from the component set.

    The reveal is Figma's `Rectangle 20`: a curtain over the chart that wipes
    left to right, so the sparkline draws itself in. Here it is a clip-path on
    a wrapper instead of an opaque rectangle, so the tile's own background
    (white, or #f5f7fa on hover) shows through unchanged. */
function trendChart(dir) {
  const state = trendState(dir);
  const p = TREND_PATHS[state];
  const gid = `trend-fade-${state}`;
  return `<span class="trend" data-trend="${state}" aria-hidden="true">
    <svg class="trend__svg" viewBox="0 0 80 32.5" width="80" height="32.5"
        preserveAspectRatio="none"
        fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="45%" class="trend__stop-a"/>
          <stop offset="100%" stop-color="#0342b0" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path class="trend__peer" transform="translate(1 ${p.peerY})" d="${p.peer}"/>
      <path class="trend__area" transform="translate(1 ${p.areaY})" d="${p.area}"
        fill="url(#${gid})"/>
      <path class="trend__line" transform="translate(1 ${p.lineY})" d="${p.line}"/>
      <circle class="trend__dot" cx="77" cy="18" r="2"/>
    </svg>
  </span>`;
}

/* --- metric tile (Leading-Indicators, node 37:25114) ---------------------
   The delta pill carries its own arrow: up and down are the trend, `flat` (No
   Change) is the neutral grey pill with no arrow. Card-NCT-KPI (104:15917)
   adds the Trend Chart, absolutely placed in the tile's top-right corner so
   it overlaps the value row exactly as it does in the file.                  */
/** The delta pill on its own, so a tile and a table row show one metric's
    movement the same way rather than each formatting it. */
function deltaPill(m) {
  if (!m.delta) return '';
  const dir = m.dir === 'up' ? ' delta--up' : m.dir === 'down' ? ' delta--down' : '';
  const arrow = m.dir === 'up' ? mi('arrow_upward', 'mi--xs')
    : m.dir === 'down' ? mi('arrow_downward', 'mi--xs') : '';
  return `<span class="delta${dir}">${arrow}${esc(m.delta)}</span>`;
}

function metricTile(m, clickable) {
  return `<div class="metric-tile${m.delta ? ' metric-tile--trend' : ''}"${clickable
    ? ` data-act="overlay" data-arg="metric-info:${m.id}" tabindex="0" role="button"
        aria-label="${esc(m.label)}, ${esc(m.value)}. Open details"` : ''}>
    <span class="metric-tile__label">
      ${m.lead ? mi('speed', 'mi--20') : ''}<span class="clip">${esc(m.label)}</span>
      ${m.lead ? mi('info', 'mi--20 mi--info') : ''}
    </span>
    <span class="metric-tile__value">${esc(m.value)}</span>
    <span class="metric-tile__peer">Peer Average: <b>${esc(m.peer)}</b></span>
    ${deltaPill(m)}
    ${m.delta ? trendChart(m.dir) : ''}
  </div>`;
}

/* --- metric pinning (37:25275) -------------------------------------------
   Metric Card_46 / Property 1=card-pin puts a 24×24 pin where the plain card
   puts its info icon. `data-stop` keeps the click on the pin — the card itself
   still opens the info modal. `where` only changes the glyph's colour token:
   on a card it is `color/text/link`, in the table's Actions column it is
   `color/text/t3`.                                                          */
const metricPinned = (m) => state.metricPins.has(metricKey(m));

function metricPin(m, where) {
  const on = metricPinned(m);
  return `<button class="mpin mpin--${where}${on ? ' is-pinned' : ''}"
    data-act="pin-metric" data-arg="${esc(m.id)}" data-stop="1" aria-pressed="${on}"
    aria-label="${on ? 'Remove' : 'Add'} ${esc(m.label)} ${on ? 'from' : 'to'} the Metrics widget"
    >${mi('push_pin', 'mi--20')}</button>`;
}

/** Navi-Recommended card (Metric Card_46 / card-pin): the label row carries the
    pin instead of the info icon, and the tile is a fixed 202px so the row
    scrolls horizontally rather than reflowing. */
function metricTilePin(m) {
  return `<div class="metric-tile metric-tile--pin${metricPinned(m) ? ' is-pinned' : ''}"
    data-act="overlay" data-arg="metric-info:${m.id}" tabindex="0" role="button"
    aria-label="${esc(m.label)}, ${esc(m.value)}. Open details">
    <span class="metric-tile__label">
      <span class="clip">${esc(m.label)}</span>${metricPin(m, 'card')}
    </span>
    <span class="metric-tile__value">${esc(m.value)}</span>
    <span class="metric-tile__peer">Peer Average: <b>${esc(m.peer)}</b></span>
  </div>`;
}

/** What the landing Metrics widget renders: every pinned metric, in pin order,
    each as its richest entry so a metric pinned from a bare table row still
    gets the unit and trend chart the authored tile has. */
function visibleMetrics() {
  return [...state.metricPins].map(metricByLabel).filter(Boolean);
}

/* --- charts -------------------------------------------------------------- */

/** The landing legend, kept to a single line. How many chips actually fit
    depends on their labels and the viewport, so the count can't be decided
    here — every chip is rendered and `fitLegend()` measures after layout, then
    hides the overflow behind a `+N indices` chip. Rendering them all first also
    means the overflow list is complete whatever the width. */
function chartLegend() {
  return `<div class="legend" data-legend>
    ${CHART_SERIES.map((s, i) => `
      <span class="legend__chip${state.hiddenSeries.has(i) ? ' is-off' : ''}" data-ci="${i}">
        <span class="dot" style="background:${s.color}"></span>
        <span class="label" title="${esc(s.label)}">${esc(s.label)}</span>
        <button class="x" data-act="toggle-series" data-arg="${i}"
          aria-label="Remove ${esc(s.label)}">${mi('close', 'mi--xs')}</button>
      </span>`).join('')}
    <button class="legend__more" data-act="legend-more" hidden aria-expanded="false">
      <span class="legend__more-n"></span>${mi('expand_more', 'mi--xs')}
    </button>
  </div>`;
}

/** Hides whichever chips fall past the first line and labels the overflow chip.
    Runs on render and on resize. The `+N` chip is itself part of the line, so
    the fit is computed with room for it reserved. */
function fitLegend() {
  document.querySelectorAll('[data-legend]').forEach((legend) => {
    const more = legend.querySelector('.legend__more');
    const chips = [...legend.querySelectorAll('.legend__chip')];
    if (!more || !chips.length) return;
    /* Measure from a clean slate — a previous pass' hidden chips would
       otherwise make everything look like it fits, and its `--tight` class
       would let every chip shrink into the line, so all five would measure as
       fitting and the legend would then blow past the widget once the class
       came back off. */
    chips.forEach((c) => c.removeAttribute('hidden'));
    legend.classList.remove('legend--tight');
    more.hidden = false;
    more.querySelector('.legend__more-n').textContent = `+${chips.length} indices`;
    if (legend.dataset.expanded === 'true') { more.hidden = true; return; }

    const gap = parseFloat(getComputedStyle(legend).columnGap) || 0;
    const room = legend.clientWidth;
    const moreW = more.offsetWidth;
    let used = 0, shown = 0;
    for (const c of chips) {
      const w = c.offsetWidth;
      const rest = chips.length - shown - 1;
      /* The `+N` chip only needs room if something is still left over. */
      const tail = rest > 0 ? gap + moreW : 0;
      if (used + (shown ? gap : 0) + w + tail > room) break;
      used += (shown ? gap : 0) + w;
      shown += 1;
    }
    /* Never collapse to nothing: one chip stays even if it has to ellipsis.
       That chip is wider than the room left beside the `+N` chip, so it is the
       one case where a chip must be allowed to shrink — flagged for CSS rather
       than sized here, since the label should ellipsis, not the whole chip. */
    const tight = shown === 0;
    if (tight) shown = 1;
    legend.classList.toggle('legend--tight', tight);
    chips.forEach((c, i) => { c.hidden = i >= shown; });
    const hidden = chips.length - shown;
    more.hidden = hidden === 0;
    more.querySelector('.legend__more-n').textContent =
      `+${hidden} ${hidden === 1 ? 'index' : 'indices'}`;
    more.setAttribute('aria-label', `Show ${hidden} more ${hidden === 1 ? 'index' : 'indices'}`);
  });
}

/** Multi-series line chart with the Figma hover band (ON_HOVER → 37:22890).
    Loads in the way a line chart usually does: the axes come up first with a
    shimmering placeholder over the plot area, then the series draw themselves
    left to right as the placeholder clears. See `.plot--load` in the CSS. */
function trendsChart() {
  const W = 1200, H = 250, X0 = 50, STEP = 100;
  const px = (i) => X0 + i * STEP;
  const grid = [0, 62.5, 125, 187.5, 250].map((y) =>
    `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#e1e8ef" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')
    + MONTHS.map((_, i) => `<line x1="${px(i)}" y1="0" x2="${px(i)}" y2="${H}"
        stroke="#e1e8ef" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('');

  const shown = CHART_SERIES.map((s, si) => ({ s, si })).filter(({ si }) => !state.hiddenSeries.has(si));
  const lines = shown.map(({ s }) => {
    const pts = s.y.map((y, i) => `${px(i)},${y}`).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2"
      vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  const dots = shown.flatMap(({ s }) => s.y.map((y, i) => [px(i) / W, y / H, s.color]));

  const bands = MONTHS.map((m, i) => `<rect class="hover-band is-live" data-band="${i}"
      x="${px(i) - STEP / 2}" y="0" width="${STEP}" height="${H}"/>`).join('');

  return `<div class="plot plot--load">
    <div class="plot__ytitle">Change %</div>
    <div class="plot__ylabels" aria-hidden="true">
      ${[[0, '10'], [62.5, '5'], [125, '0'], [187.5, '-5'], [250, '-10']]
        .map(([t, l]) => `<span style="top:${t / 250 * 100}%">${l}</span>`).join('')}
    </div>
    <div class="plot__svgwrap">
      <svg class="plot__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"
        role="img" aria-label="Price index trends, change percent month over month">
        ${grid}
        <g class="plot__lines">${lines}</g>
        ${bands}
      </svg>
      ${plotDots(dots)}
      ${plotSkeleton(W, H, px)}
    </div>
    <div class="plot__xlabels">${MONTHS.map((m) => `<span>${m}</span>`).join('')}</div>
  </div>`;
}

/** The loading placeholder that sits over the plot area until the series draw
    in: the real gridlines, two flat grey stand-in traces and a sheen that
    sweeps across. `aria-hidden` because the actual data is in the DOM the whole
    time — this is a visual state, so there is nothing to announce. */
function plotSkeleton(W, H, px) {
  const grid = [0, 62.5, 125, 187.5, 250].map((y) =>
    `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#e1e8ef" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('');
  /* Two gentle waves derived from the month count, so the placeholder keeps
     its shape whatever the series are — no hand-placed points to drift. */
  const wave = (phase, amp) => MONTHS
    .map((_, i) => `${px(i)},${(H / 2 + Math.sin(i / 1.7 + phase) * amp).toFixed(1)}`).join(' ');
  return `<div class="plot__skel" aria-hidden="true">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      ${grid}
      <polyline points="${wave(0, 46)}" fill="none" stroke="#dbe3ec" stroke-width="8"
        vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="${wave(2.2, 30)}" fill="none" stroke="#e8eef4" stroke-width="8"
        vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <span class="plot__sheen"></span>
  </div>`;
}

/** The period markers, as HTML rather than as SVG circles. Every plot in this
    file is a fixed viewBox drawn `preserveAspectRatio="none"`, so its x and y
    scales differ by whatever the container's aspect ratio happens to be: an SVG
    `<circle>` in that space comes out an ellipse, wider than it is tall, and
    more so the wider the chart gets. Percent-positioned spans are round at
    every width. `pts` is `[xFraction, yFraction, colour]` per marker. */
function plotDots(pts) {
  return `<div class="plot__pts" aria-hidden="true">${pts.map(([x, y, c]) =>
    `<i style="left:${(x * 100).toFixed(3)}%;top:${(y * 100).toFixed(3)}%${
      c ? `;--c:${c}` : ''}"></i>`).join('')}</div>`;
}

/** Single-series index chart used by the signal detail and add-alert preview.
    `fmt` formats the y-axis labels — index values print as they are, prices need
    their decimals kept, so `2` doesn't sit above `1.9`.

    Gridlines both ways, so a value can be read back to its month as well as to
    its tick, and the same load-in as the multi-series chart: the axes and the
    grid are there from the first paint, a shimmer stands in for the data, then
    the trace draws itself on left to right. */
function indexChart(values, yTicks, yTitle, fmt = (t) => String(t), opts = {}) {
  const W = 1200, H = 250, X0 = 50, STEP = 100;
  const px = (i) => X0 + i * STEP;
  const max = yTicks[0], min = yTicks[yTicks.length - 1];
  const sy = (v) => (max - v) / (max - min) * H;
  const pts = values.map((v, i) => `${px(i)},${sy(v).toFixed(1)}`).join(' ');
  const grid = yTicks.map((t) => `<line x1="0" y1="${sy(t)}" x2="${W}" y2="${sy(t)}"
      stroke="#e1e8ef" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')
    + values.map((_, i) => `<line x1="${px(i)}" y1="0" x2="${px(i)}" y2="${H}"
        stroke="#e1e8ef" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('');
  /* `ref` is a value to read the series against — a bid, on the chart of what
     the line has historically been awarded at. Dashed and in the warning
     colour, because a reference is not a series: there is no data along it. */
  const ref = opts.ref == null ? '' : `<line class="plot__ref" x1="0" y1="${sy(opts.ref)}"
    x2="${W}" y2="${sy(opts.ref)}" stroke="${DASH_REF}" stroke-width="2"
    stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>`;
  /* `peerValues` draws a second trend alongside the signal's own — the
     community (or peer) average, dashed and teal so it reads as a trend
     worth following rather than a muted backdrop to the blue one. Unlike
     `ref` it is a real series, with a point per month, not a flat
     benchmark. */
  const peerPts = opts.peerValues
    ? opts.peerValues.map((v, i) => `${px(i)},${sy(v).toFixed(1)}`).join(' ') : '';
  const peer = opts.peerValues ? `<g class="plot__lines"><polyline points="${peerPts}"
      fill="none" stroke="${DASH_TEAL}" stroke-width="2" stroke-dasharray="7 5"
      vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></g>`
    : '';
  return `<div class="plot plot--load">
    <div class="plot__ytitle">${esc(yTitle)}</div>
    <div class="plot__ylabels" aria-hidden="true">
      ${yTicks.map((t) => `<span style="top:${sy(t) / H * 100}%">${esc(fmt(t))}</span>`).join('')}
    </div>
    <div class="plot__svgwrap">
      <svg class="plot__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img"
        aria-label="${esc(yTitle)} over the last year${opts.peerValues ? `, against ${esc(opts.peerLabel || 'the peer average')}` : ''}">
        ${grid}
        ${ref}
        ${peer}
        <g class="plot__lines"><polyline points="${pts}" fill="none" stroke="#0059d6"
          stroke-width="2" vector-effect="non-scaling-stroke"
          stroke-linejoin="round" stroke-linecap="round"/></g>
      </svg>
      ${plotDots(values.map((v, i) => [px(i) / W, sy(v) / H]))}
      ${opts.peerValues ? plotDots(opts.peerValues.map((v, i) => [px(i) / W, sy(v) / H, DASH_TEAL])) : ''}
      ${plotSkeleton(W, H, px)}
    </div>
    <div class="plot__xlabels">${MONTHS.map((m) => `<span>${m}</span>`).join('')}</div>
    ${opts.peerValues ? dashLegend([[opts.ownLabel || 'Your Trend', '#0059d6', 'line'],
      [opts.peerLabel || 'Peer Average', DASH_TEAL, 'line']]) : ''}
  </div>`;
}

/* ===========================================================================
   Analytics dashboard charts (207:26864)
   ---------------------------------------------------------------------------
   The CFO Dashboard's tiles: a big single figure, a combo of bars against a
   line on two axes, a grouped bar pair, and a Pareto (descending bars with a
   cumulative % curve). All four are the same shape underneath — a plot area in
   a fixed viewBox with `preserveAspectRatio="none"`, value labels positioned in
   percentages outside it — which is what `.plot` already does for the line
   charts, so they reuse its grid, its y-label mechanic and its load-in.

   Bars are `<rect>`s sized from the data rather than drawn paths, so the
   numbers and the picture cannot disagree.
   ======================================================================== */

/* The reference's two-colour scheme, sampled from the exported frames rather
   than guessed: the light blue is the measure being examined, the grey is
   whatever it is being compared against. The `%`-axis line is the darker
   brand blue so it separates from its own bars. */
const DASH_BLUE = '#6eb6e3';
const DASH_LINE = '#3870c7';
const DASH_GREY = '#a3a8a8';
/* The community peer line on `indexChart` — teal rather than grey, so it reads
   as a second trend worth following rather than a muted backdrop to the blue
   one. */
const DASH_TEAL = '#26A69A';
/* A value the series is being read against rather than a series of its own — a
   benchmark, a target, a bid. Warning amber and dashed, so it cannot be taken
   for data. */
const DASH_REF = 'var(--status-warning-bold)';

/** A dashboard tile. `wide` spans both columns of the grid; `action` is markup
    under the title, for a tile that has something to say about itself beyond
    its own note. */
function dashTile(title, body, opts = {}) {
  return `<article class="dash-tile${opts.wide ? ' dash-tile--wide' : ''}">
    <div class="dash-tile__head"><h4>${esc(title)}</h4>
      ${opts.note ? `<span class="muted">${esc(opts.note)}</span>` : ''}
      ${opts.action || ''}
    </div>
    ${mi('language', 'mi--sm dash-tile__glyph')}
    ${body}
  </article>`;
}

/** Category axis labels, shortened. A Pareto's x-axis carries account and
    commodity names in full, which at thirteen of them would each be longer than
    the space between two bars — the reference truncates them with an ellipsis
    for exactly this reason. The full name stays in the `title`. */
const dashAxisLabel = (s) => (s.length > 20 ? `${s.slice(0, 19).trimEnd()}…` : s);

/** The single-figure tiles down the left of the reference: a coloured label
    over one large number. Not `metricTile` — these have no peer average, no
    delta pill and no sparkline, and the number is the whole tile. */
function dashFigure(label, value, opts = {}) {
  return `<article class="dash-fig${opts.tone ? ` dash-fig--${opts.tone}` : ''}">
    ${mi('language', 'mi--sm dash-tile__glyph')}
    <span class="dash-fig__label">${esc(label)}</span>
    <b>${esc(value)}</b>
    ${opts.sub ? `<span class="dash-fig__sub">${esc(opts.sub)}</span>` : ''}
  </article>`;
}

/** A legend row under a chart — a swatch per series, dot for a line, block for
    bars, matching how each one is drawn. */
function dashLegend(items) {
  return `<ul class="dash-legend">${items.map(([label, color, kind]) => `<li>
    <i class="dash-legend__${kind === 'line' ? 'line' : 'dot'}"
      style="--c:${color}"></i>${esc(label)}</li>`).join('')}</ul>`;
}

/** Shared plot chrome: y ticks down the left, optional right-hand axis, x
    labels underneath, and the skeleton + `.plot--load` so a dashboard chart
    loads in exactly like the line charts elsewhere. `svg` is the plot content
    in a 0 0 W H user space. */
function dashPlot(o) {
  const H = 250;
  const yTicks = o.yTicks.map(([v, label]) =>
    `<span style="top:${(1 - v) * 100}%">${esc(label)}</span>`).join('');
  const rTicks = (o.rTicks || []).map(([v, label]) =>
    `<span style="top:${(1 - v) * 100}%">${esc(label)}</span>`).join('');
  return `<div class="plot plot--load dash-plot${o.rTitle ? ' dash-plot--dual' : ''}">
    <div class="plot__ytitle">${esc(o.yTitle)}</div>
    <div class="plot__ylabels" aria-hidden="true">${yTicks}</div>
    <div class="plot__svgwrap">
      <svg class="plot__svg" viewBox="0 0 ${o.W} ${H}" preserveAspectRatio="none"
        role="img" aria-label="${esc(o.label)}">
        ${[0, 0.25, 0.5, 0.75, 1].map((f) => `<line x1="0" y1="${f * H}" x2="${o.W}"
          y2="${f * H}" stroke="#e1e8ef" stroke-width="1"
          vector-effect="non-scaling-stroke"/>`).join('')}
        ${o.svg}
      </svg>
      ${o.pts ? plotDots(o.pts) : ''}
      ${plotSkeleton(o.W, H, (i) => (i + 0.5) / MONTHS.length * o.W)}
    </div>
    ${o.rTitle ? `<div class="plot__rlabels" aria-hidden="true">${rTicks}</div>
      <div class="plot__rtitle">${esc(o.rTitle)}</div>` : ''}
    <div class="plot__xlabels${o.tilt ? ' plot__xlabels--tilt' : ''}"
      >${o.xLabels.map((l) => `<span title="${esc(l)}">${o.tilt
        ? `<i>${esc(dashAxisLabel(l))}</i>` : esc(l)}</span>`).join('')}</div>
    ${o.xTitle ? `<div class="plot__xtitle">${esc(o.xTitle)}</div>` : ''}
  </div>`;
}

/** Bars against a line on two independent axes — the reference's Quarterly
    Spending Trends. `bars` and `line` are already normalised to 0–1 against
    their own axis, which is what having two axes means: each series is scaled
    by its own maximum, so neither flattens the other. */
function dashComboChart(o) {
  const W = 1000, H = 250, n = o.bars.length, step = W / n;
  const bw = step * 0.42;
  const bars = o.bars.map((v, i) => `<rect class="dash-bar" x="${(i * step + (step - bw) / 2).toFixed(1)}"
    y="${((1 - v) * H).toFixed(1)}" width="${bw.toFixed(1)}" height="${(v * H).toFixed(1)}"
    fill="${DASH_BLUE}" style="--bar-i:${i}"/>`).join('');
  const pts = o.line.map((v, i) => `${(i * step + step / 2).toFixed(1)},${((1 - v) * H).toFixed(1)}`);
  const svg = `<g class="dash-bars">${bars}</g>
    <g class="plot__lines"><polyline points="${pts.join(' ')}" fill="none"
      stroke="${DASH_LINE}" stroke-width="2" vector-effect="non-scaling-stroke"
      stroke-linejoin="round" stroke-linecap="round"/></g>`;
  return dashPlot({ ...o, W, svg,
    pts: o.line.map((v, i) => [(i * step + step / 2) / W, 1 - v, DASH_LINE]) });
}

/** Two bars per category — the reference's YoY comparison, where the current
    period is a thin blue bar beside a tall grey one for the year before, each
    labelled with its own value because the two axes differ by orders of
    magnitude and the eye cannot read the small one off the tall one's scale. */
function dashGroupedChart(o) {
  const W = 1000, H = 250, n = o.groups.length, step = W / n;
  const bw = step * 0.2;
  const bars = o.groups.map(([, a, b, aLabel, bLabel], i) => {
    const x0 = i * step + step / 2 - bw - 4;
    return `<rect class="dash-bar" x="${x0.toFixed(1)}" y="${((1 - a) * H).toFixed(1)}"
        width="${bw.toFixed(1)}" height="${Math.max(a * H, 1.5).toFixed(1)}" fill="${DASH_BLUE}"
        style="--bar-i:${i * 2}"/>
      <rect class="dash-bar" x="${(x0 + bw + 8).toFixed(1)}" y="${((1 - b) * H).toFixed(1)}"
        width="${bw.toFixed(1)}" height="${(b * H).toFixed(1)}" fill="${DASH_GREY}"
        style="--bar-i:${i * 2 + 1}"/>
      <text class="dash-vlabel dash-vlabel--blue" x="${(x0 + bw / 2).toFixed(1)}"
        y="${Math.min((1 - a) * H - 6, H - 6).toFixed(1)}">${esc(aLabel)}</text>
      <text class="dash-vlabel" x="${(x0 + bw * 1.5 + 8).toFixed(1)}"
        y="${((1 - b) * H - 6).toFixed(1)}">${esc(bLabel)}</text>`;
  }).join('');
  return dashPlot({ ...o, W, svg: `<g class="dash-bars">${bars}</g>` });
}

/** One bar per category, each labelled with its own value — the shape the
    supplier comparisons in the bid analysis take. `bars` is `[label, value,
    valueLabel]`, `yMax` is the axis top so the bars are drawn against the ticks
    rather than against the tallest of themselves, and `ref` draws one value
    across the plot for the bars to be read against (the benchmark the bids are
    answering, the saving the index says is there).

    `barAct` makes each bar a way into whatever it is a picture of, dispatched
    with the bar's own label as the argument — a chart of four published
    opportunities is also the list of them. `barHint(label)` is what that press
    does, for the title and the accessible name. */
function dashBarChart(o) {
  const W = 1000, H = 250, n = o.bars.length, step = W / n;
  const bw = Math.min(step * 0.44, 84);
  const y = (v) => (1 - v / o.yMax) * H;
  const bars = o.bars.map(([name, v, label], i) => {
    const x0 = i * step + (step - bw) / 2;
    const bar = `<rect class="dash-bar" x="${x0.toFixed(1)}" y="${y(v).toFixed(1)}"
        width="${bw.toFixed(1)}" height="${Math.max(H - y(v), 2).toFixed(1)}"
        fill="${DASH_BLUE}" style="--bar-i:${i}"/>
      <text class="dash-vlabel dash-vlabel--blue" x="${(x0 + bw / 2).toFixed(1)}"
        y="${Math.max(y(v) - 7, 12).toFixed(1)}">${esc(label)}</text>`;
    if (!o.barAct) return bar;
    /* The target is the bar's whole column, not the drawn rectangle. LATAM's
       41% is a third of the height of a tall one, and the reader is pointing at
       the region rather than at the blue above its name — so the transparent
       rect takes the press and the bar is what lights up under it. */
    const hint = o.barHint ? o.barHint(name) : name;
    return `<g class="dash-hit" data-act="${o.barAct}" data-arg="${esc(name)}"
        tabindex="0" role="button" aria-label="${esc(hint)}">
        <title>${esc(hint)}</title>
        <rect x="${(i * step).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}"
          fill="transparent"/>
        ${bar}
      </g>`;
  }).join('');
  const ref = o.ref == null ? '' : `<line class="plot__ref" x1="0" y1="${y(o.ref).toFixed(1)}"
    x2="${W}" y2="${y(o.ref).toFixed(1)}" stroke="${DASH_REF}" stroke-width="2"
    stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>`;
  return dashPlot({ ...o, W, svg: `<g class="dash-bars">${bars}</g>${ref}`,
    xLabels: o.bars.map(([label]) => label) });
}

/** Pareto: descending bars with the cumulative share as a line on the right
    axis — the reference's Spend in Top Accounts and Top Commodity of Spend.
    The cumulative curve is computed from the bars rather than authored, so the
    80% crossing is wherever the data actually puts it. */
function dashParetoChart(o) {
  const W = 1000, H = 250, n = o.bars.length, step = W / n;
  const bw = Math.min(step * 0.62, 26);
  const total = o.bars.reduce((a, b) => a + b, 0);
  let run = 0;
  const cum = o.bars.map((v) => { run += v; return run / total; });
  /* Against the axis's own top tick, not against the tallest bar — scaling to
     the data would draw the largest account at 100% of the plot height and so
     label it with whatever the top tick says, which is a different number. */
  const bars = o.bars.map((v, i) => `<rect class="dash-bar" x="${(i * step + (step - bw) / 2).toFixed(1)}"
    y="${((1 - v / o.yMax) * H).toFixed(1)}" width="${bw.toFixed(1)}"
    height="${Math.max(v / o.yMax * H, 2).toFixed(1)}" fill="${DASH_BLUE}"
    style="--bar-i:${i}"/>`).join('');
  const pts = cum.map((c, i) => `${(i * step + step / 2).toFixed(1)},${((1 - c) * H).toFixed(1)}`);
  const svg = `<g class="dash-bars">${bars}</g>
    <g class="plot__lines"><polyline points="${pts.join(' ')}" fill="none" stroke="${DASH_LINE}"
      stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g>`;
  return dashPlot({ ...o, W, svg,
    pts: cum.map((c, i) => [(i * step + step / 2) / W, 1 - c, DASH_LINE]) });
}

/* ===========================================================================
   3. SCREENS  (full-page NAVIGATE destinations)
   ======================================================================== */

const SCREENS = {};

/* --- Category Strategy (the strategy app the two strategy actions open) ----
   Signal 1's Update Supplier Strategy and signal 2's Update Category Strategy
   open a strategy record in a new tab. It is a different product from Spend
   Pulse, so the page is `bare`: no Spend Pulse top bar or menu, only the
   strategy app's own sidebar and header, recreated from screenshots of the two
   records. The photos and the Coupa mark are cut from those screenshots
   (assets/category-strategy/). */
const CS_CATEGORIES_3M = [
  ['CALIBRATORS', 'E2.1'], ['CHARTS', 'I1.2'], ['CLAMPS', 'F3.1'], ['DISC', 'I1.4'],
  ['FANS / BLOWERS / AHU', 'H1.2'], ['FILTER MEDIA AND COMPONENTS', 'F1.1'], ['FILTERS', 'F1.2'],
  ['GASKETS/ SEALS/ BUSHINGS', 'I1.5'], ['GUAGES', 'F2.3'], ['HEATERS / HEAT EXCHANGERS', 'H1.3'],
  ['HOSES/TUBING', 'F2.4'], ['O-RING', 'I1.13'], ['PPE / SAFETY', 'E3.2'], ['PUMPS', 'H1.4'],
  ['SANDING / ABRASIVES', 'I1.6'], ['TAPES / ADHESIVES', 'I1.7'], ['VALVES', 'F3.2'],
  ['WIPES / ABSORBENTS', 'I1.8'],
];
const CS_RECORDS = {
  'category-strategy-3m': {
    name: '3M - CCS Gold', code: '94782271',
    tabs: ['Info', 'Strategy', 'Initiatives'],
    owner: { photo: true },
    info: [['Strategy lead', { person: 'John Thong', photo: 'john-thong.png' }]],
    suppliers: [['Supplier', '3M']],
    categories: CS_CATEGORIES_3M,
    locations: [['Canada', 'CAN'], ['USA', 'US']],
    validFrom: '10/28/2026',
    gates: [3, 0, 0, 0],
  },
  'category-strategy-mro': {
    name: 'ISM Houston MRO DEMO - North America DEMO', code: '88827707',
    tabs: ['Info', 'Strategy', 'Initiatives', 'Stakeholder Alignment'],
    owner: { photo: false }, more: true,
    info: [['Strategy type', 'Product'], ['Standard category taxonomy', '-'],
      ['Strategy lead', { person: 'Kyle Dowling', initials: 'KD' }]],
    categories: [['MRO DEMO', 'MRO1']],
    locations: [['North America DEMO', '1-NA DEMO']],
    validFrom: '10/28/2026',
    gates: [3, 0, 0, 0],
  },
};

/** The strategy app's sidebar: its mark, the UAT environment band and the
    module icons, the list (strategies) lit. */
function csSidebar() {
  const icons = ['format_list_bulleted', 'local_shipping', 'payments', 'assignment',
    'leaderboard', 'plagiarism', 'diversity_3', 'settings', 'power_settings_new'];
  return `<aside class="cs-side">
    <div class="cs-side__mark"><img src="assets/category-strategy/coupa-flower.png" alt="Coupa"></div>
    <div class="cs-side__env">UAT</div>
    <nav class="cs-side__icons" aria-label="Category Strategy">${icons.map((n, i) =>
    `<button class="cs-side__btn${i === 0 ? ' is-on' : ''}" data-act="noop" aria-label="${n.replace(/_/g, ' ')}"
      >${mi(n, 'cs-ico')}</button>`).join('')}</nav>
  </aside>`;
}

/** A dropdown as the strategy app draws it: a rounded box with a chevron. */
const csSelect = (html) => `<button class="cs-select" data-act="noop">${html}
  ${mi('keyboard_arrow_down', 'cs-select__chev')}</button>`;

function csPerson(p) {
  return `<span class="cs-person">${p.photo
    ? `<img class="cs-person__photo" src="assets/category-strategy/${p.photo}" alt="">`
    : `<span class="cs-initials">${esc(p.initials)}</span>`}<b>${esc(p.person)}</b></span>`;
}

/** A list card (Categories, Locations): count, title, search, and the rows. */
function csListCard(title, rows, boldCode) {
  return `<section class="cs-card cs-card--list">
    <header class="cs-card__head"><span class="cs-count">${rows.length}</span><h2>${esc(title)}</h2></header>
    <div class="cs-card__body">
      <label class="cs-search">${mi('search', 'cs-search__ico')}<input type="search" placeholder="Search"
        aria-label="Search ${esc(title)}"></label>
      <ul class="cs-list${boldCode ? ' cs-list--code' : ''}">${rows.map(([n, c]) =>
    `<li><span>${esc(n)}</span><span>${esc(c)}</span></li>`).join('')}</ul>
    </div>
  </section>`;
}

function csPage(id) {
  const r = CS_RECORDS[id];
  const gate = (icon, cls, label, n) => `<div class="cs-gate">
    <span class="cs-gate__label">${mi(icon, `cs-gate__ico ${cls}`)}${label}</span>
    <b>${n}/${r.gates.reduce((a, b) => a + b, 0)}</b></div>`;
  return `<div class="cs-app">
    ${csSidebar()}
    <div class="cs-main">
      <header class="cs-top">
        <button class="cs-sq" data-act="noop" aria-label="Back">${mi('arrow_back')}</button>
        <div class="cs-top__title"><h1>${esc(r.name)}</h1><span>CODE: ${esc(r.code)}</span></div>
        <button class="cs-sq" data-act="noop" aria-label="Rename">${mi('edit')}</button>
        <span class="cs-spacer"></span>
        <span class="cs-top__org">CCS Gold</span>
        <span class="cs-top__rule"></span>
        <button class="cs-sq cs-sq--round" data-act="noop" aria-label="Download">${mi('download')}</button>
        <button class="cs-sq cs-sq--round" data-act="noop" aria-label="Help">${mi('help')}</button>
        <img class="cs-top__me" src="assets/category-strategy/user.png" alt="John Thong">
      </header>
      <div class="cs-tabs">
        <div class="cs-tabs__row" role="tablist">${r.tabs.map((t, i) =>
    `<button role="tab" class="${i === 0 ? 'is-on' : ''}" aria-selected="${i === 0}" data-act="noop"
      >${esc(t)}</button>`).join('')}</div>
        <span class="cs-initials cs-initials--chip">${r.owner.photo
    ? '<img src="assets/category-strategy/kd-photo.png" alt="">' : ''}KD</span>
        <button class="cs-primary" data-act="noop">Guided Strategy Creation ${mi('chevron_right')}</button>
      </div>
      <div class="cs-content">
        <div class="cs-grid">
          <section class="cs-card cs-card--info">
            <header class="cs-card__head"><h2>Strategy Information</h2><span class="cs-spacer"></span>
              ${csSelect('<i class="cs-dot"></i>Active')}
              <button class="cs-btn" data-act="noop">${mi('edit')}Edit strategy details</button>
              ${r.more ? `<button class="cs-btn cs-btn--icon" data-act="noop" aria-label="More">${mi('more_vert')}</button>` : ''}
            </header>
            <div class="cs-card__body cs-info${r.suppliers ? ' cs-info--suppliers' : ''}">
              ${r.info.map(([k, v]) => `<div class="cs-row"><span>${esc(k)}</span>${typeof v === 'string'
    ? `<b>${esc(v)}</b>` : csPerson(v)}</div>`).join('')}
              ${r.suppliers ? `<hr class="cs-rule">
              <table class="cs-table"><thead><tr><th>Supplier type</th><th>Supplier</th>
                <th>VAT Num...</th><th>DUNS Nu...</th></tr></thead>
                <tbody>${r.suppliers.map(([t, n]) => `<tr><td><span class="cs-pill">${esc(t)}</span></td>
                  <td><button class="cs-pill cs-pill--link" data-act="noop">${mi('open_in_new')}${esc(n)}</button></td>
                  <td></td><td></td></tr>`).join('')}</tbody></table>` : ''}
              <div class="cs-row cs-row--path"><span>Highway path</span>${csSelect('Full-track')}</div>
            </div>
          </section>
          ${csListCard('Categories', r.categories)}
          ${csListCard('Locations', r.locations, true)}
        </div>
        <section class="cs-card cs-cycle">
          <header class="cs-card__head"><h2>Strategy Cycle</h2><span class="cs-spacer"></span>
            <button class="cs-primary" data-act="noop">New strategy cycle ${mi('add')}</button></header>
          <div class="cs-card__body cs-cycle__body">
            <div class="cs-cycle__dates">
              <div class="cs-row"><span>Strategy valid from:</span>
                <span class="cs-date">${mi('calendar_today')}${esc(r.validFrom)}</span></div>
              <div class="cs-row"><span>Planned strategy update:</span>
                <span class="cs-date">${mi('calendar_today')}MM/DD/YYYY</span></div>
            </div>
            <div class="cs-cycle__gates">
              <h3>Stage gates <span class="cs-count cs-count--blue">${r.gates.reduce((a, b) => a + b, 0)}</span></h3>
              <div class="cs-gates">
                ${gate('description', '', 'Validation not requested', r.gates[0])}
                ${gate('schedule', 'cs-ico--amber', 'Pending validation', r.gates[1])}
                ${gate('check_circle', 'cs-ico--green', 'Validated', r.gates[2])}
                ${gate('do_not_disturb_on', 'cs-ico--red', 'Not validated', r.gates[3])}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>`;
}

/* --- Supplier Health (Coupa Suppliers, opened from signal 2) -------------
   Review Supplier Health on Supplier Health Level Changed opens the
   supplier's Supplier Health page in a new tab. It is Coupa's own Suppliers
   area rather than Spend Pulse, so the screen is `bare` and draws that
   product's header, menu (Suppliers lit) and Suppliers sub-menu, recreated
   from a screenshot of Jack-of-all-Trades. The gauge is drawn from its arcs
   like the other charts here; nothing on the page acts. */
const SH_NAV = ['Requests', 'Orders', 'Invoices', 'Spend Pulse', 'Inventory', 'Sourcing',
  'Bill of Materials', 'Suppliers', 'Items', 'Reports', 'Community', 'Setup'];
const SH_SUBNAV = ['Suppliers', 'Risk Aware', 'Performance', 'Supplier Sites', 'Contracts',
  'Catalogs', 'Supplier Portal Directory', 'Insights'];
const SH_RISK = [['Community Score', '1100'], ['Financial Score', '1100'], ['Judicial Score', '1100'],
  ['News Sentiment', '-11'], ['Spend Guard Risk', '1100'], ['ESG Risk', '1100']];

/** The Supplier Health gauge: three bands (risky, trusted, best in class),
    the supplier's band raised and lit, the needle on its score. Angles run
    from 180 (left) to 0 (right). */
function shGauge() {
  const cx = 135, cy = 136, ri = 69;
  const pt = (r, a) => `${(cx + r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(cy - r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
  const band = (a1, a2, ro, fill) => `<path fill="${fill}" d="M ${pt(ro, a1)} A ${ro} ${ro} 0 0 1 ${pt(ro, a2)}
    L ${pt(ri, a2)} A ${ri} ${ri} 0 0 0 ${pt(ri, a1)} Z"/>`;
  return `<svg class="sh-gauge" width="270" height="140" viewBox="0 0 270 140" role="img"
    aria-label="Supplier Health: Trusted supplier">
    ${band(180, 135.5, 122, '#ffc0b7')}${band(134.5, 45.5, 131, '#2b99d5')}${band(44.5, 0, 122, '#cce6c9')}
    <line x1="${cx}" y1="7" x2="${cx}" y2="54" stroke="#1e2a33" stroke-width="1.5"/>
    <circle cx="${cx}" cy="54" r="4.5" fill="#1e2a33"/>
  </svg>`;
}

SCREENS['supplier-health-jack'] = {
  nav: 'Suppliers', bare: true,
  render: () => `<div class="sh">
    <header class="sh-top">
      <label class="sh-search"><input type="search" placeholder="What do you need?" aria-label="What do you need?">
        ${mi('search', 'sh-search__ico')}</label>
      <span class="spacer"></span>
      <span class="sh-avatar">CS</span>
      <button class="sh-circle" data-act="noop" aria-label="Notifications">${mi('notifications')}</button>
      <button class="sh-circle" data-act="noop" aria-label="Cart">${mi('shopping_cart')}<i class="sh-badge"></i></button>
      <button class="sh-circle" data-act="noop" aria-label="Help">${mi('question_mark')}</button>
    </header>
    <nav class="sh-nav" aria-label="Primary">
      <button class="sh-nav__home" data-act="noop" aria-label="Home">${mi('home')}</button>
      ${SH_NAV.map((n) => `<button class="${n === 'Suppliers' ? 'is-on' : ''}" data-act="noop">${esc(n)}</button>`).join('')}
    </nav>
    <nav class="sh-subnav" aria-label="Suppliers">${SH_SUBNAV.map((n) => `<button data-act="noop">${esc(n)}</button>`).join('')}</nav>
    <main class="sh-page">
      <h1 class="sh-title">Jack-of-all-Trades</h1>
      <div class="sh-body">
        <div class="sh-tabs">
          <button data-act="noop" aria-label="Supplier information">${mi('contact_page')}</button>
          <button data-act="noop" aria-label="Spend">${mi('money_bag')}</button>
          <button class="is-on" data-act="noop" aria-label="Supplier Health" aria-current="page">${mi('psychology')}</button>
        </div>
        <div class="sh-main">
          <h2 class="sh-h">Supplier Health</h2>
          <div class="sh-health">
            <a class="sh-link sh-link--level" data-act="noop">Trusted supplier</a>
            <a class="sh-link sh-link--learn" data-act="noop">Learn More</a>
            <a class="sh-link sh-link--flag" data-act="noop">Something Looks Wrong? Flag this Supplier</a>
            ${shGauge()}
            <span class="sh-trophy">${mi('emoji_events')}</span>
          </div>
          <div class="sh-cols">
            <div><h3>Supplier Risk Score</h3><p>No risk data is available.</p></div>
            <div><h3>Invoicing</h3>
              <p>Your Disputes: <b class="sh-ok">0%</b> <span class="sh-mute">( 0% Community )</span><br>
              Your Overages: <b class="sh-ok">0%</b> <span class="sh-mute">( 0% Community )</span></p></div>
            <div><h3>Supplier Performance</h3><p>No performance data is available for this supplier.</p></div>
          </div>
          <div class="sh-cards">
            <button class="sh-card is-on" data-act="noop"><b>Supplier Risk</b><span>0 Prescriptions</span></button>
            <button class="sh-card" data-act="noop"><b>Supplier Performance</b><span>0 Prescriptions</span></button>
          </div>
          <span class="sh-chev">${mi('keyboard_arrow_down')}</span>
          <h2 class="sh-h sh-h--risk">Supplier Risk Score</h2>
          <table class="sh-risk">
            <thead><tr><th colspan="3">Risk Criteria</th><th>Rating Status: Not Available</th></tr></thead>
            <tbody>
              ${SH_RISK.map(([n, v]) => `<tr><td><span class="sh-crit">${esc(n)}<i class="sh-info">i</i></span></td>
                <td><em>Higher is better</em></td><td><span class="sh-bar"></span><span class="sh-val">${esc(v)}</span></td>
                <td><a class="sh-link" data-act="noop">N/A</a></td></tr>`).join('')}
              <tr><td><span class="sh-crit">Screening Lists<i class="sh-info">i</i></span></td><td></td>
                <td><span class="sh-bar"></span></td><td><a class="sh-link" data-act="noop">Not found on screening lists</a></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <section class="sh-sec">
        <h2 class="sh-h">Prescriptions</h2>
        <p class="sh-note">No prescriptions available, please check back soon.</p>
      </section>
      <section class="sh-sec">
        <h2 class="sh-h">Supplier Significance</h2>
        <div class="sh-sig-bar"><p class="sh-note">Click and drag in the plot area to zoom in.</p>
          <label class="sh-view"><b>View</b><select aria-label="View"><option>Invoices</option><option>Purchase Orders</option></select></label></div>
        <div class="sh-chart"><span class="sh-chart__title">Supplier Significance</span>
          <span class="sh-chart__y">Amount ()</span><div class="sh-chart__plot"></div></div>
      </section>
    </main>
    <button class="sh-navi" data-act="noop" aria-label="Navi"><span class="sh-navi__mark"></span></button>
  </div>`,
  onEnter: () => { document.title = 'Jack-of-all-Trades | Supplier Health'; },
};

/* The IT Hardware strategies signal 1 opens: the MRO DEMO record's layout,
   headed with the strategy that was opened and its category and region. */
OCCS_STRATEGIES.forEach(([name, route, code]) => {
  CS_RECORDS[route] = {
    ...CS_RECORDS['category-strategy-mro'], name: `${name} - North America`, code,
    categories: [['IT HARDWARE', 'IT1']], locations: [['North America', '1-NA']],
  };
});

/* --- Notifications and the Inbox (R48 Notifications story) ---------------
   The header bell opens Coupa's notifications panel; "33 more in your Inbox"
   opens Activity on More › Inbox, where Spend Pulse's new alert email is the
   most recent message. The panel, Activity, the inbox and the classic email
   page are recreated from product screenshots; the Spend Pulse email itself
   is Figma 231:3434, with a toggle at the bottom to see it as received in
   Gmail (the frame it was designed in). */
const INBOX = [
  { id: 'spend-pulse-alert', subject: 'Spend Pulse Alert: New Signals Detected', received: '11/20/2026',
    status: 'None', kind: 'spend-pulse' },
  { id: 'req-2864', subject: 'To Do: Requisition #2864 requires action', received: '11/18/2026',
    status: 'Pending Approval', kind: 'req', num: '2864', from: 'Ankur Patil' },
  { id: 'req-2520', subject: 'To Do: Requisition #2520 requires action', received: '11/18/2026',
    status: 'Pending Buyer Action', kind: 'req', num: '2520', from: 'Felipe Fernandez' },
  { id: 'po-1400012479855', subject: 'Purchase Order #1400012479855 has been placed on buyer hold',
    received: '11/18/2026', status: 'Issued', kind: 'po', num: '1400012479855', from: 'Bhavesh Oswal',
    supplier: 'Amazone3', total: '295,000.00 USD' },
  { id: 'po-1400012479854', subject: 'Purchase Order #1400012479854 has been placed on buyer hold',
    received: '11/18/2026', status: 'Issued', kind: 'po', num: '1400012479854', from: 'Bhavesh Oswal',
    supplier: 'Amazone3', total: '100,000.00 USD' },
  { id: 'po-1400012479853', subject: 'Purchase Order #1400012479853 has been placed on buyer hold',
    received: '11/17/2026', status: 'Issued', kind: 'po', num: '1400012479853', from: 'Bhavesh Oswal',
    supplier: 'Amazone3', total: '50 JPY' },
  { id: 'exchange-rates', subject: 'Unable to Get Exchange Rates', received: '11/16/2026', status: 'None', kind: 'note' },
  { id: 'sso-certs', subject: 'Single-Sign-On certificates expiring soon', received: '11/13/2026', status: 'None', kind: 'note' },
  { id: 'po-1400012479839', subject: 'Purchase Order #1400012479839 has been placed on buyer hold',
    received: '11/09/2026', status: 'Issued', kind: 'po', num: '1400012479839', from: 'Bhavesh Oswal',
    supplier: 'Amazone3', total: '12,500.00 USD' },
  { id: 'req-2378', subject: 'To Do: Requisition #2378 requires action', received: '11/09/2026',
    status: 'Received', kind: 'req', num: '2378', from: 'Felipe Fernandez' },
  { id: 'punchout', subject: 'Punchout failed', received: '11/09/2026', status: 'None', kind: 'note' },
  { id: 'cxml', subject: 'cXML Failure (Connection to supplier failed)', received: '11/05/2026', status: 'None', kind: 'note' },
  { id: 'req-2827', subject: 'To Do: Requisition #2827 requires action', received: '11/05/2026',
    status: 'Ordered', kind: 'req', num: '2827', from: 'Ankur Patil' },
];
const inboxById = (id) => INBOX.find((m) => m.id === id);
let inboxOpen = 'spend-pulse-alert';   // the message the email page shows
let inboxHidden = new Set();           // notifications hidden from the bell panel
let inboxChecked = new Set();          // rows ticked in the inbox
let actMoreOpen = false;               // Activity's More menu

/* --- the bell's notifications panel -------------------------------------- */
const NOTIFS = [
  /* Spend Pulse's alert email leads, as the newest. */
  { id: 'spend-pulse-alert', title: 'Spend Pulse Alert: New Signals Detected',
    lines: ['New Spend Pulse signals have been detected in the last 24 hours that require your attention.',
      ['New signals', '38'], ['Across', '3 Products']] },
  { id: 'req-2520', title: 'Req #2520 requires action',
    lines: ['To Do: Requisition #2520 requires action', ['Requested By', 'Felipe Fernandez']] },
  { id: 'po-1400012479855', title: 'PO #1400012479855 is on hold',
    lines: ['Purchase Order #1400012479855 has been placed on buyer hold',
      ['Requested by', 'Bhavesh Oswal'], ['Supplier', 'Amazone3'], ['Total', '295,000.00 USD']] },
  { id: 'po-1400012479854', title: 'PO #1400012479854 is on hold',
    lines: ['Purchase Order #1400012479854 has been placed on buyer hold',
      ['Requested by', 'Bhavesh Oswal'], ['Supplier', 'Amazone3'], ['Total', '100,000.00 USD']] },
];

function notifPanelHTML() {
  const items = NOTIFS.filter((n) => !inboxHidden.has(n.id));
  return `<div class="notif__head"><label class="notif__view">View
      <select aria-label="View"><option>All</option><option>To Do</option><option>Notifications</option></select></label>
    <span class="spacer"></span>
    <button class="notif__more" data-act="inbox-open">33 more in your Inbox</button></div>
    ${items.map((n) => `<div class="notif__item">
      <button class="notif__title" data-act="inbox-read" data-arg="${n.id}">${esc(n.title)}</button>
      <p class="notif__text">${n.lines.map((l) => (typeof l === 'string' ? esc(l)
    : `${esc(l[0])} <b>${esc(l[1])}</b>`)).join('<br>')}</p>
      <div class="notif__acts"><button class="notif__hide" data-act="notif-hide" data-arg="${n.id}">Hide</button>
        <span>•</span><button class="notif__review" data-act="inbox-read" data-arg="${n.id}">Review</button></div>
    </div>`).join('') || '<p class="notif__empty">No new notifications.</p>'}`;
}

function closeNotifs() {
  const el = document.getElementById('notif-panel');
  if (el) el.remove();
}
function renderNotifs() {
  const bell = document.querySelector('.top-actions [data-act="notif-toggle"]');
  let el = document.getElementById('notif-panel');
  if (!el) {
    el = document.createElement('div');
    el.id = 'notif-panel';
    el.className = 'notif';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Notifications');
    document.body.appendChild(el);
  }
  const r = bell.getBoundingClientRect();
  el.style.top = `${Math.round(r.bottom + 10)}px`;
  el.style.right = `${Math.max(12, Math.round(window.innerWidth - r.right - 60))}px`;
  el.innerHTML = notifPanelHTML();
}
/* A click outside the panel (and not on the bell) closes it. */
document.addEventListener('click', (e) => {
  if (!document.getElementById('notif-panel')) return;
  if (e.target.closest('#notif-panel') || e.target.closest('.top-actions [data-act="notif-toggle"]')) return;
  closeNotifs();
});

/* --- Activity › More › Inbox --------------------------------------------- */
const ACT_TABS = ['Requisitions', 'Orders', 'Order Changes', 'Service Sheets', 'Service Sheet Lines',
  'Travel Approvals', 'Expenses', 'Invoices', 'Receipts', 'Returns', 'Receipt Requests', 'Contracts'];
const ACT_MORE = ['Business Profile Submissions', 'Sourcing', 'Payments', 'Tasks', 'Inbox', 'Catalogs',
  'Charges', 'ASNs', 'Process Requests', 'Forms'];

SCREENS['activity-inbox'] = {
  nav: '',
  render: () => {
    const rows = INBOX;
    const any = inboxChecked.size > 0;
    return `<div class="se-legacy se-legacy--flat sup-screen act-screen">
    <div class="sup-head"><h1>Activity</h1></div>
    <div class="act-tabs-wrap">
      <div class="tabs se-tabs act-tabs" role="tablist">
        ${ACT_TABS.map((t) => `<button role="tab" aria-selected="false" data-act="noop">${esc(t)}</button>`).join('')}
        <button role="tab" aria-selected="true" class="active" data-act="act-more" aria-expanded="${actMoreOpen}">More</button>
      </div>
      ${actMoreOpen ? `<div class="act-more" role="menu">${ACT_MORE.map((m) => `<button role="menuitem"
        class="${m === 'Inbox' ? 'is-on' : ''}" data-act="${m === 'Inbox' ? 'act-more' : 'noop'}">${esc(m)}</button>`).join('')}</div>` : ''}
    </div>
    <section class="sup-list act-list">
      <div class="sup-list__head">
        <button class="opp-views__toggle" data-act="noop">${mi('menu', 'mi--sm')}<span>Views</span></button>
        <h2>All</h2>
      </div>
      <div class="sup-toolbar"><span class="spacer"></span>
        <label class="sup-find"><input type="search" placeholder="Search" aria-label="Search inbox">${mi('search', 'mi--sm')}</label>
        <button class="sup-icon" data-act="noop" aria-label="Filter">${mi('filter_alt', 'mi--sm')}</button>
        <button class="sup-icon" data-act="noop" aria-label="More actions">${mi('more_vert', 'mi--sm')}</button>
      </div>
      <div class="act-bulk">
        <button ${any ? 'data-act="inbox-delete"' : 'disabled'}>Delete</button>
        <button ${any ? 'data-act="inbox-mark-read"' : 'disabled'}>Mark as Read</button>
      </div>
      <table class="act-table">
        <thead><tr><th class="act-c-check"><input type="checkbox" data-change="inbox-check-all" aria-label="Select all"
          ${any && inboxChecked.size === rows.length ? 'checked' : ''}></th>
          <th>Subject</th><th class="act-c-date">Received</th><th class="act-c-status">Status</th></tr></thead>
        <tbody>${rows.map((m) => `<tr>
          <td class="act-c-check"><input type="checkbox" data-change="inbox-check" data-arg="${m.id}"
            aria-label="Select ${esc(m.subject)}" ${inboxChecked.has(m.id) ? 'checked' : ''}></td>
          <td><button class="act-subject" data-act="inbox-read" data-arg="${m.id}">${esc(m.subject)}</button></td>
          <td class="act-c-date">${esc(m.received)}</td>
          <td class="act-c-status">${esc(m.status)}</td></tr>`).join('')}</tbody>
      </table>
    </section>
  </div>`;
  },
};

/* --- the Spend Pulse alert email (Figma 242:17230) ------------------------ */
const SP_ALERT = {
  greeting: 'Hi Jason,', date: 'Fri, Nov 20', total: 38, products: 3,
  groups: [['Opportunity Analysis', 19], ['Inventory · Replenishment', 10], ['Suppliers · Risk Management', 9]],
  asOf: 'Totals as of Nov 20, 2026, 6:00 AM PT. Values may have changed since this email was sent.',
};

function spAlertEmailHTML() {
  const a = SP_ALERT;
  /* The footer lockup, piece by piece as the Figma brand component places it. */
  const foot = [['inset:19.46% 56.29% 22.37% 32.11%', 0], ['inset:19.81% 42.64% 22.53% 43.76%', 1],
    ['inset:19.45% 28.79% 22.29% 58.53%', 2], ['inset:19.82% 14.06% 0 72.69%', 3],
    ['inset:19.91% 0 20.8% 86.68%', 4], ['inset:0 69.83% 0.09% 0', 5]]
    .map(([pos, i]) => `<img alt="" src="assets/inbox/foot-v${i}.svg" style="position:absolute;${pos};width:auto;height:auto">`).join('');
  return `<div class="spm">
    <div class="spm__head">
      <img class="spm__logo" src="assets/inbox/email-logo.svg" alt="Coupa" width="111" height="30">
      <div class="spm__meta"><span>Spend Pulse</span><b>${esc(a.date)}</b></div>
    </div>
    <div class="spm__body">
      <hr class="spm__rule">
      <p class="spm__intro">${esc(a.greeting)}<br>New Spend Pulse signals have been detected in the last 24 hours that require your attention.</p>
      <div class="spm__glance"><b class="spm__glance-h">Today at a glance</b>
        <p class="spm__big"><b>${a.total}</b> New signals</p>
        <p class="spm__across">across <b>${a.products} Products</b></p></div>
      <div class="spm__groups">${a.groups.map(([g, n], i) => `${i ? '<hr class="spm__rule">' : ''}<div class="spm__row">
        <span>${esc(g)}</span><b class="spm__n">${n}</b></div>`).join('')}</div>
      <div class="spm__cta"><button data-act="inbox-open-sp">Open Spend Pulse</button></div>
      <hr class="spm__rule">
      <p class="spm__note">${esc(a.asOf)}</p>
    </div>
    <div class="spm__foot">
      <span class="spm__brand"><span class="spm__brand-logo">${foot}</span>
        <img class="spm__brand-div" alt="" src="assets/inbox/foot-divider.svg">
        <img class="spm__brand-tag" alt="Make Margins Multiply" src="assets/inbox/foot-tagline.svg"></span>
      <p>To change your notification preferences, go <button class="spm__here" data-act="go" data-arg="configure-preferences">here</button> and adjust your settings</p>
    </div>
  </div>`;
}

/* The classic Coupa email page: the subject, a rule, then the message. */
function inboxBodyHTML(m) {
  if (m.kind === 'spend-pulse') return `<div class="mail-sp">${spAlertEmailHTML()}</div>`;
  const detail = (rows) => `<h2 class="mail-h2">More Detail</h2><dl class="mail-detail">${rows.map(([k, v]) =>
    `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  if (m.kind === 'req') {
    const rows = m.num === '2864' ? [['Submitted By', 'Ankur Patil'], ['Requisition #', '2864'], ['Y1', ''],
      ['Test-Ne-Cf', 'None'], ['Custom Field 2', 'None'], ['カスタムフィールド13', 'None'], ['Db_req_cf', 'None'],
      ['Custom Field 8', ''], ['Custom Field 16', ''], ['Supplier Record Lookup', ''], ['Test_RITM_Field', 'None'],
      ['CR7', ''], ['Attachment Test', '<a class="mail-link">Screenshot_2026-11-10_at_7.44.05AM.png</a>'],
      ['Cristiano Approval', 'None'], ['Custom Field 14', 'No'], ['Legal Status', 'None'], ['Lookup CF', ''],
      ['Multi Select Cf', 'None'], ['Requisition Total On Submit', '10000.0']].map(([k, v]) => [k, v.startsWith('<') ? v : esc(v)])
      : [['Submitted By', esc(m.from)], ['Requisition #', esc(m.num)], ['Status', esc(m.status)]];
    return `<p>Hello,<br><b>Requisition #${esc(m.num)}</b> from <b>${esc(m.from)}</b> is missing some required information.</p>
      <div class="mail-cta"><button data-act="noop">Update Requisition</button></div>${detail(rows)}`;
  }
  if (m.kind === 'po') {
    return `<p>Hello,<br><b>Purchase Order #${esc(m.num)}</b> has been placed on buyer hold.</p>
      <div class="mail-cta"><button data-act="noop">View Order</button></div>
      ${detail([['Requested by', esc(m.from)], ['Supplier', esc(m.supplier)], ['Total', esc(m.total)]])}`;
  }
  return `<p>Hello,<br>${esc(m.subject)}.</p>`;
}

SCREENS['inbox-email'] = {
  nav: '',
  render: () => {
    const m = inboxById(inboxOpen) || INBOX[0];
    return `<div class="mail-page"><h1 class="mail-title">${esc(m.subject)}</h1><div class="mail-rule"></div>
      <div class="mail-body">${inboxBodyHTML(m)}</div></div>`;
  },
  onEnter: () => syncMailSwitch(),
};

/* --- the same email, as received in Gmail (Figma 156:1858) ---------------- */
/* Gmail's frame (Figma 156:1858): the left sidebar, the search bar and the
   right rail, around either the message list or one open message. */
const gmImg = (n) => `assets/inbox/${n}`;
function gmFrame(main) {
  const g = gmImg;
  const side = [['g-inbox.svg', 'Inbox', '1', true], ['g-starred.svg', 'Starred', '4'], ['g-snoozed.svg', 'Snoozed'],
    ['g-sent.svg', 'Sent'], ['g-drafts.svg', 'Drafts'], ['g-more.svg', 'More']];
  const labels = [['g-label-cat.svg', 'Categories'], ['g-label-team.svg', 'Team'], ['g-label-news.svg', 'News'],
    ['g-label-work.svg', 'Work'], ['g-label-personal.svg', 'Personal']];
  return `<div class="gm">
    <aside class="gm-side">
      <div class="gm-brand"><img src="${g('g-menu.svg')}" alt="" width="24" height="24">
        <img src="${g('g-gmail-logo.svg')}" alt="" width="27" height="20"><span>Gmail</span></div>
      <button class="gm-compose" data-act="noop"><img src="${g('g-compose.svg')}" alt="" width="24" height="24">Compose</button>
      <nav class="gm-nav">${side.map(([i, l, n, on]) => `<div class="gm-item${on ? ' is-on' : ''}">
        ${i === 'g-inbox.svg' ? `<span class="gm-ico20"><img src="${g(i)}" alt="" width="14" height="14"></span>`
    : `<img src="${g(i)}" alt="" width="20" height="20">`}<span>${l}</span>${n ? `<b>${n}</b>` : ''}</div>`).join('')}</nav>
      <div class="gm-labels-h"><span>Labels</span><img src="${g('g-add.svg')}" alt="" width="20" height="20"></div>
      <nav class="gm-nav gm-nav--labels">${labels.map(([i, l]) => `<div class="gm-item"><img src="${g(i)}" alt="" width="20" height="20"><span>${l}</span></div>`).join('')}</nav>
    </aside>
    <div class="gm-main">
      <header class="gm-top">
        <label class="gm-search"><span class="gm-ico24"><img src="${g('g-search.svg')}" alt="" width="18" height="18"></span><span>Search mail</span>
          <span class="spacer"></span><img src="${g('g-tune.svg')}" alt="" width="24" height="24"></label>
        <div class="gm-top__icons"><img src="${g('g-help.svg')}" alt="" width="24" height="24">
          <img src="${g('g-settings.svg')}" alt="" width="24" height="24"><img src="${g('g-ai.svg')}" alt="" width="24" height="24">
          <img src="${g('g-apps.svg')}" alt="" width="24" height="24"><img class="gm-me" src="${g('g-profile.jpg')}" alt="" width="36" height="36"></div>
      </header>
${main}
    </div>
    <aside class="gm-rail"><img src="${g('g-right-rail.svg')}" alt="" width="23" height="223">
      <img src="${g('g-chevron-fwd.svg')}" alt="" width="20" height="20"></aside>
  </div>`;
}

/* The inbox list, as Gmail shows it: the Spend Pulse alert on top, unread, in
   the row Figma 242:17487 draws; Coupa's other notification emails below it,
   already read. */
function gmListHTML() {
  const rows = [{ id: 'spend-pulse-alert', from: 'Coupa Spend Pulse', subject: 'Spend Pulse Alert: New Signals Detected',
    pre: 'Hi Jason, This is an automated notification. New spend signals have been detected in the last 24 hours that require your attention.',
    time: '6:02 AM', unread: true }]
    .concat(INBOX.filter((m) => m.kind !== 'spend-pulse').slice(0, 9).map((m) => ({
      id: m.id, from: 'Coupa', subject: m.subject,
      pre: m.kind === 'req' ? `Hello, Requisition #${m.num} from ${m.from} is missing some required information.`
        : m.kind === 'po' ? `Hello, Purchase Order #${m.num} has been placed on buyer hold. Supplier ${m.supplier}, total ${m.total}.`
          : `Hello, ${m.subject}.`,
      time: `Nov ${Number(m.received.split('/')[1])}`,
    })));
  return `<section class="gm-mail gm-list">
    <div class="gm-list__tools">${mi('check_box_outline_blank', 'gm-mi')}${mi('arrow_drop_down', 'gm-mi gm-mi--sm')}
      ${mi('refresh', 'gm-mi')}${mi('more_vert', 'gm-mi')}<span class="spacer"></span>
      <span class="gm-count">1-${rows.length} of ${rows.length}</span>
      <img src="${gmImg('g-chevron-back.svg')}" alt="" width="20" height="20"><img src="${gmImg('g-chevron-fwd.svg')}" alt="" width="20" height="20"></div>
    <div class="gm-rows">${rows.map((r) => `<button class="gm-row${r.unread ? ' is-unread' : ''}" data-act="gm-open" data-arg="${r.id}">
      <span class="gm-row__from">${esc(r.from)}</span>
      <span class="gm-row__main"><span class="gm-row__subj">${esc(r.subject)}</span><span class="gm-row__pre">${esc(r.pre)}</span></span>
      <span class="gm-row__time">${esc(r.time)}</span></button>`).join('')}</div>
  </section>`;
}

SCREENS['inbox-gmail-list'] = {
  nav: '', bare: true,
  render: () => gmFrame(gmListHTML()),
  onEnter: () => { document.title = 'Inbox (1) - Gmail'; },
};

SCREENS['inbox-gmail'] = {
  nav: '', bare: true,
  render: () => {
    const g = gmImg;
    return gmFrame(`<section class="gm-mail">
        <div class="gm-tools"><img src="${g('g-arrow-back.svg')}" alt="Back to Inbox" width="20" height="20" data-act="go" data-arg="inbox-gmail-list">
          <img src="${g('g-actions.svg')}" alt="" width="360" height="20"><span class="spacer"></span>
          <span class="gm-count">1-16 of 16</span><img src="${g('g-chevron-back.svg')}" alt="" width="20" height="20">
          <img src="${g('g-chevron-fwd.svg')}" alt="" width="20" height="20"></div>
        <div class="gm-subject"><h1>Spend Pulse Alert: New Signals Detected</h1>
          <img src="${g('g-label-important.svg')}" alt="" width="20" height="20">
          <span class="gm-chip">Inbox<img src="${g('g-close-small.svg')}" alt="" width="16" height="16"></span>
          <span class="spacer"></span><img src="${g('g-print.svg')}" alt="" width="20" height="20">
          <img src="${g('g-open-in-new.svg')}" alt="" width="20" height="20"></div>
        <div class="gm-from"><img src="${g('g-sender-avatar.svg')}" alt="" width="40" height="40">
          <div class="gm-from__id"><div><b>Coupa Spend Pulse</b><span class="gm-addr">&lt;do_not_reply@supplier.coupahost.com&gt;</span>
            <a class="gm-unsub">Unsubscribe</a></div>
            <span class="gm-to">to me <img src="${g('g-dropdown.svg')}" alt="" width="7" height="3"></span></div>
          <span class="spacer"></span><span class="gm-date">Nov 20, 2026, 6:02 AM</span>
          <img src="${g('g-star.svg')}" alt="" width="20" height="20"><img src="${g('g-reply.svg')}" alt="" width="20" height="20">
          <img src="${g('g-more-vert.svg')}" alt="" width="20" height="20"></div>
        <div class="gm-email">${spAlertEmailHTML()}</div>
      </section>`);
  },
  onEnter: () => { document.title = 'Spend Pulse Alert: New Signals Detected - Gmail'; },
};

/* The Coupa / Gmail toggle, at the bottom left while the Spend Pulse email is
   on screen: a prototype control, so it is set apart like the others. */
function syncMailSwitch() {
  const on = (currentRoute === 'inbox-email' && inboxOpen === 'spend-pulse-alert')
    || currentRoute === 'inbox-gmail' || currentRoute === 'inbox-gmail-list';
  let el = document.getElementById('mail-switch');
  if (!on) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'mail-switch';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'View this email in');
    document.body.appendChild(el);
  }
  const gm = currentRoute === 'inbox-gmail' || currentRoute === 'inbox-gmail-list';
  el.innerHTML = `<span>View in</span><button class="${gm ? '' : 'is-on'}" data-act="go" data-arg="inbox-email"
    aria-pressed="${!gm}">Coupa Inbox</button><button class="${gm ? 'is-on' : ''}" data-act="go" data-arg="inbox-gmail"
    aria-pressed="${gm}">Gmail</button>`;
}

Object.keys(CS_RECORDS).forEach((id) => {
  SCREENS[id] = {
    nav: 'Category Strategy', bare: true, render: () => csPage(id),
    onEnter: () => { document.title = CS_RECORDS[id].name; },
  };
});

/* --- 37:25015 SP-Landing Page ------------------------------------------- */
SCREENS.landing = {
  nav: 'Spend Pulse',
  render: () => `
    <div class="page-head">
      <h1>Spend Pulse</h1><span class="spacer"></span>
      ${btn('Configure', { kind: 'secondary', lg: true, act: 'go', arg: 'configure-preferences', icon: 'settings' })}
    </div>

    <section class="section section--panel">
      <div class="section__head">
        <img class="section__icon" src="assets/icon-signals.svg" alt="" width="24" height="24">
        <h4>Signals</h4><span class="spacer"></span>
        <span class="muted">Showing top ${visibleSignals().length} Signals</span>
        <button class="pill-link" data-act="go" data-arg="all-signals"
          >${mi('format_list_bulleted', 'mi--sm')}View All</button>
      </div>
      <div class="signals-rail">${visibleSignals().map(signalCard).join('')}</div>
    </section>

    <section class="section section--panel">
      <div class="section__head">
        <img class="section__icon" src="assets/icon-metrics.svg" alt="" width="24" height="24">
        <!-- No single period on the widget: each tile compares over the period
             that suits its own measure, and its pill says which. -->
        <h4>Metrics</h4><span class="spacer"></span>
        <button class="pill-link" data-act="overlay" data-arg="metrics-list"
          >${mi('format_list_bulleted', 'mi--sm')}View All</button>
      </div>
      <div class="grid-metrics">${visibleMetrics().map((m) => metricTile(m, true)).join('')}</div>
    </section>

    ${state.priceChart ? `
    <section class="section card chart-card">
      <div class="chart-toolbar">
        <h4>Price Index Trends</h4><span class="spacer"></span>
        <div class="range" role="group" aria-label="Time range">
          ${['3M', '6M', '1Y', '5Y'].map((r) => `<button data-act="range" data-arg="${r}"
            class="${state.chartRange === r ? 'active' : ''}">${r}</button>`).join('')}
        </div>
        ${btn('Compare', { kind: 'secondary', act: 'overlay', arg: 'compare-indices', sm: true,
          icon: 'compare_arrows' })}
      </div>
      ${chartLegend()}
      ${trendsChart()}
    </section>` : ''}

    <!-- 37:24497. The sparkle is the component's own three-vector glyph, not the
         icon font's, and it is the only thing the collapsed pill shows. -->
    <button class="navi-fab" data-act="navi-tpl" aria-label="Open Navi" aria-controls="navi-panel"
      aria-expanded="${naviTplOpen()}">
      <img class="navi-fab__mark" src="assets/navi-sparkle.svg" alt="" width="32" height="32">
      <span class="navi-fab__label">Navi</span>
    </button>`,
};

/* --- 37:18678 Setup index ----------------------------------------------- */
SCREENS.setup = {
  nav: 'Setup',
  render: () => `
    <div class="setup-tabs">${['All Setup Items', 'Company Info', 'Accounts', 'Users', 'Approvals',
      'Budget Periods', 'Budget Lines'].map((t, i) =>
      `<span class="${i === 0 ? 'active' : ''}">${t}</span>`).join('')}</div>
    <div class="page-head"><h1>Setup</h1><span class="spacer"></span>
      <span class="setup-hint">Find it fast! Use the Instant Filter</span>
      ${searchbox('Instant Filter', 'searchbox--pill')}</div>
    <div class="setup-cols">
      ${[0, 1, 2].map((col) => `<div>${SETUP_GROUPS
        .filter((_, i) => i % 3 === col)
        .map(([title, links]) => `<div class="setup-group"><h4>${esc(title)}</h4><ul>
            ${links.map((l) => typeof l === 'string'
              ? `<li>${esc(l)}</li>`
              : `<li><a href="#/${l.route}" data-act="go" data-arg="${l.route}"><b>${esc(l.label)}</b></a></li>`
            ).join('')}</ul></div>`).join('')}</div>`).join('')}
    </div>
    <div class="setup-foot"><span>Total Spend Management - Make Margins Multiply</span>
      <span class="spacer"></span><span>English (United States)</span><span>•</span>
      <span>Accessibility</span><span>•</span><span>Privacy</span><span>•</span><span>Terms of Use</span></div>`,
};

/* --- 37:24429 / 37:24498 All Signals ------------------------------------ */
/* The Views list on Signals › All Signals: the reader's own signals by
   status, then the company's. Each one filters the list for real. */
const SIGNAL_VIEWS = [
  { group: 'My Signals', items: [
    { id: 'all', label: 'All', title: 'All Signals' },
    { id: 'New', label: 'New', title: 'New Signals' },
    { id: 'Viewed', label: 'Viewed', title: 'Viewed Signals' },
    { id: 'Completed', label: 'Completed', title: 'Completed Signals' },
    { id: 'Dismissed', label: 'Dismissed', title: 'Dismissed Signals' },
  ] },
  { group: 'Company Signals', items: [{ id: 'company', label: 'All', title: 'Company Signals' }] },
];
const signalView = () => SIGNAL_VIEWS.flatMap((g) => g.items)
  .find((v) => v.id === (state.signalsFilter || 'all')) || SIGNAL_VIEWS[0].items[0];

/* Card and List are two renderings of ONE list — `allSignals()`, which is the
   landing widget's signals plus the older ones, narrowed by the chosen view.
   Every row therefore opens the same Signal Details drawer as its card, and a
   state change made in either view (or on the landing page) shows up in all
   three. */
function signalsInView() {
  const v = signalView().id;
  const list = allSignals();
  return v === 'all' || v === 'company' ? list : list.filter((s) => sig(s).status === v);
}

/** The list's pager, as the product draws it: the count at the left, and
    first / previous / the page box / next / last at the right. */
function sigsPager(n) {
  return `<div class="sigs-pager"><span>Showing ${n ? 1 : 0} - ${n} out of ${n}</span>
    <span class="spacer"></span>
    <button class="sigs-pager__btn" aria-label="First page" disabled>${mi('first_page', 'mi--sm')}</button>
    <button class="sigs-pager__btn" aria-label="Previous page" disabled>${mi('chevron_left', 'mi--sm')}</button>
    <span>Page</span><span class="sigs-pager__box">1</span><span>of 1</span>
    <button class="sigs-pager__btn" aria-label="Next page" disabled>${mi('chevron_right', 'mi--sm')}</button>
    <button class="sigs-pager__btn" aria-label="Last page" disabled>${mi('last_page', 'mi--sm')}</button>
  </div>`;
}

function signalsBody() {
  const list = signalsInView();
  if (!list.length) return `<p class="sigs-empty">No signals in this view.</p>`;
  if (state.signalsView === 'card') {
    return `<div class="grid-signals sigs-grid">${list.map(signalCard).join('')}</div>`;
  }
  const th = (label, sort) => `<th>${esc(label)}${sort ? mi('swap_vert', 'mi--xs sigs-sort') : ''}</th>`;
  return `<div class="sigs-table"><div class="table-scroll"><table class="tbl">
    <thead><tr>${th('Signal', 1)}${th('Status', 1)}${th('Signal Triggered On', 1)}${
  th('Last Updated By', 1)}${th('Actions')}</tr></thead>
    <tbody>${list.map((s) => {
    const st = sig(s);
    const done = st.status === 'Completed' || st.status === 'Dismissed';
    /* The signal is its description, as a link to its drawer — the row says
       what happened, the way the card's body does. */
    return `<tr data-signal="${s.id}">
      <td class="sigs-c-sig"><button class="sigs-link" data-act="open-signal" data-arg="${s.id}"
        title="${esc(s.title)}">${esc(s.cardBody || s.body)}</button></td>
      <td>${statusChip(st.status)}</td>
      <td class="sigs-c-nw">${esc(s.triggered || '-')}</td>
      <td class="sigs-c-nw">${esc(s.by || '-')}</td>
      <td class="sigs-c-acts">
        <button class="sigs-act" ${done ? 'disabled' : `data-act="dismiss-signal" data-arg="${s.id}"`}
          aria-label="Dismiss ${esc(s.title)}" title="Dismiss">${mi('remove_circle_outline', 'mi--sm')}</button>
        <button class="sigs-act${st.pinned ? ' is-pinned' : ''}" data-act="pin" data-arg="${s.id}"
          aria-pressed="${st.pinned}" aria-label="${st.pinned ? 'Unpin' : 'Pin'} ${esc(s.title)}"
          title="${st.pinned ? 'Unpin' : 'Pin'}">${mi('push_pin', 'mi--sm')}</button>
      </td></tr>`;
  }).join('')}</tbody></table></div>${sigsPager(list.length)}</div>`;
}

/* Signals › All Signals, as the product's page: one white container holding
   the Views toggle and the view's name, the search, a menu and the card/list
   switch, then the list. ☰ Views opens the views beside the list — closed in
   card view so the cards take the width, open in list view — and the reader
   can open or close it in either. */
SCREENS['all-signals'] = {
  nav: 'Spend Pulse',
  render: () => {
    const open = state.signalsViewsOpen == null ? state.signalsView === 'table' : state.signalsViewsOpen;
    const v = signalView();
    return `
    <nav class="breadcrumb sigs-crumb"><a href="#/landing" data-act="go" data-arg="landing">Spend Pulse</a>
      <span class="sep">/</span><span>Signals</span></nav>
    <div class="page-head">
      <h1>Signals</h1><span class="spacer"></span>
      ${btn('Configure', { kind: 'secondary', lg: true, act: 'go', arg: 'configure-preferences', icon: 'settings' })}
    </div>
    <section class="sigs card">
      <div class="sigs-bar">
        <button class="sigs-views${open ? ' is-open' : ''}" data-act="signals-views"
          aria-expanded="${open}">${mi('menu', 'mi--sm')}Views</button>
        <h2>${esc(v.title)}</h2>
        <span class="spacer"></span>
        <label class="sigs-search">${mi('search', 'mi--sm')}<input type="search" placeholder="Search"
          aria-label="Search signals"></label>
        <button class="sigs-icon" data-act="noop" aria-label="More actions">${mi('more_vert', 'mi--sm')}</button>
        <div class="sigs-switch" role="group" aria-label="View as">
          <button class="${state.signalsView === 'card' ? 'active' : ''}" data-act="signals-view"
            data-arg="card" aria-label="Card view" aria-pressed="${state.signalsView === 'card'}">${mi('grid_view', 'mi--sm')}</button>
          <button class="${state.signalsView === 'table' ? 'active' : ''}" data-act="signals-view"
            data-arg="table" aria-label="List view" aria-pressed="${state.signalsView === 'table'}">${mi('table_chart', 'mi--sm')}</button>
        </div>
      </div>
      <div class="sigs-body${open ? ' has-views' : ''}">
        ${open ? `<nav class="sigs-rail" aria-label="Views">
          <button class="sigs-rail__new" data-act="noop">Create new view</button>
          ${SIGNAL_VIEWS.map((g) => `<div class="sigs-rail__group">${esc(g.group)}</div>
            ${g.items.map((it) => `<button class="sigs-rail__item${it.id === v.id ? ' is-active' : ''}"
              data-act="signals-filter" data-arg="${it.id}"
              aria-current="${it.id === v.id}">${esc(it.label)}</button>`).join('')}`).join('')}
        </nav>` : ''}
        <div class="sigs-main">${signalsBody()}</div>
      </div>
    </section>`;
  },
};

/* --- Coupa Home : R47 file 7SRy1Hnzl5KqVZ8ODpI4TG, 625:3424 ---------------
   The Coupa home page under our own header, with the house icon lit. The
   content is the frame's, unchanged: a 138px illustrated banner (greeting,
   search, guide link, tertiary menus) across the window, then My Work and
   Popular Shortcuts on the left and Announcements, Help, Popular Requests and
   Additional Stores on the right. This page has not moved to Clarity yet,
   so its colours are the frame's own hex values (`.home` in styles.css).
   It is where the Navi custom-signal flow will start (NAVI_SIGNAL_FLOW.md). */
const HOME_TODOS = [
  ['Req #9159 requires action', 'Nov 18', 'Review', 'Requested By ', 'Quinn Stark'],
  ['Purchase Approval for Shripad Mudgal - Requisition #9161', 'Nov 26', 'Approve', 'Total ', '67.02 USD'],
  ['Change Request for Karri Lewis - PO #5955', 'Nov 15', 'Approve', 'Justification ', '“Order Change Request”'],
  ['Expense Approval for Sarah Share', 'Oct 31', 'Approve', 'Total ', '808.11 USD'],
  ['Contract MDW Q2 #282 needs approval', 'Oct 30', 'Review', 'This contract needs your approval before it can be published.', ''],
];
const HOME_CHIPS = [['All', 29], ['Requests', 8], ['Orders', 6], ['Invoices', 5], ['Expenses', 4], ['Forms', 4]];
const HOME_SHORTCUTS = [
  ['Manage Delegates', 'sc-delegates.svg', false],
  ['View Inbox', 'sc-inbox.svg', true],
  ['View Reports', 'sc-reports.svg', false],
  ['View Suppliers', 'sc-suppliers.svg', true],
];
const HOME_HELP = ['Help & FAQs', 'Virtual Assistant', 'Service Desk', 'Training', 'theSource Network'];
const HOME_REQUESTS = ['Request Business Cards', 'Request IT Peripherals', 'Request Office Supplies',
  'Request Virtual Card', 'Request Time Off'];

const homeAsset = (f) => `assets/home/${f}`;
const homeCollapse = (label) => `<button class="home-card__toggle" data-act="noop"
  aria-label="Collapse ${esc(label)}"><img src="${homeAsset(label === 'My Work' ? 'chevron-down.svg' : 'chevron-down-sm.svg')}"
  width="15" height="8" alt=""></button>`;

function homeBanner() {
  return `<section class="home-banner">
    <img class="home-banner__art" src="${homeAsset('banner.svg')}" alt="">
    <div class="home-banner__inner">
      <h1 class="home-banner__hi">Good morning!</h1>
      <div class="home-banner__row">
        <label class="home-banner__search">
          <img src="${homeAsset('search.svg')}" width="22.8571" height="24" alt="">
          <input type="search" placeholder="What do you need? Start your search here"
            aria-label="What do you need? Start your search here"></label>
        <button class="home-banner__guide" data-act="noop">
          <img src="${homeAsset('guide.svg')}" width="22" height="22" alt="">Not sure? Let us guide you</button>
      </div>
      <nav class="home-banner__menus" aria-label="Quick menus">${['Forms', 'Order Lists', 'Catalogs'].map((m) => `
        <button data-act="noop">${esc(m)}<img src="${homeAsset(m === 'Catalogs' ? 'menu-caret-2.svg' : 'menu-caret.svg')}" width="7.61905" height="5.6" alt=""></button>`).join('')}
      </nav>
    </div>
  </section>`;
}

function homeTodo([title, date, act, lead, bold]) {
  const approve = act === 'Approve';
  return `<li class="home-todo">
    <div class="home-todo__row">
      <span class="home-todo__title">${esc(title)}</span>
      <span class="home-todo__acts">
        <span class="home-todo__date">${esc(date)}</span>
        <span class="home-split${approve ? ' home-split--approve' : ''}">
          <button data-act="noop">${esc(act)}</button>
          <button class="home-split__more" data-act="noop" aria-label="More ${esc(act)} options"><img
            src="${homeAsset(approve ? 'split-caret-green.svg' : 'split-caret.svg')}"
            width="${approve ? '16.5303' : '16'}" height="18" alt=""></button>
        </span>
      </span>
    </div>
    <div class="home-todo__sub">${esc(lead)}${bold ? `<b>${esc(bold)}</b>` : ''}</div>
  </li>`;
}

SCREENS.home = {
  nav: '',
  home: true,
  subnav: homeBanner,
  render: () => `<div class="home">
    <div class="home__main">
      <section class="home-card home-work">
        <div class="home-card__head"><h2>My Work</h2>${homeCollapse('My Work')}</div>
        <div class="home-work__bar">
          <div class="home-work__tabs" role="tablist">
            <button role="tab" aria-selected="false" data-act="noop">Recent Activity</button>
            <button role="tab" aria-selected="true" class="is-on" data-act="noop">To Do<img
              src="${homeAsset('badge-dot.svg')}" width="6" height="6" alt="New items"></button>
          </div>
          <button class="home-a" data-act="noop">View All</button>
        </div>
        <div class="home-chips">${HOME_CHIPS.map(([l, n], i) => `
          <button class="home-chip${i === 0 ? ' is-on' : ''}" data-act="noop">${esc(l)}<span>${n}</span></button>`).join('')}
          <button class="home-chip home-chip--more" data-act="noop">More...</button>
        </div>
        <ul class="home-todos">${HOME_TODOS.map(homeTodo).join('')}</ul>
      </section>
      <section class="home-card home-shortcuts">
        <div class="home-card__head"><h2>Popular Shortcuts</h2>${homeCollapse('Popular Shortcuts')}</div>
        <div class="home-shortcuts__list">${HOME_SHORTCUTS.map(([l, f, boxed]) => `
          <button class="home-shortcut" data-act="noop">
            <span class="home-shortcut__ico${boxed ? ' is-boxed' : ''}"><img src="${homeAsset(f)}"
              width="${boxed ? 32 : 64}" height="${boxed ? 32 : 64}" alt=""></span>${esc(l)}</button>`).join('')}
        </div>
      </section>
    </div>
    <aside class="home__side">
      <section class="home-card home-announce">
        <img src="${homeAsset('announce.svg')}" width="24" height="24" alt="">
        <span>2 Announcements</span>
        <button class="home-a" data-act="noop">View</button>
      </section>
      <section class="home-card home-list">
        <div class="home-card__head"><h2>Help</h2>${homeCollapse('Help')}</div>
        <ul>${HOME_HELP.map((l) => `<li><button class="home-a" data-act="noop">${esc(l)}</button></li>`).join('')}</ul>
      </section>
      <section class="home-card home-list">
        <div class="home-card__head"><h2>Popular Requests</h2>${homeCollapse('Popular Requests')}</div>
        <ul>${HOME_REQUESTS.map((l) => `<li><button class="home-a" data-act="noop">${esc(l)}</button></li>`).join('')}</ul>
      </section>
      <section class="home-card home-stores">
        <h2>Additional Stores</h2>
        <img src="${homeAsset('chevron-right.svg')}" width="8" height="14" alt="">
      </section>
    </aside>
  </div>
  <button class="navi-fab" data-act="navi-tpl" aria-label="Open Navi" aria-controls="navi-panel"
    aria-expanded="${naviTplOpen()}">
    <img class="navi-fab__mark" src="assets/navi-sparkle.svg" alt="" width="32" height="32">
    <span class="navi-fab__label">Navi</span>
  </button>`,
};

/* --- Configure (user) : 37:16689 / 37:16814 / 37:21019 ------------------ */
const CONFIGURE_TABS = (variant) => variant === 'alt'
  ? [{ label: 'Preferences', route: 'configure-preferences-alt' },
     { label: 'Signals', route: 'configure-signals-alt' },
     { label: 'Metrics', route: 'configure-metrics-alt' }]
  : [{ label: 'Preferences', route: 'configure-preferences' },
     { label: 'Signals', route: 'configure-signals' },
     { label: 'Metrics', route: 'configure-metrics' }];

function configureHead(current, variant) {
  return `
    <nav class="breadcrumb">
      <a href="#/admin-signals" data-act="go" data-arg="admin-signals">Spend Pulse Setup</a>
      <span class="sep">/</span><span>Configure</span></nav>
    <div class="page-head">
      <button class="back" data-act="go" data-arg="landing"
        aria-label="Back to Spend Pulse">${mi('arrow_back')}</button>
      <h1>Configure</h1><span class="spacer"></span>
      ${btn('History', { kind: 'secondary', act: 'overlay', arg: 'history', icon: 'history' })}
    </div>
    ${tabs(CONFIGURE_TABS(variant), current)}`;
}

function prefScreen(variant) {
  const commodities = state.suggestionsApplied ? PREF_COMMODITIES_ADDED : PREF_COMMODITIES;
  const suppliers = state.suggestionsApplied ? PREF_SUPPLIERS_ADDED : PREF_SUPPLIERS;
  const route = variant === 'alt' ? 'configure-preferences-alt' : 'configure-preferences';
  const alertNote = variant === 'alt' ? '' :
    ' Close this alert to hide it until new suggestions appear.';
  const widget = state.suggestionsApplied
    ? ['Price Index Trends Widget', 'Track market index trends at a glance by enabling this chart on your homepage.']
    : ['Enable Price Index Trends Chart', 'View price index trends by enabling this chart on your homepage.'];

  return `
    ${configureHead(route, variant)}
    ${state.prefAlertOpen ? `
    <div class="alert">
      ${mi('auto_awesome', 'mi--sm')}
      <div class="alert__body">
        <div class="alert__title">Suggested Preferences</div>
        <div class="alert__text">Based on your recent activity, Navi has identified some suggestions
          for your preferences.${alertNote}</div>
      </div>
      <div class="alert__actions">
        <button class="link" data-act="overlay" data-arg="review-suggestions">Review</button>
        <button class="ov-close" data-act="dismiss-pref-alert" aria-label="Close">${mi('close', 'mi--sm')}</button>
      </div>
    </div>` : ''}

    <div class="card" style="padding:20px">
      <p class="subtle-note">Refine your feed by selecting key commodities and suppliers to prioritize
        the signals that matter most to your business.</p>
      <div class="panels">
        <section class="panel card">
          <h3>Commodity</h3>
          <div class="radio-row" role="radiogroup" aria-label="Commodity tracking">
            ${radio('commodity', 'selected', 'Track Selected', 'commodity-selected')}
            ${radio('commodity', 'all', 'Track All', 'commodity-all')}
            ${radio('commodity', 'none', 'Track None', 'commodity-none')}
          </div>
          <div class="notice">${mi('info', 'mi--xs')}<span>Tracking <b>${commodities.length} commodities</b>.
            You'll only see signals relevant to these.</span></div>
          ${searchbox('Search and Add Commodity')}
          <div class="list-rows">${commodities.map((c) => `<div class="list-row">${esc(c)}
            <span class="spacer"></span><button class="x" aria-label="Remove ${esc(c)}">${mi('close', 'mi--sm')}</button>
          </div>`).join('')}</div>
        </section>
        <section class="panel card">
          <h3>Supplier</h3>
          <div class="radio-row" role="radiogroup" aria-label="Supplier tracking">
            ${radio('supplier', 'selected', 'Track Selected', 'supplier-selected')}
            ${radio('supplier', 'all', 'Track All', 'supplier-all')}
            ${radio('supplier', 'none', 'Track None', 'supplier-none')}
          </div>
          <div class="notice">${mi('info', 'mi--xs')}<span>Tracking <b>${suppliers.length} suppliers</b>.
            You'll only see signals relevant to these.</span></div>
          ${searchbox('Search and Add Supplier')}
          <div class="list-rows">${suppliers.map((c) => `<div class="list-row">${esc(c)}
            <span class="spacer"></span><button class="x" aria-label="Remove ${esc(c)}">${mi('close', 'mi--sm')}</button>
          </div>`).join('')}</div>
        </section>
      </div>
      <div class="toggle-card card">
        <button class="switch${state.priceChart ? ' on' : ''}" data-act="toggle-price-chart"
          role="switch" aria-checked="${state.priceChart}" aria-label="${esc(widget[0])}"></button>
        <div class="toggle-card__body"><b>${esc(widget[0])}</b><span>${esc(widget[1])}</span></div>
      </div>
    </div>`;
}

SCREENS['configure-preferences'] = { nav: 'Spend Pulse', render: () => prefScreen('main') };
SCREENS['configure-preferences-alt'] = { nav: 'Spend Pulse', render: () => prefScreen('alt') };

function signalsTableScreen({ head, subtitle, sourceCol, variant, admin }) {
  return `
    ${head}
    <div class="table-wrap">
      <div class="table-wrap__head"><h3>Signals</h3>${searchbox('Search Signals')}</div>
      <div class="table-wrap__note">${esc(subtitle)}</div>
      ${table(['Enable', 'Signal Name', sourceCol, 'Description', 'Actions'],
        SIGNAL_CATALOGUE.map(([name, source, desc, , flag], i) => ({
          cells: [
            cell(`<button class="switch${state.signalToggles[i] ? ' on' : ''}" role="switch"
              aria-checked="${state.signalToggles[i]}" aria-label="Enable ${esc(name)}"
              data-act="toggle-signal" data-arg="${i}${admin ? '' : ':modal'}"></button>`),
            cell(`${flag === 'bls' && !state.blsSignalOn
              ? `<span class="info-i" data-tipkey="bls-warning" tabindex="0" role="button"
                   aria-label="Why is this disabled">${mi('warning', 'mi--sm')}</span> ` : ''}
              <span class="row-link" data-act="go" data-arg="${variant === 'alt' ? 'configure-preferences-alt' : 'configure-preferences-alt'}">${esc(name)}</span>`, 'name'),
            cell(esc(source)),
            cell(esc(desc), 'clip'),
            cell(`<button class="link">${admin ? 'Manage' : 'Configure'}</button>`),
          ],
        })).concat(nsExists() ? [{ attrs: ' class="ns-row"', cells: [
          cell(nsSignalSwitch(true)),
          cell(`<span class="row-link" data-act="go" data-arg="agent-navi-signal">${esc(NS_NAME)}</span>${nsPendingChip()}`, 'name'),
          cell('Agent Studio'), cell(esc(NS_DESC), 'clip'),
          cell('<button class="link" data-act="go" data-arg="agent-navi-signal">Manage</button>'),
        ] }] : []))}
      ${pager('Showing 1 -8 out of 8', 'Page 1 of 24')}
    </div>`;
}

/* Configure › Signals, as 7827:16963 draws it: no Actions column, the table
   inset in the card with a plain header row (sort glyphs on name, product and
   description), names in body text, each description on one clipped line, and
   the first / previous / page box / next / last pager. The BLS row is the
   user's configured alert (ALERTS[0]), not the catalogue's type name — the
   frame names the series and its trigger. The admin page keeps the shared
   table above. */
function userSignals(variant) {
  const [series, seriesName, , pct, months] = ALERTS[0];
  const th = (label, sort) => `<th>${esc(label)}${sort ? mi('swap_vert', 'mi--xs sigs-sort') : ''}</th>`;
  const rows = SIGNAL_CATALOGUE.map(([name, product, desc, , flag], i) => {
    const bls = flag === 'bls';
    const label = bls ? `${series} | ${seriesName}` : name;
    const text = bls
      ? `Triggers alert when price changes by ${pct}% in ${months} Months. ${desc}`
      : desc;
    return `<tr>
      <td><button class="switch${state.signalToggles[i] ? ' on' : ''}" role="switch"
        aria-checked="${state.signalToggles[i]}" aria-label="Enable ${esc(label)}"
        data-act="toggle-signal" data-arg="${i}:modal"></button></td>
      <td class="cfg-sigs__name">${bls && !state.blsSignalOn
        ? `<span class="info-i" data-tipkey="bls-warning" tabindex="0" role="button"
             aria-label="Why is this disabled">${mi('warning', 'mi--sm')}</span> ` : ''}<span
        class="cfg-tbl__link" data-act="go" data-arg="configure-preferences-alt"
        title="${esc(label)}">${esc(label)}</span></td>
      <td>${esc(product)}</td>
      <td class="cfg-sigs__desc" title="${esc(text)}">${esc(text)}</td>
    </tr>`;
  }).join('') + (nsExists() ? `<tr class="ns-row">
      <td>${nsSignalSwitch(false)}</td>
      <td class="cfg-sigs__name"><div class="ns-name"><span class="cfg-tbl__link" data-act="go"
        data-arg="agent-navi-signal" title="${esc(NS_NAME)}">${esc(NS_NAME)}</span>${nsPendingChip()}</div></td>
      <td>Agent Studio</td>
      <td class="cfg-sigs__desc" title="${esc(NS_DESC)}">${esc(NS_DESC)}</td>
    </tr>` : '');
  return `
    ${configureHead(variant === 'alt' ? 'configure-signals-alt' : 'configure-signals', variant)}
    <div class="table-wrap cfg-tbl cfg-sigs">
      <div class="table-wrap__head"><h3>Signals</h3>${searchbox('Search Signals')}</div>
      <div class="table-wrap__note">Enable or disable signals relevant to you.</div>
      <div class="table-scroll"><table class="tbl">
        <colgroup><col class="cfg-sigs__c-on"><col class="cfg-sigs__c-name">
          <col class="cfg-sigs__c-prod"><col></colgroup>
        <thead><tr>${th('Enable')}${th('Signal Name', 1)}${th('Product', 1)}${th('Description', 1)}</tr></thead>
        <tbody>${rows}</tbody></table></div>
      ${sigsPager(SIGNAL_CATALOGUE.length + (nsExists() ? 1 : 0))}
    </div>`;
}
SCREENS['configure-signals'] = { nav: 'Spend Pulse', render: () => userSignals('main') };
SCREENS['configure-signals-alt'] = { nav: 'Spend Pulse', render: () => userSignals('alt') };

/* Configure › Metrics, as 7827:18626 draws it: the Navi-Recommended panel is
   the same AI-bordered section and card-pin tiles as the Metrics drawer
   (37:25281), with round prev/next buttons that scroll the rail. All Metrics
   loses its enable switches. Its Actions column is the pin, as in the drawer,
   and it reads from the same `state.metricPins`, so pinning here changes the
   landing widget. The table uses the Configure › Signals table style:
   plain header row, inset rows, current value right-aligned. */
function metricsScreen(variant) {
  const unitLabel = (u) => u.replace(/\s*\(/, ' (');
  const th = (label, cls) => `<th${cls ? ` class="${cls}"` : ''}>${esc(label)}</th>`;
  const rows = ALL_METRICS.map(([name, type, unit, cur], i) => {
    const m = METRICS_BY_ID[`all-metric-${i}`];
    return `<tr>
      <td class="cfg-tbl__clip"><span class="cfg-tbl__link" data-act="overlay"
        data-arg="metric-info:all-metric-${i}">${esc(name)}</span></td>
      <td>${esc(type)}</td>
      <td>${esc(unitLabel(unit))}</td>
      <td class="cfg-tbl__num">${esc(cur)}</td>
      <td><button class="link cfg-tbl__view">View</button></td>
      <td class="cfg-tbl__act">${metricPin(m, 'cell')}</td>
    </tr>`;
  }).join('');
  return `
    ${configureHead(variant === 'alt' ? 'configure-metrics-alt' : 'configure-metrics', variant)}
    <section class="navi-section cfg-metrics__rec">
      <div class="navi-section__head">
        ${mi('auto_awesome', 'mi--lg mi--ai')}
        <h4>Navi-Recommended Metrics (${String(RECOMMENDED_METRICS.length).padStart(2, '0')})</h4>
        <span class="spacer"></span>
        <button class="cfg-rail-btn" data-act="metrics-rail-scroll" data-arg="-1"
          aria-label="Previous metrics">${mi('chevron_left', 'mi--sm')}</button>
        <button class="cfg-rail-btn" data-act="metrics-rail-scroll" data-arg="1"
          aria-label="Next metrics">${mi('chevron_right', 'mi--sm')}</button>
      </div>
      <div class="metrics-rail">${RECOMMENDED_METRICS.map(metricTilePin).join('')}</div>
    </section>
    <div class="table-wrap cfg-tbl cfg-metrics">
      <div class="table-wrap__head"><h3>All Metrics</h3>${searchbox('Search Metrics')}</div>
      <div class="table-scroll"><table class="tbl">
        <colgroup><col class="cfg-metrics__c-name"><col class="cfg-metrics__c-type"><col>
          <col class="cfg-metrics__c-val"><col class="cfg-metrics__c-formula"><col class="cfg-metrics__c-act"></colgroup>
        <thead><tr>${th('Indicator Name')}${th('Metric Type')}${th('Unit of Measure')}${
  th('Current Value', 'cfg-tbl__num')}${th('Formula')}${th('Actions', 'cfg-tbl__act')}</tr></thead>
        <tbody>${rows}</tbody></table></div>
      ${sigsPager(ALL_METRICS.length)}
    </div>`;
}
SCREENS['configure-metrics'] = { nav: 'Spend Pulse', render: () => metricsScreen('main') };
SCREENS['configure-metrics-alt'] = { nav: 'Spend Pulse', render: () => metricsScreen('alt') };

/* --- Admin : 37:19427 / 37:19741 / 37:19941 / 37:20047 ------------------ */
const ADMIN_TABS = [
  { label: 'Signals', route: 'admin-signals' },
  { label: 'Manage Users', route: 'admin-users' },
  { label: 'External Data', route: 'admin-external' },
];

function adminHead(current) {
  return `
    <div class="page-head">
      <button class="back" data-act="back" aria-label="Back">${mi('arrow_back')}</button>
      <h1>Spend Pulse Setup</h1><span class="spacer"></span>
      ${btn('History', { kind: 'secondary', act: 'overlay', arg: 'history', icon: 'history' })}
    </div>
    ${tabs(ADMIN_TABS, current)}`;
}

SCREENS['admin-signals'] = {
  nav: 'Setup',
  render: () => signalsTableScreen({
    head: adminHead('admin-signals'),
    subtitle: 'Enable or disable signals for all users within this instance.',
    sourceCol: 'Source', variant: 'admin', admin: true,
  }) + `<div style="margin-top:20px;display:flex;justify-content:flex-end">
    ${btn('Configure BLS', { kind: 'secondary', lg: true, act: 'go', arg: 'bls-alerts', icon: 'tune' })}</div>`,
};

SCREENS['admin-users'] = {
  nav: 'Setup',
  render: () => `
    ${adminHead('admin-users')}
    <div class="table-wrap">
      <div class="table-wrap__head"><h3>All Users</h3>${searchbox('Search Users')}</div>
      ${table(['User', 'Email', 'Role', 'Actions'], USERS.map(([n, e, r]) => ({
        cells: [
          cell(`<span class="row-link" data-act="go" data-arg="configure-preferences-alt">${esc(n)}</span>`, 'name'),
          cell(esc(e)), cell(esc(r)),
          cell('<button class="link">Edit</button>'),
        ],
      })))}
      ${pager('Showing 1 -11 out of 30', 'Page 1 of 24')}
    </div>`,
};

SCREENS['admin-external'] = {
  nav: 'Setup',
  render: () => `
    ${adminHead('admin-external')}
    <p class="subtle-note">Configure external market intelligence sources to enhance your category
      planning and spend analysis.</p>
    <section class="ext-card card">
      <div class="ext-card__head">
        <h3>Bureau of Labor Statistics
          <span class="info-i" data-tipkey="bls-about" tabindex="0" role="button"
            aria-label="About BLS">${mi('info', 'mi--sm')}</span></h3>
        <button class="link" data-act="noop">Show Preview</button>
      </div>

      <div class="ext-block" style="border-top:0;margin-top:0;padding-top:0">
        <h4>Signal Alert Setup</h4>
        <p>Configure alerts that notify you when BLS price indices meet your defined conditions.
          These will appear as Signals on your homepage.</p>
        ${state.blsSignalOn ? '' : `
        <div class="alert alert--warn">
          ${mi('warning', 'mi--sm')}
          <div class="alert__body"><div class="alert__text"><b>Signal is turned off.</b>
            Enable 'Price Index Fluctuations' to start receiving these alerts.</div></div>
          <div class="alert__actions">${btn('Enable', { kind: 'primary', sm: true, act: 'enable-bls' })}</div>
        </div>`}
        ${btn('Manage Alerts', { kind: 'secondary', act: 'go', arg: 'bls-alerts' })}
      </div>

      <div class="ext-block">
        <h4>Commodity Mapping</h4>
        <p>Select the appropriate CPI or PPI index for each of your commodities.</p>
        ${btn('Configure', { kind: 'secondary', lg: true, act: 'go', arg: 'bls-mapping' })}
      </div>
    </section>`,
};

/* --- Configure BLS : 37:20699 / 37:20155 / 37:20569 / 37:20284 ---------- */
const BLS_TABS = [
  { label: 'Manage Alerts', route: 'bls-alerts' },
  { label: 'Commodity Mapping', route: 'bls-mapping' },
];

function blsHead(current) {
  return `
    <nav class="breadcrumb">
      <a href="#/admin-signals" data-act="go" data-arg="admin-signals">Spend Pulse Setup</a>
      <span class="sep">/</span><span>Setup</span></nav>
    <div class="page-head">
      <button class="back" data-act="back" aria-label="Back">${mi('arrow_back')}</button>
      <h1>Configure BLS</h1><span class="spacer"></span>
      ${btn('History', { kind: 'secondary', act: 'overlay', arg: 'history', icon: 'history' })}
    </div>
    ${tabs(BLS_TABS, current)}`;
}

SCREENS['bls-alerts'] = {
  nav: 'Setup',
  render: () => `
    ${blsHead('bls-alerts')}
    <div class="table-wrap">
      <div class="table-wrap__head"><h3>Manage Alerts</h3>
        ${searchbox('Search Alerts')}
        ${btn('Add Alert', { kind: 'primary', act: 'overlay', arg: 'add-alert', icon: 'add' })}</div>
      <div class="table-wrap__note">Set thresholds for price index signals. When a threshold is met,
        signals will be triggered. &nbsp;Note: Users must enable the signal to view it in Spend Pulse.</div>
      ${table(['Series ID', 'Series Title', 'Alert Trigger Type', 'Trigger Value',
        'Time Range (Months)', 'Actions'], ALERTS.map((r) => ({
        cells: [
          cell(esc(r[0]), 'name'), cell(esc(r[1]), 'clip'), cell(esc(r[2])),
          cell(esc(r[3])), cell(esc(r[4])),
          cell(`<button class="link" data-act="overlay" data-arg="add-alert">Edit</button>`),
        ],
      })))}
      ${pager('Showing 1 -4 out of 4', 'Page 1 of 24')}
    </div>`,
};

SCREENS['bls-mapping'] = {
  nav: 'Setup',
  render: () => {
    const populated = state.mappingsMade;
    return `
    ${blsHead('bls-mapping')}
    ${state.autoMapBanner && !populated ? `
    <div class="alert">
      ${mi('auto_awesome', 'mi--sm')}
      <div class="alert__body"><div class="alert__title">Automated Mapping</div>
        <div class="alert__text">Navi has automatically mapped 50 commodities for you.
          Click Review to verify these mappings.</div></div>
      <div class="alert__actions">
        <button class="link" data-act="overlay" data-arg="review-mapped">Review</button>
      </div>
    </div>` : ''}
    <div class="table-wrap">
      <div class="table-wrap__head"><h3>Commodity mapping</h3>
        ${searchbox('Search Index')}
        ${btn('Add Mapping', { kind: 'primary', act: 'overlay', arg: 'add-mapping', icon: 'add' })}</div>
      <div class="table-wrap__note">Select the appropriate CPI or PPI index for each of your commodities.
        We use these mappings to compare your internal spend with market price fluctuations and
        generate insights.</div>
      ${populated
        ? table(['Commodities', 'Series ID', 'Series Title', 'Index Type', 'Region', 'Adjustment', 'Actions'],
            MAPPINGS.map((r) => ({
              cells: [cell(esc(r[0]), 'name'), cell(esc(r[1])), cell(esc(r[2]), 'clip'),
                cell(esc(r[3])), cell(esc(r[4])), cell(esc(r[5])),
                cell('<button class="link">Edit</button>')],
            })))
        : `<div class="empty-state"><h3>No mappings added</h3>
            <p>Add a mapping to begin benchmarking your spend against
              ${state.autoMapBanner ? 'price indices' : 'market trends'}.</p></div>`}
      ${populated ? pager('Showing 1 -10 out of 30', 'Page 1 of 24') : ''}
    </div>`;
  },
  /* 37:20155 → 37:20569 : the automated-mapping banner appears AFTER_TIMEOUT */
  onEnter() {
    if (state.mappingsMade || state.autoMapBanner) return;
    clearTimeout(SCREENS['bls-mapping']._t);
    SCREENS['bls-mapping']._t = setTimeout(() => {
      if (currentRoute !== 'bls-mapping' || state.autoMapBanner) return;
      state.autoMapBanner = true;
      renderScreen();
    }, 1600);
  },
};

/* ===========================================================================
   Agent Studio — demo signal 5's recommended action
   ---------------------------------------------------------------------------
   Refining the Opportunity Analysis agent is the one action on the rail that
   leaves Spend Pulse, so it gets real pages rather than a drawer: the studio's
   agent library, then the agent in its two states.

     view mode    `Agent / View / Multi Status / Active` (169:25826) — the
                  shipped agent as a record, read-only. Below the breadcrumb:
                  the Draft/Active tab pair with Copy / Deactivate / Edit, then
                  a two-column body — the identity card over its metadata on
                  the left, and on the right Agent Configuration followed by
                  the collapsible Knowledge / Tools / Triggers / Agents blocks.
                  Built-in content cannot be edited in place, so both Copy and
                  Edit go through the Copy dialog

     copied agent `agent-copy` (227:20527) — the draft, and the only state
                  where anything is editable: a blue banner over a vertical
                  stepper, the agent's form, and the same blocks the view mode
                  carries. Save publishes it, which is why it lands on the CFO
                  Dashboard

   The copy is a demo of a real product surface, so the configuration text is
   the agent's actual prompt rather than a description of it — that is what the
   script's "I see the instructions" beat is showing.
   ======================================================================== */

const FRAG_AGENT = {
  name: 'Supplier Fragmentation Opportunity Analysis',
  owner: 'Coupa Built-in Content',
  version: 'v4.2',
  /* What the copy arrives named. A fresh copy is named after what it was copied
     from, not after the refinement the user has yet to make — the scoping is
     theirs to type into the field. */
  copyName: 'copy of Supplier Fragmentation Opportunity Analysis',
  /* The identity card's one-line summary, under the title. */
  blurb: 'Measures how concentrated category spend is across its suppliers and '
    + 'creates a consolidation opportunity wherever it falls short of target.',
  copyBlurb: 'Measures laptop supplier concentration by region and creates one '
    + 'consolidation opportunity per region wherever it falls short of target.',
  /* `Agent Configuration` — the three Text Area Fields of the Figma's Info
     frame. Expertise and Guardrails are prose; Instructions is the prompt. */
  expertise: 'You are a spend analysis agent. Your expertise is in supplier '
    + 'concentration analysis, and you are designed to find categories where spend is '
    + 'spread across more suppliers than it needs to be.',
  guardrails: 'Only use approved invoice spend. Never recommend consolidating onto a '
    + 'supplier beyond its stated capacity, one under an open risk finding, or one whose '
    + 'contract expires inside the spend period.',
  /* The Figma numbers the instructions as a list, so they are authored as steps
     rather than one preformatted string — the numbering and the wrapping are
     then the browser's job at any width. */
  instructions: [
    'Aggregate approved invoice spend for the category over the spend period, excluding '
      + 'intercompany and one-time suppliers below the minimum spend threshold.',
    'Rank suppliers by spend and compute the share held by the top supplier count.',
    'Where that share is below the concentration target, size the addressable portion as '
      + 'the spend that could move to the top suppliers within their stated capacity.',
    'Group the results by the grouping dimension and create one opportunity per group, '
      + 'with the current share, the target share and the addressable amount.',
    'Publish each opportunity to the CFO Dashboard and raise a Spend Pulse signal for any '
      + 'opportunity above $100,000.',
  ],
  /* The left column's metadata card, in the Figma's order. This is the shipped
     agent's record; the draft has no metadata card of its own — the frame puts
     its Version and Model in the corner of Agent Profile instead. */
  meta: [
    ['Version', '4.2'],
    ['Last Updated By', 'Coupa'],
    ['Last Updated', 'Aug 14, 2026 9:00 AM'],
    ['Agent Type', 'Autonomous'],
    ['Model', 'Claude Opus 4.5'],
    ['Creator', 'Coupa Built-in Content'],
  ],
  /* What the draft's Agent Profile shows for itself. A draft has no version
     number yet, which is what the frame's `draft` says. */
  draftVersion: 'draft',
  model: 'Claude Opus 4.5',
  /* The four collapsible blocks. Each is a two-column Type / Name table in the
     Figma; Triggers adds a Details column and a row action. */
  knowledge: [
    ['Report', 'Spend by Supplier: IT Hardware'],
    ['Table', 'Supplier Capacity & Tier Pricing'],
    ['PDF', 'IT Hardware Category Strategy FY26.pdf'],
  ],
  tools: [
    ['API', 'Spend Analytics: Category Aggregation'],
    ['API', 'Supplier Master: Capacity Lookup'],
    ['Action', 'Publish Opportunity to CFO Dashboard'],
    ['Action', 'Raise Spend Pulse Signal'],
  ],
  triggers: [
    ['Schedule Based', 'Monthly, first business day, 06:00 UTC'],
    ['Event Based', 'Category spend closed for period'],
  ],
  agents: [
    ['Agent', 'Knowledge Agent'],
    ['Agent', 'Opportunity Publishing Agent'],
  ],
};

/** The agent library. One row is the fragmentation agent; the rest are there so
    the studio reads as a library rather than a single-purpose page. */
const AGENTS = [
  [FRAG_AGENT.name, 'Coupa Built-in Content', 'Spend Analysis', 'Active', 'Monthly',
    'agent-fragmentation'],
  ['Off-Contract Spend Detection', 'Coupa Built-in Content', 'Compliance', 'Active', 'Weekly'],
  ['Price Index Deviation Monitor', 'Coupa Built-in Content', 'Market Intelligence', 'Active', 'Daily'],
  ['Autonomous Sourcing Event Creation', 'Coupa Built-in Content', 'Sourcing', 'Preview', 'On demand'],
  ['Supplier Risk Reassessment', 'Coupa Built-in Content', 'Supplier Risk', 'Active', 'Monthly'],
  ['Invoice Variance Triage', 'NorthStar Pharma', 'Accounts Payable', 'Active', 'Daily'],
  ['Certificate Expiry Watch', 'NorthStar Pharma', 'Supplier Management', 'Active', 'Weekly'],
];

const fragSignal = () => signalById('supplier-fragmentation-it-hardware');

/** The draft's name, wherever it is shown — the banner, the library row, the
    toasts and the dashboard's byline all read the edited one. */
const draftName = () => state.agentEdits.name.trim() || FRAG_AGENT.copyName;

/** The draft's Instructions as the textarea holds them: the frame types the
    numbers into the field, so the numbering is part of the text rather than a
    list marker the way the read-only view renders it. */
const draftInstructions = () => state.agentEdits.instructions
  || FRAG_AGENT.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n');

/** The library's rows: the Navi-created agent and your copy lead, then AGENTS. */
const agentRows = () => (nsExists() ? [[NS_AGENT_NAME, 'Jason Wills', 'Spend Analysis', nsAgentStatus(),
  'Weekly', 'agent-navi-signal']] : [])
  .concat(state.agentCopied ? [[draftName(), 'Jason Wills', 'Spend Analysis',
    state.agentRun ? 'Active' : 'Draft', 'Monthly', 'agent-copy']] : [])
  .concat(AGENTS);

SCREENS['agent-studio'] = {
  nav: 'Agent Studio',
  render: () => `
    <div class="page-head"><h1>Agent Studio</h1><span class="spacer"></span>
      ${searchbox('Search Agents', 'searchbox--pill')}
      ${btn('New Agent', { kind: 'primary', lg: true, icon: 'add', act: 'noop' })}</div>
    <p class="subtle-note">Agents run continuously against your spend data, creating opportunities
      and raising signals. Built-in agents can be copied and refined for your own categories.</p>
    <div class="table-wrap">
      <div class="table-wrap__head"><h3>All Agents</h3>
        <span class="muted">Showing ${agentRows().length} agents</span></div>
      ${table(['Agent', 'Owner', 'Domain', 'Status', 'Schedule', 'Actions'],
        agentRows().map(([name, owner, domain, status, freq, route]) => ({
            cells: [
              cell(route
                ? `<span class="row-link" data-act="go" data-arg="${route}">${esc(name)}</span>`
                : esc(name), 'name'),
              cell(esc(owner)), cell(esc(domain)),
              cell(`<span class="status status--${status === 'Active' ? 'completed'
                : status === 'Draft' ? 'new' : 'viewed'}">${esc(status)}</span>`),
              cell(esc(freq)),
              cell(route
                ? `<button class="link" data-act="go" data-arg="${route}">Open</button>`
                : '<button class="link" data-act="noop">Open</button>'),
            ],
          })))}
      ${pager(`Showing 1 - ${agentRows().length} out of ${agentRows().length}`, 'Page 1 of 1')}
    </div>`,
};

/** One `Text Area Field` of the Agent Configuration card: a small label over
    read-only prose. The Figma renders the value in `text/secondary`, which is
    what makes the whole card read as a record rather than a form. */
function agentField(label, value, opts = {}) {
  const { mark = '' } = opts;
  /* An array of strings is the Figma's numbered instruction list; anything else
     is a single paragraph. */
  const body = Array.isArray(value)
    ? `<ol class="agent-field__steps">${value.map((v) => `<li>${esc(v)}</li>`).join('')}</ol>`
    : `<p class="agent-field__value">${esc(value)}</p>`;
  return `<div class="agent-field">
    <span class="agent-field__label">${esc(label)}${mark}</span>
    ${body}
  </div>`;
}

/** One of the four collapsible blocks below Agent Configuration. Each is a
    heading with a chevron over a borderless Type / Name table — the same
    `.sd-block` collapse the signal drawer uses, so the chevron behaves the way
    it does everywhere else. `action` adds the Figma's row-action column. */
function agentBlock(title, cols, rows, opts = {}) {
  const { extra = '', action = false } = opts;
  /* The Figma gives Type a fixed narrow track and lets the rest fill; the
     Actions column is a single glyph pinned right. */
  const heads = cols.map((label, i) => ({ label, cls: i === 0 ? 'col-type' : '' }))
    .concat(action ? [{ label: 'Actions', cls: 'col-act' }] : []);
  return `<section class="card agent-block sd-block">
    <div class="sd-block__head" data-act="collapse">
      <h4>${esc(title)}</h4><span class="spacer"></span>
      <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
    <div class="sd-block__body">
      ${extra}
      ${table(heads, rows.map((r) => ({
        cells: r.map((v, i) => cell(esc(v), i === 0 ? 'name' : ''))
          .concat(action
            ? [cell(`<button class="icon-btn icon-btn--quiet" data-act="noop"
                aria-label="Configure">${mi('settings', 'mi--sm')}</button>`)]
            : []),
      })))}
    </div>
  </section>`;
}

SCREENS['agent-fragmentation'] = {
  nav: 'Agent Studio',
  render: () => {
    const A = FRAG_AGENT;
    const copied = state.agentCopied;
    return `
    <nav class="breadcrumb">
      <a href="#/agent-studio" data-act="go" data-arg="agent-studio">Agents</a>
      <span class="sep">/</span><span>${esc(A.name)}</span></nav>

    <div class="agent-bar">
      <!-- The frame pairs a Draft tab with an Active one. This page is the
           shipped agent, so Active is always the selected one; Draft is where
           your copy lives, and there is nothing behind it until you make one. -->
      <div class="tabs tabs--inline" role="tablist">
        <button role="tab" aria-selected="false" class="${copied ? '' : 'is-off'}"
          ${copied ? 'data-act="go" data-arg="agent-copy"' : 'data-act="noop"'}>Draft</button>
        <button role="tab" aria-selected="true" class="active" data-act="noop">Active</button>
      </div>
      <span class="spacer"></span>
      ${btn('Copy', { kind: 'outline', act: 'overlay', arg: 'copy-agent', icon: 'content_copy' })}
      ${btn('Deactivate', { kind: 'outline', act: 'noop' })}
      ${btn('Edit', { kind: 'primary', icon: 'edit', act: 'edit-agent' })}
    </div>

    <div class="agent-view">
      <aside class="agent-side">
        <!-- 169:25874 Supplier Search — the agent's identity card: a gradient
             header with the patterned overlay, the avatar straddling its edge,
             then status / title / blurb. -->
        <section class="card agent-id">
          <div class="agent-id__hero">
            <span class="agent-id__pattern" aria-hidden="true"></span>
          </div>
          <!-- The glyph is inset within its 88px box in the Figma, which is
               exactly the vector's natural 66×57 — so it is sized, not scaled. -->
          <div class="agent-id__avatar">
            <img src="assets/agent-sparkle.svg" alt="" width="66" height="57">
          </div>
          <div class="agent-id__body">
            <span class="status status--completed">Active</span>
            <h3>${esc(A.name)}</h3>
            <p>${esc(A.blurb)}</p>
          </div>
        </section>

        <!-- 169:25900 Supplier Search Texts — the metadata stack. -->
        <section class="card agent-meta">
          ${A.meta.map(([label, value]) => agentField(label, value)).join('')}
        </section>
      </aside>

      <div class="agent-main">
        ${agentCfgHTML()}
        ${agentBlocksHTML()}
      </div>
    </div>`;
  },
};

/* --- 227:20527 the copied agent ------------------------------------------
   The draft. Where the view mode is a record, this is a form: the frame gives
   it a blue banner with the breadcrumb and `Edit Agent: <name>` in it, a
   vertical stepper down the left, and the agent's own fields on the right —
   Agent Profile, then Agent Configuration, then the same blocks the view mode
   shows. The parameters live here rather than in the view mode because
   refining them is the whole reason the copy exists.

   Save is the end of signal 5's action: it publishes the draft, so it lands on
   the CFO Dashboard where its opportunities appear. */

const AGENT_STEPS = [['Agent Definition', ''], ['Agent Setup', 'Optional'], ['Test', ''],
  ['Activate', '']];

/** The frame's numbered stepper down the left of the draft. Nothing behind the
    later steps in a prototype, so they are shown as the state they are in —
    numbered, greyed and not clickable — rather than as dead links. */
function vstepper(steps, current) {
  return `<nav class="vstep" aria-label="Agent setup steps">
    ${steps.map(([label, hint], i) => `
      <div class="vstep__row${i === current ? ' is-current' : ''}"
        ${i === current ? 'aria-current="step"' : ''}>
        <span class="vstep__dot">${i + 1}</span>
        <span class="vstep__label">${esc(label)}${hint
          ? `<span class="vstep__hint">${esc(hint)}</span>` : ''}</span>
      </div>`).join('')}
  </nav>`;
}

/** One field of the draft's form. Everything is a real control here — this is
    the state where the agent is edited — and `field` marks the two the demo
    writes back, Agent Name and Instructions. */
function agentInput(label, value, opts = {}) {
  const { req = false, help = '', rows = 0, field = '', ph = '', tall = false } = opts;
  const attrs = `${field ? ` data-field="${field}"` : ''}${ph ? ` placeholder="${esc(ph)}"` : ''}`;
  return `<div class="field agent-input${tall ? ' agent-input--tall' : ''}">
    <span class="field__label">${esc(label)}${req ? '<span class="req">*</span>' : ''}</span>
    ${rows
      ? `<textarea class="agent-input__control" rows="${rows}"
        aria-label="${esc(label)}"${attrs}>${esc(value)}</textarea>`
      : `<input class="agent-input__control" value="${esc(value)}"
        aria-label="${esc(label)}"${attrs}>`}
    ${help ? `<span class="agent-help">${mi('help_outline', 'mi--xs')}${esc(help)}</span>` : ''}
  </div>`;
}

/** Instructions is the one field long enough to outgrow its own box, and its
    wrapping changes with the width, so a row count can only ever be right at
    one size. Grow it to whatever it holds instead — on render, on every edit
    and on resize. */
function autosizeAgentInputs() {
  document.querySelectorAll('.agent-input--tall .agent-input__control').forEach((el) => {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  });
}

/** Agent Configuration, in whichever state the page is in: prose in the view
    mode, the same three fields as controls in the draft. */
function agentCfgHTML(draft, A = FRAG_AGENT) {
  if (!draft) {
    return `<section class="card agent-cfg">
      <h4>Agent Configuration</h4>
      <div class="agent-cfg__body">
        ${agentField('Expertise', A.expertise)}
        ${agentField('Guardrails', A.guardrails)}
        ${agentField('Instructions', A.instructions)}
      </div>
    </section>`;
  }
  return `<section class="card agent-cfg">
    <h4>Agent Configuration</h4>
    <div class="agent-form">
      ${agentInput('Expertise', A.expertise, { rows: 4,
        help: 'Enter the domain or skill area this agent specializes in.' })}
      ${agentInput('Instructions', draftInstructions(), { rows: 9, field: 'instructions',
        tall: true, help: 'One numbered step per line. The agent follows them in order.' })}
      ${agentInput('Guardrails', A.guardrails, { rows: 4,
        ph: 'Enter something an agent should NOT do, or something it should always do.' })}
    </div>
  </section>`;
}

/** The collapsible blocks under Agent Configuration, shared by both states. */
function agentBlocksHTML(A = FRAG_AGENT) {
  return `
    ${agentBlock('Knowledge', ['Type', 'Name'], A.knowledge)}

    ${agentBlock('Tools', ['Type', 'Name'], A.tools, {
      extra: `<div class="toggle-card agent-toggle">
        <span class="switch on" role="switch" aria-checked="true" data-act="noop"></span>
        <div class="toggle-card__body"><b>Access all Coupa tools</b>
          <span>Allow the agent to use any Coupa tool required to complete the task. When
            disabled, it allows the agent to use only tools that you select.</span></div>
      </div>`,
    })}

    ${agentBlock('Triggers', A.triggerCols || ['Type', 'Details'], A.triggers, { action: true })}

    ${agentBlock('Agents', ['Type', 'Name'], A.agents)}`;
}

SCREENS['agent-copy'] = {
  nav: 'Agent Studio',
  render: () => {
    const A = FRAG_AGENT;
    const name = draftName();
    return `
    <div class="agent-banner">
      <nav class="breadcrumb">
        <a href="#/agent-studio" data-act="go" data-arg="agent-studio">Agents</a>
        <span class="sep">/</span><span>${esc(name)}</span></nav>
      <h1>Edit Agent: ${esc(name)}</h1>
    </div>

    <div class="agent-edit">
      ${vstepper(AGENT_STEPS, 0)}

      <div class="agent-edit__main">
        <div class="card agent-mode">${mi('smart_toy', 'mi--20 mi--ai')}
          <div class="agent-mode__body"><b>Autonomous</b>
            <span>Agent is scheduled to trigger in the background.</span></div>
        </div>

        <section class="card agent-cfg">
          <div class="agent-cfg__head"><h4>Agent Profile</h4><span class="spacer"></span>
            <div class="agent-facts">
              ${agentField('Version', A.draftVersion)}
              ${agentField('Model', A.model)}
            </div>
          </div>
          <div class="agent-form">
            ${agentInput('Agent Name', name, { req: true, field: 'name',
              help: 'Name displayed in the Catalog.' })}
            ${agentInput('Description', A.copyBlurb, { req: true, rows: 3,
              help: 'Displayed in the Catalog to give users quick context while browsing.' })}
          </div>
        </section>

        ${agentCfgHTML(true)}

        ${agentBlocksHTML()}

        <div class="agent-foot">
          ${btn('Cancel', { kind: 'secondary', act: 'go', arg: 'agent-fragmentation' })}
          <span class="spacer"></span>
          ${btn('Save', { kind: 'primary', act: 'save-agent' })}
        </div>
      </div>
    </div>`;
  },
};

/* ===========================================================================
   Reports → CFO Dashboard - Summary
   ---------------------------------------------------------------------------
   The full path in the script is Reports → Analytics → Coupa Built-in Content →
   Spend Management → CFO Dashboard → CFO Dashboard - Summary. Reports links
   straight to the summary rather than making the demo click through five index
   pages that have nothing else on them; the dashboard's breadcrumb still shows
   the whole path, so where it sits is not lost.
   ======================================================================== */

const REPORT_GROUPS = [
  ['Analytics', [{ label: 'CFO Dashboard - Summary', route: 'cfo-dashboard',
    hint: 'Coupa Built-in Content / Spend Management' }, 'Procurement Performance',
    'Supplier Diversity Summary', 'Savings Realisation']],
  ['Spend Management', ['Spend by Category', 'Spend by Supplier', 'Spend by Business Unit',
    'Off-Contract Spend']],
  ['Sourcing & Contracts', ['Sourcing Pipeline', 'Contract Expiry Forecast', 'Award Compliance']],
  ['Suppliers', ['Supplier Scorecards', 'Risk Register', 'Certificate Expiry']],
  ['Accounts Payable', ['Invoice Aging', 'Payment Terms Compliance', 'Early Payment Discounts']],
  ['My Reports', ['Recently Viewed', 'Scheduled Reports', 'Shared With Me']],
];

SCREENS.reports = {
  nav: 'Reports',
  subnav: () => reportsSubnav('Reports'),
  render: () => `
    <div class="page-head"><h1>Reports</h1><span class="spacer"></span>
      ${searchbox('Search Reports', 'searchbox--pill')}
      ${btn('New Report', { kind: 'secondary', lg: true, icon: 'add', act: 'noop' })}</div>
    <p class="subtle-note">Analytics, dashboards and built-in content across spend, sourcing and
      suppliers.</p>
    <div class="setup-cols">
      ${[0, 1, 2].map((col) => `<div>${REPORT_GROUPS
        .filter((_, i) => i % 3 === col)
        .map(([title, links]) => `<div class="setup-group"><h4>${esc(title)}</h4><ul>
            ${links.map((l) => typeof l === 'string'
              ? `<li>${esc(l)}</li>`
              : `<li><a href="#/${l.route}" data-act="go" data-arg="${l.route}"
                  ><b>${esc(l.label)}</b></a>${l.hint
                    ? `<span class="report-hint">${esc(l.hint)}</span>` : ''}</li>`
            ).join('')}</ul></div>`).join('')}</div>`).join('')}
    </div>`,
};

/* The dashboard's own analytics tiles (207:26864). The reference is a live
   Coupa Analytics dashboard with placeholder data in it — several series read
   0.00 K and one change reads -100.0%, which is a half-loaded query rather than
   anything a CFO would look at. So the layout, the chart types and the axes are
   the reference's; the figures are this demo's, scaled off the $48.2M total
   spend the KPI strip already claims. Doing it the other way round would put a
   dashboard on screen that contradicts the rest of the prototype. */

/** Trailing 12-month spend by quarter, with the quarter-on-quarter change on
   its own axis. Values are in $M; the QoQ line is a percentage. */
const CFO_QUARTERS = [
  ['2025-Q3', 21.4, 2.8],
  ['2025-Q4', 26.9, 25.7],
  ['2026-Q1', 24.1, -10.4],
  ['2026-Q2', 24.1, 0.1],
  ['2026-Q3', 22.6, -6.2],
];

/** This trailing 12 months against the prior 12, by quarter — the pairing the
    reference draws as a blue bar beside a grey one. Values in $M. */
const CFO_YOY = [
  ['Q1', 24.1, 22.6],
  ['Q2', 24.1, 25.9],
  ['Q3', 22.6, 24.4],
  ['Q4', 26.9, 23.7],
];

/** Spend by account, descending — the Pareto. Values in $M; the cumulative
    share is computed from them. The tail is grouped as Other, as in the
    reference, so the curve still reaches 100%. */
const CFO_ACCOUNTS = [
  ['Meridian Technology Group', 8.4], ['Coastal Chem Supply', 6.9],
  ['Ardent Polymer Works', 5.8], ['Vantage IT', 4.6], ['Northwind Logistics', 4.1],
  ['Blue Ridge Systems', 3.4], ['Halcyon Digital Supply', 2.8],
  ['Pinnacle Freight Partners', 2.4], ['Stonebridge Packaging', 2.1],
  ['Ironwood Computing', 1.7], ['Crestline Facilities', 1.5],
  ['Solvay Reagents Ltd', 1.2], ['Other (74 accounts)', 3.2],
];

/** Spend by commodity, descending — the second Pareto. Values in $M. */
const CFO_COMMODITIES = [
  ['2361 - Professional Services', 6.2], ['2130 - Logistics & Freight', 5.9],
  ['1430 - Industrial Chemicals', 4.3], ['2230 - Packaging', 2.9],
  ['2340 - IT Hardware', 1.8], ['2220 - Maintenance Services', 1.6],
  ['2310 - Administrative Services', 1.4], ['2120 - Freight', 1.1],
  ['1340 - Pallets', 0.9], ['1400 - Production Materials', 0.7],
  ['2230 - MRO Supplies', 0.6], ['Other (18 commodities)', 1.8],
];

/** A percentage written as data (`70%`, `97%`) read back as a number. */
const cfoPct = (v) => Number(String(v).replace(/[^0-9.]/g, '')) || 0;

/** The CFO Dashboard's own KPI strip. Fixed figures — the dashboard is the
    payoff moment for the fragmentation story, not a live analytics surface. */
const CFO_KPIS = [
  { id: 'cfo-spend', label: 'Total Spend (H1 2026)', value: '$48.2M', peer: '$51.6M',
    delta: '3.1%', dir: 'down' },
  { id: 'cfo-savings', label: 'Realised Savings', value: '$3.4M', peer: '$2.8M',
    delta: '9.4%', dir: 'up' },
  { id: 'cfo-contract', label: 'Contract Coverage', value: '78%', peer: '81%',
    delta: '1.2%', dir: 'down' },
  { id: 'cfo-suppliers', label: 'Active Suppliers', value: '1,284', peer: '1,105',
    delta: '2.6%', dir: 'up' },
];

SCREENS['cfo-dashboard'] = {
  nav: 'Reports',
  subnav: () => reportsSubnav('Dashboards'),
  render: () => {
    const s = fragSignal();
    const f = (s && s.fragmentation) || {};
    const regions = f.regions || [];
    /* The consolidation goal is the regions' own — every opportunity the agent
       created is aimed at the same share, so the tile reads it off the data
       rather than restating it, and the drawer and the chart cannot disagree. */
    const goal = regions.length ? cfoPct(regions[0][3]) : 97;
    /* The opportunities themselves exist only once the refined draft has been
       saved — before that the concentration is a fact about the category and the
       chart states it, but there is nothing published against it yet. Saving the
       agent is what puts the four regional opportunities, and the money they
       carry, under the chart. */
    const showOpps = state.agentRun && regions.length;
    return `
    <nav class="breadcrumb">
      <a href="#/reports" data-act="go" data-arg="reports">Reports</a>
      <span class="sep">/</span><span>Analytics</span>
      <span class="sep">/</span><span>Coupa Built-in Content</span>
      <span class="sep">/</span><span>Spend Management</span>
      <span class="sep">/</span><span>CFO Dashboard</span>
      <span class="sep">/</span><span>CFO Dashboard - Summary</span></nav>
    <div class="page-head">
      <button class="back" data-act="back" aria-label="Back">${mi('arrow_back')}</button>
      <h1>CFO Dashboard - Summary</h1><span class="spacer"></span>
      ${btn('Export', { kind: 'secondary', lg: true, icon: 'download', act: 'noop' })}</div>

    <!-- Top of the dashboard: laptop supplier concentration, region by region.
         This is where the demo comes for its payoff, and it is the refined
         agent's own scope — laptops, broken down by region — so the chart says
         what the agent was re-scoped to say. One bar per region is the share of
         that region's laptop spend the top two suppliers already hold; the
         dashed line is the goal every one of them is aimed at, and the gap
         between the two is the opportunity the agent created there. -->
    <section class="dash-grid dash-grid--top">
      ${dashTile('Laptop Supplier Concentration by Region', `
        ${dashBarChart({
          label: 'Share of each region’s laptop spend held by its top two suppliers, against '
            + `the ${goal}% consolidation goal`,
          yTitle: 'Top 2 Supplier Share', xTitle: 'Region',
          /* The percentage is the bar's own label: read against a goal near the
             top of the axis, how far short each region falls is the number the
             reader wants, and it is easier to take off the bar than off the
             ticks. */
          bars: regions.map((r) => [r[0], cfoPct(r[2]), r[2]]),
          yMax: 100, ref: goal,
          yTicks: [[1, '100%'], [0.75, '75%'], [0.5, '50%'], [0.25, '25%'], [0, '0%']],
          /* Each bar is one published opportunity, so each bar opens it: the
             Opportunities workbench, filtered to that region. Only once the
             agent has been saved — before that the bars are a fact about the
             category and there is no opportunity behind them to open. */
          barAct: showOpps ? 'opp-drill' : null,
          barHint: (region) => `Open the ${region} laptop consolidation `
            + 'opportunity in the Opportunities workbench',
        })}
        ${dashLegend([['Top 2 Supplier Share', DASH_BLUE, 'bar'],
          [`Consolidation Goal (${goal}%)`, DASH_REF, 'line']])}
        ${showOpps ? `<div class="dash-tile__table">${table(
          ['Region', 'Laptop Spend', 'Top 2 Share', 'Goal', 'Suppliers',
            { label: 'Addressable', cls: 'change' }],
          regions.map((r) => ({
            cells: [cell(esc(r[0]), 'name'), cell(esc(r[1])), cell(esc(r[2])),
              cell(esc(r[3])), cell(esc(r[4])), cell(`<b>${esc(r[5])}</b>`, 'change')],
          })))}</div>` : ''}`, {
        /* No note and no action. The period is already on the page head, and
           what the saved agent published is legible in the table it puts under
           the chart rather than announced beside the title. */
        wide: true,
      })}
    </section>

    <!-- The dashboard proper (207:26864): a column of single figures beside the
         quarterly combo and the year-on-year pair, then the two Paretos across
         the full width. The reference's own grid, at the widths this prototype's
         page gives it. -->
    <section class="dash-grid">
      <div class="dash-figs">
        ${dashFigure('Trailing 12-Month Spend', '$95.7M', { sub: 'Oct 2025 to Sep 2026' })}
        ${dashFigure('YoY Change in Spend', '−1.4%', { tone: 'good',
          sub: 'vs $97.1M prior 12 months' })}
        ${dashFigure('Average Quarterly Spend', '$23.9M', { sub: 'Across 4 quarters' })}
      </div>

      ${dashTile('Quarterly Spending Trends', `
        ${dashComboChart({
          label: 'Invoice spend by quarter with quarter-on-quarter change',
          yTitle: 'Invoice Spend', xTitle: 'Invoice Date',
          bars: CFO_QUARTERS.map(([, v]) => v / 30),
          /* The QoQ axis runs −20% to +30%, so zero sits where the change
             actually crosses rather than on the floor of the chart. */
          line: CFO_QUARTERS.map(([, , q]) => (q + 20) / 50),
          yTicks: [[1, '$30.0M'], [0.75, '$22.5M'], [0.5, '$15.0M'], [0.25, '$7.5M'], [0, '$0']],
          rTitle: 'QoQ Change',
          rTicks: [[1, '30%'], [0.8, '20%'], [0.6, '10%'], [0.4, '0%'], [0.2, '−10%'], [0, '−20%']],
          xLabels: CFO_QUARTERS.map(([q]) => q),
        })}
        ${dashLegend([['Invoice Spend', DASH_BLUE, 'bar'], ['QoQ Change', DASH_LINE, 'line']])}`)}

      ${dashTile('YoY Spend Comparison', `
        ${dashGroupedChart({
          label: 'Trailing twelve month spend against the prior twelve months, by quarter',
          yTitle: 'Invoice Spend', xTitle: 'Quarter',
          groups: CFO_YOY.map(([q, a, b]) => [q, a / 30, b / 30, `$${a.toFixed(1)}M`,
            `$${b.toFixed(1)}M`]),
          yTicks: [[1, '$30.0M'], [0.75, '$22.5M'], [0.5, '$15.0M'], [0.25, '$7.5M'], [0, '$0']],
          xLabels: CFO_YOY.map(([q]) => q),
        })}
        ${dashLegend([['Trailing 12-Month Spend', DASH_BLUE, 'bar'],
          ['Prior 12 Months', DASH_GREY, 'bar']])}`)}

      ${dashTile('Spend in Top Accounts', `
        ${dashParetoChart({
          label: 'Invoice spend by account, descending, with cumulative share',
          yTitle: 'Invoice Spend', xTitle: 'Account Name', tilt: true,
          bars: CFO_ACCOUNTS.map(([, v]) => v), yMax: 10,
          yTicks: [[1, '$10.0M'], [0.75, '$7.5M'], [0.5, '$5.0M'], [0.25, '$2.5M'], [0, '$0']],
          rTitle: '% Running Total',
          rTicks: [[1, '100%'], [0.75, '75%'], [0.5, '50%'], [0.25, '25%'], [0, '0%']],
          xLabels: CFO_ACCOUNTS.map(([n]) => n),
        })}
        ${dashLegend([['Invoice Spend', DASH_BLUE, 'bar'],
          ['% Running Total', DASH_LINE, 'line']])}`, { wide: true })}

      ${dashTile('Top Commodity of Spend', `
        ${dashParetoChart({
          label: 'Invoice spend by commodity, descending, with cumulative share',
          yTitle: 'Invoice Spend', xTitle: 'Commodity', tilt: true,
          bars: CFO_COMMODITIES.map(([, v]) => v), yMax: 7,
          yTicks: [[1, '$7.0M'], [0.75, '$5.25M'], [0.5, '$3.5M'], [0.25, '$1.75M'], [0, '$0']],
          rTitle: '% Running Total',
          rTicks: [[1, '100%'], [0.75, '75%'], [0.5, '50%'], [0.25, '25%'], [0, '0%']],
          xLabels: CFO_COMMODITIES.map(([n]) => n),
        })}
        ${dashLegend([['Invoice Spend', DASH_BLUE, 'bar'],
          ['% Running Total', DASH_LINE, 'line']])}`, { wide: true })}
    </section>

    <section class="section section--panel">
      <div class="section__head"><h4>Key Indicators</h4>
        <span class="muted">(Period: H1 2026)</span></div>
      <div class="grid-metrics">${CFO_KPIS.map((m) => metricTile(m)).join('')}</div>
    </section>

    <section class="table-wrap">
      <div class="table-wrap__head"><h3>Spend by Category</h3>
        ${btn('View All', { kind: 'outline', sm: true, icon: 'format_list_bulleted',
          act: 'noop' })}</div>
      ${table(['Category', 'Spend (H1 2026)', 'vs Prior Period', 'Suppliers', 'Contract Coverage'], [
        ['IT Hardware', '$1,789,520', '+4.2%', '28', '61%'],
        ['Industrial Chemicals', '$4,318,900', '−7.8%', '19', '88%'],
        ['Packaging', '$2,946,400', '+1.1%', '24', '79%'],
        ['Professional Services', '$6,204,750', '+9.6%', '112', '54%'],
        ['Logistics & Freight', '$5,872,300', '−2.4%', '31', '83%'],
      ].map(([cat, spend, vs, sup, cov]) => ({
        cells: [cell(esc(cat), 'name'), cell(esc(spend)),
          cell(`<span class="delta delta--${vs.startsWith('+') ? 'down' : 'up'}">${esc(vs)}</span>`),
          cell(esc(sup)), cell(esc(cov))],
      })))}
      ${pager('Showing 1 - 5 out of 5', '1 of 1')}
    </section>`;
  },
};

/* --- the drafted sourcing event (212:53121) -------------------------------
   Where Generate Sourcing Event lands: the event itself, open in Draft, with
   the line items the agent filled in. The reference is a Coupa Sourcing page,
   so the shape is its shape — the event header with its journey, the Details
   tab, and the Items and Services grid inside a lot band — but it is built out
   of this prototype's own tokens rather than the reference's legacy greys, the
   way every other page here is.

   Base Price is the one field left empty, exactly as the frame leaves it. That
   is not an omission: it is the question the Analytics Agent answers, so the
   sparkle beside it hands the field to Navi (see naviPriceBeats). */

const SE_JOURNEY = ['Draft', 'Production', 'Evaluation Pending', 'Approval Pending',
  'Act on award'];

const SE_TABS = ['Settings', 'Timeline', 'Details', 'Suppliers', 'Evaluation', 'Messages'];

/* --- the event's arithmetic ----------------------------------------------
   Three totals and one bid, all derived. Every figure on this event is authored
   the way the page prints it ('180,000', '$1.83'), so reading one back is
   stripping off what is not a number — and once read, a bid's total, its saving
   and the bar it draws in the chat all come out of the same two arrays. Nothing
   is authored twice, so nothing can disagree.

   Two baselines matter and they are not the same number. `base` is what the
   category is paying today, the last purchase price — the event's own Base
   Price, and so what a bid saves against. `bench` is the market benchmark,
   where the index has moved to, and so the floor a bid is judged by rather than
   asked for. The whole point of the signal is the distance between them. */
const seNum = (v) => Number(String(v == null ? '' : v).replace(/[^0-9.]/g, '')) || 0;
const seQty = (ln) => seNum((ln.draft || {}).quantity);
const seMoney = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const seUSD = (n) => `${Math.round(n).toLocaleString('en-US')}.00 USD`;
const sePct = (n, d = 1) => `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(d)}%`;

/** The event this page is about. One signal owns it, and everything that reads
    it (the page, the drawer, the chat) asks here rather than keeping a copy.
    `state.event.signalId` says which signal drafted the event currently on the
    page — Price Index Decreased: Bulk Solvent to begin with, since that is the
    only one with an event until Low Pre-Approved Contract Spend's own
    `Create Sourcing Event` hands off to Navi too (see `navi-commit`). A signal
    that drafts more than one event (`sourcingEvents`) picks one by
    `state.event.part` instead of carrying a single `sourcing` — see
    `se-switch-part`. */
function seSourcing() {
  const s = signalById(state.event.signalId || 'price-drop-bulk-solvent') || {};
  return s.sourcingEvents ? (s.sourcingEvents[state.event.part || 0] || {}) : (s.sourcing || {});
}

/** What the event totals if every line is priced at `unit(line, index)`. */
const seTotal = (lines, unit) =>
  lines.reduce((t, ln, i) => t + (Number(unit(ln, i)) || 0) * seQty(ln), 0);

/** One bid, resolved against both baselines: what it comes to, what it saves
    against what the category pays today (which is the event's own base price),
    and how far it sits above the market benchmark. */
function seBid(ev, i) {
  const lines = ev.lines || [];
  const b = (ev.bids || [])[i] || { units: [] };
  const base = seTotal(lines, (ln) => seNum((ln.price || {}).last));
  const bench = seTotal(lines, (ln) => seNum((ln.price || {}).rec));
  const total = seTotal(lines, (ln, j) => b.units[j]);
  return { ...b, i, base, bench, total,
    save: base - total,
    savePct: base ? (base - total) / base * 100 : 0,
    gapPct: bench ? (total - bench) / bench * 100 : 0,
    /* What the whole of the index's decline would be worth on this event: the
       number a bid is generous or stingy against. */
    impliedPct: base ? (base - bench) / base * 100 : 0 };
}

const seBids = (ev) => (ev.bids || []).map((_, i) => seBid(ev, i));

/** The response open on top of the event, resolved, or null for the event
    itself. */
function seOpenBid() {
  const i = state.event.response;
  return i == null ? null : seBid(seSourcing(), i);
}

/** The event's tabs. A live event has two a draft does not — an award to make
    and the responses to make it from, which is where the reference puts them,
    before Messages — and an open response adds one more, named after itself
    (233:26576). */
function seTabs() {
  const tabs = state.event.status === 'Draft' ? SE_TABS.slice()
    : SE_TABS.slice(0, -1).concat('Award', 'Responses', 'Messages');
  const r = seOpenBid();
  return r ? tabs.concat(`${r.supplier} - ${r.ref}`) : tabs;
}

/** One field of the Items and Services grid. Nothing here is a real control —
    the whole page is a record of what the agent filled in — so an empty field
    renders as the empty control it is, which is what makes the filled ones
    read as filled. `spark` turns the label into a hand-off to Navi: the line
    index for Base Price in the draft, and the bid on the response.  */
function seField(label, value, opts = {}) {
  const { req = false, int = false, kind = 'input', ph = '', spark = null,
    sparkAct = 'navi-price',
    sparkLabel = 'Recommend a base price for this line with Navi' } = opts;
  const empty = !value;
  return `<div class="field se-field">
    <span class="field__label">${req ? '<span class="req">*</span>' : ''}${
      int ? '<span class="se-dagger">‡</span>' : ''}${esc(label)}${spark === null ? ''
      : `<button class="se-spark" data-act="${sparkAct}" data-arg="${esc(spark)}"
        aria-label="${esc(sparkLabel)}"
        >${mi('auto_awesome', 'mi--xs mi--ai')}</button>`}</span>
    ${kind === 'link'
      ? `<button class="link se-field__link" data-act="noop">${esc(value)}</button>`
      : `<span class="field__control is-plain${empty ? ' is-empty' : ''}" data-act="noop">
        <span class="se-field__value">${esc(empty ? ph : value)}</span>
        <span class="spacer"></span>
        ${kind === 'select' ? mi('expand_more', 'mi--sm')
          : kind === 'date' ? mi('calendar_month', 'mi--sm') : ''}</span>`}
  </div>`;
}

/** One line item, as the Details tab shows it: the row of line-level settings,
    then the field grid. The reference splits Quantity and Unit into one column
    of the four, which is what `.se-split` is. */
function seLineHTML(ln, i) {
  const d = ln.draft || {};
  const price = state.basePrice[i];
  return `<div class="se-line">
    <div class="se-line__top">
      <div class="field se-field">
        <span class="field__label"><span class="req">*</span>Type</span>
        <span class="se-radios">
          <span class="radio on" role="radio" aria-checked="true" data-act="noop"
            ><i></i>Item</span>
          <span class="radio" role="radio" aria-checked="false" data-act="noop"
            ><i></i>Service</span></span>
      </div>
      ${seField('Field Settings', 'Add', { kind: 'link' })}
      ${seField('Bonus-malus', 'Edit', { kind: 'link' })}
    </div>
    <div class="se-grid">
      ${seField('Name', ln.name)}
      ${seField('Commodity', d.commodity, { int: true })}
      ${seField('Coupa Commodity', d.coupaCommodity, { int: true })}
      ${seField('Description', d.description)}

      <div class="se-split">
        ${seField('Quantity', d.quantity, { req: true })}
        ${seField('Unit', d.unit, { req: true, kind: 'select' })}
      </div>
      ${seField('Base Price', price ? `$${price}` : '', { int: true, spark: i })}
      ${seField('Currency', d.currency, { req: true, kind: 'select' })}
      ${seField('Total Cost Formula', 'Add Formula', { kind: 'link' })}

      ${seField('Manufacturer Name', '')}
      ${seField('Manufacturer Part Number', '')}
      ${seField('Fiscal Code', '')}
      ${seField('Classification Of Goods', '')}

      ${seField('Need By Date', d.needBy, { kind: 'date', ph: 'MM/DD/YYYY' })}
      ${seField('Form', '', { kind: 'select' })}
      ${seField('Shipping Term', d.shipping, { kind: 'select' })}
      ${seField('Custom Field 19', '', { int: true })}

      ${seField('Request Line Items', '', { int: true })}
      ${seField('MMID', '', { int: true })}
      ${seField('Start Date', '', { int: true, kind: 'date', ph: 'MM/DD/YYYY' })}
      ${seField('Custom Field 14', '', { int: true })}
    </div>
  </div>`;
}

/* A pricing intelligence strip used to sit under each line's fields here — the
   last purchase price, the 12-month range, the benchmark and the trend, on a
   tinted band across the line, with a `View price trend` link at its end. It is
   gone: the legacy event page is a record of what the agent filled in, and a
   band of analytics across it read as a second product inside the first.

   The ✦ beside Base Price is the same hand-off to the Analytics Agent on the
   same line, and its Pricing Insights card answers with the last purchase price
   and the 12-month range, where the reader has asked for them rather than being
   shown them unasked. The trend the strip pointed at is the artifact that comes
   back with it. Only the market benchmark went with the strip: it is on the
   line's sourcing details in the review workspace, and it is what the Responses
   table reads every bid against once the event is live. */

/** A section of the Details tab, as the legacy page draws it: a 23px header with
    an orange glyph, a chevron at the far right, and a hairline underneath. No
    card, no surface — the section is a rule across the page.

    It keeps `sd-block` on the element because that is what the `collapse` action
    reaches for and what hides `sd-block__body`; `se-sect` only restyles it. */
function seSection(icon, title, body, opts = {}) {
  return `<section class="sd-block se-sect${opts.collapsed ? ' is-collapsed' : ''}">
    <div class="sd-block__head" data-act="collapse">${mi(icon, 'se-sect__icon')}
      <h4>${esc(title)}</h4><span class="spacer"></span>
      <span class="sd-chev">${mi(opts.collapsed ? 'expand_more' : 'expand_less', 'mi--sm')}</span>
    </div>
    <div class="sd-block__body">${body}</div>
  </section>`;
}

SCREENS['sourcing-draft'] = {
  /* Reached from a Spend Pulse signal, but the event itself belongs to Sourcing
     — so once Navi has drafted it, that is the main-menu item that is lit. */
  nav: 'Sourcing',
  /* 212:53146. Sourcing's own tabs, one level under the primary nav and drawn
     as a band across the window rather than as part of the page. `Events` is
     where the event we came from lives, so it is the one that is lit. */
  subnav: () => `<nav class="se-subnav" aria-label="Sourcing sections">
    <div class="se-subnav__row">
      <span class="se-subnav__item is-active" aria-current="page">Events</span>
      <button class="se-subnav__item" data-act="noop">Response Items</button>
    </div>
  </nav>`,
  render: () => {
    const ev = seSourcing();
    const origin = signalById(state.event.signalId) || {};
    const lines = ev.lines || [];
    const live = state.event.status !== 'Draft';
    const resp = seOpenBid();
    /* Base Total is the sum of what has actually been priced, so it opens at 0
       — the reference's own value — and answers each time Navi fills a line.
       Publishing prices whatever is left, because an event cannot go out with an
       empty base price (see `publish-event`). */
    const total = lines.reduce((sum, ln, i) => {
      const q = Number(String((ln.draft || {}).quantity || '').replace(/[^0-9.]/g, ''));
      return sum + (Number(state.basePrice[i] || 0) * (q || 0));
    }, 0);
    const tabs = seTabs();
    const active = resp ? tabs[tabs.length - 1] : live ? 'Responses' : 'Details';
    const at = Math.max(0, SE_JOURNEY.indexOf(state.event.status));
    /* `se-legacy` scopes the whole page. Everything inside it is Coupa's own
       older visual language rather than this prototype's tokens, and keeping
       that on one wrapper is what stops it leaking into the rest of the file. */
    const siblings = origin.sourcingEvents;
    const otherItem = siblings ? siblings[state.event.part ? 0 : 1].item : '';
    return `<div class="se-legacy">
    ${siblings && siblings.length > 1 ? `<div class="alert">
      ${mi('info', 'mi--sm')}
      <div class="alert__body"><div class="alert__text">Navi drafted <b>2 separate sourcing
        events</b> for this signal — MRO and Office Supplies don't belong in the same event.
        You're viewing <b>${state.event.part ? '2' : '1'} of 2</b>: ${esc(ev.item)}
        (${esc(ev.eventId)}).</div></div>
      <div class="alert__actions">${btn(`View ${esc(otherItem)}`,
        { kind: 'outline', sm: true, act: 'se-switch-part' })}</div>
    </div>` : ''}
    <div class="se-hero">
      <div class="se-hero__main">
        <div class="se-hero__title"><h1>Event- ${esc(ev.eventId || '')}</h1>
          ${live ? '<span class="se-state">Active</span>' : ''}
          <button class="link" data-act="noop">Edit</button></div>
        <div class="se-journey">
          ${SE_JOURNEY.map((label, i) => `<div class="se-jstep${i < at ? ' is-done' : ''}${
            i === at ? ' is-current' : ''}">
            <span class="se-jstep__dot">${i < at ? mi('check', 'mi--xs') : ''}</span>
            <span class="se-jstep__label">${esc(label)}</span>
          </div>`).join('')}
          <span class="se-journey__chev">${mi('expand_more', 'mi--20')}</span>
        </div>
      </div>
      <label class="field se-rev"><span class="field__label">Revisions</span>
        <span class="field__control" data-act="noop"><span>123 - Prod (Current)</span>
          <span class="spacer"></span>${mi('expand_more', 'mi--sm')}</span></label>
    </div>

    <div class="tabs se-tabs" role="tablist">
      ${tabs.map((t) => `<button role="tab" aria-selected="${t === active}"
        class="${t === active ? 'active' : ''}"
        data-act="${t === 'Responses' && resp ? 'se-response' : 'noop'}"
        ${t === 'Responses' && resp ? 'data-arg=""' : ''}>${esc(t)}</button>`).join('')}
    </div>

    ${resp ? seResponseHTML(ev, resp) : `
    ${seSection('attach_file', 'Attachments',
      '<p class="se-none">There are no attachments on this event</p>')}
    ${seSection('description', 'Forms',
      '<p class="se-none">There are no forms for this event</p>')}

    ${/* Once the event is live the responses are what you came for, so the line
          items fold away — which is where the reference has them (233:24650). */
      seSection('inventory_2', 'Items and Services', `
      <div class="se-toolbar"><span class="field__label">View</span>
        <span class="field__control is-plain" data-act="noop"><span>All Line Items</span>
          <span class="spacer"></span>${mi('expand_more', 'mi--sm')}</span>
        <span class="spacer"></span>
        ${btn('Add Line', { kind: 'outline', sm: true, icon: 'add', act: 'noop' })}</div>
      <div class="se-lots">
        <div class="se-lots__band">Items Not In Lots (${lines.length} items)</div>
        ${lines.map(seLineHTML).join('')}
        <div class="se-lots__foot">
          <span class="se-internal"><span class="se-dagger">‡</span>Internal field</span>
          <span class="spacer"></span>
          <span class="se-total"><span>Base Total</span>
            <b>${esc(total.toLocaleString('en-US'))} USD</b></span>
        </div>
      </div>`, { collapsed: live })}

    ${live ? seSection('how_to_vote', 'Responses', seResponsesHTML(ev)) : ''}

    ${seSection('how_to_reg', 'Approvals', live
      ? '<p class="se-none">Approvals are requested when an award is sent for approval.</p>'
      : '<p class="se-none">This event has no approvals yet. Approvals are requested when the '
      + 'event moves out of Draft into Production.</p>', { collapsed: true })}

    ${seSection('comment', 'Comments', `
      <div class="se-comment">
        <div class="se-textarea" data-act="noop">Add a comment for the event team…</div>
        <p class="mini-note">User Input</p>
        <div class="se-comment__acts">
          ${btn('Mute Comments', { kind: 'ghost', sm: true, icon: 'notifications_off',
            act: 'noop' })}
          <span class="spacer"></span>
          ${btn('Add Comment', { kind: 'secondary', act: 'noop' })}
        </div>
      </div>`, { collapsed: true })}

    ${seSection('history', 'History', `
      ${table(['When', 'Who', 'What'], [
        ...(live ? [['Oct 15, 2026 11:48 AM', 'Jason Wills',
          `Event ${ev.eventId || ''} published to Production and released to ${
            (ev.suppliers || []).length} invited suppliers`]] : []),
        ['Oct 15, 2026 11:42 AM', 'Navi (Autonomous Event Creation Agent)',
          `Event ${ev.eventId || ''} created in Draft with ${lines.length} line items`],
        ['Oct 15, 2026 11:42 AM', 'Navi (Autonomous Event Creation Agent)',
          `Invite list assembled from ${(ev.suppliers || []).length} ${ev.item || ''} suppliers`],
        ['Oct 15, 2026 11:41 AM', 'Jason Wills',
          `Sourcing event requested from signal “${origin.title || ''}”`],
      ].map(([when, who, what]) => ({
        cells: [cell(esc(when)), cell(esc(who), 'name'), cell(esc(what))],
      })))}`, { collapsed: true })}`}

    ${seFootHTML()}
    </div>`;
  },
};

/** The Responses tab of a live event (233:24738): every bid that has come back,
    in the reference's own columns and order, with the blue list toolbar above
    them. Base Price is what the event went to market at, Bid Price is what came
    back, and Savings is the difference, so the three money columns are one
    reading and the table needs nothing said above it. How far a bid sits from
    the market benchmark is the Navi analysis' job, off the ✦ in the response. */
function seResponsesHTML(ev) {
  const bids = seBids(ev);
  const sup = (ev.suppliers || []).length;
  return `
    <div class="se-rband">
      <span class="se-rband__btn">Export ${mi('expand_more', 'mi--sm')}</span>
      <span class="spacer"></span>
      <span class="se-rband__item">View</span>
      <span class="se-rband__sel">All ${mi('expand_more', 'mi--sm')}</span>
      <span class="se-rband__btn">Advanced</span>
      <span class="se-rband__search">Search<span class="spacer"></span>${
        mi('search', 'mi--sm')}</span>
    </div>
    ${table([{ label: 'Supplier', cls: 'name' }, 'Response Name', 'Submitted', 'Base Price',
      'Capacity', 'Bid Price', 'Savings', 'Awarded?', 'Disqualification', 'Actions'],
      bids.map((b) => ({
        cells: [
          cell(esc(b.supplier), 'name'),
          cell(`<button class="link" data-act="se-response" data-arg="${b.i}"
            >${esc(`${b.supplier} - ${b.ref}`)}</button>`),
          /* Ten columns is what the reference carries, which at this width
             leaves the money columns narrow enough to break a figure across two
             lines. Whole values matter more than fitting, so they hold and the
             table scrolls instead — only the two name columns wrap, as the
             reference has them. */
          cell(esc(b.submitted), 'se-rnw'),
          cell(esc(seUSD(b.base)), 'se-rnw'),
          cell(esc(b.capacity), 'se-rnw'),
          cell(esc(seUSD(b.total)), 'se-rnw'),
          cell(`<b>${esc(seUSD(b.save))}</b><span class="se-rsave">${
            esc(sePct(b.savePct))}</span>`, 'se-rnw'),
          cell('No'),
          cell(''),
          cell(`<button class="link" data-act="navi-bid" data-arg="${b.i}:0"
            >Analyze</button>`),
        ],
      })))}
    ${pager(`Showing 1 - ${bids.length} out of ${sup} invited`, 'Per page 15 | 45 | 90')}`;
}

/** One supplier's response, opened from the table (233:26576). The same three
    lines as the event, priced the way that supplier answered them, and the ✦
    beside Price per Unit is the hand-off: it is the one number on the page worth
    a second opinion, which is what the Analytics Agent gives it. */
function seResponseHTML(ev, r) {
  const lines = ev.lines || [];
  return `
    <p class="se-respon">Responded on ${esc(String(r.submitted).split(' ')[0])}</p>

    ${seSection('attach_file', 'Attachments',
      '<p class="se-none">There are no attachments on this response</p>')}
    ${seSection('description', 'Forms',
      '<p class="se-none">There are no forms on this response</p>')}

    ${seSection('inventory_2', 'Items and Services', `
      ${/* The reference puts `Send All Awards for Approval` here as well; on this
            page the action bar owns it (see seFootHTML), so what is left is the
            per-line award control, which stays disabled until a line is
            checked. */''}
      <div class="se-toolbar">
        <button class="btn btn--outline btn--sm se-btn is-disabled" disabled>Award${
          mi('expand_more', 'mi--xs')}</button>
        <span class="spacer"></span>
      </div>
      <div class="se-lots">
        <div class="se-lots__band">Items Not In Lots (${lines.length} items)</div>
        ${lines.map((ln, i) => seRespLineHTML(ln, i, r)).join('')}
        <div class="se-lots__foot">
          <span class="se-internal"><span class="se-dagger">‡</span>Internal field</span>
          <span class="spacer"></span>
          <span class="se-total"><span>Total</span><b>${esc(seUSD(r.total))}</b></span>
        </div>
      </div>`)}

    ${seSection('comment', 'Comments',
      '<p class="se-none">There are no comments on this response</p>', { collapsed: true })}`;
}

function seRespLineHTML(ln, i, r) {
  const d = ln.draft || {};
  const unit = r.units[i] || 0;
  return `<div class="se-line">
    <div class="se-rline">
      <span class="se-check" role="checkbox" aria-checked="false" data-act="noop"><i></i></span>
      <span class="se-rline__name">${esc(ln.name)}</span>
      <span class="spacer"></span>
      <span class="se-rline__amt"><b>${esc(seUSD(unit * seQty(ln)))}</b>
        <span>Expected Quantity x Price per Unit</span></span>
    </div>
    <div class="se-grid">
      ${seField('Expected Quantity', `${d.quantity} ${d.unit}`)}
      ${seField('Capacity', r.capacity, { int: true })}
      ${seField('Price per Unit', unit.toFixed(2), { spark: `${r.i}:${i}`,
        sparkAct: 'navi-bid',
        sparkLabel: `Analyze ${r.supplier}'s price for this line with Navi` })}
      ${seField('Currency', d.currency, { kind: 'select' })}
    </div>
  </div>`;
}

/** The action bar. Legacy Sourcing pins the event's actions to the bottom of the
    window rather than putting them at the foot of the page, so the band is fixed
    to the viewport and reaches both edges of it — which is why it is drawn here
    and not inside the page's own column.

    Its actions are the event's position in its life: a draft is published, a
    live event is revised or re-released, and a response is something you come
    back out of. The reference puts a live event's three actions in a row above
    the tabs; here they join the bar, so the page has one place where its actions
    are rather than two. */
function seFootHTML() {
  const resp = seOpenBid();
  const acts = resp
    ? [btn('Back to Responses', { kind: 'secondary', cls: 'se-btn', icon: 'arrow_back',
        act: 'se-response', arg: 'back' }),
      btn('Send All Awards for Approval', { kind: 'primary', cls: 'se-btn',
        act: 'award-response', arg: String(resp.i) })]
    : state.event.status === 'Draft'
      ? [btn('Cancel', { kind: 'secondary', cls: 'se-btn', act: 'go', arg: 'landing' }),
        btn('Save', { kind: 'secondary', cls: 'se-btn', disabled: true }),
        btn('Create Test Event', { kind: 'secondary', cls: 'se-btn', act: 'noop' }),
        btn('Preview Event', { kind: 'secondary', cls: 'se-btn', act: 'noop' }),
        btn('Publish', { kind: 'primary', cls: 'se-btn', act: 'publish-event' })]
      : [btn('Create Follow-on Event', { kind: 'secondary', cls: 'se-btn', act: 'noop' }),
        btn('Edit', { kind: 'secondary', cls: 'se-btn', act: 'noop' }),
        btn('Resend to Production', { kind: 'primary', cls: 'se-btn', act: 'noop' })];
  return `<div class="se-foot"><div class="se-foot__row">
    <span class="spacer"></span>${acts.join('')}</div></div>`;
}

/* --------------------------------------------------------------- Suppliers
   212:60265. Where demo signal 2's action lands: Coupa's own Suppliers page with
   the Certificates view open, so the expiring certificate is read in the system
   of record rather than in a Spend Pulse panel. Legacy styling like Sourcing, so
   it shares `.se-legacy` and the secondary nav — but this frame has no fixed
   action bar, which is what `--flat` takes back off the bottom.               */

/** 212:60265's own secondary nav. `Suppliers` is the page we are on. */
const SUP_SUBNAV = ['Suppliers', 'Supplier Information', 'Certificates', 'Diversity',
  'Risk Aware', 'Performance', 'Risk Assess', 'Supplier Sites', 'Catalogs',
  'Supplier Portal Directory', 'Insights'];

/** Suppliers by Spend. Meridian is on the list because it is the supplier the
    signal is about, and its $284K is the same YTD figure the drawer's Supplier
    Exposure quotes. The bars are read against the widest row, not against the
    category. */
const SUP_SPEND = [
  ['Apex Chemicals', '$1.24M', 100],
  ['Coastal Fabrication Group', '$612K', 49],
  ['Helix Labware', '$438K', 35],
  ['Meridian Packaging Solutions', '$284K', 23],
  ['Northgate Supply Co', '$196K', 16],
];

/* Suppliers by Status. Active matches the CFO dashboard's Active Suppliers
   (1,284), so the two screens do not disagree about how many there are. The
   colours are the frame's own, not this prototype's donut palette — the ring
   belongs to the legacy page it is drawn on. */
const SUP_STATUS = [
  ['Active', '1,284', 1284, '#397b81'],
  ['Draft', '12', 12, '#9d822a'],
  ['Evaluating', '18', 18, '#9b9b9b'],
  ['Inactive', '96', 96, '#832089'],
  ['Onboarding', '41', 41, '#7e172e'],
  ['Sourcing Onboar…', '27', 27, '#285f9f'],
];

/** Suppliers by Health: a count over the badge it counts. */
const SUP_HEALTH = [
  ['6', 'Best in Class', 'emoji_events', 'ok'],
  ['14', 'Trusted Supplier', 'workspace_premium', 'info'],
  ['3', 'High Risk', 'front_hand', 'bad'],
];

/** The Certificates card, which is the one that is selected — it is the view the
    list below is showing. The 9 expiring within 90 days include the signal's own
    MBE certificate, which has 30 days left. */
const SUP_CERTS = [
  ['148', 'Total Certificates', 'lead'],
  ['9', 'Expiring Within 90 Days', ''],
  ['4', 'Expired Certificates', 'bad'],
];

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** One date format across the whole prototype: `Mon D, YYYY`, US-style and
    unambiguous. The legacy grids used to date in digits, which read as a second
    format next to the drawer copy; they now normalise to the same shape, and an
    empty field still reads `None` rather than an invalid date. */
function supDate(v) {
  const d = new Date(v);
  if (!v || Number.isNaN(d.getTime())) return v || 'None';
  return `${MONTH_ABBR[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Meridian's certificates. The first row is the signal's own, read off its
    `certificate` object so the number, the dates and the name are not authored a
    second time; the rest are the supplier's other certificates, which is what
    makes the expiring one worth seeing in a list at all.

    All three are current. The page's Expired Certificates count is about the
    other 147, not about this supplier — an expired row here would read as a
    second problem the signal never raised. */
function supCertRows() {
  const s = signalById('cert-expiry-meridian') || {};
  const c = s.certificate || {};
  return [
    { type: 'Minority Business Enterprise', name: c.name, status: 'Expiring soon',
      eff: c.issued, exp: c.expires, file: `${c.number || 'certificate'}.pdf`,
      renew: true },
    { type: 'ISO 9001', name: 'ISO 9001:2015 Quality Management', status: 'Valid',
      eff: 'Mar 4, 2024', exp: 'Mar 3, 2027', file: 'ISO-9001-2024.pdf' },
    { type: 'Insurance Certificate', name: 'General Liability Insurance', status: 'Valid',
      eff: 'Jan 1, 2026', exp: 'Dec 31, 2026', file: 'COI-2026.pdf' },
  ];
}

/** A legacy grey button. The frame's buttons are 28px with a grey gradient and
    bold 13px label — nothing like this prototype's, so they take `.se-btn` the
    way Sourcing's do rather than a new kind. */
const supBtn = (label, opts = {}) => btn(label, { kind: 'secondary', cls: 'se-btn', ...opts });

/** A closed select. Legacy forms draw one as a bordered box with a chevron, and
    nothing on this page opens, so it is a box rather than a real `<select>`. */
const supSelect = (value, cls = '') => `<span class="sup-select ${cls}" data-act="noop">
  <span>${esc(value)}</span>${mi('expand_more', 'mi--sm')}</span>`;

/** `Per page 15 | 45 | 90`, under both legacy grids. The page size rather than a
    page number, so it is a run of links and not `pager()`'s chevrons. */
const supPagerHTML = () => `<div class="sup-pager"><span>Per page</span><b>15</b><span>|</span>
  <button class="link" data-act="noop">45</button><span>|</span>
  <button class="link" data-act="noop">90</button>
  <button class="link" data-act="noop">Show Count</button></div>`;

const supDonut = () => {
  const R = 34, C = 2 * Math.PI * R, BOX = 92;
  const total = SUP_STATUS.reduce((n, [, , v]) => n + v, 0);
  let at = 0;
  const arcs = SUP_STATUS.map(([, , v, col], i) => {
    const pct = (v / total) * 100;
    const rot = -90 + (at / 100) * 360;
    at += pct;
    /* Active is 87% of the ring, so the five small slices would vanish into the
       gap if it were taken off each arc — half a degree is enough to separate
       them and still close the ring. */
    return `<circle class="donut__arc" cx="${BOX / 2}" cy="${BOX / 2}" r="${R}" fill="none"
      stroke="${col}"
      stroke-width="22" stroke-dasharray="${Math.max((pct / 100) * C - 0.6, 0.6).toFixed(2)} ${
      C.toFixed(2)}" transform="rotate(${rot.toFixed(2)} ${BOX / 2} ${BOX / 2})"
      style="--arc-i:${i};--arc-gap:${C.toFixed(2)}px"/>`;
  }).join('');
  return `<div class="sup-donut donut--load"><svg viewBox="0 0 ${BOX} ${BOX}" role="img"
    aria-label="Suppliers by status">${arcs}</svg></div>`;
};

SCREENS['supplier-certificates'] = {
  /* The certificate lives under Suppliers, so that is the main-menu item that is
     lit — the reader has left Spend Pulse for the supplier record. */
  nav: 'Suppliers',
  subnav: () => `<nav class="se-subnav" aria-label="Supplier sections">
    <div class="se-subnav__row">
      ${SUP_SUBNAV.map((label, i) => (i === 0
    ? `<span class="se-subnav__item is-active" aria-current="page">${esc(label)}</span>`
    : `<button class="se-subnav__item" data-act="noop">${esc(label)}</button>`)).join('')}
    </div>
  </nav>`,
  render: () => {
    const s = signalById('cert-expiry-meridian') || {};
    const supplier = s.supplierName || '';
    const rows = supCertRows();
    const stCls = { 'Expiring soon': 'warn', Expired: 'bad', Valid: 'ok' };
    return `<div class="se-legacy se-legacy--flat sup-screen">
    <div class="sup-head"><h1>Suppliers</h1>
      <span class="spacer"></span>
      <span class="sup-split"><button class="sup-split__main" data-act="noop">Switch View</button>
        <button class="sup-split__caret" data-act="noop"
          aria-label="More views">${mi('arrow_drop_down', 'mi--sm')}</button></span>
    </div>

    <div class="sup-search">
      ${supSelect('Search All', 'sup-select--plain')}
      <label class="sup-search__box">
        <input type="search" placeholder="Type anything to search your supplier information"
          aria-label="Search your supplier information">${mi('search', 'mi--sm')}</label>
    </div>

    <div class="sup-cards">
      <section class="sup-card">
        <div class="sup-card__head">${mi('local_shipping', 'mi--20')}
          <div class="sup-card__t"><h3>Suppliers by Spend</h3>${mi('info', 'mi--xs')}</div></div>
        <ul class="sup-spend">
          ${SUP_SPEND.map(([name, value, pct]) => `<li>
            <span class="sup-spend__name">${esc(name)}</span>
            <span class="sup-spend__bar"><i style="width:${pct}%"></i></span>
            <b>${esc(value)}</b></li>`).join('')}
        </ul>
      </section>

      <section class="sup-card">
        <div class="sup-card__head">${mi('check_circle', 'mi--20')}
          <h3>Suppliers by Status</h3></div>
        <div class="sup-card__body sup-status">
          ${supDonut()}
          <ul class="sup-legend">
            ${SUP_STATUS.map(([name, value, , col]) => `<li>
              <i style="background:${col}"></i><span>${esc(name)}</span>
              <b>${esc(value)}</b></li>`).join('')}
          </ul>
        </div>
        <div class="sup-pgr">${mi('arrow_drop_up', 'mi--sm')}<span>1/2</span>${
      mi('arrow_drop_down', 'mi--sm sup-pgr__on')}</div>
      </section>

      <section class="sup-card">
        <div class="sup-card__head">${mi('shield', 'mi--20')}
          <div class="sup-card__t"><h3>Suppliers by Health</h3>${mi('info', 'mi--xs')}</div></div>
        <div class="sup-card__body sup-health">
          ${SUP_HEALTH.map(([n, label, icon, tone]) => `<div class="sup-health__col">
            <b>${esc(n)}</b>
            <span class="sup-badge sup-badge--${tone}">${mi(icon, 'mi--sm')}</span>
            <span>${esc(label)}</span></div>`).join('')}
        </div>
      </section>

      <section class="sup-card is-selected">
        <div class="sup-card__head">${mi('verified', 'mi--20')}<h3>Certificates</h3></div>
        <div class="sup-card__body sup-figs">
          ${SUP_CERTS.map(([n, label, tone]) => `<div class="sup-fig${
      tone === 'lead' ? ' is-lead' : ''}">
            <b${tone === 'bad' ? ' class="is-bad"' : ''}>${esc(n)}</b>
            <span>${esc(label)}</span></div>`).join('')}
        </div>
      </section>
    </div>

    <section class="sup-list">
      <div class="sup-list__head">${mi('menu', 'mi--sm')}<span>Views</span>
        <h2>Certificates</h2></div>

      <div class="sup-toolbar">
        ${supBtn('Create', { act: 'noop' })}
        <span class="sup-chip">Certificates
          <button data-act="noop" aria-label="Clear view">${mi('cancel', 'mi--xs')}</button></span>
        <span class="spacer"></span>
        <label class="sup-find"><input type="search" aria-label="Search certificates">
          ${mi('search', 'mi--sm')}</label>
        <button class="sup-icon" data-act="noop" aria-label="Filter">${mi('filter_alt', 'mi--sm')}</button>
        <button class="sup-icon" data-act="noop" aria-label="More actions">${
      mi('more_vert', 'mi--sm')}</button>
      </div>

      ${/* The conditions the list is filtered by — the signal's supplier, which is
            why the table below has Meridian's certificates in it and not all 148. */
      ''}
      <div class="sup-match">
        <div class="sup-match__row">
          <span class="sup-match__label">Match Conditions</span>
          ${supSelect('Match at least one condition')}
          <span class="spacer"></span>
          ${supBtn('Add group of conditions', { act: 'noop' })}
        </div>
        <div class="sup-match__cond">
          <label class="sup-f"><span>Filter By</span>${supSelect('Supplier Name')}</label>
          <label class="sup-f"><span>Clause</span>${supSelect('is')}</label>
          <label class="sup-f sup-f--wide"><span>Value</span>
            <span class="sup-input">${esc(supplier)}</span></label>
          <span class="spacer"></span>
          <button class="sup-plus" data-act="noop"
            aria-label="Add condition">${mi('add_circle', 'mi--20')}</button>
        </div>
        <div class="sup-match__acts"><span class="spacer"></span>
          ${supBtn('Cancel', { act: 'noop' })}
          ${btn('Search', { kind: 'primary', cls: 'se-btn sup-search-btn', act: 'noop' })}
        </div>
      </div>

      <div class="sup-tagbar">
        ${supBtn('Add Tag', { disabled: true })}
        <span class="sup-select is-disabled"><span>Request</span>${mi('expand_more', 'mi--sm')}</span>
      </div>

      ${table([{ label: '', cls: 'sup-c-check' }, 'Supplier Name', 'Supplier Display Name',
    'Certificate Type', 'Certificate Name', 'Description', 'Certificate Status',
    'Effective Date', 'Expiration Date', 'Attachment',
    { label: 'Actions', cls: 'sup-c-acts' }],
    rows.map((r) => ({
      cells: [
        cell(`<span class="sup-check" aria-hidden="true"></span>`),
        cell(`<button class="link" data-act="noop">${esc(supplier)}</button>`, 'name'),
        cell('Meridian Packaging'),
        cell(esc(r.type)),
        cell(esc(r.name)),
        cell('<span class="sup-none">None</span>'),
        cell(`<span class="sup-st sup-st--${stCls[r.status] || 'ok'}">${esc(r.status)}</span>`),
        cell(esc(supDate(r.eff))),
        cell(esc(supDate(r.exp))),
        cell(`<button class="link" data-act="noop">${esc(r.file)}</button>`),
        /* The send glyph on the expiring certificate asks the supplier for the
           renewal, which on this page means picking the external form to send —
           so it opens the form picker, not the signal the reader came from. */
        cell(`<button class="sup-act" title="${r.renew ? 'Send renewal request' : 'Send'}"
          ${r.renew ? 'data-act="overlay" data-arg="sup-ext-request"' : 'data-act="noop"'}
          aria-label="${r.renew ? 'Send renewal request' : 'Send'}">${mi('send', 'mi--sm')}</button>
          <button class="sup-act" data-act="noop" aria-label="Refresh">${
  mi('refresh', 'mi--sm')}</button>`),
      ],
    })))}

      ${supPagerHTML()}
    </section>
    </div>`;
  },
};

/* --------------------------------------------------------------- Contracts
   238:25463. Where demo signal 3's second action lands. Same legacy language as
   Suppliers — it borrows that page's tokens, buttons and grid through
   `.sup-screen` — and differs in what leads the list: a bordered panel with the
   frame's navy command band across the top of it instead of summary cards.   */

/** 238:25463's own secondary nav. `Contracts` is the page we are on. */
const CON_SUBNAV = ['Contracts', 'Requests', 'Lines', 'Insights', 'My Exports'];

/** The one contract the filter leaves, read off signal 3's own record so the
    number, the supplier, the term and the renewal date are not authored a second
    time. `review` is what puts the drawer's form on the row. */
function conRows() {
  const s = signalById('supplier-risk-coastal') || {};
  const c = s.contracts || {};
  return [{
    id: c.id, supplier: s.supplierName, name: c.name,
    starts: c.starts, expires: c.renews,
    status: 'Published', group: 'Contracts - NorthStar', review: true,
  }];
}

/** One of the four glyphs in an Actions cell. Only the pencil on the signal's
    own contract does anything: it opens the review form, so flagging from the
    list is the same act as flagging from the drawer. */
const conAct = (icon, label, tone, act) => `<button class="sup-act con-act--${tone}"
  title="${esc(label)}" aria-label="${esc(label)}"
  ${act ? `data-act="overlay" data-arg="${act}"` : 'data-act="noop"'}
  >${mi(icon, 'mi--sm')}</button>`;

SCREENS.contracts = {
  /* The contract is read on the contract record, so Contracts is the main-menu
     item that is lit — the reader has left Spend Pulse for the record. */
  nav: 'Contracts',
  subnav: () => `<nav class="se-subnav" aria-label="Contract sections">
    <div class="se-subnav__row">
      ${CON_SUBNAV.map((label, i) => (i === 0
    ? `<span class="se-subnav__item is-active" aria-current="page">${esc(label)}</span>`
    : `<button class="se-subnav__item" data-act="noop">${esc(label)}</button>`)).join('')}
    </div>
  </nav>`,
  render: () => {
    const s = signalById('supplier-risk-coastal') || {};
    const rows = conRows();
    return `<div class="se-legacy se-legacy--flat sup-screen con-screen">
    <div class="sup-head"><h1>Contracts</h1></div>

    <section class="con-panel">
      <div class="con-bar">
        ${supBtn('Create', { act: 'noop' })}
        ${supBtn('Load from file', { act: 'noop' })}
        <span class="sup-select con-select--btn" data-act="noop"><span>Export to</span>${
      mi('expand_more', 'mi--sm')}</span>
        <span class="spacer"></span>
        <span class="con-bar__label">View</span>
        ${supSelect('All Active Contracts', 'con-select con-select--view')}
        <button class="con-icon con-icon--accent" data-act="noop"
          aria-label="Recently viewed">${mi('history', 'mi--sm')}</button>
        ${supBtn('Advanced', { act: 'noop', cls: 'se-btn con-adv' })}
        <label class="con-search"><input type="search" placeholder="Search"
          aria-label="Search contracts"></label>
      </div>

      <div class="con-row">
        <span class="con-row__label">Contract Type</span>${supSelect('Select Contract Type')}
      </div>

      ${/* The conditions the list is filtered by — the same Match Conditions block
            the Suppliers page carries, set to the supplier the signal is about,
            which is what leaves one contract in the grid instead of all of them. */
      ''}
      <div class="sup-match con-match">
        <div class="sup-match__row">
          <span class="sup-match__label">Match Conditions</span>
          ${supSelect('Match all conditions')}
          <span class="spacer"></span>
          ${supBtn('Add group of conditions', { act: 'noop' })}
        </div>
        <div class="sup-match__cond">
          <label class="sup-f con-f"><span>Filter By</span>${supSelect('Supplier')}</label>
          <label class="sup-f con-f"><span>Filter Clause</span>${supSelect('is')}</label>
          <label class="sup-f con-f sup-f--wide"><span>Filter Text</span>
            <span class="sup-input">${esc(s.supplierName || '')}</span></label>
          <span class="spacer"></span>
          <button class="sup-plus" data-act="noop"
            aria-label="Add condition">${mi('add_circle', 'mi--20')}</button>
        </div>
        <div class="sup-match__acts"><span class="spacer"></span>
          <button class="link con-cancel" data-act="noop">Cancel</button>
          ${btn('Search', { kind: 'primary', cls: 'se-btn sup-search-btn', act: 'noop' })}
        </div>
      </div>

      <div class="con-top"><span>Top Purchased Items</span><span>Top Commodities</span>
        <span class="spacer"></span>${mi('chevron_right', 'mi--sm')}</div>
    </section>

    <div class="sup-tagbar con-tagbar">${supBtn('Audit Export', { disabled: true })}</div>

    <section class="sup-list con-list">
      ${table([{ label: '', cls: 'sup-c-check' }, { label: 'Contract #', cls: 'con-c-id' },
    'Supplier', 'Contract Name', 'Starts', 'Expires', 'Status', 'Content Groups',
    { label: 'Actions', cls: 'con-c-acts' }],
    rows.map((r) => ({
      /* The one row the filter left is the contract the signal is about, so it
         carries the frame's blue marker down its left edge. */
      attrs: ' class="con-row--mark"',
      cells: [
        cell('<span class="sup-check" aria-hidden="true"></span>'),
        cell(`<button class="link" data-act="noop">${esc(r.id)}</button>`),
        cell(`<button class="link" data-act="noop">${esc(r.supplier)}</button>`, 'name'),
        cell(esc(r.name)),
        cell(esc(supDate(r.starts))),
        cell(esc(supDate(r.expires))),
        cell(esc(r.status)),
        cell(esc(r.group)),
        cell(`${conAct('edit', r.review ? 'Flag contract for review' : 'Edit', 'edit',
          r.review ? 'sd-contract-review' : '')}
          ${conAct('content_copy', 'Copy', 'link', '')}
          ${conAct('description', 'Audit trail', 'link', '')}
          ${conAct('cancel', 'Delete', 'bad', '')}`),
      ],
    })))}
      ${supPagerHTML()}
    </section>
    </div>`;
  },
};

/* ---------------------------------------------------------------------------
   The Opportunities workbench
   ---------------------------------------------------------------------------
   Where an opportunity is worked, as against the CFO Dashboard, where it is
   read. It sits under the Reports area's own tabs and is legacy-styled like the
   Suppliers and Contracts grids, so it borrows their pieces rather than growing
   its own: the Views head, the toolbar with its search and its filter glyphs,
   the grid, the per-page footer.

   The main menu's Reports lands here, and the dashboard's bars drill in here.
   It carries what Combined Opportunities (CD-619124) and the AIC upgrade
   (CD-616985) add to the product's screen: the Transaction Region and Data
   Source columns, filters on supplier, commodity, region and period, a marker
   on any supplier, commodity or region another agent also has an opportunity
   for, and an Amount that opens the documents behind it.
   ------------------------------------------------------------------------ */

/* The Reports area's tabs, one level under the primary nav, in the product's
   order. Three of them are pages here — the reports library, the CFO
   Dashboard and this workbench — and the rest are labels. The main menu's
   Reports lands on Opportunities, so that is the tab a reader first sees lit. */
const REPORTS_SUBNAV = [['Insights'], ['Process Insights'], ['Reports', 'reports'],
  ['Content Insights'], ['Dashboards', 'cfo-dashboard'], ['Pricing Insights'],
  ['AI Credits'], ['Opportunities', 'opportunities'], ['AIC Feedback']];

/** The Reports tab bar with `active` lit — shared by every Reports screen. */
const reportsSubnav = (active) => `<nav class="se-subnav" aria-label="Reports sections">
    <div class="se-subnav__row">
      ${REPORTS_SUBNAV.map(([label, route]) => (label === active
    ? `<span class="se-subnav__item is-active" aria-current="page">${esc(label)}</span>`
    : `<button class="se-subnav__item" ${route ? `data-act="go" data-arg="${route}"`
      : 'data-act="noop"'}>${esc(label)}</button>`)).join('')}
    </div>
  </nav>`;

/* Everything the four laptop opportunities have in common, authored once: the
   agent ran today, over the half-year the dashboard reports on, against the
   laptop line of the IT Hardware category. What differs between them is the
   region, and that is read off `fragmentation.regions`. */
const OPP_FACTS = {
  type: 'Supplier Fragmentation', created: 'Oct 15, 2026',
  commodity: 'Laptops & Notebooks', from: 'Jan 1, 2026', to: 'Jun 30, 2026',
  status: 'Active',
};

/* Where an opportunity's spend was read from (OA: Upgrade existing OA agents to
   AIC data, CD-616985). An agent combines the two unless its instructions say
   otherwise, so a combined opportunity reads `Coupa + AIC`. The spec names
   the Coupa side "Enterprise" (the customer's Coupa Enterprise entitlement);
   on screen it is "Coupa" — spend transacted in Coupa — since "Enterprise"
   reads as the customer's own enterprise. */
const OPP_SRC = { aic: 'AIC', ent: 'Coupa', both: 'Coupa + AIC' };

/* The opportunities the org's other agents published, as a live workbench has
   them: run on different days over different periods, amounts to the cent,
   a few already closed. They give the related-opportunity markers something
   to point at — Vantage IT has three agents' worth, IT Hardware has five — and
   several read the commodities the rail's other signals are about (MRO and
   Office Supplies, Packaging, Fabricated Metal Components, Bulk Solvent).
   `None` is the product's own word for an opportunity not tied to one
   supplier or region. */
const OPP_OTHERS = [
  { created: 'Jul 8, 2026', type: 'Supplier Fragmentation', value: 1789520, supplier: 'None',
    commodity: 'IT Hardware', region: 'None', from: 'Jan 1, 2026', to: 'Jun 30, 2026', source: 'both' },
  { created: 'Oct 2, 2026', type: 'Price Variance', value: 18643.27, supplier: 'Vantage IT',
    commodity: 'IT Hardware', region: 'North America', from: 'Jul 1, 2026', to: 'Sep 30, 2026', source: 'ent' },
  { created: 'Sep 30, 2026', type: 'Payment Terms', value: 9318.55, supplier: 'Vantage IT',
    commodity: 'IT Hardware', region: 'North America', from: 'Apr 1, 2026', to: 'Sep 30, 2026', source: 'ent' },
  { created: 'Oct 6, 2026', type: 'Tail Spend: Supplier Spend Level', value: 27452.18, supplier: 'None',
    commodity: 'IT Hardware', region: 'EMEA', from: 'Jan 1, 2026', to: 'Sep 30, 2026', source: 'aic' },
  { created: 'Oct 9, 2026', type: 'Single Source Risk', value: 41806.4, supplier: 'Meridian Technology Group',
    commodity: 'Laptops & Notebooks', region: 'EMEA', from: 'Jan 1, 2026', to: 'Sep 30, 2026', source: 'both' },
  { created: 'Oct 12, 2026', type: 'Off Contract', value: 12486.73, supplier: 'Brightline Office Co.',
    commodity: 'Office Supplies', region: 'North America', from: 'Jul 1, 2026', to: 'Sep 30, 2026', source: 'ent' },
  { created: 'Oct 12, 2026', type: 'Off Contract', value: 23915.08, supplier: 'Summit Industrial Supply',
    commodity: 'MRO', region: 'LATAM', from: 'Jul 1, 2026', to: 'Sep 30, 2026', source: 'aic' },
  { created: 'Aug 4, 2026', type: 'Supplier Fragmentation', value: 268340, supplier: 'None',
    commodity: 'MRO', region: 'LATAM', from: 'Jan 1, 2026', to: 'Jun 30, 2026', source: 'both' },
  { created: 'Oct 1, 2026', type: 'Price Variance', value: 6742.19, supplier: 'Atlas Office Products',
    commodity: 'Office Supplies', region: 'North America', from: 'Jul 1, 2026', to: 'Sep 30, 2026', source: 'ent' },
  { created: 'Oct 6, 2026', type: 'Tail Spend: PO Spend Level', value: 14207.66, supplier: 'None',
    commodity: 'Office Supplies', region: 'North America', from: 'Jan 1, 2026', to: 'Sep 30, 2026', source: 'ent',
    status: 'Closed' },
  { created: 'Sep 18, 2026', type: 'Payment Terms', value: 11960.42, supplier: 'Meridian Packaging Solutions',
    commodity: 'Packaging', region: 'North America', from: 'Apr 1, 2026', to: 'Sep 30, 2026', source: 'ent' },
  { created: 'Oct 14, 2026', type: 'Single Source Risk', value: 612000, supplier: 'Coastal Fabrication Group',
    commodity: 'Fabricated Metal Components', region: 'North America', from: 'Jan 1, 2026',
    to: 'Sep 30, 2026', source: 'ent' },
  { created: 'Oct 10, 2026', type: 'Price Variance', value: 31208.9, supplier: 'Cascade Solvents & Chemicals',
    commodity: 'Bulk Solvent', region: 'North America', from: 'Apr 1, 2026', to: 'Sep 30, 2026', source: 'both' },
  { created: 'Jun 22, 2026', type: 'Supplier Fragmentation', value: 94175.5, supplier: 'None',
    commodity: 'Office Supplies', region: 'APAC', from: 'Jan 1, 2026', to: 'Mar 31, 2026', source: 'aic',
    status: 'Closed' },
];

/* The off-contract lines' sources, in the signal's supplier order. Most of the
   off-contract spend is in Coupa; three of the nine suppliers are only in the
   spend loaded from outside it, and one is in both. */
const OPP_OFF_SRC = ['ent', 'aic', 'ent', 'ent', 'aic', 'ent', 'both', 'ent', 'aic'];
/* A line's source follows the signal's (the data-source state switch): the
   mix above for Coupa + AIC, every line from the one source otherwise. */
function offSrc(i) {
  const ds = (signalById(DS_SIGNAL) || {}).dataSource;
  if (ds === 'aic') return 'aic';
  if (ds === 'coupa') return 'ent';
  return OPP_OFF_SRC[i] || 'ent';
}

/* Commodities that sit under another, for Match Conditions' `include
   children`: Laptops & Notebooks is a child of IT Hardware. */
const OPP_COMMODITY_PARENT = { 'Laptops & Notebooks': 'IT Hardware' };

/** `$84,300` as the grid prints an amount: `84,300.00`. The workbench columns
    carry no currency symbol — the reference puts the currency on the event, not
    on every cell. */
const oppAmount = (v) => seNum(v).toLocaleString('en-US', { minimumFractionDigits: 2 });

/** Every opportunity on the workbench, newest first the way the product's
    grid reads: the four laptop opportunities the refined agent published (read
    off the same region data the dashboard's chart is drawn from), the
    Off-Contract Spend signal's nine suppliers (the $45,000 in its
    description), and the other agents' opportunities above. */
function oppRows() {
  const base = { created: OPP_FACTS.created, status: 'Active' };
  const regions = ((fragSignal() || {}).fragmentation || {}).regions || [];
  const frag = regions.map((r) => ({
    ...OPP_FACTS, region: r[0], value: seNum(r[5]), supplier: r[6] || 'None', source: 'both',
  }));
  const oc = (signalById('off-contract-it-hardware-na') || {}).offContract;
  const off = oc ? oc.lines.map(([supplier, v], i) => ({
    ...base, type: 'Off Contract', region: oc.region, commodity: oc.commodity,
    from: oc.from, to: oc.to, value: v, supplier, source: offSrc(i),
  })) : [];
  const others = OPP_OTHERS.map((o) => ({ ...base, ...o }));
  /* Newest first, then largest — the order a workbench a few agents write to
     reads in, rather than one neat run of amounts. */
  const t = (d) => new Date(d).getTime();
  const rows = frag.concat(off, others).sort((a, b) => t(b.created) - t(a.created) || b.value - a.value)
    .map((r, i) => ({ ...r, id: `opp-${i}`, amount: oppAmount(r.value) }));
  /* Navi signal (Step 5b): its opportunity leads while the variant is on. */
  return (NS.opp && nsLive() ? [nsOppRow()] : []).concat(rows);
}

/* The three fields an opportunity relates on (Combined Opportunities,
   CD-619124): the same supplier, commodity or region as another one. */
const OPP_REL_FIELDS = { supplier: 'Supplier', commodity: 'Commodity', region: 'Transaction Region' };

/** The other active opportunities that share `field` with `row`. Only another
    agent's count: the nine off-contract lines all share North America, but
    they are one agent's one finding, and a marker on every one pointing at the
    other eight would say nothing. `None` relates to nothing. */
/* Opportunities no other agent's finding overlaps, scattered through the
   grid's first ten rows (PM review, R48): their Related cell reads `--`, and
   they appear in no other row's list either. Keyed by supplier and type. */
const OPP_NO_REL = new Set(['Meridian Technology Group|Supplier Fragmentation',
  'Halcyon Digital Supply|Supplier Fragmentation', 'Granite Hardware Co.|Off Contract',
  'Evergreen IT Traders|Off Contract']);
const oppNoRel = (r) => OPP_NO_REL.has(`${r.supplier}|${r.type}`);

function oppRelated(rows, row, field) {
  const v = row[field];
  if (!v || v === 'None' || oppNoRel(row)) return [];
  return rows.filter((r) => r !== row && r[field] === v && r.type !== row.type
    && r.status === 'Active' && !oppNoRel(r));
}

/* Related opportunities show as one marker per row, in its own Related
   column, its list holding every relation in sections. */

/** Every other agent's active opportunity related to `row` by supplier,
    commodity or region, once each. */
function oppAllRelated(rows, row) {
  const seen = new Set();
  ['supplier', 'commodity', 'region'].forEach((k) => oppRelated(rows, row, k).forEach((r) => seen.add(r)));
  return rows.filter((r) => seen.has(r));
}

/** The row's one marker: how many opportunities relate to it in all, by any
    of the three fields. One colour, the Info chip, whatever they share. */
function oppRowMarker(rows, row) {
  if (!state.oppShowRel) return '';
  const all = oppAllRelated(rows, row);
  /* Nothing related: a quiet dash rather than a chip counting 0. */
  if (!all.length) return '<span class="opp-rel__none" title="No related opportunities">--</span>';
  const tip = `${all.length} overlapping ${all.length === 1 ? 'opportunity' : 'opportunities'} from other agents`;
  return `<button class="opp-rel__mark" data-act="opp-related"
    data-arg="${esc(row.id)}|all" title="${esc(tip)}" aria-label="${esc(tip)}"
    >${mi('account_tree', 'mi--xs')}<span>${all.length}</span></button>`;
}

/** A row id's number, for the generated documents and event ids — 0 for a
    group's row, which has none. */
const oppSeed = (r) => Number(String(r.id).split('-')[1]) || 0;

/* Match Conditions (CD-619124): the five fields the screen filters on, and the
   clauses the product offers for each kind. A text field takes the product's
   own seven; a period date compares as a date. */
const OPP_FIELDS = [
  ['supplier', 'Supplier', 'text'], ['commodity', 'Commodity', 'text'],
  ['region', 'Transaction Region', 'text'],
  ['from', 'Transaction Period Start', 'date'], ['to', 'Transaction Period End', 'date'],
];
const OPP_CLAUSES = {
  text: ['is', 'starts with', 'is blank', 'is not blank', 'contains', 'does not contain',
    'contains keywords'],
  date: ['is', 'is before', 'is after', 'is blank', 'is not blank'],
};
const oppField = (k) => OPP_FIELDS.find((f) => f[0] === k) || OPP_FIELDS[0];
/* Clauses that need no value. */
const OPP_BLANK = ['is blank', 'is not blank'];
/* What the panel opens with: the screen's three relating fields, as the
   product's own panel shows them. */
const OPP_DEFAULT_CONDS = () => [
  { field: 'supplier', clause: 'starts with', value: '' },
  { field: 'commodity', clause: 'starts with', value: '', children: true },
  { field: 'region', clause: 'is', value: '' },
];

const oppIso = (d) => { const t = new Date(d); return Number.isNaN(t.getTime()) ? ''
  : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

/** Whether `row` meets one condition. `None` is blank. Commodity with
    `include children` also matches a row whose commodity sits under one that
    meets it. */
function oppMeets(row, c) {
  const kind = oppField(c.field)[2];
  const raw = row[c.field] === 'None' ? '' : String(row[c.field] || '');
  if (c.clause === 'is blank') return !raw;
  if (c.clause === 'is not blank') return !!raw;
  const want = String(c.value || '').trim();
  if (kind === 'date') {
    const have = oppIso(raw);
    return c.clause === 'is before' ? have < want : c.clause === 'is after' ? have > want : have === want;
  }
  const test = (v) => {
    const a = v.toLowerCase(); const b = want.toLowerCase();
    switch (c.clause) {
      case 'is': return a === b;
      case 'starts with': return a.startsWith(b);
      case 'contains': return a.includes(b);
      case 'does not contain': return !a.includes(b);
      case 'contains keywords': return b.split(/\s+/).filter(Boolean).every((k) => a.includes(k));
      default: return true;
    }
  };
  if (test(raw)) return true;
  return c.field === 'commodity' && c.children && !!OPP_COMMODITY_PARENT[raw]
    && test(OPP_COMMODITY_PARENT[raw]);
}

/** A condition that says something: a blank clause, or one with a value. */
const oppLive = (c) => OPP_BLANK.includes(c.clause) || String(c.value || '').trim() !== '';

function oppFiltered(rows) {
  const conds = (state.oppConds || []).filter(oppLive);
  const any = state.oppMatch === 'any';
  return rows.filter((r) => (!state.oppView || r.type === state.oppView)
    && (!conds.length || (any ? conds.some((c) => oppMeets(r, c)) : conds.every((c) => oppMeets(r, c)))));
}

/** A condition as a chip reads: `Supplier starts with Van`. */
const oppCondLabel = (c) => `${oppField(c.field)[1]} ${c.clause}${OPP_BLANK.includes(c.clause) ? ''
  : ` ${oppField(c.field)[2] === 'date' ? supDate(c.value) : c.value}`}`;

/** One of the three glyphs in an Actions cell. None of them do anything: the
    opportunity is worked from the sourcing event the signal already drafts, and
    a second route into it from here would be a flow this prototype does not
    have. */
const oppAct = (icon, label) => `<button class="sup-act con-act--link"
  title="${esc(label)}" aria-label="${esc(label)}" data-act="noop"
  >${mi(icon, 'mi--sm')}</button>`;

/* The commodities a signal has already drafted a sourcing event for, and the
   flow that drafts it. An opportunity in one of them hands off to that flow,
   so Generate lands on the same Sourcing page the signal's own Create
   Sourcing Event does. */
const OPP_EVENT_FLOWS = {
  'Bulk Solvent': 'sourcing-event',
  MRO: 'sourcing-event-community',
  'Office Supplies': 'sourcing-event-community',
};

/** What an opportunity asks Navi for: the row, in a sentence. */
function oppSourcingAsk(r) {
  const who = r.supplier !== 'None' ? ` with ${r.supplier}` : '';
  const where = r.region !== 'None' ? ` in ${r.region}` : '';
  return `Create a sourcing event for ${r.commodity} from this ${r.type} opportunity: `
    + `$${r.amount}${who}${where}, ${r.from} to ${r.to}, read from ${OPP_SRC[r.source]} data.`;
}

/** The review form's one line item, read off the row: who to invite is the
    row's supplier and the suppliers other agents' opportunities name for the
    same commodity. */
function oppSourcingLines(rows, r) {
  const invite = [...new Set([r.supplier].concat(rows.filter((x) => x.commodity === r.commodity)
    .map((x) => x.supplier)).filter((v) => v && v !== 'None'))].slice(0, 4);
  return [{
    name: r.commodity,
    request: [
      ['Item Name', (OPP_LINE_ITEMS[r.commodity] || [r.commodity]).join(', ')],
      ['Justification', `${r.type} opportunity of $${r.amount} identified for ${r.commodity}`
        + `${r.region !== 'None' ? ` in ${r.region}` : ''}, ${r.from} to ${r.to}. Taking the spend `
        + 'to market puts it under negotiated terms.'],
      ['Category', r.commodity],
      ['Supplier', invite.length ? invite.join(', ') : 'Preferred suppliers for the category'],
    ],
    sourcing: [
      ['Contract Term', 'Annual'],
      ['Region', r.region !== 'None' ? r.region : 'All regions'],
      ['Needed by Date', '01/ 15/ 2027'],
      ['Estimated Spend', `$${r.amount}`],
      ['Price/ Unit', 'Market benchmark'],
    ],
  }];
}

/* --- consolidating lines before the Sourcing agent ----------------------
   First draft of the consolidation story: the Price Intelligence work in
   Sourcing (R46.1) already matches line items across documents, so before an
   opportunity goes to the Sourcing agent its lines are consolidated, reviewed
   and approved, then sent as a CSV. Two lines become one when they have
     - the same description and UoM,
     - a similar description and the same UoM,
     - the same Supplier Part Number, or
     - the same Manufacturer Part Number.
   Opportunities only — a signal's own Create Sourcing Event is unchanged.

   The source lines are generated from the row so every opportunity has them:
   a catalogue per commodity (description, UoM, unit price, SPN, MPN), each
   item seen on two to four document lines that one of the four rules joins. */
const OPP_CATALOGUE = {
  'IT Hardware': [
    ['Docking station, USB-C', 'EA', 189, 'VIT-DS-4410', 'HP-5TW13AA'],
    ['27-inch monitor, QHD', 'EA', 329, 'VIT-MN-2711', 'DELL-P2723D'],
    ['Wireless keyboard and mouse set', 'EA', 64.5, 'VIT-KM-0905', 'LOGI-920-009260'],
    ['Laptop power adapter, 90W', 'EA', 48.75, 'VIT-PA-0090', 'LEN-4X20E50574'],
  ],
  'Laptops & Notebooks': [
    ['Business laptop, 14-inch', 'EA', 1185, 'VIT-NB-1400', 'LEN-21JK0040US'],
    ['Business laptop, 16-inch', 'EA', 1420, 'VIT-NB-1600', 'DELL-N5440-16'],
    ['Laptop warranty extension, 3 years', 'EA', 149, 'VIT-WX-0036', 'LEN-5WS0Q81870'],
  ],
  'Bulk Solvent': [
    ['Methanol, technical grade, 55-gal drum', 'GAL', 1.79, 'CSC-MEOH-55', 'ACS-67-56-1'],
    ['Isopropyl alcohol, 99% USP grade, 55-gal drum', 'GAL', 2.24, 'CSC-IPA-99', 'ACS-67-63-0'],
    ['Acetone, technical grade, 55-gal drum', 'GAL', 1.41, 'CSC-ACE-55', 'ACS-67-64-1'],
  ],
  MRO: [
    ['Nitrile gloves, powder-free, large', 'BOX', 11.4, 'SIS-NG-L100', 'ANS-92-600-L'],
    ['Safety glasses, clear anti-fog', 'EA', 6.85, 'SIS-SG-AF01', '3M-SF401AF'],
    ['Industrial lubricant, multi-purpose', 'GAL', 18.9, 'SIS-LB-0001', 'WD40-49011'],
    ['Cut-resistant work gloves', 'PR', 9.25, 'SIS-CG-0204', 'ANS-11-939-9'],
  ],
  'Office Supplies': [
    ['Copy paper, letter, 20 lb', 'CASE', 44.9, 'BOC-CP-2010', 'HAM-86700'],
    ['Ballpoint pens, black, medium', 'BOX', 8.75, 'BOC-BP-1200', 'BIC-MS11BK'],
    ['Toner cartridge, black, high yield', 'EA', 129, 'BOC-TN-0580', 'HP-CF258X'],
    ['Sticky notes, 3 x 3 in', 'PK', 12.3, 'BOC-SN-0330', '3M-654-12YW'],
  ],
  Packaging: [
    ['Corrugated shipping box, 18 x 12 x 12', 'EA', 1.62, 'MPS-CB-181212', 'IP-RSC-181212'],
    ['Stretch wrap film, 18 in', 'ROLL', 24.8, 'MPS-SW-1880', 'BER-SF1880'],
    ['Packing tape, clear, 2 in', 'ROLL', 3.15, 'MPS-PT-0255', '3M-3750'],
  ],
  'Fabricated Metal Components': [
    ['Weldment, mixed gauge', 'EA', 142, 'CFG-WM-0300', 'CFG-WM-0300'],
    ['Pressure vessel bracket', 'EA', 86.4, 'CFG-PB-0712', 'CFG-PB-0712'],
  ],
};
const OPP_UOMS = ['EA', 'BOX', 'CASE', 'PK', 'PR', 'GAL', 'ROLL', 'LB', 'KG'];
const OPP_RULES = ['Same description and UoM', 'Similar description, same UoM',
  'Same Supplier Part Number', 'Same Manufacturer Part Number'];

/** The ways one catalogue item is written on different documents, for the
    rule that joins them: identical, reworded, or reworded but carrying the
    same part number. */
function oppVariants(desc, rule, n) {
  const title = desc.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
  const alt = [desc,
    desc.includes(', ') ? desc.replace(', ', ' - ') : title,
    desc.replace(/ and /g, ' & ').replace(/,/g, ''),
    desc.toUpperCase()];
  if (rule === 0) return Array(n).fill(desc);
  return alt.slice(0, n);
}

/** The opportunity's consolidated lines, with the document lines each came
    from. Deterministic per row, and scaled so the lines add up to the row's
    amount. */
function oppConsolidate(row) {
  const cat = OPP_CATALOGUE[row.commodity] || OPP_CATALOGUE['IT Hardware'];
  /* The details page's documents, one per document, so both name the same ones. */
  const docs = oppLines(row).filter((l) => l.line === 1);
  const seed = oppSeed(row);
  const weights = cat.map((_, i) => cat.length - i + 1);
  const wsum = weights.reduce((a, b) => a + b, 0);
  let k = 0;
  return cat.map(([desc, uom, price, spn, mpn], i) => {
    const rule = (i + seed) % 4;
    const n = 2 + ((i + seed) % 3);
    const share = (row.value * weights[i]) / wsum;
    const qty = Math.max(n, Math.round(share / price));
    const descs = oppVariants(desc, rule, n);
    let left = qty;
    const sources = descs.map((d, j) => {
      const q = j === n - 1 ? left : Math.max(1, Math.round(qty / n + ((j % 2 ? -1 : 1) * qty) / (6 * n)));
      left -= q;
      const doc = docs[k++ % docs.length] || {};
      return {
        doc: doc.number || '-', source: doc.source || 'ent', desc: d, uom, qty: q,
        price: Math.round(price * (1 + (((j + i + seed) % 5) - 2) * 0.012) * 100) / 100,
        /* The part number the rule joins on is shared; otherwise each document
           carries its own, as reorders and second sources do. */
        spn: rule === 3 ? `${spn}-${j + 1}` : spn,
        mpn: rule === 2 && j ? '' : mpn,
      };
    });
    const total = sources.reduce((t, x) => t + x.qty * x.price, 0);
    const q = sources.reduce((t, x) => t + x.qty, 0);
    return {
      desc, uom, qty: q, price: Math.round((total / q) * 100) / 100, commodity: row.commodity,
      spn, mpn, include: true, rule: OPP_RULES[rule], sources,
    };
  });
}

/* The pop-up's working copy: which row, and its lines as edited. Kept while
   the reader stays on the row, so reopening it does not lose their edits. */
let oppConsol = null;

/** The approved lines as the CSV the Sourcing agent receives. */
function oppConsolCsv(c) {
  const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const head = ['Line', 'Line-item Description', 'UoM', 'Quantity', 'Price', 'Commodity',
    'Supplier Part Number', 'Manufacturer Part Number'];
  const rows = c.items.filter((x) => x.include).map((x, i) => [i + 1, x.desc, x.uom, x.qty,
    Number(x.price).toFixed(2), x.commodity, x.spn, x.mpn]);
  return [head].concat(rows).map((r) => r.map(q).join(',')).join('\r\n');
}

/** The flow the row's AI action starts: the same three beats as a signal's
    Create Sourcing Event — the ask, the Event Creation Agent working, the
    request back for review — opened with the row's own ask. */
function oppSourcingFlow(rows, r, c) {
  const csv = c ? oppConsolCsv(c) : '';
  const on = c ? c.items.filter((x) => x.include) : [];
  const file = c ? {
    name: `consolidated-line-items-${r.commodity.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
    meta: `${on.length} line items · CSV`,
    href: `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`,
  } : null;
  const ask = { hold: 1600, msgs: [{ k: 'me', file,
    text: `${oppSourcingAsk(r)}${c ? ` The ${on.length} consolidated line items I approved are attached.` : ''}` }] };
  const base = NAVI_FLOWS[OPP_EVENT_FLOWS[r.commodity]];
  if (base) return { ...base, opp: r.id, beats: [ask].concat(base.beats.slice(1)) };
  return {
    signal: null, opp: r.id, item: r.commodity,
    eventId: `SE-2026-${String(640 + oppSeed(r)).padStart(4, '0')}`,
    beats: [
      ask,
      { hold: 3400, msgs: [{ k: 'work', agent: 'Event Creation Agent' }] },
      { msgs: [
        { k: 'say', text: 'Your sourcing event request is ready for review:' },
        { k: 'card', title: 'Review Request Form', sub: `Sourcing Event: ${r.commodity}`,
          act: 'navi-review' },
      ] },
    ],
    steps: ['Request Type', 'Request Details', 'Sourcing Details', 'Review Request'],
    title: 'Review Request',
    lead: 'You’re almost done! Take a minute to review the details of your request.',
    cta: 'Generate Sourcing Event',
    lines: c ? oppConsolLines(rows, r, on) : oppSourcingLines(rows, r),
  };
}

/** The hand-off once Navi has its answer: the sourcing flow takes over the
    chat after the reader's reply — `text`, or the attached file alone
    (`fileName`), whose lines then fill the request when it is a CSV that
    reads. Otherwise the request carries the category alone. */
function oppNaviContinue(text, fileName, withLines) {
  const r = oppConsol && oppAnyRow(oppConsol.rowId);
  if (!r || !naviChat.flow) return;
  const full = oppSourcingFlow(oppRows(), r, withLines ? oppConsol : null);
  const [ask, ...rest] = full.beats;
  const f = oppSourcingFlow(oppRows(), r, oppConsol).beats[0].msgs[0].file;
  const reply = { k: 'me', text, file: fileName ? { ...f, name: fileName,
    meta: withLines ? `${oppConsol.items.length} line items · CSV` : 'Uploaded' } : undefined };
  naviChat.flow = full;
  naviChat.drop = false;
  naviPlay([{ hold: 1600, msgs: [reply] }].concat(rest));
}

/** A file attached in Navi's upload window (Browse or a drop). A CSV is read
    for its line items; any other file goes along as a supporting document. */
function oppNaviFile(f) {
  if (!f || !oppConsol) return;
  if (!/\.csv$/i.test(f.name)) { oppNaviContinue('', f.name, false); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const items = oppParseCsv(String(reader.result || ''));
    if (items && items.length) oppConsol.items = items;
    oppNaviContinue('', f.name, !!(items && items.length));
  };
  reader.readAsText(f);
}

/** The review form's line items when the reader approved a consolidation:
    one accordion per approved line, the seven fields they reviewed as the
    request, and the row's sourcing details. */
function oppConsolLines(rows, r, items) {
  const invite = (oppSourcingLines(rows, r)[0].request.find((x) => x[0] === 'Supplier') || [])[1];
  return items.map((x) => ({
    name: x.desc,
    request: [
      ['Item Name', x.desc], ['UoM', x.uom], ['Quantity', String(x.qty)],
      ['Price', `$${oppAmount(x.price)}`], ['Commodity', x.commodity],
      ['Supplier Part Number', x.spn || '-'], ['Manufacturer Part Number', x.mpn || '-'],
    ],
    sourcing: [
      ['Contract Term', 'Annual'],
      ['Region', r.region !== 'None' ? r.region : 'All regions'],
      ['Needed by Date', '01/ 15/ 2027'],
      ['Supplier', invite || 'Preferred suppliers for the category'],
    ],
  }));
}

/** The AI glyph in a row's Actions: hand the opportunity to Navi's event
    creation agent. Spent once the event is drafted, and not offered on a
    closed opportunity. */
function oppAiAct(r) {
  const done = state.oppSourced[r.id];
  if (r.status !== 'Active') {
    return `<button class="sup-act con-act--link opp-ai" disabled title="Closed opportunity"
      aria-label="Closed opportunity">${mi('auto_awesome', 'mi--sm')}</button>`;
  }
  const label = done ? `Sourcing event ${done === 'drafted' ? '' : `${done} `}drafted`
    : 'Create sourcing event with Navi';
  return `<button class="sup-act con-act--link opp-ai${done ? ' is-done' : ''}" data-act="opp-source"
    data-arg="${esc(r.id)}" title="${esc(label)}" aria-label="${esc(label)}"
    >${mi(done ? 'check_circle' : 'auto_awesome', 'mi--sm')}</button>`;
}

/** Match Conditions, opened by the filter glyph — the product's own panel
    (the reference after three conditions): one row per condition, each a
    Filter By, a Clause and a Value, joined by the match rule, with a + to add
    one under it and a ✕ to take it off. Commodity offers `include children`.
    Every control is real, so Search narrows the grid to what it says. */
function oppFilterPanel() {
  const conds = state.oppDraft && state.oppDraft.length ? state.oppDraft : OPP_DEFAULT_CONDS();
  const join = state.oppMatch === 'any' ? 'or' : 'and';
  const opt = (v, label, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
  const row = (c, i) => {
    const [, , kind] = oppField(c.field);
    const blank = OPP_BLANK.includes(c.clause);
    return `<div class="opp-cond" data-opp-cond="${i}">
      <span class="opp-cond__join">${i ? join : ''}</span>
      <label class="opp-cond__f"><span>Filter By</span>
        <select class="opp-sel" data-c="field" data-change="opp-cond-sync" aria-label="Filter by">
          ${OPP_FIELDS.map(([k, label]) => opt(k, label, k === c.field)).join('')}</select></label>
      <label class="opp-cond__f"><span>Clause</span>
        <select class="opp-sel" data-c="clause" data-change="opp-cond-sync" aria-label="Clause">
          ${OPP_CLAUSES[kind].map((cl) => opt(cl, cl, cl === c.clause)).join('')}</select></label>
      <label class="opp-cond__f"><span>Value</span>
        <input class="opp-val" data-c="value" type="${kind === 'date' ? 'date' : 'text'}"
          value="${esc(c.value || '')}" aria-label="Value"${blank ? ' disabled' : ''}></label>
      ${c.field === 'commodity' ? `<label class="opp-cond__kids"><input type="checkbox" data-c="children"${
    c.children ? ' checked' : ''}>include children</label>` : ''}
      <span class="spacer"></span>
      <button class="opp-cond__add" data-act="opp-cond-add" data-arg="${i}"
        aria-label="Add a condition">${mi('add', 'mi--xs')}</button>
      <button class="opp-cond__del" data-act="opp-cond-del" data-arg="${i}"
        aria-label="Remove this condition">${mi('close', 'mi--xs')}</button>
    </div>`;
  };
  return `<div class="opp-match">
    <div class="opp-match__bar">
      <span class="sup-match__label">Match Conditions</span>
      <select class="opp-sel opp-sel--match" data-change="opp-cond-sync" data-match="1" aria-label="Match">
        ${opt('all', 'Match all conditions', state.oppMatch !== 'any')}
        ${opt('any', 'Match at least one condition', state.oppMatch === 'any')}</select>
      <span class="spacer"></span>
      ${supBtn('Add group of conditions', { act: 'noop' })}
    </div>
    ${conds.map(row).join('')}
    <div class="opp-match__acts"><span class="spacer"></span>
      ${supBtn('Cancel', { act: 'opp-filter-cancel' })}
      ${btn('Search', { kind: 'primary', cls: 'se-btn sup-search-btn', act: 'opp-filter-apply' })}
    </div>
  </div>`;
}

/** The panel's rows as they stand on screen, into `state.oppDraft`. A Filter
    By change resets the clause to the new field's first when the old one does
    not apply to it. */
function oppReadDraft() {
  const els = [...document.querySelectorAll('[data-opp-cond]')];
  const m = document.querySelector('[data-match]');
  if (m) state.oppMatch = m.value;
  if (!els.length) { state.oppDraft = state.oppDraft || OPP_DEFAULT_CONDS(); return state.oppDraft; }
  state.oppDraft = els.map((el) => {
    const get = (k) => el.querySelector(`[data-c="${k}"]`);
    const field = get('field').value;
    const kind = oppField(field)[2];
    let clause = get('clause').value;
    if (!OPP_CLAUSES[kind].includes(clause)) clause = OPP_CLAUSES[kind][0];
    const kids = get('children');
    const prevKind = get('value').type === 'date' ? 'date' : 'text';
    return { field, clause, value: prevKind === kind ? get('value').value : '',
      children: kids ? kids.checked : field === 'commodity' };
  });
  return state.oppDraft;
}

/** The Views list: every opportunity type the org has, one view each, the
    way the product keeps them (CD-619124's mockup). */
function oppViewsPanel(rows) {
  const types = [...new Set(rows.map((r) => r.type))].sort();
  const item = (label, view) => `<button class="opp-views__item${(state.oppView || null) === view
    ? ' is-active' : ''}" data-act="opp-view" data-arg="${esc(view || '')}">${esc(label)}</button>`;
  return `<nav class="opp-views" aria-label="Views">
    <button class="opp-views__add" data-act="noop">+ Add View</button>
    ${item('All', null)}
    ${types.map((t) => item(t, t)).join('')}
  </nav>`;
}

/* The grid's columns: the narrow Related column sits before Data Source,
   shown only while Show Related Opportunities is ticked. */
const oppRelCol = () => state.oppShowRel;
function oppColumns() {
  return ['Created Date', { label: 'Opportunity Type', cls: 'opp-c-type' },
    { label: 'Opportunity Amount', cls: 'opp-c-amt' }, { label: 'Supplier', cls: 'opp-c-sup' },
    { label: 'Commodity', cls: 'opp-c-fix' }, { label: 'Transaction Region', cls: 'opp-c-fix' },
    'Transaction Period Start', 'Transaction Period End', 'Opportunity Status']
    .concat(oppRelCol() ? [{ label: 'Related', cls: 'opp-c-rel' }] : [])
    .concat([{ label: 'Data Source', cls: 'opp-c-fix' }, { label: 'Actions', cls: 'con-c-acts' }]);
}

/** One opportunity's cells, in `oppColumns()` order. */
function oppRowCells(rows, r) {
  return [
    cell(esc(r.created), 'opp-c-fix'),
    cell(esc(r.type), 'opp-c-type'),
    cell(`<button class="link" data-act="opp-details" data-arg="${esc(r.id)}"
      title="See the documents behind this amount">${esc(r.amount)}</button>`, 'opp-c-amt'),
    cell(r.supplier === 'None' ? 'None'
      : `<button class="link" data-act="noop">${esc(r.supplier)}</button>`, 'opp-c-sup'),
    cell(esc(r.commodity), 'opp-c-fix'),
    cell(esc(r.region), 'opp-c-fix'),
    cell(esc(r.from), 'opp-c-fix'),
    cell(esc(r.to), 'opp-c-fix'),
    cell(esc(r.status)),
  ].concat(oppRelCol() ? [cell(oppRowMarker(rows, r), 'opp-c-rel')] : []).concat([
    cell(esc(OPP_SRC[r.source] || r.source)),
    cell(`${oppAiAct(r)}
      ${oppAct('event_available', 'Add to sourcing plan')}
      ${oppAct('visibility', 'View opportunity')}
      ${oppAct('tune', 'Adjust parameters')}`),
  ]);
}

/** The grid: one row per opportunity, the origin of an Apply as Filter
    pointed out for a moment. */
function oppGridHTML(rows, shown) {
  const cols = oppColumns();
  if (!shown.length) {
    return `${table(cols.map((c) => (typeof c === 'string' ? c : c.label)), [])}<p class="opp-empty">No results found</p>`;
  }
  return table(cols, shown.map((r) => ({
    attrs: r.id === oppOrigin ? ' class="opp-origin" title="The opportunity these are related to"' : '',
    cells: oppRowCells(rows, r),
  })));
}

SCREENS.opportunities = {
  /* The workbench is a Reports surface, the same as the dashboard it is opened
     from, so the main menu does not move. */
  nav: 'Reports',
  subnav: () => reportsSubnav('Opportunities'),
  render: () => {
    const rows = oppRows();
    const shown = oppFiltered(rows);
    /* Applied conditions as chips while the panel is closed — the panel itself
       says what is applied while it is open. */
    const chips = state.oppFilterOpen ? '' : (state.oppConds || []).map((c, i) => (oppLive(c)
      ? `<span class="sup-chip">${esc(oppCondLabel(c))}
      <button data-act="opp-unfilter" data-arg="${i}"
        aria-label="Clear ${esc(oppCondLabel(c))}">${mi('cancel', 'mi--xs')}</button></span>` : '')).join('');
    return `<div class="se-legacy se-legacy--flat sup-screen opp-screen">
    <div class="sup-head"><h1>Opportunities</h1>
      <span class="spacer"></span>
      ${/* Only when the reader came from the dashboard's chart — arriving from
            the menu there is nothing to go back to. It survives clearing the
            filter, which is how the drill-down widens to the whole grid. */''}
      ${state.oppFrom ? `<button class="link opp-back" data-act="go" data-arg="cfo-dashboard"
        >${mi('arrow_back', 'mi--sm')}Back to CFO Dashboard</button>` : ''}
    </div>

    ${/* Rule-based opportunities are the pre-agent kind and this prototype has
          none, so the tab is there and inert — what it is next to is the point:
          these were recommended by an agent. */''}
    <div class="tabs se-tabs" role="tablist">
      <button role="tab" aria-selected="false" data-act="noop">Rule-Based Opportunities</button>
      <button role="tab" aria-selected="true" class="active"
        data-act="noop">Navi-Recommended Opportunities</button>
    </div>

    <section class="sup-list opp-list${state.oppViewsOpen ? ' has-views' : ''}">
      <div class="sup-list__head">
        <button class="opp-views__toggle${state.oppViewsOpen ? ' is-open' : ''}" data-act="opp-views"
          aria-expanded="${!!state.oppViewsOpen}">${mi(state.oppViewsOpen ? 'close' : 'menu', 'mi--sm')
}<span>Views</span></button>
        <h2>${esc(state.oppView || 'All')}</h2>
        <span class="spacer"></span>
        ${/* The related-opportunity markers in Supplier, Commodity and Region,
              on or off for the whole grid. */''}
        <label class="opp-showrel"><input type="checkbox" data-act="opp-showrel"
          ${state.oppShowRel ? 'checked' : ''}> Show Related Opportunities</label></div>

      <div class="opp-body">
        ${state.oppViewsOpen ? oppViewsPanel(rows) : ''}
        <div class="opp-main">
          <div class="sup-toolbar">
            ${chips}
            <span class="spacer"></span>
            <label class="sup-find"><input type="search" placeholder="Search"
              aria-label="Search opportunities">${mi('search', 'mi--sm')}</label>
            <button class="sup-icon${state.oppFilterOpen ? ' is-on' : ''}" data-act="opp-filter-toggle"
              aria-label="Filter" aria-expanded="${!!state.oppFilterOpen}">${mi('filter_alt', 'mi--sm')}</button>
            <button class="sup-icon" data-act="noop" aria-label="More actions">${
      mi('more_vert', 'mi--sm')}</button>
          </div>
          ${state.oppFilterOpen ? oppFilterPanel() : ''}

          ${oppGridHTML(rows, shown)}
          ${supPagerHTML()}
        </div>
      </div>
    </section>
    </div>`;
  },
};

/* ---------------------------------------------------------------------------
   Invoices › an invoice, and Bulk Edit on its lines
   ---------------------------------------------------------------------------
   The invoice record the Invoices tab opens on, drawn the way the product's
   newer invoice page is: the header card with its approvals, the summary,
   and the Lines grid. What it is here to show is Bulk Edit (the flow in the
   design):
     1. tick two or more lines — a selection bar reports the count;
     2. Edit Selected opens the Bulk Edit panel — a push panel at the right
        that squeezes the page rather than covering it, since there are six
        or more editable fields (fewer would take the compact modal);
     3. a value set once applies to every selected line, untouched fields
        keep their values;
     4. Apply Changes is enabled only once a field is set;
     5. the shared confirmation modal states the line count and the fields;
     6. Confirm applies it, and a toast reports it with Undo.
   ------------------------------------------------------------------------ */

const INVOICE = {
  number: 'EMEA-2026-02865-POBacked-Inv',
  status: 'Pending Approval',
  supplier: 'Meridian Technology Group',
  date: 'Oct 12, 2026',
  tags: ['Legal Document', 'EMEA Region'],
  approvals: [
    { name: 'John Franco', note: 'Oct 13, 2026', done: true },
    { name: 'AP Admin', note: 'Pending', current: true },
    { name: 'Approval Complete' },
  ],
  invoiceNo: 'EMEA-2026-02865',
  remit: 'Meridian Technology Group, 14 Kingsway, London WC2B 6UN, United Kingdom',
  requester: 'Hannah Baumbach',
  currency: 'USD',
};

/* The editable line fields, in the panel's order: the eight defaults, then
   the four custom fields. `opts` are the values a field can take; Billing is
   typed, the way the product's account string is. */
const INV_FIELDS = [
  { key: 'billing', label: 'Billing', group: 'default', type: 'text' },
  { key: 'contract', label: 'Contract', group: 'default',
    opts: ['CN-11872 Meridian Hardware MSA', 'CN-11904 EMEA Peripherals Agreement', 'None'] },
  { key: 'taxCode', label: 'Tax Codes', group: 'default',
    opts: ['VAT20 - Standard', 'VAT5 - Reduced', 'VAT0 - Zero Rated', 'RC - Reverse Charge'] },
  { key: 'taxRate', label: 'Tax Rate', group: 'default', opts: ['20%', '5%', '0%'] },
  { key: 'taxRef', label: 'Tax Reference', group: 'default',
    opts: ['GB 123 4567 89', 'IE 6388047V', 'DE 136695976'] },
  { key: 'commodity', label: 'Commodity', group: 'default',
    opts: ['Laptops & Notebooks', 'IT Hardware', 'IT Services', 'Peripherals'] },
  { key: 'category', label: 'Category', group: 'default',
    opts: ['End-User Computing', 'Accessories', 'Professional Services'] },
  { key: 'uom', label: 'UOM', group: 'default', opts: ['EA', 'BOX', 'HR', 'PK'] },
  { key: 'costCenter', label: 'Cost Center', group: 'custom',
    opts: ['CC204 - EMEA IT Operations', 'CC210 - EMEA Workplace', 'CC118 - Group IT'] },
  { key: 'project', label: 'Project Code', group: 'custom',
    opts: ['PRJ-2026-041 Laptop Refresh', 'PRJ-2026-052 Office Move', 'None'] },
  { key: 'gl', label: 'GL Account', group: 'custom',
    opts: ['6100 - IT Equipment', '6120 - IT Accessories', '6400 - IT Services'] },
  { key: 'dept', label: 'Department', group: 'custom', opts: ['IT', 'Facilities', 'Finance'] },
];
const INV_GROUPS = [['default', 'Default'], ['custom', 'Custom Fields']];

/* The invoice's lines, as authored. `state.invLines` is the working copy the
   page edits, made from these the first time the page opens. */
const INV_LINES_SEED = [
  ['Business laptop, 14-inch', 20, 'EA', 1185, 'Laptops & Notebooks', 'End-User Computing'],
  ['Business laptop, 16-inch', 12, 'EA', 1420, 'Laptops & Notebooks', 'End-User Computing'],
  ['Docking station, USB-C', 32, 'EA', 189, 'IT Hardware', 'Accessories'],
  ['27-inch monitor, QHD', 24, 'EA', 329, 'IT Hardware', 'Accessories'],
  ['Wireless keyboard and mouse set', 32, 'EA', 64.5, 'Peripherals', 'Accessories'],
  ['Laptop warranty extension, 3 years', 32, 'EA', 149, 'IT Services', 'Professional Services'],
  ['Laptop power adapter, 90W', 20, 'EA', 48.75, 'IT Hardware', 'Accessories'],
  ['On-site imaging and setup', 32, 'HR', 95, 'IT Services', 'Professional Services'],
].map(([desc, qty, uom, price, commodity, category], i) => ({
  id: `L${i + 1}`, n: i + 1, desc, qty, uom, price, commodity, category,
  billing: i < 2 ? 'EMEA-IT-6100-CC204' : 'EMEA-IT-6120-CC204',
  contract: i < 2 ? 'CN-11872 Meridian Hardware MSA' : (i < 5 ? 'CN-11904 EMEA Peripherals Agreement' : 'None'),
  taxCode: 'VAT20 - Standard', taxRate: '20%', taxRef: 'GB 123 4567 89',
  costCenter: 'CC204 - EMEA IT Operations', project: 'PRJ-2026-041 Laptop Refresh',
  gl: commodity === 'IT Services' ? '6400 - IT Services' : (i < 2 ? '6100 - IT Equipment' : '6120 - IT Accessories'),
  dept: 'IT',
}));

const invLines = () => {
  if (!state.invLines) state.invLines = INV_LINES_SEED.map((l) => ({ ...l }));
  return state.invLines;
};
const invTotal = () => invLines().reduce((t, l) => t + l.qty * l.price, 0);
const invMoney = (v) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* The Invoices area's own tabs. This is the newer page, so it takes the
   newer tab bar — white, with the lit tab underlined in the primary blue —
   rather than the legacy grey one Sourcing and Reports use. */
const INV_SUBNAV = ['Workbench', 'Invoices', 'Invoice Lines', 'Invoice Inbox', 'Uninvoiced Orders',
  'Accrual Report', 'Export to Accounting', 'Insights', 'Legal Invoices', 'More...'];

function invHeadCard() {
  const total = invTotal();
  const steps = INVOICE.approvals.map((a, i) => `<div class="inv-step${a.done ? ' is-done'
    : a.current ? ' is-current' : ''}">
      <span class="inv-step__dot">${a.done ? mi('check', 'mi--sm') : i + 1}</span>
      <span class="inv-step__text"><b>${esc(a.name)}</b>${a.note ? `<span>${esc(a.note)}</span>` : ''}</span>
    </div>${i < INVOICE.approvals.length - 1 ? '<span class="inv-step__line"></span>' : ''}`).join('');
  return `<section class="inv-card inv-head">
    <div class="inv-head__main">
      <div class="inv-head__title"><h1>${esc(INVOICE.number)}</h1>
        <span class="inv-status">${esc(INVOICE.status)}</span></div>
      <div class="inv-head__meta">
        <span>${mi('domain', 'mi--sm')}${esc(INVOICE.supplier)}</span><span class="inv-sep"></span>
        <span>${mi('calendar_today', 'mi--sm')}${esc(INVOICE.date)}</span><span class="inv-sep"></span>
        ${INVOICE.tags.map((t) => `<span class="inv-tag">${esc(t)}</span>`).join('')}
        <button class="inv-btn inv-btn--outline" data-act="noop">${mi('sell', 'mi--sm')}Add Tag</button>
      </div>
      <div class="inv-approvals">
        <div class="inv-approvals__head"><b>Approvals</b>
          <button class="inv-btn inv-btn--outline" data-act="noop">${mi('person_add', 'mi--sm')}Add Approver</button></div>
        <div class="inv-steps">${steps}</div>
      </div>
    </div>
    <div class="inv-head__total">
      <span class="inv-head__control">Control Total: <b>${invMoney(total)} ${INVOICE.currency}</b></span>
      <span class="inv-head__amount">${invMoney(total)} <small>${INVOICE.currency}</small></span>
      <button class="inv-btn inv-btn--outline" data-act="noop">${mi('sync', 'mi--sm')}Re-Calculate</button>
    </div>
  </section>`;
}

function invSummaryCard() {
  const f = (l, v, link) => `<div class="inv-f"><span>${esc(l)}</span>${link
    ? `<button class="link" data-act="noop">${esc(v)}</button>` : `<b>${esc(v)}</b>`}</div>`;
  return `<section class="inv-card" id="inv-details">
    <div class="inv-card__head"><h2>Summary</h2><span class="spacer"></span>
      <button class="inv-btn inv-btn--outline" data-act="noop">${mi('tune', 'mi--sm')}Configure</button></div>
    ${state.invNote === false ? '' : `<div class="inv-banner">${mi('info', 'mi--sm')}
      <span>This provides a condensed overview of the Invoice Details. Select ‘View All’ to access the
        default view.</span><button class="inv-banner__x" data-act="inv-note" aria-label="Dismiss">${
  mi('close', 'mi--sm')}</button></div>`}
    <div class="inv-fields">
      ${f('Supplier', INVOICE.supplier, true)}${f('Invoice #', INVOICE.invoiceNo)}
      ${f('Invoice Date', INVOICE.date)}${f('Control Total', `$ ${invMoney(invTotal())}`)}
      ${f('Status', INVOICE.status)}${f('Discount Amount', '$ 0.00')}
      ${f('Remit To', INVOICE.remit)}${f('Requester', INVOICE.requester)}
    </div>
    <button class="link inv-viewall" data-act="noop">View All</button>
  </section>`;
}

function invLinesCard() {
  const lines = invLines();
  const sel = state.invSel || [];
  const all = sel.length === lines.length;
  const flash = state.invFlash || [];
  const tick = (on, act, arg, label) => `<input type="checkbox" class="inv-chk" data-act="${act}"
    ${arg ? `data-arg="${arg}"` : ''} ${on ? 'checked' : ''} aria-label="${esc(label)}">`;
  return `<section class="inv-card" id="inv-lines">
    <div class="inv-card__head"><h2>Lines</h2><span class="spacer"></span>
      <label class="inv-check"><input type="checkbox" class="inv-chk" checked> Line Level Taxation</label>
      <button class="inv-icon" data-act="noop" aria-label="Collapse Lines">${mi('expand_less')}</button></div>
    <div class="inv-tools">
      <button class="inv-btn inv-btn--soft" data-act="noop">${mi('add', 'mi--sm')}Add New Line</button>
      <button class="inv-btn inv-btn--outline" data-act="noop">Pick Lines From PO</button>
      <button class="inv-btn inv-btn--outline" data-act="noop">Pick Lines From Contract</button>
      <span class="spacer"></span>
      <button class="inv-btn inv-btn--plain" data-act="noop">${mi('visibility', 'mi--sm')}View all${mi('arrow_drop_down', 'mi--sm')}</button>
      <label class="inv-search">${mi('search', 'mi--sm')}<input type="search" placeholder="Search"
        aria-label="Search lines"></label>
      <button class="inv-icon inv-icon--box" data-act="noop" aria-label="Filter">${mi('filter_list', 'mi--sm')}</button>
      <button class="inv-btn inv-btn--plain" data-act="noop">${mi('sort', 'mi--sm')}Sort by${mi('arrow_drop_down', 'mi--sm')}</button>
    </div>
    ${sel.length ? `<div class="inv-selbar">
      <span>${sel.length} ${sel.length === 1 ? 'item' : 'items'} selected</span>
      ${all ? '' : '<button class="inv-chip inv-chip--blue" data-act="inv-sel-all">Select all</button>'}
      <button class="inv-chip" data-act="inv-sel-clear">Clear Selection</button>
      <span class="inv-selbar__div"></span>
      <button class="inv-btn inv-btn--outline" data-act="inv-edit"${sel.length < 2
    ? ' disabled title="Select two or more lines to edit them together"' : ''}>${mi('edit', 'mi--sm')}Edit Selected</button>
    </div>` : ''}
    <div class="inv-table"><table class="tbl">
      <thead><tr><th class="inv-c-chk">${tick(all && lines.length, 'inv-sel-toggle-all', '', 'Select all lines')}</th>
        <th>Line</th><th>Description</th><th class="inv-c-num">Qty</th><th>UOM</th>
        <th class="inv-c-num">Price</th><th class="inv-c-num">Total</th><th>Commodity</th><th>Category</th>
        <th>Billing</th><th>Tax Code</th><th>Contract</th></tr></thead>
      <tbody>${lines.map((l) => `<tr class="${sel.includes(l.id) ? 'is-sel' : ''}${flash.includes(l.id) ? ' is-flash' : ''}">
        <td class="inv-c-chk">${tick(sel.includes(l.id), 'inv-sel', l.id, `Select line ${l.n}`)}</td>
        <td>${l.n}</td><td class="inv-c-desc">${esc(l.desc)}</td>
        <td class="inv-c-num">${l.qty}</td><td>${esc(l.uom)}</td>
        <td class="inv-c-num">${invMoney(l.price)}</td><td class="inv-c-num">${invMoney(l.qty * l.price)}</td>
        <td>${esc(l.commodity)}</td><td>${esc(l.category)}</td><td class="inv-c-nw">${esc(l.billing)}</td>
        <td class="inv-c-nw">${esc(l.taxCode)}</td>
        <td class="inv-c-nw" title="${esc(l.contract)}">${esc(l.contract.split(' ')[0])}</td></tr>`).join('')}</tbody>
    </table></div>
  </section>`;
}

/** The Bulk Edit panel: pushed in at the right, its body scrolling between a
    fixed head and a sticky footer. Values typed here are the draft
    (`state.invDraft`) until Apply Changes and its confirmation. */
function invPanel() {
  const d = state.invDraft || {};
  const n = (state.invSel || []).length;
  const field = (fd) => {
    const v = d[fd.key] || '';
    const control = fd.type === 'text'
      ? `<div class="inv-pf__row"><input class="inv-in" data-bf="${fd.key}" value="${esc(v)}"
          placeholder="Enter" aria-label="${esc(fd.label)}">
          <span class="inv-pf__icons">${mi('search', 'mi--sm inv-ic-find')}${mi('sync_alt', 'mi--sm inv-ic-swap')}</span></div>`
      : `<select class="inv-in${v ? '' : ' is-empty'}" data-bf="${fd.key}" aria-label="${esc(fd.label)}">
          <option value="">Select</option>
          ${fd.opts.map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}
        </select>`;
    return `<label class="inv-pf" data-bfl="${esc(fd.label.toLowerCase())}"><span>${esc(fd.label)}</span>${control}</label>`;
  };
  const open = state.invGroups || { default: true, custom: false };
  return `<aside class="inv-panel" aria-label="Bulk Edit">
    <div class="inv-panel__head"><h2>Bulk Edit</h2>
      <button class="inv-icon" data-act="inv-edit-cancel" aria-label="Close Bulk Edit">${mi('close')}</button></div>
    <div class="inv-panel__body">
      ${state.invPanelNote === false ? '' : `<div class="inv-banner inv-banner--strong">${mi('info', 'mi--sm')}
        <span>Updates made will trigger defaulting and may override related fields on selected invoice
          lines.</span><button class="inv-banner__x" data-act="inv-panel-note" aria-label="Dismiss">${
  mi('close', 'mi--sm')}</button></div>`}
      <div class="inv-panel__bar"><span class="inv-count">${n} lines selected</span><span class="spacer"></span>
        <label class="inv-search">${mi('search', 'mi--sm')}<input type="search" placeholder="Search"
          data-bsearch="1" aria-label="Search fields"></label></div>
      <div class="inv-acc">
        ${INV_GROUPS.map(([g, label]) => {
    const fs = INV_FIELDS.filter((f) => f.group === g);
    return `<div class="inv-acc__sec${open[g] ? ' is-open' : ''}">
          <button class="inv-acc__head" data-act="inv-group" data-arg="${g}" aria-expanded="${!!open[g]}">
            ${esc(label)} (${fs.length})<span class="spacer"></span>${mi(open[g] ? 'expand_less' : 'expand_more')}</button>
          ${open[g] ? `<div class="inv-acc__body">${fs.map(field).join('')}</div>` : ''}
        </div>`;
  }).join('')}
      </div>
    </div>
    <div class="inv-panel__foot">
      <button class="inv-btn inv-btn--outline inv-btn--lg" data-act="inv-edit-cancel">Cancel</button>
      <button class="inv-btn inv-btn--primary inv-btn--lg" data-act="inv-apply" id="inv-apply"${
  invDirty().length ? '' : ' disabled'}>Apply Changes</button>
    </div>
  </aside>`;
}

/** The fields the draft actually sets. */
const invDirty = () => INV_FIELDS.filter((f) => String((state.invDraft || {})[f.key] || '').trim());

/** The panel's fields, read back into the draft before anything re-renders
    it, and Apply Changes enabled or not to match. */
function invReadPanel() {
  const els = document.querySelectorAll('[data-bf]');
  if (!els.length) return;
  const d = { ...(state.invDraft || {}) };
  els.forEach((el) => { d[el.dataset.bf] = el.value; el.classList.toggle('is-empty', !el.value); });
  state.invDraft = d;
  const b = document.getElementById('inv-apply');
  if (b) b.disabled = !invDirty().length;
}

/** The Bulk Edit panel runs from wherever it starts — under the tab bar at
    the top of the page, under the sticky top bar once scrolled — to the bottom
    of the window, so its footer is always on screen. */
function invFitPanel() {
  const p = document.querySelector('.inv-panel');
  if (!p || window.innerWidth <= 820) { if (p) p.style.height = ''; return; }
  const top = Math.max(57, p.getBoundingClientRect().top);
  p.style.height = `${Math.max(320, window.innerHeight - top)}px`;
}
window.addEventListener('scroll', invFitPanel, { passive: true });
window.addEventListener('resize', invFitPanel);

SCREENS.invoice = {
  nav: 'Invoices',
  onEnter: () => requestAnimationFrame(invFitPanel),
  subnav: () => `<nav class="se-subnav inv-subnav" aria-label="Invoice sections">
    <div class="se-subnav__row">
      ${INV_SUBNAV.map((label) => (label === 'Invoices'
    ? `<span class="se-subnav__item is-active" aria-current="page">${esc(label)}</span>`
    : `<button class="se-subnav__item" data-act="noop">${esc(label)}</button>`)).join('')}
    </div></nav>`,
  render: () => {
    const tab = state.invTab || 'details';
    const tabBtn = (id, label) => `<button role="tab" class="${tab === id ? 'active' : ''}"
      aria-selected="${tab === id}" data-act="inv-tab" data-arg="${id}">${esc(label)}</button>`;
    return `<div class="inv-wrap${state.invPanel ? ' has-panel' : ''}">
      <div class="inv-main">
        ${invHeadCard()}
        <div class="inv-tabs" role="tablist">${tabBtn('details', 'Invoice Details')}${tabBtn('lines', 'Lines')}
          ${tabBtn('totals', 'Totals & Taxes')}${tabBtn('payments', 'Payments')}</div>
        ${invSummaryCard()}
        ${invLinesCard()}
      </div>
      <nav class="inv-rail" aria-label="Invoice tools">
        ${[['menu', 'Menu'], ['description', 'Documents'], ['attach_file', 'Attachments'],
    ['forum', 'Comments'], ['history', 'History']].map(([ic, l]) => `<button class="inv-icon"
          data-act="noop" aria-label="${l}" title="${l}">${mi(ic)}</button>`).join('')}
      </nav>
      ${state.invPanel ? invPanel() : ''}
    </div>`;
  },
};

/* ===========================================================================
   4. OVERLAYS  (OVERLAY destinations — drawers, modals, tooltips, toast)
   ======================================================================== */

const OVERLAYS = {};

/* Confirm Bulk Edit? — the shared confirmation every bulk change asks for:
   how many fields, on how many lines, and the fields themselves. */
OVERLAYS['inv-confirm'] = () => {
  const fs = invDirty();
  const n = (state.invSel || []).length;
  return {
    kind: 'modal', width: 520,
    head: `<h3>Confirm Bulk Edit?</h3><span class="spacer"></span>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `<p class="inv-confirm"><b>${fs.length} ${fs.length === 1 ? 'field' : 'fields'}</b> will be
      updated for <b>${n}</b> line items.</p>
      <ul class="inv-confirm__list">${fs.map((f) => `<li><span>${esc(f.label)}</span>
        <b>${esc(state.invDraft[f.key])}</b></li>`).join('')}</ul>`,
    foot: `<span class="spacer"></span>${btn('Cancel', { kind: 'outline-secondary', act: 'close' })}
      ${btn('Confirm', { kind: 'primary', act: 'inv-confirm' })}`,
  };
};

/* Review Consolidated Line Items — see `oppConsolidate`. Three steps:
   download the lines (Navi's suggested ones, or every line behind them),
   review and edit them, then proceed to Navi. The file is attached in Navi,
   not here — the modal says so twice. Navi cannot take the suggested lines
   as context (a development limit), so only the opportunity goes across. */
OVERLAYS['opp-consolidate'] = () => {
  const c = oppConsol;
  const row = c && oppAnyRow(c.rowId);
  if (!c || !row) return { kind: 'modal', width: 640, body: '<p>Nothing to consolidate.</p>' };
  if (c.origLines == null) {
    c.origLines = c.items.reduce((t, x) => t + x.sources.length, 0);
    c.docs = new Set(c.items.flatMap((x) => x.sources.map((y) => y.doc))).size;
  }
  return {
    kind: 'modal', width: 880,
    head: `<h3>Review Consolidated Line Items</h3><span class="spacer"></span>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `<div class="alert alert--flush">${mi('info', 'mi--sm')}
        <div class="alert__body"><div class="alert__text">Navi consolidated <b>${c.origLines} line items</b>
        from ${c.docs} documents into <b>${c.items.length}</b> for this ${esc(row.type)}
        opportunity (${esc(row.commodity)}, $${esc(row.amount)}). Download the lines to review them,
        then attach the CSV in Navi.</div></div></div>
      ${oppConsolStepper(c, row)}
      <div class="alert alert--warn opp-consol__note">${mi('attach_file', 'mi--sm')}
        <div class="alert__body"><div class="alert__title">Upload the CSV in Navi</div>
        <div class="alert__text">Files will not be uploaded here. After you select <b>Proceed to Navi</b>,
        use <b>Attach</b> in the Navi chat to upload your edited CSV.</div></div></div>`,
    foot: `${btn('Close', { kind: 'outline-secondary', act: 'close' })}<span class="spacer"></span>
      ${btn('Proceed to Navi', { kind: 'primary', icon: 'auto_awesome', act: 'opp-consol-send' })}`,
  };
};

/** The file names the two downloads use. */
const oppConsolFile = (row, all) => `${all ? 'all' : 'consolidated'}-line-items-${
  row.commodity.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;

/** The review, as the Clarity Kit's ordered horizontal stepper
    (cui-stepper, 20707:160809): Download, Review and Edit, Proceed to Navi.
    Step 1 carries both downloads; steps before the active one are done. */
function oppConsolStepper(c, row) {
  const active = c.downloaded ? 1 : 0;
  const line = '<li class="opp-stepper__line" aria-hidden="true"></li>';
  const step = (i, title, desc, act = '') => {
    const st = i < active ? 'complete' : i === active ? 'active' : 'default';
    const marker = st === 'complete' ? `<span class="opp-step__marker opp-step__marker--done">${mi('check')}</span>`
      : `<span class="opp-step__marker opp-step__marker--number">${i + 1}</span>`;
    return `<li class="opp-step opp-step--${st}"${st === 'active' ? ' aria-current="step"' : ''}>${marker}
      <span class="opp-step__text"><span class="opp-step__title">${title}</span>
        <span class="opp-step__description">${desc}</span>${act ? `<span class="opp-step__act">${act}</span>` : ''}</span></li>`;
  };
  return `<ol class="opp-stepper" aria-label="Review the lines">
    ${step(0, 'Download Lines', 'Download the lines Navi suggests, or every line they were consolidated from',
    `${btn('Download Suggested Lines', { kind: 'outline', sm: true, icon: 'download', act: 'opp-consol-download', arg: 'suggested' })}
     ${btn('Download All Lines', { kind: 'outline', sm: true, icon: 'download', act: 'opp-consol-download', arg: 'all' })}`)}${line}
    ${step(1, 'Review and Edit', 'Edit, add or remove lines in the CSV')}${line}
    ${step(2, 'Proceed to Navi', 'Attach the edited CSV when prompted')}
  </ol>`;
}

/** Download All Lines: every document line behind the suggestion, with the
    document and suggested line it was consolidated into. Same columns as the
    suggested file otherwise, so either one can be attached in Navi. */
function oppConsolAllCsv(c) {
  const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const head = ['Line', 'Document', 'Suggested Line', 'Line-item Description', 'UoM', 'Quantity', 'Price',
    'Commodity', 'Supplier Part Number', 'Manufacturer Part Number'];
  let n = 0;
  const rows = c.items.flatMap((x, i) => x.sources.map((y) => [n += 1, y.doc, i + 1, y.desc, y.uom, y.qty,
    Number(y.price).toFixed(2), x.commodity, y.spn, y.mpn]));
  return [head].concat(rows).map((r) => r.map(q).join(',')).join('\r\n');
}

/** The CSV the reader uploads, read back into lines: the same columns the
    download writes, quoted values allowed. Null when it has no description
    column, so the reader can be told. */
function oppParseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  const k = { desc: col('line-item description'), uom: col('uom'), qty: col('quantity'), price: col('price'),
    commodity: col('commodity'), spn: col('supplier part number'), mpn: col('manufacturer part number') };
  if (k.desc < 0) return null;
  return rows.filter((r) => r.some((v) => v.trim())).map((r) => ({
    desc: r[k.desc] || '', uom: r[k.uom] || 'EA', qty: Number(r[k.qty]) || 0, price: Number(r[k.price]) || 0,
    commodity: r[k.commodity] || '', spn: r[k.spn] || '', mpn: r[k.mpn] || '', include: true, sources: [],
  }));
}


/* --- what sits behind an opportunity --------------------------------------
   The Opportunity Amount opens "Details for <type> opportunity" (CD-616985),
   a page listing the document lines that make it up. Generated from the row,
   so the lines always add up to the amount on the grid. Coupa lines are
   Coupa's own invoices, so each document opens its detail; AIC lines are
   spend records loaded from outside Coupa, which list but do not open. */
let oppDocOpen = null;   // the line whose invoice detail is open

const OPP_LINE_ITEMS = {
  'IT Hardware': ['Docking station, USB-C', '27-inch monitor', 'Wireless keyboard and mouse set',
    'Laptop power adapter, 90W'],
  'Laptops & Notebooks': ['Business laptop, 14-inch', 'Business laptop, 16-inch',
    'Laptop warranty extension, 3 years'],
};
/* How a type reads in the details page's title, where it is not simply
   lowercased: "Details for payment term opportunity". */
const OPP_TYPE_TITLE = { 'Payment Terms': 'payment term' };
/* Columns a type of opportunity adds after Transaction Region. */
const OPP_TYPE_COLS = { 'Payment Terms': ['Payment Term', () => 'NET 45'] };
const OPP_LINE_SUPPLIERS = ['Vantage IT', 'Blue Ridge Systems', 'Northline Digital'];
const oppMDY = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;

/** The document lines behind an opportunity: 6 to 8 lines on invoices (or AIC
    spend records), newest first, every third document carrying a second line. */
function oppLines(row) {
  if (!row) return [];
  const seed = oppSeed(row) + 1;
  const n = 6 + (seed % 3);
  const weights = Array.from({ length: n }, (_, k) => ((seed * (k + 3) * 7919) % 97) + 6);
  const total = weights.reduce((a, b) => a + b, 0);
  let left = Math.round(row.value * 100);
  const end = new Date(row.to);
  const base = 700436000 + ((Math.round(row.value) * 37) % 3000);
  /* Which document each line is on, and its line number there: the second
     document, and every third after it, has two lines. */
  const at = [];
  for (let d = 1; at.length < n; d += 1) {
    at.push([d, 1]);
    if (d % 3 === 2 && at.length < n) at.push([d, 2]);
  }
  const lines = [];
  for (let k = 0; k < n; k += 1) {
    const [doc, line] = at[k];
    const cents = k === n - 1 ? left : Math.round((row.value * 100 * weights[k]) / total);
    left -= cents;
    const src = row.source === 'both' ? (doc % 2 ? 'ent' : 'aic') : row.source;
    const day = new Date(end.getTime() - (doc * 3 + 2) * 86400000);
    lines.push({
      id: `${row.id}-l${k}`, doc, line, source: src,
      number: String(base + 3623 - doc * 313),
      kind: src === 'aic' ? 'AIC Spend Record' : 'Invoice',
      date: oppMDY(day),
      supplier: row.supplier === 'None' ? OPP_LINE_SUPPLIERS[doc % 3] : row.supplier,
      amount: cents / 100,
      item: (OPP_LINE_ITEMS[row.commodity] || OPP_LINE_ITEMS['IT Hardware'])[k % 3],
    });
  }
  return lines;
}

const oppAnyRow = (id) => oppRows().find((r) => r.id === id);
const oppRowById = (id) => oppAnyRow(id) || oppRows()[0];

/* Details for <type> opportunity: Back to Opportunities, the title, and the
   lines in the grid's own card, with its search, filter and more actions. */
SCREENS['opp-details'] = {
  nav: 'Reports',
  subnav: () => reportsSubnav('Opportunities'),
  render: () => {
    const row = oppRowById(state.oppDetailFor);
    if (row.navi) return nsOppDetailsHTML(row);
    const lines = oppLines(row);
    const extra = OPP_TYPE_COLS[row.type];
    const region = row.region === 'None' ? 'North America' : row.region;
    return `<div class="se-legacy se-legacy--flat sup-screen opp-screen opp-detail">
      <button class="link opp-detail__back" data-act="go" data-arg="opportunities">Back to Opportunities</button>
      <div class="sup-head"><h1>Details for ${esc(OPP_TYPE_TITLE[row.type] || row.type.toLowerCase())} opportunity</h1></div>
      <section class="sup-list opp-list">
        <div class="opp-main">
          <div class="sup-toolbar"><span class="spacer"></span>
            <label class="sup-find"><input type="search" placeholder="Search"
              aria-label="Search document lines">${mi('search', 'mi--sm')}</label>
            <button class="sup-icon" data-act="noop" aria-label="Filter">${mi('filter_alt', 'mi--sm')}</button>
            <button class="sup-icon" data-act="noop" aria-label="More actions">${mi('more_vert', 'mi--sm')}</button>
          </div>
          <div class="opp-detail__grid">${table(['Document Type', 'Document', 'Spend Date', 'Line',
      'Amount', 'Currency', 'Supplier', 'Commodity', 'Account Type', 'Transaction Region']
      .concat(extra ? [extra[0]] : []),
    lines.map((l) => ({ cells: [
      cell(esc(l.kind)),
      cell(l.source === 'ent' ? `<button class="link" data-act="opp-doc" data-arg="${esc(l.id)}">${esc(l.number)}</button>`
        : esc(l.number)),
      cell(esc(l.date)), cell(String(l.line)), cell(esc(oppAmount(l.amount))), cell('USD'),
      cell(esc(l.supplier)), cell(esc(row.commodity)), cell('Chart of Accounts'), cell(esc(region)),
    ].concat(extra ? [cell(esc(extra[1](l)))] : []) })))}</div>
        </div>
      </section>
    </div>`;
  },
};

/** A Coupa document on the details page, opened as its invoice. */
OVERLAYS['opp-doc'] = () => {
  const row = oppRowById(state.oppDetailFor);
  const lines = oppLines(row);
  const d = lines.find((x) => x.id === oppDocOpen) || lines[0];
  const docLines = lines.filter((x) => x.doc === d.doc);
  const total = docLines.reduce((a, x) => a + x.amount, 0);
  const field = (l, v) => `<div class="opp-doc__f"><span>${esc(l)}</span><b>${esc(v)}</b></div>`;
  return {
    kind: 'modal', width: 808,
    head: `<h3>Invoice ${esc(d.number)}</h3><span class="spacer"></span>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `<div class="opp-doc__grid">
        ${field('Supplier', d.supplier)}${field('Invoice Date', d.date)}
        ${field('Status', 'Approved')}${field('Commodity', row.commodity)}
        ${field('Region', row.region === 'None' ? 'North America' : row.region)}${field('Total', oppAmount(total))}
      </div>
      <div class="sup-list opp-list opp-docs">${table(['Line', 'Description',
      { label: 'Qty', cls: 'opp-c-amt' }, { label: 'Unit Price', cls: 'opp-c-amt' },
      { label: 'Total', cls: 'opp-c-amt' }],
    docLines.map((x) => {
      const qty = Math.max(1, Math.round(x.amount / 450));
      return { cells: [cell(String(x.line)), cell(esc(x.item)), cell(String(qty), 'opp-c-amt'),
        cell(esc(oppAmount(x.amount / qty)), 'opp-c-amt'), cell(esc(oppAmount(x.amount)), 'opp-c-amt')] };
    }))}</div>`,
    foot: `<span class="spacer"></span>${btn('Close', { kind: 'outline-secondary', act: 'close' })}`,
  };
};

/* The Related Opportunities list's views: every related opportunity, or the
   ones sharing this row's supplier, commodity or region. `state.oppRelView`, reset each time the list opens. */
const OPP_REL_VIEWS = [['all', 'All'], ['supplier', 'Supplier'], ['commodity', 'Commodity'],
  ['region', 'Transaction Region']];

/** The related opportunities a view shows, most in common first. */
function oppRelView(rows, row, view) {
  const shared = (r) => Object.keys(OPP_REL_FIELDS).filter((k) => row[k] !== 'None' && r[k] === row[k]).length;
  const list = OPP_REL_FIELDS[view] ? oppRelated(rows, row, view) : oppAllRelated(rows, row);
  return list.slice().sort((a, b) => shared(b) - shared(a) || b.value - a.value);
}

/** The marker's list: every related opportunity once, in one table, with a
    View dropdown to narrow it to the ones sharing the supplier, commodity or
    region. The banner names this
    opportunity's own values, the ones the others are related by. Apply as
    Filter is the main action: it takes the reader to the grid with the
    view's conditions built in Match Conditions. */
function oppAllModal(rows, row) {
  const all = oppAllRelated(rows, row);
  const view = OPP_REL_VIEWS.some(([k]) => k === state.oppRelView) ? state.oppRelView : 'all';
  const list = oppRelView(rows, row, view);
  const fields = Object.keys(OPP_REL_FIELDS);
  /* Paged as the grid is, with sizes to suit a shorter list: Per page
     10 | 25 | 50, and the pages when the list runs past one. */
  const per = [10, 25, 50].includes(state.oppRelPer) ? state.oppRelPer : 10;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const page = Math.min(Math.max(0, state.oppRelPage || 0), pages - 1);
  const shown = list.slice(page * per, page * per + per);
  /* Each column a set share of the width (`opp-rc-*`). */
  const tbl = (items) => `<div class="sup-list opp-list opp-docs opp-rel-list">${table(
    [{ label: 'Opportunity Type', cls: 'opp-rc-type' }, { label: 'Opportunity Amount', cls: 'opp-c-amt opp-rc-amt' }]
      .concat(fields.map((k) => ({ label: OPP_REL_FIELDS[k], cls: `opp-rc-${k}` })),
        [{ label: 'Data Source', cls: 'opp-rc-src' }]),
    items.map((r) => ({ cells: [cell(esc(r.type)), cell(`<button class="link" data-act="opp-details"
      data-arg="${esc(r.id)}" title="See the document lines behind this amount">${esc(r.amount)}</button>`, 'opp-c-amt')]
      .concat(fields.map((k) => cell(esc(r[k]))), [cell(esc(OPP_SRC[r.source]))]) })))}</div>`;
  const count = (k) => oppRelView(rows, row, k).length;
  /* This opportunity's own values, the ones the others are related by. */
  const by = fields.filter((k) => row[k] && row[k] !== 'None')
    .map((k) => `${OPP_REL_FIELDS[k].toLowerCase()} (${esc(row[k])})`)
    .join(', ').replace(/, ([^,]*)$/, ' or $1');
  const option = ([k, label]) => {
    const n = count(k);
    /* The field name only; the banner already names the values. */
    return `<option value="${k}"${k === view ? ' selected' : ''}${n ? '' : ' disabled'}>${esc(label)}</option>`;
  };
  return {
    kind: 'modal', width: 960, height: '60vh',
    head: `<h3>Related Opportunities</h3><span class="spacer"></span>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `<div class="alert alert--flush">${mi('info', 'mi--sm')}
      <div class="alert__body"><div class="alert__text"><b>${all.length}</b> ${all.length === 1
    ? 'opportunity' : 'opportunities'} of other types ${all.length === 1 ? 'overlaps' : 'overlap'} with
      this ${esc(row.type)} opportunity of ${esc(row.amount)}.<br>They are related by its ${by}.</div></div></div>
      <div class="opp-rel-bar"><label><span>View</span>
        <select class="opp-rel-sel" data-change="opp-relview">
          ${OPP_REL_VIEWS.map(option).join('')}</select></label></div>
      ${tbl(shown)}
      ${oppRelPagerHTML(per, page, pages, list.length)}`,
    foot: `<span class="spacer"></span>${btn('Close', { kind: 'outline-secondary', act: 'close' })}
      ${btn('Apply as Filter', { kind: 'primary', icon: 'filter_alt', act: 'opp-rel-apply' })}`,
  };
}

/** The Related Opportunities list's pager: the grid's Per page bar (see
    supPagerHTML), working here, with Prev / page / Next links once the list
    runs past a page, and the count. */
function oppRelPagerHTML(per, page, pages, n) {
  const size = (v) => (v === per ? `<b>${v}</b>`
    : `<button class="link" data-act="opp-rel-per" data-arg="${v}">${v}</button>`);
  const nav = pages > 1 ? `<span class="opp-rel-pages">${page > 0
    ? `<button class="link" data-act="opp-rel-page" data-arg="${page - 1}">&lsaquo; Prev</button>` : '<span>&lsaquo; Prev</span>'}
    ${Array.from({ length: pages }, (_, i) => (i === page ? `<b>${i + 1}</b>`
    : `<button class="link" data-act="opp-rel-page" data-arg="${i}">${i + 1}</button>`)).join('')}
    ${page < pages - 1 ? `<button class="link" data-act="opp-rel-page" data-arg="${page + 1}">Next &rsaquo;</button>`
    : '<span>Next &rsaquo;</span>'}</span>` : '';
  return `<div class="sup-pager opp-rel-pager"><span>Per page</span>${size(10)}<span class="opp-rel-sep">|</span>${size(25)}<span class="opp-rel-sep">|</span>${size(50)}
    <span class="opp-rel-count">Showing ${n ? page * per + 1 : 0} - ${Math.min(n, (page + 1) * per)} of ${n}</span>
    <span class="spacer"></span>${nav}</div>`;
}

/* The related-opportunity marker's list: everything another agent found for
   the same supplier, commodity or region. */
let oppRelFor = null;   // `rowId|field`
/* The row an Apply as Filter started from, pointed out in the filtered grid
   for a moment (see `opp-rel-apply`). */
let oppOrigin = null;
OVERLAYS['opp-related'] = () => {
  const rows = oppRows();
  const [id] = String(oppRelFor || '').split('|');
  const row = rows.find((r) => r.id === id) || rows[0];
  return oppAllModal(rows, row);
};


/* `sdShell`, `SD_TITLE`, `SD_BODY` and `impactsBlock` used to build the drawer
   as hand-written frames; `genericSignalDrawer` renders all of its states from
   live card state now, so they are gone. They were holding a second, stale copy
   of the ASN signal's title and description — the kind that gets edited by
   mistake instead of the real one in LANDING_SIGNALS. */

/* `Supplier COmmunication` (37:25948) is gone from every flow. It was toggled
   off in every frame of that Figma section already, and the action forms are the
   last place it appeared — Email Supplier lives in the Transfer Summary and
   Renewal Request headers, which is the whole of what it offered. */

/* --- Signal Details drawer parts (node 37:25948) -------------------------
   The four frames in that section are one drawer in four states, so they are
   built here from shared parts and differ only by the live card state:

     New / no action   Impacts, Actions with the gradient Navi panel and its
                       CTA, `Last Updated : --`; Mark As Completed enabled
                       (it no longer waits on the action, R48)
     Action taken      the Navi panel becomes the completed action — check
                       icon, `<Action> was initiated on <date>`, Last Updated
                       by line
     Completed         the Completed chip, and both Mark As Completed and
                       Dismiss Signal are disabled
   ---------------------------------------------------------------------- */

const sdHead = () => `<h4>Signal Details</h4>
  <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`;

/** 37:25948 header block — title + pin, description, then the chip row. */
function sdHeadBlock(s, st, title) {
  return `<div class="sd-head-block">
    <div class="sd-stack">
      <div class="sd-title-row">
        <div class="sd-title">${esc(title || s.title)}</div>
        <button class="pin${st.pinned ? ' is-pinned' : ''}" data-act="pin" data-arg="${s.id}"
          aria-pressed="${st.pinned}" aria-label="${st.pinned ? 'Unpin' : 'Pin'} this signal"
          >${mi('push_pin', 'mi--sm')}</button>
      </div>
      <p class="sd-body">${esc(s.body)}</p>
    </div>
    <!-- The provider badge leads this row exactly as it leads the card footer.
         The drawer has the width the card does not, so nothing here has to give
         way for it — see sourceMark. communityMark is its counterpart. A
         combined signal gives its data source the row, with the status chip
         and time on the row below, and so does a named provider (source.label):
         its mark and "Data source: <provider>" on top, the risk domain, status
         chip and time under it. -->
    ${dataSourceMark(s, true) ? `<div class="sd-meta">${sourceMark(s)}${communityMark(s)}${dataSourceMark(s, true)}</div>
    <div class="sd-meta">${statusChip(st.status)}<span class="ago">${esc(s.ago)}</span></div>`
    : s.source && s.source.label ? `<div class="sd-meta">${sourceMark(s)}<span class="ds-text">${esc(s.source.text || `Data source: ${s.source.name}`)}</span></div>
    <div class="sd-meta">${domainChip(s)}${statusChip(st.status)}<span class="ago">${esc(s.ago)}</span></div>`
    : `<div class="sd-meta">${sourceMark(s)}${communityMark(s)}${domainChip(s)}${statusChip(st.status)}
      <span class="ago">${esc(s.ago)}</span></div>`}
  </div>`;
}

/** Source Article: its own section, with View All Articles (n) in the head,
    and the lead article as a Clarity Card (Kit `.cui-card`, no media), each
    text style a size down from the Kit's: title, the date and source, the
    brief, then the topic chips with Read Article to their right. View All
    opens the article list in the drawer (sd-sv-articles); Read Article opens
    the article there (sd-sv-article), so it carries no new-tab icon. */
function sourceArticleBlock(s) {
  const arts = s.articles || [];
  if (!arts.length) return '';
  const a = arts[0];
  return `<div class="sd-block sd-block--art">
    <div class="sd-block__head" data-act="collapse">${mi('article', 'mi--lg mi--lightblue')}
      Source Article :<span class="spacer"></span>
      ${arts.length > 1 ? btn(`View All Articles (${arts.length})`, { kind: 'ghost', sm: true, act: 'sv-articles' }) : ''}
      <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
    <div class="sd-block__body">
      <div class="ccard ccard--no-media">
        <div class="ccard__body">
          <div class="ccard__text">
            <h3 class="ccard__title">${esc(a.title)}</h3>
            <p class="ccard__subtitle">${esc(byline(a))}</p>
            ${a.summary ? `<p class="ccard__description">${esc(a.summary)}</p>` : ''}
          </div>
          <div class="ccard__foot">
            <div class="ccard__chips">${(a.topics || []).map((t) => cuiChip(t, 'nofill')).join('')}</div>
            ${btn('Read Article', { kind: 'outline', sm: true, act: 'sv-article', arg: '0' })}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/** Impacts (n) — the Pumpkin-bordered block, `Card-Impact` rows inside.
    `extra` is appended inside the block's body, so anything that quantifies the
    impact collapses away with it instead of being stranded outside when the
    block is closed. The count still reflects the impact rows only. */
function impactsSection(rows, extra = '') {
  if (!rows || !rows.length) return '';
  return `<div class="sd-block sd-block--warn">
    <div class="sd-block__head" data-act="collapse">${mi('warning', 'mi--lg mi--warn')}
      Impacts (${rows.length}) :<span class="spacer"></span>
      <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
    <div class="sd-block__body">
      ${rows.map(([head, detail]) => `<div class="sd-impact"><b>${esc(head)}</b>
        <span>${esc(detail)}</span></div>`).join('')}
      ${extra}
    </div>
  </div>`;
}

/** The numbers behind the impacts, rendered inside the Impacts block: a
    heading, a paragraph and a row of stat cards. Data-driven so a signal only
    has to author `exposure` to get it — see the field list at the top. */
function exposureBlock(ex) {
  if (!ex) return '';
  const stats = ex.stats || [];
  /* A stat's third element is optional. `{ peer, delta, dir }` reads it
     against a community peer, and `{ cta }` is a hand-off to Navi on a stat
     with no number to read a direction on. Either one moves the block to the
     KPI layout below; a block of plain pairs keeps the quiet label-over-value
     cards nothing else here needs. */
  if (stats.some((st) => st[2])) return exposureKpiBlock(ex);
  const stat = ([l, v]) => `<div class="sd-stat">
    <span>${esc(l)}</span>
    <div class="sd-stat__row"><b>${esc(v)}</b></div>
  </div>`;
  return `<div class="sd-exposure">
    <div class="sd-h">${esc(ex.title)}</div>
    <p class="sd-body">${esc(ex.text)}</p>
    ${stats.length ? `<div class="sd-stats">${stats.map(stat).join('')}</div>` : ''}
  </div>`;
}

/** The exposure block for a signal argued against the community (381:11043):
    the stat with a hand-off to Navi leads as a full-width card, its action at
    the right, and the KPIs follow in a row. Each KPI is the Metrics widget's
    own Card-NCT-KPI — value with the Trend Chart beside it, the delta chip,
    then the peer line — so it reuses `metricTile`'s markup, chip and chart
    rather than redrawing them; `.metric-tile--kpi` only reorders the chip
    above the peer and squares the radius to the frame's 8px. */
function exposureKpiBlock(ex) {
  const stats = ex.stats || [];
  const lead = ([l, v, t]) => `<div class="sd-lead">
    <div class="sd-lead__text"><span>${esc(l)}</span><b>${esc(v)}</b></div>
    <button class="sd-lead__cta" data-act="noop">${mi('auto_awesome', 'mi--xs')}${esc(t.cta)}</button>
  </div>`;
  const kpi = ([l, v, t]) => `<div class="metric-tile metric-tile--trend metric-tile--kpi">
    <span class="metric-tile__label"><span class="clip">${esc(l)}</span></span>
    <span class="metric-tile__value">${esc(v)}</span>
    ${deltaPill(t)}
    <span class="metric-tile__peer">Peer Average: <b>${esc(t.peer)}</b></span>
    ${trendChart(t.dir)}
  </div>`;
  const leads = stats.filter((st) => st[2] && st[2].cta);
  const kpis = stats.filter((st) => st[2] && st[2].dir);
  return `<div class="sd-exposure sd-exposure--kpi">
    <div class="sd-exposure__head">
      <div class="sd-h">${esc(ex.title)}</div>
      <p class="sd-body">${esc(ex.text)}</p>
    </div>
    ${leads.map(lead).join('')}
    ${kpis.length ? `<div class="sd-kpis">${kpis.map(kpi).join('')}</div>` : ''}
  </div>`;
}

/* `Donut chart` (206:26585) — the palette the Figma segments carry, in the
   order the legend lists them. The last entry is the catch-all "Other", which
   is why it is the light blue that dominates the reference: the point of the
   chart is how much sits outside the named suppliers. */
const DONUT_COLORS = ['#283593', '#26A69A', '#26C6DA', '#FB8C00', '#0059d6', '#039BE5'];

/** Where a category's spend actually sits, as a donut with its legend
    (206:26585). A stacked bar could carry the same numbers, but fragmentation
    is a question of how a whole divides — which is the shape a donut has and a
    bar does not.

    Drawn as one circle per slice with a `stroke-dasharray` arc and a rotation,
    so there are no hand-authored paths: the geometry follows from the
    percentages. `.donut--load` sweeps the arcs on from 12 o'clock as the drawer
    opens, the same load-in the line charts use. */
function donutBlock(d) {
  if (!d) return '';
  const R = 74, C = 2 * Math.PI * R, BOX = 208;
  let at = 0;
  const arcs = d.slices.map(([, pct], i) => {
    const dash = (pct / 100) * C;
    /* -90deg puts the first slice at 12 o'clock; each one starts where the
       previous ended. The 1.5px gap is the Figma's segment separation, taken
       off the arc rather than added between them so the ring still closes. */
    const rot = -90 + (at / 100) * 360;
    at += pct;
    return `<circle class="donut__arc" cx="${BOX / 2}" cy="${BOX / 2}" r="${R}"
      fill="none" stroke="${DONUT_COLORS[i % DONUT_COLORS.length]}" stroke-width="32"
      stroke-dasharray="${Math.max(dash - 1.5, 0).toFixed(2)} ${C.toFixed(2)}"
      transform="rotate(${rot.toFixed(2)} ${BOX / 2} ${BOX / 2})"
      style="--arc-i:${i};--arc-gap:${C.toFixed(2)}px"/>`;
  }).join('');

  const label = d.slices.map(([name, pct]) => `${name} ${pct}%`).join(', ');
  return `<div class="sd-mix">
    <div class="sd-h">${esc(d.label)}</div>
    <div class="donut donut--load">
      <div class="donut__ring">
        <svg viewBox="0 0 ${BOX} ${BOX}" role="img"
          aria-label="${esc(d.label)}: ${esc(label)}">
          <!-- The track the arcs sweep onto, in the hairline colour rather than
               s3: the tray behind it is already s3, so an s3 track would leave
               the arcs floating with no ring under them during the load. -->
          <circle cx="${BOX / 2}" cy="${BOX / 2}" r="${R}" fill="none"
            stroke="var(--b2)" stroke-width="32"/>
          ${arcs}
        </svg>
        ${d.centre ? `<div class="donut__centre" aria-hidden="true">
          <span>${esc(d.centre[0])}</span><b>${esc(d.centre[1])}</b></div>` : ''}
      </div>
      <ul class="donut__legend">
        ${d.slices.map(([name, pct, spend], i) => `<li>
          <i style="background:${DONUT_COLORS[i % DONUT_COLORS.length]}"></i>
          <span class="donut__name">${esc(name)}</span>
          <b>${esc(spend || `${pct}%`)}</b>
          <span class="donut__pct">${pct}%</span>
        </li>`).join('')}
      </ul>
    </div>
    ${d.note ? `<p class="sd-body">${esc(d.note)}</p>` : ''}
  </div>`;
}

/** The index behind an index-driven signal, drawn on its own drawer: the same
    card-with-a-chart the Price Index detail hand-builds, but read off the
    signal's `series` field so a signal only has to author the numbers. It sits
    above Impacts because it is the evidence for the headline — the reader wants
    to see the drop before being told what it costs. */
function seriesBlock(sr) {
  if (!sr) return '';
  /* The note reads the chart for you, which is exactly what the informational
     `.alert` is for — as a plain paragraph under the plot it was easy to skip.
     Through `emph`, so the figures it turns on stand out of the sentence. */
  return `<div class="card" style="padding:16px">
    <div class="section__head"><h4>${esc(sr.name)}</h4>
      <span class="muted">Period: ${esc(sr.period || 'Last 1 Year')}</span></div>
    ${indexChart(sr.values, sr.ticks, sr.yTitle || 'Index Value', sr.fmt, {
      peerValues: sr.peerValues, peerLabel: sr.peerLabel, ownLabel: sr.ownLabel })}
    ${sr.note ? `<div class="alert alert--flush">
      ${mi('info', 'mi--sm')}
      <div class="alert__body"><div class="alert__text">${emph(sr.note)}</div></div>
    </div>` : ''}
  </div>`;
}

/** One action, as the Navi-Recommended panel or as the taken action.
    A signal with a `doneCta` keeps a way back into what it produced (the
    request that was sent, the reassessment that was started) — otherwise the
    only record of it is a sentence.

    `multi` is set when the signal offers several: the panels then need to say
    which one Navi picked and which are alternatives, so the recommended one
    keeps the AI glyph and a Primary button while the others get an outline
    button. An alternative's `icon` is optional: without one it carries no glyph
    at all, in the head or on the button, which is how the two IT Hardware
    alternatives read — the AI glyph then belongs to Navi's pick alone and
    nothing competes with it. With a single action there is nothing to
    distinguish, so it renders exactly as it always has.

    `lead` marks the first action in the block — the panel 210:26882 describes.
    A signal with one action always leads, and a signal with several leads with
    Navi's pick, so the AI surface belongs to the recommendation in both cases
    and the alternatives below it stay plain. */
function actionPanel(s, a, multi, lead = true) {
  const taken = !a.readOnly && actionTaken(s, a);
  const arg = multi ? `${s.id}:${a.id}` : s.id;
  const done = a.doneCta || (!multi && s.doneCta);
  const cls = `navi-panel${lead ? ' navi-panel--lead' : ''}`;
  if (taken) {
    return `<div class="${cls} navi-panel--done">
      <div class="navi-panel__head">${mi('check_circle', 'mi--lg mi--ai')}
        <b>${esc(a.doneTitle || `${a.title} was initiated`)}</b></div>
      <p class="navi-panel__text">${esc(a.doneText || a.text)}</p>
      <div class="navi-panel__meta">${esc(metaLine(s) || 'Last Updated : --')}</div>
      ${done ? `<div class="navi-panel__foot">
        ${btn(done.label, { kind: 'outline', sm: true, icon: done.icon || 'open_in_new',
          act: 'view-action', arg })}</div>` : ''}
    </div>`;
  }
  /* The New variant hides the `Last Updated : --` placeholder — nothing has
     happened yet, so the row carries only the CTA. */
  const alt = multi && !a.pick;
  const glyph = alt
    ? (a.icon ? mi(a.icon, 'mi--lg mi--lightblue') : '')
    : mi('auto_awesome', 'mi--lg mi--ai');
  /* No chip on Navi's pick. The glyph, the gradient border and the Primary
     button already say which one it is, and the alternatives carry none of the
     three — a label saying so as well was the fourth time in one panel. */
  return `<div class="${cls}">
    <div class="navi-panel__head">${glyph}<b>${esc(a.title)}</b></div>
    <p class="navi-panel__text">${esc(a.text)}</p>
    <div class="navi-panel__foot">
      ${btn(a.cta || s.cta, { kind: alt ? 'outline' : 'primary', sm: true,
        icon: alt ? (a.ctaIcon || a.icon || '') : (a.ctaIcon || ''), act: 'signal-action', arg })}</div>
  </div>`;
}

/** Actions (n) — one panel per action, Navi's pick leading. The count is the
    number of actions the signal offers, so a three-action signal reads
    `Actions (3) :` and the reader can see all three before choosing. */
function actionsSection(s, st) {
  const acts = signalActions(s);
  if (!acts.length) return '';
  const multi = acts.length > 1;
  const ordered = multi
    ? acts.slice().sort((a, b) => (!!b.pick) - (!!a.pick))
    : acts;

  return `<div class="sd-block sd-block--ai">
    <div class="sd-block__head" data-act="collapse">${mi('assignment_turned_in', 'mi--lg mi--lightblue')}
      Actions (${acts.length}) :<span class="spacer"></span>
      <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
    <div class="sd-block__body">
      ${ordered.map((a, i) => actionPanel(s, a, multi, i === 0)).join('')}
    </div>
  </div>`;
}

/** <DialogActions> — all three are Medium Outline buttons; only the label
    colour differs (Close is Secondary, the other two Primary). Mark As
    Completed is enabled from the start on every signal, whether or not its
    action was taken (R48); both gate off once completed. */
function sdFoot(s, st) {
  const done = st.status === 'Completed';
  return `<span class="spacer"></span>
    ${btn('Close', { kind: 'outline-secondary', act: 'close' })}
    ${btn('Mark As Completed', !done
      ? { kind: 'outline', act: 'complete-signal', arg: s.id }
      : { kind: 'outline', disabled: true })}
    ${btn('Dismiss Signal', done
      ? { kind: 'outline', icon: 'remove_circle_outline', disabled: true }
      : { kind: 'outline', icon: 'remove_circle_outline',
          act: 'dismiss-signal', arg: s.id })}`;
}

/* --- Related Signals (Combined Opportunities, CD-619124) ---------------
   Other signals that read the same commodity, listed on a signal that names
   them in `related`. Each opens its own drawer in place of this one, and that
   drawer carries a bar back to the signal the reader came from — the reader
   acts on the original, the related ones are there to be read.

   `relatedFrom` is that way back: the id of the signal a related one was
   opened from. It only means anything while the drawer is open, so closing
   the drawer forgets it (see closeOverlay / closeAllOverlays). */
let relatedFrom = null;

const relatedOf = (s) => ((s && s.related && s.related.ids) || []).map(signalById).filter(Boolean);

/** The page's "alert on the signal": a line closing the card's Navi
    recommendation, saying how many related signals the drawer lists. It sits
    in the recommendation rather than as a chip by the title, so the title
    keeps its whole line. */
function relatedLine(s) {
  const n = relatedOf(s).length;
  if (!n) return '';
  const what = s.related.label ? ` for ${s.related.label.replace(/^[^:]*:\s*/, '')}` : '';
  return `<b class="navi-box__rel">${n} similar ${n === 1 ? 'opportunity' : 'opportunities'} found${esc(what)}.</b>`;
}

/** Related Signals (n): the group they share, then one card per signal with
    its own title and description and a View Signal button. */
function relatedSection(s) {
  const rel = relatedOf(s);
  if (!rel.length) return '';
  return `<div class="sd-block sd-block--related">
    <div class="sd-block__head" data-act="collapse">${mi('account_tree', 'mi--lg mi--lightblue')}
      Related Signals (${rel.length}) :<span class="spacer"></span>
      <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
    <div class="sd-block__body">
      ${s.related.label ? `<div class="sd-related__group">${esc(s.related.label)}</div>` : ''}
      ${rel.map((r) => `<div class="sd-related">
        <b>${esc(r.title)}</b>
        <p>${esc(r.cardBody || r.body)}</p>
        <div class="sd-related__foot">${btn('View Signal', { kind: 'outline-secondary', sm: true,
          act: 'view-related', arg: `${s.id}>${r.id}` })}</div>
      </div>`).join('')}
    </div>
  </div>`;
}

/** The bar at the top of a related signal's drawer, back to the one it was
    opened from. Nothing when the drawer was opened any other way. */
function relatedBackBar(id) {
  const from = relatedFrom && relatedFrom !== id && signalById(relatedFrom);
  if (!from) return '';
  return `<div class="sd-related-back">${mi('account_tree', 'mi--sm mi--lightblue')}
    <span>Related to <b>${esc(from.title)}</b></span><span class="spacer"></span>
    ${btn('Back to Signal', { kind: 'outline-secondary', sm: true, act: 'related-back' })}</div>`;
}

/* --- generic Signal Details drawer -------------------------------------
   Built from a card's own data, so any signal in LANDING_SIGNALS opens a real
   drawer without a bespoke overlay. Registered lazily under `sd:<id>` the
   first time it is opened, which keeps the OVERLAYS map addressable by the
   router (deep links like #/landing~sd:tariff-aluminium keep working).      */
function genericSignalDrawer(id) {
  const s = signalById(id);
  if (!s) return null;
  const st = sig(s);

  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      ${relatedBackBar(id)}
      ${sdHeadBlock(s, st)}
      ${seriesBlock(s.series)}
      ${sourceArticleBlock(s)}
      ${impactsSection(s.impacts, donutBlock(s.mix) + exposureBlock(s.exposure))}
      ${actionsSection(s, st)}
      ${relatedSection(s)}`,
    foot: sdFoot(s, st),
  };
}

/* Register a generic drawer for every signal without a bespoke one, so the
   router can resolve deep links like #/landing~sd:tariff-aluminium. */
SIGNALS.forEach((s) => {
  if (!s.detail) OVERLAYS[`sd:${s.id}`] = () => genericSignalDrawer(s.id);
});

/** Overlay id for a signal: its bespoke drawer if it has one, else generic. */
const signalOverlayId = (s) => s.detail || `sd:${s.id}`;

/* `sd-new` used to be three hand-built frames — New, action-taken and
   Completed — with no shared state, so Mark As Completed there could not
   update the card behind it. The generic drawer now renders all three from
   the live card state, so this is just an alias for the ASN signal.        */
OVERLAYS['sd-new'] = () => genericSignalDrawer('asn-delayed');

/* --- Completing or dismissing a signal with related ones ------------------
   A signal that lists Related Signals asks first whether Mark As Completed
   or Dismiss Signal should take its related signals with it: this signal
   (the primary action) or all of them. It counts the ones still open. A
   dismissal from it carries no Undo. */
let relatedAsk = null;        // { act: 'complete' | 'dismiss', id, ids }
let relatedAskBypass = false; // the answer is being carried out

/** Opens the question, and says so, when there is anything to ask. */
function askAboutRelated(act, s) {
  if (relatedAskBypass) return false;
  const open = relatedOf(s).filter((r) => {
    const rs = sig(r);
    return act === 'complete' ? rs.status !== 'Completed' && rs.status !== 'Dismissed' : rs.status !== 'Dismissed';
  });
  if (!open.length) return false;
  relatedAsk = { act, id: s.id, ids: open.map((r) => r.id) };
  openOverlay('sd-apply-related');
  return true;
}

/* Related Signals: one title for both actions, the details in an info
   banner. The signal the reader acted on is the primary action; taking its
   related signals along is the secondary one. */
OVERLAYS['sd-apply-related'] = () => {
  const q = relatedAsk || { act: 'complete', ids: [] };
  const s = signalById(q.id) || {};
  const dismiss = q.act === 'dismiss';
  const n = q.ids.length;
  const group = s.related && s.related.label ? ` for ${esc(s.related.label)}` : '';
  const verb = dismiss ? 'Dismiss' : 'Complete';
  return {
    kind: 'modal', width: 560,
    head: `<h3>Related Signals</h3><span class="spacer"></span>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `<div class="rel-ask__banner" role="note">${mi('info', 'mi--sm')}<span>This signal has
      ${n} related ${n === 1 ? 'signal' : 'signals'}${group}. ${dismiss
      ? `Dismissing all ${n + 1} moves them to Dismissed together.`
      : `Completing all ${n + 1} marks them as completed together.`}</span></div>
      <p class="rel-ask__lead">Do you want to ${dismiss ? 'dismiss' : 'complete'} the related
        ${n === 1 ? 'signal' : 'signals'} as well?</p>`,
    foot: `${btn('Cancel', { kind: 'outline-secondary', act: 'close' })}<span class="spacer"></span>
      ${btn(`${verb} All ${n + 1} Signals`, { kind: 'outline', act: 'rel-ask-go', arg: 'all' })}
      ${btn(`${verb} This Signal`, { kind: 'primary', act: 'rel-ask-go', arg: 'one' })}`,
  };
};

/* --- Off-Contract Spend Detected (CCS): the strategy list (371:1841) ------
   Review Category Strategy in the Multiple Strategies version turns the
   drawer to the category strategies covering IT Hardware. Each one, and View
   All Strategies, opens the Category Strategy page in a new tab; View Signal
   turns the drawer back. */
OVERLAYS['sd-ccs-strategies'] = () => {
  const s = signalById('off-contract-ccs');
  const st = sig(s);
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      <div class="sd-ccs-sel">${mi('check_circle', 'mi--lg mi--lightblue')}
        <b>Review Category Strategy selected</b><span class="spacer"></span>
        ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: signalOverlayId(s) })}</div>
      <div class="sd-ccs-list">
        <div class="sd-ccs-list__head"><span>Category Strategies (${OCCS_STRATEGIES.length})</span>
          <span class="spacer"></span>
          ${btn('View All Strategies', { kind: 'outline', sm: true, icon: 'open_in_new', act: 'occs-open-ccs' })}</div>
        <div class="sd-ccs-list__card">${OCCS_STRATEGIES.map(([n, route]) => `<button class="sd-ccs-item"
          data-act="occs-open-ccs" data-arg="${route}" aria-label="Open ${esc(n)} in Category Strategy"><span class="sd-ccs-item__text">
          <b>${esc(n)}</b><span>Last Updated: Nov 2026</span></span>${mi('open_in_new', 'sd-ccs-item__ico')}</button>`).join('')}</div>
      </div>`,
    foot: sdFoot(s, st),
  };
};

/* --- Prototype variants ---------------------------------------------------
   One prototype control at the bottom left that holds every signal's variant
   toggle, there to compare versions with the PM and not to be developed. On the
   landing page with no drawer open it lists all of them. With a signal's drawer
   (or one of its sub-drawers) open, it holds only that signal's toggle, as each
   signal's own switch used to. It sits above a published version's badge. */
const VARIANT_GROUPS = [
  { signal: 'off-contract-ccs', label: 'Strategy version', overlays: ['sd-ccs-strategies'],
    options: () => OCCS_ORDER.map((k) => ({ k, label: OCCS_VERSIONS[k].label, on: k === occsCurrent, act: 'occs-version' })) },
  { signal: SV_SIGNAL, label: 'Card type', overlays: ['sd-sv-articles', 'sd-sv-article'],
    options: () => Object.keys(SV_CARD_VARIANTS).map((k) => ({ k, label: SV_CARD_VARIANTS[k], on: k === svCardCurrent, act: 'sv-card' })) },
  { signal: DS_SIGNAL, label: 'Data source',
    options: () => Object.keys(DATA_SOURCE_LABEL).map((k) => ({ k, label: DATA_SOURCE_LABEL[k],
      on: k === (signalById(DS_SIGNAL) || {}).dataSource, act: 'ds-state',
      glyph: dataSourceGlyph(k) || '<span class="ds-mark ds-mark--none" aria-hidden="true"></span>' })) },
];

function syncVariants() {
  const top = overlayStack[overlayStack.length - 1];
  const groups = VARIANT_GROUPS.filter((g) => {
    if (g.routes) return !top && g.routes.includes(currentRoute) && (!g.when || g.when());
    const s = signalById(g.signal);
    if (!s) return false;
    if (!top) return currentRoute === 'landing';
    return top.id === signalOverlayId(s) || (g.overlays || []).includes(top.id);
  });
  let el = document.getElementById('proto-variants');
  if (!groups.length) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'proto-variants';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Prototype variants');
    document.body.appendChild(el);
  }
  /* Numbered by the signal's place in the authored rail, as the demo refers
     to them ("signal 1", "signal 3"). */
  /* By the card's place on the rail as it stands, so a signal that joins it
     (the Navi one) does not leave the labels pointing one card off. */
  const num = (id) => {
    const at = visibleSignals().findIndex((x) => x.id === id);
    return at > -1 ? at + 1 : LANDING_SIGNALS.findIndex((x) => x.id === id) + 1;
  };
  el.innerHTML = `<div class="pv__head"><b>Prototype variants</b><span>Not to be developed</span></div>
    ${groups.map((g) => `<div class="pv__row"><span class="pv__label">${g.title ? esc(typeof g.title === 'function' ? g.title(num) : g.title) : `Signal ${num(g.signal)} · ${esc(g.label)}`}</span>
      <div class="pv__opts">${g.options().map((o) => `<button class="${o.on ? 'is-on' : ''}${o.glyph ? ' has-glyph' : ''}"
        data-act="${o.act}" data-arg="${o.k}" aria-pressed="${o.on}">${o.glyph || ''}<span>${esc(o.label)}</span></button>`).join('')}</div></div>`).join('')}`;
}

/* --- Semantic Visions: the article list and the article -------------------
   Source Article's count turns the drawer to every article that reported the
   event, the way Related Signals opens another signal in place; an article
   opens in the drawer too, embedded. View Signal turns it back. */
let svArticleIdx = 0;

/** The bar at the top of both drawers. It always leads back to the signal:
    the article view lists the other articles itself, so it needs no way back
    to the list. */
function svBackBar(s, one) {
  return `<div class="sd-related-back">${mi('article', 'mi--sm mi--lightblue')}
    <span>${one ? 'Article for' : 'Articles for'} <b>${esc(s.title)}</b></span><span class="spacer"></span>
    ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: signalOverlayId(s) })}</div>`;
}

/** The article list as a Clarity List Box, Multicontent (Kit
    `.cui-listbox--multicontent`): one row per article — the title as the label,
    then the date and source, then the brief. */
OVERLAYS['sd-sv-articles'] = () => {
  const s = signalById(SV_SIGNAL);
  const st = sig(s);
  const arts = s.articles || [];
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      ${svBackBar(s, false)}
      <div class="sd-block">
        <div class="sd-block__head">${mi('article', 'mi--lg mi--lightblue')} Articles (${arts.length}) :</div>
        <ul class="clb clb--multicontent" role="listbox" aria-label="Articles">
          ${arts.map((a, i) => `<li class="clb__item" role="option" tabindex="0" data-act="sv-article" data-arg="${i}">
            <span class="clb__text"><span class="clb__label">${esc(a.title)}</span>
              <span class="clb__description">${esc(byline(a))}</span>
              ${a.summary ? `<span class="clb__description clb__brief">${esc(a.summary)}</span>` : ''}</span>
            ${mi('chevron_right', 'mi--sm')}
          </li>`).join('')}
        </ul>
      </div>`,
    foot: sdFoot(s, st),
  };
};

/** Under the open article, the others as small clickable cards with their
    brief, so the reader can see what each says before choosing — in place of
    pagination. A compact Clarity Card (clickable, no media); the Kit has no
    small size, so the padding and title step down, noted in the CSS. */
function moreArticles(arts, cur) {
  const rest = arts.map((a, i) => [a, i]).filter(([, i]) => i !== cur);
  if (!rest.length) return '';
  return `<div class="sd-more">
    <div class="sd-h">More Articles (${rest.length})</div>
    <div class="sd-more__grid">${rest.map(([a, i]) => `<div class="ccard ccard--no-media ccard--clickable ccard--compact"
      role="button" tabindex="0" data-act="sv-article" data-arg="${i}" aria-label="${esc(a.title)}">
      <div class="ccard__body"><div class="ccard__text">
        <h3 class="ccard__title">${esc(a.title)}</h3>
        <p class="ccard__caption">${esc(byline(a))}</p>
        ${a.summary ? `<p class="ccard__description">${esc(a.summary)}</p>` : ''}
      </div></div>
    </div>`).join('')}</div>
  </div>`;
}

/** The article embed. SV is to supply an embeddable URL per article; none of
    the demo articles has one, so the frame shows a stand-in page instead. */
function articleFrame(a) {
  if (a.url) return `<iframe class="sd-art__frame" src="${esc(a.url)}" title="${esc(a.title)}"></iframe>`;
  const page = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:Georgia,serif;margin:0;padding:32px 40px;color:#1b1f28;line-height:1.6}
    .pub{font:600 12px/1.4 Arial,sans-serif;color:#607590;text-transform:uppercase;letter-spacing:.06em}
    h1{font-size:26px;line-height:1.25;margin:8px 0 16px}
    .ph{margin-top:24px;padding:16px;border:1px dashed #9aa7b6;border-radius:8px;font:13px/1.5 Arial,sans-serif;color:#455468}
    </style></head><body><div class="pub">${esc(a.publisher)} · ${esc(a.date)}</div>
    <h1>${esc(a.title)}</h1>${a.summary ? `<p>${esc(a.summary)}</p>` : ''}
    <div class="ph">Stand-in for the article embed. The source article loads here once Semantic Visions supplies its URL.</div>
    </body></html>`;
  return `<iframe class="sd-art__frame" srcdoc="${esc(page)}" title="${esc(a.title)}"></iframe>`;
}

OVERLAYS['sd-sv-article'] = () => {
  const s = signalById(SV_SIGNAL);
  const st = sig(s);
  const arts = s.articles || [];
  const a = arts[svArticleIdx] || arts[0];
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      ${svBackBar(s, true)}
      <div class="sd-art__view">
        <b class="sd-art__title">${esc(a.title)}</b>
        <span class="sd-art__byline">${esc(byline(a))}</span>
        ${articleFrame(a)}
      </div>
      ${moreArticles(arts, arts.indexOf(a))}`,
    foot: sdFoot(s, st),
  };
};

/* --- 37:26126 Internal Warehouse Transfer form --------------------------
   Every ASN signal shares this form, so it is built against whichever signal
   launched it (`actionSignalId`) rather than a hard-coded one — otherwise Save
   would commit the landing card no matter which row you came from.          */
OVERLAYS['sd-transfer'] = () => {
  const s = signalById(actionSignalId) || signalById('asn-delayed');
  const back = signalOverlayId(s);
  /* Both ASN signals move stock between different warehouses, so the summary is
     read off the signal. The fallback keeps a deep link to this form standing
     even for a signal that has no transfer of its own. */
  const tr = s.transfer || { from: '--', fromLoc: '--', to: '--', toLoc: '--' };
  /* No Supplier Communication block in any state of this form — Email Supplier
     in the Transfer Summary header is the whole of what it offered. */
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      <div class="sd-block sd-block--ai">
        <div class="sd-block__head">${mi('auto_awesome', 'mi--lg mi--ai')}
          Internal Warehouse Transfer selected<span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('local_shipping', 'mi--lg')}Transfer Summary
          <span class="spacer"></span>
          ${btn('View Transfer Document', { kind: 'outline', sm: true, icon: 'open_in_new' })}
          ${btn('Email Supplier', { kind: 'outline', sm: true, icon: 'mail' })}</div>
        <div class="sd-block__body">
          <div class="form-grid">
            ${[['Item', 'Isopropyl Alcohol'],
               ['Description', 'High-purity, fast-evaporating clear liquid ideal for cleaning, '
                 + 'surface disinfection, and general solvent applications.'],
               ['From Warehouse', tr.from], ['From Location', tr.fromLoc],
               ['To Warehouse', tr.to], ['To Location', tr.toLoc],
               ['Transfer Quantity', 'All']].map(([l, v]) => `
              <label class="field"><span class="field__label">${esc(l)}<span class="req">*</span></span>
                <span class="field__control is-plain">${esc(v)}</span></label>`).join('')}
          </div>
        </div>
      </div>`,
    /* Save commits the action, which is what flips the signal to `actionTaken`
       and unlocks Mark As Completed on the drawer it returns to. */
    foot: `<span class="spacer"></span>
      ${btn('Cancel', { kind: 'secondary', act: 'swap', arg: back })}
      ${btn('Save', { kind: 'primary', act: 'commit-action', arg: s.id })}`,
  };
};

/* --- Expiring Supplier Certificate detail (demo signal 2) ----------------
   The generic drawer's parts — header block, Impacts with the script's supplier
   exposure folded in, the Navi Actions panel — and nothing else. The certificate
   itself is never a section on this drawer: before the action it is paperwork the
   reader has not asked for, and after it the renewal form holds the same fields,
   reached from `View Renewal Request` in the Actions panel. Reads from
   `openSignalId` so Mark As Completed here repaints the landing card.        */
OVERLAYS['sd-cert-expiry'] = () => genericSignalDrawer(openSignalId || 'cert-expiry-meridian');

/* --- Certificate renewal request (demo signal 2's action form) -----------
   The `couple of clicks` the script describes: the expiring certificate, who
   the request goes to, and Send Renewal Request. Save commits the action, so
   the drawer it returns to shows the request as sent and unlocks Mark As
   Completed — the same contract the transfer form has.                      */
OVERLAYS['sd-cert-renewal'] = () => {
  const s = signalById(actionSignalId) || signalById('cert-expiry-meridian');
  const back = signalOverlayId(s);
  const c = s.certificate || {};
  /* Two states, one form. Before the request is sent it is a form to submit;
     after, it is the record `View Renewal Request` on the drawer opens — same
     fields, no required marks, and Close instead of a second Send. */
  const sent = sig(s).actionTaken;
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      <div class="sd-block sd-block--ai">
        <div class="sd-block__head">${mi(sent ? 'check_circle' : 'auto_awesome', 'mi--lg mi--ai')}
          ${sent ? 'Certificate Renewal request sent' : 'Certificate Renewal selected'}
          <span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('workspace_premium', 'mi--lg')}Renewal Request
          <span class="spacer"></span>
          ${btn('View Certificate', { kind: 'outline', sm: true, icon: 'open_in_new',
    act: 'go', arg: 'supplier-certificates' })}</div>
        <div class="sd-block__body">
          <div class="form-grid">
            ${[['Certificate', c.name], ['Certificate Number', c.number],
               ['Supplier', s.supplierName], ['Certifying Body', c.body],
               ['Issued On', c.issued], ['Expires On', c.expires],
               ['Time Remaining', c.remaining],
               ['Request Type', 'Certificate Renewal'],
               ['Send To', 'Supplier Primary Contact'],
               ['Response Due By', 'Oct 24, 2026']].map(([l, v]) => `
              <label class="field"><span class="field__label">${esc(l)}${
                sent ? '' : '<span class="req">*</span>'}</span>
                <span class="field__control is-plain">${esc(v)}</span></label>`).join('')}
          </div>
        </div>
      </div>`,
    foot: sent
      ? `<span class="spacer"></span>
        ${btn('Back to Signal', { kind: 'secondary', act: 'swap', arg: back })}`
      : `<span class="spacer"></span>
        ${btn('Cancel', { kind: 'secondary', act: 'swap', arg: back })}
        ${btn('Send Renewal Request', { kind: 'primary', act: 'commit-action', arg: s.id })}`,
  };
};

/* --- Request an External Update Form or Process ---------------------------
   What the send glyph on the expiring certificate row opens. This is how the
   renewal is actually asked for in Coupa: the buyer picks one of the org's
   external forms and it goes out to the supplier's own contact. So the row hands
   over to the form library rather than back into the signal — the reader left
   the drawer to get to this page, and putting them back in it would undo the
   step they just took.

   `EXT_FORMS` is the library as this org has it, in the ascending order the sort
   claims, and `EXT_FORM_TARGET` is the one this certificate needs. Sending that
   one is signal 2's action; sending any other is a request that is simply not
   this one, and it says so rather than quietly taking the action anyway.      */
const EXT_FORMS = [
  'Annual Supplier Information Review',
  'Banking Details Update',
  'Certificate Renewal Request',
  'Contact Information Update',
  'Diversity Program Questionnaire',
  'Insurance Certificate Update',
  'Quality Certification Update',
  'Remit-To Address Update',
  'Supplier Risk Assessment',
  'W-9 Tax Form Request',
];
const EXT_FORM_TARGET = 'Certificate Renewal Request';
/* A page of the library, not the whole of it — the modal says which. */
const EXT_FORM_TOTAL = 24;

OVERLAYS['sup-ext-request'] = () => {
  const s = signalById('cert-expiry-meridian') || {};
  /* Once the request has gone out, its row says so instead of offering to send
     it again. Reopening the picker is how a presenter checks what was sent. */
  const sent = sig(s).actionTaken;
  return {
    kind: 'modal', width: 808,
    body: `<div class="sup-ext">
      <div class="sup-ext__head"><h3>Request an External Update Form or Process</h3>
        <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>
      </div>
      <p class="sup-ext__for">External update request for:
        <b>${esc(s.supplierName)}</b>.</p>

      <div class="sup-ext__tools">
        <label class="sup-ext__find"><span class="mi mi--sm" aria-hidden="true">search</span>
          <input type="search" aria-label="Search forms and processes"
            placeholder="Search forms and processes by name or description"></label>
        <span class="spacer"></span>
        <span class="sup-ext__sort" data-act="noop">Sort Ascending by Name${
      mi('expand_more', 'mi--sm')}</span>
      </div>
      <p class="sup-ext__count">Showing ${EXT_FORMS.length} of ${EXT_FORM_TOTAL} items</p>

      <ul class="sup-ext__list">
        ${EXT_FORMS.map((name) => `<li class="sup-ext__row"><span>${esc(name)}</span>
          <span class="spacer"></span>
          ${sent && name === EXT_FORM_TARGET
    ? `<span class="sup-ext__done">${mi('check', 'mi--sm')}Request Sent</span>`
    : `<button class="sup-ext__send" data-act="send-ext-form"
        data-arg="${esc(name)}">Send Request</button>`}</li>`).join('')}
      </ul>

      <div class="sup-ext__foot"><span class="spacer"></span>
        <button class="sup-ext__cancel" data-act="close">Cancel</button></div>
    </div>`,
  };
};

/* --- Supplier risk reassessment (demo signal 3's action form) -------------
   The script's closing beat: starting the reassessment is where Navi surfaces
   two qualified alternates in the same category. They sit in the same Navi-owned
   panel as the Recommended Metrics and Indices, so the suggestion is the one
   prominent thing on the form. Two states like the renewal form — a form to
   submit, then the record `View Risk Reassessment` reopens.                  */
OVERLAYS['sd-risk-reassess'] = () => {
  const s = signalById(actionSignalId) || signalById('supplier-risk-coastal');
  const back = signalOverlayId(s);
  const r = s.risk || {};
  /* This action's own state, not the signal's: the signal has two actions now,
     and reviewing the contract must not make the reassessment read as started. */
  const started = actionTaken(s, { id: 'risk-reassess' });
  const alts = r.alternates || [];
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      <div class="sd-block sd-block--ai">
        <div class="sd-block__head">${mi(started ? 'check_circle' : 'auto_awesome', 'mi--lg mi--ai')}
          ${started ? 'Supplier Risk Reassessment started' : 'Supplier Risk Reassessment selected'}
          <span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('assured_workload', 'mi--lg')}Reassessment
          <span class="spacer"></span>
          ${btn('View Supplier', { kind: 'outline', sm: true, icon: 'open_in_new' })}</div>
        <div class="sd-block__body">
          <div class="form-grid">
            ${[['Supplier', s.supplierName], ['Risk Score', `${r.from} → ${r.to}`],
               ['Open Purchase Orders', '2'], ['Contract Renewal', 'In 45 days'],
               ['Flag Contract For Review', 'Yes'],
               ['Assessment Type', 'Financial and Delivery Risk'],
               ['Owner', 'Category Manager'],
               ['Complete By', 'Oct 24, 2026']].map(([l, v]) => `
              <label class="field"><span class="field__label">${esc(l)}${
                started ? '' : '<span class="req">*</span>'}</span>
                <span class="field__control is-plain">${esc(v)}</span></label>`).join('')}
          </div>
        </div>
      </div>
      ${alts.length ? `
      <section class="navi-section rec-indices">
        <div class="navi-section__head">${mi('auto_awesome', 'mi--lg mi--ai')}
          <h4>Suggested Alternate Suppliers (${String(alts.length).padStart(2, '0')})</h4></div>
        <p class="mini-note" style="margin:0">Qualified suppliers in the same category, based on
          past performance and available capacity.</p>
        <div class="select-list">${alts.map(([name, hint]) => {
          const on = state.altSuppliers.has(name);
          return `<div class="select-list__row${on ? ' is-selected' : ''}">
            <span class="stitle">${esc(name)}<span class="shint">${esc(hint)}</span></span>
            <span class="spacer"></span>
            ${btn(on ? 'Selected' : 'Select', {
              kind: on ? 'outline' : 'primary', sm: true, icon: on ? 'check' : 'add',
              act: 'select-alt', arg: name,
            })}
          </div>`;
        }).join('')}</div>
      </section>` : ''}`,
    foot: started
      ? `<span class="spacer"></span>
        ${btn('Back to Signal', { kind: 'secondary', act: 'swap', arg: back })}`
      : `<span class="spacer"></span>
        ${btn('Cancel', { kind: 'secondary', act: 'swap', arg: back })}
        ${btn('Start Reassessment', { kind: 'primary', act: 'commit-action',
          arg: `${s.id}:risk-reassess` })}`,
  };
};

/* --- Contract review (demo signal 3's second action) ----------------------
   The alternative to reassessing the supplier: look at the contract the renewal
   clock is running on. It shows the contract itself, the two purchase orders
   already placed against it, and flags it for review — which is the one thing
   the script asks for before the renewal. Same two states as the reassessment
   form, and it deliberately carries no Navi panel: this action is not the
   recommended one, so nothing on it speaks for the agent.                    */
OVERLAYS['sd-contract-review'] = () => {
  const s = signalById(actionSignalId) || signalById('supplier-risk-coastal');
  const back = signalOverlayId(s);
  const c = s.contracts || {};
  const r = s.risk || {};
  const flagged = actionTaken(s, { id: 'review-contracts' });
  const orders = c.orders || [];
  return {
    kind: 'drawer', width: 720,
    head: sdHead(),
    body: `
      <div class="sd-block">
        <div class="sd-block__head">${mi(flagged ? 'check_circle' : 'flag', 'mi--lg')}
          ${flagged ? 'Contract flagged for review' : 'Contract Review selected'}
          <span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('description', 'mi--lg')}Contract Up For Renewal
          <span class="spacer"></span>
          ${/* The record itself is a page now, so the button that says so goes
                there rather than sitting dead in the header. */
    btn('View Contract', { kind: 'outline', sm: true, icon: 'open_in_new',
      act: 'go', arg: 'contracts' })}</div>
        <div class="sd-block__body">
          <div class="form-grid">
            ${[['Contract', c.id], ['Supplier', s.supplierName],
               ['Scope', c.scope], ['Annual Value', c.value],
               ['Renews On', c.renews], ['Notice Period', c.notice],
               ['Supplier Risk Score', `${r.from} → ${r.to}`],
               ['Flag For Review', flagged ? 'Yes' : 'Recommended']].map(([l, v]) => `
              <label class="field"><span class="field__label">${esc(l)}</span>
                <span class="field__control is-plain">${esc(v || '-')}</span></label>`).join('')}
          </div>
        </div>
      </div>
      ${orders.length ? `
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('receipt_long', 'mi--lg')}Purchase Orders In Flight
          (${String(orders.length).padStart(2, '0')})</div>
        <div class="sd-block__body">
          <div class="table-wrap"><table class="tbl">
            <thead><tr><th>Purchase Order</th><th>Item</th><th>Value</th><th>Delivery Due</th></tr></thead>
            <!-- The item description is the one column with room to give, so the
                 order number, the amount and the date each stay on one line and
                 it takes the wrap. -->
            <tbody>${orders.map((o) => `<tr>${o.map((v, i) => `<td${
              i === 1 ? '' : ' style="white-space:nowrap"'}>${
              i === 0 ? `<b>${esc(v)}</b>` : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>
          <p class="mini-note" style="margin:0">Both orders are already placed against this
            contract, so a review does not hold them up.</p>
        </div>
      </div>` : ''}`,
    foot: flagged
      ? `<span class="spacer"></span>
        ${btn('Back to Signal', { kind: 'secondary', act: 'swap', arg: back })}`
      : `<span class="spacer"></span>
        ${btn('Cancel', { kind: 'secondary', act: 'swap', arg: back })}
        ${btn('Flag For Review', { kind: 'primary', act: 'commit-action',
          arg: `${s.id}:review-contracts` })}`,
  };
};

/* --- Sourcing event draft (demo signal 4's action form) -------------------
   Two states like the renewal and reassessment forms, but the second state is
   the substance here rather than a receipt: once the event is drafted it is in
   `Draft` status with methanol in the item description, which is exactly where
   the script wants the embedded analytics — the pricing intelligence that says
   what the market did against what we last paid, and the bids as they roll in.
   Before the action those blocks would have nothing to show, so the draft state
   carries them and the pre-draft state carries the invite list instead.       */
OVERLAYS['sd-sourcing-event'] = () => {
  const s = signalById(actionSignalId) || signalById('price-drop-bulk-solvent');
  const back = signalOverlayId(s);
  const ev = s.sourcing || {};
  const drafted = sig(s).actionTaken;
  const sup = ev.suppliers || [];
  const bids = ev.bids || [];
  return {
    kind: 'drawer', width: 860,
    head: sdHead(),
    body: `
      <div class="sd-block sd-block--ai">
        <div class="sd-block__head">${mi(drafted ? 'check_circle' : 'auto_awesome', 'mi--lg mi--ai')}
          ${drafted ? `Sourcing Event ${esc(ev.eventId || '')} drafted by Navi`
            : 'Sourcing Event selected'}
          <span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>

      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('gavel', 'mi--lg')}Event Details
          <span class="spacer"></span>
          ${drafted ? `<span class="status status--new">Draft</span>` : ''}
          ${btn('View Category', { kind: 'outline', sm: true, icon: 'open_in_new' })}</div>
        <div class="sd-block__body">
          <div class="form-grid">
            ${[['Event Name', `${ev.item}: Market Reset`],
               ['Event ID', drafted ? ev.eventId : 'Assigned on draft'],
               ['Event Type', 'RFQ (Sealed Bid)'],
               ['Item', ev.item],
               ['Item Description', ev.description],
               ['Annual Volume', ev.volume],
               /* What the agent drafted, line by line — the same list the review
                  form reads, counted here so the two agree. */
               ['Line Items', String((ev.lines || []).length)],
               ['Invited Suppliers', String(sup.length)],
               ['Bids Due By', 'Oct 25, 2026']].map(([l, v]) => `
              <label class="field"><span class="field__label">${esc(l)}${
                drafted ? '' : '<span class="req">*</span>'}</span>
                <span class="field__control is-plain">${esc(v)}</span></label>`).join('')}
          </div>
        </div>
      </div>

      ${!drafted ? `
      <section class="navi-section rec-indices">
        <div class="navi-section__head">${mi('auto_awesome', 'mi--lg mi--ai')}
          <h4>Preferred Suppliers to Invite (${String(sup.length).padStart(2, '0')})</h4></div>
        <p class="mini-note" style="margin:0">Navi’s autonomous event creation agent assembled this
          invite list from your bulk solvent contracts and past award history.</p>
        <div class="select-list">${sup.map(([name, hint]) => `
          <div class="select-list__row">
            <span class="stitle">${esc(name)}<span class="shint">${esc(hint)}</span></span>
            <span class="spacer"></span>
            ${btn('Included', { kind: 'outline', sm: true, icon: 'check', disabled: true })}
          </div>`).join('')}</div>
        <p class="mini-note" style="margin:0">${mi('schedule', 'mi--xs')} In a near-future release
          you will be able to kick off the Autonomous Sourcing Event agent from here and let it run
          the event end to end.</p>
      </section>` : `

      <!-- Embedded analytics, in Draft status. Pricing intelligence first —
           the last purchase price against the 12-month range and the trend is
           what tells you whether a bid is tracking the market drop or keeping
           most of the saving. -->
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('insights', 'mi--lg')}Pricing Intelligence: ${esc(ev.description || '')}
          <span class="spacer"></span>
          <span class="delta delta--down">${mi('arrow_downward', 'mi--xs')}12.0% (6 Mo)</span></div>
        <div class="sd-block__body">
          <div class="sd-stats">${(ev.benchmark || []).map(([l, v]) =>
            `<div class="sd-stat"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>
          <div style="margin-top:16px">
            ${indexChart(METHANOL_PRICE, [2, 1.9, 1.8, 1.7, 1.6, 1.5], 'Price $ / gal',
              (t) => `$${Number(t).toFixed(2)}`)}
          </div>
          <p class="sd-body" style="margin-top:16px">Methanol last purchased at
            <b>$1.83 / gal</b> against a 12-month range of <b>$1.62 to $1.88</b>. The market
            benchmark now sits at <b>$1.62</b>, so a bid above roughly $1.70 is returning only a
            fraction of the <b>12%</b> the index says is available.</p>
        </div>
      </div>

      <!-- …then the bids themselves, side by side against that benchmark. -->
      <section class="table-wrap">
        <div class="table-wrap__head"><h3>Supplier Bids (${String(bids.length).padStart(2, '0')} of ${
          String(sup.length).padStart(2, '0')})</h3>
          ${btn('Compare Bids', { kind: 'outline', sm: true, icon: 'compare_arrows' })}</div>
        <div class="table-wrap__note">Each bid is measured against the market benchmark, so a
          competitive number is one that tracked the index down rather than held the old rate. Every figure here is the arithmetic on what the supplier put against each line,
          which is why it agrees with the event's own Responses tab.</div>
        ${table(['Supplier', 'Unit Price', 'Extended Total', 'Lead Time', 'vs Benchmark', 'Assessment'],
          seBids(ev).map((b) => ({
            cells: [
              cell(esc(b.supplier), 'name'), cell(`$${(b.units[0] || 0).toFixed(2)}`),
              cell(esc(seMoney(b.total))), cell(esc(b.lead)),
              cell(esc(sePct(b.gapPct))),
              cell(`<span class="delta delta--${b.gapPct <= 5 ? 'up' : 'down'}">${
                mi(b.gapPct <= 5 ? 'check_circle' : 'trending_up', 'mi--xs')}${
                b.gapPct <= 5 ? 'Competitive' : 'Above Market'}</span>`),
            ],
          })))}
        ${pager(`Showing 1 - ${bids.length} out of ${sup.length}`, '1 of 1')}
      </section>`}`,
    foot: drafted
      ? `<span class="spacer"></span>
        ${btn('Back to Signal', { kind: 'secondary', act: 'swap', arg: back })}`
      : `<span class="spacer"></span>
        ${btn('Cancel', { kind: 'secondary', act: 'swap', arg: back })}
        ${btn('Draft Event with Navi', { kind: 'primary', icon: 'auto_awesome',
          act: 'commit-action', arg: s.id })}`,
  };
};

/* --- Supplier fragmentation: View Opportunity ----------------------------
   The first of demo signal 5's three actions, and the only one that commits
   nothing — it is where the $1,789,520 the Opportunity Analysis agent generated
   is broken open, so the reader can decide whether the number is worth acting
   on before choosing between a sourcing event and re-scoping the agent. One
   state only, for that reason: `readOnly` on the action keeps its panel out of
   the taken state, so there is nothing here to record.                       */
OVERLAYS['sd-fragmentation-opportunity'] = () => {
  const s = signalById(actionSignalId) || signalById('supplier-fragmentation-it-hardware');
  const back = signalOverlayId(s);
  const f = s.fragmentation || {};
  const rows = f.subcats || [];
  return {
    kind: 'drawer', width: 860,
    head: sdHead(),
    body: `
      <div class="sd-block sd-block--ai">
        <div class="sd-block__head">${mi('auto_awesome', 'mi--lg mi--ai')}
          Opportunity generated by the Supplier Fragmentation Opportunity Analysis agent
          <span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>

      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('donut_small', 'mi--lg')}Opportunity Summary
          <span class="spacer"></span>
          <span class="ago">${esc(f.period || '')}</span></div>
        <div class="sd-block__body">
          <div class="sd-stats">
            ${[['Category Spend', f.total], ['Suppliers', String(f.suppliers || '')],
               ['Top 5 Supplier Share', f.top5], ['Consolidation Target', f.target],
               ['Addressable Opportunity', f.addressable]].map(([l, v]) =>
              `<div class="sd-stat"><span>${esc(l)}</span><b>${esc(v || '')}</b></div>`).join('')}
          </div>
          <p class="sd-body" style="margin-top:16px">The agent measures fragmentation as the share
            of category spend carried by the top suppliers in each subcategory, then sizes the
            addressable portion as the spend that could move onto them without exceeding their
            stated capacity. ${esc(f.addressable || '')} of the ${esc(f.total || '')} is addressable
            on that basis. The rest is either already concentrated or committed under contract.</p>
        </div>
      </div>

      <!-- The breakdown itself. Laptops carry the largest share and the widest
           spread, which is what makes re-scoping the agent to laptops the
           recommended action rather than sourcing the whole category. -->
      <section class="table-wrap">
        <div class="table-wrap__head"><h3>Opportunity by Subcategory (${
          String(rows.length).padStart(2, '0')})</h3>
          ${btn('Export', { kind: 'outline', sm: true, icon: 'download' })}</div>
        <div class="table-wrap__note">Spend for ${esc(f.period || '')}. A low top-2 share means the
          subcategory is spread thin, and that is where consolidation returns the most.</div>
        ${table(['Subcategory', 'Spend (H1 2026)', 'Suppliers', 'Top 2 Share', 'Addressable'],
          rows.map(([name, spend, sup, share, addr]) => ({
            cells: [cell(esc(name), 'name'), cell(esc(spend)), cell(esc(sup)),
              cell(`<span class="delta delta--${Number(String(share).replace('%', '')) >= 70
                ? 'up' : 'down'}">${esc(share)}</span>`),
              cell(esc(addr))],
          })))}
        ${pager(`Showing 1 - ${rows.length} out of ${rows.length}`, '1 of 1')}
      </section>`,
    foot: `<span class="spacer"></span>
      ${btn('Back to Signal', { kind: 'secondary', act: 'swap', arg: back })}`,
  };
};

/* --- Supplier fragmentation: Initiate a Sourcing Event -------------------
   Signal 5's third action — take IT Hardware to market as it stands. Two states
   like the bulk solvent event, but this one consolidates rather than re-prices,
   so the draft state carries the award scenarios (what each level of
   consolidation gets to) instead of pricing intelligence.                    */
OVERLAYS['sd-it-sourcing-event'] = () => {
  const s = signalById(actionSignalId) || signalById('supplier-fragmentation-it-hardware');
  const back = signalOverlayId(s);
  const f = s.fragmentation || {};
  const ev = f.event || {};
  const a = signalActions(s).find((x) => x.id === 'sourcing-event') || {};
  const drafted = actionTaken(s, a);
  const sup = ev.suppliers || [];
  return {
    kind: 'drawer', width: 860,
    head: sdHead(),
    body: `
      <div class="sd-block sd-block--ai">
        <div class="sd-block__head">${mi(drafted ? 'check_circle' : 'auto_awesome', 'mi--lg mi--ai')}
          ${drafted ? `Sourcing Event ${esc(ev.eventId || '')} drafted by Navi`
            : 'Sourcing Event selected'}
          <span class="spacer"></span>
          ${btn('View Signal', { kind: 'outline-secondary', sm: true, act: 'swap', arg: back })}</div>
      </div>

      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('gavel', 'mi--lg')}Event Details
          <span class="spacer"></span>
          ${drafted ? `<span class="status status--new">Draft</span>` : ''}
          ${btn('View Category', { kind: 'outline', sm: true, icon: 'open_in_new' })}</div>
        <div class="sd-block__body">
          <div class="form-grid">
            ${[['Event Name', `${ev.item}: Supplier Consolidation`],
               ['Event ID', drafted ? ev.eventId : 'Assigned on draft'],
               ['Event Type', 'RFQ (Multi-Lot)'],
               ['Category', ev.item],
               ['Scope', ev.description],
               ['Annualised Volume', ev.volume],
               ['Invited Suppliers', String(sup.length)],
               ['Bids Due By', 'Nov 8, 2026']].map(([l, v]) => `
              <label class="field"><span class="field__label">${esc(l)}${
                drafted ? '' : '<span class="req">*</span>'}</span>
                <span class="field__control is-plain">${esc(v || '')}</span></label>`).join('')}
          </div>
        </div>
      </div>

      ${!drafted ? `
      <section class="navi-section rec-indices">
        <div class="navi-section__head">${mi('auto_awesome', 'mi--lg mi--ai')}
          <h4>Suppliers to Invite (${String(sup.length).padStart(2, '0')})</h4></div>
        <p class="mini-note" style="margin:0">The five incumbents that carry 56% of category spend
          today, plus three qualified suppliers with capacity to absorb the consolidated volume.</p>
        <div class="select-list">${sup.map(([name, hint]) => `
          <div class="select-list__row">
            <span class="stitle">${esc(name)}<span class="shint">${esc(hint)}</span></span>
            <span class="spacer"></span>
            ${btn('Included', { kind: 'outline', sm: true, icon: 'check', disabled: true })}</div>`).join('')}</div>
        <p class="mini-note" style="margin:0">${mi('info', 'mi--xs')} Sourcing the whole category
          consolidates every subcategory at once. To consolidate the subcategories with the widest
          spread first, refine the Opportunity Analysis agent instead.</p>
      </section>` : `

      <!-- Award scenarios: what each level of consolidation actually gets to.
           This is the draft state's substance — the event exists to move the
           56% up, so the panel is the target expressed as awards. -->
      <div class="sd-block sd-block--tray">
        <div class="sd-block__head">${mi('insights', 'mi--lg')}Award Scenarios
          <span class="spacer"></span>
          <span class="delta delta--up">${mi('arrow_upward', 'mi--xs')}Target ${esc(f.target || '')}</span></div>
        <div class="sd-block__body">
          ${table(['Scenario', 'Suppliers Awarded', 'Top 5 Share After', 'Suppliers Retired',
            'Estimated Saving'], [
            ['As-is (no award)', '28', '56%', '0', '-'],
            ['Consolidate to 12', '12', '74%', '16', '$291K'],
            ['Consolidate to 8 (target)', '8', '81%', '20', '$429K'],
            ['Consolidate to 5', '5', '92%', '23', '$468K'],
          ].map((r, i) => ({
            cells: r.map((v, j) => cell(j === 0
              ? `${esc(v)}${i === 2 ? ' <span class="navi-pick">Meets target</span>' : ''}`
              : esc(v), j === 0 ? 'name' : '')),
          })))}
          <p class="sd-body" style="margin-top:16px">Consolidating to eight suppliers clears the 80%
            target and returns ${esc(f.addressable || '')} of the addressable opportunity. Going
            further to five adds little and concentrates supply risk in the category.</p>
        </div>
      </div>`}`,
    foot: drafted
      ? `<span class="spacer"></span>
        ${btn('Back to Signal', { kind: 'secondary', act: 'swap', arg: back })}`
      : `<span class="spacer"></span>
        ${btn('Cancel', { kind: 'secondary', act: 'swap', arg: back })}
        ${btn('Draft Event with Navi', { kind: 'primary', icon: 'auto_awesome',
          act: 'commit-action', arg: `${s.id}:sourcing-event` })}`,
  };
};

/* --- 37:26337 Price Index signal detail ---------------------------------
   Shared by every Price Index signal, so its chip and footer are built from
   whichever card is open — that is what lets Mark As Completed here repaint
   the landing card. Falls back to the landing signal for direct deep links. */
OVERLAYS['sd-price-index'] = () => {
  const s = signalById(openSignalId) || signalById('price-index-steel');
  const st = sig(s);
  return {
  kind: 'drawer', width: 720,
  head: sdHead(),
  body: `
    ${sdHeadBlock(s, st, 'Price Index increased: Steel Mill Products')}

    <div class="sd-block sd-block--warn">
      <div class="sd-block__head" data-act="collapse">${mi('warning', 'mi--lg mi--warn')}
        Impacts (1) :<span class="spacer"></span>
        <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
      <div class="sd-block__body"><div class="sd-impact">
        <b>Series Steel Mill Products is mapped to Commodity Steel</b></div></div>
    </div>

    <div class="card" style="padding:16px">
      <div class="section__head"><h4>Steel Mill Products</h4>
        <span class="muted">Period: Last 1 Year</span></div>
      ${indexChart(STEEL_INDEX, [100, 75, 50, 25, 0], 'Index Value')}
      <p class="sd-body" style="margin-top:16px">The index value for Steel Mill Products displays an
        <b>overall upward trend</b> over the 1-year period, climbing from a low around <b>20</b> in
        November to a peak near <b>85</b> in October. Despite mid-period fluctuations, notably a decline
        between April and July, the second half of the year shows stronger growth compared to
        the first.</p>
    </div>

    <div>
      <div class="sd-h" style="margin-bottom:8px">Overview</div>
      <p class="sd-body">This series affects 4 Active Suppliers, 3 Active Contracts,
        8 Purchase Orders and 7 Invoices.</p>
    </div>
    <div class="sd-stats">
      <div class="sd-stat"><span>Estimated Spend Impact</span><b>$124K</b></div>
      <div class="sd-stat"><span>PO Spend</span><b>$82K</b></div>
      <div class="sd-stat"><span>Invoices</span><b>$42.5K</b></div>
    </div>

    <div class="sd-block sd-block--ai">
      <div class="sd-block__head" data-act="collapse">${mi('assignment_turned_in', 'mi--lg mi--lightblue')}
        Actions (3) :<span class="spacer"></span>
        <span class="sd-chev">${mi('expand_less', 'mi--lg')}</span></div>
      <div class="sd-block__body">
        ${[['Initiate a Sourcing Event',
            'Market prices are fluctuating. Review your current contracts and category strategy to mitigate the impact on your forecasted spend.',
            'Create Sourcing Event', 'signal-action'],
           ['Review Contracts',
            'Review contracts to audit price adjustment clauses, check for fixed-price expiration dates, or renegotiate index-linked pricing terms to mitigate further price increases.',
            'Review', ''],
           ['Review PO',
            'Check if these orders can be consolidated, fast-tracked before further market increases, or held for renegotiation based on the 8.2% shift.',
            'Review', '']].map(([title, text, cta, act], i) => `
          <div class="navi-panel${i === 0 ? ' navi-panel--lead' : ''}">
            <div class="navi-panel__head">${mi(st.actionTaken && act ? 'check_circle' : 'auto_awesome', 'mi--lg mi--ai')}
              <b>${esc(title)}</b></div>
            <p class="navi-panel__text">${esc(text)}</p>
            ${st.actionTaken && act
              ? `<div class="navi-panel__meta">${esc(metaLine(s))}</div>`
              : `<div class="navi-panel__foot">${btn(cta, act
                  ? { kind: 'primary', sm: true, act, arg: s.id }
                  : { kind: 'outline-secondary', sm: true })}</div>`}
          </div>`).join('')}
      </div>
    </div>`,
  foot: sdFoot(s, st),
  };
};

/* --- 37:25275 Metrics-List drawer + 37:25274 info modal -----------------
   37:25281 Navi-Recommended Metrics: an AI-bordered panel (2px gradient
   stroke `Ai Colors/C1/Default`) over a horizontally-scrolling rail of
   fixed-width card-pin tiles, then the All Metrics table whose Actions column
   is the same pin. Pinning from either place adds the metric to the landing
   page Metrics widget, which is why both read from `state.metricPins`.      */
OVERLAYS['metrics-list'] = () => ({
  kind: 'drawer', width: 860,
  head: `<h4>Metrics</h4>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: `
    <section class="navi-section">
      <div class="navi-section__head">
        ${mi('auto_awesome', 'mi--lg mi--ai')}
        <h4>Navi-Recommended Metrics (${String(RECOMMENDED_METRICS.length).padStart(2, '0')})</h4>
      </div>
      <div class="metrics-rail">${RECOMMENDED_METRICS.map(metricTilePin).join('')}</div>
    </section>
    <section class="table-wrap">
      <div class="table-wrap__head"><h3>All Metrics</h3>${searchbox('Search Metrics')}</div>
      ${table(['Indicator Name', 'Metric Type', 'Unit of Measure', 'Current Value', 'Peer Value',
        { label: 'Change', cls: 'change' }, 'Actions'],
        ALL_METRICS.map(([name, type, unit, cur, peer], i) => ({
          cells: [
            cell(`<span class="row-link" data-act="overlay" data-arg="metric-info:all-metric-${i}"
              >${esc(name)}</span>`, 'name'),
            cell(esc(type)), cell(esc(unit)), cell(esc(cur)), cell(esc(peer)),
            /* Every row moves by its own measure, so the drawer says so too —
               the widget behind it is a strip of the same pills. */
            cell(deltaPill(METRICS_BY_ID[`all-metric-${i}`]), 'change'),
            cell(metricPin(METRICS_BY_ID[`all-metric-${i}`], 'cell'), 'actions'),
          ],
        })))}
      ${pager()}
    </section>`,
  foot: `<span class="spacer"></span>${btn('Cancel', { kind: 'secondary', act: 'close' })}`,
});

/* --- 37:25274 metric info modal ----------------------------------------
   Built from the metric that opened it, so the title, current value and peer
   average always match the tile or row behind the modal. `metric-info:<id>`
   is registered for every metric up-front, which also keeps deep links like
   #/landing~metric-info:lead-time working.                                 */
function metricInfo(m) {
  const rows = [
    ['Objective:', m.objective],
    ['Unit of Measure:', m.unit || '-'],
    ['Current Value:', m.value],
    ['Peer Average:', m.peer],
  ];
  /* The tile's trend pill is repeated here — it is part of what the card
     shows, so leaving it out would make the modal say less than the tile. */
  if (m.delta) rows.push(['Trend:', m.delta]);
  if (m.type) rows.push(['Metric Type:', m.type]);

  return {
    kind: 'modal', width: 476,
    head: `<h3>${esc(m.label)}</h3>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `
      <p class="metric-info__desc">${esc(m.desc)}</p>
      <div class="list-rows">
        ${rows.map(([l, v]) =>
          `<div class="list-row">${esc(l)}<span class="spacer"></span><b>${esc(v)}</b></div>`).join('')}
      </div>`,
    foot: `<span class="spacer"></span>${btn('Close', { kind: 'primary', act: 'close' })}`,
  };
}

Object.keys(METRICS_BY_ID).forEach((id) => {
  OVERLAYS[`metric-info:${id}`] = () => metricInfo(METRICS_BY_ID[id]);
});
/* Bare `metric-info` still resolves, for any link that predates the ids. */
OVERLAYS['metric-info'] = () => metricInfo(METRICS_BY_ID['high-risk-suppliers']);

/* --- 37:18587 History drawer -------------------------------------------- */
OVERLAYS.history = () => ({
  kind: 'drawer', width: 540,
  head: `<h4>History</h4>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: HISTORY.map((h) => `
    <div class="history-item"><div class="history-item__head"><b>${esc(h.name)}</b>
      <span>${esc(h.when)}</span></div><p>${esc(h.body)}</p></div>`).join('')
    + `<div class="sd-actions-row" style="justify-content:center;gap:24px">
        <button class="link" data-act="noop">Show More</button>
        <button class="link" data-act="noop">Show All</button></div>`,
  foot: `<span class="spacer"></span>${btn('Cancel', { kind: 'secondary', act: 'close' })}`,
});

/* --- 37:18496 Modal-Preference Suggestion ------------------------------- */
OVERLAYS['review-suggestions'] = () => ({
  kind: 'modal', width: 809,
  head: `<h3>Review Suggestions</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: `
    <p style="margin:0;font-size:14px;color:var(--t2)">Following Commodities and Suppliers are
      recommended based on your recent usage.</p>
    <div class="panels">
      <section><h4 style="margin-bottom:12px">Commodities (6)</h4>
        <div class="list-rows">${SUGGESTED_COMMODITIES.map((c) => `<div class="list-row">
          <span class="checkbox on">${mi('check', 'mi--xs')}</span>${esc(c)}</div>`).join('')}</div>
      </section>
      <section><h4 style="margin-bottom:12px">Suppliers (3)</h4>
        <div class="list-rows">${SUGGESTED_SUPPLIERS.map((c) => `<div class="list-row">
          <span class="checkbox on">${mi('check', 'mi--xs')}</span>${esc(c)}</div>`).join('')}</div>
      </section>
    </div>`,
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Add to Preferences', { kind: 'primary', act: 'apply-suggestions' })}`,
});

/* --- 37:22793 / 22840 / 22866 Modal-Select Series (Compare indices) ----- */

/** The colour a series carries on the landing chart, so a chip means the same
    thing in the drawer as it does in the legend. An index that isn't plotted
    has no colour of its own and falls back to the neutral dot. */
function seriesColor(label) {
  const s = CHART_SERIES.find((x) => x.label === label);
  return s ? s.color : 'var(--t3)';
}

function compareIndices(variant) {
  const chips = variant === 'trimmed' ? SELECTED_INDICES.slice(0, 4) : SELECTED_INDICES;
  return {
    kind: 'modal', width: 808,
    head: `<h3>Compare Indices</h3>
      <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
    body: `
      <p style="margin:0;font-size:14px;color:var(--t2)">Select indices to display on your chart
        (maximum: 5 indices).</p>
      ${chips.length >= 5 ? `
      <div class="alert alert--warn" style="margin:0">${mi('warning', 'mi--sm')}
        <div class="alert__body"><div class="alert__text"><b>Maximum of 5 indices reached.</b>
          &nbsp;Please remove an index from your selected list.</div></div></div>` : ''}
      <div>
        <div class="field__label" style="margin-bottom:8px">Selected Indices (${chips.length}/5):</div>
        <div class="chips">${chips.map((c) => `<span class="chip legend__chip">
          <span class="dot" style="background:${seriesColor(c)}"></span>
          <span class="label" title="${esc(c)}">${esc(c)}</span>
          <button class="x" data-act="swap" data-arg="compare-indices-trimmed"
            aria-label="Remove ${esc(c)}">${mi('close', 'mi--xs')}</button></span>`).join('')}</div>
      </div>
      <section class="navi-section rec-indices">
        <div class="navi-section__head">
          ${mi('auto_awesome', 'mi--lg mi--ai')}
          <h4>Recommended Indices (${String(RECOMMENDED_INDICES.length).padStart(2, '0')})</h4>
        </div>
        <p class="mini-note" style="margin:0">Recommendations based on your preferences and
          mapped Indices.</p>
        <div class="select-list">${RECOMMENDED_INDICES.map(([id, name]) => `
          <div class="select-list__row"><span class="sid">${esc(id)}</span>
            <span class="stitle">${esc(name)}</span><span class="spacer"></span>
            ${btn('Select', { kind: 'primary', sm: true, icon: 'add',
              act: 'swap', arg: 'compare-indices-trimmed' })}
          </div>`).join('')}</div>
      </section>
      ${seriesPicker()}`,
    foot: `<span class="spacer"></span>${btn('Save', { kind: 'primary', act: 'close' })}`,
  };
}
OVERLAYS['compare-indices'] = () => compareIndices('full');
OVERLAYS['compare-indices-trimmed'] = () => compareIndices('trimmed');

/** Shared "Select Series" CPI/PPI radio + search block. */
function seriesPicker(label = 'Select Series') {
  return `<div>
    <h4>${esc(label)}</h4>
    <div class="radio-row" role="radiogroup" aria-label="Index type" style="margin:12px 0">
      ${['CPI', 'PPI'].map((k) => {
        const on = state.seriesTab === k;
        return `<button class="radio${on ? ' on' : ''}" role="radio" aria-checked="${on}"
          data-act="series-tab" data-arg="${k}"><i></i>${k === 'CPI'
            ? 'Consumer Price Index (CPI)' : 'Producer Price Index (PPI)'}</button>`;
      }).join('')}
    </div>
    ${searchbox('Search Series')}
    <div class="select-list" style="margin-top:12px">${SERIES_LIB.map(([id, name]) => `
      <div class="select-list__row"><span class="sid">${esc(id)}</span>
        <span class="stitle">${esc(name)}</span><span class="spacer"></span>
        ${btn('Select', { kind: 'secondary', sm: true })}</div>`).join('')}</div>
  </div>`;
}

/* --- 37:18548 Modal-Add PI (Select Price Index Alerts) ------------------ */
OVERLAYS['add-pi-alerts'] = () => ({
  kind: 'modal', width: 808,
  head: `<h3>Select Price Index Alerts</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: `
    <p style="margin:0;font-size:14px;font-weight:700;color:var(--t1)">Select the alerts you want to
      activate to start receiving signals.</p>
    <div style="display:flex;justify-content:flex-end">${searchbox('Search Series ID or Name')}</div>
    <div class="select-list">${SERIES_LIB.map(([id, name], i) => `
      <div class="select-list__row"><span class="checkbox on">${mi('check', 'mi--xs')}</span>
        <span class="sid">${esc(id)}</span>
        <span class="stitle">${esc(name)}<span class="shint">${esc(ALERT_HINTS[i])}</span></span>
      </div>`).join('')}</div>`,
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Save', { kind: 'primary', act: 'close' })}`,
});

/* --- 37:20899 / 37:20928 Add Alert (2-step SWAP) ------------------------ */
function stepper(steps, current, actPrefix) {
  return `<div class="stepper">${steps.map(([n, label], i) => `
    ${i ? '<span class="step__bar"></span>' : ''}
    <button class="step${current === i ? ' active' : ''}" data-act="swap"
      data-arg="${actPrefix}${i + 1}"><i>${n}</i>${esc(label)}</button>`).join('')}</div>`;
}

OVERLAYS['add-alert'] = () => ({
  kind: 'modal', width: 808,
  head: `<h3>Add Alert</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: stepper([['1', 'Select Series'], ['2', 'Define Treshold']], 0, 'add-alert-step')
    + seriesPicker(),
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Next', { kind: 'primary', act: 'swap', arg: 'add-alert-step2' })}`,
});
OVERLAYS['add-alert-step1'] = OVERLAYS['add-alert'];

OVERLAYS['add-alert-step2'] = () => ({
  kind: 'modal', width: 808,
  head: `<h3>Add Alert</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: stepper([['1', 'Select Series'], ['2', 'Define Treshold']], 1, 'add-alert-step') + `
    <div>
      <div class="sd-h">All items in U.S. city average, all urban consumers, seasonally adjusted</div>
      <div class="chart-toolbar" style="margin:12px 0 0">
        <span class="mini-note">Period: Last 1 Year</span><span class="spacer"></span>
        <div class="range" role="group" aria-label="Value mode">
          <button class="active">Percentage</button><button>Value</button></div>
      </div>
      <div class="mini-note" style="margin:8px 0 12px">High: 42 &nbsp;|&nbsp; Low: 18.2
        &nbsp;|&nbsp; Average: 22.4</div>
      ${indexChart(ALERT_PREVIEW, [50, 25, 0, -25, -50], 'Index Value')}
    </div>
    <div class="form-grid">
      <label class="field">
        <span class="field__label">Trigger Condition<span class="req">*</span>
          ${infoIcon('trigger-condition')}</span>
        <span class="field__control" data-act="listbox" data-arg="condition">
          ${esc(state.alertCondition)}<span class="spacer"></span>${mi('expand_more', 'mi--sm')}</span>
      </label>
      <label class="field"><span class="field__label">Enter Value</span>
        <span class="field__control is-plain"><input style="border:0;outline:none;flex:1;min-width:0"
          value="5" aria-label="Trigger value"><span>%</span></span></label>
      <label class="field">
        <span class="field__label">Period (Months)<span class="req">*</span>
          ${infoIcon('period-months')}</span>
        <span class="field__control is-plain"><input style="border:0;outline:none;flex:1;min-width:0"
          value="3" aria-label="Period in months"></span></label>
    </div>`,
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Previous', { kind: 'secondary', act: 'swap', arg: 'add-alert-step1' })}
    ${btn('Save', { kind: 'primary', act: 'close' })}`,
});

/* --- 37:21992 / 37:22046 Add Mapping (2-step SWAP) --------------------- */
OVERLAYS['add-mapping'] = () => ({
  kind: 'modal', width: 808,
  head: `<h3>Add Mapping</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: stepper([['1', 'Select Commodity'], ['2', 'Select Mapped Index']], 0, 'add-mapping-step') + `
    <div>
      <h4>Select</h4>
      <div style="margin:12px 0">${searchbox('Search')}</div>
      <div class="select-list">${COMMODITY_TREE.map(([name, depth], i) => `
        <div class="select-list__row tree-row" style="--depth:${depth}">
          ${depth ? '' : `<span class="mini-note">Commodities</span>`}
          ${depth ? `<span class="stitle">${esc(name)}</span><span class="spacer"></span>
            ${btn('Select', { kind: 'secondary', sm: true, act: 'select-commodity', arg: name })}`
            : '<span class="spacer"></span>'}
        </div>`).join('')}</div>
    </div>`,
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Next', { kind: 'primary', act: 'swap', arg: 'add-mapping-step2' })}`,
});
OVERLAYS['add-mapping-step1'] = OVERLAYS['add-mapping'];

OVERLAYS['add-mapping-step2'] = () => ({
  kind: 'modal', width: 808,
  head: `<h3>Add Mapping</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: stepper([['1', 'Select Commodity'], ['2', 'Select Mapped Index']], 1, 'add-mapping-step') + `
    <div class="chips"><span class="chip chip--index">
      <span class="label">Commodity: ${esc(state.selectedCommodity)}</span>
      <button class="x" data-act="swap" data-arg="add-mapping-step1"
        aria-label="Change commodity">${mi('close', 'mi--xs')}</button></span></div>
    ${seriesPicker()}`,
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Previous', { kind: 'secondary', act: 'swap', arg: 'add-mapping-step1' })}
    ${btn('Save', { kind: 'primary', act: 'save-mapping' })}`,
});

/* --- Copy (the Agent Studio confirmation) -------------------------------
   The one thing standing between the built-in agent and a draft of it. Small,
   two buttons, and the body says what a copy is — so Copy and Edit on the view
   mode can both come through here rather than each explaining themselves. */
OVERLAYS['copy-agent'] = () => ({
  kind: 'modal', width: 520,
  head: `<h3>Copy</h3>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: `<p class="ov-prose">Creates a draft copy of the agent with the same settings and details.
    You can adjust the draft without affecting the original agent.</p>`,
  /* Cancel to the left, Copy to the right, the way the dialog is drawn. */
  foot: `${btn('Cancel', { kind: 'outline', act: 'close' })}<span class="spacer"></span>
    ${btn('Copy', { kind: 'primary', act: 'copy-agent' })}`,
});

/* --- 37:22145 Review Auto-Mapped Commodities --------------------------- */
OVERLAYS['review-mapped'] = () => ({
  kind: 'drawer', width: 720,
  head: `<h4>Review Auto-Mapped Commodities</h4>
    <button class="ov-close" data-act="close" aria-label="Close">${mi('close')}</button>`,
  body: `<div class="table-wrap">${table(['Commodities', 'Series', 'Actions'],
    AUTO_MAPPED.map(([c, s]) => ({
      cells: [cell(esc(c), 'name'), cell(esc(s)),
        cell('<button class="link">Edit</button>')],
    })))}${pager('Showing 1 -16 out of 50', 'Page 1 of 24')}</div>`,
  foot: `<span class="spacer"></span>
    ${btn('Cancel', { kind: 'secondary', act: 'close' })}
    ${btn('Confirm', { kind: 'primary', act: 'confirm-mapped' })}`,
});

/* --- tooltips (ON_HOVER overlays) -------------------------------------- */
const TOOLTIPS = Object.assign({}, TRACK_TIPS, {
  'data-source-both': 'Data source: Coupa + AIC',
  'data-source-aic': 'Data source: AIC',
  /* The filter icon on an Overlapping Agents row (Related Opportunities). */
  'bls-warning': 'Enable BLS from External Data to enable this signal.',
  'bls-about': 'Imports economic data, including the Consumer Price Index (CPI) and Producer Price Index (PPI), to help track inflation and benchmark category costs.',
  'trigger-condition': 'The specific threshold that must be met to trigger a signal',
  'period-months': 'The historical look-back period used to evaluate price trends.',
});

/* ===========================================================================
   5. NAVI CHAT  (212:47337 — the reveal; 212:60257 — the sourcing flow)
   ======================================================================== */

/* Not a conversation: a flow. An action hands the chat a script and it plays it
   out — the ask, the agent working, and what the agent produced. Everything
   after that the reader drives: the draft opens in a full-page review
   workspace, Generate drafts the event and lands on it, and on the event page
   the chat is still there to answer the one field the agent left empty.

   The script is a list of beats. A beat is a message or two and how long it
   holds before the next one arrives, and `naviChat.step` is the last beat
   revealed — so the panel is rebuilt from data on every step rather than by
   appending to the DOM, and a second agent can join a conversation already in
   progress by appending its own beats to it (`naviPlay`). That is what the base
   price recommendation is: the same panel, two more exchanges in it.

   Three views share that one message list — the floating panel, the review
   workspace (fixed1) and the artifact page (212:57685). Only the reader
   changes view; the reveal never does. */

const NAVI_FLOWS = {
  'sourcing-event': {
    signal: 'price-drop-bulk-solvent',
    /* The reveal, floating1 → floating3. The script's beat is that the event is
       launched *from the signal*, so the opening message is the signal's own
       ask. It carries the evidence as text rather than as floating1's attached
       document: the agent is being handed a signal the platform already holds,
       not a file the reader had to find, and a named index with its numbers in
       the sentence is what tells it what to draft. It stops at the draft coming
       back: the workspace opens when the reader opens the card, not on a timer. */
    beats: [
      { hold: 1600,
        msgs: [{ k: 'me',
          text: 'Create a sourcing event for bulk solvent with my preferred suppliers. The BLS '
            + 'Price Index for Bulk Solvent fell from 133 in April to 117 in October, a 12% drop '
            + 'over six months, and our 3 active contracts covering $1.9M of annual bulk solvent '
            + 'spend are still priced against the pre-drop index.' }] },
      { hold: 3400,
        msgs: [{ k: 'work', agent: 'Event Creation Agent' }] },
      { msgs: [
        { k: 'say', text: 'Your sourcing event request is ready for review:' },
        { k: 'card', title: 'Review Request Form', sub: 'Sourcing Event: Bulk Solvent',
          act: 'navi-review' },
      ] },
    ],
    /* fixed1. Three steps behind us because the agent answered them; Review
       Request is where it hands back. */
    steps: ['Request Type', 'Request Details', 'Sourcing Details', 'Review Request'],
    title: 'Review Request',
    lead: 'You’re almost done! Take a minute to review the details of your request.',
    cta: 'Generate Sourcing Event',
    /* Where Generate lands: the event itself, in Draft (212:53121). Navi has
       nothing left to say there — the chat closes on arrival, and the sparkle
       beside Base Price is what starts the next conversation. */
    route: 'sourcing-draft',
  },
  /* Same hand-off, for the community-benchmark signal: Create Sourcing Event
     leaves the drawer (or the card) for Navi too, rather than drafting an
     event, so a second signal reaching the chat is one more entry here
     instead of a second code path. */
  'sourcing-event-community': {
    signal: 'low-contract-spend-community',
    beats: [
      { hold: 1600,
        msgs: [{ k: 'me',
          text: 'Create a sourcing event for MRO and Office Supplies with my preferred suppliers. '
            + 'Our pre-approved contract spend is 48% against a community peer average of 86%, '
            + 'and the gap is concentrated in those two categories, led by North America and '
            + 'LATAM.' }] },
      { hold: 3400,
        msgs: [{ k: 'work', agent: 'Event Creation Agent' }] },
      { msgs: [
        /* MRO and Office Supplies are different categories with different
           suppliers — Navi says so here rather than drafting one event and
           letting the reader discover the split only once they are on the
           Sourcing page. */
        { k: 'say', text: 'MRO and Office Supplies don’t belong in the same event, so I’ll draft '
            + 'two separate sourcing events — one per category — with each one’s own preferred '
            + 'suppliers. Here’s the request for review:' },
        { k: 'card', title: 'Review Request Form', sub: 'Sourcing Events: MRO & Office Supplies (2)',
          act: 'navi-review' },
      ] },
    ],
    steps: ['Request Type', 'Request Details', 'Sourcing Details', 'Review Request'],
    title: 'Review Request',
    lead: 'You’re almost done! Take a minute to review the details of your request — Navi will '
      + 'draft it as two separate sourcing events, one per category.',
    cta: 'Generate Sourcing Events',
    route: 'sourcing-draft',
  },
};

/** The flow that drafted the event currently on the Sourcing page — Bulk
    Solvent's or Low Pre-Approved Contract Spend's — so reopening the chat
    from a sparkle (`navi-price`, `navi-bid`) with no flow of its own still
    asks the right signal's lines rather than always falling back to the
    first one authored. */
const naviFlowForEvent = () => Object.values(NAVI_FLOWS)
  .find((fl) => fl.signal === state.event.signalId) || NAVI_FLOWS['sourcing-event'];

const naviChat = {
  flow: null,    // the flow being played
  beats: [],     // its beats, plus any a sub-flow has appended
  step: 0,       // index of the last beat revealed
  view: 'chat',  // chat (floating) | review (fixed1) | artifact | min
  art: null,     // the id of the artifact the artifact view is showing
  acc: 0,        // which of the review workspace's accordions is open
  picked: [],    // the follow-up pills already taken, so they are not offered twice
  route: null,   // the route the chat belongs to; leaving it closes the chat
  timer: null,
};

/** The chat opens below the top navigation, so its top edge is wherever the
    navigation ends. Measured rather than assumed: both bars size to their own
    content, which the logo lockup and the nav row change at two breakpoints. */
function naviTop() {
  const bar = $('.topbar');
  const nav = $('.nav');
  return (bar ? bar.offsetHeight : 0) + (nav ? nav.offsetHeight : 0);
}

/* --- Navi from the Spend Pulse landing page -----------------------------
   The landing page's Navi button opens the Navi Prototype Template's panel
   (index.html's `.navi-tpl`, driven by navi/navi-engine.js and the script in
   navi/spend-pulse.yaml). The engine binds to its own launcher, so the
   button presses that; the panel docks under this app's top bar and menu.
   It is the landing page's chat — leaving the page, or a signal starting its
   own Navi flow, closes it so there is only ever one Navi on screen. */
const naviTplPanel = () => document.getElementById('navi-panel');
const naviTplOpen = () => !!(naviTplPanel() && naviTplPanel().classList.contains('navi-panel--open'));
function naviTplOffset() {
  document.documentElement.style.setProperty('--navi-header-offset', `${naviTop()}px`);
}
function naviTplToggle() {
  const launcher = document.getElementById('navi-launcher');
  if (!launcher) return;
  naviTplOffset();
  launcher.click();
  const fab = document.querySelector('.navi-fab');
  if (fab) fab.setAttribute('aria-expanded', String(naviTplOpen()));
}
function naviTplClose() {
  if (!naviTplOpen()) return;
  const close = document.getElementById('navi-close');
  if (close) close.click();
  const fab = document.querySelector('.navi-fab');
  if (fab) fab.setAttribute('aria-expanded', 'false');
}
window.addEventListener('resize', () => { if (naviTplOpen()) naviTplOffset(); });

function openNaviChat(id) {
  naviTplClose();
  /* By name for a signal's own flow, or the flow itself for one built on the
     spot — an opportunity's (see `oppSourcingFlow`). */
  const flow = typeof id === 'string' ? NAVI_FLOWS[id] : id;
  if (!flow) return;
  naviChat.flow = flow;
  naviChat.beats = (flow.beats || []).slice();
  naviChat.acc = 0;
  naviChat.view = 'chat';
  naviChat.art = null;
  naviChat.picked = [];
  naviChat.drop = false;
  naviChat.route = currentRoute;
  naviGo(0, true);
}

function closeNaviChat() {
  clearTimeout(naviChat.timer);
  naviChat.timer = null;
  naviChat.flow = null;
  naviChat.beats = [];
  naviChat.step = 0;
  naviChat.view = 'chat';
  naviChat.art = null;
  naviChat.picked = [];
  naviChat.route = null;
  naviLayer.innerHTML = '';
  document.body.classList.remove('navi-open');
}

/** Reveal up to beat `n`. `auto` keeps the reveal going, and only while there is
    a beat left that holds — the last beat of a script sits there until the
    reader does something, which is why the workspace no longer opens on its
    own. Any control the reader touches steps without `auto`, so nothing carries
    on playing behind them. */
function naviGo(n, auto) {
  clearTimeout(naviChat.timer);
  naviChat.timer = null;
  naviChat.step = Math.max(0, Math.min(n, naviChat.beats.length - 1));
  renderNaviChat();
  const hold = (naviChat.beats[naviChat.step] || {}).hold;
  if (auto && hold && naviChat.step + 1 < naviChat.beats.length) {
    naviChat.timer = setTimeout(() => naviGo(naviChat.step + 1, true), hold);
  }
}

/** Append beats to the conversation and play them out from here. */
function naviPlay(beats) {
  if (!naviChat.flow || !beats || !beats.length) return;
  naviChat.beats = naviChat.beats.concat(beats);
  naviGo(naviChat.step + 1, true);
}

function naviView(view) {
  if (!naviChat.flow) return;
  clearTimeout(naviChat.timer);
  naviChat.timer = null;
  naviChat.view = view;
  renderNaviChat();
}

const NAVI_VIEWS = { chat: 'navi-float', review: 'navi-ws', artifact: 'navi-art', min: 'navi-min' };

function renderNaviChat() {
  const f = naviChat.flow;
  if (!f) { closeNaviChat(); return; }
  const view = naviChat.view;
  naviLayer.style.setProperty('--navi-top', `${naviTop()}px`);
  /* The container survives a step change so the panel does not fly in again on
     every message; only a change of view is a new panel, and that one animates
     because it genuinely is one. Same reasoning as refreshOverlayEl. */
  let el = naviLayer.firstElementChild;
  const fresh = !el || el.dataset.view !== view;
  if (fresh) {
    naviLayer.innerHTML = '';
    el = document.createElement('div');
    el.className = NAVI_VIEWS[view] || NAVI_VIEWS.chat;
    el.dataset.view = view;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Navi');
    naviLayer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    /* The navigation is only where it was measured while the page is at the
       top, and a full-page view does not scroll with the page behind it. */
    if (view === 'review' || view === 'artifact') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }
  el.innerHTML = view === 'review' ? naviWorkspaceHTML(f)
    : view === 'artifact' ? naviArtifactHTML()
      : view === 'min' ? naviMinHTML()
        : naviPanelHTML();
  /* A new message in a view that is already up is not a reason to redraw its
     chart — the artifact's load-in belongs to the artifact opening. */
  if (!fresh) {
    el.querySelectorAll('.plot--load').forEach((n) => n.classList.add('plot--drawn'));
  }
  document.body.classList.add('navi-open');
  const msgs = el.querySelector('.navi-msgs');
  if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

/** The panel header. `kind` is 'float' for the panel standing on its own — two
    rows, and a minimise that closes it — and 'dock' for the copy docked inside
    a full-page view, which has that view's chrome around it and neither repeats
    the agent picker nor closes: it collapses back to the floating panel. */
function naviHeadHTML(kind) {
  const float = kind !== 'dock';
  return `<div class="navi-head">
    <div class="navi-head__row">
      <span class="navi-word">Navi</span>
      <img class="navi-mark" src="assets/navi-mark.svg" alt="" width="20" height="20">
      <span class="spacer"></span>
      <button class="navi-icon" data-act="${float ? 'navi-close' : 'navi-back'}"
        aria-label="${float ? 'Minimize Navi' : 'Collapse Navi'}"
        >${mi(float ? 'remove' : 'close_fullscreen', 'mi--sm')}</button>
    </div>
    ${float ? `<div class="navi-head__row">
      <button class="navi-icon" aria-label="Menu">${mi('menu', 'mi--sm')}</button>
      ${naviChat.flow && naviChat.flow.agent
    ? `<span class="navi-agent navi-agent--set"><span class="ns-agent-ini">${esc(naviChat.flow.agent
      .split(' ').map((w) => w[0]).join(''))}</span>
        <span class="navi-agent__label">${esc(naviChat.flow.agent)}</span>`
    : `<span class="navi-agent"><span class="navi-agent__dot"></span>
        <span class="navi-agent__label">Explore agents</span>`}
        ${mi('arrow_drop_down', 'mi--sm')}</span>
      <button class="navi-icon" aria-label="New chat">${mi('edit_square', 'mi--sm')}</button>
    </div>` : ''}
  </div>`;
}

/** The conversation so far: the greeting, then every message the revealed beats
    have added. */
function naviMsgsHTML() {
  const msgs = naviChat.beats.slice(0, naviChat.step + 1)
    .reduce((all, b) => all.concat(b.msgs || []), []);
  return `<div class="navi-msgs">
    <div class="navi-bubble navi-bubble--plain">Hello Jason! How can I assist you?</div>
    ${msgs.map((m, i) => naviMsgHTML(m, i === msgs.length - 1)).join('')}
  </div>`;
}

/** One message. `last` is only consulted by the progress row: an agent working
    is a thing that is happening, not a thing that was said, so it stands while
    it is the last message and goes when the answer it was working on lands. */
function naviMsgHTML(m, last) {
  if (NS_KINDS[m.k]) return NS_KINDS[m.k](m, last);
  switch (m.k) {
    /* A signal's ask carries no attachment: its context travels in the
       sentence. */
    case 'me':
      /* A file rides under the ask only when there is one to carry — the
         Opportunities hand-off sends its approved lines as a CSV. */
      return `<div class="navi-row navi-row--me">
        ${m.text ? `<div class="navi-bubble navi-bubble--me">${esc(m.text)}</div>` : ''}
        ${m.file ? `<a class="navi-file" href="${m.file.href}" download="${esc(m.file.name)}"
          title="Download ${esc(m.file.name)}">
          <span class="navi-file__icon">${mi('csv', 'mi--lg')}</span>
          <span class="navi-file__text"><b>${esc(m.file.name)}</b><span>${esc(m.file.meta)}</span></span>
          ${mi('download', 'mi--sm')}</a>` : ''}
      </div>`;
    case 'work':
      return last ? `<div class="navi-progress">
        <!-- The Clarity progress dots, the animated asset the frame carries
             (212:36895) rather than three divs pretending to be it. -->
        <span class="navi-progress__dots"><img src="assets/navi-progress.gif" alt=""></span>
        <span>The <b>${esc(m.agent)}</b> is working on your request…</span>
      </div>` : '';
    case 'card':
      return `<button class="navi-card" data-act="${m.act}">
        <b>${esc(m.title)}</b>
        <span class="navi-card__row">
          <span class="navi-card__icon">${mi('description', 'mi--lg')}</span>
          <span class="navi-card__name">${esc(m.sub)}</span>
          <span class="navi-icon">${mi('open_in_full', 'mi--sm')}</span>
        </span>
      </button>`;
    case 'insights':
      return naviInsightsHTML(m);
    case 'bid':
      return naviBidCardHTML(m);
    case 'bidsum':
      return naviBidSumHTML(m);
    /* An assessment: four short statements, each one a number and what it means.
       The frame writes them as a bulleted list rather than as a paragraph
       (233:37743) because they are findings, not prose. */
    case 'bullets':
      return `<div class="navi-bubble navi-bubble--plain navi-bullets">
        ${m.title ? `<b>${esc(m.title)}</b>` : ''}
        <ul>${(m.items || []).map((t) => `<li>${emph(t)}</li>`).join('')}</ul></div>`;
    /* Same bubble as `say`, but the numbers in it are marked — a summary whose
       point is three figures is read by scanning for them. */
    case 'rich':
      return `<div class="navi-bubble navi-bubble--plain">${emph(m.text)}</div>`;
    /* The follow-ups the agent offers. Only while it is the last message, for the
       same reason the progress row is: an offer that has been taken is not
       standing any more, and what was chosen is in the thread as the ask. */
    case 'pills':
      return last && (m.pills || []).length ? `<div class="navi-pills">${m.pills.map(([id, label, act, icon]) =>
        `<button class="navi-pill${m.plain ? ' navi-pill--plain' : ''}" data-act="${act || 'navi-pill'}" data-arg="${esc(id)}"
          >${icon ? mi(icon, 'mi--sm') : ''}${esc(label)}</button>`).join('')}</div>${m.plain ? `<div class="navi-fb">${
  ['content_copy', 'thumb_up', 'thumb_down'].map((g) => `<span>${mi(g, 'mi--sm')}</span>`).join('')}</div>` : ''}` : '';
    case 'artifact':
      return naviArtCardHTML(m);
    default:
      return `<div class="navi-bubble navi-bubble--plain">${esc(m.text)}</div>`;
  }
}

/** The chat input. Decorative, like the prototype's other search fields — the
    flow is scripted, so there is nothing for a message to do. */
const naviInputHTML = () => `<div class="navi-bar">
  <div class="navi-bar__field"><span>How can Navi help you today?</span>
    <button class="navi-icon" aria-label="Send">${mi('send', 'mi--sm')}</button></div>
</div>`;

/** Navi's upload window (Attach File): a drop zone over the chat, its copy
    as the product shows it, with Browse for the file picker. */
const naviDropHTML = () => (naviChat.drop ? `<div class="navi-drop" data-drop="1" role="dialog" aria-label="Upload files">
  <button class="navi-drop__x" data-act="navi-drop-close" aria-label="Close">${mi('close')}</button>
  <span class="navi-drop__ico">${mi('cloud_upload')}</span>
  <b>Drag &amp; Drop Files Here</b>
  <span>You can upload up to 5 files, 25MB each</span>
  <span class="navi-drop__types">Supported file types: pdf,xlsx,docx</span>
  <button class="navi-drop__browse" data-act="navi-browse">Browse</button>
  <input type="file" accept=".csv,.pdf,.xlsx,.docx" class="sr-only" id="navi-file" data-change="navi-file"
    tabindex="-1" aria-hidden="true">
</div>` : '');

const naviPanelHTML = () => naviHeadHTML('float') + naviMsgsHTML() + naviInputHTML() + naviDropHTML();

/** The chat collapsed out of the way, which is where Publish leaves it: the
    reader is watching the event move to Production, and a panel 423 wide over
    the right-hand half of it answers a question nobody asked. Collapsing keeps
    everything — the last thing Navi said rides on the bubble, and opening it
    returns to the thread rather than starting one. Generate closes the chat
    outright instead, since the page it lands on says the same thing. */
const naviMinHTML = () => {
  const said = naviChat.beats.slice(0, naviChat.step + 1)
    .reduce((all, b) => all.concat(b.msgs || []), [])
    .filter((m) => m.k !== 'me' && m.k !== 'work' && m.text).pop();
  return `<button class="navi-min__btn" data-act="navi-open">
    <span class="navi-min__mark">${mi('auto_awesome', 'mi--lg')}</span>
    <span class="navi-min__text"><b>Navi</b>
      ${said ? `<span>${esc(said.text)}</span>` : ''}</span>
    <span class="navi-min__up">${mi('open_in_full', 'mi--sm')}</span>
  </button>`;
};

/** Every line item a signal's sourcing request is reviewing, regardless of
    whether Generate will turn it into one event or several — the review
    step shows the whole ask, and `sourcingEvents` only splits it apart
    once drafted (see `seSourcing`). */
const signalReviewLines = (s) => (s.sourcingEvents
  ? s.sourcingEvents.flatMap((ev) => ev.lines || [])
  : (s.sourcing || {}).lines || []);

/** fixed1: the stepper, the review form and the same chat docked to the right.
    The form is read off the event's line items, so a fourth line item would
    render a fourth accordion without touching this. A signal that drafts two
    separate events (`sourcingEvents`) reviews both here, before Generate
    splits them apart — the reader is reviewing the ask, not yet looking at
    either event's own record. */
function naviWorkspaceHTML(f) {
  const s = signalById(f.signal) || {};
  const lines = f.lines || signalReviewLines(s);
  const last = f.steps.length - 1;
  return `
    <aside class="navi-steps">
      ${f.steps.map((label, i) => `<div class="navi-step${i === last ? ' is-current' : ''}">
        <span class="navi-step__dot">${i === last
          ? String(i + 1) : mi('check', 'mi--sm')}</span>
        <span class="navi-step__label">${esc(label)}</span>
      </div>`).join('')}
    </aside>
    <div class="navi-form">
      <div class="navi-form__scroll">
        <div class="navi-form__head">
          <h2>${esc(f.title)}</h2>
          <p>${esc(f.lead)}</p>
        </div>
        ${lines.map(naviAccordionHTML).join('')}
      </div>
      <div class="navi-form__acts">
        ${btn('Back', { kind: 'outline', icon: 'arrow_back', act: 'navi-back' })}
        ${btn(f.cta, { kind: 'primary', icon: 'auto_awesome', act: 'navi-commit' })}
      </div>
    </div>
    <div class="navi-dock">${naviHeadHTML('dock')}${naviMsgsHTML()}${naviInputHTML()}</div>`;
}

/** One line item. Open, it is the two cards of 212:47089 — what was asked for
    and how it goes to market; closed, it is the title, the chip that says who
    filled it in, and a chevron. One is open at a time, which is the state the
    frame is in. */
function naviAccordionHTML(ln, i) {
  const open = naviChat.acc === i;
  return `<div class="navi-acc${open ? ' is-open' : ''}">
    <button class="navi-acc__head" data-act="navi-acc" data-arg="${i}"
      aria-expanded="${open}">
      <span class="navi-acc__title">${esc(ln.name)}</span>
      <span class="ai-chip">${mi('auto_awesome', 'mi--xs mi--ai')}Filled by Navi</span>
      <span class="navi-acc__chev">${mi(open ? 'expand_less' : 'expand_more', 'mi--lg')}</span>
    </button>
    ${open ? `<div class="navi-acc__body">
      ${naviFieldsHTML('Request Details', ln.request)}
      ${naviFieldsHTML('Sourcing Details', ln.sourcing)}
    </div>` : ''}
  </div>`;
}

function naviFieldsHTML(title, rows) {
  return `<div class="navi-fields">
    <div class="navi-fields__head"><b>${esc(title)}</b>
      <button class="navi-icon navi-icon--bare"
        aria-label="Edit ${esc(title)}">${mi('edit', 'mi--sm')}</button></div>
    ${(rows || []).map(([l, v]) => `<div class="navi-field">
      <span class="navi-field__label">${esc(l)}</span>
      <p class="navi-field__value">${esc(v)}</p></div>`).join('')}
  </div>`;
}

/* --- the base price recommendation (212:54615 → 212:56139) ----------------
   The one field the event creation agent leaves empty, answered by a second
   agent in the same chat. Pressing the sparkle beside Base Price asks the
   question the frame asks, so the beats are built from the line rather than
   authored per line: the ask, the Analytics Agent working, the insights card,
   the price trend as an artifact, and the offer to explain itself. */

/** The line the price flow is about, or null if the flow does not know one. */
function naviPriceLine(i) {
  const f = naviChat.flow;
  const s = f && signalById(f.signal);
  const lines = s ? signalReviewLines(s) : [];
  return lines[i] || null;
}

function naviPriceBeats(i) {
  const ln = naviPriceLine(i);
  const p = ln && ln.price;
  if (!p) return [];
  return [
    { hold: 1400, msgs: [{ k: 'me', text: `Recommend a base price for ${ln.name}` }] },
    { hold: 2800, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
    { hold: 1200, msgs: [
      { k: 'say', text: 'I analyzed this line item based on the item details, quantity, '
        + 'category, historical sourcing activity, and recent purchasing trends. Here is the '
        + 'pricing insights:' },
      Object.assign({ k: 'insights', line: i }, p),
    ] },
    { hold: 1200, msgs: [
      { k: 'say', text: 'Here is the historical price trend for last 12 months:' },
      { k: 'artifact', art: `price:${i}`, title: 'Price Trend (Last 12 Months)',
        sub: 'Line Chart' },
    ] },
    { msgs: [{ k: 'say',
      text: 'Would you like to understand how this recommendation was derived?' }] },
  ];
}

/** The Pricing Insights card (212:56139): what the line was last bought at, the
    range it has traded in, and the basis the agent is answering from. The card
    ends there, as the frame does — the recommendation is intelligence to read,
    not a control, and Publish is what puts a base price on the line. */
function naviInsightsHTML(m) {
  const conf = /low/i.test(m.confidence || '') ? ' conf-pill--low' : '';
  return `<div class="navi-insights">
    <b class="navi-insights__title">Pricing Insights</b>
    <div class="navi-insights__row"><span>Last Purchase</span><b>${esc(m.last)}</b></div>
    <div class="navi-insights__row"><span>Historical Range</span><b>${esc(m.range)}</b></div>
    <div class="navi-insights__basis">
      <span>Data basis: ${esc(m.basis)}</span>
      <span class="conf-pill${conf}">${esc(m.confidence)}</span>
    </div>
    <ul class="navi-insights__list">
      ${(m.events || []).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
  </div>`;
}

/* --- supplier bids analysis (233:33851 → 233:38784) -----------------------
   The second half of the script, and the same machinery as the base price
   recommendation: the ✦ beside a number asks the Analytics Agent about it, and
   the answer is an insights card, an artifact and an offer of what to look at
   next. What is new is that offer. The reference ends each answer with two pills
   — compare all the bids, compare the savings, compare similar events, recommend
   a supplier — and choosing one is how the comparison is built up, so the chat
   is where the side-by-side lives rather than a report you go and find.

   Every number in it is computed from the bids (see seBid): the cards, the
   bullets and the charts are three views of one arithmetic, so they agree. */

const NAVI_BID_PILLS = [
  ['all-bids', 'Compare All Supplier Bids'],
  ['savings', 'Compare Savings'],
  ['similar', 'Compare Similar Events'],
  ['recommend', 'Recommend Best Supplier'],
];

/** The two follow-ups still on the table, as the frame offers them: two at a
    time, and never one that has already been taken. */
const naviPillsMsg = () => ({ k: 'pills',
  pills: NAVI_BID_PILLS.filter(([id]) => !naviChat.picked.includes(id)).slice(0, 2) });

/** The ask that opens the bid analysis: one supplier's price on one line. */
function naviBidBeats(bi, li) {
  const ev = seSourcing();
  const ln = (ev.lines || [])[li];
  const r = seBid(ev, bi);
  if (!ln || !ln.price || !r.units) return [];
  return [
    { hold: 1400, msgs: [{ k: 'me',
      text: `Analyze ${r.supplier}'s response on ${ln.name}` }] },
    { hold: 2800, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
    { hold: 1600, msgs: [
      { k: 'say', text: 'I analyzed the submitted pricing and compared it against historical '
        + 'sourcing events and the current market benchmark.' },
      { k: 'bid', bid: bi, line: li },
    ] },
    { hold: 1600, msgs: [
      { k: 'say', text: 'Here is the benchmark price trend for the last 12 months:' },
      { k: 'artifact', art: `bid:${bi}:${li}`, title: 'Bid Price Analysis', sub: 'Line Chart' },
    ] },
    { msgs: [{ k: 'say', text: 'What would you like to do next?' }, naviPillsMsg()] },
  ];
}

/** What each follow-up plays. The pill's own label goes into the thread as the
    ask, so the conversation reads as one: you asked for the comparison, here it
    is, and here is what to look at next. */
function naviPillBeats(id) {
  const ev = seSourcing();
  const bids = seBids(ev);
  const label = (NAVI_BID_PILLS.find(([x]) => x === id) || [])[1] || '';
  const ask = { hold: 1200, msgs: [{ k: 'me', text: label }] };
  const work = { hold: 2400, msgs: [{ k: 'work', agent: 'Analytics Agent' }] };
  const then = { msgs: [naviPillsMsg()] };
  const low = bids.reduce((a, b) => (b.total < a.total ? b : a), bids[0] || {});
  const high = bids.reduce((a, b) => (b.total > a.total ? b : a), bids[0] || {});
  if (id === 'all-bids') {
    return [ask, work,
      { hold: 1600, msgs: [
        { k: 'say', text: 'Here is where every bid sits against the event and against each '
          + 'other.' },
        { k: 'bidsum' },
      ] },
      { hold: 1600, msgs: [
        { k: 'say', text: 'Here is the compared pricing across all participating suppliers:' },
        { k: 'artifact', art: 'bids-all', title: 'Supplier Bid Comparison', sub: 'Bar Chart' },
      ] },
      then];
  }
  if (id === 'savings') {
    return [ask, work,
      { hold: 1600, msgs: [
        { k: 'rich', text: `Against the ${seMoney((bids[0] || {}).base)} the category pays today, `
          + `the four bids save between *${sePct((high || {}).savePct)}* and `
          + `*${sePct((low || {}).savePct)}*. The index's own decline is worth `
          + `*${sePct((bids[0] || {}).impliedPct)}* on this event, so only `
          + `${low.supplier ? low.supplier.split(' ')[0] : 'the leading bid'} is close to `
          + 'passing all of it through.' },
        { k: 'artifact', art: 'savings', title: 'Savings Comparison', sub: 'Bar Chart' },
      ] },
      then];
  }
  if (id === 'similar') {
    const rows = ev.similarEvents || [];
    const awarded = rows.map((r) => r[4]);
    const avg = awarded.reduce((a, b) => a + b, 0) / (awarded.length || 1);
    return [ask, work,
      { hold: 1600, msgs: [
        { k: 'rich', text: `Similar sourcing events were awarded between *$${
          Math.min(...awarded).toFixed(2)}* and *$${Math.max(...awarded).toFixed(2)} per gallon*, `
          + `with an average awarded price of *$${avg.toFixed(2)}*. Every bid on this event is `
          + 'below all of them, which is the index decline showing up in the market rather than '
          + 'in one supplier.' },
        { k: 'artifact', art: 'similar', title: 'Similar Event Comparison', sub: 'Table' },
      ] },
      then];
  }
  return [ask, work,
    { hold: 1600, msgs: [{ k: 'bullets', title: `Recommended award: ${low.supplier || ''}`,
      items: [
        `Lowest total at *${seMoney(low.total)}*, a saving of *${seMoney(low.save)}* `
          + `(*${sePct(low.savePct)}*).`,
        `Closest to the market benchmark, at *${sePct(low.gapPct)}* above it.`,
        `Full capacity on all three lines and the shortest lead time at ${low.lead}.`,
        'Already a preferred supplier on 4 contracts, so no qualification is needed.',
      ] }] },
    { msgs: [{ k: 'say', text: 'Is there anything else I can help you with?' }] }];
}

/** The bid's Pricing Insights card (233:30189): the submitted number, the range
    this line has historically been awarded in, and the basis the agent is
    answering from. The comparisons against the median and the benchmark are the
    pills' job, so the card states the facts and leaves the reading to them. */
function naviBidCardHTML(m) {
  const ev = seSourcing();
  const ln = (ev.lines || [])[m.line] || {};
  const p = ln.price || {};
  const r = seBid(ev, m.bid);
  const unit = (r.units || [])[m.line] || 0;
  const conf = /low/i.test(p.confidence || '') ? ' conf-pill--low' : '';
  return `<div class="navi-insights">
    <b class="navi-insights__title">Pricing Insights (${esc(r.supplier || '')})</b>
    <div class="navi-insights__row"><span>Submitted Price</span>
      <b>$${unit.toFixed(2)} / gal</b></div>
    <div class="navi-insights__row"><span>Historical Range</span>
      <b>${esc(p.range || '')} / gal</b></div>
    <div class="navi-insights__basis">
      <span>Data basis: ${esc(p.basis || '')}</span>
      <span class="conf-pill${conf}">${esc(p.confidence || '')}</span>
    </div>
  </div>`;
}

/** The comparison summary (233:37743): the two ends of the field and what sits
    between them. Read off the bids, so which supplier is named where follows
    from the numbers rather than from the copy. */
function naviBidSumHTML() {
  const bids = seBids(seSourcing());
  if (!bids.length) return '';
  const low = bids.reduce((a, b) => (b.total < a.total ? b : a));
  const high = bids.reduce((a, b) => (b.total > a.total ? b : a));
  const rows = [
    ['Lowest Bid', `${low.supplier} (${seMoney(low.total)})`, 'good'],
    ['Market Benchmark', seMoney(low.bench), ''],
    ['What the category pays today', seMoney(low.base), ''],
    ['Spread (lowest to highest)', seMoney(high.total - low.total), ''],
    ['Highest Bid', `${high.supplier} (${seMoney(high.total)})`, 'bad'],
  ];
  return `<div class="navi-insights">
    <b class="navi-insights__title">Supplier Bid Comparison Summary</b>
    ${rows.map(([l, v, tone]) => `<div class="navi-insights__row"><span>${esc(l)}</span>
      <b${tone ? ` class="is-${tone}"` : ''}>${esc(v)}</b></div>`).join('')}
  </div>`;
}

/** The artifact as the chat carries it: a title, what kind of thing it is, and
    the control that opens it full page. */
function naviArtCardHTML(m) {
  return `<button class="navi-art-card" data-act="navi-artifact" data-arg="${esc(m.art)}">
    <b>${esc(m.title)}</b>
    <span class="navi-art-card__row">${mi(m.sub === 'Table' ? 'table_chart'
      : m.sub === 'Bar Chart' ? 'bar_chart' : 'trending_up', 'mi--sm mi--ai')}
      <span>${esc(m.sub)}</span><span class="spacer"></span>
      <span class="navi-icon">${mi('open_in_full', 'mi--sm')}</span></span>
  </button>`;
}

/** Every artifact the conversation has produced, newest first — which is the
    rail's contents and the order the reference lists them in (233:37880). Read
    off the thread rather than kept in a list of its own, so an artifact exists
    exactly as long as the message that delivered it. */
function naviArtifacts() {
  return naviChat.beats.slice(0, naviChat.step + 1)
    .reduce((all, b) => all.concat(b.msgs || []), [])
    .flatMap((m) => (m.k === 'artifact' ? [m] : m.art && m.art.k === 'artifact' ? [m.art] : []))
    .reverse();
}

/** What one artifact is: its own chart or table, plus the line under the title
    that says what is being looked at. The id carries everything needed to build
    it — `price:<line>`, `bid:<bid>:<line>`, and the three comparisons — so an
    artifact can be reopened from the rail long after its message scrolled by. */
function naviArtBodyHTML(art) {
  const [kind, a, b] = String(art || '').split(':');
  if (kind === 'ns-grainger') return nsArtBody();
  const ev = seSourcing();
  const lines = ev.lines || [];
  if (kind === 'bid') {
    const r = seBid(ev, Number(a));
    const ln = lines[Number(b)] || {};
    const p = ln.price || {};
    const unit = (r.units || [])[Number(b)] || 0;
    return { sub: `${ln.name || ''}: ${r.supplier}'s submitted $${unit.toFixed(2)} / gal against `
        + 'what this line has been awarded at, November 2025 to October 2026',
      body: indexChart(p.values || [], p.ticks || [], 'Price ($ / gal)',
        (t) => `$${Number(t).toFixed(2)}`, { ref: unit })
        + dashLegend([['Historical Awarded Price', 'var(--primary)', 'line'],
          ['Submitted Bid', DASH_REF, 'line']]) };
  }
  if (kind === 'bids-all') {
    const bids = seBids(ev);
    const bench = (bids[0] || {}).bench || 0;
    return { sub: `Total for all ${lines.length} lines, per supplier, against the ${
        seMoney(bench)} market benchmark the event is judged against`,
      body: dashBarChart({ bars: bids.map((r) => [r.supplier, r.total,
        `${(r.total / 1000).toFixed(1)}K`]),
        yMax: 600000, yTicks: [[1, '600K'], [0.75, '450K'], [0.5, '300K'], [0.25, '150K'],
          [0, '0']],
        yTitle: 'Total Bid (USD)', xTitle: 'Supplier', tilt: true, ref: bench,
        label: 'Total bid per supplier' })
        + dashLegend([['Supplier Bids', DASH_BLUE, 'bar'],
          ['Market Benchmark', DASH_REF, 'line']]) };
  }
  if (kind === 'savings') {
    const bids = seBids(ev);
    const implied = (bids[0] || {}).impliedPct || 0;
    return { sub: `What each bid saves against the ${seMoney((bids[0] || {}).base)} the category `
        + `pays today, read against the ${sePct(implied)} the index's own decline is worth here`,
      body: dashBarChart({ bars: bids.map((r) => [r.supplier, r.savePct, sePct(r.savePct)]),
        yMax: 12, yTicks: [[1, '12%'], [0.75, '9%'], [0.5, '6%'], [0.25, '3%'], [0, '0%']],
        yTitle: 'Savings %', xTitle: 'Supplier', tilt: true, ref: implied,
        label: 'Saving per supplier' })
        + dashLegend([['Supplier Savings', DASH_BLUE, 'bar'],
          ['Index-Implied Saving', DASH_REF, 'line']]) };
  }
  if (kind === 'similar') {
    const rows = ev.similarEvents || [];
    const bids = seBids(ev);
    const low = bids.length ? bids.reduce((x, y) => (y.total < x.total ? y : x)) : null;
    return { sub: `The ${rows.length} comparable events, with what each one went to market at and `
        + 'where it landed',
      body: table(['Event', 'Award Date', 'Suppliers Participated', 'Base Price ($ / gal)',
        'Awarded Price ($ / gal)'],
        rows.map(([name, when, n, base, awarded]) => ({
          cells: [cell(esc(name), 'name'), cell(esc(when)), cell(String(n)),
            cell(`$${base.toFixed(2)}`), cell(`$${awarded.toFixed(2)}`)],
        })).concat([{ attrs: ' class="is-current"',
          cells: [cell('Current Event', 'name'), cell('None'),
            cell(String((ev.bids || []).length)),
            cell(`$${seNum((lines[0] || {}).price ? lines[0].price.last : 0).toFixed(2)}`),
            cell(low ? `$${(low.units[0] || 0).toFixed(2)} bid` : 'Pending')],
        }])) };
  }
  const ln = lines[Number(a)] || {};
  const p = ln.price || {};
  return { sub: `${ln.name || ''}: awarded price per gallon, November 2025 to October 2026`,
    body: indexChart(p.values || [], p.ticks || [], 'Price ($ / gal)',
      (t) => `$${Number(t).toFixed(2)}`)
      + dashLegend([['Historical Awarded Price', 'var(--primary)', 'line']]) };
}

/** 212:57685 / 233:37513: the artifact opened full page — every artifact the
    conversation has produced listed on the left, the current one in the middle,
    and the conversation it came out of still on the right, so the chart is read
    next to the answer it supports. */
function naviArtifactHTML() {
  const all = naviArtifacts();
  const m = all.find((x) => x.art === naviChat.art) || all[0]
    || { art: naviChat.art, title: 'Price Trend (Last 12 Months)', sub: 'Line Chart' };
  const art = naviArtBodyHTML(m.art);
  return `
    <div class="navi-art__head">
      <span class="navi-art__word">${mi('auto_awesome', 'mi--lg mi--ai')}Navi</span>
      <button class="navi-icon" data-act="navi-back"
        aria-label="Minimize Navi">${mi('remove', 'mi--sm')}</button>
    </div>
    <div class="navi-art__body">
      <aside class="navi-art__rail">
        ${all.map((x) => `<button class="navi-art__item${x.art === m.art ? ' is-current' : ''}"
          data-act="navi-artifact" data-arg="${esc(x.art)}">
          <b>${esc(x.title)}</b><span>${esc(x.sub)}</span></button>`).join('')}
      </aside>
      <div class="navi-art__main">
        <section class="card navi-art__chart">
          <div class="navi-art__chart-head">
            <h3>${esc(m.title)}</h3><span class="spacer"></span>
            ${btn('Download', { kind: 'outline', sm: true, icon: 'download', act: 'noop' })}
            <button class="icon-btn icon-btn--quiet" data-act="navi-back"
              aria-label="Collapse">${mi('close_fullscreen', 'mi--sm')}</button>
          </div>
          <p class="navi-art__sub">${esc(art.sub)}</p>
          ${art.body}
          <p class="navi-art__note">Artifacts hold a maximum of 25, if more are created the
            oldest made will be removed</p>
        </section>
      </div>
      <div class="navi-dock">${naviHeadHTML('dock')}${naviMsgsHTML()}${naviInputHTML()}</div>
    </div>`;
}

/* ===========================================================================
   6. ROUTER + WIRING
   ======================================================================== */

const screenEl = $('#screen');
const subnavEl = $('#subnav');
const overlayLayer = $('#overlay-layer');
const naviLayer = $('#navi-layer');
const tipLayer = $('#tip-layer');
const toastLayer = $('#toast-layer');

let currentRoute = 'landing';
const overlayStack = [];

/* The signal whose details are open. Set when a card is clicked and consumed
   when the drawer closes, which is where New → Viewed happens (R46: opening
   marks it read, but the card only updates once you come back to it). */
let openSignalId = null;

/* The signal whose bespoke action form (e.g. sd-transfer) is open. Unlike
   `openSignalId` this is not consumed on close — the form is shared by every
   ASN signal, so it needs to know which one to commit against. */
let actionSignalId = null;

/* Which of that signal's actions, for a signal offering several. A full-page
   action (Agent Studio) has no overlay to carry the pair in its own closure, so
   the page reads it from here to know what it is committing. */
let actionId = null;

/** New → Viewed for the signal whose drawer just closed. Pass `silent` when the
    caller is about to re-render anyway, to save a paint. */
function markOpenSignalViewed(silent) {
  if (!openSignalId) return;
  const st = state.signals[openSignalId];
  openSignalId = null;
  if (!st || st.status !== 'New') return;
  st.status = 'Viewed';
  if (!silent) renderScreen();
}

function renderNav() {
  $('#nav-row').innerHTML =
    `<a class="home-link${currentRoute === 'home' ? ' active' : ''}" href="#/home" data-act="go"
      data-arg="home" aria-label="Home"${currentRoute === 'home' ? ' aria-current="page"' : ''}
      >${mi('home', 'mi--sm')}</a>`
    + NAV.map((n) => {
      const active = SCREENS[currentRoute] && SCREENS[currentRoute].nav === n.label;
      return `<a href="${n.route ? `#/${n.route}` : '#/landing'}"
        class="${active ? 'active' : ''}" ${n.route ? `data-act="go" data-arg="${n.route}"` : ''}
        >${esc(n.label)}</a>`;
    }).join('');
}

/* The route whose Trend Charts have already drawn themselves in. `innerHTML`
   below replaces the tiles outright, so their CSS animation would restart on
   every render — including ones triggered by pinning a signal or closing a
   drawer. Marking them `--drawn` when the route has not changed keeps the
   reveal to what it is in the file: a load-in, once per screen. */
let trendsDrawnFor = null;

/* Same idea for the Price Index Trends chart, with one addition: switching the
   time range is a fresh query, so that one render *should* replay the load.
   `replayPlot` is the flag those actions set. */
let plotDrawnFor = null;
let replayPlot = false;

function renderScreen() {
  const screen = SCREENS[currentRoute] || SCREENS.landing;
  /* A `bare` screen belongs to another product (Category Strategy) and brings
     its own chrome, so the Spend Pulse top bar and menu step aside. */
  document.body.classList.toggle('is-bare', !!screen.bare);
  document.body.dataset.route = currentRoute;
  const replay = trendsDrawnFor !== currentRoute;
  const plotReplay = replayPlot || plotDrawnFor !== currentRoute;
  /* A screen's secondary nav belongs to the window, not to the page: it renders
     in its own slot above `.page` so the band can reach both window edges. */
  subnavEl.innerHTML = screen.subnav ? screen.subnav() : '';
  screenEl.innerHTML = screen.render();
  if (!replay) {
    screenEl.querySelectorAll('.trend').forEach((t) => t.classList.add('trend--drawn'));
  }
  if (!plotReplay) {
    screenEl.querySelectorAll('.plot--load').forEach((p) => p.classList.add('plot--drawn'));
    /* Same rule for a ring on a screen (Suppliers by Status): it sweeps on when
       you arrive, and a re-render for an unrelated reason leaves it drawn. */
    screenEl.querySelectorAll('.donut--load').forEach((n) => n.classList.add('donut--drawn'));
  }
  trendsDrawnFor = currentRoute;
  plotDrawnFor = currentRoute;
  replayPlot = false;
  renderNav();
  fitLegend();
  autosizeAgentInputs();
  if (screen.onEnter) screen.onEnter();
  syncMailSwitch();
  syncVariants();
}

function routeFromHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const [route, ov] = raw.split('~');
  currentRoute = SCREENS[route] ? route : 'landing';
  if (currentRoute !== 'landing' && currentRoute !== 'home') naviTplClose();
  /* The chat is transient — it is not in the hash, so a Back out of the route
     it was opened from would otherwise leave it floating over a page it has
     nothing to do with. It belongs to one route at a time (`naviChat.route`),
     which is how it survives the one navigation that is part of its own flow:
     Generate moves the chat to the event page and then goes there. Nothing else
     in the flow writes the hash (overlayHash uses replaceState), so this only
     ever fires on a real navigation. */
  if (naviChat.flow && naviChat.route !== currentRoute) closeNaviChat();
  /* The signal drawer has dropped out of the hash, so it has been closed —
     usually by the browser Back button. Advance New → Viewed before painting,
     since the render below is the one that shows the new state. */
  const open = openSignalId && signalById(openSignalId);
  if (open && ov !== signalOverlayId(open)) markOpenSignalViewed(true);
  /* Back/Forward between two overlays on the same route is a content change,
     not a new panel — refresh in place and leave the container alone. Only a
     real teardown (no overlay in the hash, or a different kind) rebuilds. */
  const top = overlayStack[overlayStack.length - 1];
  const spec = ov && OVERLAYS[ov] && OVERLAYS[ov]();
  if (spec && top && overlayStack.length === 1
      && top.el.classList.contains(`ov--${spec.kind}`)) {
    renderScreen();
    refreshOverlayEl(top.el, spec);
    top.id = ov;
    /* No screenEl.focus() or scrollTo here — the dialog is still open, so
       pulling focus out of it and jumping the page behind it would both be
       wrong. refreshOverlayEl has already placed focus inside the panel. */
    return;
  }
  renderScreen();
  closeAllOverlays(true);
  if (ov && OVERLAYS[ov]) openOverlay(ov, true);
  screenEl.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/** A route of this prototype in a new browser tab, starting fresh there. */
function openInNewTab(route) {
  window.open(`${location.pathname}${location.search}#/${route}`, '_blank', 'noopener');
}

function go(route) {
  if (!SCREENS[route]) return;
  location.hash = `#/${route}`;
  if (currentRoute === route) routeFromHash();
}

/* --- overlay stack ----------------------------------------------------- */
function overlayHash() {
  const top = overlayStack[overlayStack.length - 1];
  const base = `#/${currentRoute}`;
  const next = top ? `${base}~${top.id}` : base;
  if (location.hash !== next) history.replaceState(null, '', next);
  syncVariants();
}

function overlayWidth(spec) {
  if (!spec.width) return '';
  return spec.kind === 'drawer'
    ? `min(${spec.width}px, 100%)`
    : `min(${spec.width}px, calc(100% - 32px))`;
}

function overlayHTML(spec) {
  return `
    ${spec.head ? `<div class="ov__head">${spec.head}</div>` : ''}
    <div class="ov__body">${spec.body}</div>
    ${spec.foot ? `<div class="ov__foot">${spec.foot}</div>` : ''}`;
}

function buildOverlay(id, spec) {
  spec = spec || OVERLAYS[id]();
  const el = document.createElement('div');
  el.className = `ov ov--${spec.kind}`;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.style.width = overlayWidth(spec);
  /* `height`: a modal that keeps one size whatever it holds, its body
     scrolling — set by the lists that can run long. */
  el.style.height = spec.height || '';
  el.innerHTML = overlayHTML(spec);
  return el;
}

/* Scroll offsets and focus survive an in-place refresh — without this, pinning
   the fifth recommended metric would snap the rail back to the first, and a
   keyboard user would be dropped to the top of the drawer on every state write.
   Nodes are matched back up by tag, class and document order, which holds
   because a refresh re-renders the same template.
   `getAttribute` rather than `.className`: on an SVG element the latter is an
   SVGAnimatedString, so it would never compare equal across a re-render. */
const nodeSig = (el) => `${el.tagName}.${el.getAttribute('class') || ''}`;

function captureScroll(root) {
  return [...root.querySelectorAll('*')]
    .filter((el) => el.scrollTop || el.scrollLeft)
    .map((el) => [nodeSig(el), el.scrollTop, el.scrollLeft]);
}

function restoreScroll(root, saved) {
  if (!saved.length) return;
  const all = [...root.querySelectorAll('*')];
  const used = new Set();
  saved.forEach(([sig, top, left]) => {
    const el = all.find((n) => !used.has(n) && nodeSig(n) === sig);
    if (!el) return;
    used.add(el);
    el.scrollTop = top;
    el.scrollLeft = left;
  });
}

/** The action pair is the only stable identity a re-rendered control has, so
    that is what focus is restored by. Matched against `dataset` directly rather
    than through a selector, because an arg can be a commodity name and would
    need escaping. Controls with no action — plain inputs — are left alone
    rather than guessed at. */
function focusKeyOf(el) {
  if (!el || !el.dataset || !el.dataset.act) return null;
  return { act: el.dataset.act, arg: el.dataset.arg || '' };
}

function findByFocusKey(root, key) {
  return [...root.querySelectorAll('[data-act]')]
    .find((n) => n.dataset.act === key.act && (n.dataset.arg || '') === key.arg);
}

/** Replaces an overlay's contents without touching the container, so no entry
    transition replays. This is the path every state write and every step change
    takes; only `openOverlay` animates. */
function refreshOverlayEl(el, spec, fresh) {
  const scroll = captureScroll(el);
  const key = el.contains(document.activeElement) ? focusKeyOf(document.activeElement) : null;
  /* `.show` is normally already on by now — openOverlay adds it on the next
     frame. If a refresh beats that frame the panel would be left mid-entry, so
     settle it here rather than leaving it invisible. */
  el.classList.add('show');
  el.style.width = overlayWidth(spec);
  el.style.height = spec.height || '';
  el.innerHTML = overlayHTML(spec);
  /* A refresh is usually a state write inside a panel that is already open —
     pinning the signal, selecting an alternate, marking it completed. The
     load-ins belong to the content arriving, so mark them played rather than
     sweeping the donut's ring and redrawing every chart on each keystroke.
     `fresh` is the exception: a swap to a different drawer is new content in the
     same panel, and a chart the reader has not seen yet should draw itself. */
  if (!fresh) {
    el.querySelectorAll('.donut--load').forEach((n) => n.classList.add('donut--drawn'));
    el.querySelectorAll('.plot--load').forEach((n) => n.classList.add('plot--drawn'));
  }
  restoreScroll(el, scroll);
  const back = key && findByFocusKey(el, key);
  if (back) back.focus({ preventScroll: true });
}

function ensureBackdrop() {
  let bd = overlayLayer.querySelector('.backdrop');
  if (!bd) {
    bd = document.createElement('div');
    bd.className = 'backdrop';
    bd.addEventListener('click', () => closeOverlay());
    overlayLayer.appendChild(bd);
    requestAnimationFrame(() => bd.classList.add('show'));
  }
  return bd;
}

function openOverlay(id, silent) {
  if (!OVERLAYS[id]) return;
  ensureBackdrop();
  const el = buildOverlay(id);
  overlayLayer.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  overlayStack.push({ id, el });
  if (!silent) overlayHash();
  const focusable = el.querySelector('button, input, [tabindex]');
  if (focusable) focusable.focus({ preventScroll: true });
}

/** SWAP navigation — replaces the top overlay's contents in place, keeping the
    stack depth. The panel itself stays put: stepping through the Signal Details
    chain, or repainting after Mark As Completed, reads as the content changing
    rather than as the drawer closing and a new one flying in. A swap between
    kinds has no shared container to refresh, so that one still animates. */
function swapOverlay(id) {
  if (!OVERLAYS[id]) return;
  const spec = OVERLAYS[id]();
  const top = overlayStack[overlayStack.length - 1];
  if (top && top.el.classList.contains(`ov--${spec.kind}`)) {
    refreshOverlayEl(top.el, spec, top.id !== id);
    top.id = id;
    overlayHash();
    return;
  }
  overlayStack.pop();
  if (top) top.el.remove();
  ensureBackdrop();
  const el = buildOverlay(id, spec);
  overlayLayer.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  overlayStack.push({ id, el });
  overlayHash();
}

function closeOverlay() {
  const top = overlayStack.pop();
  if (!top) return;
  top.el.classList.remove('show');
  setTimeout(() => top.el.remove(), 200);
  if (!overlayStack.length) {
    const bd = overlayLayer.querySelector('.backdrop');
    if (bd) { bd.classList.remove('show'); setTimeout(() => bd.remove(), 200); }
  }
  overlayHash();
  if (!overlayStack.length) { relatedFrom = null; markOpenSignalViewed(); }
}

function closeAllOverlays(immediate) {
  while (overlayStack.length) {
    const top = overlayStack.pop();
    if (immediate) top.el.remove();
    else { top.el.classList.remove('show'); setTimeout(() => top.el.remove(), 200); }
  }
  const bd = overlayLayer.querySelector('.backdrop');
  if (bd) { if (immediate) bd.remove(); else { bd.classList.remove('show'); setTimeout(() => bd.remove(), 200); } }
  relatedFrom = null;
  syncVariants();
  /* `immediate` is the router tearing overlays down before rebuilding them from
     the hash, not the user closing a drawer — routeFromHash owns the New →
     Viewed transition on that path, so leave the state machine alone. */
  if (!immediate) markOpenSignalViewed();
}

function refreshTopOverlay() {
  const top = overlayStack[overlayStack.length - 1];
  if (top) swapOverlay(top.id);
}

/* --- tooltips ---------------------------------------------------------- */
let tipEl = null;
function showTip(anchor, html, variant) {
  hideTip();
  tipEl = document.createElement('div');
  tipEl.className = `tip${variant ? ` tip--${variant}` : ''}`;
  tipEl.innerHTML = html;
  tipLayer.appendChild(tipEl);
  const r = anchor.getBoundingClientRect();
  const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
  let left = r.left + r.width / 2 - tw / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
  let top = r.top - th - 8;
  if (top < 8) top = r.bottom + 8;
  tipEl.style.left = `${left}px`;
  tipEl.style.top = `${top}px`;
  requestAnimationFrame(() => tipEl && tipEl.classList.add('show'));
}
function hideTip() {
  if (tipEl) { tipEl.remove(); tipEl = null; }
}

/* 37:22890 OnHover-Legends */
function legendTipHTML(monthIndex) {
  const rows = LEGEND_HOVER.rows.map((r) => `<div class="row">
    <span class="dot" style="background:${r.color}"></span>
    <span class="lbl">${esc(r.label)}</span><b>${esc(r.value)}</b></div>`).join('');
  return `<h4>${esc(MONTHS[monthIndex] ? MONTHS[monthIndex].replace(' 2', ' 202') : LEGEND_HOVER.month)}</h4>${rows}`;
}

/* --- listbox (37:22223) ------------------------------------------------ */
let listboxEl = null;
function showListbox(anchor, options, onPick) {
  hideListbox();
  listboxEl = document.createElement('div');
  listboxEl.className = 'listbox';
  listboxEl.setAttribute('role', 'listbox');
  listboxEl.innerHTML = options.map((o) =>
    `<button role="option" data-val="${esc(o)}">${esc(o)}</button>`).join('');
  tipLayer.appendChild(listboxEl);
  const r = anchor.getBoundingClientRect();
  listboxEl.style.left = `${Math.min(r.left, window.innerWidth - 192)}px`;
  listboxEl.style.top = `${Math.min(r.bottom + 4, window.innerHeight - listboxEl.offsetHeight - 8)}px`;
  listboxEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-val]');
    if (!b) return;
    onPick(b.dataset.val);
    hideListbox();
  });
}
function hideListbox() {
  if (listboxEl) { listboxEl.remove(); listboxEl = null; }
}

/* --- toast (37:22225 Alert) --------------------------------------------
   `undo` is either a callback to run when Undo is pressed, or false for a
   toast with no Undo. Omitting it keeps the original BLS behaviour.        */
function toast(title, text, opts = {}) {
  const undo = 'undo' in opts ? opts.undo : 'bls';
  const el = document.createElement('div');
  /* `tone: 'solid'` — the filled green success toast the newer pages use
     (Bulk Edit); every other toast keeps the white card with a green edge. */
  /* The default is the Clarity Kit's Snackbar (14378:168797): the dark
     neutral surface, the message in white, Undo as an outlined button and a
     close. The solid tone keeps its own look, with its glyph. */
  el.className = `toast${opts.tone ? ` toast--${opts.tone}` : ''}`;
  el.setAttribute('role', 'status');
  const undoBtn = undo === 'bls' ? '<button class="toast__action" data-act="undo-bls">Undo</button>'
    : typeof undo === 'function' ? '<button class="toast__action" data-undo="1">Undo</button>' : '';
  el.innerHTML = `${opts.tone ? mi('check_circle', 'mi--sm') : ''}
    <div class="toast__body"><b>${esc(title)}</b><span>${esc(text)}</span></div>
    <div class="toast__actions">${undoBtn}
      <button class="toast__close" data-act="dismiss-toast" aria-label="Dismiss">${mi('close', 'mi--sm')}</button></div>`;

  const close = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 200); };
  if (typeof undo === 'function') {
    el.querySelector('[data-undo]').addEventListener('click', () => { undo(); close(); });
  }
  toastLayer.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(close, 5000);
}

/* --- action dispatch --------------------------------------------------- */
const ACTIONS = {
  go: (arg) => { closeAllOverlays(); go(arg); },
  back: () => { if (history.length > 1) history.back(); else go('landing'); },
  overlay: (arg) => openOverlay(arg),
  swap: (arg) => swapOverlay(arg),
  close: () => closeOverlay(),
  noop: () => {},

  /* --- Semantic Visions ----------------------------------------------- */
  /** The SV card-version switch: the card redraws in the chosen version. */
  'sv-card': (k) => {
    if (!SV_CARD_VARIANTS[k]) return;
    svCardCurrent = k;
    renderScreen();
  },
  /** The article list, in the drawer (from Source Article's count). */
  'sv-articles': () => {
    if (overlayStack.length) swapOverlay('sd-sv-articles');
    else openOverlay('sd-sv-articles');
  },
  /** One article, embedded in the drawer — from the list, from Read Article,
      or from the More Articles cards under an open one. */
  'sv-article': (i) => {
    const s = signalById(SV_SIGNAL);
    if (!s || !s.articles || !s.articles[+i]) return;
    svArticleIdx = +i;
    if (overlayStack.length) swapOverlay('sd-sv-article');
    else openOverlay('sd-sv-article');
  },
  'navi-tpl': () => naviTplToggle(),

  /* --- signal card state machine (R46) -------------------------------- */

  /** Card body click → open Signal Details. New → Viewed happens on close. */
  'open-signal': (arg) => {
    const s = signalById(arg);
    if (!s) return;
    openSignalId = arg;
    openOverlay(signalOverlayId(s));
  },

  /** Pin toggle — never opens the drawer (the button carries data-stop).
      A pin moves the card, and the card that moves is often the one behind the
      drawer you are reading, so the toast is what tells you it happened. */
  pin: (arg) => {
    const st = state.signals[arg];
    const s = signalById(arg);
    if (!st || !s) return;
    st.pinned = !st.pinned;
    renderScreen();
    refreshTopOverlay();
    toast(st.pinned ? 'Signal Pinned' : 'Signal Unpinned',
      st.pinned
        ? `'${s.title}' moved to the top of your signals.`
        : `'${s.title}' returned to its place in the list.`,
      { undo: false });
  },

  /** Metric pin — adds/removes the metric from the landing Metrics widget.
      Also carries data-stop, so it never opens the metric info modal. The
      landing page repaints behind the drawer, and the drawer re-renders in
      place so both pin glyphs for the same metric stay in step. */
  /** Configure › Metrics: step the Navi-Recommended rail one tile at a time. */
  'metrics-rail-scroll': (arg, el) => {
    const rail = el.closest('.navi-section')?.querySelector('.metrics-rail');
    const tile = rail?.querySelector('.metric-tile');
    if (rail && tile) rail.scrollBy({ left: Number(arg) * (tile.offsetWidth + 16), behavior: 'smooth' });
  },

  'pin-metric': (arg) => {
    const m = METRICS_BY_ID[arg];
    if (!m) return;
    const key = metricKey(m);
    const on = state.metricPins.has(key);
    if (on) state.metricPins.delete(key); else state.metricPins.add(key);
    renderScreen();
    refreshTopOverlay();
    toast(on ? 'Metric Removed' : 'Metric Added',
      `'${m.label}' ${on ? 'removed from' : 'added to'} your Metrics widget.`, { undo: false });
  },

  /** Primary action taken: the Navi box gives way to `Last Updated by:` and
      Mark As Completed unlocks. Cards with a bespoke flow open that form
      first — nothing is committed until it is saved.

      A multi-action signal passes `<signalId>:<actionId>`, so the same handler
      serves a card CTA (which always means Navi's pick) and one of three
      panels inside the drawer. */
  'signal-action': (arg) => {
    const [id, aid] = String(arg).split(':');
    const s = signalById(id);
    if (!s) return;
    const acts = signalActions(s);
    const a = (aid && acts.find((x) => x.id === aid))
      || acts.find((x) => x.pick) || acts[0];
    /* A dead action is a button and nothing more — no form, no page, no commit.
       The card's CTA lands here too, since it takes the signal's pick. */
    if (!a || a.dead) return;
    openSignalId = id;
    actionSignalId = id;
    actionId = a.id;
    /* A full-page action leaves the drawer behind — Agent Studio is a screen,
       not a form in a panel. Nothing is committed until the agent is run,
       unless the page *is* the action: reviewing the contract is done by being
       taken to the record, so `commitOnRoute` marks the signal acted on before
       the screen changes and the card is in step with where the reader lands. */
    /* An action in another product (Category Strategy) opens it in a new tab,
       and opening it is the action, so the signal is marked acted on here. */
    if (a.tab && SCREENS[a.tab]) {
      openInNewTab(a.tab);
      ACTIONS['commit-action'](arg);
      return;
    }
    if (a.route && SCREENS[a.route]) {
      closeAllOverlays();
      if (a.commitOnRoute) ACTIONS['commit-action'](arg);
      /* `before` sets up the page the action lands on (a grid's view). */
      if (a.before) a.before();
      go(a.route);
      return;
    }
    /* An action can hand off to an agent instead of to a form. The drawer goes
       — the reader asked for the event, not for more of the signal — and the
       chat picks it up from there (212:47337). Nothing is committed until the
       flow's own Generate button, which is what `navi-commit` does. */
    if (a.naviFlow && NAVI_FLOWS[a.naviFlow]) {
      closeAllOverlays();
      openNaviChat(a.naviFlow);
      return;
    }
    const ov = a.overlay || s.ctaOverlay;
    if (ov) {
      /* `commitOnOpen`: the panel the action opens is the action taken up
         (the strategy list), so it is marked taken before the panel paints. */
      if (a.commitOnOpen) ACTIONS['commit-action'](arg);
      if (overlayStack.length) swapOverlay(ov);
      else openOverlay(ov);
      return;
    }
    ACTIONS['commit-action'](arg);
  },

  /** Re-open what a taken action produced, read-only. Goes to the action's own
      `doneCta.overlay` if it names one, else back to the form (or page) it was
      taken on, which renders its own already-taken state. */
  'view-action': (arg) => {
    const [id, aid] = String(arg).split(':');
    const s = signalById(id);
    if (!s) return;
    const acts = signalActions(s);
    const a = (aid && acts.find((x) => x.id === aid)) || acts[0];
    if (!a) return;
    openSignalId = id;
    actionSignalId = id;
    actionId = a.id;
    const done = a.doneCta || s.doneCta || {};
    /* A done button that names a page goes to it, ahead of any overlay the
       action itself used. */
    if (done.route && SCREENS[done.route]) { closeAllOverlays(); go(done.route); return; }
    if (done.tab && SCREENS[done.tab]) { openInNewTab(done.tab); return; }
    const to = done.overlay || a.overlay || s.ctaOverlay;
    if (!to) {
      const route = a.route;
      if (route && SCREENS[route]) { closeAllOverlays(); go(route); }
      return;
    }
    if (overlayStack.length) swapOverlay(to);
    else openOverlay(to);
  },

  /** Commit the action — from the card CTA directly, or from Save on a
      bespoke form. Advances New → Viewed, since acting on a signal has
      necessarily viewed it. */
  'commit-action': (arg) => {
    const [id, aid] = String(arg).split(':');
    const s = signalById(id);
    const st = state.signals[id];
    if (!s || !st) return;
    const acts = signalActions(s);
    const a = (aid && acts.find((x) => x.id === aid))
      || (actionId && acts.find((x) => x.id === actionId))
      || acts.find((x) => x.pick) || acts[0] || {};
    st.actionTaken = true;
    if (a.id) { st.actions = st.actions || {}; st.actions[a.id] = true; }
    if (st.status === 'New') st.status = 'Viewed';
    /* Coming back from a bespoke form, return to the signal's own drawer so
       the newly-unlocked Mark As Completed is right there. A page-based action
       has no drawer to return to — it reports on the page itself. */
    if (overlayStack.length && (a.overlay || s.ctaOverlay)) swapOverlay(signalOverlayId(s));
    else refreshTopOverlay();
    renderScreen();
    toast('Action Taken', `${a.cta || s.cta} started for '${s.title}'.`, { undo: false });
  },

  /** The data-source state switch: the signal takes the source, and its
      card and any open drawer redraw. */
  'ds-state': (k) => {
    const s = signalById(DS_SIGNAL);
    if (!s || !DATA_SOURCE_LABEL[k]) return;
    s.dataSource = k;
    renderScreen();
    refreshTopOverlay();
  },

  /* --- Mark as Completed / Dismiss with related signals ---------------- */

  /** Carry the answer out. This Signal Only is the ordinary action on the
      signal alone; All takes the signal and the ticked related ones together,
      with one toast for them all (and, for Dismiss, one Undo). */
  'rel-ask-go': (which) => {
    const q = relatedAsk;
    if (!q) return;
    relatedAsk = null;
    closeOverlay();
    const ids = [q.id].concat(which === 'all' ? q.ids : []);
    if (ids.length === 1) {
      relatedAskBypass = true;
      try { ACTIONS[q.act === 'complete' ? 'complete-signal' : 'dismiss-signal'](q.id); } finally { relatedAskBypass = false; }
      return;
    }
    const prev = ids.map((id) => [id, { ...state.signals[id] }]);
    ids.forEach((id) => {
      const st = state.signals[id];
      if (!st) return;
      if (q.act === 'complete') st.status = 'Completed';
      else { st.status = 'Dismissed'; st.dismissed = true; }
    });
    openSignalId = null;
    if (q.act === 'dismiss') {
      closeAllOverlays();
      renderScreen();
      toast('Signals Dismissed', `${ids.length} signals moved to Dismissed.`, { undo: false });
    } else {
      renderScreen();
      refreshTopOverlay();
      toast('Signals Completed', `${ids.length} signals are marked as completed.`, { undo: false });
    }
  },

  /* --- Notifications and the Inbox ------------------------------------ */
  'notif-toggle': () => { if (document.getElementById('notif-panel')) closeNotifs(); else renderNotifs(); },
  'notif-hide': (id) => { inboxHidden.add(id); renderNotifs(); },
  /** "33 more in your Inbox": Activity, opened on More › Inbox. */
  'inbox-open': () => { closeNotifs(); actMoreOpen = false; go('activity-inbox'); },
  'inbox-read': (id) => { closeNotifs(); if (!inboxById(id)) return; inboxOpen = id; go('inbox-email'); },
  'act-more': () => { actMoreOpen = !actMoreOpen; renderScreen(); },
  'inbox-check': (id, el) => { if (el.checked) inboxChecked.add(id); else inboxChecked.delete(id); renderScreen(); },
  'inbox-check-all': (v, el) => { inboxChecked = el.checked ? new Set(INBOX.map((m) => m.id)) : new Set(); renderScreen(); },
  'inbox-delete': () => {
    for (let i = INBOX.length - 1; i >= 0; i -= 1) if (inboxChecked.has(INBOX[i].id)) INBOX.splice(i, 1);
    const n = inboxChecked.size;
    inboxChecked = new Set();
    renderScreen();
    toast('Deleted', `${n} ${n === 1 ? 'message' : 'messages'} deleted.`, { undo: false });
  },
  'inbox-mark-read': () => { const n = inboxChecked.size; inboxChecked = new Set(); renderScreen();
    toast('Marked as Read', `${n} ${n === 1 ? 'message' : 'messages'} marked as read.`, { undo: false }); },
  /** The email's Open Spend Pulse: the landing page. */
  'inbox-open-sp': () => go('landing'),
  /** A row in the Gmail list: the Spend Pulse alert opens in Gmail; the
      other messages have no Gmail rendering here, so they open in Coupa. */
  'gm-open': (id) => {
    if (id === 'spend-pulse-alert') { go('inbox-gmail'); return; }
    if (!inboxById(id)) return;
    inboxOpen = id;
    go('inbox-email');
  },

  /* --- Off-Contract Spend Detected (CCS) ------------------------------- */
  /** The version switch. A version is its own flow, so switching starts the
      signal's actions afresh, and a strategy list that the new version does
      not have turns back into the drawer. */
  'occs-version': (v) => {
    if (!OCCS_VERSIONS[v]) return;
    occsCurrent = v;
    const st = state.signals['off-contract-ccs'];
    if (st) {
      st.actionTaken = false;
      st.actions = {};
      if (st.status === 'Completed') st.status = 'Viewed';
    }
    const top = overlayStack[overlayStack.length - 1];
    if (top && top.id === 'sd-ccs-strategies' && v !== 'multiple') swapOverlay('sd:off-contract-ccs');
    else refreshTopOverlay();
    renderScreen();
    syncVariants();
  },
  /** A category strategy, opened in Category Strategy in a new tab. */
  'occs-open-ccs': (route) => openInNewTab(SCREENS[route] ? route : OCCS_CCS_ROUTE),

  /* --- Navi chat (signal 4's hand-off to the event creation agent) ------ */

  /** Leave the flow. There is nothing to keep: the draft only becomes an event
      at Generate, so closing before then is a cancel, silently. */
  'navi-close': () => closeNaviChat(),

  /** The card the agent hands back (floating3) opens the review workspace. That
      is a step the reader takes, not one the reveal takes for them — the script
      stops at the card and waits. */
  'navi-review': () => naviView('review'),

  /** Out of a full-page view, back to the chat that produced it. */
  'navi-back': () => naviView('chat'),

  /** Out of the collapsed bubble, back into the thread it is holding. */
  'navi-open': () => naviView('chat'),

  /** One line item open at a time, and clicking the open one closes it. */
  'navi-acc': (arg) => {
    const i = Number(arg);
    naviChat.acc = naviChat.acc === i ? -1 : i;
    renderNaviChat();
  },

  /** Generate: the draft becomes the event, and the page opens on it in Draft
      (212:53121). The chat goes entirely rather than collapsing to its bubble —
      the event is what the reader came for, and a bubble sitting over it only
      repeats what the page already shows. Nothing is lost by closing: the
      sparkle beside Base Price starts the next conversation from the question,
      which is where the reader is going anyway. Committing through
      `commit-action` rather than setting the flags here keeps one definition of
      what a taken action means. */
  'navi-commit': () => {
    const f = naviChat.flow;
    if (!f) return;
    /* An opportunity drafted with its own flow: there is no Sourcing page for
       its commodity in this prototype, so the event is recorded on the row
       and the reader stays on the workbench they started from. */
    if (f.opp && !f.signal) {
      state.oppSourced[f.opp] = f.eventId;
      closeNaviChat();
      renderScreen();
      toast('Sourcing Event Drafted', `${f.eventId} for ${f.item} was drafted by Navi’s event `
        + 'creation agent and is in Draft status.', { undo: false });
      return;
    }
    if (f.opp) state.oppSourced[f.opp] = 'drafted';
    ACTIONS['commit-action'](f.signal);
    /* Two signals can each hand off to this flow, so Generate also says which
       one's event the Sourcing page is now showing — fresh Draft state, since
       a second event starting is not the first one picking up where it left
       off. */
    state.event = { status: 'Draft', response: null, signalId: f.signal, part: 0 };
    state.basePrice = {};
    closeNaviChat();
    go(f.route);
  },

  /** The sparkle beside Base Price: the one field the event creation agent left
      empty, handed to the Analytics Agent (212:54615 → 212:56139). It works
      whether or not the chat is still open — reopening it for the question
      starts at the question rather than replaying an event creation the reader
      has already watched. */
  'navi-price': (arg) => {
    const i = Number(arg);
    if (!naviChat.flow) {
      naviChat.flow = naviFlowForEvent();
      naviChat.beats = [];
      naviChat.step = -1;
      naviChat.acc = 0;
      naviChat.art = null;
      naviChat.picked = [];
      naviChat.route = currentRoute;
    }
    naviChat.view = 'chat';
    naviPlay(naviPriceBeats(i));
  },

  /** The same sparkle on a submitted bid, and the `Analyze` link in the
      Responses table (233:33851): the number a supplier sent back, handed to the
      Analytics Agent to be read against the line's own history. */
  'navi-bid': (arg) => {
    const [bi, li] = String(arg).split(':').map(Number);
    if (!naviChat.flow) {
      naviChat.flow = naviFlowForEvent();
      naviChat.beats = [];
      naviChat.step = -1;
      naviChat.acc = 0;
      naviChat.art = null;
      naviChat.picked = [];
      naviChat.route = currentRoute;
    }
    state.event.response = bi;
    naviChat.view = 'chat';
    renderScreen();
    naviPlay(naviBidBeats(bi, li || 0));
  },

  /** One of the follow-ups Navi offers after an analysis (233:30189). Picking one
      asks it as if it had been typed, and it is not offered again. */
  'navi-pill': (arg) => {
    if (naviChat.picked.includes(arg)) return;
    naviChat.picked.push(arg);
    naviPlay(naviPillBeats(arg));
  },

  /** Open an artifact full page (212:57685 / 233:37513). The argument is the
      artifact's id, so one rail holds the price trends, the bid comparisons and
      the similar-event table together. */
  'navi-artifact': (arg) => {
    naviChat.art = arg;
    naviView('artifact');
  },

  /** The footer's primary action: the event goes out to the invited suppliers
      and the page turns into the published one (233:24650) — Production on the
      journey, Responses instead of Evaluation, bids in the table.

      Any line still without a Base Price is filled with what it was last bought
      at, because an event cannot go to market with an empty price and the rate
      the category is on today is the honest starting point: it is what the
      Responses table then reads every bid's saving against. The benchmark is not
      that number — it is where the market has moved to, which is what the bids
      are judged by rather than what they are asked for. */
  'publish-event': () => {
    const lines = seSourcing().lines || [];
    lines.forEach((ln, i) => {
      if (!state.basePrice[i] && ln.price) state.basePrice[i] = seNum(ln.price.last).toFixed(2);
    });
    state.event.status = 'Production';
    state.event.response = null;
    if (naviChat.flow) naviChat.view = 'min';
    renderScreen();
    renderNaviChat();
    toast('Event Published', `${seSourcing().eventId} is in Production. All ${
      (seSourcing().suppliers || []).length} invited suppliers have been notified and can now `
      + 'respond.', { undo: false });
  },

  /** A signal that drafted more than one event (see `sourcingEvents`) toggles
      between them here — the banner's own link, not a route, since both
      events belong to the same page. Status, any open response and base
      prices reset: they are the OTHER event's state, not this one's. */
  'se-switch-part': () => {
    state.event.part = state.event.part ? 0 : 1;
    state.event.status = 'Draft';
    state.event.response = null;
    state.basePrice = {};
    renderScreen();
    window.scrollTo({ top: 0 });
  },

  /** Open one supplier's response as its own tab (233:26576), or go back to the
      list. The open response is event state rather than a route so the footer,
      the tab strip and Navi all agree on what is being looked at. */
  'se-response': (arg) => {
    state.event.response = arg === '' || arg === 'back' ? null : Number(arg);
    renderScreen();
    window.scrollTo({ top: 0 });
  },

  /** Awarding is where the prototype stops — the approval chain that follows is
      out of this demo's scope, so it is acknowledged rather than modelled. */
  'award-response': (arg) => {
    const r = seBid(seSourcing(), Number(arg));
    toast('Awards Sent for Approval', `${r.supplier}'s bid of ${seUSD(r.total)} has gone to the `
      + 'approval chain.', { undo: false });
  },

  /** Pick or unpick one of signal 3's suggested alternate suppliers. Identifying
      a backup is half of what the signal asks for, so the choice is the reader's
      to make and to change — the row toggles rather than latching. */
  'select-alt': (arg) => {
    const on = state.altSuppliers.has(arg);
    if (on) state.altSuppliers.delete(arg); else state.altSuppliers.add(arg);
    refreshTopOverlay();
    toast(on ? 'Alternate Removed' : 'Alternate Selected',
      `'${arg}' ${on ? 'removed from' : 'added to'} the reassessment as a backup supplier.`,
      { undo: false });
  },

  /* --- Agent Studio (signal 5's Refine Agent Parameters action) -------- */

  /** Confirm the Copy dialog. Built-in content is read-only, so a copy is the
      only way into refining it — and the copy is a draft with its own view, so
      this navigates there rather than reskinning the page behind the dialog.
      The draft arrives named after the original, with the scoping left for the
      user to type into Agent Name. */
  'copy-agent': () => {
    state.agentCopied = true;
    closeAllOverlays();
    go('agent-copy');
    toast('Draft Copy Created',
      `'${draftName()}' is a draft you can edit. The original agent is untouched.`,
      { undo: false });
  },

  /** Edit, on the view mode. Built-in content cannot be edited in place, so the
      first press is the Copy dialog — which is exactly what that dialog says —
      and afterwards Edit is simply the way back into the draft. */
  'edit-agent': () => {
    if (state.agentCopied) go('agent-copy');
    else openOverlay('copy-agent');
  },

  /** Save the draft. Saving is what puts it to work, so it is also the moment
      the action is taken on the signal — it commits `refine-agent` and unlocks
      Mark As Completed back on the drawer — and the page it lands on is the CFO
      Dashboard, where the opportunities it published show up. That page lives
      under Reports, so the main menu moves there with it. */
  'save-agent': () => {
    const first = !state.agentRun;
    state.agentRun = true;
    const s = fragSignal();
    if (first && s) {
      const st = state.signals[s.id];
      if (st) {
        st.actionTaken = true;
        st.actions = st.actions || {};
        st.actions['refine-agent'] = true;
        if (st.status === 'New') st.status = 'Viewed';
      }
    }
    go('cfo-dashboard');
    const n = ((s && s.fragmentation && s.fragmentation.regions) || []).length;
    toast('Agent Saved', `'${draftName()}' saved. ${n} laptop fragmentation opportunities were `
      + 'published to the CFO Dashboard.', { undo: false });
  },

  /* --- from the dashboard into the opportunities themselves ------------- */

  /** A bar on the concentration chart is one published opportunity, so pressing
      it opens the workbench that opportunity is worked in, filtered to it. The
      dashboard says how far a region is from the goal; the workbench is the
      record of what was raised about it. */
  /** View Signal on a related card: that signal's drawer replaces this one,
      remembering where to come back to. */
  'view-related': (arg) => {
    const [from, to] = String(arg).split('>');
    const t = signalById(to);
    if (!t) return;
    relatedFrom = from;
    swapOverlay(signalOverlayId(t));
  },
  /** Back to Signal, on a related signal's drawer. */
  'related-back': () => {
    const s = signalById(relatedFrom);
    relatedFrom = null;
    if (s) swapOverlay(signalOverlayId(s));
  },

  /* --- Invoice Bulk Edit ------------------------------------------------ */
  'inv-sel': (id) => {
    const sel = new Set(state.invSel || []);
    if (sel.has(id)) sel.delete(id); else sel.add(id);
    state.invSel = invLines().map((l) => l.id).filter((x) => sel.has(x));
    invReadPanel();
    renderScreen();
  },
  'inv-sel-toggle-all': () => {
    const all = (state.invSel || []).length === invLines().length;
    state.invSel = all ? [] : invLines().map((l) => l.id);
    invReadPanel();
    renderScreen();
  },
  'inv-sel-all': () => { state.invSel = invLines().map((l) => l.id); invReadPanel(); renderScreen(); },
  /* Clearing the selection leaves nothing for the panel to edit, so it goes. */
  'inv-sel-clear': () => { state.invSel = []; state.invPanel = false; state.invDraft = {}; renderScreen(); },
  /** Edit Selected: the Bulk Edit panel pushes in beside the page. */
  'inv-edit': () => {
    if ((state.invSel || []).length < 2) return;
    state.invPanel = true;
    state.invDraft = {};
    renderScreen();
  },
  'inv-edit-cancel': () => { state.invPanel = false; state.invDraft = {}; renderScreen(); },
  'inv-group': (g) => {
    invReadPanel();
    const open = { default: true, custom: false, ...(state.invGroups || {}) };
    open[g] = !open[g];
    state.invGroups = open;
    renderScreen();
  },
  'inv-note': () => { invReadPanel(); state.invNote = false; renderScreen(); },
  'inv-panel-note': () => { invReadPanel(); state.invPanelNote = false; renderScreen(); },
  'inv-tab': (id) => {
    state.invTab = id;
    invReadPanel();
    renderScreen();
    const to = document.getElementById(id === 'lines' ? 'inv-lines' : 'inv-details');
    if (to && (id === 'lines' || id === 'details')) to.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  /** Apply Changes: the shared confirmation first. */
  'inv-apply': () => {
    invReadPanel();
    if (!invDirty().length) return;
    openOverlay('inv-confirm');
  },
  /** Confirm: the set fields go onto every selected line; the rest keep their
      values. The panel closes, the lines it changed flash, and the toast's
      Undo puts every one of them back. */
  'inv-confirm': () => {
    const fs = invDirty();
    const ids = state.invSel || [];
    const before = invLines().filter((l) => ids.includes(l.id)).map((l) => ({ ...l }));
    invLines().forEach((l) => {
      if (!ids.includes(l.id)) return;
      fs.forEach((f) => { l[f.key] = state.invDraft[f.key]; });
    });
    closeAllOverlays();
    overlayHash();
    state.invPanel = false;
    state.invDraft = {};
    state.invSel = [];
    state.invFlash = ids;
    renderScreen();
    setTimeout(() => { state.invFlash = []; if (currentRoute === 'invoice') renderScreen(); }, 2400);
    toast('Bulk Edit Applied', `${ids.length} lines updated`, {
      tone: 'solid',
      undo: () => {
        before.forEach((b) => { const l = invLines().find((x) => x.id === b.id); if (l) Object.assign(l, b); });
        state.invFlash = before.map((b) => b.id);
        if (currentRoute === 'invoice') renderScreen();
        setTimeout(() => { state.invFlash = []; if (currentRoute === 'invoice') renderScreen(); }, 2400);
      },
    });
  },

  /** A bar on the CFO Dashboard: the laptop opportunities' view, filtered to
      laptops in that region with the screen's own Match Conditions, so the
      chips it leaves are ones the panel would have made. */
  'opp-drill': (region) => {
    oppOrigin = null;
    state.oppView = OPP_FACTS.type;
    /* Clearing the region chip widens to the four laptop opportunities the
       chart is drawn from, not to every fragmentation finding the org has. */
    state.oppConds = [
      { field: 'commodity', clause: 'is', value: OPP_FACTS.commodity },
      { field: 'region', clause: 'is', value: region },
    ];
    state.oppMatch = 'all';
    state.oppDraft = null;
    state.oppFilterOpen = false;
    state.oppFrom = true;
    go('opportunities');
    toast('Opportunity Opened', `Opportunities filtered to laptops in ${region}.`,
      { undo: false });
  },
  /** The ✕ on a chip — that condition comes off. */
  'opp-unfilter': (i) => {
    oppOrigin = null;
    state.oppConds = (state.oppConds || []).filter((_, k) => k !== Number(i));
    state.oppDraft = null;
    renderScreen();
  },
  /** The filter glyph: open Match Conditions on what is applied (or the three
      default rows), or close it. */
  'opp-filter-toggle': () => {
    state.oppFilterOpen = !state.oppFilterOpen;
    state.oppDraft = state.oppFilterOpen && state.oppConds.length
      ? state.oppConds.map((c) => ({ ...c })) : null;
    renderScreen();
  },
  /** A Filter By or Clause change re-draws its row (a date field's clauses
      and value differ from a text field's), keeping what is typed elsewhere. */
  'opp-cond-sync': () => { oppReadDraft(); renderScreen(); },
  'opp-cond-add': (i) => {
    const d = oppReadDraft();
    d.splice(Number(i) + 1, 0, { field: 'supplier', clause: 'is', value: '' });
    renderScreen();
  },
  'opp-cond-del': (i) => {
    const d = oppReadDraft();
    d.splice(Number(i), 1);
    if (!d.length) d.push({ field: 'supplier', clause: 'is', value: '' });
    renderScreen();
  },
  /** Search: apply the panel. It stays open on the result, the way the
      product's does, so the conditions and the rows they found read together. */
  'opp-filter-apply': () => {
    oppOrigin = null;
    state.oppConds = oppReadDraft().map((c) => ({ ...c }));
    renderScreen();
  },
  /** Cancel: close the panel and take its conditions off. */
  'opp-filter-cancel': () => {
    oppOrigin = null;
    state.oppConds = [];
    state.oppDraft = null;
    state.oppFilterOpen = false;
    renderScreen();
  },
  /* The prototype's A / B switch for related opportunities. */

  'opp-showrel': () => { state.oppShowRel = !state.oppShowRel; renderScreen(); },
  'opp-views': () => { state.oppViewsOpen = !state.oppViewsOpen; renderScreen(); },
  'opp-view': (view) => { state.oppView = view || null; renderScreen(); },
  /** The Amount: the documents behind it. */
  /** An Opportunity Amount, on the grid or in Related Opportunities: the
      details page for that opportunity. */
  'opp-details': (id) => { state.oppDetailFor = id; closeAllOverlays(); go('opp-details'); },
  /** A Coupa document in that list: its detail, in place of the list. */
  'opp-doc': (id) => {
    oppDocOpen = id;
    if (overlayStack.length) swapOverlay('opp-doc');
    else openOverlay('opp-doc');
  },
  /** The AI glyph on a row: Navi's event creation agent, as a signal's Create
      Sourcing Event starts it. A row already drafted says so instead. */
  'opp-source': (id) => {
    const r = oppAnyRow(id);
    if (!r) return;
    const done = state.oppSourced[id];
    if (done) {
      toast('Already Drafted', `A sourcing event for this ${r.type} opportunity was drafted`
        + `${done === 'drafted' ? '' : ` as ${done}`}.`, { undo: false });
      return;
    }
    /* The consolidation comes first: the lines are reviewed and approved
       here, and only then handed to Navi (see `opp-consol-send`). */
    if (!oppConsol || oppConsol.rowId !== id) oppConsol = { rowId: id, items: oppConsolidate(r) };
    openOverlay('opp-consolidate');
  },
  /** Download Suggested Lines / Download All Lines: the file, and step 1
      ticked. Started from a detached link, since the click handler stops an
      anchor carrying data-act from following its own href. */
  'opp-consol-download': (which) => {
    const row = oppConsol && oppAnyRow(oppConsol.rowId);
    if (!row) return;
    const all = which === 'all';
    const a = document.createElement('a');
    a.href = `data:text/csv;charset=utf-8,${encodeURIComponent(all ? oppConsolAllCsv(oppConsol) : oppConsolCsv(oppConsol))}`;
    a.download = oppConsolFile(row, all);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    oppConsol.downloaded = true;
    refreshTopOverlay();
    toast('CSV Downloaded', 'Edit the lines in the file, then attach it in Navi.', { undo: false });
  },
  /** Proceed to Navi: only the commodity goes across, as the product sends
      it (PM, Dec 2026), and Navi's own attachment question follows — its
      text is the product's, word for word. */
  'opp-consol-send': () => {
    const r = oppConsol && oppAnyRow(oppConsol.rowId);
    if (!r) return;
    closeAllOverlays();
    overlayHash();
    openNaviChat({
      signal: null, opp: r.id, item: r.commodity,
      beats: [
        { hold: 1400, msgs: [{ k: 'me', text: `Help me create a source for commodity ${r.commodity}` }] },
        { msgs: [
          { k: 'rich', text: 'Do you have any supporting documents?' },
          { k: 'rich', text: 'Upload now or click *Continue without attachment*.', feedback: true },
          { k: 'pills', plain: true, pills: [
            ['skip', 'Continue without attachment', 'navi-opp-skip'],
            ['attach', 'Attach File', 'navi-drop-open', 'attach_file'],
          ] },
        ] },
      ],
    });
  },
  /** Attach File: Navi's upload window, over the chat. */
  'navi-drop-open': () => { naviChat.drop = true; renderNaviChat(); },
  'navi-drop-close': () => { naviChat.drop = false; renderNaviChat(); },
  /** Browse, in the upload window: the file picker. */
  'navi-browse': () => { const el = document.getElementById('navi-file'); if (el) el.click(); },
  /** A file chosen with Browse. */
  'navi-file': (v, el) => { if (el.files && el.files[0]) oppNaviFile(el.files[0]); },
  /** Continue without attachment: the request carries the category alone. */
  'navi-opp-skip': () => oppNaviContinue('Continue without attachment'),
  /** A related-opportunity marker: the other agents' opportunities it counts. */
  'opp-related': (arg) => {
    oppRelFor = arg;
    state.oppRelView = 'all';
    state.oppRelPage = 0;
    state.oppRelPer = 10;
    openOverlay('opp-related');
  },
  /** The list's pager: a page size, or a page. */
  'opp-rel-per': (v) => { state.oppRelPer = Number(v); state.oppRelPage = 0; refreshTopOverlay(); },
  'opp-rel-page': (v) => { state.oppRelPage = Number(v); refreshTopOverlay(); },
  /** The list's View dropdown. */
  'opp-relview': (v, el) => { state.oppRelView = el.value; state.oppRelPage = 0; refreshTopOverlay(); },
  /** Apply as Filter, the list's main action: the grid with the view's
      conditions built and shown open in Match Conditions, where they can be
      read and changed. Supplier, Commodity and Transaction Region are one
      condition each; All matches at least one of the values the related
      opportunities actually share with this one. The grid's View goes back
      to All, since related opportunities are other types by definition, and
      the row the reader started from stays in the list, pointed out. */
  'opp-rel-apply': () => {
    const rows = oppRows();
    const [id] = String(oppRelFor || '').split('|');
    const row = rows.find((r) => r.id === id);
    if (!row) { closeOverlay(); return; }
    const view = state.oppRelView;
    const fields = OPP_REL_FIELDS[view] ? [view]
      : Object.keys(OPP_REL_FIELDS).filter((k) => oppRelated(rows, row, k).length);
    if (!fields.length) { closeOverlay(); return; }
    state.oppView = null;
    state.oppMatch = fields.length > 1 ? 'any' : 'all';
    state.oppConds = fields.map((k) => ({ field: k, clause: 'is', value: row[k], children: false }));
    state.oppDraft = state.oppConds.map((c) => ({ ...c }));
    state.oppFilterOpen = true;
    oppOrigin = row.id;
    closeAllOverlays();
    overlayHash();
    renderScreen();
    /* The row it started from is pointed out, not kept marked: the tint
       fades and the row goes back to an ordinary one. */
    const was = row.id;
    setTimeout(() => {
      if (oppOrigin !== was) return;
      oppOrigin = null;
      if (currentRoute === 'opportunities') renderScreen();
    }, 2600);
    window.scrollTo(0, 0);
    toast('Filter Applied', `Opportunities filtered to ${fields.map((k) => `${OPP_REL_FIELDS[k]} is ${row[k]}`)
      .join(fields.length > 1 ? ' or ' : '')}.`, { undo: false });
  },

  /** Send Request, on one of the org's external forms. The modal closes first
      and deliberately: `commit-action` swaps back to the signal's drawer when a
      panel is still open, and the reader has already left the drawer for the
      supplier record — the request going out is the end of the step, not a way
      back into the signal.

      Only the certificate renewal is signal 2's action. Any other form is a
      request that really did go out and is simply not this one, so it reports
      itself and leaves the signal alone rather than marking it acted on. */
  'send-ext-form': (name) => {
    const s = signalById('cert-expiry-meridian') || {};
    /* `overlayHash` by hand: every other caller of `closeAllOverlays` follows it
       with `go`, which rewrites the hash. This one stays on the page it is
       already on, so without it the URL would keep `~sup-ext-request` and a
       reload would open the picker again over a request already sent. */
    closeAllOverlays();
    overlayHash();
    toast('Request Sent', `'${name}' was sent to ${s.supplierName}.`, { undo: false });
    if (name === EXT_FORM_TARGET) ACTIONS['commit-action'](s.id);
  },

  /** Mark As Completed → the card behind the drawer takes the Completed
      variant. The drawer stays open showing the Completed chip, so the
      change is visible in both places (R46). */
  'complete-signal': (arg) => {
    const s = signalById(arg);
    const st = state.signals[arg];
    if (!s || !st) return;
    if (askAboutRelated('complete', s)) return;
    st.status = 'Completed';
    openSignalId = null;          // already past Viewed; nothing to advance
    renderScreen();
    refreshTopOverlay();
    toast('Signal Completed', `'${s.title}' is marked as completed.`, { undo: false });
  },

  /** Dismiss → collapse the card out of the rail, offering an Undo. The note
      on the R46 flow puts dismissed signals under Signals → Views → Dismissed. */
  'dismiss-signal': (arg) => {
    const s = signalById(arg);
    const st = state.signals[arg];
    if (!s || !st) return;
    if (askAboutRelated('dismiss', s)) return;
    const prev = { status: st.status, dismissed: st.dismissed };
    st.status = 'Dismissed';
    st.dismissed = true;
    if (overlayStack.length) closeAllOverlays();

    const card = document.querySelector(`[data-signal="${arg}"]`);
    const finish = () => renderScreen();
    if (card) {
      card.classList.add('is-dismissing');
      card.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, 400);           // fallback if the transition is skipped
    } else finish();

    /* A signal with related ones was dismissed through the Related Signals
       pop-up, which offers no Undo. */
    toast('Signal Dismissed', `'${s.title}' moved to Dismissed.`, {
      undo: relatedAskBypass ? false : () => { Object.assign(st, prev); renderScreen(); },
    });
  },

  /* A new time range is a new query, so the chart loads again. Removing a
     series is not — the remaining lines stay put rather than redrawing. */
  range: (arg) => {
    if (state.chartRange === arg) return;
    state.chartRange = arg;
    replayPlot = true;
    renderScreen();
  },
  'toggle-series': (arg) => {
    const i = Number(arg);
    if (state.hiddenSeries.has(i)) state.hiddenSeries.delete(i);
    else state.hiddenSeries.add(i);
    renderScreen();
  },

  /* The overflow chip opens the full list in place: the legend wraps to as many
     lines as it needs and the chip flips to a collapse. Local to the element
     rather than app state, so it resets on navigation like a disclosure should. */
  'legend-more': (arg, el) => {
    const legend = el.closest('[data-legend]');
    if (!legend) return;
    const open = legend.dataset.expanded === 'true';
    legend.dataset.expanded = open ? 'false' : 'true';
    legend.classList.toggle('is-expanded', !open);
    el.setAttribute('aria-expanded', String(!open));
    if (open) { fitLegend(); return; }
    legend.querySelectorAll('.legend__chip').forEach((c) => c.removeAttribute('hidden'));
    el.hidden = false;
    el.querySelector('.legend__more-n').textContent = 'Show less';
    el.setAttribute('aria-label', 'Show fewer indices');
  },
  /* Switching between card and list resets the Views panel to that view's
     own default — closed for cards, open for the list. */
  'signals-view': (arg) => { state.signalsView = arg; state.signalsViewsOpen = null; renderScreen(); },
  'signals-views': () => {
    const open = state.signalsViewsOpen == null ? state.signalsView === 'table' : state.signalsViewsOpen;
    state.signalsViewsOpen = !open;
    renderScreen();
  },
  'signals-filter': (id) => { state.signalsFilter = id; renderScreen(); },
  track: (arg) => {
    const [name, value] = arg.split(':');
    state.track[name] = value;
    renderScreen();
  },
  /* Switching the widget back on mounts the chart fresh, so it loads in. */
  'toggle-price-chart': () => {
    state.priceChart = !state.priceChart;
    replayPlot = state.priceChart;
    renderScreen();
  },
  'dismiss-pref-alert': () => { state.prefAlertOpen = false; renderScreen(); },
  'apply-suggestions': () => {
    state.suggestionsApplied = true;
    closeAllOverlays();
    go('configure-preferences');
  },
  'toggle-signal': (arg) => {
    const [i, modal] = arg.split(':');
    state.signalToggles[i] = !state.signalToggles[i];
    if (SIGNAL_CATALOGUE[i][4] === 'bls') state.blsSignalOn = state.signalToggles[i];
    renderScreen();
    if (modal) openOverlay('add-pi-alerts');
  },
  'enable-bls': () => {
    state.blsSignalOn = true;
    const i = SIGNAL_CATALOGUE.findIndex((r) => r[4] === 'bls');
    if (i > -1) state.signalToggles[i] = true;
    renderScreen();
    toast('Signal Enabled', "'Price Index Fluctuations' Signal enabled.");
  },
  'undo-bls': (arg, el) => {
    state.blsSignalOn = false;
    const i = SIGNAL_CATALOGUE.findIndex((r) => r[4] === 'bls');
    if (i > -1) state.signalToggles[i] = false;
    const t = el.closest('.toast');
    if (t) { t.classList.remove('show'); setTimeout(() => t.remove(), 200); }
    renderScreen();
  },
  'dismiss-toast': (arg, el) => {
    const t = el.closest('.toast');
    if (t) { t.classList.remove('show'); setTimeout(() => t.remove(), 200); }
  },
  'series-tab': (arg) => { state.seriesTab = arg; refreshTopOverlay(); },
  'select-commodity': (arg) => { state.selectedCommodity = arg; swapOverlay('add-mapping-step2'); },
  'save-mapping': () => { state.mappingsMade = true; closeAllOverlays(); go('bls-mapping'); },
  'confirm-mapped': () => { state.mappingsMade = true; closeAllOverlays(); go('bls-mapping'); },
  collapse: (arg, el) => {
    const block = el.closest('.sd-block');
    if (!block) return;
    block.classList.toggle('is-collapsed');
    const chev = block.querySelector('.sd-block__head .mi:last-child');
    if (chev) chev.textContent = block.classList.contains('is-collapsed') ? 'expand_more' : 'expand_less';
  },
  listbox: (arg, el) => {
    showListbox(el, ['% Change by', '% Increased by', '% Decreased by', 'Target Value'], (v) => {
      state.alertCondition = v;
      refreshTopOverlay();
    });
  },
};

/* Navi's upload window takes a dropped file as Browse would. */
document.addEventListener('dragover', (e) => {
  const z = e.target.closest && e.target.closest('[data-drop]');
  if (!z) return;
  e.preventDefault();
  z.classList.add('is-over');
});
document.addEventListener('dragleave', (e) => {
  const z = e.target.closest && e.target.closest('[data-drop]');
  if (z && !z.contains(e.relatedTarget)) z.classList.remove('is-over');
});
document.addEventListener('drop', (e) => {
  const z = e.target.closest && e.target.closest('[data-drop]');
  if (!z) return;
  e.preventDefault();
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) oppNaviFile(f);
});

document.addEventListener('click', (e) => {
  hideTip();
  const holder = e.target.closest('[data-act]');
  if (!holder) { hideListbox(); return; }
  if (!listboxEl || !listboxEl.contains(e.target)) hideListbox();

  const act = holder.dataset.act;
  if (!ACTIONS[act]) return;
  if (holder.tagName === 'A') e.preventDefault();
  /* Buttons inside a clickable card must not also trigger the card. */
  if (holder.dataset.stop) e.stopPropagation();
  ACTIONS[act](holder.dataset.arg || '', holder);
});

/* The draft agent's editable fields (227:20527). Nothing on that page re-renders
   while you type — collapsing a block is a class toggle — so this write is for
   what leaves the page and comes back: the banner, the library row, the toast
   and the dashboard's byline all read the edited name. */
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-field]');
  if (el && el.dataset.field in state.agentEdits) {
    state.agentEdits[el.dataset.field] = el.value;
    if (el.closest('.agent-input--tall')) autosizeAgentInputs();
  }
});

/* `data-change`: a select that acts when its value changes rather than when
   it is clicked — a click is the select opening, and acting on it would
   re-render the panel out from under the open list. */
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el && ACTIONS[el.dataset.change]) ACTIONS[el.dataset.change](el.dataset.arg || '', el);
});

/** The consolidation pop-up's fields, read back into its working copy. */
function oppReadConsol() {
  if (!oppConsol) return;
  document.querySelectorAll('[data-cf]').forEach((el) => {
    const x = oppConsol.items[Number(el.dataset.ci)];
    if (!x) return;
    const f = el.dataset.cf;
    x[f] = f === 'include' ? el.checked : (f === 'qty' || f === 'price') ? Number(el.value) : el.value;
  });
  document.querySelectorAll('.opp-consol__row').forEach((tr, i) => {
    const x = oppConsol.items[i];
    if (x) tr.classList.toggle('is-off', !x.include);
  });
}
document.addEventListener('input', (e) => { if (e.target.closest('[data-cf]')) oppReadConsol(); });
/* Bulk Edit: the draft follows the fields as they change, and the panel's
   search narrows the fields to the ones whose label matches. */
document.addEventListener('input', (e) => {
  if (e.target.closest('[data-bf]')) invReadPanel();
  const q = e.target.closest('[data-bsearch]');
  if (q) {
    const t = q.value.trim().toLowerCase();
    document.querySelectorAll('[data-bfl]').forEach((el) => {
      el.hidden = !!t && !el.dataset.bfl.includes(t);
    });
  }
});
document.addEventListener('change', (e) => { if (e.target.closest('[data-bf]')) invReadPanel(); });
document.addEventListener('change', (e) => { if (e.target.closest('[data-cf]')) oppReadConsol(); });

/* keyboard: cards and rows respond to Enter/Space like their Figma hotspots */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideListbox();
    hideTip();
    /* Innermost first: the Navi chat sits over the overlays, so Escape has to
       take it before it takes anything behind it — and one layer at a time, so
       a full-page Navi view collapses to the floating panel rather than
       dismissing the whole conversation in one keystroke. */
    if (naviChat.flow && naviChat.view !== 'chat') naviView('chat');
    else if (naviChat.flow) closeNaviChat();
    else if (overlayStack.length) closeOverlay();
    return;
  }
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const holder = e.target.closest('[data-act]');
  if (!holder || holder.tagName === 'BUTTON' || holder.tagName === 'A') return;
  e.preventDefault();
  const act = holder.dataset.act;
  if (ACTIONS[act]) ACTIONS[act](holder.dataset.arg || '', holder);
});

/* ON_HOVER → OVERLAY: tooltips and the chart hover band */
document.addEventListener('mouseover', (e) => {
  const tipAnchor = e.target.closest('[data-tipkey]');
  if (tipAnchor) {
    const key = tipAnchor.dataset.tipkey;
    if (TOOLTIPS[key]) showTip(tipAnchor, esc(TOOLTIPS[key]));
    return;
  }
  const band = e.target.closest('[data-band]');
  if (band) {
    document.querySelectorAll('.hover-band.on').forEach((b) => b.classList.remove('on'));
    band.classList.add('on');
    showTip(band, legendTipHTML(Number(band.dataset.band)), 'legend');
    return;
  }
  if (tipEl) hideTip();
});
document.addEventListener('focusin', (e) => {
  const a = e.target.closest('[data-tipkey]');
  if (a && TOOLTIPS[a.dataset.tipkey]) showTip(a, esc(TOOLTIPS[a.dataset.tipkey]));
});
document.addEventListener('mouseout', (e) => {
  if (e.target.closest('[data-band]')) {
    document.querySelectorAll('.hover-band.on').forEach((b) => b.classList.remove('on'));
  }
});
window.addEventListener('scroll', hideTip, { passive: true });
window.addEventListener('resize', () => {
  hideTip(); hideListbox(); fitLegend(); autosizeAgentInputs();
  /* The workspace starts below the top navigation, and where that ends changes
     with the width — both bars reflow. Re-measure rather than cache. */
  if (naviChat.flow) naviLayer.style.setProperty('--navi-top', `${naviTop()}px`);
});
window.addEventListener('hashchange', routeFromHash);

/* ===========================================================================
   Custom signal from Navi (NAVI_SIGNAL_FLOW.md)
   Home › Navi › "Show me off-contract MRO spend with Grainger…" hands off from
   the template chat to this app's own chat, which runs the flow:
     1–2  Analytics Agent answers with a chart, then offers to keep watching.
     3    The setup card: fields edited in place; Activate (admin/builder) or
          Submit for approval (standard user); Edit in Agent Studio.
     4    The agent lands in Agent Studio (copied from Supplier Fragmentation)
          and the signal joins Configure › Signals and Setup › Signals.
     5    Once live, a tile leads the landing rail; View Results opens the
          opportunity behind it (behind the Opportunity details variant).
   Role and the opportunity-screen change are Prototype variants, not product.
   ========================================================================= */
const NS = {
  stage: 'idle', // idle → drafted → live | pending (→ live once an admin approves)
  enabled: false,
  role: 'admin', // admin: Admin or builder · user: Standard user
  opp: true, // Prototype variant: the Step 5 changes to the opportunity screens
  fields: null,
};
const NS_FIELDS = () => ({
  scope: 'Grainger (USA) · MRO · off-contract only',
  rule: 'monthly spend over $10,000',
  checks: 'weekly, Mondays 6 AM',
  notify: 'Spend Pulse feed and email, MRO category managers',
});
NS.fields = NS_FIELDS();
const NS_ASK = 'Show me off-contract MRO spend with Grainger for the last 6 months';
/* The landing chat's last two starters, left off Home's panel. */
const NS_HOME_HIDE = ['Is the Bulk Solvent price drop worth acting on?', "What's delaying the Apex Chemicals shipment?"];
const NS_NAME = 'Grainger MRO off-contract';
const NS_AGENT_NAME = 'Grainger MRO Off-Contract Monitor';
const NS_DESC = 'Alerts when Grainger (USA) MRO off-contract spend tops $10,000 in a month. '
  + 'Created from Navi; checked weekly, Mondays 6 AM.';
/* The six months the Analytics Agent charts, about $11K each, against the $10K rule. */
const NS_MONTHS = [['Jun', 10920], ['Jul', 11240], ['Aug', 10610], ['Sep', 11350], ['Oct', 10980], ['Nov', 11480]];
/* The evidence on the opportunity, as the Step 5 slide lists it. */
const NS_LINES = [
  ['90171', '08/14/2026', 1919.38], ['90170', '08/14/2026', 1912.42], ['89216', '07/14/2026', 1989.79],
  ['89215', '07/14/2026', 1856.04], ['89214', '07/14/2026', 1853.73], ['89213', '07/14/2026', 1837.54],
  ['89200', '07/14/2026', 1937.44], ['89199', '07/14/2026', 1911.68], ['89194', '07/14/2026', 1887.11],
];
const NS_OPP_ID = 'opp-navi-grainger';
/* The chart travels as an artifact: Navi chat does not draw charts inline,
   the card opens it in the full-view Navi (naviArtifactHTML). */
const NS_ART = { k: 'artifact', art: 'ns-grainger', title: 'Off-Contract MRO Spend: Grainger (USA)', sub: 'Bar Chart' };
const nsLive = () => NS.stage === 'live' && NS.enabled;
const nsExists = () => NS.stage === 'live' || NS.stage === 'pending';
const nsBadge = (label = 'Created in Navi') => `<span class="status ns-badge" title="${label}">${mi('auto_awesome', 'mi--xs')}<span class="ns-badge__label">${label}</span></span>`;

function nsReset() {
  state.signals[NS_SIGNAL.id] = nsSignalState();
  NS.stage = 'idle';
  NS.enabled = false;
  NS.fields = NS_FIELDS();
}

/* --- the chat ----------------------------------------------------------- */
NAVI_FLOWS['custom-signal'] = {
  agent: 'Analytics Agent',
  beats: [
    { hold: 1400, msgs: [{ k: 'me', text: NS_ASK }] },
    { hold: 2600, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
    { msgs: [{ k: 'ns-watch', art: NS_ART }] },
  ],
};

function nsStart() {
  naviTplClose();
  nsReset();
  openNaviChat('custom-signal');
}

/** The artifact: six months against the dashed $10K rule, in the full view. */
function nsArtBody() {
  return {
    sub: 'Monthly off-contract MRO spend with Grainger (USA), June to November 2026, against a $10K a month line',
    body: dashBarChart({ bars: NS_MONTHS.map(([m, v]) => [m, v, `$${(v / 1000).toFixed(1)}K`]),
      yMax: 12000, yTicks: [[1, '12K'], [0.75, '9K'], [0.5, '6K'], [0.25, '3K'], [0, '0']],
      yTitle: 'Off-contract spend (USD)', xTitle: 'Month', ref: 10000,
      label: 'Off-contract MRO spend per month' })
      + dashLegend([['Off-Contract Spend', DASH_BLUE, 'bar'], ['$10K a month', DASH_REF, 'line']]),
  };
}

const NS_PRESETS = ['Alert if over $10K a month', 'Flag new off-contract POs', 'Weekly digest to my team'];

/** Step 2, as Navi's Chat Bubble (R47 629:14297): body copy, the artifact in
    its instance slot, then the chips. The chips are offers, so they stand only
    while the bubble is the last message; what was picked is in the thread as
    the reader's reply. Only the first preset runs; the other two are shown. */
function nsWatchHTML(m, last) {
  return `<div class="ns-bubble">
    <p>Grainger (USA) off-contract MRO spend recurs at about $11K a month, over $10K in each of
      the last 6 months. Want Spend Pulse to watch this?</p>
    ${m.art ? naviArtCardHTML(m.art) : ''}
    ${last ? `<div class="ns-bubble__chips">${NS_PRESETS.map((p, i) => `<button class="navi-pill navi-pill--plain"
      data-act="${i === 0 ? 'ns-preset' : 'ns-preset-preview'}" data-arg="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
  </div>`;
}

/** The reply once the signal is sent: a Chat Bubble whose chips go to where
    the signal now lives. */
function nsDoneHTML(m, last) {
  const live = m.stage === 'live';
  const chips = live
    ? [['Open in Spend Pulse', 'landing'], ['View in Agent Studio', 'agent-navi-signal']]
    : [['View in Configure', 'configure-signals'], ['View in Agent Studio', 'agent-navi-signal']];
  return `<div class="ns-bubble">
    <p>${live
    ? 'Your signal is live. Grainger MRO off-contract now runs weekly, Mondays 6 AM, and its tiles land in your Spend Pulse feed.'
    : 'Sent for approval. Your Spend Pulse admin switches it on from Setup › Signals; it stays off until then.'}</p>
    ${last ? `<div class="ns-bubble__chips">${chips.map(([label, route]) => `<button class="navi-pill navi-pill--plain"
      data-act="go" data-arg="${route}">${esc(label)}</button>`).join('')}</div>` : ''}
  </div>`;
}

/** Step 3: what the signal will do, every field editable in place, and the
    one action the reader's role allows. */
function nsSetupHTML() {
  const open = NS.stage === 'drafted';
  const row = (k, label) => `<div class="ns-setup__f"><dt>${label}:</dt>
    <dd${open ? ` contenteditable="plaintext-only" spellcheck="false" data-nsf="${k}"
      title="Click to edit" aria-label="${label}"` : ''}>${esc(NS.fields[k])}</dd></div>`;
  return `<div class="ns-card ns-setup">
    <b class="ns-card__title">New signal: Grainger MRO off-contract over $10K a month</b>
    <dl>${row('scope', 'Scope')}${row('rule', 'Rule')}${row('checks', 'Checks')}${row('notify', 'Notify')}</dl>
    ${open ? `<span class="ns-setup__hint">${mi('edit', 'mi--xs')}Click any field to edit it.</span>
      ${NS.role === 'admin'
    ? btn('Activate signal', { kind: 'primary', act: 'ns-activate', cls: 'ns-card__btn' })
    : btn('Submit for approval', { kind: 'primary', act: 'ns-submit', cls: 'ns-card__btn' })}
      ${btn('Edit in Agent Studio', { kind: 'outline', act: 'go', arg: 'agent-navi-signal', cls: 'ns-card__btn' })}` : ''}
  </div>`;
}

const NS_KINDS = {
  'ns-watch': (m, last) => nsWatchHTML(m, last),
  'ns-setup': () => nsSetupHTML(),
  'ns-done': (m, last) => nsDoneHTML(m, last),
};

/* --- Step 4a: the agent in Agent Studio ---------------------------------- */
const NS_AGENT = {
  ...FRAG_AGENT,
  name: NS_AGENT_NAME,
  blurb: 'Watches Grainger (USA) MRO off-contract spend and raises a Spend Pulse signal '
    + 'when a month tops $10K.',
  expertise: 'You are an autonomous spend agent designed to detect and flag opportunities '
    + 'where there is supplier fragmentation for the commodities.',
  instructions: 'Watch Grainger (USA) MRO off-contract spend. Signal when a month tops $10K.',
  meta: [
    ['Version', '1.0'],
    ['Last Updated By', 'Jason Wills'],
    ['Last Updated', 'Dec 7, 2026 6:00 AM'],
    ['Agent Type', 'Autonomous'],
    ['Model', FRAG_AGENT.model],
    ['Creator', 'Created from Navi by Jason Wills'],
    ['Copied From', FRAG_AGENT.name],
  ],
  knowledge: [['Report', 'Spend by Supplier: MRO']],
  tools: [['Coupa Action', 'Create Spend Pulse Signals']],
  triggerCols: ['Frequency', 'Start Date', 'End Date', 'Time'],
  triggers: [['Weekly', '12/07/2026', 'None', '6:00 AM']],
  agents: [['Agent', 'Analytics Agent']],
};

const nsAgentStatus = () => (NS.stage === 'live' ? 'Active' : NS.stage === 'pending' ? 'Pending approval' : 'Draft');

SCREENS['agent-navi-signal'] = {
  nav: 'Agent Studio',
  render: () => {
    const A = NS_AGENT;
    const st = nsAgentStatus();
    return `
    <div class="ns-agent-head">
      <nav class="breadcrumb">
        <a href="#/agent-studio" data-act="go" data-arg="agent-studio">Agents</a>
        <span class="sep">/</span><b>${esc(A.name)}</b></nav>
      ${nsBadge('Created from Navi')}
      <span class="spacer"></span>
      ${btn('Export', { kind: 'outline', sm: true, act: 'noop' })}
      ${btn('Copy', { kind: 'outline', sm: true, act: 'noop' })}
      ${btn('Test', { kind: 'outline', sm: true, act: 'noop' })}
      ${btn(st === 'Active' ? 'Deactivate' : 'Activate', { kind: 'outline', sm: true, act: 'noop' })}
    </div>
    <div class="agent-view">
      <aside class="agent-side">
        <section class="card agent-id">
          <div class="agent-id__hero"><span class="agent-id__pattern" aria-hidden="true"></span></div>
          <div class="agent-id__avatar"><img src="assets/agent-sparkle.svg" alt="" width="66" height="57"></div>
          <div class="agent-id__body">
            <span class="status status--${st === 'Active' ? 'completed' : 'viewed'}">${esc(st)}</span>
            <h3>${esc(A.name)}</h3>
            <p>${esc(A.blurb)}</p>
          </div>
        </section>
        <section class="card agent-meta">
          ${A.meta.map(([label, value]) => agentField(label, value)).join('')}
        </section>
      </aside>
      <div class="agent-main">
        ${agentCfgHTML(false, A)}
        ${agentBlocksHTML(A)}
      </div>
    </div>`;
  },
};

/* --- Step 4b: the row in Configure › Signals and Setup › Signals ----------- */
function nsSignalSwitch(admin) {
  const locked = NS.stage === 'pending' && !admin && NS.role !== 'admin';
  return `<button class="switch${NS.enabled ? ' on' : ''}" role="switch" aria-checked="${NS.enabled}"
    aria-label="Enable ${esc(NS_NAME)}" data-act="ns-toggle"
    ${locked ? 'disabled title="Waiting for your Spend Pulse admin to approve it"' : ''}></button>`;
}
const nsPendingChip = () => (NS.stage === 'pending'
  ? ' <span class="status ns-status--pending">Pending approval</span>' : '');

/* --- Step 5a: the signal ----------------------------------------------------
   A signal like any other once live: the rail's card, the generic Signal
   Details drawer, pin, Mark As Completed and Dismiss. `createdInNavi` puts
   the badge where the community mark goes. The drawer copy is assumed data,
   consistent with the chart and the opportunity, until the real copy lands. */
const NS_SIGNAL = {
  id: 'navi-grainger', createdInNavi: true,
  /* The provider slot, as Semantic Visions uses it: the square plate on the
     card, and the plate with its own line in the drawer. */
  source: { logo: 'assets/navi-source-mark.svg', name: 'Created in Navi', label: true, text: 'Created in Navi' },
  title: 'Off-Contract Threshold Exceeded',
  body: 'Grainger (USA) MRO off-contract spend hit $11,480 in November, over your $10K a month rule.',
  navi: 'Navi suggests reviewing the 9 repeat POs behind it and taking Grainger MRO to a sourcing event.',
  status: 'New', ago: 'Just now', cta: 'View Opportunity',
  by: 'Jason Wills', at: 'Dec 7, 2026 6:05 AM', triggered: 'Dec 7, 2026 6:00 AM',
  impacts: [
    ['Missed Cost Savings Opportunities',
      'About $11K a month of MRO buying with Grainger (USA) skips negotiated rates. At a typical 8 to 12% '
        + 'contract discount, that is roughly $11K to $16K a year.'],
    ['Recurring, not a one-off',
      'Every month from June to November 2026 went over your $10K rule, between $10,610 and $11,480.'],
    ['Decreased Spend Visibility and Compliance',
      '9 POs between Jul 14 and Aug 14, 2026, about $1.9K each, were raised outside the Grainger '
        + 'contract, so they bypass contract pricing and approval checks.'],
  ],
  action: {
    title: 'Review the Opportunity',
    text: 'The off-contract opportunity behind this signal lists the 9 Grainger (USA) MRO POs. '
      + 'From there you can ask Navi why, refine the signal in Agent Studio, or start sourcing to '
      + 'bring Grainger MRO on contract.',
    cta: 'View Opportunity', ctaIcon: 'open_in_new',
    /* The opportunity page while the variant is on; the list while it is off. */
    get route() { return NS.opp ? 'opp-details' : 'opportunities'; },
    before: () => { state.oppDetailFor = NS_OPP_ID; },
  },
};
SIGNALS.push(NS_SIGNAL);
const nsSignalState = () => ({ status: 'New', pinned: false, actionTaken: false, dismissed: false, actions: {} });
state.signals[NS_SIGNAL.id] = nsSignalState();
OVERLAYS[`sd:${NS_SIGNAL.id}`] = () => genericSignalDrawer(NS_SIGNAL.id);

/* --- Step 5b: the opportunity -------------------------------------------- */
function nsOppRow() {
  const value = NS_LINES.reduce((a, l) => a + l[2], 0);
  return {
    id: NS_OPP_ID, navi: true, created: 'Dec 7, 2026', status: 'Active',
    type: 'Off Contract', region: 'US', commodity: 'MRO', supplier: 'Grainger (USA)',
    from: 'Jul 1, 2026', to: 'Aug 31, 2026', value, amount: oppAmount(value), source: 'ent',
  };
}

function nsOppDetailsHTML() {
  return `<div class="se-legacy se-legacy--flat sup-screen opp-screen opp-detail">
    <button class="link opp-detail__back" data-act="go" data-arg="opportunities">Back to Opportunities</button>
    <div class="sup-head"><h1>Details for off contract opportunity</h1></div>
    <div class="ns-oppbar">
      ${nsBadge()}<span class="ns-oppbar__rule">Off-contract MRO over $10K a month, weekly</span>
      <span class="spacer"></span>
      ${btn('Ask Navi why', { kind: 'primary', act: 'ns-why', icon: 'auto_awesome' })}
      ${btn('Refine signal', { kind: 'outline', act: 'go', arg: 'agent-navi-signal' })}
      ${btn('Start sourcing', { kind: 'outline', act: 'ns-source' })}
    </div>
    <section class="sup-list opp-list">
      <div class="opp-main">
        <div class="opp-detail__grid">${table(['Document Type', 'Document', 'Spend Date', 'Line',
    'Amount', 'Currency', 'Supplier', 'Commodity', 'Account Type', 'Transaction Region'],
  NS_LINES.map(([doc, date, amt]) => ({ cells: [
    cell('PO'), cell(`<button class="link" data-act="noop">${doc}</button>`), cell(date), cell('1'),
    cell(esc(oppAmount(amt))), cell('USD'), cell('Grainger (USA)'), cell('MRO'), cell('CHART100'), cell('US'),
  ] })))}</div>
      </div>
    </section>
  </div>`;
}

/* --- Prototype variants ---------------------------------------------------- */
/* On the landing page: the Navi signal on the rail or not, without running
   the flow. Numbered like the others once it is on the rail. */
VARIANT_GROUPS.unshift({ routes: ['landing'],
  title: (num) => (nsLive() ? `Signal ${num(NS_SIGNAL.id)} · Created in Navi` : 'Navi signal'),
  options: () => [['off', 'Off'], ['on', 'On']]
    .map(([k, label]) => ({ k, label, on: (k === 'on') === nsLive(), act: 'ns-signal' })) });
VARIANT_GROUPS.push(
  { routes: ['home', 'configure-signals', 'configure-signals-alt', 'agent-navi-signal'],
    title: 'Navi signal · Role',
    options: () => [['admin', 'Admin or builder'], ['user', 'Standard user']]
      .map(([k, label]) => ({ k, label, on: NS.role === k, act: 'ns-role' })) },
  { routes: ['opportunities', 'opp-details'], title: 'Navi signal · Opportunity details',
    options: () => [['off', 'Off'], ['on', 'On']]
      .map(([k, label]) => ({ k, label, on: (k === 'on') === NS.opp, act: 'ns-opp' })) },
  { routes: ['home'], title: 'Navi signal · Demo', when: () => NS.stage !== 'idle',
    options: () => [{ k: 'reset', label: 'Reset the flow', on: false, act: 'ns-reset' }] },
);

/* --- actions --------------------------------------------------------------- */
Object.assign(ACTIONS, {
  'ns-preset': (arg) => {
    if (NS.stage !== 'idle') return;
    NS.stage = 'drafted';
    naviPlay([
      { hold: 1200, msgs: [{ k: 'me', text: arg }] },
      { hold: 1800, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
      { msgs: [{ k: 'ns-setup' }] },
    ]);
  },
  'ns-preset-preview': (arg) => toast('Preview only', `'${arg}' is shown for the demo and isn't wired up.`, { undo: false }),
  'ns-activate': () => {
    NS.stage = 'live';
    NS.enabled = true;
    naviPlay([
      { hold: 900, msgs: [{ k: 'me', text: 'Activate signal' }] },
      { hold: 1400, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
      { msgs: [{ k: 'ns-done', stage: 'live' }] },
    ]);
  },
  'ns-submit': () => {
    NS.stage = 'pending';
    NS.enabled = false;
    naviPlay([
      { hold: 900, msgs: [{ k: 'me', text: 'Submit for approval' }] },
      { hold: 1400, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
      { msgs: [{ k: 'ns-done', stage: 'pending' }] },
    ]);
  },
  /* An admin switching a pending request on is the approval. */
  'ns-toggle': () => {
    if (NS.stage === 'pending') {
      NS.stage = 'live';
      NS.enabled = true;
      toast('Signal Approved', `'${NS_NAME}' is live. It runs weekly, Mondays 6 AM.`, { undo: false });
    } else {
      NS.enabled = !NS.enabled;
      toast(NS.enabled ? 'Signal Enabled' : 'Signal Disabled', `'${NS_NAME}' Signal ${NS.enabled ? 'enabled' : 'disabled'}.`, { undo: false });
    }
    renderScreen();
  },
  'ns-why': () => openNaviChat({
    agent: 'Analytics Agent',
    beats: [
      { hold: 1400, msgs: [{ k: 'me', text: 'Why did Grainger (USA) MRO off-contract spend go over $10K in November?' }] },
      { hold: 2400, msgs: [{ k: 'work', agent: 'Analytics Agent' }] },
      { msgs: [
        { k: 'say', text: 'November reached $11,480 from repeat POs for the same MRO items, about $1.9K each, '
          + 'raised outside the Grainger contract. Every month since June has been over $10K, so it is '
          + 'recurring rather than a one-off.' },
        NS_ART,
      ] },
    ],
  }),
  'ns-source': () => {
    const r = oppAnyRow(NS_OPP_ID);
    if (!r) return;
    /* Its own one-event request: the shared MRO flow drafts MRO with Office
       Supplies, which is not what these POs are asking for. */
    openNaviChat({
      signal: null, opp: r.id, item: 'MRO', eventId: 'SE-2026-0702',
      beats: [
        { hold: 1600, msgs: [{ k: 'me', text: `Create a sourcing event to get Grainger (USA) MRO on contract, `
          + `from the ${NS_LINES.length} off-contract POs on this opportunity ($${r.amount}, Jul 1 to Aug 31, 2026).` }] },
        { hold: 3400, msgs: [{ k: 'work', agent: 'Event Creation Agent' }] },
        { msgs: [
          { k: 'say', text: 'Your sourcing event request is ready for review:' },
          { k: 'card', title: 'Review Request Form', sub: 'Sourcing Event: MRO, Grainger (USA)', act: 'navi-review' },
        ] },
      ],
      steps: ['Request Type', 'Request Details', 'Sourcing Details', 'Review Request'],
      title: 'Review Request',
      lead: 'You’re almost done! Take a minute to review the details of your request.',
      cta: 'Generate Sourcing Event',
      lines: oppSourcingLines(oppRows(), r),
    });
  },
  'ns-signal': (arg) => {
    if (arg === 'on') { NS.stage = 'live'; NS.enabled = true; } else if (nsExists()) NS.enabled = false;
    renderScreen();
  },
  'ns-role': (arg) => {
    NS.role = arg;
    renderScreen();
    if (naviChat.flow) renderNaviChat();
  },
  'ns-opp': (arg) => {
    NS.opp = arg === 'on';
    if (!NS.opp && currentRoute === 'opp-details' && state.oppDetailFor === NS_OPP_ID) go('opportunities');
    else renderScreen();
  },
  'ns-reset': () => {
    nsReset();
    if (naviChat.flow) closeNaviChat();
    renderScreen();
    toast('Flow Reset', 'The Navi signal demo is back to the start.', { undo: false });
  },
});

/* Fields edited in place keep what was typed. */
document.addEventListener('input', (e) => {
  const f = e.target.closest && e.target.closest('[data-nsf]');
  if (f) NS.fields[f.dataset.nsf] = f.textContent.trim();
});

/* The hand-off: the template chat's Grainger chip starts this flow instead of
   its own reply. Capture phase, so the engine's listener never sees it. The
   chip is marked so CSS can keep it to Home. */
document.addEventListener('click', (e) => {
  const chip = e.target.closest && e.target.closest('#navi-tpl .navi-chip');
  if (!chip || chip.textContent.trim() !== NS_ASK) return;
  e.stopPropagation();
  e.preventDefault();
  nsStart();
}, true);
new MutationObserver(() => {
  document.querySelectorAll('#navi-tpl .navi-chip:not([data-ns])').forEach((c) => {
    const t = c.textContent.trim();
    c.dataset.ns = t === NS_ASK ? '1' : NS_HOME_HIDE.includes(t) ? 'hide-home' : '0';
  });
}).observe(document.getElementById('navi-tpl') || document.body, { childList: true, subtree: true });

/* boot — the prototype's starting-point-node-id is 37:25015 (landing) */
if (!location.hash) location.hash = '#/landing';
routeFromHash();
