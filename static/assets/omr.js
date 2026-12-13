/* RajSSO OMR checker – student app (served at /omr/). Generated from the tested exam-platform client; see scripts/build-omr-client.py */
(function(){"use strict";
if(!document.getElementById("omr-app"))return;

const API="",TK="omr_token",ROOT=document.getElementById("omr-app"),v=document.getElementById("omr-v"),out=document.getElementById("omr-out");let INT=false;ROOT.addEventListener("click",()=>{INT=true},{capture:true});
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k==="on")for(const ev in a.on)e.addEventListener(ev,a.on[ev]);else if(k==="class")e.className=a[k];else if(a[k]!=null&&a[k]!==false)e.setAttribute(k,a[k])}c.flat(9).forEach(x=>x!=null&&x!==false&&e.append(x instanceof Node?x:document.createTextNode(x)));return e};
const show=(...n)=>{v.replaceChildren(...n.flat(9).filter(Boolean));if(INT){const r=ROOT.getBoundingClientRect();if(r.top<0||r.top>200)window.scrollTo({top:window.scrollY+r.top-72,behavior:"instant"})}};
let tok=localStorage.getItem(TK)||"";
const setTok=t=>{tok=t||"";if(tok)localStorage.setItem(TK,tok);else localStorage.removeItem(TK);out.style.display=tok?"":"none"};out.style.display=tok?"":"none";
async function raw(path,opts={}){const h={...(opts.headers||{})};if(tok)h.Authorization="Bearer "+tok;if(opts.json!==undefined){h["Content-Type"]="application/json";opts.body=JSON.stringify(opts.json)}return fetch(API+path,{method:opts.method||"GET",headers:h,body:opts.body})}
async function api(path,opts={}){let r;try{r=await raw(path,opts)}catch{throw Object.assign(new Error("Network problem. Check your internet and try again."),{net:true})}
 const d=await r.json().catch(()=>({ok:false,error:"Unexpected server response"}));
 if(r.status===401&&tok){setTok("");home(false,"Session expired. Enter your details again to continue.");throw Object.assign(new Error("auth"),{auth:true})}
 if(!d.ok)throw Object.assign(new Error(d.error||"Error"),{status:r.status,data:d});return d}
const fail=(e,box)=>{if(e.auth)return;box.className="err";box.textContent=e.message};
const n2=x=>x===null||x===undefined?"-":Math.round(x*100)/100;
const steps=["Verify","Shift","Paper","Answers","Save","Result"];
const stepper=i=>el("div",{class:"stp"},steps.map((s,k)=>el("span",{class:k<i?"dn":k===i?"on":""},(k+1)+". "+s)));
const sym=(x,cls)=>x&&x.symbol_img?el("img",{class:"sy",src:x.symbol_img,alt:"symbol"}):el("span",{class:cls||"",style:"font-size:26px"},x&&x.symbol||"");
out.onclick=async()=>{try{await raw("/api/student/logout",{method:"POST"})}catch{}setTok("");home(false)};
const back=()=>el("button",{class:"lnk",on:{click:()=>home(false)}},"← All examinations");
const pad2=n=>String(n).padStart(2,"0");

/* ---------- home: public exam list (no login) ---------- */
async function home(auto=true,msg){show(el("p",{class:"muted"},"Loading…"));
 try{const d=await api("/api/omr/exams");
  const pref=String(ROOT.dataset.exam||new URLSearchParams(location.search).get("exam")||"").toLowerCase();if(pref&&auto&&!msg){const hit=d.exams.find(e=>String(e.id)===pref||String(e.name).toLowerCase().includes(pref));if(hit)return exam(hit.id)}if(d.exams.length===1)loadLive(d.exams[0].id);if(auto&&d.exams.length===1&&!msg)return exam(d.exams[0].id);
  show(msg?el("p",{class:"err"},msg):null,el("h2",{class:"sec",style:"margin-top:0"},"Check your answers"),el("p",{class:"muted"},"OMR से अपने उत्तर मिलाएँ — अंक और रैंक देखें. Predicted results are unofficial."),
   d.exams.length?d.exams.map(e=>el("button",{class:"sr",on:{click:()=>exam(e.id)}},el("div",{class:"sym"},e.submission_id?"✅":"📝"),el("div",{},el("b",{},e.name),el("div",{class:"muted",style:"font-style:normal"},[e.exam_date||"",e.status==="closed"?"· Submissions closed":"",e.submission_id?"· Saved":e.verification?"· "+e.verification.status:""].join(" "))))):el("div",{class:"card"},el("b",{},"अभी कोई परीक्षा खुली नहीं है"),el("p",{class:"muted"},"No examination is open right now. परीक्षा की उत्तर-कुंजी आते ही यहां OMR चेक शुरू हो जाएगा — कुछ देर बाद दोबारा देखें.")))}catch(x){if(!x.auth)show(el("p",{class:"err"},x.message))}}

const SUB={};let SETMODE="pre";
async function exam(id){show(el("p",{class:"muted"},"Loading…"));
 try{const d=await api("/api/omr/exams/"+id),e=d.exam,vr=d.verification;loadLive(id);
  SUB[id]=!!d.submission_id;
  if(d.submission_id)return result(id);
  if(e.status!=="open")return show(back(),el("div",{class:"card"},"Submissions are closed for this exam."));
  if(!d.signed_in||!vr||vr.status==="rejected")return verifyView(e,d,vr);
  if(vr.status==="pending")return pendingView(e,vr,d);
  sheet(id)}catch(x){if(!x.auth)show(back(),el("p",{class:"err"},x.message))}}
function tabs(id,active){return el("div",{class:"stp"},[["answers","1. उत्तर · Answers"],["set","2. सेट / शिफ्ट"],["result","3. रिजल्ट · Result"]].map(([k,l])=>el("button",{class:active===k?"on":"",disabled:k==="result"&&!SUB[id],on:{click:()=>goTab(k,id)}},l)))}
async function goTab(k,id){if(k==="set"){SETMODE=SUB[id]?"post":"pre";return chooseSet(id)}if(k==="result")return result(id);
 if(SUB[id]){try{await api("/api/omr/exams/"+id+"/edit-start",{method:"POST",json:{}});return sheet(id)}catch(x){if(x.status===409)return result(id);return}}sheet(id)}
