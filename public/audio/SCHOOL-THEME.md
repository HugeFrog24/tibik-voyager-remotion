# User-supplied school soundtrack

`school-theme.mp3` was copied unchanged from the user's supplied local file.
SHA-256: `40d8f57839367cd0574778dd2174433cfbe2bb473af7340240bbf624dcab860a`.
No music was downloaded or reconstructed.

Both main school timelines use this as their sole audible source. Former
ambience, scheduled bells and hand-drum recordings remain in the project, muted
in the main film. Standalone inspection playback retains its existing defaults.
`src/schoolThemeAudio.ts` is shared by Studio playback and the chunk exporter.

## Preferred consolidated upload

`HalleSchoolMovieFull` uses the original recording continuously from 0 to 87 s,
at gain 0.5, with a 0.05 s entry ramp and a 2 s fade only at the final outro.
There is no audio restart, phrase splice, reverb tail or fade at the 34 s act
boundary. Its two underlying timeline components disable their own audio while
the full film's single music track plays. The legacy recordings remain available
in the project. This supersedes the inter-part transition plan for the preferred
single upload; the prepared cues below remain available to the separate versions.

## Separate-version cues

The approved inter-part design ends Part 1 with a short reverb release and
starts Part 2 on a separate section pickup. `school-theme-part1.wav` uses source
0–33.20 s followed by a 0.80 s release. `school-theme-part2.wav` starts at source
51.58 s and ends its dry recording at 103.22 s, leaving a 1.36 s final release.
The latter entry includes the pickup before the stronger attack around 51.84 s.
These markers were selected using onset and chroma-change measurements; an
automatic structural estimate does not establish a listener's preferred phrase
boundary. Transition previews are supplied for audition.

Both prepared stereo WAVs are exactly 34/53 s at 48 kHz. Source gain 0.5, a 12 ms
entry ramp and a 25 ms dry ending ramp are baked in. A send from the last
0.38/0.48 s feeds a deterministic diffuse stereo impulse response, band-limited
to 180–6500 Hz. The wet signal decays after the direct recording ends, with no
second full music excerpt crossfading underneath it. Part 1's RT60 is 0.85 s;
Part 2's is 1.25 s. Main playback uses unity gain and applies no additional fades.

Run `npm run audio:school-theme` to reproduce the WAVs and
`school-theme-edits.json` provenance/filter manifest using FFmpeg's `afir` filter.
The prepared files are committed, so a normal clone does not need to rebuild
them. The source hash is checked before rebuilding; cue markers are centralized
in `src/schoolThemeAudio.ts`. The release is an edit of the supplied recording.

The prepared cues target optional separate uploads; the consolidated version
above uses the uninterrupted original recording instead.

Remotion supports [frame-driven volume](https://www.remotion.dev/docs/audio/volume)
and [audio trimming](https://www.remotion.dev/docs/audio/trimming). A designed
reverb/riser can be prepared as an audio asset and placed on that frame timeline.
The prepared release uses documented [FFmpeg convolution](https://ffmpeg.org/ffmpeg-filters.html#afir).
General ending guidance: [natural reverb tails](https://www.premiumbeat.com/blog/add-natural-reverb-music-tracks/)
and [musical ending techniques](https://www.storyblocks.com/resources/tutorials/3-techniques-cutting-music-without-sudden-stop).

Chunk video is concatenated before one continuous audio mix is encoded, so
six-second render boundaries do not become separate audio starts. The exporter
compares silence against the selected source to distinguish authored rests from
new export gaps.
