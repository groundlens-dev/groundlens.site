# GroundLens interface guidelines

Use the same identity across three contexts. The website explains a decision with an invoice. Playground lets a developer edit one answer. Assessment lets an analyst work through a dataset. Keep both tools visible as separate actions. Use the violet primary button for the next step and outlined buttons for alternatives.

## Visual language

- Use `tokens.ts` for colors. Astro injects the variables through Head. React consumes the same values through `theme.ts`. Reserve red, amber and green for findings. Always pair color with a text label.
- Set Geist for interface text and Geist Mono for evidence, commands and technical labels. Headlines use tight spacing and 650 weight. Use 14–16 px for working text, up to 20 px for introductory copy.
- Work in 8 px increments. Use 8 px control corners, 12 px panels and subtle dividing lines. Prefer a single surface for related results.
- Marketing pages use a centered 1,200 px layout. Playground uses a compact pair of editors. Assessment uses a sidebar and a flexible workspace. On narrow screens the sidebar becomes a horizontally scrollable navigation strip. Stack the two editors and contain scrolling inside tables.
- Keep marketing pages static. Use React and MUI Core for interactive controls. Use the HTML print view for PDFs and preserve the original engine output for signed logs.

## Content

Write in English. Lead with the decision the reader needs to make. Keep limitations beside the result. Support means at least one match, and accuracy requires independent labels. Label synthetic examples and identify benchmark versions. Keep input data out of share links, analytics and error messages.
