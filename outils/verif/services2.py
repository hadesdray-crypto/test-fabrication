import sys;sys.argv=['x']
import json,urllib.request,urllib.parse,re,time
src=open('outils/verif/services.py').read().split("S=[")[0];exec(src)
print('=== GEORISQUES')
for p in ['gaspar/risques?latlon=4.8357,45.764&rayon=1','gaspar/risques?code_insee=69123','zonage_sismique?latlon=4.8357,45.764','radon?code_insee=69123','resultats_rapport_risque?latlon=4.8357%2C45.764','mvt?latlon=4.8357,45.764&rayon=500','cavites?latlon=4.8357,45.764&rayon=500','installations_classees?latlon=4.8357,45.764&rayon=500']:
    for h in ['https://georisques.gouv.fr/api/v1/','https://www.georisques.gouv.fr/api/v1/']:
        r=g(h+p,250,{'Accept':'application/json'});print('GEO',r[0],r[2],h+p,'|',r[1][:160])
print('=== VIDEOS PAR MIROIR')
ids='5LSjEblqXnk 5x5dkt5mZE8 6_C4dWIoXj4 9upSMNH2JYg EkImb-iM80A GEaIi_Lpv_E aXLyLvoxKFA iO8DZZgKDZY muaFPp-tM3k xC61P0c5wrA'.split()
ok='';
V=json.load(open('outils/verif/videos.json'))['elodie']
good=[x for x in V if x not in ids][:3]
for i in ids+good:
    for b in ['https://inv.nadeko.net','https://yewtu.be','https://invidious.nerdvpn.de','https://invidious.f5.si']:
        r=g(b+'/api/v1/videos/'+i+'?hl=fr&fields=title,author,isListed,liveNow,lengthSeconds,formatStreams,error',600);print('MIR',i,b[8:],r[0],r[1][:230])
    p=g('https://www.youtube.com/watch?v='+i+'&hl=fr',2500000);m=re.search(r'"playabilityStatus":\{(.{0,220})',p[1]);t=re.search(r'<title>(.*?)</title>',p[1]);print('YT',i,p[0],t and t.group(1),'|',m and m.group(1));time.sleep(1)
print('=== CHAINES')
import concurrent.futures as cf
C=json.load(open('outils/verif/chaines.json'))
def c(i): return g('https://www.youtube.com/feeds/videos.xml?channel_id='+i,60)[0]
for a,l in C.items():
    with cf.ThreadPoolExecutor(4) as x: R=list(zip(l,x.map(c,l)))
    print('CH',a,len(l),'bonnes',sum(r==200 for _,r in R),[ (i,r) for i,r in R if r!=200][:25])
