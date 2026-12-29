import { test } from "node:test";
import assert from "node:assert/strict";
import { accessLabel, recentPrice, defaultSelection, instagramHandle, amenities, restrictions, captionFor, locationKey, makeZip } from "../lib/instagramContent.ts";
const base={id:1,name:"Gym",city:"Seoul",country:"KR",country_full:"South Korea",state_code:null,chain:null,day_pass_price:39000,currency:"KRW",free_trial:false,free_trial_duration:null,day_pass_note:"Staffed hours only",access_gender:"mixed",price_verified_at:"2026-12-22",shower:true,locker:null,wifi:false,instagram_url:"https://www.instagram.com/runport/"};
test("local price and trial are separate; no made-up price",()=>{
  assert.equal(accessLabel(base),"39,000 KRW");
  assert.equal(accessLabel({...base,day_pass_price:null,free_trial:true}),"Free trial");
  for(const g of [{day_pass_price:0},{day_pass_price:null},{currency:"wrong"}])assert.equal(accessLabel({...base,...g}),null);
});
test("date cutoff and auto selection prioritize current data and chain diversity",()=>{
  assert.ok(recentPrice(base,"2026-12-29"));
  assert.equal(recentPrice({...base,price_verified_at:null},"2026-12-29"),false);
  assert.equal(recentPrice({...base,price_verified_at:"2025-12-28"},"2026-12-29"),false);
  assert.equal(recentPrice({...base,price_verified_at:"2027-01-01"},"2026-12-29"),false);
  const a={...base,chain:"A"}, b={...base,id:2,chain:"A"}, c={...base,id:3,chain:"B"}, d={...base,id:4,price_verified_at:null};
  assert.deepEqual(defaultSelection([a,b,c,d],"2026-12-29",2),[1,3]);
  assert.deepEqual(defaultSelection([a,b,c,d],"2026-12-29",3),[1,3,2]);
});
test("only verified amenities, local restrictions and actual price in caption",()=>{
  assert.deepEqual(amenities(base),["Showers"]);
  assert.deepEqual(restrictions({...base,access_gender:"women"}),["Women only","Staffed hours only"]);
  const caption=captionFor([base],"Seoul, South Korea","guide");
  for(const t of ["39,000 KRW","Staffed hours only","2026-12-22","#SeoulGym"])assert.ok(caption.includes(t));
  assert.ok(!caption.includes("Lockers"));
  assert.notEqual(locationKey(base),locationKey({...base,country:"US"}));
});
test("only instagram profile URLs produce suggested handles",()=>{
  assert.equal(instagramHandle(base.instagram_url),"@runport");
  for(const url of ["https://evil.com/runport","https://instagram.com.evil.com/runport","https://instagram.com/reel/123","http://instagram.com/runport","https://instagram.com/explore/"])assert.equal(instagramHandle(url),null);
});
test("ZIP signatures and CRC match a known input",async()=>{
  const b=new Uint8Array(await makeZip([{name:"a.txt",bytes:new TextEncoder().encode("123456789")}]).arrayBuffer());
  const d=new DataView(b.buffer);
  assert.equal(d.getUint32(0,true),0x04034b50);
  assert.equal(d.getUint32(14,true),0xcbf43926);
  assert.equal(d.getUint32(44,true),0x02014b50);
  assert.equal(d.getUint32(b.length-22,true),0x06054b50);
});
