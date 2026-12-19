#!/usr/bin/env python3
"""v4 student-app changes: OMR-format bubble entry (30/screen), in-place taps, review/submit button, shift tab first, OMR view in results."""
p='static/assets/omr.js'; s=open(p,encoding='utf-8').read()
if '/*v4*/' in s: print('already v4'); raise SystemExit
def rep(a,b,cnt=1):
    global s
    assert a in s,'missing: '+a[:100]; s=s.replace(a,b,cnt)

# tabs: shift & set first
rep('[["answers","1. उत्तर · Answers"],["set","2. सेट / शिफ्ट"],["result","3. रिजल्ट · Result"]]','[["set","1. शिफ्ट / सेट"],["answers","2. उत्तर · Answers"],["result","3. रिजल्ट · Result"]]')
# hide the SEO text once the student starts using the tool
rep('/*v3*/let INT=false;ROOT.addEventListener("click",()=>{INT=true},{capture:true});','/*v3*//*v4*/let INT=false;ROOT.addEventListener("click",()=>{INT=true;document.body.classList.add("omr-in")},{capture:true});')
# progress bar element is reused (updated in place)
rep('const prog=el("span",{}),mark=()=>{prog.textContent="Answered "+count()+"/"+Q.length};','const prog=el("span",{}),pbar=el("i",{style:"width:0%"}),mark=()=>{prog.textContent="Answered "+count()+"/"+Q.length;pbar.style.width=Math.round(count()/Q.length*100)+"%"};')
rep('el("div",{class:"progbar"},el("i",{style:"width:"+Math.round(count()/Q.length*100)+"%"})),d.series?','el("div",{class:"progbar"},pbar),d.series?')
# new bubble screen
a=s.index('// ----- Bubble mode: 5 questions per screen -----'); b=s.index('function check(){clearTimeout(timer);save();')
s=s[:a]+'''// ----- Bubble mode: 30 questions per screen, laid out like the printed OMR sheet (taps update in place - no re-render, no scroll jump) -----
const CH=30,chunks=Math.ceil(Q.length/CH);let ci=0;const jb=[];
const chState=i=>{const p=Q.slice(i*CH,i*CH+CH),n=p.filter(q=>ans[q.qno]).length;return n===p.length?"d":n?"p":""};
const setRow=(row,qno)=>row.querySelectorAll(".ob").forEach(b=>{const on=ans[qno]===b.dataset.o;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});
const refresh=()=>{mark();jb.forEach((b,i)=>{b.className=chState(i)+(i===ci?" cur":"")})};
const tap=(q,o,row)=>{pick(q,o);setRow(row,q.qno);refresh()};
const rng=(a,b)=>Q[a].qno+"–"+Q[Math.min(b,Q.length-1)].qno;
const column=part=>el("div",{class:"ocol"},el("div",{class:"ohead"},el("b",{}),opts.map(o=>el("span",{},o))),part.map((q,i)=>{const row=el("div",{class:"orow"+(i%5===0&&i?" gap":""),"data-q":q.qno},el("b",{},q.qno),opts.map(o=>el("button",{class:"ob"+(o==="E"?" e":"")+(ans[q.qno]===o?" on":""),"data-o":o,"aria-pressed":ans[q.qno]===o?"true":"false","aria-label":"Question "+q.qno+" option "+o,on:{click:()=>tap(q,o,row)}},o)));return row}));
const toGrid=()=>{const g=document.getElementById("omr-grid");if(g)window.scrollTo({top:g.getBoundingClientRect().top+window.scrollY-58,behavior:"instant"})};
function drawB(sc){mark();const lo=ci*CH,part=Q.slice(lo,lo+CH),half=Math.ceil(part.length/2),last=ci===chunks-1;jb.length=0;
 const jmp=el("div",{class:"jmp"},Array.from({length:chunks},(_,i)=>{const b=el("button",{class:chState(i)+(i===ci?" cur":""),on:{click:()=>{ci=i;drawB(true)}}},Q[i*CH].qno+"–"+Q[Math.min(i*CH+CH,Q.length)-1].qno);jb.push(b);return b}));
 show(topbar(),note(),el("div",{class:"chunk"},el("div",{class:"ch"},el("span",{},"Q "+rng(lo,lo+CH-1)),el("span",{},(ci+1)+" / "+chunks)),el("div",{class:"ogrid",id:"omr-grid"},column(part.slice(0,half)),column(part.slice(half))),
   el("div",{class:"navrow3"},el("button",{class:"btn gh",disabled:ci===0,on:{click:()=>{ci--;drawB(true)}}},"‹ Prev"),el("button",{class:"btn or",on:{click:check}},"Review / Submit"),el("button",{class:"btn",disabled:last,on:{click:()=>{ci++;drawB(true)}}},"Next ›"))),
  el("div",{class:"muted",style:"margin:6px 0 4px"},"Jump to:"),jmp);if(sc)toGrid()}
function gotoQ(qno){const i=Q.findIndex(x=>x.qno===qno);ci=Math.max(0,Math.floor(i/CH));mode="bubble";drawB();const r=ROOT.querySelector('.orow[data-q="'+qno+'"]');if(r){r.scrollIntoView({block:"center"});r.classList.add("flash");setTimeout(()=>r.classList.remove("flash"),1800)}}
 '''+s[b:]
