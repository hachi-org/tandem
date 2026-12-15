#!/bin/bash
# Build the UAT preview and the demo from this branch's index.html. Run from anywhere, then commit both.
#  - preview/index.html: /tandem/preview/ against the test board data/uat-board.json (in the tasks repo), with a Feedback button
#  - demo/index.html: /tandem/demo/ with the made-up Hachi board demo/board.json built in; nothing is read or saved
#  - demo-ja/index.html: /tandem/demo-ja/, the same demo all in Japanese (demo-ja/board.json, app text in Japanese)
#  - demo/ and demo-ja/ are just you (Personal and Hachi tabs); demo/team/ and demo-ja/team/ add Aki, a teammate
set -euo pipefail
cd "$(dirname "$0")/.."
cp index.html preview/index.html
python3 - <<'PY'
import json, datetime, os
html = open('index.html', encoding='utf-8').read()
i = html.index('\n<script>\n')
OWNER = 'lucasmasuno'
def solo(board):
    # just you: no teammate, so no questions asked for someone else
    b = json.loads(json.dumps(board))
    b['tasks'] = {k: t for k, t in b['tasks'].items() if not (t.get('ask') or {}).get('for') or OWNER in t['ask']['for']}
    b['notes'] = {k: n for k, n in b['notes'].items() if n.get('who', OWNER) == OWNER}
    b['meta']['people'] = {OWNER: b['meta']['people'][OWNER]}
    return b
for d, lang in (('demo', 'en'), ('demo-ja', 'ja')):
    board = json.load(open(f'{d}/board.json', encoding='utf-8'))
    built = board.get('builtAt') or datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    for out, team, root in ((f'{d}/index.html', False, '../'), (f'{d}/team/index.html', True, '../../')):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        demo = {'builtAt': built, 'lang': lang, 'team': team, 'root': root, 'board': board if team else solo(board)}
        blob = json.dumps(demo, ensure_ascii=False).replace('</', '<\\/')
        open(out, 'w', encoding='utf-8').write(html[:i] + f'\n<script>window.TANDEM_DEMO={blob};</script>' + html[i:])
PY
echo "preview/, demo/ and demo-ja/ (each with team/) built from $(git rev-parse --short HEAD)$(git diff --quiet index.html || echo '+changes')"
