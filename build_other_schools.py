#!/usr/bin/env python3
"""北部其他國小位置：以公開GIS校名、代碼與114學年度官方名錄交叉核對。
僅代表未列入協會115-1開課清單，絕不推論學校沒有其他課程。
"""
import collections,json,re,urllib.parse,urllib.request
from pathlib import Path

GIS='https://services4.arcgis.com/qxKrACmhWOm9bbby/ArcGIS/rest/services/110學年度各級學校分布位置_國小/FeatureServer/0/query'
MOE='https://stats.moe.gov.tw/files/school/114/e1_new.json'
CITIES={'臺北市','新北市','桃園市','基隆市','新竹市','新竹縣','宜蘭縣'}
def load(url):
    url=urllib.parse.quote(url,safe=':/?=&%')
    req=urllib.request.Request(url,headers={'User-Agent':'TaiwanSchoolCourseMap/1.0 (https://github.com/summercamp2-beep/school-course-map)','Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=60) as res:return json.load(res)
def norm(s):
    return re.sub(r'^\[[^]]+\]','',str(s or '').replace('台','臺').strip())
def short(s):
    s=norm(s)
    s=re.sub(r'\(.*?\)|（.*?）','',s)
    s=re.sub(r'^(國立|直轄市立|市立|縣立|私立|財團法人)','',s)
    for x in ('國民小學','國小部','國小','實驗小學','實驗學校'):s=s.replace(x,'')
    return re.sub(r'\s+','',s)
def school_code(c):
    return str(c or '').strip().lstrip('0')
def main():
    current=json.loads(Path('data.js').read_text('utf-8-sig').split('=',1)[1].strip().rstrip(';'))
    active_codes={(norm(d['city']),school_code(d.get('moe_school_code'))) for d in current if d.get('moe_school_code')}
    active_names={(norm(d['city']),short(d.get('official_school_name') or d.get('school'))) for d in current}
    # 找得到名字但缺代碼者，也採其校名排除
    official=load(MOE)
    official_codes={(norm(d.get('縣市名稱')),school_code(d.get('代碼'))) for d in official}
    result=[];source=[]
    for offset in range(0,4000,1000):
        q=urllib.parse.urlencode({'where':'1=1','outFields':'*','outSR':4326','returnGeometry':'true','resultOffset':offset,'resultRecordCount':1000,'f':'json'})
        chunk=load(GIS+'?'+q).get('features',[])
        source.extend(chunk)
        if len(chunk)<1000:break
    seen=set();counts=collections.Counter()
    for obj in source:
        attrs=obj.get('attributes') or {};geo=obj.get('geometry') or {}
        city=norm(attrs.get('縣市別'))
        if city not in CITIES:continue
        code=school_code(attrs.get('代碼'));sch=attrs.get('學校名') or ''
        key=(city,code or short(sch))
        if key in seen:continue
        seen.add(key)
        lat,lng=geo.get('y'),geo.get('x')
        if not isinstance(lat,(float,int)) or not isinstance(lng,(float,int)) or not 21.8<lat<26.5 or not 119<lng<123:continue
        if (city,code) in active_codes or (city,short(sch)) in active_names:
            counts['已有協會紀錄']+=1
            continue
        # 避免將已停辦或更名且不在114名錄的110學年舊學校放上地圖
        if (city,code) not in official_codes:
            counts['不在114官方名錄']+=1
            continue
        result.append({'city':city,'school':sch,'lat':round(lat,7),'lng':round(lng,7),
          'address':norm(attrs.get('地址')),'school_code':code,'status':'無協會開課紀錄',
          'location_source':'110學年度國小公開GIS點位','verified_schoollist':'114學年度教育部國小名錄'})
        counts['其他學校']+=1
    result.sort(key=lambda x:(x['city'],x['school']))
    Path('other-schools.js').write_text('window.OTHER_SCHOOLS = '+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    print('來源GIS筆數',len(source),'已有開課學校',len(current),'其餘學校',len(result),dict(counts),flush=True)
    print('各縣市',dict(collections.Counter(d['city'] for d in result)),flush=True)
if __name__=='__main__':main()

# trigger once