async function loadLive(id){const box=document.getElementById("livep");if(!box)return;try{const r=await (await fetch(API+"/api/omr/exams/"+id+"/live")).json();if(!r.ok)return;
 box.replaceChildren(el("button",{class:"livepill",on:{click:()=>liveModal(r)}},el("i",{}),el("b",{},r.sheets.toLocaleString("en-IN"))," OMR sheets checked  ›"))}catch{}}
function liveModal(r){const max=Math.max(1,...r.shifts.map(s=>s.n)),tot=(r.gender.male+r.gender.female)||1;
 const m=el("div",{class:"md"},el("div",{style:"border-top-color:var(--o-pri)"},el("div",{class:"live"},"● LIVE · refreshed every 5 minutes · "+new Date(r.updated_at).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})),
  el("div",{class:"lgrid"},el("div",{class:"lc a"},el("small",{},"OMR SHEETS CHECKED"),el("b",{},r.sheets.toLocaleString("en-IN"))),el("div",{class:"lc b"},el("small",{},"STUDENTS SIGNED IN"),el("b",{},r.signed_in.toLocaleString("en-IN")))),
  el("h3",{},"By shift"),el("div",{class:"lgrid"},r.shifts.map((s,i)=>el("div",{class:"ls"},el("small",{},"Shift "+(i+1)+(s.shift_date?" · "+s.shift_date:"")+" · "+s.name),el("b",{},s.n),el("div",{class:"bar2"},el("i",{style:"width:"+Math.round(s.n/max*100)+"%"})),el("small",{},"♂ "+(s.male||0)+" · ♀ "+(s.female||0))))),
  r.categories.length?[el("h3",{},"By category"),r.categories.map(c=>el("div",{class:"cat"},el("span",{},c.name),el("div",{class:"bar2"},el("i",{style:"width:"+c.pct+"%"})),el("b",{},c.n.toLocaleString("en-IN")),el("em",{},c.pct+"%")))]:null,
  el("h3",{},"Male / Female"),el("div",{class:"mf"},el("i",{style:"width:"+Math.round(r.gender.male/tot*100)+"%"})),el("div",{class:"kv"},el("span",{style:"color:#2563eb"},"♂ Male "+r.gender.male+" ("+Math.round(r.gender.male/tot*100)+"%)"),el("span",{style:"color:#be185d;text-align:right"},"♀ Female "+r.gender.female+" ("+Math.round(r.gender.female/tot*100)+"%)")),
  el("button",{class:"btn big",on:{click:()=>m.remove()}},"Close")));ROOT.append(m)}

const examHead=e=>el("div",{class:"card"},el("b",{style:"font-size:17px"},e.name),el("div",{class:"meta"},el("span",{},e.total_questions+" questions"),el("span",{},e.max_marks+" marks"),el("span",{},e.duration_minutes+" min"),el("span",{},"Correct +"+e.marking.correct),el("span",{},"Wrong −"+e.marking.negative),e.marking.has_option_e?el("span",{},"Option E: "+e.marking.e_marks):null,e.max_submissions>1?el("span",{},"Edits: "+e.max_submissions+" submissions"):null),e.instructions?el("p",{style:"white-space:pre-wrap;font-size:14px"},e.instructions):null);
function studentCard(vr,e){const c=JSON.parse(localStorage.getItem("omr_card_"+e.id)||"{}"),f=[["Father's name",vr.father_name],["Date of birth",c.dob?c.dob.split("-").reverse().join("-"):null],["Gender",vr.gender],["Category",vr.category]].filter(x=>x[1]);
 return el("div",{class:"sc"},el("div",{class:"nm"},vr.name),el("div",{class:"meta"},el("span",{},"Roll No. "+(c.roll_no||(vr.roll_last4?"••••"+vr.roll_last4:"—"))),el("span",{},"Application No. "+(c.application_no||"••••"+vr.app_last4))),f.length?el("div",{class:"grid"},f.map(x=>el("div",{},el("small",{},x[0]),el("b",{},x[1])))):null,vr.exam_title?el("div",{class:"grid"},el("div",{class:"wide"},el("small",{},"Exam"),el("b",{},vr.exam_title))):null)}

