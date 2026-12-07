/* 學校開發進度儲存在本機瀏覽器，不會上傳至公開 GitHub Pages；不收集個人資料。 */
(function(){
'use strict';
const KEY='school-course-map-crm-v1';
const STATUSES=['尚未聯繫','已聯繫','洽談中','試辦中','已合作','暫緩'];
let store={};
try{const parsed=JSON.parse(localStorage.getItem(KEY)||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))store=parsed}catch(e){}
const id=d=>String(d.city||'')+'|'+String(d.moe_school_code||d.school_code||d.school);
const defaultStatus=d=>d.active?'已合作':'尚未聯繫';
const get=d=>store[id(d)]?.status||defaultStatus(d);
const modified=d=>store[id(d)]?.updated||'';
function save(d,status){
 if(!STATUSES.includes(status))return false;
 const key=id(d),updated=new Date().toISOString();
 if(status===defaultStatus(d))delete store[key];
 else store[key]={status,updated};
 try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){alert('此瀏覽器無法儲存開發狀態，請先檢查瀏覽器儲存空間與隱私模式。');return false}
 window.dispatchEvent(new Event('school-crm-changed'));
 return true;
}
function exportJSON(){
 const payload={type:'school-course-map-crm',version:1,exported_at:new Date().toISOString(),records:store};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='學校開發進度備份_'+new Date().toISOString().slice(0,10)+'.json';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function importJSON(file,known){
 if(!file)return;
 if(file.size>2*1024*1024){alert('檔案超過2MB，無法匯入。');return}
 let payload;
 try{payload=JSON.parse(await file.text())}catch(e){alert('無法讀取 JSON 備份檔');return}
 if(payload.type!=='school-course-map-crm'||payload.version!==1||!payload.records||Array.isArray(payload.records)){alert('不是本網站的開發進度備份檔');return}
 const valid=new Set(known.map(id)),incoming={};let ignored=0;
 for(const [key,val] of Object.entries(payload.records)){
   if(!valid.has(key)||!val||!STATUSES.includes(val.status)){ignored++;continue}
   incoming[key]={status:val.status,updated:typeof val.updated==='string'?val.updated:''}
 }
 if(!confirm('匯入 '+Object.keys(incoming).length+' 筆開發狀態，會覆蓋此瀏覽器目前的狀態。確定繼續嗎？'))return;
 try{localStorage.setItem(KEY,JSON.stringify(incoming));store=incoming;window.dispatchEvent(new Event('school-crm-changed'));alert('匯入完成：'+Object.keys(incoming).length+' 筆'+(ignored?'，略過 '+ignored+' 筆無效資料':''))}catch(e){alert('寫入失敗，請檢查瀏覽器儲存權限')}
}
window.SCHOOL_CRM={statuses:STATUSES,get,modified,save,exportJSON,importJSON,defaultStatus};
})();