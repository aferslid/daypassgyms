import { NextRequest, after } from "next/server";
import { deliverChatNotification, notificationConfig } from "@/lib/chatNotifications";
import { isAdminSession } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { chatJson,readChatBody,sameOrigin,UUID,MAX_MESSAGE } from "@/lib/visitorChat";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const recent=()=>new Date(Date.now()-30*86400000).toISOString();
export async function GET(request:NextRequest) {
  if(!await isAdminSession())return chatJson({error:"Unauthorized"},401);
  const id=request.nextUrl.searchParams.get("id");
  if(request.nextUrl.searchParams.get("report")==="1"){
    const [report,records]=await Promise.all([supabaseAdmin.rpc("chat_lead_report"),supabaseAdmin.from("visitor_chat_leads").select("id,received_on,source_path,gym_id,pass_type,stage,visit_confirmed,purchase_confirmed").in("stage",["qualified","recommended"]).order("received_on",{ascending:false}).limit(100)]);
    return report.error||records.error?chatJson({error:"Could not load lead report"},503):chatJson({rows:report.data??[],records:records.data??[],emailConfigured:!!notificationConfig()});
  }
  if(id && !UUID.test(id))return chatJson({error:"Invalid conversation"},400);
  if(id){
    const {data,error}=await supabaseAdmin.from("visitor_chat_threads").select("id,email,page_path,messages,last_sender,status,updated_at").eq("id",id).gte("updated_at",recent()).maybeSingle();
    if(error)return chatJson({error:"Could not load conversation"},503);
    if(!data)return chatJson({error:"Conversation not found"},404);
    const [lead,notifications]=await Promise.all([supabaseAdmin.from("visitor_chat_leads").select("gym_id,pass_type,stage,visit_confirmed,purchase_confirmed").eq("thread_id",id).maybeSingle(),supabaseAdmin.from("visitor_chat_notifications").select("kind,state").eq("thread_id",id).order("created_at",{ascending:false}).limit(5)]);
    return chatJson({thread:data,lead:lead.data??null,notifications:notifications.data??[]});
  }
  const {data,error}=await supabaseAdmin.from("visitor_chat_threads").select("id,email,page_path,last_message,last_sender,status,updated_at").gte("updated_at",recent()).order("updated_at",{ascending:false}).limit(100);
  return error?chatJson({error:"Could not load inbox"},503):chatJson({threads:data??[]});
}
export async function POST(request:NextRequest){
  if(!await isAdminSession())return chatJson({error:"Unauthorized"},401);
  if(!sameOrigin(request))return chatJson({error:"Invalid request"},403);
  const body=await readChatBody(request);
  if(!body||typeof body.id!=="string"||!UUID.test(body.id))return chatJson({error:"Invalid request"},400);
  if(body.action==="lead"){
    const stage=body.stage, passType=body.pass_type;
    if(typeof stage!=="string"||!["unreviewed","not_a_lead","qualified","recommended"].includes(stage)||typeof passType!=="string"||!["unknown","day","week","month","other"].includes(passType)||typeof body.visit_confirmed!=="boolean"||typeof body.purchase_confirmed!=="boolean")return chatJson({error:"Invalid lead"},400);
    const qualified=stage==="qualified"||stage==="recommended";
    if(!qualified&&(body.visit_confirmed||body.purchase_confirmed))return chatJson({error:"Qualify the inquiry first"},400);
    let gymId:number|null=null;
    if(body.gym_id!==null&&body.gym_id!==""){
      if(typeof body.gym_id!=="string"||!/^\d{1,15}$/.test(body.gym_id))return chatJson({error:"Enter a valid gym ID"},400);
      gymId=Number(body.gym_id);
      const gym=await supabaseAdmin.from("spots").select("id").eq("id",gymId).maybeSingle();
      if(gym.error||!gym.data)return chatJson({error:"Gym not found"},400);
    }
    const {data,error}=await supabaseAdmin.from("visitor_chat_leads").update({gym_id:gymId,stage,pass_type:passType,visit_confirmed:body.visit_confirmed,purchase_confirmed:body.purchase_confirmed}).eq(body.byLeadId===true?"id":"thread_id",body.id).select("id").maybeSingle();
    return error||!data?chatJson({error:"Could not save lead"},503):chatJson({ok:true});
  }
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
  if(data!=="ok")return chatJson({error:"Conversation unavailable or full"},409);
  const messageId=body.messageId;
  after(()=>deliverChatNotification(messageId,"visitor"));
  return chatJson({ok:true});
}

