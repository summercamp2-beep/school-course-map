import json, urllib.request, urllib.parse
BASE='https://services4.arcgis.com/qxKrACmhWOm9bbby/ArcGIS/rest/services/110學年度各級學校分布位置_國小/FeatureServer/0'
def get(url):
 url=urllib.parse.quote(url,safe=':/?=&%')
 req=urllib.request.Request(url,headers={'User-Agent':'TaiwanSchoolCourseMap/1.0 (https://github.com/summercamp2-beep/school-course-map)'})
 with urllib.request.urlopen(req,timeout=45) as r:return json.load(r)
for url in [BASE+'?f=pjson', BASE+'/query?'+urllib.parse.urlencode({'where':'1=1','outFields':'*','outSR':4326,'returnGeometry':'true','resultRecordCount':2,'f':'json'})]:
 try:
  d=get(url)
  print('URL',url[:120]);print('keys:',list(d));print('error',d.get('error'))
  if 'fields' in d:print('FIELDS',[(x['name'],x.get('alias')) for x in d['fields']]);print('OBJECTID',d.get('objectIdField'))
  if 'features' in d:print('SAMPLE:', json.dumps(d['features'][:2],ensure_ascii=False)[:4000])
 except Exception as e:print('ERR',repr(e))

# diagnose
