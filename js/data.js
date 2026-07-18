/* Lease on Life — content data: world layout, encounters, insight cards, reflection prompts */
window.LOL_DATA = (() => {

  // ---- World composition: districts assembled from kit prebuilds + extras ----
  // Each entry: prebuild slug from OPEN_WORLD_KIT + world offset + optional rotation (y, radians)
  const WORLD = {
    campus: [
      { prebuild: 'uni-academic-core',   at: [-34, 0, -16] },
      { prebuild: 'uni-campus-commons',  at: [-16, 0, -30] },
      { prebuild: 'uni-residential-row', at: [-34, 0,  6] },
      { prebuild: 'uni-game-day',        at: [-52, 0, 28] },
    ],
    town: [
      { prebuild: 'neighborhood-block',  at: [ 16, 0, 10] },
      { prebuild: 'downtown-core',       at: [ 38, 0, -14] },
      { prebuild: 'transit-corridor',    at: [ 22, 0, -30] },
      { prebuild: 'park-edge',           at: [  6, 0, 30] },
      { prebuild: 'civic-square',        at: [ 42, 0, 14] },
      { prebuild: 'night-market',        at: [ 56, 0, 2] },
    ],
    // scatter fill (asset slug, position, rotation, scale)
    extras: [
      ['construction-lot', [ -2, 0, 42], 0, 1.4],       // the buildable lot
      ['street-lamp', [ -6, 0, 40], 0, 1], ['street-lamp', [ 2, 0, 46], 0, 1],
      ['billboard',   [  4, 0, 38], -0.6, 1],
      ['uni-campus-shuttle', [-14, 0, -6], 1.57, 1],
      ['city-bus',    [ 24, 0, -26], 0, 1],
      ['uni-eagle-statue', [-24, 0, -6], 0, 1],
      ['uni-quad-landscaping', [-20, 0, 0], 0, 1],
      ['park-tree', [-4, 0, 20], 0, 1.2], ['park-tree', [0, 0, 24], 0.8, 1],
      ['street-tree', [10, 0, -6], 0, 1], ['street-tree', [12, 0, 0], 0, 1.1],
      ['road-intersection', [10, 0, -20], 0, 1],
      ['bus-shelter', [16, 0, -24], 0, 1],
      ['food-cart', [30, 0, 4], 0.5, 1],
      ['uni-bulletin-kiosk', [-18, 0, 4], 0.3, 1],
      ['uni-campus-sign', [-10, 0, -12], 0.4, 1],
      ['fire-hydrant', [8, 0, 8], 0, 1],
      ['bench', [2, 0, 28], 1.2, 1], ['bench', [-2, 0, 32], -0.8, 1],
    ],
  };

  // ---- Interior stage sets shown during certain encounters ----
  const INTERIORS = {
    dorm:    'uni-dorm-room-suite',
    lecture: 'uni-lecture-hall-interior',
    lounge:  'uni-greek-lounge-interior',
    classroom: 'uni-classroom-interior',
  };

  // ---- Insight cards: the transferable housing concepts students collect ----
  const INSIGHTS = {
    total_cost:   { title: 'Total Cost of Housing', body: 'Rent or room rate is only the sticker price. Utilities, meal plans, parking, laundry, furniture, fees, and moving costs can add 20–40% to what you actually pay. Compare the total, not the headline.' },
    rule_30:      { title: 'The 30% Rule', body: 'A common guideline: spend no more than 30% of gross income on housing. Above that, you are "cost-burdened" — over half of all U.S. renters now are. It is a warning light, not a law of nature, but going far past it squeezes everything else.' },
    lease_terms:  { title: 'Read the Lease', body: 'Joint-and-several liability means you can owe your roommate\'s share. Watch for automatic renewal clauses, fee schedules, subletting bans, and who pays for repairs. A lease is a contract — you can ask questions and negotiate before signing, not after.' },
    deposit:      { title: 'Security Deposits', body: 'Document the unit\'s condition with photos on day one. Most states set deadlines for landlords to return deposits and require itemized deductions. "Normal wear and tear" is not damage — and you cannot be charged for it.' },
    guarantor:    { title: 'Credit & Guarantors', body: 'Landlords screen income (often 3× rent), credit history, and rental history. New grads usually have none of the three — which is why co-signers and guarantors exist. Building credit early (paying every bill on time) is a housing strategy.' },
    studentification: { title: 'Studentification', body: 'When investors convert family homes near campus into student rentals, prices rise, long-term residents leave, and the neighborhood hollows out each summer. Students both benefit from and drive this cycle — which is what makes it hard to solve.' },
    supply:       { title: 'Supply & Zoning', body: 'Where housing is scarce, prices climb until someone leaves. Zoning decides what can be built where — and public meetings decide zoning. The people who show up (mostly older homeowners) shape the rules that renters live under.' },
    commute:      { title: 'The Commute Trade', body: 'Cheaper rent farther out is often not cheaper: transit passes, car costs, and lost hours are rent paid in time. Transportation is the second-largest household expense after housing — price them together.' },
    hidden_fees:  { title: 'Junk Fees', body: 'Application fees, "administrative" fees, mandatory valet trash, amenity fees you never use. Some are legitimate; many exist because you are unlikely to walk away at signing. Ask for the full fee schedule in writing before applying.' },
    roommate:     { title: 'Roommate Economics', body: 'Splitting housing is the single most powerful affordability tool most young people have — and the most under-negotiated. Agree in writing on rent split, utilities, guests, and what happens if someone leaves early.' },
    dorm_math:    { title: 'Dorm Math', body: 'Dorms bundle rent, utilities, internet, furniture, and location into one rate — often for only 8–9 months. Off-campus can be cheaper per month but runs 12 months, plus setup costs. Divide both by the months you will actually be there.' },
    tenant_rights:{ title: 'Tenants Have Rights', body: 'Habitability standards, notice periods before entry or eviction, anti-retaliation rules — these exist in nearly every state, but they only protect people who know about them. Your campus legal clinic or local tenant union is free.' },
  };

  // ---- Encounters ----
  // pos: world position of the beacon; chapter: 1 (campus) or 2 (after graduation)
  // choices: effects on money (dollars), stress (0-100), community (0-100); insight: card id
  const ENCOUNTERS = [
    // ============ CHAPTER 1 — SOPHOMORE YEAR ============
    {
      id: 'housing-office', chapter: 1, title: 'The Housing Office', place: 'Campus Housing & Residence Life',
      pos: [-28, 0, -10], icon: '🏛',
      intro: 'A line snakes out the door. Room selection for next year opens today, and the numbers on the board have changed: the standard double is now $4,800 per semester. The advisor slides three options across the desk.',
      prompt: 'Where will you live next year?',
      choices: [
        { label: 'Standard double on campus — $9,600/yr for 9 months', detail: 'Everything bundled: utilities, wifi, furniture, a 4-minute walk to class.',
          effects: { money: -9600, stress: -5, community: +10 }, insight: 'dorm_math',
          outcome: 'You keep the short walk and the built-in social life. Divided by 9 months, though, that is over $1,060 a month for half of a small room — a number worth remembering the next time someone calls off-campus housing expensive.' },
        { label: 'Off-campus house share — $550/mo + utilities, 12-month lease', detail: 'Four bedrooms, ten minutes by bike. You would need furniture, a deposit, and summer rent.',
          effects: { money: -8400, stress: +10, community: +5 }, insight: 'dorm_math',
          outcome: 'Cheaper per month — but the 12-month lease, $550 deposit, utilities, and a mattress from the marketplace app close most of the gap. Real comparison: about $8,400 vs $9,600, in exchange for more responsibility and a summer of subletting stress.' },
        { label: 'Commute from a relative\'s place — free rent, 50 min each way', detail: 'Save almost everything. Lose almost every spontaneous hour on campus.',
          effects: { money: -1800, stress: +15, community: -20 }, insight: 'commute',
          outcome: 'Your bank account exhales. But you start declining things that end after the last bus, and campus becomes a place you visit rather than live. Transportation, you learn, is rent paid in time.' },
      ],
      reflection: 'Which of the three costs — money, stress, or belonging — was easiest for you to spend? Why that one?'
    },
    {
      id: 'dorm-roommate', chapter: 1, title: 'The Roommate Ledger', place: 'Dorm Room — Third Floor', interior: 'dorm',
      pos: [-34, 0, 10], icon: '🛏',
      intro: 'Your roommate\'s side of the room has slowly annexed yours. Tonight it is worse: they announce their partner is "basically living here now" — using the fridge you paid for, the wifi hotspot on your plan, and the shower at 7:15 every morning.',
      prompt: 'Three people, two names on the housing contract. What do you do?',
      choices: [
        { label: 'Say nothing. It is only until May.', detail: 'Keep the peace, absorb the cost.',
          effects: { money: -300, stress: +18, community: 0 },
          outcome: 'The peace you keep costs about $300 in shared supplies and a semester of low-grade resentment. Housing conflicts rarely resolve by waiting; they compound like interest.' },
        { label: 'Negotiate: partner chips in for utilities and supplies', detail: 'An awkward conversation with a number in it.',
          effects: { money: -50, stress: +5, community: +5 }, insight: 'roommate',
          outcome: 'The conversation is awkward for exactly four minutes. Then there is a Venmo schedule, a guest agreement, and — strangely — a better friendship. Most housing money is lost in conversations that never happen.' },
        { label: 'Escalate to your RA and request mediation', detail: 'Use the system the dorm actually provides.',
          effects: { money: 0, stress: +8, community: -5 }, insight: 'tenant_rights',
          outcome: 'The RA runs a mediation session straight from a binder, and it mostly works — guest limits are real policy, it turns out. Your roommate is chilly for two weeks. You learn that formal processes exist because informal ones fail.' },
      ],
      reflection: 'Whose responsibility was this problem — yours, your roommate\'s, or the institution that put two strangers in one room?'
    },
    {
      id: 'listing-kiosk', chapter: 1, title: 'The Listing Board', place: 'Bulletin Kiosk — The Quad',
      pos: [-18, 0, 6], icon: '📌',
      intro: 'The kiosk is papered with housing ads. One glows brighter than the rest: "LUXURY STUDENT LIVING — $499/person! Pool! Game room! Sign today, first month free!" At the bottom, in six-point type: application fee $85, admin fee $250, utility package $60/mo mandatory, valet trash $25/mo, 12-month joint lease.',
      prompt: 'The model unit tour starts in five minutes.',
      choices: [
        { label: 'Sign today and lock the special', detail: '$499 is the cheapest headline number in town.',
          effects: { money: -1400, stress: +12, community: 0 }, insight: 'hidden_fees',
          outcome: 'The $499 special is real. So are $1,355 in first-year fees you skimmed past, and a clause making you liable if any roommate bails. The headline price was the marketing; the fee schedule was the rent.' },
        { label: 'Ask for the full fee schedule and lease in writing first', detail: 'Walk away from the pressure, keep the option.',
          effects: { money: 0, stress: +2, community: 0 }, insight: 'lease_terms',
          outcome: 'The leasing agent\'s smile flickers — "the special might be gone tomorrow." It is not gone tomorrow. Read in daylight, the lease shows joint-and-several liability and an auto-renewal clause. You now know what those mean, which is worth more than the first month free.' },
        { label: 'Photograph the ad for your econ class instead', detail: 'This is a specimen, not an option.',
          effects: { money: 0, stress: 0, community: +5 }, insight: 'hidden_fees',
          outcome: 'Your professor puts it on the projector: "Who can find the real monthly cost?" It takes the class eleven minutes. The building fills anyway — pressure tactics work best on people signing their first lease.' },
      ],
      reflection: 'Why do you think housing aimed at students is marketed more aggressively than almost any other rental housing?'
    },
    {
      id: 'town-neighbor', chapter: 1, title: 'The Porch Conversation', place: 'Maple Street — Neighborhood Block',
      pos: [16, 0, 14], icon: '🏘',
      intro: 'You are looking at a room in a worn four-bedroom on Maple Street. The landlord is late. From the next porch, an older resident watches you. "Thirty years I\'ve been here," she says, not unkindly. "That house held a family until \'19. Now it\'s a new crop of you every August. Rent triples, and every June the street goes quiet as a graveyard."',
      prompt: 'She is still looking at you, waiting.',
      choices: [
        { label: 'Ask her what the street used to be like', detail: 'Listen before you decide anything.',
          effects: { money: 0, stress: 0, community: +15 }, insight: 'studentification',
          outcome: 'She talks for twenty minutes — block parties, the neighbor kid she taught piano, the investor who bought three houses in one summer. You are part of a system that arrived before you did. Knowing that does not solve it, but not knowing guarantees you never will.' },
        { label: 'Point out that students need somewhere to live too', detail: 'The university added 4,000 students and 600 beds.',
          effects: { money: 0, stress: +5, community: -5 }, insight: 'supply',
          outcome: '"You\'re right," she says, surprising you. "So where should the university have put you?" You do not have an answer. The shortage was created upstream — by enrollment growth without housing growth — and landed on her street.' },
        { label: 'Take the room, but join the neighborhood association', detail: 'Live there and show up.',
          effects: { money: -6600, stress: +5, community: +20 }, insight: 'studentification',
          outcome: 'You are the only person under 40 at the meetings, and the first student anyone remembers attending. By spring you are running the street cleanup. It does not undo the economics — but the street stops being anonymous, in both directions.' },
      ],
      reflection: 'Can a student live ethically in a studentified neighborhood? What would that actually require?'
    },
    {
      id: 'bursar', chapter: 1, title: 'The Real Bill', place: 'Bursar\'s Office — Admin Hall', interior: 'classroom',
      pos: [-38, 0, -20], icon: '🧾',
      intro: 'A financial-aid counselor turns her monitor toward you. "Most students never look at this screen," she says. Your cost of attendance is itemized: tuition, fees — and there, larger than tuition at many public universities: housing and food, $14,200 of the yearly total. "Housing is the part you can actually change," she says. "Want to run scenarios?"',
      prompt: 'What do you ask her to model?',
      choices: [
        { label: 'Cheapest possible path: shared room, cook everything', detail: 'Minimize loans now.',
          effects: { money: +3800, stress: +10, community: -5 }, insight: 'total_cost',
          outcome: 'The spreadsheet says you could cut $3,800 a year — nearly $16,000 less debt over a degree, before interest. The spreadsheet does not model eating alone at 10pm or the shift job that funds it. You decide some of that trade is worth it. Not all.' },
        { label: 'The debt math: what does borrowed housing cost later?', detail: 'See the 10-year picture.',
          effects: { money: 0, stress: +8, community: 0 }, insight: 'total_cost',
          outcome: 'Every $1,000 of housing paid with loans costs roughly $1,300–$1,400 by the time it is repaid. "You\'re not paying this rent," she says. "A 27-year-old you haven\'t met is." It is the single most clarifying sentence you hear all year.' },
        { label: 'Ask why housing costs more than tuition', detail: 'Follow the structural question.',
          effects: { money: 0, stress: 0, community: +5 }, insight: 'supply',
          outcome: 'She drops the script. Enrollment up 30% in a decade, two dorms built, town zoning frozen since the 80s, and "cost of attendance" quietly inflated by rent the university does not control. "Tuition gets the headlines," she says. "Housing is where the money actually goes."' },
      ],
      reflection: 'Before this conversation, what did you think was the biggest cost of college? What do you think now?'
    },
    {
      id: 'union-jobs', chapter: 1, title: 'Hours for Rent', place: 'Student Union — Job Board',
      pos: [-14, 0, -26], icon: '☕',
      intro: 'The union job board, 4pm. Dining services: $13.50/hr, free shift meal. Off-campus warehouse: $19/hr, nights, 40 minutes away. A flyer for "resident advisor" positions: free room and board — worth about $14,000 — in exchange for being on duty, on call, and on display in the building where you live.',
      prompt: 'Your housing bill is due in pieces all year. How do you cover your share?',
      choices: [
        { label: 'Apply to be an RA', detail: 'The biggest compensation package on the board.',
          effects: { money: +14000, stress: +20, community: +10 }, insight: 'total_cost',
          outcome: 'You get it. Free housing transforms your finances — and colonizes your life. You break up parties thrown by people in your classes and take a 2am lockout call during finals. Housing paid in labor is still paid. But the debt you are not taking on is real, and you feel it every semester.' },
        { label: 'Dining hall, 12 hours a week', detail: 'Walkable, flexible, feeds you.',
          effects: { money: +5200, stress: +8, community: +5 }, insight: 'commute',
          outcome: 'The pay is modest but the commute is a staircase, and the shift meal quietly saves you $900 a year. You learn the second lesson of housing economics: a job near where you live is worth more than its wage.' },
        { label: 'Warehouse nights for the bigger wage', detail: '$19/hr is $19/hr.',
          effects: { money: +8000, stress: +25, community: -15 }, insight: 'commute',
          outcome: 'The paychecks are real. So is falling asleep in your 9am, and the 40-minute drive that eats a tank of gas a week. After netting out the car and the grades, the $5.50 premium over dining hall work shrinks to about $2. You did the math too late — but you did it.' },
      ],
      reflection: 'What is one hour of your time actually worth right now — and how did housing costs change that answer?'
    },

    // ============ CHAPTER 2 — AFTER GRADUATION ============
    {
      id: 'first-salary', chapter: 2, title: 'The Offer Letter', place: 'Coffee Shop — Downtown',
      pos: [34, 0, -8], icon: '📄',
      intro: 'Two years later. You graduated in May. The offer letter on your laptop says $52,000 — a number that sounded like wealth when you were a sophomore. The barista calls your name. Rent listings are open in the next tab: one-bedrooms downtown start at $1,650. Your gross monthly pay will be $4,333. Your take-home, closer to $3,400.',
      prompt: 'Time to set your housing budget. What number do you write down?',
      choices: [
        { label: 'Follow the 30% rule: cap at ~$1,300/mo gross', detail: 'The classic guideline.',
          effects: { money: 0, stress: -5, community: 0 }, insight: 'rule_30',
          outcome: 'At $1,300 you are not touching the glassy downtown towers — and that is the point. The 30% rule exists so that a broken transmission or a lost job is a problem, not a catastrophe. Boring math, load-bearing math.' },
        { label: 'Stretch to $1,700 for the downtown one-bedroom', detail: 'You earned this. Live where things happen.',
          effects: { money: -4800, stress: +15, community: +10 }, insight: 'rule_30',
          outcome: 'The apartment is beautiful. It is also 50% of your take-home, and you feel it by the second month — the gym you cancel, the trip you skip, the way a $400 car repair becomes an emergency. "Cost-burdened" stops being a vocabulary word.' },
        { label: 'Go under: split a two-bedroom at $900 each', detail: 'Roommates, again. On purpose this time.',
          effects: { money: +4800, stress: +5, community: +10 }, insight: 'roommate',
          outcome: 'Everyone said adulthood meant living alone. Instead you bank nearly $5,000 the first year and split every utility. Roommates are the most powerful affordability technology ever invented; the second most powerful is admitting it.' },
      ],
      reflection: 'Where do you think your idea of what housing you "should" have at 23 came from?'
    },
    {
      id: 'apartment-hunt', chapter: 2, title: 'The Application Gauntlet', place: 'Leasing Office — Transit Corridor',
      pos: [22, 0, -26], icon: '🔑',
      intro: 'The leasing agent is friendly right up until the checklist: proof of income at 3× rent, two years of rental history, credit score 650+, $75 application fee per applicant, non-refundable. You have a five-week-old job, a dorm for rental history, and a credit file thin as tissue paper.',
      prompt: 'The application is on the clipboard in front of you.',
      choices: [
        { label: 'Ask a parent or relative to co-sign', detail: 'A guarantor makes the numbers work.',
          effects: { money: -75, stress: +5, community: 0 }, insight: 'guarantor',
          outcome: 'Approved in two days. It stings a little — the system rated your actual reliability lower than a signature from someone born in 1968. You resolve to build the credit file that makes the next application yours alone. Also, you learn many can\'t make this move: no co-signer, no apartment.' },
        { label: 'Offer extra: larger deposit, pay stubs, an offer letter', detail: 'Negotiate around the checklist.',
          effects: { money: -1650, stress: +10, community: 0 }, insight: 'guarantor',
          outcome: 'The agent "checks with the manager" and comes back with a deal: double deposit, first and last month up front. You tie up $4,950 on day one — painful but survivable, and every dollar of the deposit is legally yours to reclaim. You photograph the checklist for posterity.' },
        { label: 'Walk — find a private landlord instead', detail: 'Skip the algorithm, talk to a human.',
          effects: { money: -50, stress: +12, community: +5 }, insight: 'tenant_rights',
          outcome: 'A retired teacher rents you the upstairs of a duplex after one conversation and one call to your boss. Cheaper, kinder, and completely dependent on luck and vibes — which is the problem. A fair system shouldn\'t require finding its exceptions.' },
      ],
      reflection: 'Screening exists because landlords carry real risk. Renters carry risk too. Who should hold the burden of proof, and why?'
    },
    {
      id: 'move-in', chapter: 2, title: 'Move-In Day', place: 'Your First Apartment — Maple & 3rd',
      pos: [12, 0, 6], icon: '📦',
      intro: 'Keys in hand. The apartment is smaller than the photos and smells faintly of paint covering something else. There is a scratch across the floor, a water stain on the bathroom ceiling, and a window that does not quite lock. The landlord\'s text: "All good? Just settle in, we\'ll sort paperwork later."',
      prompt: 'Your first hour in the apartment. What is it for?',
      choices: [
        { label: 'Document everything: photos, video, dated email', detail: 'Walk every room with your camera before one box comes in.',
          effects: { money: 0, stress: +2, community: 0 }, insight: 'deposit',
          outcome: 'Forty photos and a timestamped email: floor scratch, ceiling stain, broken lock. Eleven months later, that email quietly saves your entire $1,650 deposit. The best housing advice is often just: write it down while it is still true.' },
        { label: 'Unpack first, deal with it later', detail: 'You have a U-Haul for four more hours.',
          effects: { money: -900, stress: +8, community: 0 }, insight: 'deposit',
          outcome: 'Later never quite comes. At move-out, the scratch and the stain appear on an itemized deduction list as if you caused them — $900 gone from your deposit, your word against a checklist. Wear and tear isn\'t damage, but proof beats principle.' },
        { label: 'Demand the lock is fixed before you move a single box', detail: 'Habitability first.',
          effects: { money: 0, stress: +6, community: 0 }, insight: 'tenant_rights',
          outcome: 'The landlord grumbles, then sends someone that afternoon — a ground-floor window that won\'t lock is not a "later" problem, and you both know local code agrees with you. Asking felt confrontational for ten minutes. The lock works for a year.' },
      ],
      reflection: 'Why do you think so many renters never document move-in condition, even after being told to?'
    },
    {
      id: 'city-hall', chapter: 2, title: 'Public Comment', place: 'City Hall — Civic Square',
      pos: [42, 0, 18], icon: '🏛',
      intro: 'Tuesday, 7pm. City council, agenda item 4: a proposal to rezone the corridor near campus for a 240-unit apartment building — 48 units reserved as affordable. The room is packed. Homeowners cite traffic, shadows, "neighborhood character." Renters your age are mostly absent; they are at work, or they moved twice since the last election. There is a sign-up sheet for public comment.',
      prompt: 'The clerk calls for speakers.',
      choices: [
        { label: 'Speak in favor of building it', detail: 'Ninety seconds at the microphone.',
          effects: { money: 0, stress: +10, community: +15 }, insight: 'supply',
          outcome: 'Your voice shakes, and it does not matter. You are the only renter who speaks, and two council members quote you later — "we heard tonight from someone who actually competes for these apartments." The project passes 4–3. Housing policy is made by whoever shows up; tonight, that was you.' },
        { label: 'Stay and listen to every speaker', detail: 'Understand the opposition before judging it.',
          effects: { money: 0, stress: 0, community: +5 }, insight: 'supply',
          outcome: 'The opponents are not villains. They are people whose entire savings sit in one house, defending it the only way the system offers. The project passes anyway, 4–3. You leave understanding something harder than a slogan: everyone in the room was responding rationally to incentives someone else designed.' },
        { label: 'Skip it — one meeting can\'t matter', detail: 'You have laundry and a life.',
          effects: { money: 0, stress: -2, community: -10 }, insight: 'supply',
          outcome: 'The project fails 3–4. One vote. The local paper notes that 31 of 34 speakers were homeowners, median age 61. The 240 units are never built, and next year\'s rents rise unbothered. You did not attend the meeting, but the meeting attended your rent.' },
      ],
      reflection: 'Renters outnumber homeowners near campus but rarely show up to housing votes. What would actually change that?'
    },
    {
      id: 'rent-hike', chapter: 2, title: 'The Renewal Letter', place: 'Your Mailbox — Maple & 3rd',
      pos: [18, 0, 2], icon: '✉️',
      intro: 'Month eleven. The renewal letter is one paragraph: your rent will increase 12% — $198 more per month. "Market adjustment." Below it, the alternatives: month-to-month at a 20% premium, or vacate with 60 days\' notice. Moving would cost roughly $1,400 in deposits, truck, and time off, and every listing nearby has risen too.',
      prompt: 'You have two weeks to respond.',
      choices: [
        { label: 'Negotiate: counter with data', detail: 'Comparable listings, your on-time record, the cost of turnover.',
          effects: { money: -1200, stress: +8, community: 0 }, insight: 'lease_terms',
          outcome: 'You send comps and a polite paragraph noting that a vacant month costs them more than the difference. They come back at 7%. Not a victory parade — but $80 a month for one email is the best hourly rate of your year. Renewal prices are opening offers more often than renters believe.' },
        { label: 'Accept the increase, avoid the churn', detail: 'Moving is its own expense.',
          effects: { money: -2376, stress: +5, community: +5 }, insight: 'total_cost',
          outcome: 'Sometimes staying is the right math — turnover costs are real on both sides. But you notice the pattern: each year the increase assumes you will not push back, because last year you did not. Inertia is priced in.' },
        { label: 'Move to a cheaper place farther out', detail: 'A $1,380 apartment, 35 minutes away.',
          effects: { money: -1400, stress: +15, community: -10 }, insight: 'commute',
          outcome: 'The rent drops $270; the bus pass, the extra gas, and seventy commuting minutes a day quietly claw back most of it. Six months in, you calculate your true savings: about $61 a month, paid for in podcasts and missed dinners. Sometimes it is worth it. It is never free.' },
      ],
      reflection: 'The landlord\'s leverage came from your cost of leaving. What builds leverage on the renter\'s side?'
    },
    {
      id: 'night-market', chapter: 2, title: 'Five Years Out', place: 'Night Market — East End',
      pos: [54, 0, 4], icon: '🏮',
      intro: 'The night market glows. You run into three people from your graduating class. One still shares a four-bedroom with rotating roommates and has saved $30k toward a condo. One moved back home, banked two years of rent, and just bought a duplex in a cheaper city — living in half, renting out the other. One took the luxury tower at 22 and is starting savings from zero at 27, with excellent stories. All three seem genuinely okay.',
      prompt: 'Walking home, you think about the next five years. What is your housing goal, honestly?',
      choices: [
        { label: 'Ownership, as soon as possible', detail: 'Equity, stability, and an end to renewal letters.',
          effects: { money: 0, stress: +5, community: 0 }, insight: 'guarantor',
          outcome: 'A down payment at today\'s prices means years of deliberate boring choices — and knowing that ownership transfers risk to you along with equity: the roof, the market, the property tax. It is a strategy, not a finish line. You start the spreadsheet anyway.' },
        { label: 'Flexibility — rent well, stay mobile, invest the difference', detail: 'The best financial move is sometimes the best job in another city.',
          effects: { money: 0, stress: -5, community: 0 }, insight: 'rule_30',
          outcome: 'Renting is not "throwing money away" — it is buying flexibility, and flexibility has been the highest-yield asset of your twenties. The trick is actually investing the difference instead of spending it, which, you admit, is the part everyone skips.' },
        { label: 'Community first — stay rooted where you\'ve built a life', detail: 'Optimize for people, not price per square foot.',
          effects: { money: 0, stress: -5, community: +15 }, insight: 'studentification',
          outcome: 'You realize the neighbor on Maple Street taught you this before you had words for it: housing is not only shelter or an asset. It is the address where your life accumulates. Some returns don\'t appear on a spreadsheet, and you have stopped apologizing for counting them.' },
      ],
      reflection: 'All three classmates made defensible choices. What does that tell you about housing advice that claims there is one right answer?'
    },
  ];

  // ---- Build challenge (unlocked in chapter 2) ----
  const BUILD = {
    pos: [-2, 0, 42], icon: '🏗',
    title: 'The Corner Lot', place: 'Vacant Lot — Campus Edge',
    intro: 'The city bought the vacant lot between campus and Maple Street, and — after the zoning fight — opened a design competition: propose what should be built here. Budget: $12M. The brief asks you to balance four goods: homes, affordability, community, and green space. You have been sketching this in your head for two chapters. Now build it.',
    budget: 12,
    // categories used for scoring hints in the build UI
    goals: [
      { id: 'homes',      label: 'Homes created',    hint: 'Apartments, dorms, townhouses' },
      { id: 'afford',     label: 'Affordability',    hint: 'More small/shared units, fewer luxury towers' },
      { id: 'community',  label: 'Community',        hint: 'Civic space, shops, gathering places' },
      { id: 'green',      label: 'Green space',      hint: 'Trees, parks, gardens' },
    ],
    reflection: 'You had a budget, a map, and good intentions — the same things every planner has. What did you sacrifice first, and who would have felt that in real life?'
  };

  // ---- Chapter-end and final reflection prompts ----
  const REFLECTIONS = {
    ch1: [
      'Look at your money, stress, and community meters. Which one did you protect most this year — and was that a decision or a default?',
      'Name one housing cost you had never considered before this chapter.',
    ],
    ch2: [
      'Which encounter after graduation felt most unfair? Was the unfairness caused by a person, or by a system?',
      'What is one concrete thing you will do differently the first time you sign a real lease?',
    ],
    final: [
      'You collected insight cards throughout the game. Which single insight do you most want to remember in five years, and why?',
      'Housing outcomes in this game depended on money, knowledge, relationships, and showing up. Rank those four for your real life, and defend your ranking.',
    ],
  };

  return { WORLD, INTERIORS, INSIGHTS, ENCOUNTERS, BUILD, REFLECTIONS };
})();
