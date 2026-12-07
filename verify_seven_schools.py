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
 url='https://geocode-api.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?'+urllib.parse.urlencode({'SingleLine':addr,'f':'json','outFields':'*','maxLocations':3,'countryCode':'TWN'})
 url2='https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?'+urllib.parse.urlencode({'SingleLine':addr,'f':'json','outFields':'*','maxLocations':3,'countryCode':'TWN'})
 for urlx in [url2,url]:
  try:
   req=urllib.request.Request(urlx,headers={'User-Agent':'Taiwan School Course Map/1.0'})
   with urllib.request.urlopen(req,timeout=25) as r: res=json.load(r)
   print('SCHOOL',name, 'CANDIDATES',json.dumps([{'score':c.get('score'),'address':c.get('address'),'location':c.get('location'),'attributes':{'Addr_type':c.get('attributes',{}).get('Addr_type'),'Match_addr':c.get('attributes',{}).get('Match_addr')}} for c in res.get('candidates',[])],ensure_ascii=False), 'error',res.get('error'), flush=True)
   if res.get('candidates'):break
  except Exception as e:print('ERROR',name,str(e),flush=True)
 time.sleep(0.5)
