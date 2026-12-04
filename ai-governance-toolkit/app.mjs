import {defaults,sanitize,evaluate,checklist,encodeState,decodeState,markdownReport,LIGHTS,TRANSPARENCY} from './model.mjs';

const $=selector=>document.querySelector(selector);
let state=decodeState(location.search);
let noticeTimer;
const examples={
 admin:{context:'low',autonomy:'low',kind:'genai',light:'yellow'},
 education:{context:'medium',autonomy:'medium',kind:'genai',sensitive:true,transparency:true,light:'yellow'},
 imaging:{context:'high',autonomy:'high',kind:'samd',sensitive:true,transparency:true,light:'yellow'}
};
const descriptions={
 green:'僅模擬已有適用核准及驗收證據的使用階段。綠燈不會取消風險等級或醫材相關要求。',
 yellow:'Shadow Mode：在核准範圍內比較輸出，不讓結果介入實際作業決策。',
 red:'暫停與隔離實際作業，處理異常、替代流程及退場評估。改善後仍須重新驗證及核准。'
};
function notify(message){clearTimeout(noticeTimer);$('#notice').textContent=message;$('#notice').hidden=false;noticeTimer=setTimeout(()=>{$('#notice').hidden=true;},7000);}
function syncControls(){
 for(const key of ['context','autonomy','kind','cadence'])$('#'+key).value=state[key];
 for(const key of ['sensitive','external','security','outsourced','transparency'])$('#'+key).checked=state[key];
 document.querySelectorAll('[data-light]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.light===state.light)));
 $('#light-title').textContent=LIGHTS[state.light];$('#light-description').textContent=descriptions[state.light];
}
function render(updateURL=true){
 state=sanitize(state);syncControls();
 const result=evaluate(state),items=checklist(state),focused=document.activeElement?.id;
 const badge=$('#risk-badge');badge.className='risk-badge '+(result?.key||'pending');badge.textContent=result?.label||'待評估';
 $('#result-title').textContent=result?'先確認證據，再決定使用範圍。':'從左側的兩個選項開始。';
 $('#risk-reason').textContent=result?(result.escalated?`基礎矩陣：${result.base}。${result.reasons.join(' ')}`:'依示範矩陣試算；結果不等同法定風險分類或核准。'):'選擇情境影響與自主程度，即可查看示範政策下的試算結果。';
 $('#review').textContent=result?.review||'待完成基本選項';$('#cadence-result').textContent=result?.cadence||'待責任單位設定';
 $('#result-action').textContent=result?.action||'檢核表將依系統類型與附加條件產生。';
 for(const id of ['share','copy-markdown','download','print','clear-checks'])$('#'+id).disabled=!result;
 $('#progress').textContent=result?`${state.checked.length} / ${items.length} 項自我紀錄`:'尚未建立檢核表';
 const container=$('#checklist-items');container.replaceChildren();
 if(!items.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='尚未產生檢核表。請先選擇應用情境與自主程度，或載入一個虛構示範案例。';container.append(empty);}
 for(const item of items){
  const label=document.createElement('label');label.className='check-item';
  const input=document.createElement('input');input.type='checkbox';input.id='check-'+item.id;input.dataset.check=item.id;input.checked=state.checked.includes(item.id);
  const text=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('small');
  title.textContent=item.title;detail.textContent=item.detail;text.append(title,detail);label.append(input,text);container.append(label);
 }
 if(focused?.startsWith('check-'))document.getElementById(focused)?.focus({preventScroll:true});
 $('#print-content').textContent=markdownReport(state);
 if(updateURL)history.replaceState(null,'',location.pathname+'?'+encodeState(state)+location.hash);
}
$('#risk-form').addEventListener('change',()=>{
 for(const key of ['context','autonomy','kind'])state[key]=$('#'+key).value;
 for(const key of ['sensitive','external','security','outsourced','transparency'])state[key]=$('#'+key).checked;
 render();
});
$('#risk-form').addEventListener('submit',event=>event.preventDefault());
$('#cadence').addEventListener('change',()=>{state.cadence=$('#cadence').value;render();});
document.querySelectorAll('[data-light]').forEach(button=>button.addEventListener('click',()=>{state.light=button.dataset.light;render();}));
document.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>{state={...defaults(),...examples[button.dataset.example]};render();notify('已套用虛構案例，原本勾選已清除。');}));
$('#reset').addEventListener('click',()=>{state=defaults();render();notify('已重設全部選項與勾選。');});
$('#clear-checks').addEventListener('click',()=>{state.checked=[];render();notify('已清除檢核表勾選。');});
$('#checklist-items').addEventListener('change',event=>{const id=event.target.dataset.check;if(!id)return;state.checked=event.target.checked?[...state.checked,id]:state.checked.filter(value=>value!==id);render();});
async function copy(text,message){
 try{if(!navigator.clipboard?.writeText)throw new Error('Unavailable');await navigator.clipboard.writeText(text);notify(message);}
 catch{$('#copy-text').value=text;$('#copy-dialog').showModal();$('#copy-text').focus();$('#copy-text').select();}
}
$('#share').addEventListener('click',()=>{const url=new URL(location.href);url.search=encodeState(state);url.hash='';copy(url.href,'已複製分享連結，包含目前選項與勾選。');});
$('#copy-markdown').addEventListener('click',()=>copy(markdownReport(state),'已複製 Markdown 檢核表。'));
$('#close-copy').addEventListener('click',()=>$('#copy-dialog').close());
$('#download').addEventListener('click',()=>{
 const blob=new Blob([markdownReport(state)],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='ai-governance-readiness.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('已建立 Markdown 下載檔。');
});
$('#print').addEventListener('click',()=>window.print());
window.addEventListener('popstate',()=>{state=decodeState(location.search);render(false);});
render(false);
if(location.search&&new URLSearchParams(location.search).get('v')!=='1')notify('分享連結版本無效或不支援，已載入空白評估。');

const transparencyList=$('#transparency-topics');
for(const item of TRANSPARENCY){
 const article=document.createElement('article');article.className='transparency-topic';
 const heading=document.createElement('h3'),english=document.createElement('small'),detail=document.createElement('p');
 heading.textContent=item.title;english.textContent=item.en;detail.textContent=item.detail;
 article.append(heading,english,detail);transparencyList.append(article);
}
