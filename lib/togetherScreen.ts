/* Együtt and Profil: their words and the small rules, apart from the screens so tests can read them. */

/** Where today's shared question stands for this member: theirs to answer, waiting for the others, or something to read. */
export type DailyState = "answer" | "wait" | "read";
export function dailyState(meId: string, completedBy: readonly string[]): DailyState {
  if (!completedBy.includes(meId)) return "answer";
  return completedBy.some(id => id !== meId) ? "read" : "wait";
}

/** "Bence", "Bence és Anna", "Bence, Anna és Kata". */
export function nameList(names: readonly string[], and: string): string {
  return names.length < 2 ? names[0] ?? "" : `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;
}

type Together = {
  daily: string; and: string; answered: (names: string) => string; nobody: string; opensAfter: string;
  wait: string; read: string; answer: string; look: string;
  forTwo: string; forMore: string; forOne: string;
  note: string; noteSub: string; path: string; pathSub: (n: number) => string;
  counters: string; countersSub: string; milestones: string; milestonesSub: (n: number, total: number) => string;
  circles: string; members: string; invite: string; inviteSub: string; newCircle: string; newCircleSub: string;
  settings: string; settingsSub: string; how: string; howSub: string; allMoments: string;
  aloneEyebrow: string; aloneTitle: string; aloneHead: string; aloneBody: string; haveCode: string; gives: string;
  giveList: { question: string; game: string; /** Starting one is Premium: said here too. */ gameSub: string; notes: string; path: string; counters: string };
};

export const TOGETHER_COPY: Record<"hu" | "en", Together> = {
  hu: {
    daily: "A mai közös kérdés", and: "és", answered: n => `${n} már válaszolt.`, nobody: "Ma még senki nem válaszolt. Kezdd te!", opensAfter: "A tiéd után nyílik meg.",
    wait: "A tiéd megvan. Ha más is válaszol, itt fogod látni.", read: "A tiéd is megvan.", answer: "Válaszolok", look: "Megnézem",
    forTwo: "Kettőtöknek", forMore: "Nektek, együtt", forOne: "Ami együtt vár rátok",
    note: "Cetlit küldök", noteSub: "Egy kedves mondat, ami megvárja", path: "Közös utazás", pathSub: n => (n ? `${n} nap közösen kész` : "Az első közös napotok vár"),
    counters: "Számlálónk", countersSub: "Mit számoljon Berri nektek?", milestones: "Közös mérföldkövek", milestonesSub: (n, total) => `${n} / ${total} elérve`,
    circles: "Köreim", members: "Tagok", invite: "Meghívok valakit", inviteSub: "Linkkel vagy kóddal", newCircle: "Új kör vagy meghívókód", newCircleSub: "Kezdj újat, vagy csatlakozz",
    settings: "Köreim és beállítások", settingsSub: "Váltás, név, kilépés", how: "Így működik a kör", howSub: "Mi privát, és mit lát a másik", allMoments: "Mutasd mindet",
    aloneEyebrow: "Még egyedül vagy itt", aloneTitle: "Együtt", aloneHead: "Hívd meg, aki fontos neked", aloneBody: "A párod, egy barát vagy a családod. Ugyanarra a kérdésre válaszoltok, és te döntöd el, mit osztasz meg.",
    haveCode: "Van egy meghívókódom, vagy saját nevű kört kezdek", gives: "Ezt kapjátok együtt",
    giveList: { question: "Napi közös kérdés", game: "Játsszatok együtt", gameSub: "Titkos válaszok, közös eredmény. Premiummal indítható, a másik ingyen játszik.", notes: "Cetlik egymásnak", path: "Közös utazás, napról napra", counters: "Számláló a fontos napjaitokhoz" },
  },
  en: {
    daily: "Today's shared question", and: "and", answered: n => `${n} already answered.`, nobody: "Nobody has answered yet today. You go first!", opensAfter: "It opens after yours.",
    wait: "Yours is in. When someone else answers, you'll see it here.", read: "Yours is in too.", answer: "Answer", look: "Take a look",
    forTwo: "For you two", forMore: "For all of you", forOne: "Waiting for you together",
    note: "Send a note", noteSub: "A kind line that waits for them", path: "Shared journey", pathSub: n => (n ? `${n} ${n === 1 ? "day" : "days"} done together` : "Your first day together is waiting"),
    counters: "Our counter", countersSub: "What should Berri count for you?", milestones: "Shared milestones", milestonesSub: (n, total) => `${n} / ${total} reached`,
    circles: "My circles", members: "Members", invite: "Invite someone", inviteSub: "With a link or a code", newCircle: "New circle or invite code", newCircleSub: "Start one, or join",
    settings: "My circles and settings", settingsSub: "Switch, name, leave", how: "How a circle works", howSub: "What is private, and what others see", allMoments: "Show all",
    aloneEyebrow: "Just you here so far", aloneTitle: "Together", aloneHead: "Invite someone who matters to you", aloneBody: "Your partner, a friend or family. You answer the same question, and you decide what you share.",
    haveCode: "I have an invite code, or want to name my own circle", gives: "What you get together",
    giveList: { question: "A shared question every day", game: "Play together", gameSub: "Secret answers, one result. Starting a game is Premium, the other plays for free.", notes: "Notes to each other", path: "A shared journey, day by day", counters: "A counter for your big days" },
  },
};

type Profile = {
  edit: string; progress: string; streak: string; streakSub: string; milestones: string; badges: string; world: string;
  plan: string; planName: string; planFree: string; planPaid: string; summary: string; summarySub: string;
  keeps: string; notes: string; notesSub: string; counters: string; countersSub: string;
  settings: string; reminders: string; remindersSub: string; look: string; lookSub: string; lock: string; lockSub: string;
  icon: string; iconSub: string; language: string; privacy: string; privacySub: string; account: string; accountSub: string;
};

export const PROFILE_COPY: Record<"hu" | "en", Profile> = {
  hu: {
    edit: "Név átírása", progress: "Amit elértem", streak: "Sorozat és XP", streakSub: "Így gyűlik", milestones: "Mérföldköveim", badges: "Jelvényeim", world: "Berri világa",
    plan: "Csomagom", planName: "Előfizetés", planFree: "Mi van benne, és mit ad a Premium", planPaid: "Részletek és kezelés", summary: "Heti összefoglaló", summarySub: "A heted a saját válaszaidból",
    keeps: "Amit őrzök", notes: "Cetlisdoboz", notesSub: "A cetlik, amiket megtartottál", counters: "Számlálóim", countersSub: "Nyaralás, évforduló, új kezdet",
    settings: "Beállítások", reminders: "Emlékeztetők", remindersSub: "Mikor szóljon Berri", look: "Megjelenés", lookSub: "Világos vagy sötét, háttér", lock: "Zár", lockSub: "Face ID vagy kód",
    icon: "Appikon", iconSub: "Berri a kezdőképernyőn", language: "Nyelv", privacy: "Adatvédelem", privacySub: "Mit tárolunk, és mire használjuk", account: "Fiókom és adataim", accountSub: "E-mail, AI, letöltés, törlés",
  },
  en: {
    edit: "Edit name", progress: "What I've reached", streak: "Streak and XP", streakSub: "How it adds up", milestones: "My milestones", badges: "My badges", world: "Berri's world",
    plan: "My plan", planName: "Subscription", planFree: "What's included, and what Premium adds", planPaid: "Details and managing it", summary: "Weekly summary", summarySub: "Your week, from your own answers",
    keeps: "What I keep", notes: "Note box", notesSub: "The notes you kept", counters: "My counters", countersSub: "A trip, an anniversary, a new start",
    settings: "Settings", reminders: "Reminders", remindersSub: "When Berri should nudge you", look: "Appearance", lookSub: "Light or dark, background", lock: "Lock", lockSub: "Face ID or passcode",
    icon: "App icon", iconSub: "Berri on your Home Screen", language: "Language", privacy: "Privacy", privacySub: "What we store, and why", account: "My account and data", accountSub: "Email, AI, download, delete",
  },
};
