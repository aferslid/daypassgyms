import "server-only";
import {supabaseAdmin} from "@/lib/supabaseAdmin";
import {validEmail} from "@/lib/visitorChat";

const base="https://www.daypassgyms.com";
export function notificationConfig(){
  const key=process.env.RESEND_API_KEY;
  const from=process.env.CHAT_MAIL_FROM;
  const admin=process.env.CHAT_ALERT_EMAIL;
  return process.env.VERCEL_ENV==="production" && key && from && admin && validEmail(admin) ? {key,from,admin} : null;
}

// A failed notification can never undo or block a successful chat message.
export async function deliverChatNotification(messageId:string,kind:"admin"|"visitor"){
  try {
    const config=notificationConfig();
    if(!config){
      await supabaseAdmin.from("visitor_chat_notifications").update({state:"not_configured"}).eq("message_id",messageId).eq("kind",kind).eq("state","pending");
      return;
    }
    const {data:claim,error}=await supabaseAdmin.from("visitor_chat_notifications")
      .update({state:"sending"}).eq("message_id",messageId).eq("kind",kind).eq("state","pending")
      .select("thread_id").maybeSingle();
    if(error||!claim)return;
    const finish=async(state:"sent"|"failed"|"skipped")=>{await supabaseAdmin.from("visitor_chat_notifications").update({state}).eq("message_id",messageId).eq("state","sending");};
    try {
      const {data:thread,error:threadError}=await supabaseAdmin.from("visitor_chat_threads").select("email,page_path").eq("id",claim.thread_id).maybeSingle();
      if(threadError||!thread){await finish("failed");return;}
      const to=kind==="admin"?config.admin:validEmail(thread.email);
      if(!to){await finish("skipped");return;}
      // Intentionally omit the visitor's message and email from alert bodies.
      // A visitor notification is generic, because their email is not verified.
      const content=kind==="admin"
        ? {subject:"New DayPassGyms chat inquiry",text:"A visitor is waiting for your reply. Open your private inbox: "+base+"/admin/chat"}
        : {subject:"DayPassGyms replied to your question",text:"Hi! We have replied to your question. Open DayPassGyms on the same browser and device you used to start the chat, then tap Chat.\n\n"+base+"\n\nIf you cannot access your conversation, contact contact@daypassgyms.com. If you did not contact us, please ignore this email."};
      const response=await fetch("https://api.resend.com/emails",{
        method:"POST",headers:{Authorization:"Bearer "+config.key,"Content-Type":"application/json","Idempotency-Key":"dpg-chat-"+messageId},
        body:JSON.stringify({from:config.from,to:[to],reply_to:"contact@daypassgyms.com",...content}),signal:AbortSignal.timeout(8000)
      });
      await finish(response.ok?"sent":"failed");
    }catch{await finish("failed");}
  }catch{console.error("Chat notification could not be processed");}
}
