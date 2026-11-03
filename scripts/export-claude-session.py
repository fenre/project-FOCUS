#!/usr/bin/env python3
"""Export a Claude session transcript (.jsonl) to readable Markdown in docs/sessions/.

Every Claude session in this project writes its log here, so Claude Code (and people) can read
what was decided and why. See AGENTS.md, "Session log".

Usage: python3 scripts/export-claude-session.py <session.jsonl> <out.md> [--session-url URL]

- User messages and Claude's replies are verbatim. Tool calls are listed one line each; output is left out.
- If the session was compacted, the raw log before that point is gone: the compaction summary
  (which keeps every user message verbatim) becomes Part 1, and Part 2 is verbatim from there.
"""
import json, re, sys

def clean(t):
    return re.sub(r'<system-reminder>.*?</system-reminder>', '', t, flags=re.S).strip()

def main():
    src, out_path = sys.argv[1], sys.argv[2]
    url = sys.argv[sys.argv.index('--session-url') + 1] if '--session-url' in sys.argv else ''
    summary, rows = None, []
    for line in open(src, encoding='utf-8'):
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get('isCompactSummary'):
            c = e['message']['content']
            summary = c if isinstance(c, str) else '\n'.join(b.get('text', '') for b in c)
            continue
        ts = e.get('timestamp', '')[:16].replace('T', ' ')
        a = e.get('attachment') or {}
        if e.get('type') == 'attachment' and a.get('type') == 'queued_command':
            # A message the user sent while Claude was working.
            p = a.get('prompt')
            t = clean(p if isinstance(p, str) else '\n'.join(x.get('text', '') for x in p or []))
            if t:
                rows.append((ts, 'user', t + '\n\n*(sent while Claude was working)*'))
            continue
        if e.get('type') not in ('user', 'assistant') or e.get('isMeta'):
            continue
        m = e.get('message', {})
        role, c = m.get('role'), m.get('content')
        blocks = [{'type': 'text', 'text': c}] if isinstance(c, str) else (c or [])
        for b in blocks:
            if b.get('type') == 'text':
                t = clean(b['text'])
                if t and not t.startswith(('<local-command', 'Caveat:')):
                    rows.append((ts, role, t))
            elif b.get('type') == 'tool_result':
                # Answers the user gave in a question dialog.
                rc = b.get('content')
                rt = rc if isinstance(rc, str) else ' '.join(x.get('text', '') for x in rc or [] if isinstance(x, dict))
                if 'questions have been answered' in rt:
                    rows.append((ts, 'user', '*(answer in question dialog)* ' + clean(rt).split(' You can now continue')[0]))
            elif b.get('type') == 'tool_use':
                i = b.get('input', {})
                d = i.get('description') or i.get('file_path') or i.get('path') or i.get('query') or i.get('action') or ''
                rows.append((ts, 'tool', f"{b['name']}: {str(d)[:120]}"))

    md = ['# Claude session log', '']
    if url:
        md += [f'Session: {url}', '']
    md += ['User messages and Claude\'s replies are verbatim. Tool calls are one line each; tool output is left out.', '']
    if summary:
        s = clean(summary).split('Summary:', 1)[-1].split('If you need specific details from before compaction')[0].strip()
        md += ['---', '', '## Part 1 · Summary up to compaction', '',
               'The raw log before compaction no longer exists. This summary keeps every user message from that part verbatim.', '', s, '',
               '---', '', '## Part 2 · Verbatim from compaction onward', '']
    tools = []
    def flush():
        if tools:
            md.append(f'<details><summary>Tool calls ({len(tools)})</summary>\n\n' + '\n'.join("- `" + x.replace('`', "'") + "`" for x in tools) + '\n\n</details>\n')
            tools.clear()
    for ts, role, t in rows:
        if role == 'tool':
            tools.append(t)
            continue
        flush()
        md.append(f"### {'**Fredrik**' if role == 'user' else '**Claude**'} · {ts} UTC\n\n{t}\n")
    flush()
    open(out_path, 'w', encoding='utf-8').write('\n'.join(md))

if __name__ == '__main__':
    main()
