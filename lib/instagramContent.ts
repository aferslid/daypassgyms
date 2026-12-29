export type InstagramGym = {
  id: number;
  name: string;
  city: string;
  country: string;
  country_full: string | null;
  state_code: string | null;
  chain: string | null;
  day_pass_price: number | string | null;
  currency: string | null;
  free_trial: boolean | null;
  free_trial_duration: string | null;
  day_pass_note: string | null;
  access_gender: string | null;
  price_verified_at: string | null;
  shower: boolean | null;
  locker: boolean | null;
  wifi: boolean | null;
  instagram_url: string | null;
};

export function accessLabel(gym: InstagramGym): string | null {
  const price = Number(gym.day_pass_price);
  const currency = gym.currency?.trim().toUpperCase();
  if (Number.isFinite(price) && price > 0 && currency && /^[A-Z]{3}$/.test(currency)) {
    return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(price)} ${currency}`;
  }
  return gym.free_trial === true ? "Free trial" : null;
}

export function recentPrice(gym: InstagramGym, today: string): boolean {
  const date = gym.price_verified_at;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) return false;
  const cutoff = new Date(today + "T00:00:00Z");
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  return date >= cutoff.toISOString().slice(0, 10);
}

export function defaultSelection(gyms: InstagramGym[], today: string, maximum = 3): number[] {
  const sorted = gyms.filter(g => accessLabel(g) && recentPrice(g, today))
    .sort((a, b) => (b.price_verified_at || "").localeCompare(a.price_verified_at || "")
      || Number(b.day_pass_price != null && Number(b.day_pass_price) > 0) - Number(a.day_pass_price != null && Number(a.day_pass_price) > 0)
      || a.id - b.id);
  const chosen: InstagramGym[] = [];
  const chains = new Set<string>();
  for (const gym of sorted) {
    const chain = gym.chain?.trim().toLowerCase();
    if (chain && chains.has(chain)) continue;
    chosen.push(gym);
    if (chain) chains.add(chain);
    if (chosen.length >= maximum) break;
  }
  for (const gym of sorted) {
    if (chosen.length >= maximum) break;
    if (!chosen.some(p => p.id === gym.id)) chosen.push(gym);
  }
  return chosen.map(g => g.id);
}

export function instagramHandle(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase())) return null;
    const match = url.pathname.match(/^\/([a-zA-Z0-9._]{1,30})\/?$/);
    if (!match || ["p", "reel", "reels", "explore", "stories", "accounts", "direct"].includes(match[1].toLowerCase())) return null;
    return "@" + match[1];
  } catch { return null; }
}

export function amenities(gym: InstagramGym): string[] {
  return [gym.shower === true ? "Showers" : "", gym.locker === true ? "Lockers" : "", gym.wifi === true ? "Wi-Fi" : ""].filter(Boolean);
}

export function restrictions(gym: InstagramGym): string[] {
  const label = accessLabel(gym);
  return [
    gym.access_gender === "women" ? "Women only" : gym.access_gender === "men" ? "Men only" : "",
    label === "Free trial" && gym.free_trial_duration ? "Trial: " + gym.free_trial_duration : "",
    gym.day_pass_note?.trim() || "",
  ].filter(Boolean);
}

export function locationKey(gym: InstagramGym): string {
  return [gym.country, gym.city.toLowerCase(), gym.state_code || ""].join("|");
}

export function captionFor(gyms: InstagramGym[], destination: string, mode: "guide" | "spotlight"): string {
  if (!gyms.length) return "";
  const intro = mode === "spotlight"
    ? `Looking for a place to train in ${destination}? Discover ${gyms[0].name}.`
    : `Traveling to ${destination}? Save these ${gyms.length} gym options for your next workout.`;
  const entries = gyms.map(g => [
    `• ${g.name} — ${accessLabel(g) ?? "Check access"}`,
    amenities(g).length ? amenities(g).join(" · ") : "",
    ...restrictions(g),
    g.price_verified_at ? `Price/access checked: ${g.price_verified_at}` : "Price/access check date unavailable",
  ].filter(Boolean).join("\n"));
  const hashCity = gyms[0].city.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
  return [intro, ...entries, "Prices and visitor conditions may change. Check with the club before going. Free trials may have eligibility restrictions.", "Find more gyms at daypassgyms.com (link in bio).", `#DayPassGyms #GymDayPass #TravelFitness${hashCity ? " #" + hashCity + "Gym" : ""} #FitnessTravel`].join("\n\n");
}

// Small, uncompressed ZIP archive. Files are already JPEG or UTF-8 text.
export function makeZip(files: {name: string; bytes: Uint8Array}[]): Blob {
  const encoder = new TextEncoder();
  const parts: ArrayBuffer[] = [], central: ArrayBuffer[] = [];
  let offset = 0, centralLength = 0;
  const crc32 = (bytes: Uint8Array) => {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for(let bit=0;bit<8;bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  if (files.length > 65535) throw Error("Too many files");
  for (const file of files) {
    const name=encoder.encode(file.name), length=file.bytes.length, crc=crc32(file.bytes);
    const local=new ArrayBuffer(30+name.length), l=new DataView(local);
    l.setUint32(0,0x04034b50,true); l.setUint16(4,20,true); l.setUint16(6,0x0800,true);
    l.setUint16(12,33,true); l.setUint32(14,crc,true);l.setUint32(18,length,true);l.setUint32(22,length,true);l.setUint16(26,name.length,true);
    new Uint8Array(local).set(name,30);
    const data=new ArrayBuffer(length);new Uint8Array(data).set(file.bytes);
    parts.push(local,data);
    const cd=new ArrayBuffer(46+name.length), c=new DataView(cd);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);
    c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,length,true);c.setUint32(24,length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);
    new Uint8Array(cd).set(name,46);central.push(cd);centralLength+=cd.byteLength;offset+=local.byteLength+length;
  }
  const end=new ArrayBuffer(22), e=new DataView(end);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralLength,true);e.setUint32(16,offset,true);
  return new Blob([...parts,...central,end],{type:"application/zip"});
}
