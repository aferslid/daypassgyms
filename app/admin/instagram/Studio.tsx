"use client";

import { useEffect, useRef, useState } from "react";
import { accessLabel, amenities, captionFor, defaultSelection, instagramHandle, makeZip, recentPrice, restrictions, type InstagramGym } from "@/lib/instagramContent";
import { slugify } from "@/lib/slugify";

type Group = { key: string; label: string; gyms: InstagramGym[] };
type Mode = "guide" | "spotlight";
type Slide = { type: "cover" | "gym" | "end"; gym?: InstagramGym };
const W = 1080, H = 1350;
const BLACK = "#11140F", LIME = "#C8F135", WHITE = "#F5F5EF";
const control = "rounded-lg border border-[#D6D6D0] bg-white px-3 py-2.5 text-sm font-bold";
const primary = "rounded-lg bg-[#C8F135] px-4 py-3 text-sm font-extrabold disabled:opacity-40";
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -0.18, 0.53, Math.PI * .83, Math.PI * 2.17); ctx.lineTo(0, .66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = BLACK;
  ctx.fillRect(-.34, -.21, .68, .10);
  ctx.fillRect(-.30, -.35, .13, .38);
  ctx.fillRect(.17, -.35, .13, .38);
  ctx.restore();
}

function font(ctx: CanvasRenderingContext2D, size: number, bold = true) {
  ctx.font = `${bold ? "800" : "400"} ${size}px Arial, sans-serif`;
}
function line(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, color = WHITE, size = 32, bold = true) {
  font(ctx, size, bold); ctx.fillStyle = color; ctx.fillText(t, x, y);
}
function fit(ctx: CanvasRenderingContext2D, t: string, size: number, maxWidth: number, min = 30) {
  font(ctx, size);
  while (ctx.measureText(t).width > maxWidth && size > min) font(ctx, --size);
  return size;
}
function wrap(ctx: CanvasRenderingContext2D, t: string, maxWidth: number) {
  const words = clean(t).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (ctx.measureText(current ? current+" "+word : word).width <= maxWidth) { current = current ? current+" "+word : word; continue; }
    if (current) { lines.push(current); current = ""; }
    for (const character of Array.from(word)) {
      if (current && ctx.measureText(current+character).width > maxWidth) { lines.push(current); current = ""; }
      current += character;
    }
  }
  if (current) lines.push(current);
  return lines;
}
function block(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, maxWidth: number, maxLines: number, color = WHITE, bold = true) {
  let lines: string[] = [];
  for (let n = size; n >= 23; n -= 2) {
    font(ctx, n, bold); lines = wrap(ctx,t,maxWidth); size = n;
    if (lines.length <= maxLines) break;
  }
  if (lines.length > maxLines) {
    lines = lines.slice(0,maxLines);
    let last = lines[maxLines-1];
    while (ctx.measureText(last+"…").width > maxWidth && last) last = last.slice(0,-1);
    lines[maxLines-1] = last+"…";
  }
  ctx.fillStyle = color;
  lines.forEach((v,i)=>ctx.fillText(v,x,y+i*size*1.14));
  return y+(lines.length-1)*size*1.14;
}
function coverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  const scale = Math.max(W/img.naturalWidth, H/img.naturalHeight);
  const w = img.naturalWidth*scale, h = img.naturalHeight*scale;
  ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
  const gradient = ctx.createLinearGradient(0,0,0,H);
  gradient.addColorStop(0,"rgba(0,0,0,.62)"); gradient.addColorStop(.4,"rgba(0,0,0,.24)"); gradient.addColorStop(1,"rgba(0,0,0,.96)");
  ctx.fillStyle=gradient; ctx.fillRect(0,0,W,H);
}
function render(canvas: HTMLCanvasElement, slide: Slide, destination: string, count: number, index: number, total: number, mode: Mode, image: HTMLImageElement | null) {
  canvas.width=W; canvas.height=H;
  const ctx=canvas.getContext("2d"); if(!ctx) return;
  ctx.textBaseline="top";
  ctx.fillStyle=BLACK; ctx.fillRect(0,0,W,H);
  const light = slide.type === "gym" && index % 2 === 1;
  if (light) { ctx.fillStyle = WHITE; ctx.fillRect(0,0,W,H); }
  if (slide.type==="cover" && image) coverImage(ctx,image);
  const ink=light?BLACK:WHITE, accent=light?"#546B00":LIME;
  const muted=light?"#4E5348":"#C9CDC0";
  drawPin(ctx,103,92,55,light?"#C8F135":LIME);
  line(ctx,"DayPassGyms",151,72,ink,34);
  line(ctx,mode==="spotlight"?"GYM SPOTLIGHT":"TRAVEL FITNESS GUIDE",72,195,accent,28);
  if(slide.type==="cover") {
    if (!image) {
      ctx.strokeStyle="#29301B"; ctx.lineWidth=3;
      for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(935,330,180+i*112,0,Math.PI*2);ctx.stroke();}
      drawPin(ctx,850,370,230,LIME);
    }
    block(ctx,"Where to train in",72,540,67,930,2,ink);
    block(ctx,destination,72,710,112,936,3,LIME);
    line(ctx,`${count} gym option${count===1?"":"s"} for your next trip.`,72,1100,ink,38);
  } else if(slide.type==="gym" && slide.gym) {
    const gym=slide.gym, label=accessLabel(gym) || "Check access";
    block(ctx,destination,72,255,37,935,2,muted,false);
    block(ctx,gym.name,72,365,76,936,3,ink);
    ctx.fillStyle=light?BLACK:LIME;ctx.fillRect(72,650,936,205);
    line(ctx,label==="Free trial"?"TRIAL ACCESS · CHECK ELIGIBILITY":"LISTED VISITOR ACCESS",104,676,light?LIME:BLACK,27);
    line(ctx,label,104,729,light?WHITE:BLACK,fit(ctx,label,91,870,35));
    const a=amenities(gym); const limits=restrictions(gym);
    if(a.length) block(ctx,a.join("  •  "),72,900,39,936,2,ink);
    const info=limits.length ? limits.join(" · ") : "Check current visitor conditions before going.";
    block(ctx,info,72,1004,34,936,3,muted,false);
    line(ctx,gym.price_verified_at?`Price/access checked ${gym.price_verified_at}`:"Price/access check date unavailable",72,1165,muted,26,false);
    if(limits.length) line(ctx,"Full visitor conditions in caption",72,1198,muted,23,false);
  } else {
    ctx.fillStyle=LIME;ctx.fillRect(0,270,W,790);
    block(ctx,"Your next workout is out there.",72,365,107,936,4,BLACK);
    block(ctx,"Find gyms. Compare visitor prices. Train while traveling.",72,846,46,936,3,BLACK,false);
    block(ctx,"Save this guide for your next trip.",72,1112,36,936,2,WHITE);
  }
  ctx.strokeStyle=light?"#D6D8CD":"rgba(255,255,255,.25)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(72,1233);ctx.lineTo(1008,1233);ctx.stroke();
  line(ctx,"DAYPASSGYMS.COM",72,1265,ink,27);
  const pages=`${String(index+1).padStart(2,"0")} / ${String(total).padStart(2,"0")}`;
  font(ctx,27);line(ctx,pages,1008-ctx.measureText(pages).width,1265,muted,27);
}

