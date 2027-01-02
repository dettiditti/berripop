/* The questions of the circle games. Ids are stored with the games: never reuse or renumber one, only add. */

export const VOTE_CATEGORIES = ["adventure", "funny", "habits", "bonds", "bold"] as const;
export type VoteCategory = (typeof VOTE_CATEGORIES)[number];
/** For two: who of the two would (`who`), or which of two things (`pick`). */
export const PAIR_CATEGORIES = ["who", "pick"] as const;
export type PairCategory = (typeof PAIR_CATEGORIES)[number];
export type GameCategory = VoteCategory | PairCategory;

type Words = { hu: string; en: string };
export type VoteQuestion = { id: string; category: VoteCategory; text: Words };
export type PairQuestion = { id: string; category: PairCategory; text: Words; /** Only for `pick`. */ a?: Words; b?: Words };

const v = (n: number, category: VoteCategory, hu: string, en: string): VoteQuestion => ({ id: `v${n}`, category, text: { hu, en } });
const who = (n: number, hu: string, en: string): PairQuestion => ({ id: `p${n}`, category: "who", text: { hu, en } });
const pick = (n: number, hu: string, en: string, a: [string, string], b: [string, string]): PairQuestion => ({ id: `p${n}`, category: "pick", text: { hu, en }, a: { hu: a[0], en: a[1] }, b: { hu: b[0], en: b[1] } });

