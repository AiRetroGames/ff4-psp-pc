"""Takes the comments out of a script (strings, templates and regular expressions are left alone). Line breaks stay, so error lines still fit."""
import re
WORD = re.compile(r'[\w$]+')
def strip(s, only=None):   # only: take out just the comments with this word in them
    out = []; i = 0; n = len(s); last = ''   # last = the last thing that was not a space
    while i < n:
        c = s[i]
        if c in '"\'`':
            j = i + 1
            while s[j] != c: j += 2 if s[j] == '\\' else 1
            out.append(s[i:j + 1]); i = j + 1; last = 'x'
        elif s.startswith('//', i):
            j = s.find('\n', i); j = n if j < 0 else j; out.append(s[i:j] if only and only not in s[i:j] else ''); i = j
        elif s.startswith('/*', i):
            j = s.index('*/', i) + 2; out.append(s[i:j] if only and only not in s[i:j] else '\n' * s.count('\n', i, j) or ' '); i = j
        elif c == '/' and (not last or last in '(,=:[!&|?{};+-*%<>~^' or last in ('return', 'typeof', 'case', 'in', 'of', 'else', 'do', 'void', 'delete')):
            j = i + 1; cls = False
            while s[j] != '/' or cls:
                if s[j] == '\\': j += 1
                elif s[j] == '[': cls = True
                elif s[j] == ']': cls = False
                elif s[j] == '\n': raise ValueError('not a regular expression: ' + s[i:i + 60])
                j += 1
            out.append(s[i:j + 1]); i = j + 1; last = 'x'
        else:
            m = WORD.match(s, i)
            if m: last = m.group(); out.append(last); i = m.end()
            else:
                out.append(c); i += 1
                if not c.isspace(): last = c
    if only: return ''.join(out)
    return re.sub(r'\n[ \t]*(?=\n)', '\n', re.sub(r'[ \t]+\n', '\n', ''.join(out)))
