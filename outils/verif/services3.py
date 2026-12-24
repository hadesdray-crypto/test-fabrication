import json,urllib.request,urllib.parse,re,time,html
exec(open('outils/verif/services.py').read().split("S=[")[0])
r=g('https://georisques.gouv.fr/api/v1/cavites?latlon=4.8357,45.764&rayon=500&page=1&page_size=10',200000,{'Accept':'application/json'})
t=re.sub(r'<script.*?</script>|<style.*?</style>|<[^>]+>',' ',r[1],flags=re.S);print('GEO',r[0],re.sub(r'\s+',' ',html.unescape(t))[:700])
Q={'5LSjEblqXnk':"Le lion après l'Éden documentaire animalier",'5x5dkt5mZE8':"Hondelatte raconte récit intégral",'6_C4dWIoXj4':"De parfaits coupables spécial investigation",'9upSMNH2JYg':"affaires non résolues documentaire",'EkImb-iM80A':"La vie hors des métropoles reportage",'GEaIi_Lpv_E':"L'affaire Bettina Beau",'aXLyLvoxKFA':"Histoire de la chirurgie ARTE documentaire",'iO8DZZgKDZY':"La France en face documentaire société",'muaFPp-tM3k':"Coup de chaud sur l'Arctique ARTE",'xC61P0c5wrA':"Le temps des paysans ARTE",'4vF8E9M0ZO8':"Vie animale Arctique documentaire animalier"}
for i,q in Q.items():
    p=g('https://www.youtube.com/results?hl=fr&gl=FR&sp=EgIQAQ%253D%253D&search_query='+urllib.parse.quote(q),3000000)[1]
    n=0;seen=set()
    for m in re.finditer(r'"videoRenderer":\{"videoId":"([\w-]{11})"(.{0,4500})',p):
        b=m.group(2);T=re.search(r'"title":\{"runs":\[\{"text":"(.*?)"\}',b);D=re.search(r'"lengthText":.{0,120}?"simpleText":"([\d:]+)"',b);C=re.search(r'"longBylineText":\{"runs":\[\{"text":"(.*?)"',b);A=re.search(r'"publishedTimeText":\{"simpleText":"(.*?)"',b)
        if m.group(1) in seen: continue
        seen.add(m.group(1));o=g('https://www.youtube.com/oembed?format=json&url='+urllib.parse.quote('https://www.youtube.com/watch?v='+m.group(1)),300)[0]
        print('REMP',i,m.group(1),o,D and D.group(1),'|',T and T.group(1)[:90],'|',C and C.group(1),'|',A and A.group(1));n+=1
        if n>=7: break
    if not n: print('REMP',i,'rien',len(p))
for u in ['https://www.elle.fr/rss','https://www.marieclaire.fr/rss/beaute','https://www.marieclaire.fr/rss','https://www.cosmopolitan.fr/rss','https://www.grazia.fr/feed','https://www.vogue.fr/feed/rss','https://www.vogue.fr/feed/beaute/rss','https://www.lemonde.fr/m-styles/rss_full.xml','https://www.lemonde.fr/m-beaute/rss_full.xml','https://www.francetvinfo.fr/culture/mode.rss','https://www.femmeactuelle.fr/rss.xml']:
    r=g(u,200000);n=r[1].count('<item');print('RSS',r[0],n,u,re.findall(r'<title>(.*?)</title>',r[1])[1:4])
L="""https://Puyallup.WSU.edu/wp-content/uploads/sites/403/2015/03/baking-soda.pdf https://agsci.oregonstate.edu/sites/agscid7/files/pp_wooly_vetch.pdf https://dev.nlk.cz/mdv/doc/pmid24726298 https://johnson.ksu.edu/docs/lawn-and-garden/in-house-publications/perennials/Edible%20Flowers%20REV%202022.pdf https://lancaster.unl.edu/hort/factsheets/031_ToxicityHouseplants.PDF https://librairie.ademe.fr/ged/6989/guide-pailler-jardin.pdf https://munews.missouri.edu/news-releases/2018/1004-plants-capable-of-rapid-long-distance-defensive-signaling-to-warn-leaves-of-danger-mu-researchers-find/ https://ocean.njaes.rutgers.edu/wp-content/uploads/2022/11/Edible-flowers-_-UMN-Extension.pdf https://psi-encyclopedia.spr.ac.uk/?p=2369""".split()
for u in L:
    a='https://web.archive.org/web/2024/'+u;r=g(a,300);print('ARCH',r[0],a,r[1][:60]);time.sleep(4)
