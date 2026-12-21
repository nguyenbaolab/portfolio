# portfolio

Personal portfolio of Viet Bao Nguyen. Static site deployed on Cloudflare.

The page keeps the pixel sample: an opening, one original creature, silk between stops, and one shared project card. Adding a project means adding another `section.project-wrap` with the same card markup, a `data-line`, and a perch.

## Preview

```bash
npx wrangler dev
```

Open the local URL Wrangler prints.

- Plain reading uses the "Plain reading" control. With JavaScript disabled, the page is already the reading view.
- `prefers-reduced-motion` keeps the same text, shows the path items at once, and skips the swing.
- The ding is synthesized in the browser and stays off until "Sound on".

Copy comes from the public GitHub profile README and the earlier portfolio pages. Project links point only to public repositories.

## Assets

The creature, silk, ledges, and stars are drawn in code. Atkinson Hyperlegible is self-hosted under the SIL Open Font License. See `public/licenses/ATTRIBUTION.md`.
