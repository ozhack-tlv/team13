# Rebuilds the import list of src/data/exercises/index.ts and flashcards/index.ts
# from the subject files that exist on disk and are finished (listed in READY).
# Usage: python scripts/build-exercise-index.py math physics english ...
import os, re, sys

ORDER = ['math', 'english', 'physics', 'chemistry', 'biology', 'history', 'civics', 'literature', 'bible', 'hebrew']
ready = [n for n in ORDER if n in sys.argv[1:]]

def names(folder, kind):
    out = []
    for n in ready:
        path = os.path.join(folder, n + '.ts')
        if not os.path.exists(path):
            continue
        m = re.search(r'export const (\w+): %s\[\]' % kind, open(path, encoding='utf-8').read())
        if m:
            out.append((m.group(1), n))
    return out

d = 'src/data/exercises'
ex = names(d, 'Exercise')
p = os.path.join(d, 'index.ts')
s = open(p, encoding='utf-8').read()
s = re.sub(r'(import \{ \w+ \} from "\./\w+";\n)+', ''.join('import { %s } from "./%s";\n' % x for x in ex), s, count=1)
s = re.sub(r'export const EXERCISES: Exercise\[\] = \[[^\]]*\];', 'export const EXERCISES: Exercise[] = [%s];' % ', '.join('...' + n for n, _ in ex), s)
open(p, 'w', encoding='utf-8', newline='\n').write(s)

cards = names(os.path.join(d, 'flashcards'), 'Flashcard')
out = '// The built-in flashcard decks: one file per subject.\n\n'
out += ''.join('import { %s } from "./%s";\n' % x for x in cards)
out += 'import type { Flashcard } from "../types";\n\n'
out += 'export const FLASHCARDS: Flashcard[] = [%s];\n' % ', '.join('...' + n for n, _ in cards)
open(os.path.join(d, 'flashcards', 'index.ts'), 'w', encoding='utf-8', newline='\n').write(out)
print(len(ex), 'exercise files,', len(cards), 'card files')
