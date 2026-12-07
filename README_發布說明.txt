台灣國小開課互動地圖｜GitHub Pages 使用說明

網站目前包含：北部七縣市、142筆國小開課紀錄、274班、3,867學生人次（115學年度第1學期）。
採 OpenStreetMap 真實街道底圖與 Leaflet，不需要 Base44 訊息額度。

【線上發布】
1. 登入 https://github.com 並建立一個 Public repository，建議命名 school-course-map。
2. 把本資料夾內的 index.html 和 data.js 上傳到儲存庫的最上層（不要只上傳 ZIP）。
3. 進入儲存庫 Settings → Pages。
4. Build and deployment → Source 選 Deploy from a branch。
5. Branch 選 main、資料夾選 /(root)，按 Save。
6. 網站網址通常是 https://你的GitHub帳號.github.io/school-course-map/ 。

【更新學校資料】
編輯 data.js 中的 window.SCHOOL_DATA 陣列，每所學校包含 city、school、classes、students、types、lat、lng。
新增校址前，請確實核對學校名稱及地址，取得精確經緯度後再填 lat、lng；未取得時請維持 null。
北部以外縣市可新增資料。若需要新縣市的區域彙整圖標，請在 index.html 的 CITIES 補上該縣市中心座標。

【地圖圖標說明】
目前學校資料缺少完整地址與經緯度，所以一個縣市顯示一個「🏫」聚合圖標，右上角是該縣市學校數。
聚合圖標位於縣市中心，並不是學校的真實校址；有核對 lat/lng 的學校會額外顯示獨立的 🏫 圖標。
點右側學校清單，可透過 Google 地圖搜尋該校實際位置。

【注意】
GitHub Pages 公開網站的 data.js 也對訪客可見。不要放個人姓名、學生資料、私人電話或機密業務資訊。
OpenStreetMap 地圖載入需連網並遵循其圖磚使用政策與授權標示。公共圖磚服務不保證商用大流量容量。
