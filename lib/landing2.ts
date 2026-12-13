/*
 * Copy for the landing page (components/Welcome.tsx), Hungarian and English.
 * Only features that exist today; new ones carry a "new" badge. Claims here
 * (no card for the trial, no ads, haptics in the iPhone app) match the app.
 */

const HU = {
  nav: { features: "Funkciók", day: "Egy nap Berrivel", relationship: "Kapcsolatok", pricing: "Árak" },
  hero: {
    eyebrow: "Önismeret, napi pár percben",
    titleA: "Napi pár perc magadra.",
    titleB: "Berri már vár.",
    body: "Egy kérdés, egy pillanat magadra, néhány apró szokás vagy egy nyugodt légzés, amikor szükséged van rá. A Berripop segít jobban megérteni önmagad és a kapcsolataidat, Berri pedig veled örül minden apró lépésnek.",
    cta: "Kezdd el ingyen",
    secondary: "Töltsd ki az 1 perces kötődési tesztet",
    trust: ["Ingyenes kezdés, bankkártya nélkül", "4 napos Premium-próba", "A válaszaid alapból privátak"],
  },
  phone: {
    label: "A Berripop app Ma oldala: Berri, a mai teendők, a légzés és egy kapcsolati eredmény",
    today: { eyebrow: "Ma", hello: "Szia, Anna!", bowl: "Mai falatok: 2/3", group: "Mai teendőid", count: "3/4 kész", items: ["Mai kérdés", "Hogy vagy?", "Ittam egy pohár vizet", "Sétáltam 10 percet"] },
    calm: { eyebrow: "Nyugodj meg", phase: "Lélegezz be…", left: "Még 1:48", sounds: ["Eső", "Tenger", "Tűz"] },
    rel: { eyebrow: "Kapcsolati világ", title: "A szeretetnyelved", bars: [{ name: "Minőségi idő", v: 88 }, { name: "Elismerő szavak", v: 71 }, { name: "Testi érintés", v: 54 }, { name: "Szívességek", v: 38 }, { name: "Ajándékozás", v: 22 }], note: "Akkor érzed igazán, hogy fontos vagy, amikor valaki teljes figyelemmel veled van." },
  },
  day: {
    eyebrow: "Egy nap Berrivel",
    title: "Ott van, amikor kell, és nem tolakszik, amikor nem.",
    body: "Nem kell órákat töltened vele. Elfér a reggeli rutinodban, egy napközbeni szünetben, egy nehezebb pillanatban vagy az esti lecsendesedésben.",
    moments: [
      { time: "Reggel", title: "„Hogy vagy?” és a mai szokásaid", body: "Egy koppintással jelölöd, hogy érzed magad, és kipipálod az első szokásodat. Berri már ennek is örül." },
      { time: "Napközben", title: "Egy kérdés, ami megállít egy percre", body: "Két perc, egy kérdés, ami segít egy kicsit más szemmel nézni a napodra. Annyit írsz le, amennyit szeretnél, és csak akkor osztod meg, ha te is úgy döntesz." },
      { time: "Ha nehéz", title: "Lélegezz egyet Berrivel", body: "Berri veled lélegzik, eső vagy tenger hangja mellett. Az iPhone-appban rezgés és halk suhogás vezet, így csukott szemmel is követheted." },
      { time: "Este", title: "Napló, és ha kéred, egy kedves reflexió", body: "Leírod, mi történt veled aznap. Ha szeretnéd, Berri segít más szemszögből ránézni a gondolataidra, és feltesz egy kérdést, amin tovább gondolkodhatsz." },
    ],
  },
  features: {
    eyebrow: "Minden egy helyen",
    title: "Amit a Berripopban megtalálsz",
    isNew: "Új",
    items: [
      { id: "daily", title: "Napi kérdés", body: "Több mint száz átgondolt kérdés, amelyek segítenek jobban megismerni önmagad. Ha szeretnél, tovább is gondolkodhatsz rajtuk." },
      { id: "journey", title: "63 napos utazás", body: "Kilenc hét, kilenc téma, 63 apró lépés, a saját tempódban." },
      { id: "habits", title: "Napi szokások", body: "Válassz pár apró szokást, és pipáld ki őket nap mint nap. Saját szokás is felvehető.", isNew: true },
      { id: "calm", title: "Nyugodj meg Berrivel", body: "Vezetett légzés és nyugtató hangok: eső, tenger, tűzropogás, éjszakai rét.", isNew: true },
      { id: "checkin", title: "„Hogy vagy?” és hangulatnaptár", body: "Naponta jelölheted, hogyan érzed magad, idővel pedig felismerheted, mi hat rád jól, és mi az, ami lehúz." },
      { id: "journal", title: "Privát napló", body: "Csak a tiéd. AI-reflexiót csak akkor kapsz, ha kéred." },
      { id: "goals", title: "Célok és saját út", body: "Egy rövid felmérés alapján személyre szabott célokat ajánlunk, és 21 napos utat építünk köréjük." },
      { id: "relationship", title: "Kapcsolati világ", body: "Szeretetnyelv, kötődési stílus, trigger-térkép és kommunikációs fordító." },
      { id: "berri", title: "Berri és a világa", body: "Minden apró lépéseddel örömet szerzel Berrinek. Gyűjts csillagokat, és rendezd be a világát." },
      { id: "circle", title: "Közös út", body: "Haladjatok együtt a pároddal vagy a barátaiddal, egymást támogatva, versengés nélkül." },
      { id: "reminders", title: "iPhone-app és emlékeztetők", body: "Berri a zsebedben, egy kedves napi gondolattal, ha kéred." },
      { id: "privacy", title: "A te adataid, a te döntésed", body: "Te döntöd el, mit osztasz meg, és bármikor letöltheted vagy törölheted az adataidat." },
    ],
  },
  berri: {
    eyebrow: "Berri, a kis társad",
    title: "Minden apró lépés egy falat Berrinek.",
    body: "Egy megválaszolt kérdés, egy napi „Hogy vagy?”, egy elmentett pillanat: mindegyik örömet szerez Berrinek. Csillagokat gyűjthetsz, kincseket nyithatsz meg, és a saját ízlésed szerint rendezheted be Berri kis világát.",
    note: "És ami a legfontosabb: ha kimarad néhány nap, semmi baj. Berri nem haragszik, egyszerűen örül, amikor újra visszatérsz.",
    points: ["Napi három falat, három apró lépésből", "Csillagok és kincsesláda", "Saját világ, amit te rendezel be"],
  },
  calm: {
    phase: "Lélegezz be…",
    left: "Még 1:48",
    sounds: ["Eső", "Tenger", "Tűzropogás", "Éjszakai rét"],
  },
  habits: {
    list: [
      { icon: "💧", title: "Ittam egy pohár vizet", done: true },
      { icon: "🚶", title: "Sétáltam 10 percet", done: true },
      { icon: "📵", title: "Lefekvés előtt letettem a telefont", done: false },
    ],
    progress: "2/3 kész",
    cardTitle: "Mai szokásaim",
  },
  relationship: {
    eyebrow: "Kapcsolati világ",
    title: "Értsd meg, hogyan működsz a kapcsolataidban.",
    body: "Rövid tesztek és önismereti eszközök segítenek felismerni, hogyan éled meg a közelséget, mitől bizonytalanodsz el, és hogyan kommunikálod az érzéseidet.",
    items: [
      { title: "Szeretetnyelv", body: "Miből érzed, hogy szeretnek, és te hogyan mutatod meg." },
      { title: "Kötődési stílus", body: "Mi történik benned közelségben, csendben és vitában." },
      { title: "Trigger-térkép", body: "Mi billent ki, és mi segít visszatalálni magadhoz." },
      { title: "Kommunikációs fordító", body: "Hogyan mondd el úgy, hogy a másik meg is hallja." },
    ],
    testTitle: "Próbáld ki most, regisztráció nélkül",
    testBody: "Hat állítás, egy perc: merre hajlasz, amikor valaki közel kerül, elhallgat, vagy vitatkoztok?",
    testCta: "Kitöltöm a tesztet",
  },
  paths: {
    eyebrow: "Egyedül vagy együtt",
    title: "A saját utadon, vagy közösen",
    my: { name: "Saját út", title: "A te tempódban", body: "Önismeret, kérdések, szokások, napló és célok. Egy hely, ami csak rólad szól." },
    our: { name: "Közös út", title: "Együtt, egymást támogatva", body: "Hozzatok létre privát kört a pároddal vagy a barátaiddal! Haladjatok együtt, miközben mindenki maga dönt arról, mit szeretne megosztani." },
  },
  pricing: {
    eyebrow: "Árak",
    title: "Ingyen elkezdheted, és maradhatsz is ingyenes",
    freeName: "Ingyenes",
    freeNote: "Örökre ingyenes, bankkártya nélkül.",
    freePoints: [
      "Napi kérdés és a 63 napos utazás",
      "„Hogy vagy?”, hangulatnaptár és privát napló",
      "3 napi szokás",
      "Nyugodt légzés Berrivel és az eső hangja",
      "Berri, csillagok és kincsesláda",
      "4 napos Premium-próba, bankkártya nélkül",
    ],
    premiumName: "Premium",
    premiumNote: "Ha több lehetőséget szeretnél az önismeretben, a kapcsolataid megértésében és a mindennapi fejlődésben.",
    premiumPoints: [
      "A Kapcsolati világ részletes elemzései",
      "Mind a négy légzés, minden hang és időzítő",
      "Akár 8 szokás, saját szokásokkal",
      "Több cél, több kör és bővebb lehetőség az AI-alapú reflexiókra",
      "Heti fejlődési és napló-összefoglaló",
    ],
  },
  final: {
    title: "Kezdd egy kérdéssel. Ennyi az egész.",
    body: "Ingyenes kezdés, bankkártya nélkül. Pár perc, és már válaszolhatsz is az első kérdésre.",
  },
};

