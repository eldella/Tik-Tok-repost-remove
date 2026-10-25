# Privacy Policy — TikTok Repost Remover

Last updated: 2026-10-25

TikTok Repost Remover ("the extension") is a Chrome extension that removes reposts from the
signed-in user's own TikTok profile, on tiktok.com, entirely within the user's browser. This
document explains what data the extension stores, what it sends to a third party and why, and
what it never collects.

## What the extension does

The removal process itself runs entirely locally, inside the user's own browser tab, by reading
and interacting with the TikTok web page the user already has open. It does not transmit any
TikTok content, profile data, video data, or browsing activity to the developer or to any third
party, and it does not use analytics, telemetry, or tracking of any kind.

## Data stored locally

The extension stores the following in the browser's extension storage
(`chrome.storage.local`, and — for the two items marked "mirrored" — also in
`chrome.storage.sync`, which Chrome itself syncs across a signed-in user's devices when Chrome
sync is enabled):

| Data | Purpose | Mirrored to sync |
|---|---|---|
| Language preference (`en`/`es`) | Remembers the UI language choice | No |
| Lifetime removal counter | Tracks how many reposts have been removed in total, to apply the 100-free-removal limit | Yes |
| License key, status, and Lemon Squeezy instance id | Remembers that the one-time unlock was purchased and activated, so removals stay unlimited | Yes |
| Timestamp of the last checkout page opened | Lets the popup show a "did you already pay?" prompt when the user returns from checkout | No |
| Whether the rating prompt was already shown | Avoids showing the Chrome Web Store rating prompt more than once | No |
| Current-run counters (removed, rescued, pending, unverified, running/finished state, last-update time, and the current page path, which includes the user's own @username) | Lets the popup show live progress and detect an interrupted run after a page reload | No |

None of this data is sent anywhere except as described in the next section. It is readable only
by the extension, on the user's own device(s).

## What is sent to Lemon Squeezy, and why

The extension uses [Lemon Squeezy](https://www.lemonsqueezy.com/) as the payment processor and
merchant of record for the one-time $2.99 unlock, and as the issuer/validator of the license key
that unlocks unlimited removals. The extension's popup is the only part of the extension that
makes network requests, and it contacts exactly one domain: `api.lemonsqueezy.com`.

- **License activation** (when the user pastes a newly purchased license key and clicks
  Activate): the extension sends that **license key** and a **device label** (such as
  `Chrome Win32`, derived from the browser's own platform string) to Lemon Squeezy's License API,
  to activate the key for that device.
- **License revalidation** (automatic, roughly once a week, only for an already-active license):
  the extension sends the **license key** and the **Lemon Squeezy instance id** issued at
  activation, to confirm the license is still valid (for example, that it hasn't been refunded or
  charged back).

No TikTok data, no browsing history, and no analytics are ever included in these requests. These
requests are never made as part of the removal process itself, and a Lemon Squeezy outage or
network error never blocks or interrupts an in-progress removal run.

Lemon Squeezy's own handling of checkout, payment, and customer data (such as the email address
used for the receipt) is governed by their own privacy policy:
<https://www.lemonsqueezy.com/privacy>.

## What the extension never collects

- Passwords or login credentials of any kind.
- TikTok content, videos, or profile data, beyond what is needed on-screen to identify and click
  the repost control the user already asked the extension to operate on.
- Browsing history or activity on any site other than the current tiktok.com tab the extension is
  running in.
- Analytics, usage telemetry, crash reports, or advertising identifiers.

The extension includes an optional, read-only diagnostic probe (documented in `README.md`) that,
only when the user explicitly runs it from DevTools, reads the user's own @username and the video
links visible on the current page and prints them to that user's own browser console. Nothing it
reads is sent anywhere; it exists purely to help diagnose bugs locally.

## Retention

- Data in `chrome.storage.local` persists on the device until the extension is uninstalled, its
  storage is cleared, or (for the current-run counters) the next run overwrites it.
- Data mirrored to `chrome.storage.sync` follows the retention and sync behavior of the user's own
  Chrome/Google account sync settings, and is controlled by the user through Chrome, not by the
  extension's developer.

## Third parties

The only third party involved is **Lemon Squeezy, Inc.**, which acts as the merchant of record for
the one-time unlock purchase and as the license key issuer/validator. See their privacy policy at
<https://www.lemonsqueezy.com/privacy>. No other third party receives any data from this
extension.

## Changes to this policy

If the data this extension stores or sends changes, this document will be updated and the
"Last updated" date above will reflect the change.

## Contact

TODO: contact email
