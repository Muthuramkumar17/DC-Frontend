# UI/UX Redesign: "Jolly Fresh"

Theme-led redesign. No API calls, hooks, contexts, routes, permissions or business logic were changed.

## Design system (src/theme)
- palette.js: brand teal refined from the Jolly logo (#0E8A7E), amber accent, cool-neutral canvas, tinted
  surfaces, layered shadows (card/raised/pop/focus), refreshed light + dark status tones.
  All existing palette keys preserved; added `tint.*`, `shadows.raised|pop|focus`, `BRAND` export.
- typography.js: Plus Jakarta Sans (headings/buttons) + Inter (body); tighter heading scale.
- shape.js: 8px-grid radii (8/10/12/16/20), sidebar 256/76, topbar 68.
- components.js: rebuilt overrides for Button, Input, Chip, Dialog, Drawer, Menu, Tooltip, Tabs, Table, Alert,
  Stepper, Progress, Backdrop, Scrollbar, etc. Colors derive from tokens (no hardcoded teal).

## Shell and shared UI
- styles/layout.styles.js: new sidebar (active pill + left indicator), blurred sticky topbar.
- AppLayout.jsx: tokenized topbar, avatar menu, dark-mode toggle (ThemeModeContext existed but had no UI).
- Login.jsx: redesigned split layout (visual only; auth/redirect logic untouched).
- PageHeader, StatCard, EmptyState, common/feature styles refreshed.
- Fixed light-only hardcoded colors (CustomerFormDialog title, calendar greys, brand literals).

## Notes
- `src/styles/` is a stale, unimported duplicate of `src/theme/styles/`; safe to delete.
- Not changed on purpose: AcknowledgementSlip print colors/QR.

## Order booking redesign (v2)
Booking logic (state, quote, slots, validation, checkout payload) is unchanged; only the UI was rebuilt.
- OrderBooking.jsx: now composes the components below. Step 1 form fields/validation kept as-is.
- BookingShell.jsx: stepper header (3 steps), sticky action bar with running total, sticky cart aside.
- ProductCatalog.jsx: Flipkart/Ajio-style photo tiles, search, "N in cart" badges.
- ProductConfigDialog.jsx: option sheet (full-screen on phones): photo, one-tap option chips, quantity stepper, live price.
- ProductConfigurator.jsx: new opt-in `display="chips"` (default "select" so SubscriptionBooking is unchanged).
- CartPanel.jsx / QuantityStepper.jsx: light cart with thumbnails and +/- quantity (replaces dark-teal OrderSummary, now unused).
- SchedulePicker.jsx: Today/Tomorrow/date chips and time-slot chips instead of dropdowns.
- ReviewStep.jsx: review cards (with Edit shortcuts) and payment tiles.
- Product photos were 6-12 MB each; optimized copies in assets/Products/thumbs (60-120 KB) are now imported everywhere.
