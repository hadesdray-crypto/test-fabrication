# Interroge les services internet et les vidéos dont dépendent les applis
import json,urllib.request,urllib.parse,concurrent.futures as cf
UA={'User-Agent':'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36','Accept-Language':'fr-FR'}
def g(u,n=300,h=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={**UA,**(h or {})}),timeout=25);return r.status,r.read(n).decode('utf8','replace').replace('\n',' '),r.headers.get('Access-Control-Allow-Origin')
    except urllib.error.HTTPError as e: return e.code,str(e.reason),None
    except Exception as e: return 0,str(e)[:90],None
S=['https://api.open-meteo.com/v1/forecast?latitude=48.8&longitude=2.3&current=temperature_2m,weather_code&daily=temperature_2m_max&timezone=auto',
'https://geocoding-api.open-meteo.com/v1/search?count=2&language=fr&name=Lyon','https://geo.api.gouv.fr/communes?fields=nom,centre,codeDepartement&boost=population&limit=2&nom=Lyon',
'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=Lyon','https://news.google.com/rss?hl=fr&gl=FR&ceid=FR:fr','https://www.france24.com/fr/rss','https://www.francetvinfo.fr/titres.rss','https://www.francetvinfo.fr/sante.rss','https://www.francetvinfo.fr/france.rss','https://www.francetvinfo.fr/faits-divers.rss','https://www.elle.fr/rss/Beaute.xml','https://www.lemonde.fr/rss/une.xml','https://www.lemonde.fr/international/rss_full.xml',
'https://api.invidious.io/instances.json?sort_by=health','https://inv.nadeko.net/api/v1/stats','https://invidious.f5.si/api/v1/stats','https://invidious.nerdvpn.de/api/v1/stats','https://yewtu.be/api/v1/stats',
'https://data.geopf.fr/geocodage/search?q=1%20place%20de%20la%20comedie%20lyon&limit=1','https://data.geopf.fr/geocodage/reverse?lon=4.8357&lat=45.764&limit=2&index=address',
'https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&COUNT=1&OUTPUTFORMAT=application/json','https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:troncon_de_route&COUNT=1&OUTPUTFORMAT=application/json',
'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:3857&BBOX=538000,5740000,538200,5740200&WIDTH=64&HEIGHT=64&FORMAT=image/jpeg',
'https://apicarto.ign.fr/api/cadastre/parcelle?geom=%7B%22type%22%3A%22Point%22%2C%22coordinates%22%3A%5B4.8357%2C45.764%5D%7D','https://apicarto.ign.fr/api/gpu/zone-urba?geom=%7B%22type%22%3A%22Point%22%2C%22coordinates%22%3A%5B4.8357%2C45.764%5D%7D',
'https://api.bdnb.io/v1/bdnb/donnees/batiment_groupe_adresse?limit=1','https://georisques.gouv.fr/api/v1/resultats_rapport_risque?latlon=4.8357,45.764','https://georisques.gouv.fr/api/v1/zonage_sismique?latlon=4.8357,45.764',
'https://recherche-entreprises.api.gouv.fr/near_point?lat=45.764&long=4.8357&radius=0.05&per_page=1','https://rnb-api.beta.gouv.fr/api/alpha/buildings/address/?cle_interop_ban=69381_1660_00001','https://hadesdray-crypto.github.io/projets-claude/projets/mairie/fiches-maj.json','https://hadesdray-crypto.github.io/projets-claude/projets/mairie/apk/version-apk.json',
'https://raw.githubusercontent.com/hadesdray-crypto/tifa-nature-maj/main/manifest.json','https://raw.githubusercontent.com/hadesdray-crypto/maison-elodie-maj/main/version.json','https://github.com/hadesdray-crypto/maison-elodie-maj/raw/main/MaisonElodie-www.zip','https://raw.githubusercontent.com/hadesdray-crypto/test-fabrication/main/super-papa/web-version.json','https://openapi.tuyaeu.com','https://deliveroo.fr/fr/','https://www.ubereats.com/fr','https://www.just-eat.fr/']
print('=== SERVICES')
with cf.ThreadPoolExecutor(8) as x:
    for u,r in zip(S,x.map(g,S)): print('SVC',r[0],'cors='+str(r[2]),u[:120],'|',r[1][:110])
V=json.load(open('outils/verif/videos.json'))
def v(i):
    r=g('https://www.youtube.com/oembed?format=json&url='+urllib.parse.quote('https://www.youtube.com/watch?v='+i),700);return r[0],r[1]
print('=== VIDEOS')
for a,l in V.items():
    with cf.ThreadPoolExecutor(6) as x: R=list(zip(l,x.map(v,l)))
    print('VID',a,'total',len(l),'bonnes',sum(r[0]==200 for _,r in R))
    for i,r in R:
        if r[0]!=200: print('VIDKO',a,i,r[0],r[1][:60])
print('=== LIENS')
for a,l in json.load(open('outils/verif/liens.json')).items():
    with cf.ThreadPoolExecutor(8) as x: R=list(zip(l,x.map(g,l)))
    print('LIENS',a,len(l),'bons',sum(200<=r[0]<400 for _,r in R))
    for u,r in R:
        if not 200<=r[0]<400: print('LIENKO',a,r[0],u,r[1][:50])
