"""Project the hand-annotated Ru Long scenes onto Garnett's different line breaks.

Run python3 scripts/align_crime_scenes.py after changing either manuscript.
The JSON array maps 1-based English source lines to Chinese source lines.
No DOM paragraph or narration timing is changed by this alignment.
"""
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NAMES = [
    ('Raskolnikov|Rodya|Rodion', '拉斯柯尔尼科夫|罗季昂|罗佳'),
    ('Sonia|Sofya', '索尼雅|索菲雅|索涅奇卡'), ('Dounia|Avdotya', '杜尼雅|杜涅奇卡|阿芙朵嘉'),
    ('Razumihin|Dmitri Prokofitch', '拉祖米欣|德米特利·普罗科菲伊奇'),
    ('Luzhin|Pyotr Petrovitch', '卢仁|彼得·彼得罗维奇'), ('Porfiry', '波尔菲利'),
    ('Svidrigailov|Arkady', '斯维德利盖洛夫|阿尔卡吉'), ('Marmeladov', '玛尔美拉朵夫'),
    ('Katerina', '卡捷莉娜'), ('Pulcheria', '普尔赫莉雅'), ('Nastasya', '娜斯达霞'),
    ('Alyona', '阿辽娜'), ('Lizaveta', '丽扎维达'), ('Lebeziatnikov', '列别齐亚特尼科夫'),
    ('Zametov', '扎麦托夫'), ('Zossimov', '左西莫夫'), ('Nikolay', '米科莱|尼古拉'),
    ('mother', '母亲|妈妈'), ('sister', '妹妹|姐姐'), ('father', '父亲|爸爸'),
    ('old woman', '老太婆'), ('rouble', '卢布'),
]


def chapters(path):
    groups = []
    for line, text in enumerate(path.read_text().splitlines(), 1):
        if text == '## 注释':
            break
        if text.startswith('### '):
            groups.append([])
        elif groups and text.strip() and not text.startswith('#'):
            groups[-1].append((line, text.strip()))
    return groups


def features(lines, zh):
    names = [re.compile(pair[zh], re.I) for pair in NAMES]
    result = []
    for _, text in lines:
        bits = sum(1 << i for i, pattern in enumerate(names) if pattern.search(text))
        result.append((len(text), text.startswith('“' if zh else '"'), bits,
                       text.count('？' if zh else '?'), text.count('！' if zh else '!')))
    return result


def align(english, chinese):
    """Monotone sequence alignment. Merge split lines, penalising merged dialogue turns."""
    en = features(english, False)
    zh = features(chinese, True)
    ratio = sum(a[0] for a in en) / sum(b[0] for b in zh)
    n, m = len(en), len(zh)
    costs = [[math.inf] * (m + 1) for _ in range(n + 1)]
    prev = {}
    costs[0][0] = 0
    for i in range(n):
        for j in range(m):
            base = costs[i][j]
            if not math.isfinite(base) or abs(i/n - j/m) > .26:
                continue
            for grow_en, limit in [(True, min(9, n-i)), (False, min(5, m-j))]:
                a, qa, na, ya, ea = en[i]
                b, qb, nb, yb, eb = zh[j]
                merge = 0
                for k in range(limit):
                    if k:
                        size, quote, bits, ask, bang = en[i+k] if grow_en else zh[j+k]
                        merge += 1.6 + 3.1 * quote
                        if grow_en:
                            a, na, ya, ea = a+size, na | bits, ya+ask, ea+bang
                        else:
                            b, nb, yb, eb = b+size, nb | bits, yb+ask, eb+bang
                    elif not grow_en:
                        continue
                    delta = (a - ratio*b) / (9 + .11*(a + ratio*b))
                    cost = base + merge + delta**2 + 3.8*(qa != qb) + 2*(na ^ nb).bit_count()
                    cost += min(3, 1.6*abs(ya-yb)) + min(2, .65*abs(ea-eb))
                    u, v = i+1+(k if grow_en else 0), j+1+(0 if grow_en else k)
                    if cost < costs[u][v]:
                        costs[u][v], prev[u,v] = cost, (i,j)
    while n or m:
        i, j = prev[n,m]
        yield english[i:n], chinese[j:m]
        n, m = i, j


def main():
    en = chapters(ROOT / 'books/crime_and_punishment.md')
    zh = chapters(ROOT / 'books/crime_and_punishment_zh.md')
    assert len(en) == len(zh) == 41
    rows = [0] * (en[-1][-1][0] + 1)
    for e, z in zip(en, zh):
        for source, target in align(e, z):
            for line, text in source:
                # Prefer a quoted paragraph when the translator combined turns.
                match = next((r for r, s in target if text.startswith('"') == s.startswith('“')), target[0][0])
                rows[line] = match
    # Verified turns where a translated paragraph combines narrative and dialogue.
    corrections = {
        63:149, 65:149, 69:159, 71:169, 248:379, 250:379, 251:379, 266:395, 518:759,
        522:767, 576:845, 591:865, 721:1075, 722:1077, 723:1079, 724:1079,
        834:1251, 884:1345, 895:1365, 940:1433, 947:1443, 1424:2209,
        1724:2703, 1763:2769, 2046:3209, 2047:3211, 2048:3211, 2057:3235,
        2103:3311, 2194:3469, 2300:3645, 2319:3679, 2502:3979, 2694:4293,
        2695:4295, 2696:4297, 2697:4303, 2708:4323, 3013:4819, 3014:4821,
        3269:5257, 3279:5277, 3306:5327, 3429:5513, 3551:5731, 3552:5733,
        3553:5733, 3554:5733, 3555:5735, 3556:5737, 3558:5739, 3559:5741,
        3560:5743, 3561:5745, 3562:5747, 3563:5749, 3699:5969, 3772:6059,
        3928:6279, 4229:6743, 4269:6805, 4270:6807, 4272:6813, 4274:6817,
        4345:6927, 4376:6963, 4425:7025, 4588:7271, 4589:7271, 4878:7691,
        4882:7697, 4886:7705, 4891:7719, 4895:7731, 5036:7961, 5071:8013,
        5073:8017, 5077:8027, 5200:8195,
    }
    for line, match in corrections.items():
        rows[line] = match
    dest = ROOT / 'src/scenes/english-lines.json'
    dest.write_text('[\n' + ',\n'.join('  ' + ','.join(map(str,rows[i:i+24])) for i in range(0,len(rows),24)) + '\n]\n')
    print('Mapped', sum(bool(i) for i in rows), 'English lines in', len(en), 'chapters')


if __name__ == '__main__':
    main()