type LandingCopy = typeof HU;

const EN: LandingCopy = {
  nav: { features: "Features", day: "A day with Berri", relationship: "Relationships", pricing: "Pricing" },
  phone: {
    label: "The Berripop app's Today screen: Berri, today's to-dos, breathing and a relationship result",
    today: { eyebrow: "Today", hello: "Hi, Anna!", bowl: "Today's bites: 2/3", group: "Your day", count: "3/4 done", items: ["Today's question", "How are you?", "Drank a glass of water", "Walked 10 minutes"] },
    calm: { eyebrow: "Calm down", phase: "Breathe in…", left: "1:48 left", sounds: ["Rain", "Sea", "Fire"] },
    rel: { eyebrow: "Relationship world", title: "Your love language", bars: [{ name: "Quality time", v: 88 }, { name: "Words of affirmation", v: 71 }, { name: "Physical touch", v: 54 }, { name: "Acts of service", v: 38 }, { name: "Receiving gifts", v: 22 }], note: "You feel truly important when someone is with you with their full attention." },
  },
  hero: {
    eyebrow: "Self-discovery, a few minutes a day",
    titleA: "A few minutes a day for you.",
    titleB: "Berri is waiting.",
    body: "A question, a moment for yourself, a few small habits or a calm breath when you need it. Berripop helps you understand yourself and your relationships better, and Berri celebrates every small step with you.",
    cta: "Start for free",
    secondary: "Take the 1-minute attachment test",
    trust: ["Free to start, no card needed", "4-day Premium trial", "Your answers are private by default"],
  },
  day: {
    eyebrow: "A day with Berri",
    title: "There when you need it, never in your way.",
    body: "It doesn't take hours. It fits into your morning routine, a break during the day, a harder moment or your evening wind-down.",
    moments: [
      { time: "Morning", title: "“How are you?” and today's habits", body: "One tap to mark how you feel, and you tick off your first habit. Berri is already happy." },
      { time: "During the day", title: "A question that makes you pause", body: "Two minutes, one question that helps you see your day a little differently. Write as much as you like, and share it only if you decide to." },
      { time: "When it's hard", title: "Take a breath with Berri", body: "Berri breathes with you, with rain or the sea in the background. In the iPhone app, gentle vibrations and a soft whoosh guide you, so you can follow it with your eyes closed." },
      { time: "Evening", title: "A journal, and a kind reflection if you want one", body: "Write down what happened today. If you like, Berri helps you look at your thoughts from another angle and asks a question to think about." },
    ],
  },
  features: {
    eyebrow: "All in one place",
    title: "What you'll find in Berripop",
    isNew: "New",
    items: [
      { id: "daily", title: "Daily question", body: "More than a hundred thoughtful questions that help you get to know yourself. Go further with follow-ups if you like." },
      { id: "journey", title: "63-day journey", body: "Nine weeks, nine themes, 63 small steps, at your own pace." },
      { id: "habits", title: "Daily habits", body: "Pick a few small habits and tick them off day by day. You can add your own too.", isNew: true },
      { id: "calm", title: "Calm down with Berri", body: "Guided breathing and calming sounds: rain, sea, crackling fire, night meadow.", isNew: true },
      { id: "checkin", title: "“How are you?” and mood calendar", body: "Mark how you feel each day, and over time see what does you good and what drags you down." },
      { id: "journal", title: "Private journal", body: "Only yours. You get an AI reflection only when you ask for one." },
      { id: "goals", title: "Goals and your own path", body: "A short check-in suggests personal goals, and we build a 21-day path around them." },
      { id: "relationship", title: "Relationship world", body: "Love language, attachment style, trigger map and a communication translator." },
      { id: "berri", title: "Berri and its world", body: "Every small step makes Berri happy. Collect stars and decorate its world." },
      { id: "circle", title: "Shared path", body: "Grow together with your partner or friends, supporting each other, never competing." },
      { id: "reminders", title: "iPhone app and reminders", body: "Berri in your pocket, with a kind daily thought if you want one." },
      { id: "privacy", title: "Your data, your choice", body: "You decide what to share, and you can download or delete your data at any time." },
    ],
  },
  berri: {
    eyebrow: "Berri, your little companion",
    title: "Every small step is a bite for Berri.",
    body: "An answered question, a daily “How are you?”, a saved moment: each one makes Berri happy. Collect stars, unlock treasures and decorate Berri's little world your way.",
    note: "Most importantly: if you miss a few days, that's fine. Berri isn't upset, just happy when you come back.",
    points: ["Three bites a day, from three small steps", "Stars and a treasure chest", "A world of its own that you decorate"],
  },
  calm: {
    phase: "Breathe in…",
    left: "1:48 left",
    sounds: ["Rain", "Sea", "Crackling fire", "Night meadow"],
  },
  habits: {
    list: [
      { icon: "💧", title: "Drank a glass of water", done: true },
      { icon: "🚶", title: "Walked 10 minutes", done: true },
      { icon: "📵", title: "Put my phone away before bed", done: false },
    ],
    progress: "2/3 done",
    cardTitle: "My habits today",
  },
  relationship: {
    eyebrow: "Relationship world",
    title: "Understand how you work in your relationships.",
    body: "Short tests and self-discovery tools help you see how you experience closeness, what makes you feel unsure, and how you put your feelings into words.",
    items: [
      { title: "Love language", body: "What makes you feel loved, and how you show it." },
      { title: "Attachment style", body: "What happens in you with closeness, silence and conflict." },
      { title: "Trigger map", body: "What throws you off balance, and what helps you find your way back." },
      { title: "Communication translator", body: "How to say it so the other person really hears it." },
    ],
    testTitle: "Try it now, no sign-up needed",
    testBody: "Six statements, one minute: which way do you lean when someone gets close, goes quiet, or you argue?",
    testCta: "Take the test",
  },
  paths: {
    eyebrow: "On your own or together",
    title: "On your own path, or together",
    my: { name: "My path", title: "At your own pace", body: "Self-discovery, questions, habits, a journal and goals. A place that's only about you." },
    our: { name: "Shared path", title: "Together, supporting each other", body: "Create a private circle with your partner or friends. Grow together while everyone decides what they want to share." },
  },
  pricing: {
    eyebrow: "Pricing",
    title: "Start for free, and stay free if you like",
    freeName: "Free",
    freeNote: "Free forever, no card needed.",
    freePoints: [
      "Daily question and the 63-day journey",
      "“How are you?”, mood calendar and private journal",
      "3 daily habits",
      "Calm breathing with Berri and the sound of rain",
      "Berri, stars and the treasure chest",
      "4-day Premium trial, no card needed",
    ],
    premiumName: "Premium",
    premiumNote: "For more room to understand yourself, your relationships and your everyday growth.",
    premiumPoints: [
      "Detailed analyses in the Relationship world",
      "All four breathing patterns, every sound and the timer",
      "Up to 8 habits, including your own",
      "More goals, more circles and more AI reflections",
      "Weekly progress and journal summary",
    ],
  },
  final: {
    title: "Start with one question. That's all it takes.",
    body: "Free to start, no card needed. A few minutes, and you can answer your first question.",
  },
};

export const landing2 = { hu: HU, en: EN } satisfies Record<"hu" | "en", LandingCopy>;
