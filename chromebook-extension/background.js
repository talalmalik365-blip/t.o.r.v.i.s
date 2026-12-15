const DEFAULTS={relayUrl:"",deviceName:"Chromebook",connected:false};
chrome.runtime.onInstalled.addListener(async()=>{const s=await chrome.storage.local.get(Object.keys(DEFAULTS));await chrome.storage.local.set({...DEFAULTS,...s});});
chrome.action.onClicked.addListener(()=>chrome.sidePanel.open({windowId:undefined}).catch(()=>{}));
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  (async()=>{
    if(msg.type==="STATUS"){const tabs=await chrome.tabs.query({});return {ok:true,tabs:tabs.map(t=>({id:t.id,title:t.title,url:t.url,active:t.active}))};}
    if(msg.type==="OPEN_URL"){if(!/^https?:\/\//i.test(msg.url||""))return {ok:false,error:"Only http/https URLs are allowed"};const t=await chrome.tabs.create({url:msg.url,active:true});return {ok:true,tabId:t.id};}
    if(msg.type==="FOCUS_TAB"){await chrome.tabs.update(Number(msg.tabId),{active:true});return {ok:true};}
    if(msg.type==="CLOSE_TAB"){await chrome.tabs.remove(Number(msg.tabId));return {ok:true};}
    if(msg.type==="TASK_UPDATE"){await chrome.storage.local.set({lastTask:{text:String(msg.text||"").slice(0,500),at:Date.now(),state:msg.state||"update"}});return {ok:true};}
    if(msg.type==="GET_TASK"){const x=await chrome.storage.local.get("lastTask");return {ok:true,task:x.lastTask||null};}
    return {ok:false,error:"Unknown command"};
  })().then(reply).catch(e=>reply({ok:false,error:e.message}));return true;
});