/* ---------- verification (public) ---------- */
function verifyView(e,d,old){const vi=d.verify,off=vi.mode==="official",portal=vi.mode==="portal";
 const app=el("input",{placeholder:"Application No. (e.g. 2026XXXXXXXX)",autocomplete:"off",inputmode:"text","aria-label":"Application number"});
 const nm=el("input",{placeholder:"Your name (as on admit card)",autocomplete:"name"}),roll=el("input",{placeholder:"Roll number (if you have it)"}),proof=el("input",{placeholder:d.files_enabled?"Admit-card link (optional if you upload next)":"Downloaded admit-card link (Google Drive / https) *"});
 const sel=(ph,opts)=>el("select",{"aria-label":ph},el("option",{value:""},ph),opts.map(o=>el("option",{value:o[0]},o[1])));
 const dd=sel("Day",Array.from({length:31},(_,i)=>[pad2(i+1),i+1])),mm=sel("Month",["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m,i)=>[pad2(i+1),m])),yy0=new Date().getFullYear(),yy=sel("Year",Array.from({length:yy0-14-1949},(_,i)=>[String(yy0-15-i),yy0-15-i]));
 const err=el("p",{class:"err"}),cb=el("input",{type:"checkbox",id:"consent",style:"width:auto;margin:3px 10px 0 0"}),cap=el("input",{placeholder:"Type the text in the picture",autocomplete:"off",autocapitalize:"off"}),ci=el("div",{class:"ci"},"Loading…");let capId=null;
 const loadCap=async()=>{if(!vi.captcha)return;ci.textContent="Loading…";cap.value="";try{const r=await api("/api/omr/exams/"+e.id+"/captcha",{method:"POST"});capId=r.captcha_id;ci.replaceChildren(el("img",{src:r.image,alt:"captcha"}))}catch(x){capId=null;ci.textContent=x.message||"Could not load captcha"}};
 const go=async b=>{err.textContent="";if(!app.value.trim())return fail(new Error("Enter your application number"),err);if(!dd.value||!mm.value||!yy.value)return fail(new Error("Select your date of birth"),err);
  const dob=yy.value+"-"+mm.value+"-"+dd.value;b.disabled=true;
  try{const r=await api("/api/omr/exams/"+e.id+"/verify",{method:"POST",json:{application_no:app.value,dob,name:nm.value,roll_no:roll.value,proof_url:proof.value,captcha_id:capId,captcha_text:cap.value,consent:cb.checked}});
   if(r.token)setTok(r.token);localStorage.setItem("omr_card_"+e.id,JSON.stringify({application_no:app.value.trim().toUpperCase(),dob,roll_no:(r.card&&r.card.roll_no)||roll.value||null}));exam(e.id)}catch(x){fail(x,err);b.disabled=false;if(portal)loadCap()}};
 const btn=el("button",{class:"btn big",on:{click:()=>go(btn)}},portal?"Verify":"Continue");
 show(back(),el("div",{class:"vform"},el("div",{class:"heroform"},el("h2",{},e.name+" — OMR चेक"),el("p",{},"अपने उत्तर भरें, अंक और रैंक देखें। Fill your OMR answers. See your marks and rank.")),
  el("div",{},examHead(e),old&&old.note?el("div",{class:"warn"},"Previous request: "+old.note):null,
   el("label",{},"आवेदन संख्या · Application No."),app,el("label",{},"Date of birth जन्म तिथि"),el("div",{class:"dob"},dd,mm,yy),
   portal?null:[nm,roll],off&&vi.proof_required?proof:null,
   off?el("div",{class:"warn"},el("b",{},"Official admit-card verification. "),vi.api?"Your details are checked automatically with the official source.":"Download your admit card from the official website and attach its link (or upload it on the next screen). The admin confirms it.",vi.official_url?el("div",{style:"margin-top:6px"},el("a",{href:vi.official_url,target:"_blank",rel:"noopener"},"Open official admit-card page ↗")):null):null,
   vi.captcha?[el("label",{},"Captcha कैप्चा"),el("div",{class:"cap"},ci,el("button",{class:"btn gh",title:"New captcha","aria-label":"New captcha",on:{click:loadCap}},"↻")),cap]:null,
   portal?el("label",{style:"display:flex;align-items:flex-start;font-size:14.5px;margin:10px 0;background:#fff0fb;border:1px dashed #d9a7d4;border-radius:8px;padding:10px"},cb,vi.portal_note+" मैं अनुमति देता/देती हूँ।"):null,
   portal?el("details",{style:"font-size:13.5px"},el("summary",{style:"cursor:pointer;color:var(--o-pri)"},"What is saved?"),"Your name, father's name, category and your answers. Application number and date of birth are stored only as a secure hash. Never public, never sold."):null,
   err,btn,el("p",{class:"muted"},"Already registered? Enter the same details again to continue"+(vi.captcha?" (captcha not needed).":".")))));
 if(vi.captcha)loadCap()}

function pendingView(e,vr,d){const msg=el("p",{}),fi=el("input",{type:"file",accept:"image/jpeg,image/png,application/pdf"}),li=el("input",{placeholder:"Google Drive / file link (https://…)"});
 const up=async()=>{if(!fi.files[0])return;const fd=new FormData();fd.set("file",fi.files[0]);msg.className="muted";msg.textContent="Uploading…";try{const r=await raw("/api/omr/verifications/"+vr.id+"/proof",{method:"POST",body:fd}),j=await r.json();if(!j.ok)throw new Error(j.error);msg.className="okk";msg.textContent="Uploaded. The admin will review it."}catch(x){msg.className="err";msg.textContent=x.message}};
 const sendLink=async()=>{msg.className="muted";msg.textContent="Saving…";try{await api("/api/omr/verifications/"+vr.id+"/proof-link",{method:"POST",json:{url:li.value}});msg.className="okk";msg.textContent="Link saved. The admin will review it."}catch(x){msg.className="err";msg.textContent=x.message}};
 show(back(),stepper(0),examHead(e),studentCard(vr,e),el("div",{class:"card"},el("h2",{style:"margin-top:0"},"⏳ Verification pending"),el("p",{},"The admin will review your request. Come back later and enter the same application number and date of birth to continue."),
  d.files_enabled?[el("p",{class:"muted"},"Optional: upload your admit card (JPG/PNG/PDF, max 5 MB). Only the admin sees it."),fi,el("button",{class:"btn big gh",on:{click:up}},"Upload admit card")]:[el("p",{class:"muted"},"Optional: paste a link to your admit card (Google Drive → Share → Anyone with the link). Only the admin sees it."),li,el("button",{class:"btn big gh",on:{click:sendLink}},"Save admit-card link")],msg,el("button",{class:"btn big",on:{click:()=>exam(e.id)}},"Check status")))}

async function chooseSet(id){show(el("p",{class:"muted"},"Loading…"));try{const d=await api("/api/omr/exams/"+id),e=d.exam,list=d.shifts,post=SETMODE==="post";
 show(tabs(id,"set"),el("div",{class:"warn"},post?"Change your shift / set. Your saved answers stay the same and are re-scored against the set you choose."+" You have changes left: see below.":"Optional: if you already know your shift and set, choose it. Otherwise just enter your answers — your set is detected automatically."),
  el("h2",{class:"sec",style:"margin-top:0"},"Select your exam shift"),list.length?list.map((s,i)=>el("button",{class:"sr",on:{click:()=>series(e,s)}},el("div",{class:"sym"},"🕘"),el("div",{},el("b",{},"Shift "+(i+1)+" · "+s.name),s.shift_date?el("div",{class:"muted"},s.shift_date):null))):el("div",{class:"card"},"No shifts configured yet."))}catch(x){if(!x.auth)show(back(),el("p",{class:"err"},x.message))}}
async function series(e,s){show(el("p",{class:"muted"},"Loading…"));try{const d=await api("/api/omr/exams/"+e.id+"/shifts/"+s.id+"/series");
 show(el("button",{class:"lnk",on:{click:()=>chooseSet(e.id)}},"← Change shift"),el("h2",{class:"sec",style:"margin-top:0"},s.name+" — select your paper set"),el("p",{class:"muted"},"Match the set number, series code AND the symbol printed on your question booklet."),
  d.series.length?d.series.map(x=>el("button",{class:"sr",on:{click:()=>preview(e,s,x)}},el("div",{class:"sym"},sym(x)),el("div",{},el("b",{},(x.set_label?x.set_label+" · ":"")+"Series "+x.code),el("div",{class:"muted"},x.has_preview?"First-page preview available":"Tap to check")))):el("div",{class:"card"},"No paper series available for this shift yet."))}catch(x){if(!x.auth)show(back(),el("p",{class:"err"},x.message))}}
async function blobURL(path){const r=await raw(path);if(!r.ok)throw new Error("Could not load file");return URL.createObjectURL(await r.blob())}
async function preview(e,s,x){const img=el("img",{class:"pv",alt:"First page of question paper, series "+x.code}),err=el("p",{class:"err"}),post=SETMODE==="post";
 if(x.preview_url){img.src=x.preview_url;img.referrerPolicy="no-referrer";img.onerror=()=>err.textContent="Preview image could not be loaded. Match the series code and symbol printed on your booklet."}else if(x.has_preview)blobURL("/api/omr/preview/"+x.id).then(u=>img.src=u).catch(()=>err.textContent="Preview could not be loaded.");
 const conf=async yes=>{err.textContent="";try{if(!yes)return series(e,s);
  if(post){const r=await api("/api/omr/exams/"+e.id+"/change-set",{method:"POST",json:{series_id:x.id}});toast("Set changed · "+r.set_changes_left+" change(s) left");return result(e.id)}
  await api("/api/omr/exams/"+e.id+"/confirm-paper",{method:"POST",json:{confirmed:true,shift_id:s.id,series_id:x.id}});sheet(e.id)}catch(z){fail(z,err)}};
 show(el("button",{class:"lnk",on:{click:()=>series(e,s)}},"← Other sets"),el("div",{class:"card"},el("div",{style:"display:flex;gap:12px;align-items:center"},sym(x),el("div",{},el("b",{style:"font-size:22px;font-family:inherit"},(x.set_label?x.set_label+" · ":"")+"Series "+x.code),el("div",{class:"muted"},s.name)))),
  x.has_preview?img:el("div",{class:"warn"},"No first-page preview uploaded. Match the series code and symbol printed on your booklet."),
  x.has_pdf?el("button",{class:"lnk",on:{click:async()=>{try{window.open(x.paper_url||await blobURL("/api/omr/paper/"+x.id),"_blank","noopener")}catch{err.textContent="Could not open the paper PDF."}}}},"Open full question paper (PDF)"):null,
  el("div",{class:"warn"},"Check the series code, the printed symbol and the first questions. This is your own confirmation, not official verification."),err,
  el("button",{class:"btn big yes",on:{click:()=>conf(true)}},"Yes, this is my question paper. (हाँ, यही मेरा प्रश्नपत्र है)"),el("button",{class:"btn big no",on:{click:()=>conf(false)}},"No, this is not my question paper. (नहीं)"))}
const toast=m=>{const t=el("div",{class:"toast"},m);ROOT.append(t);setTimeout(()=>t.remove(),3200)};

/* ---------- answer entry: Bubble mode (OMR style) or Question mode ---------- */
async function sheet(id){show(el("p",{class:"muted"},"Loading your paper…"));
 let d;try{d=await api("/api/omr/exams/"+id+"/sheet")}catch(x){if(x.auth)return;if(x.status===409)return exam(id);return show(back(),el("p",{class:"err"},x.message))}
 const Q=d.questions,E=d.exam,hasE=E.marking.has_option_e,LK="omr_draft_"+id,att=d.attempt||{next:1,max:1};let ans={...d.answers};
 if(!Object.keys(ans).length&&att.next===1){try{ans=JSON.parse(localStorage.getItem(LK)||"{}")}catch{}}
 const hasText=Q.some(q=>q.text||Object.values(q.options).some(o=>o&&o.length>1));let mode=hasText?(localStorage.getItem("omr_mode")||"bubble"):"bubble";
 const opts=hasE?["A","B","C","D","E"]:["A","B","C","D"];let timer=null,st=el("span",{},"");
 const count=()=>Object.keys(ans).length,eCount=()=>Object.values(ans).filter(x=>x==="E").length;
 const save=async()=>{localStorage.setItem(LK,JSON.stringify(ans));st.textContent="Saving…";try{await api("/api/omr/exams/"+id+"/draft",{method:"PUT",json:{answers:ans}});st.textContent="Saved ✓"}catch(x){st.textContent=x.status===409?"Locked":"Offline – will retry"}};
 const later=()=>{localStorage.setItem(LK,JSON.stringify(ans));clearTimeout(timer);timer=setTimeout(save,900)};
 const prog=el("span",{}),mark=()=>{prog.textContent="Answered "+count()+"/"+Q.length};
 const pick=(q,o)=>{if(ans[q.qno]===o)delete ans[q.qno];else ans[q.qno]=o;mark();later()};
 const topbar=()=>el("div",{class:"topb"},el("div",{class:"progbar"},el("i",{style:"width:"+Math.round(count()/Q.length*100)+"%"})),d.series?el("span",{},"Series "+d.series.code+" ",d.series.symbol_img?el("img",{src:d.series.symbol_img,style:"height:20px;vertical-align:middle",alt:""}):(d.series.symbol||"")):el("span",{},"Set: auto-detect"),prog,st,att.max>1?el("span",{},"Submission "+att.next+" of "+att.max):null,
   hasText?el("span",{class:"mode"},el("button",{class:mode==="bubble"?"on":"",on:{click:()=>{mode="bubble";localStorage.setItem("omr_mode",mode);draw()}}},"Bubbles"),el("button",{class:mode==="question"?"on":"",on:{click:()=>{mode="question";localStorage.setItem("omr_mode",mode);draw()}}},"Questions")):null);
 const note=()=>el("div",{style:"padding:0"},tabs(id,"answers"),el("details",{class:"howto"},el("summary",{},"ℹ️ निर्देश · Instructions"),!d.set_known?el("div",{class:"warn"},"Your set (shift + series) is found automatically from your answers. Know it already? ",el("button",{class:"lnk",on:{click:()=>{SETMODE=SUB[id]?"post":"pre";chooseSet(id)}}},"Choose it now")):null,hasE?el("div",{class:"warn"},"Enter exactly what you filled on your OMR. E = you chose not to answer (E marks: "+E.marking.e_marks+"). A blank row uses the unattempted rule ("+E.marking.unattempted+")."):el("div",{class:"warn"},"Enter exactly what you marked on your OMR sheet. Tap a selected option again to clear it.")),att.next>1?el("div",{class:"warn"},"✏ Editing your saved answers — this will be submission "+att.next+" of "+att.max+"."):null);
 // ----- Bubble mode: 5 questions per screen -----
 const CH=5,chunks=Math.ceil(Q.length/CH);let ci=0;
 const chState=i=>{const p=Q.slice(i*CH,i*CH+CH),n=p.filter(q=>ans[q.qno]).length;return n===p.length?"d":n?"p":""};
 function drawB(){mark();const lo=ci*CH,part=Q.slice(lo,lo+CH),last=ci===chunks-1,rng=(a,b)=>Q[a].qno+"–"+Q[Math.min(b,Q.length-1)].qno;
  const body=el("div",{style:"padding:0 0 70px"},el("div",{class:"chunk"},el("div",{class:"ch"},el("span",{},"Q "+rng(lo,lo+CH-1)),el("span",{},(ci+1)+" / "+chunks)),
    ci>0?el("div",{class:"prevs"},"Q "+rng(lo-CH,lo-1)+":  "+Q.slice(lo-CH,lo).map(q=>ans[q.qno]||"–").join("   ")):null,
    part.map(q=>el("div",{class:"brow"},el("span",{class:"bn"},q.qno),opts.map(o=>el("button",{class:"bb"+(o==="E"?" e":"")+(ans[q.qno]===o?" on":""),"aria-pressed":ans[q.qno]===o?"true":"false","aria-label":"Question "+q.qno+" option "+o,on:{click:ev=>{pick(q,o);part.forEach(z=>{});drawB()}}},o)))),
    el("div",{class:"navrow"},el("button",{class:"btn gh",style:"min-width:56px",disabled:ci===0,on:{click:()=>{ci--;drawB()}}},"‹"),el("button",{class:"btn",style:"flex:1",on:{click:()=>{if(last)check();else{ci++;drawB()}}}},last?"Check & save →":"Next: Q "+rng((ci+1)*CH,(ci+1)*CH+CH-1)+" ›"))),
   el("div",{class:"muted"},"Tap a box to jump."),el("div",{class:"jmp"},Array.from({length:chunks},(_,i)=>el("button",{class:chState(i)+(i===ci?" cur":""),on:{click:()=>{ci=i;drawB()}}},Q[i*CH].qno))),
   el("button",{class:"btn big",on:{click:check}},"Check & save →"));
  const y=window.scrollY;show(topbar(),note(),body);window.scrollTo(0,y)}
 function check(){clearTimeout(timer);save();const un=Q.length-count();
  show(topbar(),el("div",{style:"padding:0 0 70px"},el("button",{class:"lnk",on:{click:()=>draw()}},"← Back to answers"),tabs(id,"answers"),el("h2",{class:"sec",style:"margin-top:0"},"Check with your OMR copy OMR से मिलान करें"),
   el("div",{class:"meta"},el("span",{},count()+" answered"),el("span",{},eCount()+" E"),el("span",{},un+" empty")),
   el("div",{class:"cg"},[0,1].map(c=>el("div",{},Q.slice(c*Math.ceil(Q.length/2),(c+1)*Math.ceil(Q.length/2)).map((q,i)=>el("div",{class:"cr"+(i%5===0&&i?" sep":""),on:{click:()=>{ci=Math.floor(Q.indexOf(q)/CH);mode="bubble";drawB()}}},el("b",{},q.qno),opts.map(o=>el("i",{class:(o==="E"?"e ":"")+(ans[q.qno]===o?"on":"")},o))))))),
   el("div",{style:"display:flex;gap:8px;margin-top:12px"},el("button",{class:"btn gh",style:"flex:1",on:{click:()=>draw()}},"← Back"),el("button",{class:"btn",style:"flex:1;background:var(--o-bad)",on:{click:()=>confirmModal()}},att.next>=att.max?"Final Submit":"Save"))))}
 // ----- Question mode (questions with their option text) -----
 const PER=10;let page=0;
 const card=q=>{const a=ans[q.qno],txt=!!(q.text||Object.values(q.options).some(x=>x&&x.length>1));return el("div",{class:"qc"+(a==="E"?" e":a?" has":"")+(q.cancelled?" cx":""),id:"q"+q.qno},el("div",{class:"qh"},el("b",{},"Q"+q.qno),el("span",{class:"muted",style:"font-style:normal"},a?"Selected: "+a:"Not answered")),q.text?el("div",{class:"qt2"},q.text):null,
   el("div",{class:"bub"+(txt?" txt":""),role:"group"},Object.keys(q.options).map(o=>el("button",{class:o==="E"?"e":"","aria-pressed":a===o?"true":"false","aria-label":"Option "+o,on:{click:()=>{pick(q,o);drawQ(true)}}},txt?[el("b",{},o),el("span",{},o==="E"?(q.options.E&&q.options.E!=="E"?q.options.E:"E – Not attempting (कोई उत्तर नहीं)"):q.options[o]||"")]:o))))};
 function drawQ(keep){mark();const pages=Math.ceil(Q.length/PER),y=window.scrollY;
  show(topbar(),note(),el("div",{style:"padding:0 0 70px"},Q.slice(page*PER,page*PER+PER).map(card)),
   el("div",{class:"nbar"},el("button",{class:"btn gh",disabled:page===0,on:{click:()=>{page--;drawQ()}}},"◀ Prev"),el("span",{style:"align-self:center;font-size:13px"},(page+1)+"/"+pages),el("button",{class:"btn gh",disabled:page>=pages-1,on:{click:()=>{page++;drawQ()}}},"Next ▶"),el("button",{class:"btn",on:{click:check}},"Review")));
  if(keep)window.scrollTo(0,y)}
 function draw(){if(mode==="bubble")drawB();else drawQ()}
 function confirmModal(){const un=Q.length-count(),last=att.next>=att.max,cb=el("input",{type:"checkbox",id:"cf",style:"width:auto;margin:3px 10px 0 0"}),err=el("p",{class:"err"}),sb=el("button",{class:"btn big",disabled:true,style:"background:var(--o-bad)"},last?"Submit final answers":"Save submission "+att.next+" of "+att.max);
  cb.onchange=()=>sb.disabled=!cb.checked;
  const warnTxt=att.max===1?"Please verify all your answers carefully against your original OMR sheet. Once you submit, you will not be able to change your answers. No second submission opportunity will be provided.":last?"This is your LAST submission (“"+att.next+" of "+att.max+"”). Please verify all your answers carefully against your original OMR sheet. After this you cannot change your answers.":"Submission "+att.next+" of "+att.max+". Check your answers against your OMR sheet. You can still change them later — "+(att.max-att.next)+" more edit(s) left.";
  const m=el("div",{class:"md",role:"dialog","aria-modal":"true"},el("div",{},el("h2",{style:"margin-top:0;color:var(--o-bad)"},last?"⚠ Final submission":"Save your answers"),el("div",{class:"warn",style:"font-weight:600"},warnTxt),
   el("div",{class:"kv"},el("span",{},"Examination"),el("b",{},E.name),el("span",{},"Shift"),el("b",{},d.series?d.series.shift_name:"Auto-detect"),el("span",{},"Paper set"),el("b",{},d.series?d.series.code+" "+(d.series.symbol||""):"Auto-detect from answers"),el("span",{},"Total questions"),el("b",{},Q.length),el("span",{},"Answered"),el("b",{},count()),el("span",{},"Unanswered"),el("b",{},un),el("span",{},"Option E selected"),el("b",{},eCount()),att.max>1?[el("span",{},"Submission"),el("b",{},att.next+" of "+att.max)]:null),
   el("label",{style:"display:flex;align-items:flex-start;font-size:14.5px;margin:12px 0"},cb,last||att.max===1?"I have checked all my answers against my OMR sheet. I understand that after final submission, I cannot change my answers or submit again.":"I have checked my answers against my OMR sheet."),err,sb,el("button",{class:"btn big gh",on:{click:()=>m.remove()}},"Go back and check")));
  sb.onclick=async()=>{sb.disabled=true;cb.disabled=true;err.className="muted";err.textContent="Saving… please do not close this page.";
   const IK="omr_idem_"+id+"_"+att.next;let key=localStorage.getItem(IK);if(!key){key="k"+(crypto.randomUUID?crypto.randomUUID().replace(/-/g,""):Date.now()+""+Math.random().toString(36).slice(2,12));localStorage.setItem(IK,key)}
   try{await api("/api/omr/exams/"+id+"/draft",{method:"PUT",json:{answers:ans}}).catch(()=>{});let r,tries=0;
    for(;;){try{r=await api("/api/omr/exams/"+id+"/submit",{method:"POST",json:{series_id:d.manual&&d.series?d.series.id:undefined,answers:ans,confirmed:true,idempotency_key:key}});break}catch(x){if(x.net&&++tries<4){err.textContent="Network problem, retrying safely ("+tries+"/3)…";await new Promise(z=>setTimeout(z,1500*tries));continue}throw x}}
    localStorage.removeItem(LK);localStorage.removeItem(IK);SUB[id]=true;m.remove();result(id,{saved:r.submission,detection:r.detection,counts:{answered:count(),e:eCount(),empty:Q.length-count()}})}catch(x){if(x.auth)return;err.className="err";err.textContent=x.message+(x.net?" Your answers are safe — tap Save again; a retry can never use up an extra submission.":"");if(x.status===409){m.remove();return exam(id)}sb.disabled=false;cb.disabled=false}};
  ROOT.append(m)}
 draw()}

/* ---------- result dashboard (score card, set, marks, ranks, analysis) ---------- */
const n4=x=>x===null||x===undefined?"-":(Math.round(x*10000)/10000).toFixed(4);
async function result(id,fresh){show(el("p",{class:"muted"},"Loading result…"));
 try{const [r,dd]=await Promise.all([api("/api/omr/exams/"+id+"/result"),api("/api/omr/exams/"+id).catch(()=>null)]);SUB[id]=true;loadLive(id);
  const at=r.attempts||{used:1,max:1,can_edit:false},ebox=el("p",{class:"err"}),vr=dd&&dd.verification;
  const editBtn=at.can_edit?el("button",{class:"btn big gh",on:{click:async()=>{try{await api("/api/omr/exams/"+id+"/edit-start",{method:"POST",json:{}});sheet(id)}catch(x){fail(x,ebox)}}}},"✏ Change answers ("+(at.max-at.used)+" left)"):null;
  if(!r.visible)return show(tabs(id,"result"),el("div",{class:"card",style:"text-align:center"},el("div",{style:"font-size:46px"},"🔒"),el("h2",{},"Saved"),el("p",{},"Submission ID: ",el("b",{},r.submission_id)),el("p",{class:"muted"},r.message||"Results are not published yet."),el("p",{class:"muted"},"Submission "+at.used+" of "+at.max),editBtn,ebox));
  const S=r.summary,E=r.exam,B=r.breakdown||{},sc=r.series,box=el("div"),ab=el("div"),msg=el("p",{class:"muted"});
  const pass=S.raw_score>=B.qualify_marks,attempted=S.correct+S.wrong,otherPen=Math.round((S.negative_marks-S.wrong*B.negative_each)*10000)/10000;
  const dl=async(t,kind)=>{msg.className="muted";msg.textContent="Preparing "+t.toUpperCase()+"…";try{if(!window.REPExport)throw new Error("Export library not loaded yet. Try again.");let cv;if(kind==="analysis"){const a=await api("/api/omr/exams/"+id+"/result/answers");cv=await REPExport.renderAnalysis(r,a.answers)}else cv=await REPExport.renderCard(r);const nm=(kind==="analysis"?"OMR-Analysis-":"OMR-Result-")+r.submission_id;REPExport.save(t==="pdf"?REPExport.toPDF(cv,E.name+" result"):await REPExport.toJPEG(cv),nm+"."+(t==="pdf"?"pdf":"jpg"));msg.className="okk";msg.textContent="Downloaded."}catch(x){msg.className="err";msg.textContent=x.message}};
  const share=async()=>{const text=(vr?vr.name+" — ":"")+E.name+": "+n4(S.raw_score)+" / "+n2(S.max_marks)+" (predicted)"+(r.ranks?" · rank "+r.ranks.overall.rank+" of "+r.ranks.overall.participants:"");try{if(navigator.share)await navigator.share({title:E.name,text,url:location.origin+"/omr/"});else{await navigator.clipboard.writeText(text+" "+location.origin+"/omr/");msg.className="okk";msg.textContent="Copied to clipboard."}}catch{}};
  show(tabs(id,"result"),fresh&&fresh.saved?el("div",{class:"okbox"},"✓ Saved सेव हो गया · Submission "+fresh.saved.attempts_used+" of "+fresh.saved.max_submissions+(fresh.counts?" · "+fresh.counts.answered+" answered · "+fresh.counts.e+" E · "+fresh.counts.empty+" empty":"")+(fresh.detection&&!fresh.detection.confident?" — we are not fully sure about your set, please check it below.":"")):null,
   vr?studentCard(vr,E):null,el("div",{class:"warn"},r.notice),
   el("div",{class:"card",style:"padding:12px"},
    el("div",{class:"scorehd"},el("div",{},el("small",{},E.name+" · SCORE CARD"),el("b",{},[r.shift_info&&r.shift_info.date,r.shift].filter(Boolean).join(" · "))),r.shift_info&&r.shift_info.no?el("span",{class:"chip2"},"Shift "+r.shift_info.no,el("em",{},"OF "+r.shift_info.of)):null),
    el("div",{class:"setcard"},el("small",{},"YOUR SET · आपका सेट"),el("div",{style:"display:flex;gap:12px;align-items:center;margin:6px 0"},sc?sym(sc):null,el("div",{},el("b",{style:"font-size:24px;font-family:inherit"},(sc&&sc.set_label)||(sc?"Series "+sc.code:"")),sc&&sc.set_label?el("div",{class:"muted"},"Series "+sc.code):null)),
     el("div",{class:"muted"},r.set.source==="auto"?"Best match — the website found this as your set · वेबसाइट ने यही आपका सेट पाया":"You chose this set"),
     r.set.changes_left>0?el("button",{class:"btn big gh",on:{click:()=>{SETMODE="post";chooseSet(id)}}},"Not your set? Choose your own ",el("small",{style:"display:block;color:var(--o-mut)"},"("+r.set.changes_left+" of "+r.set.max_changes+" left)")):el("p",{class:"muted"},"All set changes used.")),
    el("h3",{class:"sec2"},"Marks अंक"),
    el("div",{class:"raw"},el("small",{},"RAW MARKS"),el("b",{},n4(S.raw_score)),el("div",{},"out of "+n2(S.max_marks)),el("span",{class:"badge "+(pass?"g":"r")},pass?"✓ Above the qualifying marks":"Below the qualifying marks")),
    el("div",{class:"tiles"},[["Attempted (A–D)",attempted,""],["Correct",S.correct,"g"],["Wrong",S.wrong,"r"],["Marked E",S.option_e,"b"],["Left blank",S.unattempted,"o"]].map(t=>el("div",{class:"tile"},el("small",{},t[0]),el("b",{class:t[2]},t[1])))),
    el("div",{class:"calc"},el("div",{},el("span",{},"Marks for correct ("+S.correct+" × "+B.correct_each+")"),el("b",{class:"g"},"+"+n4(S.positive_marks))),el("div",{},el("span",{},"Negative: wrong answers ("+S.wrong+" × "+B.negative_expr+")"),el("b",{class:"r"},"−"+n4(S.wrong*B.negative_each))),otherPen>0.0001?el("div",{},el("span",{},"Other penalties (blank rule)"),el("b",{class:"r"},"−"+n4(otherPen))):null,
     el("div",{class:"bd2"},el("span",{},"Marks lost to negative marking"),el("b",{class:"r"},"−"+n4(S.negative_marks))),el("div",{class:"bd2"},el("span",{},"Final raw marks"),el("b",{},n4(S.raw_score))),el("div",{},el("span",{},"Normalised marks"),el("b",{style:"color:#b45309"},S.normalization_applied?n4(S.normalized_score):"Pending*"))),
    el("p",{class:"muted"},"Qualifying marks: "+E.qualify_percent+"% = "+n2(B.qualify_marks)+" of "+n2(S.max_marks)+" (on "+S.qualify_basis+" marks).")),
   r.ranks?el("div",{class:"card"},el("h3",{class:"sec2",style:"margin-top:0"},"Rank रैंक"),el("div",{class:"rankbig"},el("small",{},"OVERALL RANK (ALL SHIFTS, ALL SETS)"),el("div",{},el("b",{},r.ranks.overall.rank)," of "+r.ranks.overall.participants)),
    el("div",{class:"tiles2"},[r.ranks.category?[r.ranks.category.name||"Category",r.ranks.category]:null,r.ranks.gender?[r.ranks.gender.name||"Gender",r.ranks.gender]:null,r.ranks.category_gender?["Category + gender",r.ranks.category_gender]:null,["My shift",r.ranks.shift]].filter(Boolean).map(t=>el("div",{class:"tile"},el("small",{},t[0]),el("b",{},t[1].rank," ",el("em",{},"of "+t[1].participants))))),
    el("p",{class:"muted"},"Live ranks, updated with every save. "+(r.ranks.tie_policy==="earliest"?"Equal marks: whoever saved first ranks first.":"Equal marks share the same rank."))):null,
   S.normalization_applied?null:el("p",{class:"muted"},"* Normalised marks for your shift will be shown after the official normalization is entered by the admin."),
   el("div",{class:"card"},r.answers_visible?el("button",{class:"btn big",on:{click:()=>analysis(id,r,ab)}},"Analyze my answers"):null,
    r.answers_visible?el("div",{style:"display:flex;gap:8px;margin-top:8px"},el("button",{class:"btn gh",style:"flex:1",on:{click:()=>dl("pdf","analysis")}},"⬇ Analysis PDF"),el("button",{class:"btn gh",style:"flex:1",on:{click:()=>dl("jpg","analysis")}},"⬇ Analysis JPG")):null,
    el("div",{style:"display:flex;gap:8px;margin-top:8px"},el("button",{class:"btn gh",style:"flex:1",on:{click:()=>dl("pdf")}},"⬇ Result PDF"),el("button",{class:"btn gh",style:"flex:1",on:{click:()=>dl("jpg")}},"⬇ Result JPG")),el("button",{class:"btn big gh",on:{click:share}},"Share"),msg,ab,el("p",{class:"muted"},"Downloads exclude your application number and date of birth.")),
   editBtn,ebox,
   r.subjects.length?el("div",{class:"card"},el("h3",{style:"margin-top:0"},"Subject-wise performance"),el("div",{class:"tbw"},el("table",{class:"tb"},el("tr",{},["Subject","Qs","Tried","Right","Wrong","Skip","E","Acc%","Marks"].map(h=>el("th",{},h))),r.subjects.map(s=>el("tr",{},el("td",{},s.name),el("td",{},s.total),el("td",{},s.attempted),el("td",{},s.correct),el("td",{},s.wrong),el("td",{},s.blank),el("td",{},s.e_count),el("td",{},s.accuracy),el("td",{},n2(s.marks)+"/"+n2(s.max_marks))))))):null,
   r.ranks?el("div",{class:"card"},el("h3",{style:"margin-top:0"},"Leaderboard"),el("div",{id:"lb"}),el("div",{style:"display:flex;gap:6px;margin-top:6px"},el("button",{class:"btn gh",on:{click:()=>lb(id,"overall",1,r)}},"Overall"),el("button",{class:"btn gh",on:{click:()=>lb(id,"shift",1,r)}},"My shift"))):null,
   r.saves&&r.saves.length?el("div",{class:"card"},el("h3",{style:"margin-top:0"},"Your saves"),r.saves.map(x=>el("div",{class:"save"+(x.attempt_no===at.used?" cur":"")},el("i",{},x.attempt_no),el("span",{},new Date(x.submitted_at).toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})),el("b",{},x.attempt_no===1?(x.answered||"—")+" answered":(x.changed?x.changed+" changed":"no change"))))):null);
  if(r.ranks)lb(id,"overall",1,r)}catch(x){if(!x.auth)show(back(),el("p",{class:"err"},x.message))}}
