import { NextRequest, after } from "next/server";
import { deliverChatNotification } from "@/lib/chatNotifications";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { activateChatToken,hasChatHistory,chatHash,chatJson,chatRateKey,chatToken,newChatToken,readChatBody,safePath,sameOrigin,setChatCookie,validEmail,UUID,MAX_MESSAGE } from "@/lib/visitorChat";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const recent = () => new Date(Date.now()-30*86400000).toISOString();
async function snapshot(token:string) {
  const {data,error}=await supabaseAdmin.from("visitor_chat_threads").select("messages,status").eq("token_hash",chatHash(token)).gte("updated_at",recent()).maybeSingle();
  if(error) throw new Error("Chat unavailable");
  return {messages:data?.messages??[],status:data?.status??"open"};
}
export async function GET(request:NextRequest) {
  if (request.headers.get("sec-fetch-site")==="cross-site") return chatJson({error:"Invalid request"},403);
  try {
    const token=chatToken(request);
    if (!token) return setChatCookie(chatJson({messages:[],status:"open"}),newChatToken());
    if (!hasChatHistory(token)) return chatJson({messages:[],status:"open"});
    return chatJson(await snapshot(token));
  } catch {return chatJson({error:"Chat unavailable. Please try again later."},503);}
}
export async function POST(request:NextRequest) {
  if(!sameOrigin(request))return chatJson({error:"Invalid request"},403);
  const body=await readChatBody(request);
  if(!body)return chatJson({error:"Invalid message"},400);
  // A signed cookie is set only when the visitor opens the widget.
  const token=chatToken(request);
  if(!token)return chatJson({error:"Please reopen the chat and try again."},409);
  if (body.action==="delete") {
    if (!hasChatHistory(token)) return setChatCookie(chatJson({messages:[],status:"open"}),newChatToken());
    const {error}=await supabaseAdmin.from("visitor_chat_threads").delete().eq("token_hash",chatHash(token));
    if(error)return chatJson({error:"Could not delete the conversation"},503);
    return setChatCookie(chatJson({messages:[],status:"open"}),newChatToken());
  }
  const message=typeof body.message==="string"?body.message.trim():"";
  const email=validEmail(body.email);
  if(!message||message.length>MAX_MESSAGE||email===null||typeof body.id!=="string"||!UUID.test(body.id)||body.website) return chatJson({error:"Please enter a valid message and optional email."},400);
  try {
    const {data,error}=await supabaseAdmin.rpc("send_visitor_chat",{p_token_hash:chatHash(token),p_rate_key:chatRateKey(request),p_message:message,p_page_path:safePath(body.path),p_email:email,p_message_id:body.id});
    if(error)throw new Error("Chat unavailable");
    if(data==="limited")return chatJson({error:"Too many messages. Please try again in a few minutes."},429);
    if(data==="full")return chatJson({error:"This conversation is full. Delete it to start a new one."},409);
    if(data!=="ok")return chatJson({error:"Invalid message"},400);
    const response=setChatCookie(chatJson(await snapshot(token)),activateChatToken(token));
    const messageId=body.id;
    after(()=>deliverChatNotification(messageId,"admin"));
    return response;
  } catch{return chatJson({error:"Could not send right now. Please try again."},503);}
}

