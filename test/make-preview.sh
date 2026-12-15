#!/bin/bash
# Build the UAT preview and the demo from this branch's index.html. Run from anywhere, then commit both.
#  - preview/index.html: /tandem/preview/ against the test board data/uat-board.json (in the tasks repo), with a Feedback button
#  - demo/index.html: /tandem/demo/ with the made-up Hachi board demo/board.json built in; nothing is read or saved
set -euo pipefail
cd "$(dirname "$0")/.."
cp index.html preview/index.html
python3 - <<'PY'
import json, datetime
html = open('index.html', encoding='utf-8').read()
board = json.load(open('demo/board.json', encoding='utf-8'))
built = board.get('builtAt') or datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
blob = json.dumps({'builtAt': built, 'board': board}, ensure_ascii=False).replace('</', '<\\/')
i = html.index('\n<script>\n')
open('demo/index.html', 'w', encoding='utf-8').write(html[:i] + f'\n<script>window.TANDEM_DEMO={blob};</script>' + html[i:])
PY
echo "preview/ and demo/ built from $(git rev-parse --short HEAD)$(git diff --quiet index.html || echo '+changes')"
