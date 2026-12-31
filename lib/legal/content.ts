import type { Locale } from "../i18n/config";

/**
 * Public legal texts (Hungarian and English), written from what the app
 * actually does (checked against the code on 2026-10-27): Clerk sign-in
 * (email or Google), Neon database (us-east-1), Vercel hosting, OpenAI via
 * Vercel, Stripe payments and Customer Portal, App Store in-app purchases
 * (StoreKit 2, verified on the server; 2026-11-09), first-party product events
 * (`funnel_events`, unlinked on account deletion), cookieless Vercel Web
 * Analytics, Google Fonts, no analytics or advertising cookies.
 *
 * Operator details come from the owner. NOT legally reviewed: the open legal and
 * accounting questions are listed in docs/legal-open-questions.md. Keep every
 * statement here true to the code; no internal notes or placeholders, since all
 * of it is shown publicly (tests/legal.test.ts checks this).
 */

export type LegalSection = { heading: string; body?: string[]; list?: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };
export type LegalKind = "privacy" | "terms" | "cookies" | "contact";

type LegalSet = {
  back: string;
  updated: string;
  /** Internal document version (lib/legal/records.ts), shown under the date. */
  version: string;
  docs: Record<LegalKind, LegalDoc>;
  nav: Record<LegalKind, string>;
};

