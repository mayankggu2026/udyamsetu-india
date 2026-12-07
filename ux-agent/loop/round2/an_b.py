import json,re,sys
l=sys.argv[1]
d=json.load(open(f'{FILE}'))
for r in d:
    if not r.get('ok'):
        print(f"{r['key']:12} NOT-ROADMAP idea={r['idea']!r} :: {r.get('body','')[:300]!r}"); continue
    b=r['body'].split('\n')
    b=[x for x in b if x.strip()]
    # find card headings: lines starting with digit+'.'
    idx={}
    for i,x in enumerate(b):
        m=re.match(r'^([1-5])\.\s',x)
        if m: idx[int(m.group(1))]=i
    hdr=b[idx[1]-4] if 1 in idx else ''
    c2=' '.join(b[idx[2]+1:idx[2]+2]) +' || '+(b[idx[2]+4][:130] if idx[2]+4<len(b) else '')
    c3=' '.join(b[idx[3]+1:idx[3]+2])
    print(f"{r['key']:12} | {hdr[:80]} | C2: {c2[:200]} | C3: {c3[:110]}")
