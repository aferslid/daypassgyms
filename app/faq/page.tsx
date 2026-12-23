import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";

export const metadata: Metadata = {
  title: "FAQ & Help: Gym Passes, Prices and Facilities",
  description: "Understand day, week and month gym passes without a membership commitment, the prices on DayPassGyms, locker and shower information, and what to check before visiting.",
  alternates: { canonical: "/faq" },
};

const sections = [
  {
    id: "passes", title: "Gym passes & visitor access",
    questions: [
      { q: "What is a gym day pass?", a: "A day pass is a short-term visitor offer that lets you train without a regular membership. Some gyms sell a single workout (one entry), others allow access for the entire calendar day. It does not automatically mean 24 hours of access, same-day re-entry or included group classes. Check the listing description and the gym’s conditions." },
      { q: "What is a week pass?", a: "A week pass is a short, fixed-duration offer, usually seven days. Some gyms use a different number of training days or restrict access to staffed hours. A weekly price that requires a recurring membership is not treated as a visitor week pass." },
      { q: "What is a month pass?", a: "On DayPassGyms, a month pass means a standalone prepaid visitor pass for one month or around 30 days, without a recurring subscription or long-term commitment. It is not the monthly rate of an ordinary membership. Confirm the exact start and expiry dates, access rules, any card deposit and whether registration or ID is required." },
      { q: "Does a missing week or month price mean the gym does not offer one?", a: "No. We display paid pass prices when we have a documented amount. If a month pass is not shown, or a price is marked Not confirmed, it means we do not have a confirmed visitor price. Contact the gym if you need a longer stay." },
      { q: "Can I use a free trial when travelling?", a: "A free trial may be a complimentary workout or an introductory class, not an unrestricted day pass. Some trials require an appointment, ID, local residency or eligibility as a prospective member. Read the conditions and ask the gym before making a trip." },
      { q: "Does a gym listed as open 24/7 accept visitors at any time?", a: "Not necessarily. Members may be able to enter around the clock, while day-pass visitors need to register during staffed reception hours or obtain an access card. Check visitor hours, reservations and payment requirements before your first visit." },
    ],
  },
  {
    id: "prices", title: "Prices & verification",
    questions: [
      { q: "Which price is displayed?", a: "We aim to show the standard visitor price in the listed currency, rather than a members-only, resident-only or recurring subscription rate. Read the description for taxes, entry restrictions, refundable deposits, special rates or optional extras if these are known. Compare prices only in the same currency." },
      { q: "What does Price last verified mean?", a: "It is the date the recorded price information was last verified using an available source, such as a gym website or a direct reply from the gym. It is not a guarantee of today's price, opening hours or availability. If there is no verification date, additional care is needed. Always confirm important details with the venue." },
      { q: "Do I book or pay through DayPassGyms?", a: "DayPassGyms is an independent gym directory. Use the individual listing to find the gym's website or contact details, then arrange and pay for access directly with the gym. A listing does not guarantee entry or imply a formal partnership." },
    ],
  },
  {
    id: "facilities", title: "Lockers, showers & other facilities",
    questions: [
      { q: "Does Lockers available mean a key or padlock is included?", a: "No. It indicates that lockers have been reported or documented, not that a key, padlock, combination lock or complimentary access is guaranteed. Some lockers have built-in locks, some require your own padlock, and others require a key, rental fee or refundable deposit. Check the description and ask the gym which type is available to short-term visitors. If the locking method is not confirmed, bring a suitable padlock or check before arriving. Open cubbies and shelves are not the same as lockable lockers." },
      { q: "Are showers, Wi-Fi and pools included in my gym pass?", a: "Not automatically. A facility may be on site but restricted to members or available at extra cost. A gym pass may also exclude spa, classes, pool or recovery facilities. Shower and Wi-Fi availability does not guarantee that soap, towels or access credentials are provided. Check the description and ask the gym about visitor access and any extras." },
      { q: "What do Available, Not available and Not confirmed mean?", a: "Available means we have information indicating the facility exists or is offered; check whether it is included in your pass. Not available means it is explicitly reported as absent or excluded. Not confirmed means we do not have reliable information about it. Unknown does not mean no. For locker security, accessibility needs or any essential facility, contact the gym directly." },
      { q: "What should I bring to a gym while travelling?", a: "Bring workout clothes and a towel, water, suitable shoes and identification if required. Ask about indoor-only footwear, lockers, padlocks, access cards and payment. Travel light and avoid leaving valuables unsecured." },
    ],
  },
  {
    id: "updates", title: "Corrections & suggestions",
    questions: [
      { q: "Why are some gym details incomplete or different from what I find?", a: "Gyms change opening hours, ownership, tariffs and visitor policies. We aim to keep listings useful and accurate, but some information remains incomplete or may become outdated. Use the gym's official website or contact channel to confirm your plans. If you have reliable new information, please help us update the listing." },
      { q: "How do I suggest a new gym or report an incorrect price?", a: "Use Suggest a gym to submit a new venue, or the correction option on a gym's profile to report an issue. Include the gym name, city, the current visitor price and an official source or recent confirmation when possible." },
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <Header standalone />
      <main className="min-h-screen bg-[#F7F7F5] text-[#111]">
        <div className="mx-auto max-w-5xl px-6 py-12 md:py-16">
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-[-1.5px] md:text-5xl">Frequently asked questions</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#555]">Understand gym visitor passes, what our listings mean, and what to check before your next workout away from home.</p>
          <nav aria-label="Help topics" className="mt-7 flex flex-wrap gap-2">
            {sections.map(section => <a key={section.id} href={`#${section.id}`} className="rounded-full border border-[#DDDDD6] bg-white px-4 py-2 text-sm font-bold text-[#34420B] hover:border-[#657B00]">{section.title}</a>)}
          </nav>
          <div className="mt-9 space-y-8">
            {sections.map(section => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="mb-3 text-2xl font-extrabold tracking-tight">{section.title}</h2>
                <div className="divide-y divide-[#E5E5E1] overflow-hidden rounded-xl border border-[#DDDDD6] bg-white">
                  {section.questions.map(({q,a}) => (
                    <details key={q} className="group px-5 py-4 sm:px-6">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-base font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#657B00] [&::-webkit-details-marker]:hidden">
                        {q}<span className="shrink-0 text-lg text-[#657B00] transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                      </summary>
                      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#444]">{a}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/gyms" className="rounded-lg bg-[#C8F135] px-5 py-3 text-sm font-extrabold text-[#111]">Explore gyms</Link>
            <Link href="/suggest" className="rounded-lg border border-[#DDDDD6] bg-white px-5 py-3 text-sm font-bold">Suggest a gym</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
