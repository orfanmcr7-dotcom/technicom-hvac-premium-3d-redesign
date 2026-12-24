"""Turn the saved original pages into content.json. Text is copied, never typed."""
import sys,re,json
from bs4 import BeautifulSoup,NavigableString,Comment
S,out=sys.argv[1:3]
IMG='/content/v1/68370dacbe3e3959ff8adca0/'
def inline(el):
    """text runs: keep bold and links, collapse layout whitespace only"""
    r=[]
    def w(n,b,h):
        for c in n.children:
            if isinstance(c,Comment):continue
            if isinstance(c,NavigableString):
                t=re.sub(r'[ \t\n\r]+',' ',str(c)).replace('\u200d','').replace('\ufeff','')
                if t:r.append([t,b,h])
            elif c.name=='br':r.append(['\n',b,h])
            elif c.name in('script','style','ul','ol'):continue
            else:w(c,b or c.name in('strong','b'),c.get('href') if c.name=='a' else h)
    w(el,False,None)
    m=[]
    for t,b,h in r:
        if m and m[-1][1:]==[b,h]:m[-1][0]+=t
        else:m.append([t,b,h])
    if m:m[0][0]=m[0][0].lstrip(' ');m[-1][0]=m[-1][0].rstrip(' ')
    return [x for x in m if x[0]]
def nodes(root):
    o=[]
    for e in root.find_all(['h1','h2','h3','h4','p','li','img','a','button','iframe']):
        if e.name=='img':
            s=e.get('data-src') or e.get('src') or ''
            a=e.find_parent('a');o.append({'t':'img','src':s.split(IMG)[-1],'href':a.get('href') if a else None})
        elif e.name=='iframe':o.append({'t':'iframe','src':e.get('src')})
        elif e.name=='a':
            if e.find_parent(['p','h1','h2','h3','h4','li']) or not e.get_text(strip=True):continue
            o.append({'t':'btn','text':e.get_text(' ',strip=True),'href':e.get('href')})
        elif e.name=='button':
            if e.get_text(strip=True):o.append({'t':'toggle','text':e.get_text(' ',strip=True)})
        elif e.name=='li':
            if e.find('button'):continue
            o.append({'t':'li','runs':inline(e)})
        else:
            if e.find_parent('li') and not e.find_parent('li').find('button'):continue
            if e.find('button'):continue
            r=inline(e)
            if r:o.append({'t':e.name,'runs':r})
    return o
res={}
for l in open(S+'/orig/map.txt'):
    u,f=l.split();k=u.rstrip('/').rsplit('/',1)[-1]
    if k in('services','markets','home','cart'):continue
    k='home' if 'technicomhvac' in k else k
    s=BeautifulSoup(open(f,encoding='utf8').read(),'html.parser')
    M=s.find('main')
    secs=[n for n in (nodes(x) for x in M.select('section.page-section')) if n]
    res[k]={'title':s.title.text.strip(),'sections':secs}
    if k=='home':res['_footer']=nodes(s.find('footer'))
json.dump(res,open(out,'w'),ensure_ascii=False,indent=1)
for k,v in res.items():
    print('##',k)
    for sec in ([v] if k=='_footer' else v['sections']):
        print('  --')
        for n in sec:print('  ',n['t'],n.get('runs') or {a:b for a,b in n.items() if a!='t'})
