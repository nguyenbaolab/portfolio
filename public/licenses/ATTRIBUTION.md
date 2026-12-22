# Attribution

## Creature, thread, ledges, and stars

Original pixel art drawn in code in `public/main.js` and `public/favicon.svg`.
No third-party sprite sheets, icon packs, or reference characters are used.

## Type

Atkinson Hyperlegible, copyright 2020 Braille Institute of America, Inc.
Licensed under the SIL Open Font License 1.1. The license text is
`public/fonts/OFL-atkinson.txt`.

Files:

- `public/fonts/atkinson-regular.woff2`
- `public/fonts/atkinson-bold.woff2`

The family name Atkinson Hyperlegible is a Reserved Font Name. These files are unmodified.

## Tour speech

The Follow the thread clips in `public/audio/tour-*.ogg` and `public/audio/tour-*.mp3`,
and the hello clips in `public/audio/greet-*.ogg` and `public/audio/greet-*.mp3`,
were generated on this machine with the Kokoro-82M v1.0 text-to-speech model,
run locally through `kokoro-onnx` 0.6.1 (MIT).

Voice: `af_heart`, raised 3 semitones (pitch and formants together, resampled with
ffmpeg), normal pace, loudness set to -18 LUFS.

The Kokoro-82M weights are licensed under Apache-2.0.
See https://huggingface.co/hexgrad/Kokoro-82M. The model files came from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0.
espeak-ng (GPL-3.0-or-later) turns the text into phonemes on the build machine.
Neither the model nor the tools are shipped with this site; only the generated
audio files are.

The spoken lines are the project descriptions already on this page, plus short
lines for the opening, study, the two awards, and contact, built from the text of
those sections, plus the two hello lines the creature says when it is clicked.

## Beep, dizzy, and shake

`public/audio/beep.ogg` and `public/audio/beep.mp3` are original two-tone beeps
synthesized for this site. `public/audio/dizzy.ogg` and `public/audio/dizzy.mp3`
(a falling, wobbling note) and `public/audio/shake.ogg` and
`public/audio/shake.mp3` (four short pips, one per swing of the creature's body)
are also original, synthesized from sine tones. None of them is speech, and none
is sampled from a third-party library.
