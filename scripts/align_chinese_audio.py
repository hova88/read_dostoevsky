"""Align cached Chinese character timestamps to the reader and package chapter audio.

Input: CHAPTER.m4a or START-END.m4a and matching .asr.json files containing
[recognized character, time in seconds] pairs. The numerals run from 1 to 41.
Run with --preview to check a subset without passing the full-coverage gate.
Requires rapidfuzz, ffprobe, and ffmpeg.
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

from rapidfuzz.distance import Levenshtein

ROOT = Path(__file__).resolve().parents[1]
SENTENCES = re.compile(r'[^。！？…]+(?:[。！？…]+[”’」』】）]*)?|[。！？…]+[”’」』】）]*')


def read_sentences():
    markdown = (ROOT / 'books/crime_and_punishment_zh.md').read_text()
    rows = []
    chapter = 0
    for block in markdown.split('\n\n'):
        text = block.strip()
        if text.startswith('### '):
            chapter += 1
        if text == '## 注释':
            break
        if not text or text.startswith(('#', '*By ')):
            continue
        for sentence in SENTENCES.findall(text):
            rows.append((len(rows), chapter, sentence))
    return rows


def align_track(rows, transcript, *, track, duration):
    reference = []
    spans = []
    for index, _, sentence in rows:
        start = len(reference)
        reference.extend(c.lower() for c in re.sub(r'\[\d+\]', '', sentence) if c.isalnum())
        spans.append((index, start, len(reference)))
    heard = ''.join(c.lower() for c, _ in transcript)
    mapping = {}
    for tag, a, b, x, _ in Levenshtein.opcodes(''.join(reference), heard):
        if tag == 'equal':
            mapping.update((i, x + i - a) for i in range(a, b))
    coverage = len(mapping) / len(reference)
    if coverage < .65:
        raise ValueError(f'Check chapter range or edition: character match {coverage:.1%}')
    result = []
    for index, start, stop in spans:
        hits = [mapping[i] for i in range(start, stop) if i in mapping]
        score = len(hits) / max(1, stop - start)
        if not hits or score < .40:
            continue
        first, last = hits[0], hits[-1]
        begin = max(0, transcript[first][1] - .09)
        end = min(duration, transcript[last][1] + .26)
        if result:
            result[-1]['end'] = min(result[-1]['end'], round(begin, 3))
        if end > begin:
            result.append(dict(i=index, track=track, start=round(begin, 3), end=round(end, 3), score=round(score, 2)))
    return [r for r in result if r['start'] < r['end']], coverage


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('--preview', action='store_true')
    args = parser.parse_args()
    rows = read_sentences()
    sections = []
    for cache in args.input.glob('*.asr.json'):
        stem = cache.name.removesuffix('.asr.json')
        limits = list(map(int, stem.split('-')))
        sections.append((limits[0], limits[-1], stem, cache))
    chapters = [i for first, last, _, _ in sorted(sections) for i in range(first, last + 1)]
    if not chapters or chapters != sorted(set(chapters)) or (not args.preview and chapters != list(range(1, 42))):
        raise ValueError(f'Chapter coverage incomplete or overlapping: {chapters}')
    destination = ROOT / 'public/audio/crime-zh'
    destination.mkdir(exist_ok=True)
    tracks, timings = [], []
    for first, last, stem, cache in sorted(sections):
        source = args.input / (stem + '.m4a')
        media = destination / (stem + '.clean.webm')
        temporary = media.with_suffix('.tmp.webm')
        if not media.exists() or media.stat().st_mtime < source.stat().st_mtime:
            # At 24 kHz afftdn delays the signal by 600 samples. Pad and trim to keep cue times.
            filters = ('aformat=sample_rates=24000:channel_layouts=mono,highpass=f=60,'
                       'apad=pad_len=600,afftdn=nr=16:nf=-50:gs=6,atrim=start_sample=600,asetpts=PTS-STARTPTS')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-map', '0:a:0',
                            '-map_metadata', '-1', '-af', filters, '-c:a', 'libopus',
                            '-application', 'lowdelay', '-frame_duration', '20', '-vbr', 'on',
                            '-compression_level', '10', '-b:a', '20k', '-cluster_time_limit', '4000',
                            '-cues_to_front', '1', str(temporary)], check=True)
            temporary.replace(media)
        duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                         'format=duration', '-of', 'csv=p=0', str(media)]))
        subset = [r for r in rows if first <= r[1] <= last]
        matches, coverage = align_track(subset, json.loads(cache.read_text()), duration=duration, track=len(tracks))
        print(f'{stem}: {len(matches)}/{len(subset)} sentences, {coverage:.1%} matching characters', flush=True)
        tracks.append(dict(file=f'./audio/crime-zh/{media.name}', duration=duration))
        timings.extend(matches)
    out = destination.parent / 'crime-zh.timeline.json'
    out.write_text(json.dumps(dict(tracks=tracks, sentences=timings), separators=(',', ':')))


if __name__ == '__main__':
    main()
