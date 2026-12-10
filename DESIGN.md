---
version: alpha
name: WellPassage
description: A calm, plain-spoken regional telehealth and clinical record workspace built for patients in Indian Tier-2 and Tier-3 cities and licensed specialists.
colors:
  ground: "#FBFBFA"
  surfaceMuted: "#F1F3F2"
  surfaceElevated: "#FFFFFF"
  ink: "#141918"
  muted: "#4E5856"
  border: "#D5DCD9"
  signal: "#0F6A62"
  warmAccent: "#9A4D12"
  darkGround: "#111313"
  darkSurfaceMuted: "#181C1B"
  darkSurfaceElevated: "#1F2423"
  darkInk: "#F2F4F3"
  darkMuted: "#A4B0AD"
  darkBorder: "#2E3533"
  darkSignal: "#34B8AB"
typography:
  display:
    fontFamily: "'Bitter', 'Noto Serif Devanagari', 'Noto Serif Gurmukhi', 'Nirmala UI', serif"
    fontSize: "1.75rem"
    fontWeight: "700"
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'IBM Plex Sans', 'Noto Sans Devanagari', 'Noto Sans Gurmukhi', 'Nirmala UI', 'Raavi', sans-serif"
    fontSize: "1rem"
    lineHeight: "1.55"
  mono:
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace"
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.75rem"
spacing:
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.surfaceElevated}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 1rem"
  card-default:
    backgroundColor: "{colors.surfaceElevated}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
---

## Overview

WellPassage serves patients in smaller Indian cities who gather paper prescriptions, pathology reports, and discharge slips across clinics and need trusted remote consultations with specialists. The visual language draws from Indian clinical registration desks, pharmacy pads, and botanical-teal hospital signage: clean neutral ledger paper (`#FBFBFA`), crisp dark ink (`#141918`), clinical teal actions (`#0F6A62`), and restrained warm ochre highlights (`#9A4D12`)—calm, legible, and built for trust across mobile screens and slow networks.

## Colors

- **Ground (`#FBFBFA` light / `#111313` dark):** Neutral clinical chart paper without cream/parchment tint or default Tailwind slate/navy dark surfaces.
- **Surface Muted (`#F1F3F2` light / `#181C1B` dark):** Soft recessed containers, tabs wells, and subtle panel backgrounds.
- **Surface Elevated (`#FFFFFF` light / `#1F2423` dark):** Primary forms, cards, dialogs, and navigation bars separated with `1px` crisp borders rather than diffuse shadows.
- **Ink (`#141918` light / `#F2F4F3` dark):** >16:1 contrast against ground.
- **Muted (`#4E5856` light / `#A4B0AD` dark):** ~7.0:1 contrast against ground (exceeds WCAG AA 4.5:1 across light and dark modes).
- **Primary Signal (`#0F6A62` light / `#34B8AB` dark):** Clinical teal reserved for primary navigation indicators, primary CTA actions, and verified clinical status.
- **Secondary Warm Accent (`#9A4D12`):** Roasted ochre stamp used purposefully for clinical caution notices, pending verification banners, and subtle regional warmth—giving two distinct color jobs (~147 degrees apart on the color wheel).
- **Status Colors:** Positive `#157347`, Caution `#9A4D12`, Critical `#BE123C`.

## Typography

- **Display (`font-display` on `h1`, `h2`, `h3`):** `Bitter` paired with `Noto Serif Devanagari` and `Noto Serif Gurmukhi` for authoritative, screen-legible clinic headings across English, Hindi, and Punjabi.
- **Body (`font-sans`):** `IBM Plex Sans` paired with `Noto Sans Devanagari` and `Noto Sans Gurmukhi` for plain-spoken UI copy and clean tabular numbers.
- **Monospace (`font-mono`):** `IBM Plex Mono` strictly for clinical record IDs, dates/times, and citation chunk identifiers—never for decorative eyebrows.

## Layout

