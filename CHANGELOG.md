# Changelog

## 1.10.3 (2026-12-23)

### Fixed

- **Every turns light.** The home page, article lists, search, login, guides and feature
  stories on every.to only come in dark, so those pages are now inverted to light, while
  photos, videos and the blue brand sections keep their look. Articles that are already
  light stay as they are.

## 1.10.2 (2026-12-23)

### Fixed

- **Spotify is readable again.** Buttons, input borders and card backgrounds disappeared on
  Spotify pages. The login page now uses Spotify's built-in light theme. Sign-up and
  password reset pages have no light theme, so they keep their original dark look.
- **Spotify's web player turns light.** open.spotify.com only comes in dark, so the page is
  now inverted to light, while covers, videos and the play button keep their real colors.

## 1.10.1 (2026-12-21)

### Fixed

- **Revolut web app turns light.** app.revolut.com stayed dark when your Revolut theme was
  set to dark, because the app wraps its pages and dialogs in their own dark theme. Those
  layers now switch to Revolut's built-in light theme too.

## 1.10.0 (2026-12-11)

### Added

- **Use light mode only on the sites you choose.** A new "All sites / Chosen sites only"
  switch sits under the main toggle. In "Chosen sites only" mode nothing is changed by
  default, and the site switch turns light mode on for the current site instead of
  excluding it. Content scripts are registered only for the chosen sites. Each mode keeps
  its own list, so switching back and forth loses nothing.

### Changed

- **Quieter popup footer.** "Send feedback" is a plain link again in every state, so it no
  longer outshines the site switch when light mode isn't on for the current site.
- **More readable popup text.** The app name and the unselected mode option use darker
  text, and switches that are off now have an outline.

### Fixed

- **No more hidden buttons when pressing Tab.** The collapsed "Turn off for this site" and
  "Report the problem" buttons can no longer receive keyboard focus, and the "Page looks
  broken?" toggle reports whether it is expanded to screen readers.
- **CoinDCX trading pages are readable.** Labels such as Available, Margin and Max Buy, and
  white icons like the logo, star and +/− buttons, no longer turn white on white.

## 1.9.1 (2026-12-08)

### Fixed

- **No more half-hidden button in the popup footer.** When the current site was excluded,
  the top edge of the collapsed "Report the problem" button peeked out below "Send
  feedback". "Send feedback" is now a solid amber button, and the popup keeps the same
  height whether the extension is on or off.
- **"Turn off for this site" collapses the footer.** After turning a site off, the footer
  goes back to the "Send feedback" button instead of leaving "Report the problem" open
  below it.
- **The site row no longer says "Light mode applied" when the extension is off.** It now
  says "Light mode is off". Excluded sites still say "This site is excluded".

## 1.9.0 (2026-12-07)

### Added

- **Webdock dashboard forced to light.** `app.webdock.io` dropped its own light theme and now
  ships a single set of dark design tokens, so there was nothing to switch to. The extension
  now supplies a light set of those tokens: text that used `--color-white`, the
  `--color-neutral-*` borders and fills, darker status colors that stay readable on white,
  white text kept on solid buttons, and the site's own dark-text logo.
- **The popup tells you when a site has no light version.** After the extension applies, the
  content script samples the page background at a few points in the viewport. If most of
  them are still dark, the site row says "This site has no light version" instead of "Light
  mode applied", with a "Report this site" button below it.

### Changed

- **Feedback no longer needs an email app.** "Send feedback", "Report the problem" and
  "Report this site" open a form on the website, pre-filled with the site, version and
  reason. The form sends the report directly, and you can leave an email if you'd like a
  reply. The in-popup text box and the `mailto:` draft are gone.

## 1.8.0 (2026-12-01)

### Added

- **WeChat Official Account articles forced to light.** On `mp.weixin.qq.com`, nearly all
  dark rules live in cross-origin stylesheets on `res.wx.qq.com`. They load without
  `crossorigin`, so `cssRules` is unreadable and the generic logic skipped them. The CDN sends
  `Access-Control-Allow-Origin: *`, so the extension now adds `crossorigin="anonymous"` to
  those `<link>`s and reloads them in CORS mode, then rewrites their dark rules. If a sheet
  fails to load in CORS mode, `crossorigin` is removed and it loads as before. To avoid a
  flash, sheets are rewritten in `requestAnimationFrame` before the frame that would paint
  them, and the page stays transparent (`opacity: 0`, 3 s at most) until the sheets reloaded
  during parsing are done, since reloaded sheets no longer block first paint.

## 1.6.1 (2026-11-03)

### Fixed

