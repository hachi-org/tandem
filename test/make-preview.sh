#!/bin/bash
# Build the UAT preview and the demo from this branch's index.html. Run from anywhere, then commit both.
# Usage: test/make-preview.sh [TASK_ID]   (the card preview feedback lands on; default: the Tandem Test project card)
#  - preview/index.html: /tandem/preview/ against the test board data/uat-board.json (in the tasks repo), with fb.js's
#    round feedback button; pins hand off to the signed-in app at /tandem/ and land on TASK_ID
#  - demo/index.html: /tandem/demo/ with the made-up Hachi board demo/board.json and one Result page (demo/RESULT.md) built in; nothing is read or saved
#  - demo-ja/index.html: /tandem/demo-ja/, the same demo all in Japanese (demo-ja/board.json, app text in Japanese)
#  - demo/ and demo-ja/ are just you (Personal and Hachi tabs); demo/team/ and demo-ja/team/ add Aki, a teammate
set -euo pipefail
cd "$(dirname "$0")/.."
TASK="${1:-t-1797671477140p}"
[[ "$TASK" =~ ^t-[A-Za-z0-9_-]+$ ]] || { echo "make-preview: bad task id $TASK" >&2; exit 2; }
grep -q '</body>' index.html || { echo "make-preview: no </body> in index.html" >&2; exit 1; }
TAG="<style>.preview #uatOpen{display:none}</style><script src=\"../fb.js\" data-task=\"$TASK\" data-app=\"../\" data-bottom=\"130px\" defer></script>"
awk -v tag="$TAG" '!done && /<\/body>/ { sub(/<\/body>/, tag "</body>"); done=1 } { print }' index.html > preview/index.html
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
    results = {'agent-costs': open(f'{d}/RESULT.md', encoding='utf-8').read()}
    built = board.get('builtAt') or datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    for out, team, root in ((f'{d}/index.html', False, '../'), (f'{d}/team/index.html', True, '../../')):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        demo = {'builtAt': built, 'lang': lang, 'team': team, 'root': root, 'results': results, 'board': board if team else solo(board)}
        blob = json.dumps(demo, ensure_ascii=False).replace('</', '<\\/')
        open(out, 'w', encoding='utf-8').write(html[:i] + f'\n<script>window.TANDEM_DEMO={blob};</script>' + html[i:])
PY
echo "preview/ (feedback to $TASK), demo/ and demo-ja/ (each with team/) built from $(git rev-parse --short HEAD)$(git diff --quiet index.html || echo '+changes')"