- Auth and onboarding pages use an asymmetric two-column clinic check-in layout on desktop (clinical orientation & privacy commitments on left, crisp bordered form panel on right) collapsing cleanly to a single column at `360px`.
- Dashboard workspaces prioritize clear density, `1px` structural borders, persistent bottom mobile nav, and high-contrast status indicators.
- Marketing sections must vary container width and grid density by section role rather than repeating a uniform `max-w-7xl` three-card waterfall.

## Elevation & Depth

- Surfaces rely primarily on tonal ground shifts (`ground` vs `surfaceMuted` vs `surfaceElevated`) and `1px` borders (`--color-border`).
- Shadows are reserved strictly for floating layers (`Dialog`, `Drawer`, `Toast`, `DropdownMenu`).

## Shapes

- **Controls (`rounded-md`, `6px`):** Buttons, inputs, selects, tabs triggers, alerts.
- **Containers (`rounded-lg`, `8px`):** Standard cards, data tables, form panels, callout boxes.
- **Overlays (`rounded-xl`, `12px`):** Modals and floating toasts only.
- **Pills (`rounded-full`):** Live state badges (`ready`, `confirmed`, `pending`) only.

## Components

- Shared brand mark: clean typographic `BrandMark` wordmark representing WellPassage.
- All `ui/*` primitives (`Button`, `Card`, `Input`, `Select`, `Badge`, `Tabs`, `Dialog`, `Drawer`, `Stepper`, `DataTable`, `EmptyState`, `Skeleton`) consume semantic CSS variable tokens exclusively so zero Tailwind `slate-*` or `emerald-*` defaults leak across pages.

## Do's and Don'ts

- **Do** import shared `BrandMark`, `PublicLayout`, `DashboardLayout`, and `components/ui/*` verbatim across every phase.
- **Do** support English (Latin), Hindi (Devanagari), and Punjabi (Gurmukhi) glyphs across both display and body stacks.
- **Don't change:** Deep clinical teal brand direction (`#0F6A62`), accessible multi-script font stacks, light/dark toggle support, or high-contrast `focus-visible` outlines.
- **Don't use:** `Inter`, `Space Grotesk`, purple/indigo gradients, glassmorphic `backdrop-blur` cards/bars, emerald fallback (`emerald-*`), cream `#F4F1EA` + terracotta `#D97757` (SD1), Tailwind `slate-950` dark grounds (SD9), Sparkles glyphs beside AI (I3), or uniform `rounded-2xl shadow-lg` card wrappers (K2).
- **Don't nest:** Do not place bordered cards inside bordered cards; flatten nested blocks with hairline dividers (`divide-y divide-line`) and typographic spacing. Never place decorative eyebrow kickers above display headings.

## Motion, Browser Surfaces & Mobile Native

- **Easing Curves (GPU-only `transform` / `opacity`):** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for entrances and control feedback (`<= 250ms`), `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` for movement, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for side drawers (`<= 280ms`). Never use `transition: all`, `scale(0)`, or `ease-in` on UI controls; keep `:active` press scale at `0.985` on buttons. Both `@media (prefers-reduced-motion: reduce)` and `.low-bandwidth` suppress non-essential motion immediately.
- **Browser Surfaces & Contrast:** Input/textarea placeholders maintain `>= 4.5:1` contrast against surface backgrounds (`--color-placeholder`). Text selection, caret color, underline offset, tabular numerals (`tabular-nums`), `text-wrap: balance` on headings, and `text-wrap: pretty` on body paragraphs apply system-wide.
- **Mobile Native:** `future.hoverOnlyWhenSupported: true` prevents sticky hover states on touchscreens; `-webkit-tap-highlight-color: transparent`, `overscroll-behavior-y: none`, `100dvh` shell sizing, `viewport-fit=cover`, safe-area bottom nav padding, and concise mobile bottom-nav labels (`>= 12px`, non-truncated) prevent clipped labels on `390px` screens.
