# portfolio

Personal portfolio of Viet Bao Nguyen. Static site deployed on Cloudflare.

The page keeps the pixel sample: an opening, one original creature, and silk between stops. Each project is a two-sided row: text on one side, a media frame on the other, with the sides swapping from row to row. The thread and creature travel in the middle and stay off the copy and the frame. On a narrow screen the row stacks. Study is a stitch you can pull, awards are folded notes, and contact is the last ledge.

## Preview

```bash
npx wrangler dev
```

Open the local URL Wrangler prints.

- Plain reading uses the "Plain reading" control. With JavaScript disabled, the page is already the reading view.
- `prefers-reduced-motion` keeps the same text, shows the study line at once, and skips the swing.
- Sound stays off until "Sound on". Manual scrolling then plays a short beep with the creature line. Follow the thread reads a longer English line from files in `public/audio/`.
- Follow the thread walks the projects in order, waits until each line is finished, and pauses if you scroll yourself. Pause, Resume, and Stop sit in the bar at the bottom.

## Add a project clip or demo

Each project section has a `figure.media-frame` with one field:

```html
<figure class="media-frame" data-media="">
```

Leave `data-media` empty to keep the Coming soon frame. To show media later, set that one attribute:

- a video file in `public/`, for example `data-media="media/jarvis-compass.webm"`
- an image file, for example `data-media="media/jarvis-compass.webp"`
- a real public demo URL in that same attribute

Do not invent a demo URL. Add a link only when a real public demo exists.

To add another project, copy a `section.project-wrap`, give it a unique id, fill `data-travel`, `data-land`, `data-tour`, and `data-audio`, and add the matching audio files if the tour should speak it.

## Assets

The creature, silk, ledges, and stars are drawn in code. Atkinson Hyperlegible is self-hosted under the SIL Open Font License. Tour speech was generated locally with Piper and the LJ Speech voice. The beep is original. See `public/licenses/ATTRIBUTION.md`.

Copy comes from the public GitHub profile README and the earlier portfolio pages. Project links point only to public repositories.
