import Link from "next/link";

export default function AdminNav() {
  return (
    <nav className="flex flex-wrap gap-3">
      <Link
        href="/admin/suggestions"
        className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]"
      >
        Suggestions
      </Link>

      <Link
        href="/admin/reports"
        className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]"
      >
        Reports
      </Link>

      <Link
        href="/admin/clicks"
        className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]"
      >
        Clicks
      </Link>

      <Link
        href="/admin/traffic"
        className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]"
      >
        Profile traffic
      </Link>
      <Link href="/admin/analytics" className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]">Google traffic</Link>
      <Link href="/admin/partner-traffic" className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]">Partner traffic</Link>
      <Link href="/admin/partnerships" className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]">Partnerships</Link>
      <Link href="/admin/chat" className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]">Visitor chat</Link>
      <Link href="/admin/instagram" className="rounded-lg border bg-white px-4 py-2 text-sm font-bold hover:bg-[#F2F2F0]">Instagram studio</Link>
    </nav>
  );
}