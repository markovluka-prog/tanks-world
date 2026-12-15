#!/usr/bin/env python3
"""Версия для CrazyGames: из готового index.html делает crazygames/index.html.
Запуск: python3 src/build.py && python3 src/cg.py
Добавляет SDK v3 и src/cg_head.js в <head>, src/cg_shell.js перед </body>.
В этой сборке нет входа через Supabase: прогресс хранится в Data-модуле SDK (или localStorage)."""
import os,re
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda f:open(os.path.join(R,'src',f),encoding='utf8').read()
t=open(os.path.join(R,'index.html'),encoding='utf8').read()
# <html lang> и первый <head> оболочки (внутри данных игр голова другая, их не трогаем)
t=t.replace('<html lang="ru">','<html lang="en">',1)
t=t.replace('<title>Танчики</title>','<title>Mini Tanks</title>',1)
i=t.index('<head>')+len('<head>')
t=t[:i]+'\n<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n<script>\n'+rd('cg_head.js')+'</script>'+t[i:]
assert t.count('</body>')>=1
j=t.rindex('</body>')
t=t[:j]+'<script>\n'+rd('cg_shell.js')+'</script>\n'+t[j:]
os.makedirs(os.path.join(R,'crazygames'),exist_ok=True)
open(os.path.join(R,'crazygames','index.html'),'w',encoding='utf8').write(t)
print('crazygames/index.html',len(t),'bytes')
