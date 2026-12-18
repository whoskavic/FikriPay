---
name: Royal Ledger
colors:
  surface: '#FFFFFF'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#434655'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#585f67'
  on-secondary: '#ffffff'
  secondary-container: '#dce3ec'
  on-secondary-container: '#5e656d'
  tertiary: '#943700'
  on-tertiary: '#ffffff'
  tertiary-container: '#bc4800'
  on-tertiary-container: '#ffede6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#dce3ec'
  secondary-fixed-dim: '#c0c7d0'
  on-secondary-fixed: '#151c23'
  on-secondary-fixed-variant: '#40484f'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb596'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#F8FAFC'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
  primary-hover: '#1D4ED8'
  text-primary: '#0F172A'
  border: '#E2E8F0'
  success: '#16A34A'
  warning: '#F59E0B'
  danger: '#DC2626'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system establishes a trustworthy, approachable, and efficient visual language for FikriPay, an Indonesian digital payment and multi-service bill payment marketplace. Designed for everyday consumers managing utility bills, university tuition, mobile credit, and data packages, the interface prioritizes clarity, speed, and financial confidence.

The aesthetic blends **Corporate / Modern** structure with **Clean Minimalism**. It avoids decorative clutter, heavy gradients, and glassmorphism in favor of crisp white surfaces, generous yet compact 8px-aligned spacing, thin structural borders, and a commanding Royal Blue brand presence. Every element is purposeful, supporting a desktop-first marketplace experience where users can scan balances, select services, and complete transactions with minimal friction.

## Colors

The palette is anchored in **Light Mode**, pairing a cool slate-tinted canvas (`#F8FAFC`) with pure white cards (`#FFFFFF`) to create immediate visual separation without heavy shadows.

- **Primary (`#2563EB`) & Primary Hover (`#1D4ED8`):** Royal Blue drives primary actions, active navigation states, active tab underlines, and the signature digital wallet card.
- **Secondary (`#EFF6FF`):** Soft Light Blue provides gentle, approachable backgrounds for promotional banners, active icon containers, and subtle hover states.
- **Neutrals (`#0F172A`, `#64748B`, `#E2E8F0`):** Deep Slate (`#0F172A`) ensures high-contrast legibility for headings and currency figures, while Muted Slate (`#64748B`) supports secondary labels, dates, and metadata. Cool Gray (`#E2E8F0`) defines crisp 1px borders and dividers.
- **Semantic Status:** Success (`#16A34A`) signals completed transactions ("Berhasil"), Warning (`#F59E0B`) indicates pending states, and Danger (`#DC2626`) highlights errors or failed payments.

## Typography

**Plus Jakarta Sans** serves as the sole typeface across the entire application, delivering a friendly, geometric, and contemporary Indonesian fintech aesthetic. Its open counters and balanced proportions ensure high legibility for both Indonesian prose and tabular currency figures.

- **Display & Headlines:** Bold (`700`) and SemiBold (`600`) weights with tight negative tracking (`-0.01em` to `-0.02em`) anchor wallet balances (`Rp 5.250.000`), promotional headlines, and section titles.
- **Body & Labels:** Regular (`400`) and SemiBold (`600`) weights at `14px` and `12px` provide clear hierarchy for form inputs, transaction histories, and status badges.
- **Tabular Numerals:** Apply `font-variant-numeric: tabular-nums` to all currency amounts, dates, and chart axis labels to maintain strict vertical alignment.

## Layout & Spacing

The layout uses a **Fixed-Max Fluid Grid** tailored for a desktop-first experience (`1440px` viewport) with a centered `1200px` maximum content width. All spacing adheres strictly to an **8px (`0.5rem`) rhythm**.

- **Grid Structure:** A 12-column grid with `24px` (`1.5rem`) gutters and `24px` outer container margins. Key sections use asymmetric splits—such as the 35% / 65% Welcome & Balance row and the 60% / 40% Transaction & Expense row—to balance primary financial data with supporting tools.
- **Component Rhythm:** Use `space-sm` (`8px`) for tight icon-to-label gaps, `space-md` (`16px`) for form field spacing and list item padding, and `space-lg` (`24px`) for card internal padding and vertical section separation.
- **Responsive Adaptation:** On tablet (`< 1024px`) and mobile (`< 640px`), multi-column splits stack vertically into single-column flows, while the 8-item service category row wraps cleanly into a 4x2 or 2x4 grid.

## Elevation & Depth

Visual hierarchy relies on **Low-Contrast Outlines** paired with **Subtle Ambient Shadows**. Rather than heavy drop shadows or stacked tonal blurs, surfaces are defined by crisp `1px solid #E2E8F0` borders against the `#F8FAFC` page background.

- **Cards & Containers:** Pure white (`#FFFFFF`) cards use a whisper-quiet ambient shadow (`0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02)`) to lift gently off the canvas.
- **Interactive Hover States:** Hovering over clickable cards or service tiles deepens the border slightly or introduces a soft `0 4px 12px rgba(37, 99, 235, 0.08)` shadow, providing tactile feedback without visual noise.
- **Header:** The top navigation bar sits flush at the top with a `1px solid #E2E8F0` bottom border.

## Shapes

The shape language is **Rounded (`2`)**, balancing approachable consumer friendliness with structured marketplace precision.

- **Cards & Banners:** Major containers (wallet card, promotional carousel, quick payment card, and transaction/expense panels) use `12px` to `16px` (`0.75rem` to `1rem`) border radii.
- **Inputs, Buttons & Icon Containers:** Form fields, primary buttons, and service category icon tiles use `8px` (`0.5rem`) to `12px` (`0.75rem`) radii.
- **Badges & Pills:** Status badges ("Berhasil") and carousel pagination indicators use full pill radii (`9999px`).

## Components

All components use consistent **outline icons** (`1.5px`–`2px` stroke) and clear interactive states.

- **Buttons:** Primary buttons use `#2563EB` fill, `#FFFFFF` text, `8px`–`10px` radius, `12px 20px` padding, and transition to `#1D4ED8` on hover. Secondary or ghost actions use `#EFF6FF` backgrounds or `#2563EB` text links.
- **Navigation Header:** Horizontal white bar with left-aligned FikriPay wordmark, centered text links (`Beranda` active in `#2563EB` with bottom indicator), and right-aligned theme toggle, `FP` avatar badge, user name, and dropdown chevron.
- **Wallet Card:** Solid `#2563EB` surface with `#FFFFFF` typography, subtle decorative geometric pattern, eye visibility toggle icon, and prominent `Rp 5.250.000` balance.
- **Service Category Tiles:** Eight evenly spaced buttons featuring a softly tinted rounded icon container (`#EFF6FF` or pastel service tint) paired with a `12px`–`14px` label below.
- **Tabs:** Horizontal tab bar with `#64748B` inactive labels and a `#2563EB` label + `2px` bottom underline for the active tab.
- **Input Fields & Dropdowns:** `44px`–`48px` height, `#FFFFFF` background, `1px solid #E2E8F0` border, `8px` radius, leading outline icon (e.g., smartphone), and `#2563EB` focus ring.
- **Transaction Rows & Badges:** Clean horizontal rows separated by `1px solid #E2E8F0` dividers, displaying a leading service icon, title, date, payment method, right-aligned amount, and a pill-shaped `#16A34A` (tinted background, dark green text) "Berhasil" badge.