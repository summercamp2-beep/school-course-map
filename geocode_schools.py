#!/usr/bin/env python3
"""核對教育部114學年國小地址後，以 OSM Nominatim 定位；不確認的不畫圖釘。一次性任務；同步失敗時會自動 rebase。"""
import csv,io,json,re,time,urllib.request,urllib.parse
from pathlib import Path
P=Path('data.js')
URL="https://stats.moe.gov.tw/files/school/114/e1_new.json"
UA="TaiwanSchoolCourseMap/1.0 (https://github.com/summercamp2-beep/school-course-map)"
def download(url):
    req=urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"application/json"})
    with urllib.request.urlopen(req,timeout=35) as r:return r.read().decode("utf-8-sig")
def norm(s):return str(s).replace("台","臺").strip()
def clean_name(s):
    s=re.sub(r"（.*?）|\(.*?\)","",norm(s))
    for prefix in ("國立","市立","縣立","私立","財團法人"):s=s.removeprefix(prefix)
    for word in ("國民小學","國小部","國小","實驗教育學校"):s=s.replace(word,"")
    return re.sub(r"\s+","",s)
def locate(query):
    url="https://nominatim.openstreetmap.org/search?"+urllib.parse.urlencode({"q":query,"format":"jsonv2","limit":3,"countrycodes":"tw","addressdetails":1,"accept-language":"zh-TW"})
    try:return json.loads(download(url))
    except Exception as e:
        print("地理定位服務失敗",str(e)[:150]);return []
def valid(p,city,school):
    try:
        lat,lon=float(p["lat"]),float(p["lon"])
        if not (21.8<lat<26.5 and 119<lon<122.8):return False
        if p.get("addresstype") in ("city","state","county","municipality","town","village","suburb","quarter","district","neighbourhood"):return False
        text=norm(p.get("display_name",""))
        return (city in text or city.replace("臺","台") in p.get("display_name","")) and (clean_name(school) in clean_name(text) or p.get("addresstype") in ("house","building","amenity"))
    except (ValueError,KeyError):return False
def main():
    s=P.read_text(encoding="utf-8-sig")
    records=json.loads(s.split("=",1)[1].strip().rstrip(";"))
    official=json.loads(download(URL))
    lookup={}
    for o in official:
        c=re.sub(r"^\[.*?\]","",norm(o.get("縣市名稱","")))
        lookup.setdefault((c,clean_name(o.get("學校名稱",""))),[]).append(o)
    output=[]
    for d in records:
        city=norm(d["city"]);school=d["school"]
        if isinstance(d.get("lat"),(int,float)) and isinstance(d.get("lng"),(int,float)):
            output.append([city,school,"已定位",d.get("address","")]);continue
        matches=lookup.get((city,clean_name(school)),[])
        if len(matches)!=1:
            output.append([city,school,"校名待確認" if not matches else "同名待確認",""]);continue
        o=matches[0]
        address=re.sub(r"^\[.*?\]","",norm(o.get("地址","")))
        d["address"]=address
        d["official_school_name"]=o["學校名稱"]
        d["moe_school_code"]=o.get("代碼","")
        # 不超過1次/秒，查不到就保留為待確認
        time.sleep(1.3)
        candidates=[p for p in locate(address+" 台灣") if valid(p,city,school)]
        if not candidates:
            time.sleep(1.3)
            candidates=[p for p in locate(o["學校名稱"]+" "+city+" 台灣") if valid(p,city,school) and clean_name(school) in clean_name(p.get("display_name",""))]
        if candidates:
            p=candidates[0];d["lat"]=round(float(p["lat"]),7);d["lng"]=round(float(p["lon"]),7)
            output.append([city,school,"已定位",address])
        else:
            output.append([city,school,"座標待確認",address])
        # 防止工作流程中斷時遺失前面定位結果
        P.write_text("window.SCHOOL_DATA = "+json.dumps(records,ensure_ascii=False,indent=2)+";\n",encoding="utf8")
    P.write_text("window.SCHOOL_DATA = "+json.dumps(records,ensure_ascii=False,indent=2)+";\n",encoding="utf8")
    with open("定位結果.csv","w",newline="",encoding="utf-8-sig") as f:
        w=csv.writer(f);w.writerow(["縣市","學校","定位狀態","官方地址"]);w.writerows(output)
    from collections import Counter
    print("定位統計:",dict(Counter(row[2] for row in output)))
if __name__=="__main__":main()
