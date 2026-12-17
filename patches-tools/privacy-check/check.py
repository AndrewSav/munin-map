# Fork tooling: keeps private names out of the public repo. Run from git hooks (install.sh next to
# this file): pre-commit checks the staged lines, commit-msg the message, pre-push every commit about
# to leave. A line that adds a private term stops the commit or the push, naming file, line and term.
#
# The terms are kept out of the repo, in patches-tools/local-test/data/ (gitignored):
#   privacy-terms.txt       written by hand: one term a line, "re:<regex>" for a pattern, "#" comments;
#                           a term with "@<path prefix>" after it is allowed under that prefix
#                           (several: "term @docs/ @README.md")
#   privacy-terms.auto.txt  made here: the players on the local map (all of them, with the owners of
#                           beds and tombstones), the names players gave things there (bases, portals,
#                           map pins, signs) and the values in local-test/settings.psd1, the last two
#                           less any word upstream's code already uses (game names). Refreshed when
#                           the local map answers, adding to the names seen before: the local map
#                           may be running another world for a while (the fully generated one has
#                           no portals or bases), and a name once seen stays private. A name that is
#                           also a word in code (a player called Mono) gets its " @<path>" here by hand.
#
#   python check.py staged | msg <file> | push      (push: the hook's stdin)
#   python check.py terms                           (list the terms in force)
import json, os, re, subprocess, sys, urllib.request

ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
DATA = os.path.join(ROOT, 'patches-tools', 'local-test', 'data')
MANUAL = os.path.join(DATA, 'privacy-terms.txt')
AUTO = os.path.join(DATA, 'privacy-terms.auto.txt')
SETTINGS = os.path.join(ROOT, 'patches-tools', 'local-test', 'settings.psd1')
MAP = 'http://127.0.0.1:3000/data/'
USER_SETS = {'portals', 'tablepins', 'signs', 'bases'}


def git(*a, inp=None):
    return subprocess.run(['git', *a], capture_output=True, text=True, encoding='utf-8', errors='replace', input=inp, cwd=ROOT).stdout


def fetch(name):
    with urllib.request.urlopen(MAP + name, timeout=2) as r:
        return json.loads(r.read().decode('utf-8'))


def upstream_has(term, tag):
    # a word upstream's code already uses is a game name, not something a player made up
    return subprocess.run(['git', 'grep', '-q', '-i', '-w', '-F', '-e', term, tag, '--', '.'], cwd=ROOT).returncode == 0


def refresh_auto():
    names, people = set(), set()   # people: kept even where upstream uses the word too
    try:
        markers = fetch('markers.json')
        stats = fetch('stats.json')
    except Exception:
        markers = None
    if markers:
        for p in stats.get('players', []):
            if p.get('name'): people.add(p['name'])
        try:
            for p in fetch('claimable.json'):
                if p.get('name'): people.add(p['name'])
        except Exception:
            pass
        for s in markers.get('sets', []):
            for m in s.get('markers', []):
                lab = str(m.get('label') or '')
                if s.get('id') in USER_SETS and lab: names.add(lab)
                for k in ('builtBy', 'owner', 'renamedBy', 'author'):
                    if isinstance(m.get(k), str) and m[k]: people.add(m[k])
                mo = re.match(r"^(.+)'s (bed|tombstone)$", lab)
                if mo: people.add(mo.group(1))
    if os.path.isfile(SETTINGS):
        for v in re.findall(r"=\s*'([^']{4,})'", open(SETTINGS, encoding='utf-8', errors='replace').read()):
            names.add(v)
            names.update(x for x in re.split(r'[\\/]', v) if len(x) >= 4)
    if not names and not people:
        return
    tag = git('describe', '--tags', '--abbrev=0', 'upstream/main').strip() or 'HEAD'
    keep = {n.strip() for n in names if len(n.strip()) >= 3 and not upstream_has(n.strip(), tag)}
    keep |= {n.strip() for n in people if len(n.strip()) >= 3}
    if os.path.isfile(AUTO):   # names seen before stay, with any " @<path>" added to them by hand
        old = {l.split(' @')[0].strip(): l.strip() for l in open(AUTO, encoding='utf-8') if l.strip() and not l.lstrip().startswith('#')}
        keep = {n for n in keep if n not in old} | set(old.values())
    keep = sorted(keep)
    os.makedirs(DATA, exist_ok=True)
    with open(AUTO, 'w', encoding='utf-8') as f:
        f.write('# made by patches-tools/privacy-check/check.py from the local map and settings; do not edit\n')
        f.write('\n'.join(keep) + '\n')


