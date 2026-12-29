import { redirect } from "next/navigation";
import { isAdminSession } from "@/lib/adminSession";
import AdminNav from "@/app/components/AdminNav";
import ChatInbox from "./ChatInbox";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export const metadata={title:"Visitor chat",robots:{index:false,follow:false}};
export default async function AdminChat(){if(!await isAdminSession())redirect("/admin");return <main className="min-h-screen bg-[#F7F7F5] px-4 py-6 sm:px-8"><div className="mx-auto max-w-6xl space-y-5"><AdminNav/><div><h1 className="text-3xl font-black">Visitor chat</h1><p className="mt-1 text-sm text-[#666]">Reply when available. Conversations expire after 30 days of inactivity.</p></div><ChatInbox/></div></main>;}
