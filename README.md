# portfolio

Personal portfolio of Viet Bao Nguyen. Static site deployed on Cloudflare.

This branch is a pixel sample for review: an opening screen, one original creature, one silk swing, and one project card. The card markup is the shared template. Adding another project means adding another article with the same structure. The rest of the page is not built yet.

## Preview

```bash
npx wrangler dev
```

Open the local URL Wrangler prints.

- Plain reading uses the "Plain reading" control. With JavaScript disabled, the page is already the reading view.
- `prefers-reduced-motion` keeps the same text and skips the swing.
- The ding is synthesized in the browser and stays off until "Sound on".

Copy comes from the public GitHub profile README. Only that public project repo is linked.

## Assets

The creature, silk, ledges, and stars are drawn in code. Atkinson Hyperlegible is self-hosted under the SIL Open Font License. See `public/licenses/ATTRIBUTION.md`.