const hu: LegalSet = {
  back: "Vissza a Berripophoz",
  updated: "Utolsó módosítás: 2026. december 31.",
  version: "Dokumentumverzió: {v}",
  nav: { privacy: "Adatkezelési tájékoztató", terms: "Felhasználási feltételek", cookies: "Cookie-tájékoztató", contact: "Kapcsolat" },
  docs: {
    privacy: {
      title: "Adatkezelési tájékoztató",
      intro: "Ez a tájékoztató leírja, milyen adatokat kezel a Berripop, mire használja őket, kik dolgozzák fel őket, és milyen jogaid vannak.",
      sections: [
        { heading: "Az adatkezelő", list: ["Adatkezelő: Bujákné Novák Bernadett egyéni vállalkozó", "Nyilvántartási szám: 58034914", "Adószám: 59982944-1-42", "Székhely: 1151 Budapest, Sződliget utca 11.", "E-mail: novakbernadett94@gmail.com", "Honlap: www.berripop.com"], body: ["Az adatkezelő a személyes adatokat a vonatkozó jogszabályok, különösen az Európai Parlament és a Tanács (EU) 2016/679 rendelete (GDPR) szerint kezeli."] },
        { heading: "Milyen adatokat kezelünk", list: [
          "Fiókadatok: az e-mail-címed, és ha megadod, a neved. Google-bejelentkezésnél a Google által átadott név, e-mail-cím és profilkép. Ezeket a bejelentkezést kezelő Clerk tárolja; a saját adatbázisunkban a fiókazonosítód és a megjelenített neved szerepel.",
          "Profil és beállítások: megjelenített név, a választott nyelv, és ha megadod, az életkorod sávja (pl. 25–34) és a nemed. Az életkort és a nemet nem kötelező megadni; csak arra használjuk, hogy az AI-válaszok hangneme és példái illjenek hozzád, és a Beállításokban bármikor módosíthatod vagy törölheted. Ha 16 év alatti korsávot választasz, semmit nem mentünk el.",
          "Az általad létrehozott tartalom: fejlődési célok és lépések, a céljaidból összeállított 21 napos utak, a kezdeti felmérés válaszai és a személyes terv, naplóbejegyzések, AI-reflexiók és az azokra adott visszajelzéseid, mentett gondolatok, a saját utad és a köri válaszaid, a Belső világ pillanatai (választott szavak és jegyzet), a napi check-inek (hogy vagy, mi jár a fejedben, rövid jegyzet, milyen segítséget kértél, és ha kérted, az AI válasza), reakciók és saját kérdések.",
          "Haladás: teljesített utazásnapok és napi kérdések dátuma, XP, jelvények. Ezek nem tartalmaznak szöveget, csak azt, hogy mit és mikor teljesítettél.",
          "Körök: tagság és szerep, valamint a kör tevékenységnaplója (például ki csatlakozott vagy ki válaszolt), válaszszöveg nélkül. A köri válaszaidat a kör tagjai csak akkor látják, ha megosztod őket. A meghívólinkeden a körödet létrehozó tag megjelenített neve bejelentkezés nélkül is látszik annak, akinél a link megvan; új link készítésével a régi megszűnik.",
          "Cetlik: a kör egy másik tagjának küldött rövid üzenet szövege (titkosítva), a választott szín és hangulatjel vagy matrica, a küldő, a címzett és az időpont. A cetli csak a címzettnek látszik; amikor bezárja vagy válaszol rá, töröljük, kivéve ha megtartja a cetlisdobozában. Az értesítés csak a küldő nevét tartalmazza, a cetli szövegét soha.",
          "Számlálók: a számláló neve (titkosítva) és a napja, valamint hogy a kör tagjai kik egymásnak, ha megadjátok. A kör számlálóit a kör minden tagja látja és átírhatja, a saját számlálóidat csak te. Az értesítésben a számláló neve nem szerepel. Az iPhone-appban a widget a telefonodon tárolja a megjelenített számlálókat.",
          "Internet nélkül írt napló (iPhone-app): amit internet nélkül írsz, azt a telefonod titkosított tárhelyén őrizzük, amíg fel nem töltődik a naplódba; utána a telefonról töröljük.",
          "Előfizetés: csomag, állapot, számlázási időszak vége és a Stripe-ügyfélazonosító. A bankkártya-adatokat kizárólag a Stripe kezeli, mi nem látjuk őket.",
          "App Store-előfizetés (ha az iPhone-appban vásárolsz): a csomag, az Apple tranzakcióazonosítója, a lejárat és a megújulás állapota, valamint hogy éles vagy tesztvásárlás volt. A fizetést az Apple kezeli; a fizetési adataidat és az Apple ID-dat mi nem látjuk. Az appban vásárláskor az Apple-nek egy fiókodhoz kötött, véletlenszerűnek tűnő azonosítót adunk át (nem a neved vagy az e-mail-címed), hogy a vásárlás a te Berripop-fiókodhoz kerüljön.",
          "Regisztráció helye: hogy a fiókodat a weboldalon vagy az iPhone-appban hoztad létre.",
          "Számlázási adatok: a fizetéskor a Stripe-nál megadott neved, számlázási címed és e-mail-címed, amelyekkel a számlát kiállítjuk. A saját adatbázisunkban a számlák azonosítóját, összegét, állapotát és sorszámát tároljuk.",
          "Nyilatkozatok: a Felhasználási feltételek elfogadása és az AI-feldolgozáshoz adott vagy visszavont hozzájárulás, a szöveg verziójával és az időponttal; valamint az, hogy a fizetés előtt melyik tájékoztató-változatot láttad.",
          "AI-használat: funkció, modell, tokenszám, becsült költség és időpont, valamint a keretek felhasználása (melyik keretből, mikor). A kérések és válaszok szövegét ezekben nem tároljuk.",
          "Próbaidőszak: a 4 napos próba kezdete és vége, hogy fiókonként egyszer legyen elindítható. Ugyanígy tároljuk a páros ajándék kezdetét és végét. Ha a fizetős csomagodból Premiumot adsz valakinek, tároljuk, hogy kinek és mikor adtad; ő a megjelenített nevedet látja, a fizetési adataidat nem.",
          "Termékesemények: például regisztráció, első cél, az alkalmazás napi megnyitása vagy előfizetés indítása. Az esemény neve és időpontja, és ahol releváns, a csomag és az alkalmazásnak az a része, ahol történt. Tartalmat nem tárolunk benne.",
          "Mobilapp-értesítő: ha a honlapon feliratkozol, hogy szóljunk, amikor megjelenik a mobilapp, az e-mail-címed, a választott nyelv, a feliratkozás időpontja és annak a hozzájárulási szövegnek a verziója, amelyet elfogadtál. Ehhez nem kell fiók, és a címet nem kapcsoljuk fiókhoz.",
          "Telefonos értesítések (iPhone-app, csak ha bekapcsolod): a telefonod értesítési azonosítója (push token) és időzónája (ezt az app indításakor frissítjük, hogy utazás után is helyi idő szerint jöjjenek), hogy melyik értesítést kéred, hány órakor, és hozzád igazítva kéred-e a reggeli gondolatot. Ezen felül egy küldési napló arról, hogy melyik értesítés melyik napon és mikor ment ki neked, hogy egyik se jöjjön kétszer; ezt 3 nap után töröljük. A délutáni emlékeztető előtt csak azt nézzük meg, hogy aznap történt-e valami az alkalmazásban (például naplóbejegyzés, „Hogy vagy?”, napi kérdés vagy lépés), azt nem, hogy mi. A hozzád igazított gondolathoz kizárólag a kiválasztott témáidat (amelyeket a kezdő kérdéseknél vagy az utad tervezésekor jelöltél be) és a legutóbbi „Hogy vagy?” hangulatodat (az elmúlt másfél napból) használjuk. A naplódat, a beírt szövegeidet és az AI-elemzéseket ehhez soha. Ez a beállításokban kikapcsolható. Az értesítéseket az Apple értesítési szolgáltatása (APNs) kézbesíti, és sosem tartalmazzák, amit írtál, vagy a céljaidat. Ha kikapcsolod őket, a telefonod adatait töröljük; a fiókod törlésekor a küldési naplót is.",
          "E-mail-emlékeztető (csak ha kéred): ha bekapcsolod, azokon a napokon, amikor még nem jártál a Berripopban, este egy rövid emlékeztető levelet küldünk a fiókod e-mail-címére (pár nap kihagyás után ritkábban, egy hónap után már nem). A küldés előtt csak azt nézzük meg, hogy aznap jártál-e az alkalmazásban, és ha van saját utad, hányadik napja következik; a levél ezen kívül semmit nem tartalmaz abból, amit írtál, sem a céljaidat. A döntésedet (igen vagy nem) és annak idejét rögzítjük. A jogalap a hozzájárulásod, amelyet bármikor visszavonhatsz a levél alján lévő linkkel vagy a Beállításokban. A leveleket a Resend küldi ki.",
          "Technikai adatok: a tárhely- és bejelentkezési szolgáltatók a működéshez és a biztonsághoz naplózhatnak IP-címet, böngésző- és eszközadatokat.",
        ] },
        { heading: "Mire használjuk és milyen jogalapon", list: [
          "A fiók létrehozása és a szolgáltatás nyújtása (célok, napló, körök, felmérés). Jogalap: szerződés teljesítése (GDPR 6. cikk (1) b) pont).",
          "AI-funkciók, kizárólag a kifejezett kérésedre és a külön hozzájárulásod alapján. Jogalap: hozzájárulás (GDPR 6. cikk (1) a) pont, és ha a szöveg különleges adatot tartalmaz, 9. cikk (2) a) pont). A hozzájárulást az első AI-kérésednél kérjük, és bármikor visszavonhatod a Beállításokban.",
          "Előfizetés a Stripe-on keresztül és a számla kiállítása. Jogalap: szerződés teljesítése és jogi kötelezettség (GDPR 6. cikk (1) b) és c) pont).",
          "Előfizetés az App Store-on keresztül: a vásárlás ellenőrzése és a fizetős funkciók bekapcsolása. Jogalap: szerződés teljesítése (GDPR 6. cikk (1) b) pont).",
          "A rendszer biztonsága, a hibák javítása és a termék fejlesztését segítő, tartalom nélküli mérés. Jogalap: jogos érdek (GDPR 6. cikk (1) f) pont). Ez ellen bármikor tiltakozhatsz.",
          "Értesítés a mobilapp megjelenéséről, ha feliratkozol rá. Jogalap: hozzájárulás (GDPR 6. cikk (1) a) pont). A címedet csak erre használjuk: hírlevelet és reklámot nem küldünk rá, és nem adjuk át senkinek marketingcélra.",
        ] },
        { heading: "AI-feldolgozás", body: [
          "Ha AI-funkciót kérsz (napló-reflexió, heti naplóösszefoglaló, továbbgondoló kérdés, heti összefoglaló a válaszaidról, a kezdeti felmérés, a céljaidhoz tartozó 21 napos út összeállítása, a napi check-in átgondolása), az ehhez szükséges szöveget – és ha megadtad, az életkorod sávját és a nemedet – a Vercel továbbítja az OpenAI nyelvi modelljéhez. Kérés nélkül semmilyen tartalmad nem kerül AI-hoz.",
          "Amit Berri rólad tud: a napló-reflexióhoz és a heti naplóösszefoglalóhoz alapértelmezetten mellékeljük azt, amit te adtál meg vagy hagytál jóvá: a kezdeti felmérésben választott területeidet, a Kapcsolat fülön kitöltött szeretetnyelv- és kötődésteszt eredményét (ha kitöltötted), valamint a gondolatokat, amelyeket elmentettél, vagy amelyeknél Berri javaslatát jóváhagytad. Az aktív céljaid címét a reflexió eddig is megkapta. Ezt a listát a Profil fülön, az „Amit Berri rólad tud” résznél láthatod, szerkesztheted és törölheted, és egyetlen kapcsolóval kikapcsolhatod; ilyenkor a reflexió csak az adott bejegyzésből és a céljaidból dolgozik. Más naplóbejegyzéseidet egyik esetben sem küldjük el.",
          "Az AI-funkciókat csak akkor használhatod, ha külön hozzájárulsz az AI-feldolgozáshoz: ezt az első AI-kérésednél kérdezzük meg, mielőtt bármit elküldenénk, és a Beállításokban is megadhatod. A hozzájárulás önkéntes, nélküle a többi funkció elérhető. Visszavonás után nem küldünk több tartalmat AI-hoz; a visszavonás nem érinti a korábbi feldolgozás jogszerűségét, és a már elkészült reflexiók addig maradnak meg, amíg nem törlöd őket.",
          "A „Gondoljuk át együtt” kérésnél csak a mai check-ined és a céljaid címe kerül az AI-hoz, a naplóbejegyzéseid és a Belső világ pillanatai nem. Az AI által készített reflexiókat, terveket és utakat a fiókodban tároljuk. A napló-reflexiók a hozzájuk tartozó bejegyzéssel együtt, a többi a fiókod törlésével törlődik.",
          "A Berripop az elmélyülést segíti, nem állít fel diagnózist, és nem helyettesíti a szakmai segítséget.",
        ] },
        { heading: "Adatfeldolgozók", list: [
          "Vercel Inc.: tárhely, az AI-kérések továbbítása és a süti nélküli látogatottság-mérés.",
          "Neon: adatbázis. Az adatok jelenleg az USA keleti régiójában (us-east-1) tárolódnak.",
          "Clerk: azonosítás és bejelentkezés, valamint a belépéshez szükséges e-mailek (például megerősítő kódok) küldése.",
          "Stripe: fizetés és előfizetés-kezelés.",
          "Apple: az iPhone-appban indított vásárlásoknál a fizetést, a megújítást, a lemondást és a visszatérítést az Apple (az EU-ban az Apple Distribution International Ltd.) kezeli, a saját feltételei és adatkezelési tájékoztatója szerint. Tőle a vásárlás állapotát kapjuk meg.",
          "KBOSS.hu Kft. (Számlázz.hu; 1031 Budapest, Záhony utca 7.): a számlák kiállítása, megküldése és tárolása, valamint a számlaadatok jogszabály szerinti továbbítása a NAV-nak.",
          "OpenAI: AI-válaszok.",
          "Resend: az e-mail-emlékeztetők kiküldése (csak ha kéred őket).",
          "Google: Google-bejelentkezés (ha ezt választod), valamint a betűtípusok betöltése a Google Fonts szolgáltatásból.",
        ] },
        { heading: "Adattovábbítás az EGT-n kívülre", body: ["Több szolgáltató (Vercel, Neon, Clerk, Stripe, Apple, OpenAI, Resend, Google) az Egyesült Államokban is kezel adatot, és az adatbázisunk is ott található. A továbbítás az EU által elismert garanciák, az EU–USA adatvédelmi keretrendszer vagy az Európai Bizottság általános szerződési feltételei (SCC) alapján történik, az adott szolgáltató feltételei szerint."] },
        { heading: "Meddig őrizzük az adatokat", body: [
          "A fiókodat és a tartalmaidat addig őrizzük, amíg nem törlöd őket vagy a fiókodat. A naplóbejegyzések egyenként és egyben is törölhetők.",
          "Az AI-használati adatokat és a próba adatait a fiók törléséig őrizzük. A termékeseményeket és a körök tevékenységnaplóját a fiók törlésekor leválasztjuk a fiókodról: ezután a fiókodhoz nem kapcsolva, összesített statisztikához maradnak meg.",
          "A számlákat és a kiállításukhoz szükséges adatokat 8 évig őrizzük (ez lefedi az adójogszabályok szerinti elévülési időt), a fiók törlése után is, a fiókhoz nem kapcsolva. A Stripe a fizetési adatokat a saját feltételei és a jogszabályok szerint is tárolja; a Berripop-fiók törlése ezeket nem törli.",
          "Az App Store-előfizetés adatait a fiók törléséig őrizzük. Az Apple a vásárlásaidat a saját feltételei szerint tárolja; a Berripop-fiók törlése ezeket nem törli, és az App Store-előfizetést sem mondja le.",
          "A Feltételek elfogadásáról, az AI-hozzájárulásról és az e-mail-emlékeztetőről hozott döntésedről szóló nyilvántartást a fiók törléséig őrizzük.",
          "A panaszokat és az azokra adott válaszunkat három évig őrizzük (a fogyasztóvédelmi törvény 17/A. §-a szerint).",
          "A mobilapp-értesítő listáján szereplő e-mail-címet a megjelenésről szóló értesítés kiküldése után töröljük, vagy korábban, ha leiratkozol.",
        ] },
        { heading: "A jogaid", list: [
          "Hozzáférés és adathordozhatóság: Beállítások → „Adataim letöltése” (JSON-fájl).",
          "Helyesbítés: a nevedet és a tartalmaidat az alkalmazásban szerkesztheted.",
          "Törlés: Beállítások → „Fiók törlése”. Ez a bejelentkezési fiókodat és a tartalmaidat is véglegesen törli. Ha megújuló előfizetésed van, előbb azt kell lemondanod (az App Store-ban vásároltat az iPhone Beállítások → a neved → Előfizetések menüjében). A saját köreidet a legrégebbi másik tag kapja meg; ha nincs más tag, a kör is törlődik.",
          "Az adatkezelés korlátozása és tiltakozás: kérheted az adatkezelés korlátozását, és tiltakozhatsz a jogos érdeken alapuló adatkezelés ellen. Írj a novakbernadett94@gmail.com címre.",
          "Hozzájárulás visszavonása: ha egy adatkezelés hozzájáruláson alapul, azt bármikor visszavonhatod. Ez a korábbi, jogszerű adatkezelést nem érinti.",
          "Leiratkozás a mobilapp-értesítőről: írj a novakbernadett94@gmail.com címre, és töröljük a címedet a listáról.",
        ] },
        { heading: "Jogorvoslat", list: [
          "Nemzeti Adatvédelmi és Információszabadság Hatóság (NAIH): 1055 Budapest, Falk Miksa utca 9–11., naih.hu",
          "Bírósági eljárást is indíthatsz a lakóhelyed vagy tartózkodási helyed szerint illetékes törvényszék előtt.",
        ] },
        { heading: "Gyermekek", body: ["A Berripop 16 éven aluliak számára nem használható, és tudatosan nem gyűjtünk 16 év alattiakra vonatkozó személyes adatot. Ha ilyen adat a tudomásunkra jut, indokolatlan késedelem nélkül töröljük."] },
        { heading: "Biztonság", body: ["A kapcsolat titkosított (HTTPS). A hozzáférést a szerver minden kérésnél ellenőrzi. Privát tartalmaidat (napló, válaszok) csak te látod, amíg nem osztod meg őket."] },
        { heading: "Kapcsolat és a tájékoztató módosítása", body: ["Adatkezeléssel kapcsolatos kérdés vagy kérelem esetén írj a novakbernadett94@gmail.com címre.", "A tájékoztató módosításáról ezen az oldalon adunk tájékoztatást, az utolsó módosítás dátumának frissítésével."] },
      ],
    },
    terms: {
      title: "Felhasználási feltételek",
      intro: "Ezek a feltételek a Berripop használatára vonatkoznak.",
      sections: [
        { heading: "A szolgáltató", list: ["Bujákné Novák Bernadett egyéni vállalkozó", "Nyilvántartási szám: 58034914", "Adószám: 59982944-1-42", "Székhely: 1151 Budapest, Sződliget utca 11.", "E-mail: novakbernadett94@gmail.com"] },
        { heading: "A szolgáltatás", body: ["A Berripop személyes és közös fejlődést segítő alkalmazás: célok, napi kérdések, napló, körök és AI-alapú visszajelzések. Nem orvosi, pszichológiai vagy terápiás szolgáltatás, és nem állít fel diagnózist. Krízishelyzetben hívd a 112-es segélyhívó számot."] },
        { heading: "Fiók", body: ["A regisztrációhoz és a bejelentkezéshez a Clerk szolgáltatást használjuk. A fiókod biztonságáért te felelsz. A Berripop 16 éven aluliak számára nem használható.", "A feltételeket az alkalmazás első használata előtt fogadod el. A lényeges módosításokról előre, e-mailben vagy az alkalmazásban értesítünk; a folytatáshoz az új változatot is el kell fogadnod. Az elfogadás időpontját és a feltételek verzióját rögzítjük."] },
        { heading: "A tartalmaid", body: ["Az általad létrehozott tartalom a tiéd. A köri válaszaidat csak akkor látják a kör tagjai, ha megosztod őket. Ne ossz meg olyat, ami mások jogait sérti."] },
        { heading: "Csomagok és előfizetés", list: [
          "Ingyenes csomag: 1 aktív cél, 1 saját kör, hetente 2 AI-segítség és 1 napló-reflexió, valamint egy Gondolatboncoló-alkalom egyszer, a fiók teljes élettartama alatt (amikor a funkció elérhető).",
          "2027. január 1-jétől Premium: 3 490 Ft/hó vagy 24 990 Ft/év; Premium Plus: 4 490 Ft/hó vagy 34 990 Ft/év. A weboldalon 2026. december 31-ig indított előfizetés ára Premium: 2 490 Ft/hó vagy 19 990 Ft/év; Premium Plus: 3 990 Ft/hó vagy 31 990 Ft/év. Mindkettő automatikusan megújul, amíg le nem mondod. Egy korábbi áron indult előfizetés a saját árán folytatódik, amíg nem váltasz csomagot.",
          "Egy előfizetés, kettőtöknek: bármelyik fizetős csomagból egy embernek, aki tagja a körödnek, Premiumot adhatsz külön díj nélkül, saját keretekkel. Mást 30 naponta választhatsz, visszavonni bármikor lehet. A hozzáférése addig tart, amíg a csomagod él, és mindketten tagjai vagytok annak a körnek; utána az ingyenes csomagban folytatja, a tartalmai megmaradnak. Ez a weboldalon és az App Store-ban vásárolt csomagokra is érvényes.",
          "Csomagváltás (Premium és Premium Plus között): a számlázási portálon, ahol terhelés előtt látod az időarányos különbözetet.",
          "A Premium AI-keretekkel működik (hetente, a Gondolatboncolónál havonta); az aktuális keretek az Árak oldalon láthatók. A Premium Plusban a célok, a saját körök, a szokások, a számlálók és az AI-kérések száma nincs korlátozva. A visszaélésszerű (például automatizált vagy megosztott fiókkal végzett) használat ellen minden csomagban havi AI-költségkorlát és technikai biztonsági határ véd; a Premium Plusban ez átlagosan kb. 2 000 AI-kérés havonta, amit személyes használat nem ér el. Ha mégis eléred, az AI-funkciók a következő hónapban folytatódnak, minden más addig is működik.",
          "Lemondás: bármikor a számlázási portálon (Beállítások → Előfizetésem). A csomagod a kifizetett időszak végéig aktív marad.",
          "A fizetést a Stripe kezeli; a bankkártya-adataidat mi nem látjuk.",
          "A fizetéshez meg kell adnod a nevedet és a számlázási címedet; a számlát ezekkel az adatokkal állítjuk ki. Előfizetni jelenleg magyarországi számlázási címmel lehet.",
          "Alanyi adómentes vállalkozásként áfát nem számítunk fel: a feltüntetett ár a fizetendő végösszeg.",
          "Minden fizetésről számlát állítunk ki a Számlázz.hu rendszerében, és e-mailben elküldjük. A Stripe fizetési visszaigazolása nem számla.",
          "A fizetős funkciók a sikeres fizetés után azonnal elérhetők.",
        ] },
        { heading: "4 napos próba (ingyenes)", list: [
          "Ez a próba a weboldalon érhető el. Az iPhone-appban helyette az App Store ingyenes próbaidejét kínáljuk (lásd lent).",
          "Fiókonként egyszer elindíthatsz egy 4 napos próbát. Ilyenkor a Premium funkcióit a próba kereteivel használhatod; ezek az Árak oldalon láthatók, és nem korlátlanok.",
          "A próba ingyenes: nem kell hozzá bankkártya vagy fizetési mód, és nem alakul át magától fizetős előfizetéssé. A 4 nap végén az ingyenes csomagban folytatod; amit közben létrehoztál, megmarad.",
          "A próba alatt egy további Gondolatboncoló-alkalom is jár (amikor a funkció elérhető). A próba nem indítható újra, kijelentkezés vagy az app újratelepítése után sem.",
          "Páros ajándék: ha valaki a meghívásodra csatlakozik a körödhöz, ő is és te is 3 napig ingyen használhatod a Premium funkcióit a próba kereteivel, a weboldalon és az iPhone-appban is. Fiókonként egyszer jár, élő fizetős előfizetés mellett nem. Nem kell hozzá bankkártya, magától lejár, és nem alakul át fizetős előfizetéssé. A 4 napos próbát nem használja el.",
        ] },
        { heading: "Vásárlás az iPhone-appban (App Store)", list: [
          "Az iPhone-appban ugyanezeket a csomagokat az App Store-on keresztül, az Apple-fiókoddal fizetheted. Az árat az App Store mutatja vásárlás előtt; ez az Apple árszintjei miatt kis mértékben eltérhet a weboldalon látható ártól.",
          "Az App Store-csomagokhoz ingyenes próbaidő tartozhat; a hosszát a vásárlás előtt az App Store mutatja. Ez Apple-fiókonként egyszer vehető igénybe. A próbaidő végén az előfizetés automatikusan elindul és díjköteles, hacsak legalább 24 órával a próbaidő vége előtt le nem mondod.",
          "Az App Store-előfizetés automatikusan megújul ugyanilyen időtartamra, hacsak legalább 24 órával az időszak vége előtt le nem mondod. A megújítást, a csomagváltást és a lemondást az iPhone Beállítások → a neved → Előfizetések menüjében kezelheted; a csomagod a kifizetett időszak végéig aktív marad.",
          "Az App Store-ban vásárolt előfizetés díját az Apple szedi be és kezeli. A vásárlásról az Apple küld visszaigazolást.",
          "Visszatérítést az App Store-ban vásárolt előfizetésre az Apple-nél kérhetsz (reportaproblem.apple.com), az Apple feltételei szerint. A Berripop az App Store-ban vásárolt díjat nem tudja közvetlenül visszatéríteni.",
          "Az iPhone-app használatára ezek a feltételek és az Apple általános licencszerződése (Licensed Application End User License Agreement) együtt vonatkoznak. Az appért és a tartalmáért a szolgáltató felel, nem az Apple.",
          "Egy Berripop-fiókhoz egy előfizetés elég: ha a weboldalon már előfizettél, az appban nem kínálunk újabbat, és fordítva.",
        ] },
        { heading: "Elállási jog és visszatérítés", body: [
          "Az előfizetés megkötésétől (az első sikeres fizetéstől) számított 14 napon belül indoklás nélkül elállhatsz a szerződéstől. Ilyenkor a teljes kifizetett díjat visszatérítjük, akkor is, ha a fizetős funkciókat már használtad.",
          "Az elálláshoz küldj egyértelmű nyilatkozatot e-mailben a novakbernadett94@gmail.com címre vagy postán a szolgáltató címére. Használhatod a lenti nyilatkozatmintát is, de nem kötelező. A határidő betartásához elég, ha a nyilatkozatot a határidő lejárta előtt elküldöd.",
          "A díjat haladéktalanul, de legkésőbb az elállásról való tudomásszerzésünktől számított 14 napon belül visszatérítjük, ugyanarra a fizetési módra, amellyel fizettél, többletköltség nélkül. Az elállással az előfizetés megszűnik, és a fiókod az ingyenes csomagra vált.",
          "Az automatikus megújulás nem új szerződés, ezért nem indít új elállási határidőt. A megújulást bármikor lemondhatod a kifizetett időszak végére.",
          "Az App Store-ban vásárolt előfizetésnél az elállást és a visszatérítést az Apple-nél kérheted (reportaproblem.apple.com), mert a díjat az Apple kezeli.",
        ], list: [
          "Nyilatkozatminta – Címzett: Bujákné Novák Bernadett egyéni vállalkozó, 1151 Budapest, Sződliget utca 11., novakbernadett94@gmail.com",
          "Alulírott kijelentem, hogy gyakorlom elállási jogomat a Berripop-előfizetés (szolgáltatás nyújtása) iránti szerződés tekintetében.",
          "Szerződéskötés időpontja: …",
          "A fogyasztó neve és a Berripop-fiókjához tartozó e-mail-cím: …",
          "A fogyasztó címe: …",
          "A fogyasztó aláírása (kizárólag papíron tett nyilatkozat esetén): …",
          "Kelt: …",
        ] },
        { heading: "AI-funkciók", body: ["Az AI-válaszok tájékoztató jellegűek, és tévedhetnek. Az AI-funkciókra csomagonként eltérő heti, havi vagy egyszeri keretek vonatkoznak."] },
        { heading: "A fiók törlése", body: ["A fiókodat bármikor törölheted: Beállítások → „Fiók törlése”. Ha megújuló előfizetésed van, előbb azt kell lemondanod; az App Store-ban vásároltat az iPhone Beállításaiban, mert a fiók törlése magától nem mondja le. A törlés végleges: a bejelentkezési fiókod és a tartalmaid törlődnek, és nem állíthatók vissza."] },
        { heading: "Panaszkezelés", body: [
          "Panaszodat e-mailben a novakbernadett94@gmail.com címre, vagy postán a szolgáltató fenti címére küldheted. Írd meg, mire vonatkozik a panasz, és add meg a Berripop-fiókodhoz tartozó e-mail-címet, hogy beazonosíthassuk.",
          "Az írásbeli panaszra 30 napon belül írásban, érdemben válaszolunk. Ha a panaszt elutasítjuk, az álláspontunkat megindokoljuk, és megírjuk, melyik hatósághoz vagy békéltető testülethez fordulhatsz. A panaszt és a válaszunkat három évig megőrizzük.",
        ] },
        { heading: "Jogviták rendezése", body: [
          "Ha a panaszodat elutasítjuk, vagy nem tudunk megegyezni, fordulhatsz a lakóhelyed vagy tartózkodási helyed szerint illetékes békéltető testülethez. Az eljárás bíróságon kívüli és díjmentes. Általános alávetési nyilatkozatot nem tettünk, de az eljárásban együttműködünk.",
          "Budapesti Békéltető Testület (a székhelyünk szerint is ez az illetékes): székhely: 1016 Budapest, Krisztina krt. 99. I. em. 111.; levelezési cím: 1253 Budapest, Pf. 10.; telefon: +36 1 488 2131; e-mail: bekelteto.testulet@bkik.hu; honlap: bekeltet.bkik.hu.",
          "A többi békéltető testület elérhetősége a bekeltetes.hu oldalon található. Fordulhatsz a fogyasztóvédelmi hatósághoz (a lakóhelyed szerinti kormányhivatalhoz) vagy bírósághoz is.",
        ] },
        { heading: "Irányadó jog és kapcsolat", body: ["A feltételekre a magyar jog az irányadó; ez nem érinti a lakóhelyed szerinti ország kötelező fogyasztóvédelmi szabályait. Kérdéseidet a novakbernadett94@gmail.com címre küldheted."] },
      ],
    },
    cookies: {
      title: "Cookie-tájékoztató",
      intro: "A Berripop csak a működéshez szükséges sütiket és böngészőben tárolt adatokat használja. Analitikai vagy hirdetési sütit nem használunk.",
      sections: [
        { heading: "Sütik", list: [
          "Clerk munkamenet-sütik: a bejelentkezés fenntartásához szükségesek.",
          "kozos-locale: a választott nyelv, hogy az oldalak már betöltéskor ezen a nyelven jelenjenek meg. Egy évig érvényes.",
          "A fizetési oldalon a Stripe a saját domainjén saját sütiket használhat.",
        ] },
        { heading: "A böngésződben tárolt adatok (localStorage)", list: [
          "kozos-locale: a választott nyelv.",
          "kozos-upgrade-dismissed:*: az általad elrejtett Premium-ajánlatok.",
          "berripop-first-steps-hidden: elrejtetted-e az „Első lépések” kártyát.",
          "berripop-celebrated:*: mely jelvényeidet és mérföldköveidet ünnepeltük már meg ezen az eszközön, hogy egyiket se mutassuk kétszer.",
          "berripop-offer-visit, berripop-offer-counted (sessionStorage, a böngészőlap bezárásáig): melyik Premium-ajánlatot mutattuk már ebben a látogatásban, hogy egyszerre csak egy jelenjen meg, és ne számoljuk kétszer.",
          "kozos-prototype-v1: régebben itt tároltuk a Belső világ pillanatait. Bejelentkezés után egyszer áthelyezzük őket a fiókodba, majd töröljük innen.",
        ] },
        { heading: "Látogatottság mérése", body: ["Az oldalmegtekintéseket a Vercel Web Analytics méri, süti és böngészőben tárolt azonosító nélkül, összesítve. Nem követ más oldalakon, és nem azonosít téged."] },
        { heading: "Külső tartalom", body: ["A betűtípusokat a Google Fonts szolgáltatásból töltjük be, ezért a böngésződ kapcsolódik a Google szervereihez, és ennek során a Google megkapja az IP-címedet."] },
        { heading: "Hozzájárulás", body: ["Mivel csak a működéshez szükséges sütiket használjuk, nem jelenítünk meg süti-hozzájárulási ablakot."] },
      ],
    },
    contact: {
      title: "Kapcsolat",
      intro: "Kérdésed van, segítség kell, vagy az adataiddal kapcsolatban fordulnál hozzánk?",
      sections: [
        { heading: "Elérhetőség", list: ["E-mail (általános és adatvédelmi ügyek): novakbernadett94@gmail.com", "Postai cím: Bujákné Novák Bernadett egyéni vállalkozó, 1151 Budapest, Sződliget utca 11."] },
        { heading: "Gyakori kérések, amelyeket magad is elintézhetsz", list: [
          "Adataid letöltése: Beállítások → „Adataim letöltése”.",
          "Fiók törlése: Beállítások → „Fiók törlése”.",
          "Előfizetés lemondása, számlák és fizetési mód: Beállítások → Előfizetésem → „Számlázás kezelése”.",
        ] },
      ],
    },
  },
};

