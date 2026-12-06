# Trusted Home Pros — Click Tracking Setup (GA4)

GA4 property: **Trusted Home Pros** (rename the property and data stream in GA Admin, then set the stream URL to the new domain) (property id 529950162, account 388854828), measurement ID `G-3J7H8NM7SC`.

## What the site now sends

| Event | When | Parameters |
|---|---|---|
| `contractor_click` | Any click on a link/button inside a listing card | `contractor_name`, `contractor_category`, `click_type` (call / website / email / directions / facebook / other), `featured` (true/false), `link_url` |
| `search` | Visitor presses Search or Enter | `search_term` (first 100 chars), `results_count` |
| `select_category` | Visitor taps a category chip | `category` |

All events use `transport_type: 'beacon'`, so tel: and outbound clicks are still delivered while the page navigates. Only business names, categories and the link clicked are sent. No personal data is collected beyond what GA4 normally collects.

**GA4 does not backfill.** Data starts the day this version goes live. Past data (Apr 17 – Jun 1, 2026) has no per-company detail.

## One-time GA4 admin steps (about 5 minutes)

Custom parameters don't show in reports until registered.

1. Go to https://analytics.google.com and open the **Trusted Home Pros** property.
2. **Admin** (gear, bottom left) → **Data display** → **Custom definitions** → **Create custom dimension**.
3. Create four dimensions. Scope must be **Event** for all of them:

   | Dimension name | Scope | Event parameter |
   |---|---|---|
   | Contractor Name | Event | `contractor_name` |
   | Contractor Category | Event | `contractor_category` |
   | Click Type | Event | `click_type` |
   | Featured | Event | `featured` |

   The event parameter must match exactly, lowercase with underscores. Optionally add `link_url` (Link URL) too. Add `search_term` only if you want search terms in Explorations.
4. (Optional) **Admin → Data display → Events**: after the first `contractor_click` arrives (it can take up to 24 hours to appear), turn on **Mark as key event** for `contractor_click`. This gives a conversion-style count of contacts.
5. Allow up to 24 hours after registering for dimensions to populate. They only apply to events collected after registration.

Check the tracking works on the live site: **Reports → Realtime**, click a Call button on the live site, and look for `contractor_click` in "Event count by Event name". Or use **Admin → DebugView**.

## See clicks per company per month

**Explore → Blank exploration** (or Free form):

- **Dimensions** to import: Contractor Name, Click Type, Month (or Year month), Featured, Event name
- **Metrics**: Event count, Total users
- **Rows**: Contractor Name, then Click Type
- **Columns**: Year month
- **Values**: Event count
- **Filter**: Event name exactly matches `contractor_click`

That gives a grid of calls, website clicks and so on per company per month. Add a **Featured** filter or column to compare paid and free companies. To rank companies, sort by Event count. Save it as "Clicks per company" and use **Share → Download PDF/CSV** for a monthly sheet to send to businesses.

Useful variations:
- Replace Contractor Name with Contractor Category to see which trades get the most demand.
- Add a `search` event table (Search term) to see what residents look for that isn't listed.
- `select_category` shows which category chips get tapped.

Note: GA4 may hide very low-count rows in some reports (thresholding). Explorations are generally fine.

## Meta Pixel (Facebook ads)

The shared script is `/thp-meta.js`. It uses a single config constant, `META_PIXEL_ID`. Leave that constant empty until Events Manager issues the pixel ID; the script then loads nothing from Facebook.

Once the ID is set and the branch is deployed:

| Event | When | Parameters |
|---|---|---|
| `PageView` | Every page load | none |
| `Contact` (standard) | A listing card tap with `click_type` call, website, or facebook, fired alongside the existing GA4 `contractor_click` | `click_type`, `content_category` (the trade). No name, phone, email, URL, or chat content. |
| `Lead` (standard) | `Tawk_API.onChatStarted` (chained with the existing GA4 `chat_started` handler) | none |

Do not turn on Meta Advanced Matching. Do not send PII in custom parameters.

See `/workspace/thp-traffic-plan/pixel-deploy.md` for the exact deploy steps. Do not deploy until the pixel ID is in `META_PIXEL_ID`.