def load():
    terms = []   # (label, regex, allowed path prefixes or None)
    for path, flags in ((MANUAL, re.I), (AUTO, 0)):   # (names made up by players: matched as written)
        if not os.path.isfile(path): continue
        for line in open(path, encoding='utf-8'):
            line = line.rstrip('\n')
            if not line.strip() or line.lstrip().startswith('#'): continue
            allow = None
            if ' @' in line: line, *allow = line.split(' @'); allow = tuple(a.strip() for a in allow)
            if line.startswith('re:'):
                rx = re.compile(line[3:], flags)
            else:
                t = re.escape(line.strip())
                rx = re.compile(r'(?<![\w])' + t + r'(?![\w])', flags)
            terms.append((line.strip(), rx, allow))
    return terms


def scan(lines, terms):
    # lines: (where, path, text)
    bad = []
    for where, path, text in lines:
        for label, rx, allow in terms:
            if allow and path and path.startswith(allow): continue
            if rx.search(text): bad.append((where, label, text.strip()[:160]))
    return bad


def added(diff):
    out, path, n = [], None, 0
    for l in diff.splitlines():
        if l.startswith('+++ '): path = l[6:].rstrip('\t') if l.startswith('+++ b/') else None; continue
        if l.startswith('@@'):
            m = re.search(r'\+(\d+)', l); n = int(m.group(1)) if m else 0; continue
        if l.startswith('+'):
            if path: out.append((f'{path}:{n}', path, l[1:]))
            n += 1
        elif not l.startswith('-'): n += 1
    return out


def report(bad, what):
    if not bad: return 0
    print(f'privacy check: {what} adds private names (patches-tools/privacy-check):', file=sys.stderr)
    for where, label, text in bad: print(f'  {where}: "{label}" in: {text}', file=sys.stderr)
    print('Reword or remove them. (Terms: patches-tools/local-test/data/privacy-terms*.txt)', file=sys.stderr)
    return 1


def main():
    for f in (sys.stdout, sys.stderr):
        try: f.reconfigure(encoding='utf-8', errors='replace')
        except Exception: pass
    mode = sys.argv[1] if len(sys.argv) > 1 else 'staged'
    refresh_auto()
    terms = load()
    if mode == 'terms':
        for label, _, allow in terms: print(label + (f'  (allowed under {", ".join(allow)})' if allow else ''))
        return 0
    if not terms: return 0
    if mode == 'staged':
        return report(scan(added(git('diff', '--cached', '-U0', '--no-color', '--no-ext-diff')), terms), 'the commit')
    if mode == 'msg':
        text = open(sys.argv[2], encoding='utf-8', errors='replace').read()
        lines = [('message', None, l) for l in text.splitlines() if not l.startswith('#')]
        return report(scan(lines, terms), 'the commit message')
    if mode == 'push':
        bad = []
        for line in sys.stdin.read().splitlines():
            parts = line.split()
            if len(parts) < 4 or set(parts[1]) == {'0'}: continue
            local, remote = parts[1], parts[3]
            rng = [local, '--not', '--remotes'] if set(remote) == {'0'} else [f'{remote}..{local}']
            for c in git('rev-list', *rng).split():
                short = c[:8]
                bad += [(f'{short} {w}', l, t) for w, l, t in scan(added(git('show', '--format=', '-U0', '--no-color', '--no-ext-diff', c)), terms)]
                bad += [(f'{short} message', l, t) for w, l, t in scan([('m', None, x) for x in git('log', '-1', '--format=%B', c).splitlines()], terms)]
        return report(bad, 'the push')
    return 0


sys.exit(main())