function save(blob: Blob, filename: string) {
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function jpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image export failed.")),"image/jpeg",.94));
}

export default function Studio({ groups, today }: { groups: Group[]; today: string }) {
  const [groupKey,setGroupKey]=useState(groups[0].key), [mode,setMode]=useState<Mode>("guide");
  const group=groups.find(g=>g.key===groupKey) || groups[0];
  const [chosen,setChosen]=useState<number[]>(()=>defaultSelection(groups[0].gyms,today));
  const [allowOlder,setAllowOlder]=useState(false), [confirmed,setConfirmed]=useState(false);
  const [slideIndex,setSlideIndex]=useState(0), [photo,setPhoto]=useState<HTMLImageElement|null>(null);
  const [customCaption,setCustomCaption]=useState<string|null>(null), [feedback,setFeedback]=useState(""), [exporting,setExporting]=useState(false);
  const [search,setSearch]=useState("");
  const ref=useRef<HTMLCanvasElement>(null), imageRequest=useRef(0);
  const selected=chosen.map(id=>group.gyms.find(g=>g.id===id)).filter((g):g is InstagramGym=>!!g);
  const destination=group.label;
  const slides: Slide[]=selected.length?(mode==="guide"?[{type:"cover"},...selected.map(g=>({type:"gym" as const,gym:g})),{type:"end"}]:[{type:"gym",gym:selected[0]}]):[];
  const active=Math.min(slideIndex,Math.max(0,slides.length-1));
  const caption=customCaption??captionFor(selected,destination,mode);
  const stale=selected.some(g=>!recentPrice(g,today));
  const handles=[...new Set(selected.map(g=>instagramHandle(g.instagram_url)).filter((h):h is string=>!!h))];
  const ready=!!slides.length&&(!stale||confirmed);
  const filename=(i:number)=>`daypassgyms-${slugify(group.label)||"destination"}-${String(i+1).padStart(2,"0")}.jpg`;
  useEffect(()=>{
    if(ref.current&&slides.length) render(ref.current,slides[active],destination,selected.length,active,slides.length,mode,photo);
  });
  const resetDraft=()=>{setSlideIndex(0);setCustomCaption(null);setConfirmed(false);setFeedback("");};
  function changeGroup(k:string) {
    const next=groups.find(g=>g.key===k);if(!next)return;
    setGroupKey(k);setChosen(defaultSelection(next.gyms,today,mode==="guide"?3:1));setAllowOlder(false);setSearch("");setPhoto(null);imageRequest.current++;resetDraft();
  }
  function changeMode(m:Mode) {setMode(m);setChosen(m==="spotlight"?chosen.slice(0,1):defaultSelection(group.gyms,today));resetDraft();}
  function toggle(id:number) {
    if(mode==="spotlight")setChosen([id]);
    else if(chosen.includes(id))setChosen(chosen.filter(x=>x!==id));
    else if(chosen.length<5)setChosen([...chosen,id]);
    resetDraft();
  }
  async function upload(file: File | undefined) {
    const version=++imageRequest.current;
    if(!file){setPhoto(null);return;}
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>15*1024*1024){setFeedback("Choose a JPG, PNG or WebP under 15 MB.");return;}
    const url=URL.createObjectURL(file);
    try {
      const img=new Image();img.src=url;await img.decode();
      if(img.naturalWidth*img.naturalHeight>36_000_000)throw Error();
      if(version===imageRequest.current){setPhoto(img);setFeedback("Cover photo loaded locally.");}
    } catch {if(version===imageRequest.current)setFeedback("Could not load this image. Try a smaller JPG.");}
    finally{URL.revokeObjectURL(url);}
  }
  async function download() {
    if(!ref.current||!ready||exporting)return;
    setExporting(true);setFeedback("");
    try{save(await jpeg(ref.current),filename(active));setFeedback("Image prepared for download.");}catch{setFeedback("Export failed. Try again.");}finally{setExporting(false);}
  }
  async function downloadPack() {
    if(!ready||exporting||!caption.trim()||caption.length>2200)return;
    setExporting(true);setFeedback("");
    try {
      const canvas=document.createElement("canvas");
      const files:{name:string;bytes:Uint8Array}[]=[];
      for(let i=0;i<slides.length;i++){
        render(canvas,slides[i],destination,selected.length,i,slides.length,mode,photo);
        files.push({name:filename(i),bytes:new Uint8Array(await (await jpeg(canvas)).arrayBuffer())});
      }
      files.push({name:"caption.txt",bytes:new TextEncoder().encode(caption)});
      if(handles.length)files.push({name:"suggested-tags.txt",bytes:new TextEncoder().encode(handles.join("\n"))});
      save(makeZip(files),`daypassgyms-${slugify(group.label)||"destination"}.zip`);
      setFeedback("Carousel and caption prepared for download.");
    } catch {setFeedback("Pack export failed. Try individual slides.");} finally {setExporting(false);}
  }
  async function copy(value:string,label:string) {
    try{await navigator.clipboard.writeText(value);setFeedback(label+" copied.");}catch{setFeedback("Could not copy. Select the text and copy manually.");}
  }
  const visible=group.gyms.filter(g=>(allowOlder||recentPrice(g,today)||chosen.includes(g.id))&&(!search||g.name.toLowerCase().includes(search.toLowerCase())));
  return <section className="space-y-5">
    {groups.length>1&&<label className="block rounded-xl border bg-white p-3 text-sm font-bold">Destination<select className={control+" ml-2 max-w-full"} value={groupKey} onChange={e=>changeGroup(e.target.value)}>{groups.map(g=><option key={g.key} value={g.key}>{g.label}</option>)}</select></label>}
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <section className="rounded-2xl border bg-white p-4 sm:p-5">
          <h2 className="text-xl font-black">1. Choose a format</h2>
          <div className="mt-3 flex flex-wrap gap-2">{([["guide","City carousel"],["spotlight","Gym spotlight"]] as const).map(([m,label])=><button key={m} aria-pressed={mode===m} onClick={()=>changeMode(m)} className={control+(mode===m?" !border-[#657B00] !bg-[#EDF7C8]":"")}>{label}</button>)}</div>
          {mode==="guide"&&<div className="mt-4"><label className="text-sm font-bold">Cover photo (optional)<input className="mt-2 block w-full text-sm" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value="";}} /></label><p className="mt-1 text-xs text-[#555]">Use your own or licensed travel photo. It stays in your browser.</p>{photo&&<button className="mt-2 text-sm font-bold underline" onClick={()=>{imageRequest.current++;setPhoto(null);}}>Remove photo</button>}</div>}
        </section>
        <section className="rounded-2xl border bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-black">2. Choose gyms</h2><span className="text-sm font-bold">{selected.length}/{mode==="guide"?5:1} selected</span></div>
          <p className="mt-2 text-xs text-[#555]">Auto-selects recently checked listings, prioritizing variety. No ranking or recommendation is implied.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3"><button className={control} onClick={()=>{setChosen(defaultSelection(group.gyms,today,mode==="guide"?3:1));resetDraft();}}>Auto-select</button><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={allowOlder} onChange={e=>setAllowOlder(e.target.checked)}/> Include older / undated access</label></div>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filter gyms by name" aria-label="Filter gyms by name" className="mt-3 w-full rounded-lg border px-3 py-2 text-sm"/>
          <div className="mt-3 max-h-[440px] space-y-2 overflow-auto">
            {visible.map(g=><label key={g.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${chosen.includes(g.id)?"border-[#657B00] bg-[#F6FBD9]":"border-[#E5E5E0]"}`}>
              <input className="mt-1" type={mode==="spotlight"?"radio":"checkbox"} name={mode==="spotlight"?"spotlight-gym":undefined} checked={chosen.includes(g.id)} disabled={mode==="guide"&&chosen.length>=5&&!chosen.includes(g.id)} onChange={()=>toggle(g.id)} />
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold">{g.name}</span><span className="mt-1 block text-xs text-[#555]">{accessLabel(g)} · {g.price_verified_at??"Undated"}{!recentPrice(g,today)?" · Recheck before posting":""}</span>{restrictions(g).length>0&&<span className="mt-1 block break-words text-xs text-[#555]">{restrictions(g).join(" · ")}</span>}</span>
            </label>)}
            {!visible.length&&<p className="text-sm text-[#555]">No matches. Include older listings to review them manually.</p>}
          </div>
          {stale&&<label className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-3 text-xs font-bold"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I have rechecked the older or undated access details before exporting.</label>}
        </section>
      </div>
      <section className="rounded-2xl border bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-black">3. Preview & export</h2><span className="text-xs text-[#555]">1080 × 1350</span></div>
        {slides.length>0?<><div className="mx-auto mt-4 max-w-[390px] overflow-hidden rounded-xl border bg-[#111]"><canvas ref={ref} className="block h-auto w-full" width={W} height={H} aria-label="Instagram post preview"/></div>
          <div className="mt-3 flex items-center justify-between gap-2"><button className={control+" disabled:opacity-35"} disabled={active===0} onClick={()=>setSlideIndex(active-1)}>← Previous</button><span className="text-sm font-bold">{active+1} / {slides.length}</span><button className={control+" disabled:opacity-35"} disabled={active===slides.length-1} onClick={()=>setSlideIndex(active+1)}>Next →</button></div>
          <div className="mt-3 flex flex-wrap gap-2">{slides.map((s,i)=><button key={i} className={control+(i===active?" !bg-[#EDF7C8]":"")} onClick={()=>setSlideIndex(i)} aria-pressed={i===active}>{s.type==="cover"?"Cover":s.type==="end"?"End":`Gym ${mode==="guide"?i:1}`}</button>)}</div>
          <button onClick={()=>void download()} disabled={!ready||exporting} className={primary+" mt-4 w-full"}>{exporting?"Exporting…":"Download current slide (JPG)"}</button>
          <button onClick={()=>void downloadPack()} disabled={!ready||exporting||!caption.trim()||caption.length>2200} className={control+" mt-2 w-full disabled:opacity-40"}>Download all slides + caption (ZIP)</button>
        </>:<div className="mt-4 rounded-xl bg-[#F2F2F0] p-8 text-center text-sm text-[#555]">Select at least one gym to generate a post.</div>}
      </section>
    </div>
    {selected.length>0&&<section className="rounded-2xl border bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-black">4. Caption</h2><span className={`text-xs ${caption.length>2200?"font-bold text-red-700":"text-[#555]"}`}>{caption.length} / 2,200 characters</span></div>
      <textarea className="mt-3 w-full rounded-xl border p-3 text-sm" rows={10} value={caption} onChange={e=>setCustomCaption(e.target.value)} aria-label="Instagram caption"/>
      {caption.length>2200&&<p className="mt-2 text-sm font-bold text-red-700">Caption is too long. Shorten it or select fewer gyms; keep visitor restrictions.</p>}
      <div className="mt-3 flex flex-wrap gap-2"><button className={primary} disabled={!ready||!caption.trim()||caption.length>2200} onClick={()=>void copy(caption,"Caption")}>Copy caption</button><button className={control} onClick={()=>setCustomCaption(null)}>Regenerate caption</button>{handles.length>0&&<button className={control} onClick={()=>void copy(handles.join(" "),"Gym handles")}>Copy suggested tags</button>}</div>
      {handles.length>0&&<p className="mt-3 break-words text-xs text-[#555]">Suggested accounts (verify before tagging): {handles.join(" · ")}</p>}
      <p className="mt-4 text-xs text-[#555]">Review prices, restrictions, and photo rights before publishing. Nothing is sent to Instagram automatically.</p>
    </section>}
    {feedback&&<p role="status" className="rounded-xl border bg-white p-3 text-sm font-bold">{feedback}</p>}
  </section>;
}
