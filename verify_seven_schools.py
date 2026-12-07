import urllib.request,urllib.parse,json,time
schools=[
 ("市附小","臺北市中正區公園路29號"),
 ("華砇(關渡校)","臺北市北投區中央北路四段540巷11號"),
 ("淡海","新北市淡水區新市二路二段81號"),
 ("裕德","新北市土城區擺接堡路1號"),
 ("康橋(新竹)","新竹市東區柴橋路95號"),
 ("竹科實小","新竹市東區介壽路300號"),
 ("康乃爾","新竹縣竹北市六家一路二段115號")
]
for name,addr in schools:
 url='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode({'q':addr+', Taiwan','format':'jsonv2','addressdetails':1,'limit':3,'countrycodes':'tw','accept-language':'zh-TW'})
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'SchoolMap-SchoolLocations/1.0 (https://github.com/summercamp2-beep/school-course-map)'})
  with urllib.request.urlopen(req,timeout=30) as r:res=json.load(r)
  print('SCHOOL',name,addr,'RESULT',json.dumps([{k:p.get(k) for k in ('lat','lon','type','addresstype','display_name','name')} for p in res],ensure_ascii=False),flush=True)
 except Exception as e:print('ERROR',name,str(e),flush=True)
 time.sleep(1.3)

# verify addresses
