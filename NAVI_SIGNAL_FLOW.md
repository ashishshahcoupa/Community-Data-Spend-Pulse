# Plan: create a custom signal from Navi

Source: the 7 flow slides (The Flow, Steps 1–2, 3, 4 ×2, 5 ×2). In the product
this can start from any screen. The prototype starts and drives it only from
**Home** (`#/home`, built from R47 `625:3424`).

Story data, used the same way on every screen:
Grainger (USA) · MRO · off-contract · about $11K a month · rule "over $10K a
month" · checked weekly, Mondays 6 AM · notify Spend Pulse feed + email, MRO
category managers · tripped at **$11,480 in November**.

## Status: built (2026-12-23)

The code is the "Custom signal from Navi" block near the end of `app.js`. Its
styles are the block of the same name at the end of `styles.css`, and the
hand-off chip is `grainger-mro` in `navi/spend-pulse.yaml`.

### How to run it

1. Go to **Home**: the house icon in the menu. In the bottom-left
   **Prototype variants** panel, choose **Navi signal · Role**: Admin or
   builder, or Standard user.
2. Click the **Navi** button at the bottom right. Pick the chip **Show me
   off-contract MRO spend with Grainger for the last 6 months**. It only
   shows on Home.
3. After the loader, Navi answers with a **Bar Chart** artifact card. Click
   it to open the chart in the full-view Navi; chat does not draw charts
   inline. Under it, in **Want Spend Pulse to watch this?**, click the chip
   **Alert if over $10K a month**. The other two chips are shown but do
   nothing.
4. In the setup card, click any field to edit it, then:
   - **Admin or builder:** click **Activate signal**. It goes into the chat
     as your reply, and Navi answers with the chips **Open in Spend Pulse**
     and **View in Agent Studio**. The signal leads the landing rail, with
     the square "Created in Navi" mark.
   - **Standard user:** click **Submit for approval**. The signal shows as
     Pending approval in Configure › Signals, and its switch is locked.
     Then go to **Setup › Signals** and switch the Grainger row on. That is
     the admin approval, and the tile appears on the landing page.
5. Click the card to open its **Signal Details** drawer: impacts, and a
   Review the Opportunity action. Pin, Mark As Completed and Dismiss work as
   they do on any signal. **View Opportunity** on the card or in the drawer
   opens the opportunity. From there,
   **Ask Navi why**, **Refine signal** and **Start sourcing** all work.
6. To run it again, use **Navi signal · Demo › Reset the flow** on Home.
   Picking the chip again also resets it.
7. To show the signal without running the flow, use the landing page's
   **Prototype variants**, first row: **Navi signal** Off / On. The
   variants panel numbers signals by their place on the rail, so with the
   Navi signal on, the others read Signal 2, 4 and 5.

### Decisions taken

- The tile appears as soon as the signal is live: straight after Activate,
  or straight after the admin approves.
- Home's Navi button opens the same Navi panel as the landing page. The
  Grainger chip hands off to the app's own chat, which runs the flow.
- Configure keeps the current rows and adds only the Grainger row.
- **Navi signal · Opportunity details** starts **On**. When it is Off, the
  opportunity screens are unchanged and View Opportunity opens the list.

---

## The path, screen by screen

