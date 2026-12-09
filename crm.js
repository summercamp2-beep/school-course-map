/* 此管理功能僅在操作的瀏覽器 localStorage 儲存。請勿記錄個資、機密或需跨人員共享的內容。 */
(function(){
'use strict';
const KEY='school-course-map-crm-v1';
const STATUSES=['尚未聯繫','已聯繫','洽談中','試辦中','已合作','暫緩'];
let store={};let cloudApi=null,cloudRole=null,localStore={};
try{const data=JSON.parse(localStorage.getItem(KEY)||'{}');if(data&&typeof data==='object'&&!Array.isArray(data))store=data}catch(e){}
localStore=store;
const id=d=>String(d.city||'')+'|'+String(d.moe_school_code||d.school_code||d.school);
const defaultStatus=d=>d.active?'已合作':'尚未聯繫';
const get=d=>store[id(d)]?.status||defaultStatus(d);
const modified=d=>store[id(d)]?.updated||'';
const notes=d=>Array.isArray(store[id(d)]?.notes)?store[id(d)].notes.slice():[];
async function commit(key,entry){
 const next={...store,[key]:entry};
 if(cloudApi){
   if(cloudRole==='viewer'){alert('此帳號為唯讀，不能修改紀錄。');return false}
   try{await cloudApi.write(key,entry)}catch(e){alert('雲端儲存失敗，資料未修改：'+e.message);return false}
   store=next;
 }else{
   try{localStorage.setItem(KEY,JSON.stringify(next));store=next;localStore=next}
   catch(e){alert('本機儲存失敗：'+e.message);return false}
 }
 window.dispatchEvent(new Event('school-crm-changed'));return true;
}
async function save(d,status){
 if(!STATUSES.includes(status))return false;
 const key=id(d),old=store[key]||{},entry={...old,status,updated:new Date().toISOString()};
 return commit(key,entry);
}
async function addNote(d,text){
 const note=String(text||'').trim();
 if(!note){alert('請輸入洽談紀錄內容。');return false}
 if(note.length>2000){alert('單筆洽談紀錄不可超過2000字。');return false}
 const key=id(d),old=store[key]||{};
 const arr=Array.isArray(old.notes)?old.notes.slice():[];
 if(arr.length>=100){alert('此學校已有100筆紀錄，請先匯出備份整理。');return false}
 arr.push({text:note,at:new Date().toISOString()});
 return commit(key,{...old,notes:arr,updated:new Date().toISOString()});
}
async function deleteNote(d,index){
 const key=id(d),old=store[key]||{},arr=Array.isArray(old.notes)?old.notes.slice():[];
 if(index<0||index>=arr.length)return false;
 if(!confirm('確定刪除此筆洽談紀錄？此動作無法復原。'))return false;
 arr.splice(index,1);return commit(key,{...old,notes:arr,updated:new Date().toISOString()});
}
function exportJSON(){
 const payload={type:'school-course-map-crm',version:1,exported_at:new Date().toISOString(),records:store};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='學校開發與洽談紀錄備份_'+new Date().toISOString().slice(0,10)+'.json';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function importJSON(file,known){
 if(!file)return;
 if(cloudApi){alert('請先登出雲端，再匯入本機備份；重新登入後可選擇上傳本機紀錄，避免覆蓋同仁資料。');return}
 if(file.size>5*1024*1024){alert('檔案超過5MB，無法匯入。');return}
 let payload;
 try{payload=JSON.parse(await file.text())}catch(e){alert('無法讀取 JSON 備份檔');return}
 if(payload.type!=='school-course-map-crm'||payload.version!==1||!payload.records||Array.isArray(payload.records)||typeof payload.records!=='object'){alert('不是本網站的開發進度備份檔');return}
 const valid=new Set(known.map(id)),incoming={};let ignored=0;
 for(const [key,val] of Object.entries(payload.records)){
   if(!valid.has(key)||!val||typeof val!=='object'||!STATUSES.includes(val.status)){ignored++;continue}
   const raw=val.notes==null?[]:val.notes;
   if(!Array.isArray(raw)||raw.length>100){ignored++;continue}
   const clean=[];
   for(const item of raw){
     if(item&&typeof item.text==='string'&&item.text.trim()&&item.text.length<=2000&&typeof item.at==='string')clean.push({text:item.text,at:item.at});
   }
   incoming[key]={status:val.status,updated:typeof val.updated==='string'?val.updated:'',notes:clean};
 }
 if(!confirm('匯入 '+Object.keys(incoming).length+' 所學校的開發狀態與洽談紀錄，會取代本瀏覽器的現有資料。確定嗎？'))return;
 try{localStorage.setItem(KEY,JSON.stringify(incoming));store=incoming;localStore=incoming;window.dispatchEvent(new Event('school-crm-changed'));alert('匯入完成：'+Object.keys(incoming).length+' 所學校'+(ignored?'；略過 '+ignored+' 筆無效資料':''))}
 catch(e){alert('匯入失敗，請檢查瀏覽器儲存權限')}
}
function attachCloud(snapshot,api,role){
 if(!snapshot||typeof snapshot!=='object'||!api||!['admin','editor','viewer'].includes(role))return;
 cloudApi=api;cloudRole=role;store=snapshot;
 window.dispatchEvent(new Event('school-crm-changed'));
}
function detachCloud(){
 cloudApi=null;cloudRole=null;store=localStore;
 window.dispatchEvent(new Event('school-crm-changed'));
}
const localSnapshot=()=>JSON.parse(JSON.stringify(localStore));
const isCloud=()=>!!cloudApi;
const canEdit=()=>!cloudApi||cloudRole==='admin'||cloudRole==='editor';
window.SCHOOL_CRM={statuses:STATUSES,id,get,modified,save,notes,addNote,deleteNote,exportJSON,importJSON,defaultStatus,attachCloud,detachCloud,localSnapshot,isCloud,canEdit};
})();