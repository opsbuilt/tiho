# Tiho brand guide

## Essence
- Name: **tiho** (Slovene for "quietly"). Wordmark always lowercase.
- Tagline: "Quiet tools. Your files stay with you."
- Personality: calm, trustworthy, warm, quietly clever.

## Logo
- Symbol: a house outline (rounded corners, stroke) with a small document with a folded corner inside. Meaning: your file, kept safe with you.
- Wordmark: "tiho", Bricolage Grotesque 700, tight letter-spacing.
- Versions (SVG): primary lockup (icon + wordmark) · reversed for dark backgrounds · app icon (white house on a Hearth rounded square) · favicon (icon only). PWA icons are generated from the app icon.

## Colours
| Token | Hex | Use |
|---|---|---|
| Hearth | #B4472F | Primary: buttons, links, text accents |
| Hearth Light | #C8553D | Logo fill and large shapes only. Never small text |
| Night | #1F2A36 | Body text; background in dark theme |
| Linen | #F7F3EE | Page background |
| White | #FFFFFF | Cards |
| Sage | #7FA37A | Illustration only. Never text |
| Success | #2E7D4F | Success states |
| Error | #B3261E | Error states |
| Muted text | #5A6573 | Secondary text |
| Border | #E4DDD3 | Borders, dividers |
| Dark accent | #E07A62 | Accent in dark theme (Night background, Linen text) |

All colours live as CSS variables (design tokens). Use the tokens, never raw hex values in components.

## Type
- Bricolage Grotesque (headings, 500/700) and Inter (UI, 400/500/600). Both self-hosted. No Google Fonts CDN.
- Scale: H1 52 / 1.05 · H2 28 / 1.2 · body 16–18 / 1.55 · labels 12 px uppercase.

## Shapes
- Cards: radius 24 px. Inner elements: 14–18 px. Pills: fully rounded.
- No gradients. No emoji in UI. Subtle shadows only.

## Signature element
A green pill "Stays on your device" with a small house icon, on every tool page.

## Voice
- Plain words, short sentences, verbs first.
- Prove privacy, don't shout it.
- Say: "Done. Your PDF is 62% smaller."
- Avoid: hype, jargon, "Oops!", exclamation marks.
- Errors say what to do next.

## Tool page layout
- Header: logo, search with a Ctrl K hint, language switcher EN · SL · PL.
- Left: privacy pill, tool title, one-line description, dashed Hearth Light drop zone with a "Choose files" button.
- Right: related tools, plus a dark "How do I know?" box explaining how to check in the browser's Network tab that nothing is uploaded.

## Implementation
- Tokens: `src/styles/tokens.css`. Semantic names (`--color-primary`, `--color-text-muted`, `--radius-card` …) switch values in dark theme; components use only these.
- Dark theme adjustments (AA-checked): surface #283545, borders #3A4859, success #7CC79A on #1F3A2C, error #F2918A on #3D2325, verify box #141C25.
- Light success background is #EEF6F0 (not #E6F2EA) so Success text passes 4.5:1.
- Logo files: `public/brand/` (tiho-logo, tiho-logo-reversed, tiho-icon, tiho-app-icon, tiho-app-icon-maskable). PNG icons: `public/icons/`. Regenerate with `npm run icons`.
