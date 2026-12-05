# Audio provenance

## Notes from the Underground

- Recording: *Notes From The Underground (version 2)*
- Reader: Bob Neufeld
- Translator: Constance Garnett
- Catalog: https://librivox.org/notes-from-the-underground-version-2-by-fyodor-dostoyevsky
- Archive item: https://archive.org/details/notesfromunderground_bn_librivox
- YouTube reference used to identify the matching recording: https://www.youtube.com/watch?v=8a8xw4YO6AA
- Status: LibriVox public-domain recording in the United States

`underground.mp4` concatenates the six LibriVox source sections and transcodes them to mono Opus at 20 kbit/s in an MP4 container. No audio or video owned by the YouTube channel is redistributed.

`underground.timeline.json` contains sentence indices and timing facts only. It is generated from the matching English automatic-caption track:

```sh
yt-dlp --skip-download --write-auto-subs --sub-langs en-orig --sub-format vtt \
  -o '/tmp/underground.%(ext)s' 'https://www.youtube.com/watch?v=8a8xw4YO6AA'
python3 scripts/build_audio_timeline.py \
  /tmp/underground.en-orig.vtt public/audio/underground.timeline.json
```

## Crime and Punishment

- Recording: *Crime and Punishment*
- Readers: LibriVox Volunteers
- Translator: Constance Garnett
- Catalog: https://librivox.org/crime-and-punishment-by-fyodor-dostoyevsky/
- Archive item: https://archive.org/details/crime_and_punishment_0902_librivox
- Status: LibriVox public-domain recording in the United States

The 40 source sections map to the novel's chapters; the final section contains both Epilogue chapters. Files in `crime/` transcode each source section to mono Opus at 20 kbit/s in an MP4 container. `crime.timeline.json` contains sentence indices, track numbers, timing facts, and text-match scores only.

## The Brothers Karamazov

- Recording: *The Brothers Karamazov*
- Readers: LibriVox Volunteers
- Translator: Constance Garnett
- Catalog: https://librivox.org/the-brothers-karamazov-by-fyodor-dostoyevsky/
- Archive item: https://archive.org/details/brothers_karamazov_1002_librivox
- Status: LibriVox public-domain recording in the United States

The 96 source sections map one-to-one to the novel's 96 chapters. Files in `brothers/` transcode each source section to mono Opus at 20 kbit/s in an MP4 container. `brothers.timeline.json` contains sentence indices, track numbers, timing facts, and text-match scores only.

Both novel timelines are generated with `scripts/build_librivox_audio.py`. The script uses local Whisper word timestamps as alignment anchors against the exact Markdown edition, caches the unpublished transcript locally, and publishes no transcript text.

## 罪与罚 · Chinese edition

The site owner supplied the 23 recordings labeled “【读书】罪与罚 (共41章) 汝龙译” and confirmed permission to publish them on this site. They follow Ru Long’s translation across all 41 chapters. Track filenames in `crime-zh/` identify the first and last chapters in the supplied recording. The original recordings are downmixed to mono at 24 kHz and filtered for low-frequency rumble and steady background noise, then encoded with variable-bitrate Opus at a target of 20 kbit/s. The encoder uses CELT-only mode and 20 ms frames. WebM stores the seek index at the front and groups audio into four-second clusters. Each track preserves the timing and pauses of the supplied recording.

The timeline in `crime-zh.timeline.json` uses character timestamps from the local sherpa-onnx Chinese Zipformer CTC model (2025-07-16), aligned to the Chinese reader text with `scripts/align_chinese_audio.py`. Only matched passages receive interactive cues. The cast list and endnotes have no corresponding recordings.
