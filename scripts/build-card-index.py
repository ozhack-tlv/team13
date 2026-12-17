# Rebuilds src/data/exercises/flashcards/index.ts from the deck files that exist on disk.
import os, re
d = 'src/data/exercises/flashcards'
names = []
for f in sorted(os.listdir(d)):
    if f == 'index.ts' or not f.endswith('.ts'):
        continue
    m = re.search(r'export const (\w+): Flashcard\[\]', open(os.path.join(d, f), encoding='utf-8').read())
    if m:
        names.append((m.group(1), f[:-3]))
out = '// The built-in flashcard decks: one file per subject.\n\n'
out += ''.join(f'import {{ {n} }} from "./{f}";\n' for n, f in names)
out += 'import type { Flashcard } from "../types";\n\n'
out += 'export const FLASHCARDS: Flashcard[] = [' + ', '.join(f'...{n}' for n, _ in names) + '];\n'
open(os.path.join(d, 'index.ts'), 'w', encoding='utf-8', newline='\n').write(out)
print(names)
