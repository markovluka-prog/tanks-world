"""Упаковка словаря ников: nickwords.src.js (не в git) -> nickwords.js."""
import base64
s=open('nickwords.src.js','rb').read(); k=b'tw-nick-pack'
b=base64.b64encode(bytes(c^k[i%len(k)] for i,c in enumerate(s))).decode()
L=[b[i:i+100] for i in range(0,len(b),100)]
head=open('nickwords.js',encoding='utf8').read().split("var k='tw-nick-pack',d=\n")[0]
tail="';\nvar a=atob(d)"+open('nickwords.js',encoding='utf8').read().split("';\nvar a=atob(d)",1)[1]
open('nickwords.js','w',encoding='utf8').write(head+"var k='tw-nick-pack',d=\n'"+"'+\n'".join(L)+tail)