- **Stripe Dashboard no longer loads blank.** The `localStorage` Proxy bound every function
  it returned, including `localStorage.constructor`, and a bound `Storage` has no
  `.prototype`. Stripe patches `localStorage.constructor.prototype.setItem` during startup, so
  it threw a `TypeError` (swallowed by its own Sentry) and never rendered. The Proxy now
  returns functions unbound. Native `Storage.prototype` methods (`getItem`, `setItem`,
  `removeItem`, `clear`, `key`) map the Proxy back to the real `localStorage` when it is the
  receiver. Pages that patch the Storage prototype, compare `this === localStorage`, or call
  `Storage.prototype.setItem.call(localStorage, …)` now work as they do without the
  extension.

### Added

- **Built-in exclusion list.** Sites with no dark mode of their own, where injection has only
  downside, are never injected. It currently holds `stripe.com` and all its subdomains. The
  popup shows these sites as excluded, with the site toggle disabled.

## 1.6.0 (2026-10-15)

### Added

- **OpenCode V2 docs forced to light** ([#1](https://github.com/chen86860/always-light-mode/issues/1)).
  `opencode.ai/v2/docs` ships a dark-only theme: it hard-codes `color-scheme: dark` and dark
  variables on `:root`, and has no light theme to switch to. The generic logic has nothing to
  target there, so the extension now supplies a light variable set, a light logo and light
  callout colors. The rules are scoped with `:root:has(link[href^="/v2/_astro/"])`, so they
  follow Astro's client-side navigation between V1 and V2 without a reload. V1 docs
  (Starlight, `data-theme`) were already covered and are unaffected.

## 1.5.0 (2026-10-09)

### Added

- **Apple Music fix.** `music.apple.com` picks light or dark per page from the album artwork,
  independent of `prefers-color-scheme`. On dark artwork it adds `is-dark-theme` to
  `.app-container` and `--dark-layout` to the detail header, and writes the artwork color
  into inline background variables, none of which sit on `html`/`body`. The extension now
  swaps those classes to their light counterparts and resets the artwork-derived background
  variables. It re-applies after SPA navigation and fully reverts when disabled.
- **Sponsor link** in the popup footer, next to Email feedback (localized in all supported
  languages).

## 1.4.1 (2026-08-17)

### Fixed

- **No more injection into XML documents.** Viewing `sitemap.xml`, an RSS/Atom feed or a
  standalone SVG showed a stray `<style id="__always-light-mode__">` node in the browser's
  XML tree viewer — in those documents the DOM *is* what the user sees. Both content scripts
  now bail out on XML content types (`application/xml`, `text/xml`, any `*+xml` except
  `application/xhtml+xml`), leaving the document tree and the page's JS objects untouched.
  Content that Chrome merely wraps in an HTML document (`text/plain`, JSON, images) is still
  forced to light — those built-in viewers do honor `color-scheme`.
- The `alm-ping` listener is now registered on every page, including ones the extension
  leaves alone, so toggling from the popup no longer triggers a pointless page reload there.

## 1.4.0 (2026-07-06)

### Added

- **Stored theme preference interception.** Sites that boot into dark mode by reading a saved
  preference (`localStorage.theme`, `darkMode`, `color-mode` and similar keys, including JSON
  values like `{"mode":"dark"}`) now read `light` at the source: `Storage.prototype.getItem`
  is patched and `window.localStorage` is wrapped in a Proxy to cover property-style reads
  (`localStorage.theme`). Gated on the extension toggle — reads pass through unchanged when
  disabled — and degrades silently in sandboxed iframes.
- **Dark theme name dictionary** (`utils/theme-names.ts`): theme attribute and stored values
  that are dark themes without "dark" in the name (daisyUI's dracula, synthwave, black, dim,
  coffee, …) are rewritten to `light`.

### Changed

- Dark class detection upgraded from a fixed 7-word list to token-level matching: variants
  like `theme--dark`, `is_dark` and `nightmode` are now caught, while `darken` and Tailwind's
  `dark:` variant classes are correctly left alone.
- `color-scheme: light` is now forced on all elements (previously root/body only), covering
  component-level `color-scheme: dark` combined with `light-dark()`.

### Known limitations

- While the extension is enabled, a site's own theme switcher reads the stored preference as
  `light` — by design (dark never flashes), but worth knowing when triaging "my theme setting
  doesn't stick" reports.

## 1.3.0 (2026-07-05)

### Changed

- **Toggling no longer reloads the page.** Dark CSS rules are now neutralized by rewriting
  their media conditions (reversibly) instead of deleting them, and theme markers record
  their original values — so both switches apply and revert instantly on already-open pages.
  The page is only reloaded in the rare case where the content script isn't present yet
  (e.g. re-enabling a previously excluded site). The "Changes reload the page" hint is gone.
- Light-scheme media queries (`prefers-color-scheme: light`) are now forced active, so sites
  that style their light theme behind a light media query render correctly under system dark mode.

### Added

- **E2E test suite** (`pnpm test:e2e`, Playwright): forced-light coverage on a hostile dark
  page, live-toggle round-trips without navigation, popup state machine and feedback mailto.
- **CI** (GitHub Actions): typecheck, Chrome + Firefox builds and E2E on every push/PR.
- **Automated store submission**: pushing a `v*` tag builds, zips and submits to the
  Chrome Web Store via `wxt submit` (see `docs/publishing.md`).
- **Store assets generator** (`pnpm store:assets`): reproducible 1280×800 screenshots and
  440×280 promo tile in `assets/store/`.

### Known limitations

- Constructed stylesheets created while light mode was active keep their rewritten (light)
  conditions after a live toggle-off; a reload fully restores them.
- Sites that themed themselves via `matchMedia` JavaScript at load keep their light theme
  after a live toggle-off until reloaded (CSS-based theming reverts instantly).

## 1.2.0 (2026-07-05)

Major rework of how light mode is enforced, greatly expanding site compatibility.

### Fixed

- **Crash at `document_start` when `<head>` did not exist yet** — the style injection threw and silently killed the rest of the script (including the `matchMedia` patch). This was the main cause of "some sites stay dark".
- Extension icon now reflects the stored on/off state after a browser restart.

### Changed

- **Content scripts are now registered dynamically** from the background via `scripting.registerContentScripts` instead of being declared in the manifest. Whether the extension is enabled (globally or per site) is baked into the registration, so pages no longer race an async storage read at load time.
- **`matchMedia` patch runs synchronously in the page's MAIN world** at `document_start`, before any page script. Dark/light conditions are rewritten and delegated to the native implementation, so a genuine `MediaQueryList` is returned and compound queries like `screen and (prefers-color-scheme: dark)` are handled. The old async `inject.js` (via `web_accessible_resources`) is gone.
- Removing dark CSS rules now recurses into `@import`, `@layer`, `@supports` and `@container`, and only re-processes the stylesheet that actually changed instead of rescanning everything.
- The injected `color-scheme: light` rule uses `!important` and falls back to `documentElement` when `<head>` is not ready.

### Added

- **Popup control panel**: clicking the toolbar icon now opens a small panel with a master switch and a per-site switch, replacing the old click-to-toggle behavior. Per-site exclusions are stored in sync storage and applied via `excludeMatches`. Localized in all 10 languages.
- **Broader theme detection**: 7 common dark class names, and theme attributes `data-theme`, `data-color-mode` (GitHub), `data-bs-theme` (Bootstrap 5.3+), `data-color-scheme`, `data-mode`, `data-scheme`, `data-dark-mode`, `theme`, `color-scheme`, plus inline `style="color-scheme: dark"`. Dark values are rewritten to `light`.
- **Shadow DOM support**: open shadow roots are processed via an `attachShadow` hook plus fallback DOM sweeps.
- **Constructed stylesheets support**: `CSSStyleSheet.replace/replaceSync/insertRule` are intercepted so CSS-in-JS dark rules never apply; `adoptedStyleSheets` are also cleaned.
- `<link media="(prefers-color-scheme: dark)">` stylesheets are disabled wholesale; `<meta name="color-scheme" content="dark">` is rewritten; `<style>` text mutations are re-processed.
- Content scripts now run in all iframes (`allFrames: true`).

### Removed

- Dead/duplicate code: `utils/observer.ts`, `utils/stylesheet.ts`, `utils/override.ts`, `utils/inject-script.content.ts`, `public/inject.js`.

### Permissions

- Added `scripting` and `host_permissions: <all_urls>` (required for dynamic registration); removed `web_accessible_resources`.

### Known limitations

- Closed shadow roots cannot be reached from content scripts.
- On Firefox, the MAIN-world page patch requires Firefox 128+; on older versions the extension falls back to CSS handling only.

## 1.1.0 (2025-04-29)

- Localization support (10 languages).

## 1.0.4 (2025-04-22)

- Updated icons.
- Fixed light mode setting synchronization; moved the storage key to sync scope.

## 1.0.2

- Cleaned up console logs.

## 1.0.1

- Overrode JS theme detection (`matchMedia`) to always report light; improved compatibility.

## 1.0.0

- Initial release.
