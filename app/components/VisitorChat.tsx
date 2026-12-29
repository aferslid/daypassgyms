"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X, Trash2 } from "lucide-react";

type Message={id:string;sender:"visitor"|"admin";body:string;at:string};
const errorText="Chat is unavailable right now. Please try again or email us at contact@daypassgyms.com.";
function time(at:string){return new Date(at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});}

export default function VisitorChat(){
  const path=usePathname();
  const [open,setOpen]=useState(false),[ready,setReady]=useState(false),[messages,setMessages]=useState<Message[]>([]),[status,setStatus]=useState("open"),[draft,setDraft]=useState(""),[email,setEmail]=useState(""),[website,setWebsite]=useState(""),[pending,setPending]=useState(false),[error,setError]=useState("");
  const launcher=useRef<HTMLButtonElement>(null), input=useRef<HTMLTextAreaElement>(null), end=useRef<HTMLDivElement>(null), busy=useRef(false), pendingId=useRef<{text:string;id:string}|null>(null);
  const hidden=path===null||/^\/(admin|map)(\/|$)/.test(path);
  const active=open&&!hidden;
  useEffect(()=>{
    if(!active)return;
    let cancelled=false;
    setReady(false);setError("");
    const controller=new AbortController();
    fetch("/api/chat",{cache:"no-store",signal:controller.signal}).then(async res=>{if(!res.ok)throw Error();return res.json();}).then(data=>{if(!cancelled){setMessages(data.messages??[]);setStatus(data.status??"open");setReady(true);input.current?.focus();}}).catch(()=>{if(!cancelled)setError(errorText);});
    return ()=>{cancelled=true;controller.abort();};
  },[active]);
  useEffect(()=>{
    if(!active||!ready||messages.length===0)return;
    let cancelled=false;let inFlight=false;
    const controller=new AbortController();
    async function poll(){if(document.hidden||busy.current||inFlight)return;inFlight=true;try{const res=await fetch("/api/chat",{cache:"no-store",signal:controller.signal});if(res.ok){const data=await res.json();if(!cancelled&&!busy.current){setMessages(data.messages??[]);setStatus(data.status??"open");}}}catch{}finally{inFlight=false;}}
    const interval=window.setInterval(poll,15000);
    document.addEventListener("visibilitychange",poll);
    return()=>{cancelled=true;controller.abort();window.clearInterval(interval);document.removeEventListener("visibilitychange",poll);};
  },[active,ready,messages.length>0]);
  useEffect(()=>{if(active)end.current?.scrollIntoView({block:"nearest",behavior:"instant"});},[active,messages.length]);
  useEffect(()=>{if(!active)return;const fn=(e:KeyboardEvent)=>{if(e.key==="Escape"){setOpen(false);launcher.current?.focus();}};window.addEventListener("keydown",fn);return()=>window.removeEventListener("keydown",fn);},[active]);
  async function send(e:React.FormEvent){
    e.preventDefault();const text=draft.trim();if(!ready||busy.current||!text)return;
    busy.current=true;setPending(true);setError("");
    if(pendingId.current?.text!==text)pendingId.current={text,id:crypto.randomUUID()};
    try{const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:pendingId.current.id,message:text,email,path,website})});const data=await res.json();if(!res.ok)throw Error(data.error||errorText);setMessages(data.messages??[]);setStatus(data.status??"open");setDraft("");setEmail("");pendingId.current=null;}catch(err){setError(err instanceof Error?err.message:errorText);}finally{busy.current=false;setPending(false);input.current?.focus();}
  }
  async function remove(){if(busy.current||!window.confirm("Delete this conversation and its messages?"))return;busy.current=true;setPending(true);setError("");try{const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete"})});if(!res.ok)throw Error();setMessages([]);setStatus("open");setDraft("");setEmail("");pendingId.current=null;}catch{setError("Could not delete the conversation. Please try again.");}finally{busy.current=false;setPending(false);}}
  if(hidden)return null;
  return <div className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 z-[1100] flex flex-col items-end gap-3 sm:right-6">
    {active&&<section aria-label="Chat with DayPassGyms" className="flex max-h-[calc(100dvh-92px-env(safe-area-inset-bottom))] w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[#d6d6d0] bg-white text-[#111] shadow-2xl">
      <header className="flex items-center justify-between bg-[#0C0C0C] px-4 py-3 text-white"><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#C8F135] text-[#111]"> <MessageCircle size={21}/></span><div><h2 className="text-sm font-bold">Chat with DayPassGyms</h2><p className="text-xs text-[#b8b8b8]">Replies when we're available</p></div></div><button type="button" aria-label="Close chat" onClick={()=>{setOpen(false);launcher.current?.focus();}} className="rounded-lg p-2 hover:bg-white/10"><X size={20}/></button></header>
      <div className="min-h-[112px] flex-1 space-y-3 overflow-y-auto bg-[#F7F7F5] p-4" role="log" aria-live="polite" aria-label="Conversation">
        <p className="max-w-[94%] rounded-xl rounded-tl-sm bg-white p-3 text-sm leading-relaxed shadow-sm">Hey! 👋 Looking for a gym while traveling, or spotted something we should update? Send us a message.</p>
        {messages.map(m=><div key={m.id} className={`flex ${m.sender==="visitor"?"justify-end":"justify-start"}`}><div className={`max-w-[90%] break-words rounded-xl px-3 py-2 text-sm ${m.sender==="visitor"?"rounded-tr-sm bg-[#DDF596]":"rounded-tl-sm bg-white shadow-sm"}`}><p className="whitespace-pre-wrap">{m.body}</p><p className="mt-1 text-[10px] text-[#555]">{m.sender==="admin"?"DayPassGyms · ":""}{time(m.at)}</p></div></div>)}
        {status==="closed"&&<p className="text-center text-xs text-[#555]">Conversation closed. Send another message to reopen it.</p>}
        <div ref={end}/>
      </div>
      <form onSubmit={send} className="shrink-0 space-y-2 border-t border-[#e6e6e2] p-3">
        {messages.length===0&&<label className="block text-xs text-[#555]">Email (optional, for a reply if you leave)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} placeholder="you@example.com" autoComplete="email" className="mt-1 w-full rounded-lg border border-[#d6d6d0] px-3 py-2 text-sm text-[#111]"/></label>}
        <div className="absolute -left-[10000px]" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div>
        <div className="flex items-end gap-2"><textarea ref={input} aria-label="Your message" placeholder="Write a message…" value={draft} onChange={e=>setDraft(e.target.value)} rows={2} maxLength={2000} className="min-h-12 flex-1 resize-none rounded-lg border border-[#d6d6d0] px-3 py-2 text-sm outline-offset-2"/><button type="submit" disabled={!ready||pending||!draft.trim()} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#C8F135] text-[#111] hover:bg-[#b4dc2c] disabled:opacity-40"><Send size={19}/></button></div>
        {error&&<p role="alert" className="text-xs text-red-700">{error}</p>}
        {!ready&&!error&&<p className="text-xs text-[#666]">Connecting…</p>}
        <p className="text-[11px] leading-snug text-[#666]">Private message to DayPassGyms, kept for up to 30 days of inactivity. Never share passwords or payment details. <a className="underline" href="/chat-privacy" target="_blank" rel="noopener noreferrer">Chat privacy</a>.</p>
        {messages.length>0&&<button type="button" onClick={remove} disabled={pending} className="flex items-center gap-1 text-xs text-[#666] underline disabled:opacity-50"><Trash2 size={12}/> Delete conversation</button>}
      </form>
    </section>}
    <button ref={launcher} type="button" onClick={()=>setOpen(!open)} aria-expanded={active} aria-label={active?"Close chat":"Chat with DayPassGyms"} className="flex min-h-12 items-center gap-2 rounded-full bg-[#C8F135] px-4 py-3 text-sm font-bold text-[#111] shadow-lg ring-1 ring-black/10 hover:bg-[#b4dc2c] focus-visible:outline-2 focus-visible:outline-offset-4"><MessageCircle size={22} aria-hidden="true"/>{active?"Close":"Chat"}</button>
  </div>;
}
