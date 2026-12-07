import json,re,sys
lang=sys.argv[1]
d=json.load(open(f'batch-{lang}.json'))
for r in d:
    if not r.get('ok'): print(r['n'],'| NOT REACHED',r.get('err','')); continue
    b=r['body']
    m=re.search(r'2\. (.*?)\n(.*?)\n\n(.*?)\n\n3\.',b,re.S)
    hdr=b.split('\n')
    i=[k for k,l in enumerate(hdr) if l.startswith('2. ')][0]
    j=[k for k,l in enumerate(hdr) if l.startswith('3. ')][0]
    print('##',r['n'],'|',r['idea'],'|',hdr[i+1:j][:6])
