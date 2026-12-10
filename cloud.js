/* Supabase 雲端同步：只有具 school_map_members 權限的帳號才能讀寫洽談紀錄。 */
(function(){
'use strict';
let client=null,user=null,role=null,crm=null,schools=[],busy=false,revisions={};
const returnUrl='https://summercamp2-beep.github.io/school-course-map/';
const arrivingFromEmail=/(?:^|[&#?])type=(invite|recovery)(?:&|$)/.test(location.hash+'#'+location.search);
let recoveryMode=arrivingFromEmail;
const $=id=>document.getElementById(id);
const note=message=>{if($('cloudNotice'))$('cloudNotice').textContent=message};
const show=()=>{
 const connected=!!user;
 $('cloudLogin').hidden=connected||!client;
 $('cloudUser').hidden=!connected;
 $('cloudConfigured').hidden=!!client;
 $('cloudWho').textContent=connected?user.email+'（'+({'admin':'管理員','editor':'編輯者','viewer':'唯讀'}[role]||role)+'）':'';
 $('cloudImportLocal').disabled=!connected||role==='viewer';
 $('cloudRefresh').disabled=!connected;
 if($('cloudPasswordSetup'))$('cloudPasswordSetup').hidden=!connected||!recoveryMode;
};
const makeClient=()=>{
 const config=window.SCHOOL_CLOUD_CONFIG||{};
 const url=String(config.url||'').trim(),key=String(config.publishableKey||'').trim();
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)||!key.startsWith('sb_publishable_')&&!key.startsWith('eyJ'))return null;
 if(!window.supabase?.createClient)return null;
 return window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
};
async function load(){
 if(!client||!user)return;
 const rows=[];
 for(let from=0;from<10000;from+=1000){
   const {data,error}=await client.from('school_map_records').select('school_key,status,notes,updated_at').order('school_key').range(from,from+999);
   if(error)throw error;
   rows.push(...(data||[]));if(!data||data.length<1000)break;
 }
 const dict={};revisions={};
 for(const row of rows){dict[row.school_key]={status:row.status,notes:Array.isArray(row.notes)?row.notes:[],updated:row.updated_at};revisions[row.school_key]=row.updated_at}
 crm.attachCloud(dict,{write},role);
 note('雲端已連線：已載入 '+rows.length+' 所學校的洽談資料。');
}
async function write(key,entry){
 if(!user||!['admin','editor'].includes(role))throw Error('目前帳號沒有修改權限');
 const payload={status:entry.status,notes:entry.notes||[],updated_by:user.id,updated_at:new Date().toISOString()};
 let data,error;
 if(revisions[key]){
   ({data,error}=await client.from('school_map_records').update(payload).eq('school_key',key).eq('updated_at',revisions[key]).select('updated_at').maybeSingle());
   if(!error&&!data)throw Error('其他同仁已更新此學校，請按「重新同步」取得最新資料後再修改。');
 }else{
   ({data,error}=await client.from('school_map_records').insert({...payload,school_key:key}).select('updated_at').single());
   if(error&&error.code==='23505')throw Error('其他同仁剛建立這所學校的紀錄，請先重新同步。');
 }
 if(error)throw error;
 revisions[key]=data.updated_at;
}
async function disconnect(){
 if(client)await client.auth.signOut();
 user=null;role=null;crm.detachCloud();show();note('已登出；現在使用此瀏覽器原有的本機紀錄。');
}
async function refreshLogin(){
 if(!client)return;
 try{
   const {data,error}=await client.auth.getUser();if(error||!data?.user){user=null;role=null;crm.detachCloud();show();return}
   const {data:membership,error:me}=await client.from('school_map_members').select('role').eq('user_id',data.user.id).maybeSingle();
   if(me)throw me;
   if(!membership){await client.auth.signOut();user=null;role=null;crm.detachCloud();show();note('此帳號尚未被協會管理員授權，已拒絕存取雲端紀錄。');return}
   user=data.user;role=membership.role;show();await load();
 }catch(e){note('雲端登入／讀取失敗：'+e.message)}
}

async function requestPasswordReset(){
 if(!client)return;
 const email=$('cloudEmail').value.trim();
 if(!email){note('先填寫管理員電子郵件，再按「忘記／尚未設定密碼」。');return}
 $('cloudForgot').disabled=true;
 try{
   const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:returnUrl});
   if(error)throw error;
   note('若帳號符合資格，將寄出密碼重設信。請打開最新信件，點擊連結回到地圖設定新密碼。');
 }catch(e){note('無法寄送重設信：'+e.message)}
 finally{$('cloudForgot').disabled=false}
}
async function changePassword(){
 if(!client||!user){note('請先使用新的邀請信或重設信開啟本地圖，再設定密碼。');return}
 const a=$('cloudNewPassword').value,b=$('cloudConfirmPassword').value;
 if(a.length<12){note('新密碼至少12個字元。');return}
 if(a!==b){note('兩次輸入的新密碼不一致。');return}
 $('cloudUpdatePassword').disabled=true;
 try{
   const {error}=await client.auth.updateUser({password:a});
   if(error)throw error;
   $('cloudNewPassword').value='';$('cloudConfirmPassword').value='';
   recoveryMode=false;show();note('密碼設定完成！你已登入學校雲端管理系統。');
 }catch(e){note('密碼設定失敗：'+e.message)}
 finally{$('cloudUpdatePassword').disabled=false}
}
async function login(){
 if(busy)return;
 const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;
 if(!email||!password){note('請填寫管理員邀請的電子郵件及密碼。');return}
 busy=true;$('cloudSignIn').disabled=true;note('正在確認登入權限…');
 try{
  const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;
  $('cloudPassword').value='';await refreshLogin();
 }catch(e){note('登入失敗：'+e.message)}
 finally{busy=false;$('cloudSignIn').disabled=false}
}
async function migrate(){
 if(!client||!user||role==='viewer')return;
 const local=crm.localSnapshot(),keys=Object.keys(local),known=new Set(schools.map(crm.id));
 const saved=keys.filter(k=>known.has(k)&&local[k]&&Array.isArray(local[k].notes)&&local[k].status);
 if(!saved.length){note('此瀏覽器沒有需要上傳的本機紀錄。');return}
 if(!confirm('將此瀏覽器 '+saved.length+' 所學校的本機紀錄匯入雲端？\n\n已存在的雲端學校紀錄不會被覆蓋。請先匯出本機備份。'))return;
 try{
   $('cloudImportLocal').disabled=true;
   for(let i=0;i<saved.length;i+=100){
     const slice=saved.slice(i,i+100).map(key=>({school_key:key,status:local[key].status,notes:local[key].notes,updated_at:local[key].updated||new Date().toISOString(),updated_by:user.id}));
     const {error}=await client.from('school_map_records').upsert(slice,{onConflict:'school_key',ignoreDuplicates:true});
     if(error)throw error;
   }
   await load();note('本機紀錄已提交雲端（既有雲端紀錄未覆蓋）。');
 }catch(e){note('匯入失敗：'+e.message)}
 finally{$('cloudImportLocal').disabled=false}
}
async function start(crmApi,allSchools){
 crm=crmApi;schools=allSchools;
 client=makeClient();show();
 if(arrivingFromEmail||location.hash.includes('error_code='))$('cloudPanel').open=true;
 if(location.hash.includes('error_code=otp_expired'))note('邀請／驗證信連結已失效。請先修正 Supabase URL Configuration，再重新發出邀請或使用密碼重設。');
 if(!client){note('雲端尚未設定：目前仍使用本機保存。請依 GitHub 的 CLOUD_SETUP.md 連接協會 Supabase 專案。');return}
 $('cloudSignIn').onclick=login;
 $('cloudForgot').onclick=requestPasswordReset;
 $('cloudUpdatePassword').onclick=changePassword;
 $('cloudCancelPassword').onclick=()=>{recoveryMode=false;show()};
 $('cloudPassword').addEventListener('keydown',e=>{if(e.key==='Enter')login()});
 $('cloudSignOut').onclick=disconnect;
 $('cloudRefresh').onclick=()=>load().catch(e=>note('同步失敗：'+e.message));
 $('cloudImportLocal').onclick=migrate;
 client.auth.onAuthStateChange((event)=>{
   if(event==='PASSWORD_RECOVERY'){recoveryMode=true;setTimeout(()=>refreshLogin(),0)}
   if(event==='SIGNED_OUT'){user=null;role=null;recoveryMode=false;crm.detachCloud();show()}
 });
 await refreshLogin();
 if(arrivingFromEmail&&user){recoveryMode=true;show();note('邀請／重設連結已驗證。請在「設定新的登入密碼」輸入新密碼並儲存。')}
}
window.SCHOOL_CLOUD={start,isConnected:()=>!!user,canEdit:()=>!user||role!=='viewer'};
})();