import { NextRequest } from "next/server";
import { isAdminSession } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { chatJson,readChatBody,sameOrigin,UUID,MAX_MESSAGE } from "@/lib/visitorChat";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const recent=()=>new Date(Date.now()-30*86400000).toISOString();
export async function GET(request:NextRequest) {
  if(!await isAdminSession())return chatJson({error:"Unauthorized"},401);
  const id=request.nextUrl.searchParams.get("id");
  if(id && !UUID.test(id))return chatJson({error:"Invalid conversation"},400);
  if(id){
    const {data,error}=await supabaseAdmin.from("visitor_chat_threads").select("id,email,page_path,messages,last_sender,status,updated_at").eq("id",id).gte("updated_at",recent()).maybeSingle();
    if(error)return chatJson({error:"Could not load conversation"},503);
    return data?chatJson({thread:data}):chatJson({error:"Conversation not found"},404);
  }
  const {data,error}=await supabaseAdmin.from("visitor_chat_threads").select("id,email,page_path,last_message,last_sender,status,updated_at").gte("updated_at",recent()).order("updated_at",{ascending:false}).limit(100);
  return error?chatJson({error:"Could not load inbox"},503):chatJson({threads:data??[]});
}
export async function POST(request:NextRequest){
  if(!await isAdminSession())return chatJson({error:"Unauthorized"},401);
  if(!sameOrigin(request))return chatJson({error:"Invalid request"},403);
  const body=await readChatBody(request);
  if(!body||typeof body.id!=="string"||!UUID.test(body.id))return chatJson({error:"Invalid request"},400);
  if(body.action==="delete"){
    const {error}=await supabaseAdmin.from("visitor_chat_threads").delete().eq("id",body.id);
    return error?chatJson({error:"Could not delete conversation"},503):chatJson({ok:true});
  }
  if(body.action==="close"){
    const {error}=await supabaseAdmin.from("visitor_chat_threads").update({status:"closed"}).eq("id",body.id).gte("updated_at",recent());
    return error?chatJson({error:"Could not close conversation"},503):chatJson({ok:true});
  }
  const message=typeof body.message==="string"?body.message.trim():"";
  if(body.action!=="reply"||!message||message.length>MAX_MESSAGE||typeof body.messageId!=="string"||!UUID.test(body.messageId))return chatJson({error:"Invalid reply"},400);
  const {data,error}=await supabaseAdmin.rpc("reply_visitor_chat",{p_thread_id:body.id,p_message:message,p_message_id:body.messageId});
  if(error)return chatJson({error:"Could not send reply"},503);
  return data==="ok"?chatJson({ok:true}):chatJson({error:"Conversation unavailable or full"},409);
}
