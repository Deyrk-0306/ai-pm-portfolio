// Independently authored educational policy. Not a regulatory classification.
export const POLICY_VERSION = 'demo-1';
export const CONTEXTS = {low:'低影響 · 行政／教學輔助',medium:'中影響 · 服務／資訊輔助',high:'高影響 · 臨床或重大權益決策'};
export const AUTONOMY = {low:'低自主 · 人工確認每個輸出',medium:'中自主 · 執行前由人覆核',high:'高自主 · 執行後由人監督'};
export const KINDS = {genai:'生成式 AI（GenAI）',ml:'傳統機器學習（ML）',samd:'醫材軟體情境（SaMD）',hybrid:'GenAI ＋ 醫材軟體情境'};
export const LIGHTS = {yellow:'黃燈 · 試用／靜默驗證',green:'綠燈 · 模擬已核准使用',red:'紅燈 · 暫停／退場評估'};
export const CADENCES = {unset:'待責任單位設定',monthly:'每月（示範選項）',quarterly:'每季（示範選項）',semiannual:'每半年（示範選項）',annual:'每年（示範選項）'};
export const RISKS = [
  {key:'low',label:'低風險',review:'由業務責任人確認用途與驗收標準，依組織程序審查。'},
  {key:'medium',label:'中風險',review:'建議跨職能審查，對齊資料、資安、人工覆核與責任邊界。'},
  {key:'high',label:'高風險',review:'建議加強獨立驗證、治理審查與上線前風險接受紀錄。'},
  {key:'restricted',label:'限制使用',review:'先限制實際作業使用，完成專案審查與適用許可確認；工具不授權使用。'}
];
// Conservative illustrative mapping; deliberately not an institutional matrix.
export const MATRIX = [[0,1,1],[1,1,2],[2,2,3]];
export function defaults(){return {context:'',autonomy:'',kind:'genai',sensitive:false,external:false,security:false,outsourced:false,transparency:false,light:'yellow',cadence:'unset',checked:[]};}
export function evaluate(state){
  if (!Object.hasOwn(CONTEXTS,state.context) || !Object.hasOwn(AUTONOMY,state.autonomy)) return null;
  const row=['low','medium','high'].indexOf(state.context),col=['low','medium','high'].indexOf(state.autonomy);
  const base=MATRIX[row][col];
  const escalation=state.security || (state.sensitive && state.external);
  const level=escalation?Math.max(base,2):base;
  return {...RISKS[level],level,base:RISKS[base].label,escalated:level>base,
    reasons:escalation?['有資安疑慮，或敏感資料涉及外部傳輸；本示範政策至少提高至高風險。']:[],
    cadence:state.light==='red'?'暫停實際作業；由責任單位設定改善與復用審查時點。':state.cadence==='unset'?'尚未指定監測週期；應依用途、驗證結果與適用要求制定。':CADENCES[state.cadence],
    action:state.light==='red'?'暫停與隔離，保留事件紀錄；修復後重新驗證及審查，不能自動復用。':state.light==='yellow'?'限核准的試驗範圍；Shadow Mode 輸出不介入實際決策，並保留比較紀錄。':'此為狀態模擬；須另有有效核准與證據，檢核完成不等於合規。'};
}
export const TRANSPARENCY_SOURCE = 'https://aicenter.mohw.gov.tw/AC/cp-7202-82645-208.html';
// Original paraphrases of public disclosure topics; English labels are working translations.
export const TRANSPARENCY = [
 ['t-output','輸出如何解讀','Output interpretation','說明輸出型態、單位與解讀方式，區分模型建議和專業判斷。'],
 ['t-purpose','預期用途與對象','Intended purpose','交代要解決的問題、使用者及適用情境。'],
 ['t-limits','不適用情境與警示','Limitations and warnings','列出使用邊界、例外情境與已知限制，讓使用者能辨識不當使用。'],
 ['t-development','資料與開發概況','Development and inputs','概述開發方式、資料來源範圍、重要輸入及代表性限制，不揭露敏感原始資料。'],
 ['t-fairness','公平性評估方式','Fairness assessment','解釋如何檢查群組差異，以及已知偏差與改善安排。'],
 ['t-external','獨立資料驗證','External validation','交代外部驗證的設計、資料分布、適用條件與證據限制。'],
 ['t-performance','可量測的表現','Quantitative performance','提供與用途相關的指標、測試範圍及不確定性，避免單一分數誤導。'],
 ['t-maintenance','使用中的維護與監測','Operational maintenance','說明支援責任、異常回應和部署後的效能追蹤方式。'],
 ['t-updates','更新後持續驗證','Updates and revalidation','規劃版本變更後的重新驗證、公平性追蹤與必要回退。']
].map(([id,title,en,detail])=>({id,title,en,detail}));
const BASE=[
 ['purpose','用途與邊界','列明預期用途、使用者、排除用途與可接受失敗情境。'],
 ['owner','責任與審查','指定業務責任人、獨立驗證者及審查角色，保留決議與風險接受紀錄。'],
 ['local','本地確效','以合成或適當授權資料規劃本地驗證，記錄代表性、指標與驗收準則。'],
 ['human','人工監督（Human-in-the-Loop）','設計可見的人工確認點、介入方式與覆核紀錄。'],
 ['monitor','監測與異常通報','定義指標、警戒門檻、監測週期、事件負責人與適用通報程序。'],
 ['change','版本與變更控制','對模型、Prompt、資料與介接變更進行影響評估、回歸驗證及回退規劃。'],
 ['exit','退場與權限撤除','規劃替代流程、介接與帳號移除、資料返還／刪除及適用紀錄保存。']
];
export function checklist(state){
  if(!evaluate(state))return [];
  const items=BASE.map(item=>[...item]);
  if(['genai','hybrid'].includes(state.kind))items.push(
   ['grounding','幻覺與來源測試','測試無根據生成、來源引用與缺漏資訊標示。'],
   ['bias','偏誤與差異分析','依使用情境定義群組與邊界案例，評估表現差異。'],
   ['injection','提示詞注入防護','以合成攻擊案例測試指令邊界、工具權限與敏感內容外洩。']);
  if(['samd','hybrid'].includes(state.kind))items.push(
   ['device','醫材適用性與研究審查','另行確認醫材屬性、預期用途、適用許可及是否需倫理／研究審查；工具不做核定。'],
   ['pccp','預定變更控制計畫（PCCP）','先確認法域及產品適用性；只有符合已核准計畫的變更才可依該計畫處理，否則走一般變更審查。']);
  if(state.sensitive)items.push(['privacy','敏感資料保護','確認處理依據、資料最小化、存取權限、保留期限與資料主體權益。']);
  if(state.external)items.push(['transfer','外部傳輸與供應商','盤點傳輸與儲存位置、次處理者、合約限制及刪除／返還安排。']);
  if(state.outsourced)items.push(['vendor','委外責任與退出安排','界定驗收證據、維運責任、變更通知與供應商退出時的移轉方式。']);
  if(evaluate(state).level>=2)items.push(['independent','獨立驗證與加強審查','將開發、驗證與風險接受分工，記錄殘餘風險及適用審查結論。']);
  if(state.transparency)items.push(...TRANSPARENCY.map(item=>[item.id,`透明性 · ${item.title}`,item.detail]));
  return items.map(([id,title,detail])=>({id,title,detail}));
}
export function sanitize(input){
 const state=defaults();
 for(const [key,allowed] of Object.entries({context:CONTEXTS,autonomy:AUTONOMY,kind:KINDS,light:LIGHTS,cadence:CADENCES}))if(typeof input[key]==='string'&&Object.hasOwn(allowed,input[key]))state[key]=input[key];
 for(const key of ['sensitive','external','security','outsourced','transparency'])state[key]=input[key]===true;
 const ids=new Set(checklist(state).map(item=>item.id));
 state.checked=Array.isArray(input.checked)?[...new Set(input.checked.filter(id=>ids.has(id)))]:[];
 return state;
}
export function encodeState(input){
 const s=sanitize(input),p=new URLSearchParams({v:'1',context:s.context,autonomy:s.autonomy,kind:s.kind,light:s.light,cadence:s.cadence});
 for(const key of ['sensitive','external','security','outsourced','transparency'])if(s[key])p.set(key,'1');
 if(s.checked.length)p.set('checks',[...s.checked].sort().join(','));
 return p.toString();
}
export function decodeState(query){
 const p=new URLSearchParams(query);if(p.get('v')!=='1')return defaults();
 const raw=Object.fromEntries(p);for(const key of ['sensitive','external','security','outsourced','transparency'])raw[key]=p.get(key)==='1';
 raw.checked=(p.get('checks')||'').split(',');return sanitize(raw);
}
export function markdownReport(input){
 const s=sanitize(input),r=evaluate(s);if(!r)return '';
 return ['# AI 治理準備檢核表','',`示範政策版本：${POLICY_VERSION}`,'用途：教育與治理規劃；不是法規分類、核准或合規證明。','',
 `- 情境：${CONTEXTS[s.context]}`,`- 自主程度：${AUTONOMY[s.autonomy]}`,`- 系統類型：${KINDS[s.kind]}`,`- 風險試算：${r.label}`,`- 治理狀態模擬：${LIGHTS[s.light]}`,`- 監測設定：${r.cadence}`,`- 審查建議：${r.review}`,
 `- 敏感資料：${s.sensitive?'是':'否'}`,`- 外部傳輸：${s.external?'是':'否'}`,`- 委外：${s.outsourced?'是':'否'}`,`- 資安疑慮：${s.security?'是':'否'}`,`- 九項透明性準備：${s.transparency?'納入（需確認適用性）':'未納入'}`,'','## 檢核紀錄','',
 ...checklist(s).map(item=>`- [${s.checked.includes(item.id)?'x':' '}] ${item.title}：${item.detail}`),'','## 公開透明性來源','',TRANSPARENCY_SOURCE,'九項內容為公開主題的原創摘要，英文為工作譯名；不是核准條文或認證判定。','','## 判讀限制','','勾選僅記錄自我聲明，並不取代證據、主管機關核准或專業審查。示範風險矩陣不能換算為 IMDRF I–IV 級或醫材許可。監測週期由使用者選定，不代表法定頻率。',''].join('\n');
}
