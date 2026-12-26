# School ambience sources

`school-opening-placeholder.wav` is the project's existing non-musical
ventilation/courtyard placeholder bed. Part 1 keeps this original file.

`school-afternoon-placeholder.wav` is a local edit of that material, extending
it to 60 seconds for the growing Part 2 timeline. It contains no added music or
new recording. A 250ms equal-power crossfade at seconds 33.75–34 joins the
original bed to 26.25 seconds of the same source beginning at second 1.
The first 33.75 seconds are sample-identical. Both sources are 48kHz stereo
24-bit PCM. The timeline/exporter apply their existing gain, bell ducking and
opening/ending fades separately.

Reproduce the afternoon edit from the repository root:

```sh
ffmpeg -i public/audio/school-opening-placeholder.wav -stream_loop -1 -i public/audio/school-opening-placeholder.wav -filter_complex "[1:a]atrim=start=1:duration=26.25,asetpts=PTS-STARTPTS[tail];[0:a][tail]acrossfade=d=0.25:c1=qsin:c2=qsin[out]" -map "[out]" -c:a pcm_s24le public/audio/school-afternoon-placeholder.wav
```

The 60-second source has no silent 10ms windows and a peak of 0.46692 before
timeline gain. These are sample-level checks, not a listening review.
