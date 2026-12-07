#!/usr/bin/env python3
import collections,json,re,urllib.request,urllib.parse,csv
from pathlib import Path
DATA=Path('data.js')
BASE='https://services4.arcgis.com/qxKrACmhWOm9bbby/ArcGIS/rest/services/110學年度各級學校分布位置_國小/FeatureServer/0/query'
DIR='https://stats.moe.gov.tw/files/school/114/e1_new.json'
UA='TaiwanSchoolCourseMap/1.0 (https://github.com/summercamp2-beep/school-course-map)'
def req(url):
  url=urllib.parse.quote(url,safe=':/?=&%')
  r=urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'application/json'})
  with urllib.request.urlopen(r,timeout=60) as f:return json.load(f)
def city(s):return re.sub(r'^\[.*?\]','',str(s or '').replace('台','臺').strip())
def name(s):
  s=city(s)
  s=re.sub(r'\(.*?\)|（.*?）','',s)
  s=re.sub(r'^(?:國立|直轄市立|市立|縣立|私立|財團法人|新北市立|臺北市立|桃園市立)','',s)
  for x in ['國民小學','國小部','國小','實驗小學','實驗學校']:s=s.replace(x,'')
  return re.sub(r'\s+','',s)
def valid(c,coord):
  return isinstance(coord,dict) and 21.7<float(coord.get('y',0))<26.5 and 119<float(coord.get('x',0))<123 and c in ['臺北市','新北市','桃園市','基隆市','新竹市','新竹縣','宜蘭縣']
def main():
  source=DATA.read_text(encoding='utf-8-sig')
  records=json.loads(source.split('=',1)[1].strip().rstrip(';'))
  geo=[]
  for ofs in range(0,4000,1000):
    qs=urllib.parse.urlencode({'where':'1=1','outFields':'*','outSR':4326,'returnGeometry':'true','resultOffset':ofs,'resultRecordCount':1000,'f':'json'})
    response=req(BASE+'?'+qs)
    if 'error' in response:raise Exception(response['error'])
    x=response.get('features',[]);geo.extend(x)
    print('下載國小GIS紀錄',ofs,len(x),flush=True)
    if len(x)<1000:break
  print('GIS總數',len(geo),flush=True)
  directory=req(DIR)
  print('官方名錄數',len(directory),flush=True)
  official_by_name=collections.defaultdict(list)
  for o in directory:
    c=city(o.get('縣市名稱'));n=name(o.get('學校名稱'))
    official_by_name[(c,n)].append(o)
  gis_by_name=collections.defaultdict(list);gis_by_code=collections.defaultdict(list)
  for f in geo:
    a=f['attributes'];c=city(a.get('縣市別'));n=name(a.get('學校名'))
    if valid(c,f.get('geometry')):
      gis_by_name[(c,n)].append(f)
      code=str(a.get('代碼','')).lstrip('0')
      if code:gis_by_code[(c,code)].append(f)
  result=[];counts=collections.Counter()
  for d in records:
    c=city(d['city']);n=name(d['school']);ois=official_by_name.get((c,n),[])
    chosen=[];method=''
    if len(ois)==1:
      code=str(ois[0].get('代碼','')).lstrip('0')
      cand=gis_by_code.get((c,code),[])
      if len(cand)==1:chosen=cand;method='學校代碼一致'
    if not chosen:
      cand=gis_by_name.get((c,n),[])
      if len(cand)==1:chosen=cand;method='縣市校名一致'
    if chosen:
      f=chosen[0];a=f['attributes'];p=f['geometry']
      d.update({'lat':round(float(p['y']),7),'lng':round(float(p['x']),7),'address':city(a.get('地址')),'official_school_name':a.get('學校名'),'moe_school_code':str(a.get('代碼')),'location_source':'110學年度國小公開GIS點位','location_match':method})
      counts['GIS已定位']+=1
      result.append([c,d['school'],'GIS已定位',method,d['address'],d['lat'],d['lng'],d['official_school_name']])
    elif d.get('lat') is not None and d.get('lng') is not None:
      counts['原有定位保留']+=1
      result.append([c,d['school'],'原有定位保留','原始地理編碼',d.get('address',''),d['lat'],d['lng'],''])
    else:
      counts['待確認']+=1
      result.append([c,d['school'],'待確認','',d.get('address',''),'','',''])
  DATA.write_text('window.SCHOOL_DATA = '+json.dumps(records,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
  with open('學校GIS核對.csv','w',encoding='utf-8-sig',newline='') as out:
    w=csv.writer(out);w.writerow(['縣市','開課表校名','狀態','比對方式','官方地址（110學年）','緯度','經度','GIS校名']);w.writerows(result)
  print('定位完成統計',dict(counts),flush=True)
  print('未定位學校',[(x[0],x[1]) for x in result if x[2]=='待確認'],flush=True)
if __name__=='__main__':main()

# run bulk GIS