// OMR-sheet style analysis: your bubbles + the answer key (green = right, red = wrong, blue = E / blank)
async function analysis(id,r,box){box.replaceChildren(el("p",{class:"muted"},"Loading…"));try{const d=await api("/api/omr/exams/"+id+"/result/answers"),A=d.answers.slice().sort((a,b)=>a.qno-b.qno),per=Math.ceil(A.length/4),hasE=r.exam.marking.has_option_e,opts=hasE?["A","B","C","D","E"]:["A","B","C","D"];
 const col=c=>el("div",{class:"ac"},el("div",{class:"ah"},el("span",{},"Q.No."),el("span",{},"ANSWER"),el("span",{},"KEY")),A.slice(c*per,(c+1)*per).map(a=>el("div",{class:"ar"},el("b",{},a.qno),el("span",{class:"ab"},opts.map(o=>el("i",{class:a.selected===o?"on":""},o))),el("em",{class:a.result==="correct"?"g":a.result==="wrong"?"r":"b"},a.correct||"–"))));
 box.replaceChildren(el("div",{class:"legend"},el("span",{class:"g"},"● right"),el("span",{class:"r"},"● wrong"),el("span",{class:"b"},"● E / blank")),el("div",{class:"agrid"},[0,1,2,3].map(col)))}catch(x){box.replaceChildren(el("p",{class:"err"},x.message))}}