rep('on:{click:()=>{ci=Math.floor(Q.indexOf(q)/CH);mode="bubble";drawB()}}','on:{click:()=>gotoQ(q.qno)}')
# question mode: update the tapped card in place
rep('el("button",{class:o==="E"?"e":"","aria-pressed":a===o?"true":"false","aria-label":"Option "+o,on:{click:()=>{pick(q,o);drawQ(true)}}}','el("button",{class:o==="E"?"e":"","data-o":o,"aria-pressed":a===o?"true":"false","aria-label":"Option "+o,on:{click:ev=>{pick(q,o);const c=ev.currentTarget.closest(".qc"),v2=ans[q.qno];c.querySelectorAll(".bub button").forEach(x=>x.setAttribute("aria-pressed",v2===x.dataset.o?"true":"false"));c.classList.toggle("has",!!v2&&v2!=="E");c.classList.toggle("e",v2==="E");c.querySelector(".qh .muted").textContent=v2?"Selected: "+v2:"Not answered"}}}')
# OMR-sheet view helper (also used by Analyze)
rep('const commx=ls=>','''const omrSheetEl=(items,o)=>{o=o||{};const A=items.slice().sort((a,b)=>a.qno-b.qno),n=A.length,opts2=o.hasE?["A","B","C","D","E"]:["A","B","C","D"],per=Math.max(5,Math.ceil(n/6/5)*5),cols=Math.ceil(n/per);
 return el("div",{class:"osheet"},Array.from({length:cols},(_,c)=>el("div",{class:"ocol s"},el("div",{class:"ohead"},el("b",{}),opts2.map(x=>el("span",{},x))),A.slice(c*per,(c+1)*per).map((a,i)=>el("div",{class:"orow"+(i%5===0&&i?" gap":"")},el("b",{},a.qno),opts2.map(x=>{let k="ob s";if(a.selected===x){k+=o.analysis?(a.result==="correct"?" ok":a.result==="wrong"?" bad":" blu"):" on"}if(o.analysis&&a.correct===x&&a.selected!==x)k+=" key";return el("span",{class:k},x)}))))))};
const commx=ls=>''')
# analysis in OMR-sheet format
a=s.index('async function analysis(id,r,box){'); b=s.index('async function lb(')
s=s[:a]+'''async function analysis(id,r,box){box.replaceChildren(el("p",{class:"muted"},"Loading…"));try{const d=await api("/api/omr/exams/"+id+"/result/answers"),hasE=r.exam.marking.has_option_e;
 box.replaceChildren(el("div",{class:"legend"},el("span",{class:"g"},"● right"),el("span",{class:"r"},"● wrong"),el("span",{class:"b"},"● E / blank (green ring = correct key)")),omrSheetEl(d.answers,{hasE,analysis:true}))}catch(x){box.replaceChildren(el("p",{class:"err"},x.message))}}
'''+s[b:]
# downloads: OMR-format PDF / JPG with logo
rep('cv=await REPExport.renderAnalysis(r,a.answers)}else cv=await REPExport.renderCard(r);','cv=await REPExport.renderOMR(r,a.answers,{analysis:true})}else cv=await REPExport.renderOMR(r,r.my_answers||[],{analysis:false});')
# "Your OMR" card in the result
rep('  const cardTxt=()=>','''  const mine=r.my_answers||[],nAns=mine.filter(x=>x.selected&&x.selected!=="E").length,nE=mine.filter(x=>x.selected==="E").length,nBl=mine.filter(x=>!x.selected).length;
  const omrCard=mine.length?el("div",{class:"card"},el("h3",{class:"sec2",style:"margin-top:0"},"Your OMR · आपकी OMR"),el("div",{class:"meta"},el("span",{},nAns+" answered"),el("span",{},nE+" E"),el("span",{},nBl+" blank"),r.series?el("span",{},"Set "+r.series.code+" "+(r.series.symbol||"")):null),omrSheetEl(mine,{hasE:r.exam.marking.has_option_e}),el("p",{class:"muted"},"Exactly what you entered. Tap “Analyze my answers” below to see right / wrong against the key.")):null;
  const cardTxt=()=>''')
rep('   el("div",{class:"card"},el("div",{class:"btngrid"},','   omrCard,\n   el("div",{class:"card"},el("div",{class:"btngrid"},')
open(p,'w',encoding='utf-8').write(s); print('patched v4')
