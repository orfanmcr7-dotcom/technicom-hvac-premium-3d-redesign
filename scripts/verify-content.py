"""Compare the built site with saved copies of the original pages, word for word.
Usage: python3 scripts/verify-content.py <folder with original html + map.txt> [dist]
Needs beautifulsoup4. map.txt holds one "<url> <file>" pair per line."""
import sys,re,difflib,os
from bs4 import BeautifulSoup,Comment
src=sys.argv[1];dist=sys.argv[2] if len(sys.argv)>2 else 'dist'
def words(root,drop):
    for e in root.select(drop):e.decompose()
    for c in root.find_all(string=lambda s:isinstance(s,Comment)):c.extract()
    t=root.get_text(' ').replace('\u200d','').replace('\ufeff','').replace('\xa0',' ')
    # layout differences only: marker spacing and split inline tags
    t=re.sub(r'>\s*','> ',t);return t.split()
def links(root):
    o=set()
    for a in root.select('a[href]'):
        h=a['href'].replace('./','/') if a['href'].startswith('./') else a['href']
        h={'/home':'/','':'/','/':'/'}.get(h,h)
        if h.startswith(('/','http','tel','mailto')) and h!='/cart':o.add(h)
    for f in root.select('iframe[src]'):o.add(f['src'])
    return o
bad=0
for l in open(src+'/map.txt'):
    u,f=l.split();k=u.rstrip('/').rsplit('/',1)[-1]
    if k in('services','markets','home','cart'):continue
    k='index' if 'technicomhvac' in k else k
    o=BeautifulSoup(open(f,encoding='utf8').read(),'html.parser');n=BeautifulSoup(open(f'{dist}/{k}.html',encoding='utf8').read(),'html.parser')
    lo=links(o.select_one('header'))|links(o.select_one('main'))|links(o.select_one('footer'));ln=links(n.body)
    ot,nt=o.title.text.strip(),n.title.text.strip()
    skip='script,style,noscript,.sqs-block-form,.form-wrapper,form'
    a=words(o.select_one('main'),skip)+words(o.select_one('footer'),skip);b=words(n.select_one('main'),'script,style,form')+words(n.select_one('footer'),'script,style')
    sm=difflib.SequenceMatcher(None,a,b,autojunk=False);d=[(t,' '.join(a[i:j]),' '.join(b[x:y])) for t,i,j,x,y in sm.get_opcodes() if t!='equal']
    lo={x for x in lo if not(x in('/services','/markets') and os.path.exists(dist+x+'.html'))} # menu folders: kept as redirects, as on the original
    ok=not d and lo<=ln and ot==nt;bad+=not ok
    print(('OK  ' if ok else 'DIFF'),f'{k:18}',len(a),'original words,',len(b),'new;',len(lo),'original links',('| title: '+ot+' -> '+nt) if ot!=nt else '')
    for x in d:print('     ',x)
    if lo-ln:print('      missing links:',lo-ln)
    imgs=[i['src'] for i in n.select('img[src]')]+[p.split()[0] for i in n.select('img[srcset]') for p in i['srcset'].split(', ')]
    for i in imgs:
        if not os.path.exists(os.path.join(dist,i)):print('      missing image',i);bad+=1
    for h in {x['href'] for x in n.select('a[href^="./"]')}:
        if not os.path.exists(f"{dist}/{h[2:] or 'index'}.html"):print('      dead link',h);bad+=1
sys.exit(bad>0)
