import json,re,sys
l=sys.argv[1]
d=json.load(open(f'adv-{l}.json'))
for r in d:
    a=r['a']
    ms=list(re.finditer(r'(सुनें|ऐका|Listen)\n',a))
    t=a[ms[-1].end():] if ms else a
    t=t.replace('\n',' / ')
    print('Q:',r['q'][:60],'\n   ->',t[:int(sys.argv[2]) if len(sys.argv)>2 else 170])