| # | Where | What the user sees | What it reuses / adds |
|---|---|---|---|
| 0 | Home | Navi FAB at bottom right | Add the landing page's `.navi-fab` to Home. It opens the app's own Navi chat (`openNaviChat`), not the YAML template. |
| 1 | Navi · Analytics Agent | Agent pill "Analytics Agent". User bubble: *Show me off-contract MRO spend with Grainger for the last 6 months*. Short "working" beat, then the answer *Grainger (USA) off-contract MRO spend recurs at about $11K a month.* with a 6-bar chart, a dashed $10K line and the latest month highlighted. | A new `NAVI_FLOWS['custom-signal']`. The bar chart is a new small chat artifact (6 bars + threshold line). Check first whether the existing Analytics Agent artifact can draw it. |
| 2 | Navi | Card **Want Spend Pulse to watch this?** with 3 presets: **Alert if over $10K a month** (primary), **Flag new off-contract POs**, **Weekly digest to my team**. | A new chat card kind, `watch`. The presets come from the query, so no supplier, commodity or timeframe needs typing. Only the first preset runs end to end. The other two show "Coming soon" (see questions). |
| 3 | Navi | Card **New signal: Grainger MRO off-contract over $10K a month** with Scope / Rule / Checks / Notify, each editable in place. Buttons: **Activate signal** (admin/builder) or **Submit for approval** (standard user), plus **Edit in Agent Studio**. After the click, a green **Signal is live** (or **Sent for approval**) card with links **Open in Spend Pulse · View in Agent Studio**. | A new card kind, `signal-setup`. The role comes from a new **Role** group in the existing bottom-left "Prototype variants" panel (`VARIANT_GROUPS`): Admin/builder · Standard user. |
| 4a | Agent Studio | **Agents / Grainger MRO Off-Contract Monitor** with a **Created from Navi** tag. Instructions: *Watch Grainger (USA) MRO off-contract spend. Signal when a month tops $10K.* Tools: Coupa Action · **Create Spend Pulse Signals**. Trigger: Weekly · 12/07/2026 · None · 6:00 AM. | Reuse `agent-fragmentation` / `agent-copy` (`FRAG_AGENT`), which the slide names as the base. Add a new screen `agent-navi-signal` that renders `FRAG_AGENT` with these overrides. "View in Agent Studio" and "Edit in Agent Studio" go here. Add the agent to the Agent Studio list. |
| 4b | Configure › Signals | A new row **Grainger MRO off-contract**, Product **Agent Studio**. It is on for an admin. A standard user's request arrives off until an admin enables it, with a small "Pending approval" note. | Append to the signal list at runtime (`state.customSignals`), not to `SIGNAL_CATALOGUE`, so the seeded list stays as it is. Applies to both `configure-signals` and `admin-signals`. |
| 5a | Spend Pulse landing | A new first tile **Off-Contract Threshold Exceeded**: *Grainger (USA) MRO off-contract spend hit $11,480 in November, over your $10K a month rule.* Badge **Created in Navi**, button **View Opportunity**, and the standard Signal Details drawer with assumed impacts. The other off-contract tiles stay as they are. | A new signal record in the landing rail, added once the signal is live, with a `createdInNavi` flag that draws the green badge. The slide shows the tile firing as soon as the signal goes live; see questions. |
| 5b | Opportunity details | **Details for off contract opportunity**, with a summary bar: **Created in Navi** · *Off-contract MRO over $10K a month, weekly* · **Ask Navi why** (primary) · **Refine signal** · **Start sourcing**. Below it, a table of Grainger (USA) MRO POs: 90171, 90170, 89216, 89215, 89214, 89213, 89200, 89199, 89194; about $1.9K each; 08/14 and 07/14/2026; Line 1; USD; MRO; CHART100; US. | Reuse `opp-details` and add a variant for this signal: the summary bar plus Grainger rows. **Ask Navi why** reopens the Analytics Agent with this signal's filters loaded. **Refine signal** goes to 4a. **Start sourcing** hands these POs to a sourcing request (reuse `oppSourcingFlow`) to get Grainger MRO on contract. The change can be switched on and off; see "Prototype variant: opportunity screens" below. |

## Prototype variant: opportunity screens

The Step 5b changes to the opportunity screens sit behind a switch in the
bottom-left **Prototype variants** panel, so the current opportunity pages
can still be shown as they are.

- **Group:** *Navi signal · Opportunity details*, options **Off** / **On**.
- **Off:** `opportunities` and `opp-details` render exactly as today, with no
  Grainger row, no summary bar and no Navi actions.
- **On:** the Grainger MRO opportunity appears in the opportunities list, and
  its details page shows the Created in Navi summary bar, the three actions
  and the Grainger PO table. View Opportunity on the 5a card and in its drawer also lands there.
- **Where the panel shows it:** on `opportunities` and `opp-details`. Today
  the panel only shows on the landing page and inside a signal's drawer
  (`syncVariants` filters `VARIANT_GROUPS` by signal), so groups need a
  `routes: [...]` field as well, checked against `currentRoute`.
- **Default:** to decide (question 6).
- **Other variants in this flow:** the Role switch (Admin/builder ·
  Standard user) uses the same `routes` field and shows on `home`.

## Build order

1. Add `routes` to `VARIANT_GROUPS` / `syncVariants`, then the Home FAB, the Role variant and flow state (`state.customSignals`, `state.naviSignal` = idle → offered → drafted → live / pending).
2. Steps 1–2 in chat: the beats, the bar-chart artifact and the `watch` card.
3. Step 3: the `signal-setup` card, in-place edit, both role buttons and the confirmation card.
4. Step 4a: the Agent Studio screen and list entry.
5. Step 4b: the Configure Signals row and the approval state.
6. Step 5: the landing tile, then the opportunity-screen changes behind the *Opportunity details* variant, with its three actions.
7. A reset in the variants panel, then a click-through check from Home to the end on both roles.

## Questions for you

1. **Standard user path:** after Submit for approval, should the prototype also show the admin side, i.e. switch the Role to admin, enable the row in Configure › Signals, then see the tile fire? Or stop at "Sent for approval"?
2. **When the tile fires:** straight after Activate (simplest for a demo), or only after "Open in Spend Pulse"?
3. **Presets 2 and 3** (Flag new off-contract POs, Weekly digest): run them end to end, or show only?
4. **Product label:** the slide's Configure table uses other product names (Replenishment, Supplier Information & Risk Management) and other seeded rows (Supplier Fragmentation, Price Variance, Tail Spend). Keep our current rows and only add the Grainger row?
5. **Navi on other screens:** Navi opens from the landing page today. Should it also open from Home only for this flow, or should Home's FAB also offer the existing landing chat?
6. **Opportunity variant default:** when the panel first shows, should the *Opportunity details* switch start **On** (demo-ready) or **Off** (today's page)?
