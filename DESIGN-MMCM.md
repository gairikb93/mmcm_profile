# MMCM corporate profile site: design notes

Source of truth for tokens is the project DESIGN.md (Instrument Sans, black base, cream text, copper border, forest text). This file records how the site applies it and every extension.

## Concept
**The closed loop, certified.** The copper ring from the MMCM mark drives the page: it draws on load, turns on the one GSAP clock (idle motion), and speeds with scroll. The signature moment is "One vehicle. Four streams of value": a pinned scroll that fills a vehicle silhouette with the four value streams of one scrapped ELV (CD, carbon, components, bulk material) while the combined figure counts up.
Motion verb: *settle into register*. Expo-out, reveals mask up from a baseline.

## Tokens (all in css/styles.css :root)
| DESIGN.md token | Value | Use |
|---|---|---|
| color.surface.base | #000000 | page ground |
| color.text.primary | #f5f2ec | text on dark, paper sections' ground |
| color.text.secondary | #1e3a34 | text on paper; forest section ground |
| color.border.strong | #d9a36a | the one accent: lines, key numbers, CTA |
| color.text.inverse | #5c6664 | secondary text on paper (AA 5.2:1) |
| color.surface.raised | #ffffff | partner logo tiles |
| font.family.primary | Instrument Sans (self-hosted) | everything |
| radius.xs | 4px | the only radius |
| motion.duration.* | 300/600/700/1400ms | UI transitions |

## Extensions (not in DESIGN.md, derived from it)
- `--color-accent-on-paper #8a5a26`: copper darkened for AA on cream (copper #d9a36a is 2:1 on cream).
- `--color-forest-lift #2f5a50`, `--color-text-dim rgba(245,242,236,.74)`, `--color-line`.
- Display sizes 4xl, 5xl, hero (DESIGN.md stops at 45px; a leadership page needs a display tier). 2xs = 14px for UI labels.
- Body is 22px on desktop, fluid down to 18px on phones.

## Components and states
Button (`.btn`): default, hover (copper fill rises), focus-visible (3px copper ring + dark halo), active (scale .98), disabled (`aria-disabled`), loading (`aria-busy`, arrow spins). Nav link: default, hover (text roll), current (`aria-current`), focus-visible. Platform panel (`button[aria-expanded]`): hover/focus/click expand; keyboard Enter/Space; stacked on touch. Tabs: arrow keys, Home, End. No form fields are shipped; the CTA is a mailto link, so there is no error state to design.

## Accessibility
WCAG 2.2 AA target. Lighthouse accessibility 100 (mobile). Skip link, landmarks, one h1, visible focus, reduced motion disables Lenis, loader, scrub, marquee and reveals, with all content visible.

## Palette v2 (supersedes the copper/cream table above)
| Role | Value |
|---|---|
| Accent / highlight | #007AFF (text on white uses darker #0062D6 for AA) |
| Green (decode, platform panel, glow) | #007C2E (white text only; accent becomes white on it) |
| Black ground | #0A0A0A (brief said "#0ADADA (for blacks)", read as a typo for #0A0A0A; #0ADADA is kept as a small live-state highlight and chart colour) |
| White | #FFFFFF (text on dark; ground of light sections) |