/** Titkos szavazás: three to ten players, everyone votes for one of them. */
export const VOTE_QUESTIONS: readonly VoteQuestion[] = [
  v(1, "adventure", "Ki indulna el legkönnyebben egy spontán világ körüli útra?", "Who would set off on a spontaneous trip around the world most easily?"),
  v(2, "adventure", "Ki költözne el holnap egy másik országba?", "Who would move to another country tomorrow?"),
  v(3, "habits", "Ki bírná legtovább telefon nélkül?", "Who would last longest without their phone?"),
  v(4, "bonds", "Ki tudna a legkönnyebben új barátokat szerezni?", "Who makes new friends most easily?"),
  v(5, "adventure", "Ki nyerne egy túlélőversenyben?", "Who would win a survival contest?"),
  v(6, "funny", "Ki költené el leghamarabb a lottónyereményét?", "Who would spend their lottery win the fastest?"),
  v(7, "bold", "Ki vállalna be egy őrült ötletet gondolkodás nélkül?", "Who would say yes to a crazy idea without thinking?"),
  v(8, "funny", "Ki lenne a legjobb titkos ügynök?", "Who would make the best secret agent?"),
  v(9, "funny", "Ki tudná a legjobban megőrizni a pókerarcát?", "Who has the best poker face?"),
  v(10, "funny", "Ki nevetné el magát egy komoly helyzetben?", "Who would burst out laughing at a serious moment?"),
  v(11, "adventure", "Ki szervezné meg a legjobb közös utazást?", "Who would plan the best trip together?"),
  v(12, "funny", "Ki tévedne el legkönnyebben egy idegen városban?", "Who would get lost most easily in a strange city?"),
  v(13, "habits", "Ki tudna a legtovább aludni hétvégén?", "Who could sleep in the longest at the weekend?"),
  v(14, "funny", "Ki lenne a legjobb műsorvezető?", "Who would make the best TV host?"),
  v(15, "bold", "Ki tudna a legkönnyebben meggyőzni másokat?", "Who could talk others into anything?"),
  v(16, "bold", "Ki mondaná ki először, amit mindenki gondol?", "Who would be the first to say what everyone is thinking?"),
  v(17, "habits", "Ki tudna a legjobban improvizálni?", "Who is the best at improvising?"),
  v(18, "habits", "Ki lenne a legjobb lakótárs?", "Who would be the best flatmate?"),
  v(19, "habits", "Ki tudna a legkönnyebben titkot tartani?", "Who is the best at keeping a secret?"),
  v(20, "bold", "Ki kezdeményezne először egy idegennél?", "Who would be the first to talk to a stranger?"),
  v(21, "bold", "Ki lenne a legjobb vállalkozó?", "Who would make the best entrepreneur?"),
  v(22, "bold", "Ki vállalna be egy teljesen új szakmát?", "Who would take on a completely new profession?"),
  v(23, "habits", "Ki tudná a legjobban kezelni a váratlan helyzeteket?", "Who handles the unexpected best?"),
  v(24, "bonds", "Ki szervezne meglepetésbulit a többieknek?", "Who would throw the others a surprise party?"),
  v(25, "bold", "Ki lesz a legnagyobb valószínűséggel híres?", "Who is most likely to become famous?"),
  v(26, "adventure", "Ki tudna a legkönnyebben egy hónapot egy lakatlan szigeten tölteni?", "Who could spend a month on a desert island most easily?"),
  v(27, "bonds", "Ki bocsátana meg a leggyorsabban?", "Who would forgive the fastest?"),
  v(28, "bonds", "Ki tudna a legjobban motiválni másokat?", "Who is the best at motivating others?"),
  v(29, "bold", "Ki változtatná meg leghamarabb az életét egy új lehetőségért?", "Who would be the first to change their life for a new opportunity?"),
  v(30, "bonds", "Ki lenne az, aki egy nehéz helyzetben mindenkit összetart?", "Who would hold everyone together when things get hard?"),
  v(31, "adventure", "Ki szállna fel egy vonatra úgy, hogy nem tudja, hová megy?", "Who would board a train without knowing where it goes?"),
  v(32, "adventure", "Ki aludna sátorban a hegyekben esőben is?", "Who would sleep in a tent in the mountains, even in the rain?"),
  v(33, "adventure", "Ki kóstolna meg bármit egy távoli ország piacán?", "Who would taste anything at a market in a faraway country?"),
  v(34, "adventure", "Ki ugrana ki először egy repülőből ejtőernyővel?", "Who would be the first to jump out of a plane with a parachute?"),
  v(35, "adventure", "Ki barátkozna össze a helyiekkel az első estén?", "Who would befriend the locals on the very first night?"),
  v(36, "funny", "Ki késne el a saját esküvőjéről?", "Who would be late for their own wedding?"),
  v(37, "funny", "Ki beszélget titokban a növényeivel vagy az állatokkal?", "Who secretly talks to plants or animals?"),
  v(38, "funny", "Ki énekelne a leghangosabban a karaokén?", "Who would sing the loudest at karaoke?"),
  v(39, "funny", "Ki küldene üzenetet véletlenül rossz embernek?", "Who would accidentally text the wrong person?"),
  v(40, "habits", "Ki hoz döntést a leggyorsabban?", "Who makes decisions the fastest?"),
  v(41, "habits", "Ki ér oda mindenhova tíz perccel korábban?", "Who is ten minutes early for everything?"),
  v(42, "habits", "Ki ír listát még a pihenéshez is?", "Who writes a list even for relaxing?"),
  v(43, "habits", "Ki eszi meg titokban az utolsó szelet sütit?", "Who secretly eats the last slice of cake?"),
  v(44, "bonds", "Ki veszi észre leghamarabb, ha valaki nincs jól?", "Who is the first to notice when someone isn't okay?"),
  v(45, "bonds", "Ki szervezné meg a következő közös találkozót?", "Who would organise the next get-together?"),
  v(46, "bonds", "Kit hívnál fel hajnali kettőkor, ha baj van?", "Who would you call at two in the morning if something was wrong?"),
  v(47, "bonds", "Ki adja a legjobb ölelést?", "Who gives the best hugs?"),
  v(48, "bonds", "Ki emlékszik mindenki születésnapjára?", "Who remembers everyone's birthday?"),
  v(49, "bold", "Ki mondana fel előbb, hogy megvalósítsa az álmát?", "Who would quit their job first to follow a dream?"),
  v(50, "bold", "Ki állna ki leginkább a véleménye mellett?", "Who would stand up for their opinion the most?"),
];