async function lb(id,scope,page,r){const t=document.getElementById("lb");if(!t)return;try{let q="?scope="+scope+"&page="+page;if(scope==="shift"&&r)q+="&shift_id="+r.shift_id;
 const d=await api("/api/omr/exams/"+id+"/leaderboard"+q);
 t.replaceChildren(el("p",{class:"muted"},d.label+" · "+d.participants+" participants · highest "+n2(d.highest)+" · average "+n2(d.average)),el("div",{class:"tbw"},el("table",{class:"tb"},el("tr",{},["#","Name","Series","Score"].map(h=>el("th",{},h))),d.rows.map(x=>el("tr",{style:x.you?"background:#fff6e0;font-weight:700":""},el("td",{},x.rank),el("td",{},x.name+(x.you?" (you)":"")),el("td",{},(x.symbol||"")+" "+x.series),el("td",{},n2(x.score)))))),
  el("div",{class:"pgn"},el("button",{class:"btn gh",disabled:page<=1,on:{click:()=>lb(id,scope,page-1,r)}},"◀"),el("span",{},page+" / "+d.pages),el("button",{class:"btn gh",disabled:page>=d.pages,on:{click:()=>lb(id,scope,page+1,r)}},"▶")))}catch(x){t.replaceChildren(el("p",{class:"err"},x.message))}}
home();

})();
