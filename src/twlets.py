import re,sys,glob,os
def lets(src):
    out=[]
    for m in re.finditer(r'^(let|var) ',src,re.M):
        i=m.end();depth=0;name=None;expect=True;s=None
        while i<len(src):
            c=src[i]
            if s:
                if c=='\\':i+=2;continue
                if c==s:s=None
            elif c in '\'"`':s=c
            elif c in '([{':depth+=1
            elif c in ')]}':depth-=1
            elif depth==0 and c in ';\n':break
            elif depth==0 and c==',':expect=True
            elif expect and re.match(r'[A-Za-z_$]',c):
                n=re.match(r'[A-Za-z_$][\w$]*',src[i:]).group(0);out.append(n);i+=len(n);expect=False;continue
            elif expect and not c.isspace():expect=False
            i+=1
    return out
if __name__=='__main__':
    for f in sorted(glob.glob('g/*.html')):
        src='\n'.join(re.findall(r'<script>\n([\s\S]*?)</script>',open(f).read()))
        print(os.path.basename(f)[:-5],':',' '.join(lets(src)))
