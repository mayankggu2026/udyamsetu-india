import json,sys
lang=sys.argv[1]
for r in json.load(open(f'batch-{lang}.json')):
    if not r.get('ok'): print(r['n'],'| NOT REACHED'); continue
    h=r['body'].split('\n')
    i=[k for k,l in enumerate(h) if l.startswith('2. ')][0]
    print(r['n'],'|',r['idea'],'|',h[i+2][:60])