const en: LegalSet = {
  back: "Back to Berripop",
  updated: "Last updated: 31 December 2026",
  version: "Document version: {v}",
  nav: { privacy: "Privacy policy", terms: "Terms of service", cookies: "Cookie policy", contact: "Contact" },
  docs: {
    privacy: {
      title: "Privacy policy",
      intro: "This policy describes what data Berripop processes, what for, who processes it, and what your rights are.",
      sections: [
        { heading: "The controller", list: ["Controller: Bujákné Novák Bernadett, sole proprietor (egyéni vállalkozó)", "Registration number: 58034914", "Tax number: 59982944-1-42", "Registered address: Sződliget utca 11., 1151 Budapest, Hungary", "Email: novakbernadett94@gmail.com", "Website: www.berripop.com"], body: ["The controller processes personal data in line with applicable law, in particular Regulation (EU) 2016/679 (GDPR)."] },
        { heading: "What data we process", list: [
          "Account data: your email address and, if you provide it, your name. With Google sign-in, the name, email address and profile picture Google shares. These are stored by Clerk, which handles sign-in; our own database holds your account ID and display name.",
          "Profile and settings: display name, chosen language, and if you share them, your age range (e.g. 25–34) and gender. Both are optional; we only use them so the tone and examples of AI answers fit you, and you can change or remove them in Settings at any time. If you choose an age range under 16, nothing is saved.",
          "Content you create: growth goals and steps, the 21-day journeys built from your goals, your initial assessment answers and personal plan, journal entries, AI reflections and your feedback on them, saved thoughts, answers on your own path and in circles, My Inner World moments (chosen words and a note), daily check-ins (how you are, what's on your mind, a short note, the help you asked for and, if you asked, the AI's reply), reactions and your own questions.",
          "Progress: dates of completed journey days and daily questions, XP and badges. These contain no text, only what you completed and when.",
          "Circles: membership and role, and the circle's activity log (for example who joined or who answered), without answer text. Circle members only see your circle answers if you share them. On an invite link, the display name of the member who created the circle is visible without signing in to anyone who has the link; creating a new link ends the old one.",
          "Notes: the text of a short note sent to another member of your circle (encrypted), the chosen colour and emoji or sticker, the sender, the recipient and the time. Only the recipient sees a note; it is deleted when they close it or reply, unless they keep it in their note box. The notification contains only the sender's name, never the note.",
          "Counters: a counter's name (encrypted) and its day, and what the members of a circle are to each other if you tell us. Everyone in the circle can see and change the circle's counters; only you can see your own. Notifications never contain a counter's name. In the iPhone app, the widget keeps the counters it shows on your phone.",
          "Journal texts written offline (iPhone app): what you write without internet is kept in your phone's encrypted storage until it has been uploaded to your journal, and is then deleted from the phone.",
          "Subscription: plan, status, end of the billing period and your Stripe customer ID. Card details are handled only by Stripe; we never see them.",
          "App Store subscription (if you buy in the iPhone app): the plan, Apple's transaction ID, the expiry and renewal status, and whether it was a live or a test purchase. Apple handles the payment; we never see your payment details or your Apple ID. When you buy in the app we give Apple a random-looking identifier tied to your account (not your name or email address), so the purchase lands on your Berripop account.",
          "Where you signed up: whether you created your account on the website or in the iPhone app.",
          "Billing details: the name, billing address and email address you give Stripe at checkout, which the invoice is issued with. Our own database stores each invoice's ID, amount, status and number.",
          "Statements: your acceptance of the Terms of Use and the consent to AI processing you gave or withdrew, with the text version and time; and which notice version you saw before paying.",
          "AI usage: feature, model, token counts, estimated cost and time, and how the allowances were used (which allowance, when). These don't store the text of requests or responses.",
          "Trial: when the 4-day trial started and ends, so it can be started once per account. We store the start and end of the couple gift in the same way. If you give someone Premium from your paid plan, we store who and when; they see your display name, never your payment details.",
          "Product events: for example sign-up, first goal, opening the app on a given day or starting a subscription. The event name and time and, where relevant, the plan and the part of the app where it happened. No content is stored in them.",
          "Phone-app notice: if you sign up on the website to hear when the phone app launches, your email address, the chosen language, the time you signed up and the version of the consent wording you agreed to. No account is needed, and the address is not linked to an account.",
          "Phone notifications (iPhone app, only if you turn them on): your phone's notification identifier (push token) and time zone (refreshed when the app starts, so they stay on local time after travel), which notifications you want, at what time, and whether the morning thought should be fitted to you. Also a send log of which notification went out to you on which day and when, so none arrives twice; it is deleted after 3 days. Before the afternoon reminder we only check whether something happened in the app that day (for example a journal entry, a \"How are you?\" check-in, the daily question or a step), not what it was. A thought fitted to you uses only the topics you picked (in the first questions or when planning your path) and your latest \"How are you?\" mood (from the last day and a half). Never your journal, anything you typed or AI reflections. You can turn this off in Settings. Notifications are delivered by Apple's notification service (APNs) and never contain what you wrote or your goals. Turning them off deletes your phone's data; deleting your account also deletes the send log.",
          "Email reminder (only if you ask for it): if you turn it on, on days you haven't been to Berripop yet we send a short reminder email to your account's email address in the evening (less often after a few days away, and not at all after a month). Before sending we only check whether you were in the app that day and, if you have your own journey, which day of it comes next; the email contains nothing you wrote and not your goals. We record your choice (yes or no) and when you made it. The legal basis is your consent, which you can withdraw at any time with the link at the bottom of the email or in Settings. The emails are sent by Resend.",
          "Technical data: hosting and sign-in providers may log IP addresses, browser and device data for operation and security.",
        ] },
        { heading: "Purposes and legal bases", list: [
          "Creating your account and providing the service (goals, journal, circles, assessment). Legal basis: performance of a contract (GDPR Art. 6(1)(b)).",
          "AI features, only when you explicitly ask and based on your separate consent. Legal basis: consent (GDPR Art. 6(1)(a) and, where the text includes special category data, Art. 9(2)(a)). We ask for it the first time you use an AI feature, and you can withdraw it any time in Settings.",
          "Subscription via Stripe and issuing the invoice. Legal basis: contract and legal obligation (GDPR Art. 6(1)(b) and (c)).",
          "Subscription via the App Store: verifying the purchase and turning on paid features. Legal basis: contract (GDPR Art. 6(1)(b)).",
          "System security, fixing errors and content-free measurement to improve the product. Legal basis: legitimate interest (GDPR Art. 6(1)(f)). You can object to this at any time.",
          "Letting you know when the phone app launches, if you sign up for it. Legal basis: consent (GDPR Art. 6(1)(a)). We use the address for this only: no newsletter or advertising, and we never pass it on to anyone for marketing.",
        ] },
        { heading: "AI processing", body: [
          "When you ask for an AI feature (journal reflection, weekly journal summary, follow-up question, weekly summary of your answers, the initial assessment, building a 21-day journey for your goals, thinking through today's check-in), Vercel forwards the text it needs – and, if you shared them, your age range and gender – to an OpenAI language model. None of your content goes to an AI unless you ask.",
          "What Berri knows about you: by default, journal reflections and the weekly journal summary include what you gave or approved yourself: the areas you picked in the initial assessment, your love language and attachment test results from the Relationship tab (if you took them), and the thoughts you saved or approved from Berri's suggestions. Your active goal titles were already included. You can see, edit and delete this list on the Profile tab under “What Berri knows about you”, and turn it off with one switch; then a reflection works only from that entry and your goals. Your other journal entries are never sent.",
          "You can use AI features only after giving separate consent to AI processing: we ask the first time you use an AI feature, before anything is sent, and you can also give it in Settings. Consent is optional; everything else works without it. After you withdraw it, we send no more content to AI; withdrawal doesn't affect the lawfulness of earlier processing, and reflections already written stay until you delete them.",
          "For “Think it through together” only today's check-in and your goal titles go to the AI, never your journal entries or Inner World moments. The reflections, plans and journeys the AI creates are stored in your account. Journal reflections are deleted with their entry, the rest when you delete your account.",
          "Berripop supports reflection; it doesn't diagnose and doesn't replace professional help.",
        ] },
        { heading: "Processors", list: [
          "Vercel Inc.: hosting, forwarding AI requests and cookieless visitor statistics.",
          "Neon: database. Data is currently stored in the US East region (us-east-1).",
          "Clerk: authentication and sign-in, including the emails needed to sign in (e.g. verification codes).",
          "Stripe: payments and subscription management.",
          "Apple: for purchases started in the iPhone app, payment, renewal, cancellation and refunds are handled by Apple (in the EU, Apple Distribution International Ltd.) under its own terms and privacy policy. We receive the purchase's status from Apple.",
          "KBOSS.hu Kft. (Számlázz.hu; Záhony utca 7., 1031 Budapest): issuing, sending and storing invoices, and reporting invoice data to the Hungarian Tax Authority (NAV) as required by law.",
          "OpenAI: AI responses.",
          "Resend: sending email reminders (only if you ask for them).",
          "Google: Google sign-in (if you choose it), and loading fonts from Google Fonts.",
        ] },
        { heading: "Transfers outside the EEA", body: ["Several providers (Vercel, Neon, Clerk, Stripe, Apple, OpenAI, Resend, Google) also process data in the United States, where our database is also located. Transfers rely on safeguards recognised by the EU, the EU–US Data Privacy Framework or the European Commission's standard contractual clauses (SCC), under each provider's terms."] },
        { heading: "Retention", body: [
          "We keep your account and content until you delete them or your account. Journal entries can be deleted one by one or all at once.",
          "AI usage data and trial data are kept until your account is deleted. When you delete your account, product events and circle activity entries are unlinked from it: they remain, no longer linked to your account, for aggregate statistics.",
          "Invoices and the data needed to issue them are kept for 8 years (which covers the limitation period under tax law), also after your account is deleted, no longer linked to it. Stripe also stores payment data under its own terms and the law; deleting your Berripop account doesn't delete it.",
          "App Store subscription data is kept until your account is deleted. Apple keeps your purchases under its own terms; deleting your Berripop account doesn't delete them, and doesn't cancel the App Store subscription.",
          "Records of your acceptance of the Terms, of your AI consent and of your email reminder choice are kept until your account is deleted.",
          "Complaints and our replies are kept for three years (as required by section 17/A of the Hungarian Consumer Protection Act).",
          "Email addresses on the phone-app notice list are deleted once the launch notice has been sent, or earlier if you unsubscribe.",
        ] },
        { heading: "Your rights", list: [
          "Access and portability: Settings → \"Download my data\" (JSON file).",
          "Rectification: you can edit your name and content in the app.",
          "Erasure: Settings → \"Delete account\". This permanently deletes your sign-in account and your content. If you have a renewing subscription, cancel it first (one bought in the App Store under iPhone Settings → your name → Subscriptions). Your own circles go to the longest-standing other member; a circle with no other member is deleted.",
          "Restriction and objection: you can ask us to restrict processing and object to processing based on legitimate interest. Write to novakbernadett94@gmail.com.",
          "Withdrawing consent: where processing is based on consent, you can withdraw it any time. This doesn't affect earlier lawful processing.",
          "Unsubscribing from the phone-app notice: email novakbernadett94@gmail.com and we will remove your address from the list.",
        ] },
        { heading: "Remedies", list: [
          "Hungarian National Authority for Data Protection and Freedom of Information (NAIH): Falk Miksa utca 9–11., 1055 Budapest, naih.hu",
          "You can also go to the regional court (törvényszék) competent for your place of residence or stay.",
        ] },
        { heading: "Children", body: ["Berripop is not for people under 16, and we don't knowingly collect personal data about anyone under 16. If we learn of such data, we delete it without undue delay."] },
        { heading: "Security", body: ["Connections are encrypted (HTTPS). The server checks access on every request. Your private content (journal, answers) is visible only to you until you share it."] },
        { heading: "Contact and changes to this policy", body: ["For questions or requests about your data, write to novakbernadett94@gmail.com.", "We announce changes on this page by updating the last updated date."] },
      ],
    },
    terms: {
      title: "Terms of service",
      intro: "These terms apply to using Berripop.",
      sections: [
        { heading: "The provider", list: ["Bujákné Novák Bernadett, sole proprietor (egyéni vállalkozó)", "Registration number: 58034914", "Tax number: 59982944-1-42", "Registered address: Sződliget utca 11., 1151 Budapest, Hungary", "Email: novakbernadett94@gmail.com"] },
        { heading: "The service", body: ["Berripop is an app for personal and shared growth: goals, daily questions, a journal, circles and AI-based feedback. It is not a medical, psychological or therapeutic service and doesn't diagnose. In a crisis, call the emergency number 112."] },
        { heading: "Account", body: ["Sign-up and sign-in use Clerk. You're responsible for keeping your account secure. Berripop is not for people under 16.", "You accept these terms before first using the app. We tell you about material changes in advance, by email or in the app; you need to accept the new version to continue. We record when you accepted and which version."] },
        { heading: "Your content", body: ["Content you create is yours. Circle members only see your circle answers if you share them. Don't share anything that infringes others' rights."] },
        { heading: "Plans and subscription", list: [
          "Free plan: 1 active goal, 1 circle of your own, 2 AI assists and 1 journal reflection a week, plus one Thought Dissector session once for the lifetime of your account (when the feature is available).",
          "From 1 January 2027, Premium: HUF 3,490 per month or HUF 24,990 per year; Premium Plus: HUF 4,490 per month or HUF 34,990 per year. For a subscription started on the website by 31 December 2026, Premium: HUF 2,490 per month or HUF 19,990 per year; Premium Plus: HUF 3,990 per month or HUF 31,990 per year. Both renew automatically until you cancel. A subscription started at an earlier price continues at that price until you switch plans.",
          "One subscription for two: from any paid plan you can give Premium to one person in your circle at no extra cost, with their own allowances. You can choose someone else every 30 days and take it back any time. Their access lasts while your plan is live and you are both in that circle; after that they continue on Free and keep their content. This applies to plans bought on the website and in the App Store.",
          "Switching plans (between Premium and Premium Plus): in the billing portal, where you see the prorated difference before anything is charged.",
          "Premium has AI allowances (weekly; monthly for the Thought Dissector); the current ones are shown on the Pricing page. In Premium Plus the number of goals, own circles, habits, counters and AI requests is not limited. Every plan has a monthly AI cost limit and technical safety ceilings against abusive use (for example automated use or a shared account); in Premium Plus this is about 2,000 AI requests a month on average, which personal use does not reach. If you do reach it, AI features continue the next month and everything else keeps working.",
          "Cancellation: any time in the billing portal (Settings → My subscription). Your plan stays active until the end of the paid period.",
          "Payments are handled by Stripe; we never see your card details.",
          "To pay, you give your name and billing address; the invoice is issued with these details. For now, you can subscribe with a billing address in Hungary.",
          "As a business exempt from VAT under the Hungarian small-business exemption (AAM), we charge no VAT: the price shown is the total you pay.",
          "We issue an invoice for every payment in Számlázz.hu and email it to you. Stripe's payment confirmation is not an invoice.",
          "Paid features are available immediately after a successful payment.",
        ] },
        { heading: "4-day trial (free)", list: [
          "This trial is available on the website. In the iPhone app we offer the App Store's own free trial instead (see below).",
          "Once per account you can start a 4-day trial. During it you use Premium features within the trial's allowances; these are shown on the Pricing page and are not unlimited.",
          "The trial is free: it needs no card or payment method, and it never turns into a paid subscription by itself. After the 4 days you continue on Free; everything you created stays.",
          "The trial includes one more Thought Dissector session (when the feature is available). It can't be started again, not after signing out or reinstalling the app either.",
          "Couple gift: when someone joins your circle through your invitation, you and they can each use Premium features free for 3 days within the trial's allowances, on the website and in the iPhone app. It is given once per account and not alongside a live paid subscription. It needs no card, ends by itself and never turns into a paid subscription. It does not use up the 4-day trial.",
        ] },
        { heading: "Buying in the iPhone app (App Store)", list: [
          "In the iPhone app you can pay for the same plans through the App Store, with your Apple account. The App Store shows the price before you buy; because of Apple's price tiers it can differ slightly from the price on the website.",
          "App Store plans may come with a free trial; the App Store shows its length before you buy. It can be used once per Apple account. When the trial ends, the subscription starts automatically and is charged unless you cancel at least 24 hours before the trial ends.",
          "An App Store subscription renews automatically for the same period unless you cancel at least 24 hours before the period ends. You manage renewal, plan changes and cancellation under iPhone Settings → your name → Subscriptions; your plan stays active until the end of the paid period.",
          "The fee for a subscription bought in the App Store is collected and handled by Apple. Apple sends you the purchase confirmation.",
          "Refunds for a subscription bought in the App Store are requested from Apple (reportaproblem.apple.com), under Apple's terms. Berripop cannot refund App Store payments directly.",
          "Use of the iPhone app is governed by these terms together with Apple's standard Licensed Application End User License Agreement. The provider, not Apple, is responsible for the app and its content.",
          "One subscription per Berripop account is enough: if you already subscribed on the website, the app doesn't offer another one, and vice versa.",
        ] },
        { heading: "Right of withdrawal and refunds", body: [
          "You can withdraw from the contract without giving a reason within 14 days of taking out the subscription (your first successful payment). We then refund the full amount you paid, even if you've already used paid features.",
          "To withdraw, send a clear statement by email to novakbernadett94@gmail.com or by post to the provider's address. You can use the model form below, but you don't have to. You meet the deadline if you send your statement before it ends.",
          "We refund you without undue delay, and at the latest within 14 days of learning of your withdrawal, to the same payment method you used, at no extra cost. Withdrawal ends the subscription, and your account moves to the free plan.",
          "Automatic renewal isn't a new contract, so it doesn't start a new withdrawal period. You can cancel renewal any time, effective at the end of the paid period.",
          "For a subscription bought in the App Store, request withdrawal and refunds from Apple (reportaproblem.apple.com), since Apple handles the fee.",
        ], list: [
          "Model withdrawal form – To: Bujákné Novák Bernadett, sole proprietor, Sződliget utca 11., 1151 Budapest, Hungary, novakbernadett94@gmail.com",
          "I hereby give notice that I withdraw from my contract for the Berripop subscription (provision of a service).",
          "Date the contract was concluded: …",
          "Name of the consumer and the email address of their Berripop account: …",
          "Address of the consumer: …",
          "Signature of the consumer (only if this form is notified on paper): …",
          "Date: …",
        ] },
        { heading: "AI features", body: ["AI responses are for information only and can be wrong. AI features have weekly, monthly or one-time allowances that depend on your plan."] },
        { heading: "Deleting your account", body: ["You can delete your account any time: Settings → \"Delete account\". If you have a renewing subscription, cancel it first; one bought in the App Store in your iPhone Settings, since deleting the account doesn't cancel it. Deletion is permanent: your sign-in account and your content are deleted and can't be restored."] },
        { heading: "Complaints", body: [
          "Send complaints by email to novakbernadett94@gmail.com, or by post to the provider's address above. Tell us what the complaint is about and give the email address of your Berripop account, so we can identify it.",
          "We reply to written complaints in writing, on the merits, within 30 days. If we reject a complaint, we explain why and tell you which authority or conciliation body you can turn to. We keep the complaint and our reply for three years.",
        ] },
        { heading: "Resolving disputes", body: [
          "If we reject your complaint or we can't agree, you can turn to the conciliation body (békéltető testület) for your place of residence or stay. The procedure is out of court and free of charge. We haven't made a general declaration of submission, but we cooperate in the procedure.",
          "Budapest Conciliation Body (Budapesti Békéltető Testület, also the body for our registered address): seat: 1016 Budapest, Krisztina krt. 99. I. em. 111.; postal address: 1253 Budapest, Pf. 10.; phone: +36 1 488 2131; email: bekelteto.testulet@bkik.hu; website: bekeltet.bkik.hu.",
          "Contact details of the other conciliation bodies are at bekeltetes.hu. You can also turn to the consumer protection authority (the government office for your place of residence) or to a court.",
        ] },
        { heading: "Governing law and contact", body: ["These terms are governed by Hungarian law; this doesn't affect the mandatory consumer protection rules of your country of residence. Send questions to novakbernadett94@gmail.com."] },
      ],
    },
    cookies: {
      title: "Cookie policy",
      intro: "Berripop only uses cookies and browser storage that the app needs to work. We use no analytics or advertising cookies.",
      sections: [
        { heading: "Cookies", list: [
          "Clerk session cookies: needed to keep you signed in.",
          "kozos-locale: your chosen language, so pages load in it straight away. Valid for one year.",
          "On the payment page, Stripe may set its own cookies on its own domain.",
        ] },
        { heading: "Data stored in your browser (localStorage)", list: [
          "kozos-locale: your chosen language.",
          "kozos-upgrade-dismissed:*: Premium offers you've hidden.",
          "berripop-first-steps-hidden: whether you've hidden the \"First steps\" card.",
          "berripop-celebrated:*: which of your badges and milestones have already been celebrated on this device, so none is shown twice.",
          "berripop-offer-visit, berripop-offer-counted (sessionStorage, until the browser tab is closed): which Premium offer was already shown during this visit, so only one appears at a time and none is counted twice.",
          "kozos-prototype-v1: where My Inner World moments used to be kept. After you sign in they are moved to your account once, then removed from here.",
        ] },
        { heading: "Visitor statistics", body: ["Page views are counted with Vercel Web Analytics, in aggregate, without cookies or an identifier stored in your browser. It doesn't follow you to other sites or identify you."] },
        { heading: "External content", body: ["Fonts are loaded from Google Fonts, so your browser connects to Google's servers, and Google receives your IP address in the process."] },
        { heading: "Consent", body: ["Because we only use cookies needed for the app to work, we don't show a cookie consent banner."] },
      ],
    },
    contact: {
      title: "Contact",
      intro: "Have a question, need help, or want to contact us about your data?",
      sections: [
        { heading: "Contact details", list: ["Email (general and data protection): novakbernadett94@gmail.com", "Postal address: Bujákné Novák Bernadett, sole proprietor, Sződliget utca 11., 1151 Budapest, Hungary"] },
        { heading: "Things you can do yourself", list: [
          "Download your data: Settings → \"Download my data\".",
          "Delete your account: Settings → \"Delete account\".",
          "Cancel your subscription, invoices and payment method: Settings → My subscription → \"Manage billing\".",
        ] },
      ],
    },
  },
};

export const legal: Record<Locale, LegalSet> = { hu, en };