/** Egyezünk vagy versenyzünk?: exactly two players, a point for both whenever they choose the same. */
export const PAIR_QUESTIONS: readonly PairQuestion[] = [
  who(1, "Melyikőtök bírná tovább egy lakatlan szigeten?", "Which of you would last longer on a desert island?"),
  pick(2, "Ha holnap elutazhatnátok, melyiket választanátok?", "If you could leave tomorrow, where would you go?", ["Tengerpart", "The seaside"], ["Hegyek", "The mountains"]),
  pick(3, "Ha nyernétek 100 milliót, mi lenne az első?", "If you won a fortune, what would come first?", ["Utazás", "Travelling"], ["Házvásárlás", "Buying a house"]),
  who(4, "Melyikőtök vállalna be hamarabb egy spontán kalandot?", "Which of you would say yes sooner to a spontaneous adventure?"),
  pick(5, "Inkább egy évig utaznátok, vagy egy évig otthon maradnátok?", "A year of travelling, or a year at home?", ["Utazás", "Travelling"], ["Otthon", "Home"]),
  who(6, "Melyikőtök bírná tovább telefon nélkül?", "Which of you could live longer without a phone?"),
  pick(7, "Mit választanátok egy szabad hétvégén?", "What would you choose for a free weekend?", ["Közös program", "Doing something together"], ["Pihenés", "Resting"]),
  who(8, "Melyikőtök költene többet egy váratlan nyereményből?", "Which of you would spend more of a surprise win?"),
  pick(9, "Ha új országban kezdenétek életet, melyik lenne az?", "If you started over in a new country, which would it be?", ["Olaszország", "Italy"], ["Spanyolország", "Spain"]),
  who(10, "Melyikőtök merne hamarabb új vállalkozásba kezdeni?", "Which of you would dare to start a business sooner?"),
  pick(11, "Luxusnyaralás vagy egy hónapos kalandtúra?", "A luxury holiday, or a month-long adventure?", ["Luxus", "Luxury"], ["Kaland", "Adventure"]),
  who(12, "Melyikőtök tudna könnyebben titkot tartani?", "Which of you is better at keeping a secret?"),
  pick(13, "Ha lenne egy közös szabad évetek, mit csinálnátok?", "If you had a year off together, what would you do?", ["Utaznánk", "Travel"], ["Új projektbe kezdenénk", "Start a new project"]),
  who(14, "Melyikőtök kérne előbb útbaigazítást, ha eltévednétek?", "Which of you would ask for directions first if you got lost?"),
  pick(15, "Vacsora étteremben vagy otthoni főzés?", "Dinner out, or cooking at home?", ["Étterem", "Dinner out"], ["Főzés", "Cooking"]),
  who(16, "Melyikőtök tudna könnyebben új barátokat szerezni?", "Which of you makes new friends more easily?"),
  pick(17, "Ha egy napra híresek lennétek, mivel lenne az?", "If you were famous for a day, what would it be for?", ["Film", "A film"], ["Zene", "Music"]),
  who(18, "Melyikőtök próbálna ki hamarabb egy extrém sportot?", "Which of you would try an extreme sport sooner?"),
  pick(19, "Egy nagy ház vagy egy világ körüli utazás?", "A big house, or a trip around the world?", ["Ház", "The house"], ["Utazás", "The trip"]),
  who(20, "Melyikőtök tudna tovább ébren maradni?", "Which of you could stay awake longer?"),
  pick(21, "Ha most lenne egy szabad estétek, mit választanátok?", "If tonight were free, what would you choose?", ["Film", "A film"], ["Beszélgetés", "A good talk"]),
  who(22, "Melyikőtök szervezne hamarabb meglepetést a másiknak?", "Which of you would plan a surprise for the other sooner?"),
  pick(23, "Miről mondanátok le egy hétre?", "What would you give up for a week?", ["Internet", "The internet"], ["Édesség", "Sweets"]),
  who(24, "Melyikőtök lenne jobb egy túlélőműsorban?", "Which of you would do better on a survival show?"),
  pick(25, "Ha kaphatnátok egy új képességet, mi lenne az?", "If you could get a new talent, what would it be?", ["Nyelvtudás", "Languages"], ["Zenei tehetség", "Music"]),
  who(26, "Melyikőtök tudna könnyebben újrakezdeni egy másik városban?", "Which of you could start again in another city more easily?"),
  pick(27, "Spontán hétvége vagy előre megtervezett program?", "A spontaneous weekend, or one planned ahead?", ["Spontán", "Spontaneous"], ["Megtervezett", "Planned"]),
  who(28, "Melyikőtök nevetné el magát előbb egy komoly helyzetben?", "Which of you would laugh first at a serious moment?"),
  pick(29, "Ha egy hónapig bárhol élhetnétek, hol lenne az?", "If you could live anywhere for a month, where would it be?", ["Nagyváros", "A big city"], ["Kis tengerparti település", "A small seaside town"]),
  who(30, "Melyikőtök mondana hamarabb igent egy őrült ötletre?", "Which of you would say yes sooner to a crazy idea?"),
];

export const voteQuestion = (id: string) => VOTE_QUESTIONS.find(q => q.id === id);
export const pairQuestion = (id: string) => PAIR_QUESTIONS.find(q => q.id === id);
