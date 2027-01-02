/* The words of the circle games. Names are only used as they are, so any name reads well. */
import type { GameCategory } from "./bank";
import type { GameKind, GameMode } from "./rules";

type Copy = {
  name: Record<GameKind, string>; teaser: Record<GameKind, string>; eyebrow: string; premium: string; free: string;
  play: string; join: string; resume: string; inside: (n: number, total: number) => string; running: string; seeResult: string; finished: string; busy: string; last: string;
  setup: string; how: Record<GameKind, string>; who: string; whoHint: string; modes: Record<GameMode, { name: string; sub: string }>; category: string; categories: Record<GameCategory, string>; mixed: string;
  start: string; upgrade: string; upgradeBody: string; startFailed: string; startBusy: string; failed: string;
  question: (n: number, total: number) => string; me: string; secret: string; pairSecret: string; vote: string; once: string;
  voted: string; votedOf: (n: number, total: number) => string; waitNote: string; lobby: string; lobbyNote: string; isIn: string; notIn: string; ready: string; readyNote: string; seconds: (n: number) => string; late: string; lateNote: string; missed: (names: string) => string; few: string; fewNote: string; missing: string; points: string; nextIn: (n: number) => string; end: string; endAsk: string; endYes: string;
  result: string; most: string; tie: string; votes: (n: number) => string; same: string; sameSub: string; different: string; differentSub: string; chose: string;
  react: string; talk: string; toSummary: string;
  over: string; favourite: string; surprise: string; everywhere: string; agreed: string; divided: string; inQuestions: (n: number) => string; howAlike: string; matches: (n: number, total: number) => string;
  again: string; close: string; ended: string; endedBody: string;
  lines: { clear: ((name: string) => string)[]; all: ((name: string) => string)[]; self: ((name: string) => string)[]; tie: string[]; same: string[]; different: string[]; score: [number, string][] };
  talks: { one: ((name: string) => string)[]; tie: string[]; same: string[]; different: string[] };
  news: { invite: (host: string) => string; on: string; done: string; lobby: (game: string) => string; open: (game: string, n: number, total: number) => string; doneSub: string };
};

