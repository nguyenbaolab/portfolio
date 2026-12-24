# portfolio

Personal portfolio of Viet Bao Nguyen. Static site deployed on Cloudflare.

The page keeps the pixel sample: an opening, one original creature, and silk between stops. Each project is a two-sided row: text on one side, a media frame on the other, with the sides swapping from row to row. The thread and creature travel in the middle and stay off the copy and the frame. On a narrow screen the row stacks. In a window up to 900px wide or under 600px tall the creature walks its own lane along the bottom and its box sits above it. Study is a stitch you can pull, each award has its own box, and contact is the last ledge.

## Preview

```bash
npx wrangler dev
```

Open the local URL Wrangler prints.

- Plain reading uses the "Plain reading" control. With JavaScript disabled, the page is already the reading view.
- `prefers-reduced-motion` keeps the same text, shows the study line at once, and skips the swing.
- Sound stays off until "Sound on".
- The speech box opens only while the creature is talking with sound on. The one exception: with sound off, clicking or tapping the creature shows its line as text. In a larger window the creature and the box float in clear space: neither covers text, pictures or controls, so the box can sit a little away from the creature. While gliding across the page the creature passes behind it. If there is no clear spot at all, the creature and its box are both hidden until there is one.
- While it talks, the creature raises one arm at what it is talking about: the project card, the award, the study or contact text. For small talk it points at its own box. If its ledge is off screen, it climbs into view until it has finished.
- Scrolling by hand never starts speech. With sound on, a short beep marks a new project or the awards.
- Previous and Next sit in the header, and in the tour bar during Follow the thread. The creature swings to that ledge and, with sound on, says what is there.
- Follow the thread starts at the first project and walks on through study, both awards, and contact, waiting until each line is finished. With sound off it walks at reading pace and the box stays shut. Scrolling does not stop it: once the page rests, it reads whatever you scrolled to and carries on from there. Only Pause and Stop halt it.
- Click or tap the creature to hear about the section in the middle of the screen. Right after Previous or Next it speaks about the item you stepped to. During a running tour with sound on it only hops, so the tour voice is not talked over.
- If that project line is still open and the reader scrolls by hand to another project, the box, the voice, and the pointing arm switch to the section now in the middle of the screen. Previous and Next keep the line they just started, even while the page is still travelling.
- Study sits on the left, the awards on the right, and contact in the middle. Each ledge stands beside its own card: Education on the left with the ledge just to its right, Awards on the right with the ledge just to its left, and Contact in the middle with the ledge on the left of the card.
- Both award boxes start open. Only a click on a box title closes or reopens it; scrolling and Follow the thread leave them as they are. Plain reading, print, and the no-JavaScript view show everything.
- With a mouse you can pull the creature around; the silk draws it back. Spin it, or shake it quickly from side to side, and it gets dizzy, then shakes itself off, each with a soft sound when sound is on. On a touch screen a swipe over it or over its box scrolls the page as usual.

## Add a project clip or demo

Each project section has a `figure.media-frame` with one field:

```html
<figure class="media-frame" data-media="">
```

Leave `data-media` empty to keep the Coming soon frame. To show media later, set that one attribute:

- a video file in `public/`, for example `data-media="media/jarvis-compass.webm"`
- an image file, for example `data-media="media/muisti.webp"`
- a real public demo URL in that same attribute

Do not invent a demo URL. Add a link only when a real public demo exists.

To add another project, copy a `section.project-wrap`, give it a unique id, fill `data-tour` and `data-audio`, and add the matching audio files if the creature should speak it.

## Assets

The creature, silk, ledges, and stars are drawn in code. Atkinson Hyperlegible is self-hosted under the SIL Open Font License. Tour speech and the two hello lines were generated locally with Kokoro-82M (voice `af_heart`, raised 3 semitones). The beep and the dizzy and shake sounds are original. See `public/licenses/ATTRIBUTION.md`.

Copy comes from the public GitHub profile README and the earlier portfolio pages. Project links point only to public repositories.
