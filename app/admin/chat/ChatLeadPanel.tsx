"use client";
import {useEffect,useState} from "react";

export type Lead={gym_id:number|null;pass_type:string;stage:string;visit_confirmed:boolean;purchase_confirmed:boolean};
type RecordLead=Lead&{id:string;received_on:string;source_path:string};
type ReportRow={gym_id:number|null;gym_name:string|null;source_path:string|null;enquiries:number;recommendations:number;confirmed_visits:number;confirmed_purchases:number};

export function ChatLeadForm({id,lead,byLeadId=false,onSaved}:{id:string;lead:Lead;byLeadId?:boolean;onSaved:()=>void}){
  const [gym,setGym]=useState(lead.gym_id?.toString()??"");
  const [pass,setPass]=useState(lead.pass_type);
  const [stage,setStage]=useState(lead.stage);
  const [visit,setVisit]=useState(lead.visit_confirmed);
  const [purchase,setPurchase]=useState(lead.purchase_confirmed);
  const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState("");
  const qualified=stage==="qualified"||stage==="recommended";
  async function save(){
    if(busy)return;setBusy(true);setFeedback("");
    try{
      const res=await fetch("/api/admin/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,byLeadId,action:"lead",gym_id:gym.trim(),pass_type:pass,stage,visit_confirmed:qualified&&visit,purchase_confirmed:qualified&&purchase})});
      const data=await res.json();if(!res.ok)throw Error(data.error||"Could not save");
      setFeedback("Saved");onSaved();
    }catch(e){setFeedback(e instanceof Error?e.message:"Could not save");}finally{setBusy(false);}
  }
  return <div className="space-y-2 rounded-lg border border-[#ddd] bg-[#F7F7F5] p-3 text-xs">
    <div className="grid gap-2 sm:grid-cols-3">
      <label className="font-bold">Gym ID <input aria-label="Gym ID" value={gym} inputMode="numeric" onChange={e=>setGym(e.target.value)} placeholder="Optional" className="mt-1 w-full rounded-md border bg-white px-2 py-2 font-normal"/></label>
      <label className="font-bold">Pass requested<select value={pass} onChange={e=>setPass(e.target.value)} className="mt-1 w-full rounded-md border bg-white p-2 font-normal"><option value="unknown">Unknown</option><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option><option value="other">Other</option></select></label>
      <label className="font-bold">Inquiry status<select value={stage} onChange={e=>{setStage(e.target.value);if(!["qualified","recommended"].includes(e.target.value)){setVisit(false);setPurchase(false);}}} className="mt-1 w-full rounded-md border bg-white p-2 font-normal"><option value="unreviewed">Not assessed</option><option value="not_a_lead">Not a lead</option><option value="qualified">Qualified inquiry</option><option value="recommended">Gym recommended</option></select></label>
    </div>
    <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-1"><input type="checkbox" checked={visit} disabled={!qualified} onChange={e=>setVisit(e.target.checked)}/>Visit confirmed</label><label className="flex items-center gap-1"><input type="checkbox" checked={purchase} disabled={!qualified} onChange={e=>setPurchase(e.target.checked)}/>Purchase confirmed</label><button type="button" disabled={busy} onClick={()=>void save()} className="rounded-md border bg-white px-3 py-2 font-bold disabled:opacity-50">Save lead</button><span role="status">{feedback}</span></div>
    <p className="text-[#666]">Gym ID is the number at the end of its profile URL. Confirm visits and purchases only with evidence.</p>
  </div>;
}

export default function ChatLeadReport({version}:{version:number}){
  const [rows,setRows]=useState<ReportRow[]>([]),[records,setRecords]=useState<RecordLead[]>([]),[selected,setSelected]=useState<string|null>(null),[emailConfigured,setEmailConfigured]=useState<boolean|null>(null),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let cancelled=false;
    fetch("/api/admin/chat?report=1",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{if(!cancelled){setRows(data.rows??[]);setRecords(data.records??[]);setEmailConfigured(data.emailConfigured);setError("");}}).catch(()=>{if(!cancelled)setError("Could not load lead tracking.");});
    return()=>{cancelled=true;};
  },[version,refresh]);
  const totals=rows.reduce((a,r)=>({enquiries:a.enquiries+Number(r.enquiries),recommendations:a.recommendations+Number(r.recommendations),visits:a.visits+Number(r.confirmed_visits),purchases:a.purchases+Number(r.confirmed_purchases)}),{enquiries:0,recommendations:0,visits:0,purchases:0});
  const record=records.find(r=>r.id===selected);
  return <section className="space-y-3 rounded-xl border bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black">Chat leads</h2>{emailConfigured!==null&&<span className={emailConfigured?"text-sm font-bold text-green-700":"text-sm font-bold text-amber-700"}>{emailConfigured?"Email notifications configured":"Email notifications not configured"}</span>}</div>
    {error?<p role="alert" className="text-sm text-red-700">{error}</p>:<>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Qualified inquiries",totals.enquiries],["Gym recommendations",totals.recommendations],["Confirmed visits",totals.visits],["Confirmed purchases",totals.purchases]].map(([label,count])=><div key={label} className="rounded-lg bg-[#F7F7F5] p-3"><p className="text-xs font-bold text-[#555]">{label}</p><p className="text-2xl font-black">{count}</p></div>)}</div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-xs text-[#555]"><tr>{["Gym / destination","Inquiries","Recommended","Visits","Purchases"].map(h=><th key={h} className="px-2 py-2">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.gym_id??r.source_path??"other"} className="border-b"><td className="px-2 py-2 font-semibold">{r.gym_name??(r.gym_id?`Gym #${r.gym_id}`:r.source_path??"Other")}</td><td className="px-2 py-2">{r.enquiries}</td><td className="px-2 py-2">{r.recommendations}</td><td className="px-2 py-2">{r.confirmed_visits}</td><td className="px-2 py-2">{r.confirmed_purchases}</td></tr>)}</tbody></table>{rows.length===0&&<p className="py-2 text-sm text-[#666]">No qualified inquiries yet.</p>}</div>
      <details className="text-sm"><summary className="cursor-pointer font-bold">Follow-up records (latest 100)</summary><div className="mt-2 space-y-2"><select aria-label="Select lead follow-up" value={selected??""} onChange={e=>setSelected(e.target.value||null)} className="w-full rounded-lg border bg-white p-2"><option value="">Select an inquiry</option>{records.map(r=><option key={r.id} value={r.id}>{r.received_on} — {rows.find(x=>r.gym_id!==null&&x.gym_id===r.gym_id)?.gym_name??r.source_path} — {r.pass_type}</option>)}</select>{record&&<ChatLeadForm key={record.id} id={record.id} lead={record} byLeadId onSaved={()=>setRefresh(x=>x+1)}/>}</div></details>
      <p className="text-xs text-[#666]">One inquiry per conversation. Only manually qualified inquiries count. Records contain no visitor messages or email, and expire after 12 months.</p>
    </>}
  </section>;
}