export const GAME_COPY: Record<"hu" | "en", Copy> = {
  hu: {
    name: { vote: "Titkos szavazás", pair: "Egyezünk vagy versenyzünk?" },
    teaser: { vote: "Kiderül, mennyire látjátok ugyanúgy egymást.", pair: "Ugyanaz a kérdés, két titkos válasz. Egyre gondoltok?" },
    eyebrow: "Játsszunk!", premium: "Premium", free: "Csatlakozni ingyenes",
    play: "Új játék", join: "Belépek", resume: "Visszalépek", inside: (n, total) => `Most gyülekezünk: ${n} / ${total} játékos van bent.`, running: "Megy a játék, gyere vissza!", seeResult: "Megnézem az eredményt", finished: "Vége a játéknak, itt az összesítő.", busy: "Most mások játszanak a körben. Utána ti jöttök!", last: "Legutóbbi eredmény",
    setup: "Új játék", how: { vote: "Egyszerre játsszátok: ha mindenki belépett, indul. Kérdésenként 20 másodpercetek van titokban szavazni. Aki kimarad, arra a kérdésre 0 pontot kap.", pair: "Egyszerre játsszátok: ha mindketten beléptetek, indul. Kérdésenként 20 másodpercetek van titokban választani. Ha ugyanarra gondoltatok, mindketten kaptok egy pontot." },
    who: "Kik játszanak?", whoHint: "Ketten páros játékot kaptok, hárman vagy többen titkos szavazást.",
    modes: { quick: { name: "Gyors", sub: "5 kérdés, pár perc" }, full: { name: "Teljes", sub: "10 kérdés egy témából" }, surprise: { name: "Meglepetés", sub: "7 kérdés, Berri keveri" } },
    category: "Miről szóljon?", categories: { adventure: "Spontán és kalandos", funny: "Vicces", habits: "Személyiség és szokások", bonds: "Kapcsolatok és barátság", bold: "Merész", who: "Melyikőtök?", pick: "Mit választanátok?" }, mixed: "Vegyesen",
    start: "Meghívás a váróba", upgrade: "Megnézem a Premiumot", upgradeBody: "Játékot indítani Premiummal lehet. Akit meghívsz, ingyen játszik veled.", startFailed: "Most nem sikerült elindítani. Próbáld újra!", startBusy: "Már megy egy játék ebben a körben.", failed: "Most nem sikerült. Próbáld újra!",
    question: (n, total) => `${n}. kérdés / ${total}`, me: "Én", secret: "A szavazatod titkos. A felfedésnél is csak a számok látszanak.", pairSecret: "A másik nem látja, mit választasz, amíg ő is nem választott.", vote: "Ez a szavazatom", once: "Ha lejár az idő, a kijelölt választásod számít.",
    voted: "Megvan a szavazatod!", votedOf: (n, total) => `${n} / ${total} szavazott`, waitNote: "Mindjárt jön az eredmény.", lobby: "Várunk mindenkit", lobbyNote: "Hagyd nyitva ezt a képernyőt. Amint mindenki belépett, a játék magától elindul.", isIn: "Bent", notIn: "Még nincs itt", ready: "Mindenki itt van!", readyNote: "Mindjárt jön az első kérdés.", seconds: n => `${n} másodperc`, late: "Lejárt az idő", lateNote: "Erre a kérdésre most nem jár pont. Jön az eredmény!", missed: n => `Nem szavazott időben: ${n} (0 pont)`, few: "Most nincs eredmény", fewNote: "Túl kevesen szavaztatok időben.", missing: "Valaki nem válaszolt időben, most nincs pont", points: "Pontok", nextIn: n => `Következő kérdés: ${n} mp`, end: "Játék lezárása", endAsk: "Lezárod a játékot mindenkinek?", endYes: "Lezárom",
    result: "Megvan az eredmény!", most: "A legtöbben őt választottátok", tie: "Döntetlen! Közös győztesek", votes: n => `${n} szavazat`, same: "Ugyanarra gondoltatok!", sameSub: "+1 pont mindkettőtöknek", different: "Ezt másképp látjátok!", differentSub: "Most nincs pont, de van miről beszélni", chose: "választása",
    react: "Mit szólsz hozzá?", talk: "Beszéljétek meg", toSummary: "Jöhet az összesítő",
    over: "Ez volt a játék!", favourite: "A közösség kedvence", surprise: "A legnagyobb meglepetés", everywhere: "A legtöbb kérdésnél felmerült", agreed: "Ebben értettetek leginkább egyet", divided: "Ez osztott meg benneteket leginkább", inQuestions: n => `${n} kérdésnél`, howAlike: "Mennyire gondolkodtok egyformán?", matches: (n, total) => `${n} egyező válasz ${[1, 5].includes(total) ? "az" : "a"} ${total} kérdésből`,
    again: "Játsszunk még egyet", close: "Kész", ended: "A játék véget ért", endedBody: "Ezt a játékot lezárták, mielőtt végigértetek volna rajta.",
    lines: {
      clear: [n => `${n}, úgy látom, rólad elég határozott képük van! 😄`, n => `${n}, ezt most már nem tagadhatod le!`, n => `Hoppá! ${n}, számítottál erre?`, n => `${n}, én is rád tippeltem volna. 🫐`],
      all: [n => `${n}, ebben mindenki egyetért. Ilyet én is ritkán látok! 😂`, n => `Egyhangú! ${n}, ez már hivatalos.`],
      self: [n => `${n}, és te is magadra szavaztál. Ez az önismeret! 😎`],
      tie: ["Ez szoros volt! Itt még én sem tudnék dönteni. 😄", "Döntetlen! Lehet, hogy össze kéne fognotok?"],
      same: ["Ti tényleg egy hullámhosszon vagytok! 💜", "Gyanús. Biztos nem súgtatok egymásnak? 😄", "Két titkos válasz, egy gondolat!"],
      different: ["Hoppá! Erre én is kíváncsi vagyok. 😮", "Két nézőpont, egy csapat. Meséljetek!", "Na, ebből jó beszélgetés lesz! 😄"],
      score: [[90, "Ti egymás gondolataiban olvastok! 💜"], [60, "Elég jól egy hullámhosszon vagytok! De azért maradt néhány dolog, amin még meglepődhettek."], [30, "Van, amiben egyeztek, és van, amiben izgalmasan különböztök. Így a jó!"], [0, "Két külön világ, és ez adja a legjobb beszélgetéseket! 😄"]],
    },
    talks: {
      one: [n => `${n}, tényleg így van?`, () => "Ki lepődött meg legjobban az eredményen?", () => "Kit gondoltatok teljesen másnak?", n => `Mi jutott eszetekbe, amikor ezt olvastátok: ${n}?`],
      tie: ["Melyikük tenné meg előbb?", "Ki lepődött meg legjobban az eredményen?"],
      same: ["Mikor derült ez ki először?", "Meséljetek egy történetet, ami ezt bizonyítja!"],
      different: ["Mondjátok el egymásnak, miért így választottatok!", "Melyikőtök lepődött meg jobban?"],
    },
    news: { invite: h => `${h} játszani hív 🎲`, on: "Vár rád a játék 🎲", done: "Vége a játéknak 🎉", lobby: g => `${g} · lépj be a váróba`, open: (g, n, total) => `${g} · ${n}. kérdés / ${total}`, doneSub: "Nézd meg, mi lett a vége" },
  },
  en: {
    name: { vote: "Secret vote", pair: "Same mind or not?" },
    teaser: { vote: "Find out how alike you see each other.", pair: "One question, two secret answers. Are you thinking the same?" },
    eyebrow: "Let's play!", premium: "Premium", free: "Joining is free",
    play: "New game", join: "Join", resume: "Go back in", inside: (n, total) => `Getting together: ${n} / ${total} players are in.`, running: "The game is on, come back!", seeResult: "See the result", finished: "The game is over, here is how it went.", busy: "Others in the circle are playing now. You're next!", last: "Last result",
    setup: "New game", how: { vote: "You play at the same time: it starts when everyone is in. You have 20 seconds to vote in secret on each question. Whoever misses one gets 0 points for it.", pair: "You play at the same time: it starts when you are both in. You have 20 seconds to choose in secret on each question. If you were thinking the same, you both get a point." },
    who: "Who's playing?", whoHint: "Two of you get the game for two, three or more the secret vote.",
    modes: { quick: { name: "Quick", sub: "5 questions, a few minutes" }, full: { name: "Full", sub: "10 questions on one topic" }, surprise: { name: "Surprise", sub: "7 questions, Berri's mix" } },
    category: "What about?", categories: { adventure: "Spontaneous", funny: "Funny", habits: "Personality and habits", bonds: "Bonds and friendship", bold: "Bold", who: "Which of you?", pick: "What would you pick?" }, mixed: "A mix",
    start: "Invite them to the waiting room", upgrade: "See Premium", upgradeBody: "Starting a game is Premium. Whoever you invite plays for free.", startFailed: "It couldn't start just now. Try again!", startBusy: "A game is already on in this circle.", failed: "That didn't work. Try again!",
    question: (n, total) => `Question ${n} / ${total}`, me: "Me", secret: "Your vote is secret. Even the result only shows numbers.", pairSecret: "They can't see your choice until they have chosen too.", vote: "That's my vote", once: "When time is up, your selected answer counts.",
    voted: "Your vote is in!", votedOf: (n, total) => `${n} / ${total} voted`, waitNote: "The result is coming in a moment.", lobby: "Waiting for everyone", lobbyNote: "Keep this screen open. The game starts by itself as soon as everyone is in.", isIn: "Here", notIn: "Not here yet", ready: "Everyone is here!", readyNote: "The first question is coming.", seconds: n => `${n} ${n === 1 ? "second" : "seconds"}`, late: "Time is up", lateNote: "No point for this question. Here comes the result!", missed: n => `No vote in time: ${n} (0 points)`, few: "No result this time", fewNote: "Too few of you voted in time.", missing: "Someone didn't answer in time, no point", points: "Points", nextIn: n => `Next question: ${n} s`, end: "End the game", endAsk: "End the game for everyone?", endYes: "End it",
    result: "The result is in!", most: "Most of you chose", tie: "It's a tie! Joint winners", votes: n => `${n} ${n === 1 ? "vote" : "votes"}`, same: "You were thinking the same!", sameSub: "+1 point for both of you", different: "You see this differently!", differentSub: "No point this time, but plenty to talk about", chose: "chose",
    react: "What do you think?", talk: "Talk about it", toSummary: "See how it went",
    over: "That was the game!", favourite: "The circle's favourite", surprise: "The biggest surprise", everywhere: "Came up most often", agreed: "You agreed most on this", divided: "This divided you the most", inQuestions: n => `on ${n} ${n === 1 ? "question" : "questions"}`, howAlike: "How alike do you think?", matches: (n, total) => `${n} matching ${n === 1 ? "answer" : "answers"} out of ${total}`,
    again: "Play another one", close: "Done", ended: "The game has ended", endedBody: "This game was ended before you got to the finish.",
    lines: {
      clear: [n => `${n}, they seem pretty sure about you! 😄`, n => `${n}, no denying it now!`, n => `Oops! ${n}, did you see that coming?`, n => `${n}, I would have guessed you too. 🫐`],
      all: [n => `${n}, everyone agrees. Even I rarely see that! 😂`, n => `Unanimous! ${n}, it's official.`],
      self: [n => `${n}, and you voted for yourself. That's self-knowledge! 😎`],
      tie: ["That was close! Even I couldn't decide. 😄", "A tie! Maybe you should team up?"],
      same: ["You really are on the same wavelength! 💜", "Suspicious. Sure nobody whispered? 😄", "Two secret answers, one thought!"],
      different: ["Oops! Now I'm curious too. 😮", "Two points of view, one team. Tell me more!", "This will make a good talk! 😄"],
      score: [[90, "You two read each other's minds! 💜"], [60, "You're pretty much on the same wavelength! With a few surprises left."], [30, "Alike in some things, excitingly different in others. Just right!"], [0, "Two different worlds, and that makes the best conversations! 😄"]],
    },
    talks: {
      one: [n => `${n}, is that really true?`, () => "Who was most surprised by the result?", () => "Who did you see completely differently?", n => `What came to mind when you read: ${n}?`],
      tie: ["Which of them would do it first?", "Who was most surprised by the result?"],
      same: ["When did you first find this out?", "Tell a story that proves it!"],
      different: ["Tell each other why you chose that!", "Which of you was more surprised?"],
    },
    news: { invite: h => `${h} wants to play 🎲`, on: "The game is waiting for you 🎲", done: "Your game is over 🎉", lobby: g => `${g} · join the waiting room`, open: (g, n, total) => `${g} · question ${n} / ${total}`, doneSub: "See how it turned out" },
  },
};
