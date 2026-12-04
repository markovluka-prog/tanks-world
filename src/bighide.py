import re,json,random,collections
s=open('hide.html',encoding='utf8').read()
m=re.search(r"const MAPS=(\{.*?\});\n",s)
old=json.loads(m.group(1))
assert "COLS=18,ROWS=25" in s
OC,NC,OH,NH=18,24,13,17
new={}
for name,rows in old.items():
    g=[['.']*NC for _ in range(NH)]
    for r in range(NH):
        orow=r if r<5 else min(OH-1,5+(r-5)*(OH-5)//(NH-5))
        for c in range(1,NC-1):
            oc=min(OC-2,max(1,c*OC//NC))
            ch=rows[orow][oc]
            if ch in '#cb~m': g[r][c]=ch
    for r in range(OH):
        for c in range(OC):
            ch=rows[r][c]
            if ch in 'ox*':
                nr=r if r<5 else min(NH-1,5+round((r-5)*(NH-1-5)/(OH-1-5)))
                nc=min(NC-2,max(1,round(c*(NC-1)/(OC-1))))
                g[nr][nc]=ch
    # ещё бочки и бонус на просторной карте
    rnd=random.Random(name)
    def free(r,c): return all(g[r+a][c+b] in '.bm' for a,b in((0,0),(1,0),(-1,0),(0,1),(0,-1)))
    cand=[(r,c) for r in range(5,NH-2) for c in range(2,NC-2) if free(r,c) and g[r][c]=='.']
    rnd.shuffle(cand); placed=[]
    for r,c in cand:
        if len(placed)>=4: break
        if all(abs(r-a)+abs(c-b)>4 for a,b in placed):
            g[r][c]='o' if len(placed)<3 else '*'; placed.append((r,c))
    new[name]=[''.join(x) for x in g]
# связность на полной зеркальной карте
ROWS,COLS=33,24
for name,rows in new.items():
    G=[['.']*COLS for _ in range(ROWS)]
    for r in range(NH):
        for c in range(1,COLS-1):
            if rows[r][c]!='.':
                for a,b in((r,c),(ROWS-1-r,COLS-1-c)): G[a][b]=rows[r][c]
    for r in range(ROWS):
        for c in range(COLS):
            if r in(0,ROWS-1) or c in(0,COLS-1): G[r][c]='#'
    ok=lambda r,c:G[r][c] not in '#~xo'
    start=(ROWS-4,COLS//2); seen={start}; q=collections.deque([start])
    while q:
        r,c=q.popleft()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            p=(r+a,c+b)
            if p not in seen and ok(*p): seen.add(p); q.append(p)
    free=[(r,c) for r in range(ROWS) for c in range(COLS) if ok(r,c)]
    lost=len([p for p in free if p not in seen])
    print(name,'free',len(free),'unreachable',lost,'barrels',sum(x.count('o') for x in rows))
s=s[:m.start(1)]+json.dumps(new,ensure_ascii=False)+s[m.end(1):]
s=s.replace("COLS=18,ROWS=25","COLS=24,ROWS=33")
open('hide.html','w',encoding='utf8').write(s)
