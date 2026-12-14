// Reviewed card copy: grammar, natural phrasing and consistency across titles, descriptions, tags and replies.
(window.I18N = window.I18N || {}).hr = {
  name: "Hrvatski", locale: "hr",
  ui: {
    app: { title: "Poslovi" },
    cat: { new: "Novo", replied: "Odgovoreno", archived: "Arhivirano" },
    aria: {
      categories: "Kategorije poslova", notif: "Postavke obavijesti", filtersActive: "Filteri, aktivno: {n}",
      close: "Zatvori", more: "Više opcija", prevTpl: "Prethodni predložak", nextTpl: "Sljedeći predložak", job: "Posao: {title}"
    },
    vert: { baby: "Čuvanje djece", pet: "Briga o kućnim ljubimcima", senior: "Briga o starijim osobama", clean: "Čišćenje kućanstva", tutor: "Podučavanje" },
    chip: { hoursAgo: "Prije 2 sata", yesterday: "Jučer", away: "Udaljeno 2,5 km", replies: { one: "{n} odgovor", few: "{n} odgovora", other: "{n} odgovora" } },
    // revised job card: the grey pills under the author line (rate and step convert the CZK price)
    pill: {
      when: { tueAft: "Utorak poslijepodne", wedAft: "Srijeda poslijepodne", thuMorn: "Četvrtak prijepodne", wkdMorn: "Radnim danom ujutro", mwfAft: "Pon, Sri, Pet poslijepodne", afternoons: "Poslijepodne", daily: "Svaki dan", flex: "Fleksibilno vrijeme" },
      freq: { regular: "redovito", biweekly: "svaka 2 tjedna", weekly: "tjedno", twiceWeek: "2× tjedno", thriceWeek: "3× tjedno", oneOff: "jednokratno" },
      price: "{n} €/sat", rate: 0.04, step: 1
    },
    addr: "Ilica, Zagreb",
    stamp: { yes: "Zanima me", no: "Ne zanima me" },
    act: { skip: "Preskoči", reply: "Odgovori", send: "Pošalji odgovor", sending: "Šaljem…", sent: "Poslano", showDesc: "Prikaži opis posla" },
    reply: { title: "Vaš odgovor", clear: "Obriši", template: "predložak {i} / {n}" },
    empty: { title: "Pregledali ste sve poslove", text: "Novi poslovi obično stižu ujutro.<br>Javit ćemo vam.", replay: "Ponovi demo" },
    toast: {
      archived: "Premješteno u arhivu", undo: "Poništi", sent: "Vaš odgovor je poslan.", soon: "Ovo nije dio prototipa",
      toNew: "Vraćeno među nove", noFilter: "Filtriranje nije dio prototipa", notifSaved: "Postavke obavijesti su spremljene"
    },
    feed: {
      replied: "Odgovoreno", declined: "Odbijeno", readMore: "Pročitaj više", messages: "Prikaži poruke", unarchive: "Vrati iz arhive",
      none: "Nema arhiviranih poslova", aria: "{flag}: {title}", unarchiveAria: "Vrati iz arhive: {title}"
    },
    filters: {
      title: "Filteri", close: "Zatvori filtere", services: "Odaberite usluge", clear: "Obriši",
      babysitting: "Čuvanje djece", cleaning: "Čišćenje kućanstva", petCare: "Briga o kućnim ljubimcima", seniorCare: "Briga o starijim osobama", tutoring: "Podučavanje",
      location: "Lokacija", locationAria: "Filter lokacije", loc1: "Zagreb – Donji grad", loc2: "Velika Gorica",
      mine: "sve moje lokacije", anywhere: "Bilo gdje", radius: "Radijus", radiusAria: "Filter radijusa",
      noImages: "Ne prikazuj sličice",
      show: { one: "Prikaži {n} posao", few: "Prikaži {n} posla", other: "Prikaži {n} poslova" }
    },
    notif: {
      title: "Postavke obavijesti", email: "Obavijesti e-poštom", mobile: "Obavijesti na mobitelu",
      opts: ["Odmah nakon objave", "Nikad", "Sažetak jednom dnevno", "Sažetak jednom tjedno"],
      further: "Obavijesti me i o udaljenijim poslovima",
      note: 'Primat ćete ponude koje odgovaraju svim vašim spremljenim <a href="#" data-soon>adresama</a> i <a href="#" data-soon>profilima</a>.',
      save: "Spremi promjene"
    },
    tab: { search: "Pretraži", favourites: "Favoriti", messages: "Poruke", jobs: "Poslovi", bookings: "Bukiranja" }
  },
  jobs: {
    baby: {
      title: "2 djevojčice u dobi od 6 i 4 godine, svaki drugi utorak poslijepodne",
      desc: "Dobar dan, tražim osobu za redovito čuvanje djece od prosinca za dvoje djece, Matildu (u studenom puni 6 godina) i Annu (4 godine). Prvo čuvanje je u utorak u 14:00. Nakon dogovora moguće je čuvanje svaka 2 tjedna. Osobu za čuvanje djece možemo povesti i na zajednički odmor, ali sve uz međusobni dogovor. Djevojčice vole crtati, slagati kocke i odlaziti na obližnje igralište. Na prvom susretu pokazat ćemo vam njihovu uobičajenu poslijepodnevnu rutinu. Prije prvog čuvanja željeli bismo se upoznati kako bi vas djeca mogla mirno upoznati.",
      tags: ["Dvoje djece", "4–6 godina", "Od prosinca", "Svaka 2 tjedna"],
      replies: [
        "Dobar dan, Jana, rado ću čuvati Matildu i Annu. Svaki drugi utorak poslijepodne mi odgovara i mogu doći na prvo čuvanje u utorak u 14:00. Možemo li se prije toga kratko čuti telefonom? Hvala, Irena",
        "Dobar dan, Jana, vaš oglas savršeno odgovara mom rasporedu, a živim samo 2,5 km od vas. Imam višegodišnje iskustvo s djevojčicama te dobi. Rado bih upoznala vas i djevojčice prije početka. Irena",
        "Dobar dan, zainteresirana sam za čuvanje Matilde i Anne od prosinca. Mogu početi s čuvanjem u utorak u 14:00, a rado ću pomoći i na zajedničkom odmoru. Kada bi vam odgovaralo da se čujemo? Irena"
      ]
    },
    pet: {
      title: "Energični zlatni retriver, jutarnje šetnje radnim danima",
      desc: "Pozdrav svima, trebamo pouzdanu osobu za čuvanje ljubimaca koja bi svakog radnog dana oko 8:00 došla prošetati našeg druželjubivog trogodišnjeg psa Maxa. Voljeli bismo nekoga tko ga može odvesti u šetnju od oko 45 minuta, napuniti mu zdjelicu svježom vodom i kratko ga počešljati. Max je dobro dresiran, voli druge pse i lijepo hoda na povodcu.",
      tags: ["Radnim danima ujutro", "Šetnje od 45 min", "Dobro dresiran", "Prijateljski prema psima"],
      replies: [
        "Dobar dan, Jana, rado ću šetati Maxa svakog radnog dana u 8:00. Čuvala sam već nekoliko velikih pasa, uključujući zlatnog retrivera, a živim samo 2,5 km od vas. Možemo li se naći da me Max prvo upozna? Irena",
        "Dobar dan, Jana, jutarnje šetnje s Maxom savršeno se uklapaju u moj raspored. Pouzdana sam, volim energične pse, a češljanje i svježa voda nakon šetnje nisu problem. Kada bi vam odgovaralo da se čujemo? Irena",
        "Dobar dan, zainteresirana sam za šetanje Maxa radnim danima ujutro. Iskusna sam u čuvanju pasa i rado ću vam poslati preporuke. Biste li prije početka htjeli probnu zajedničku šetnju? Hvala, Irena"
      ]
    },
    senior: {
      title: "Društvo i pomoć pri kupnji za moju mamu triput tjedno",
      desc: "Tražim ljubaznu i strpljivu osobu koja bi tri puta tjedno pomagala mojoj mami s poslijepodnevnim šetnjama, manjom kupnjom i ugodnim razgovorom. Vesela je i samostalna, ali hodanje joj je postalo teže i jako voli imati nekoga za razgovor. Najbolje ponedjeljkom, srijedom i petkom poslijepodne. Ovisno o vremenu i o tome kako se mama osjeća, posjet može uključivati kratku šetnju po susjedstvu ili čaj kod kuće. Popis za kupnju dogovorit ćemo unaprijed. Prije početka željela bih vas upoznati i dogovoriti ritam posjeta koji će joj odgovarati.",
      tags: ["3× tjedno", "Pon/Sri/Pet", "Poslijepodnevne šetnje", "Manja kupnja"],
      replies: [
        "Dobar dan, Jana, rado ću praviti društvo vašoj mami. Imam iskustva sa starijim osobama i uživam u šetnjama, obavljanju poslova i dobrom razgovoru. Poslijepodneva tri puta tjedno mi odgovaraju. Možemo li se kratko čuti? Irena",
        "Dobar dan, Jana, strpljiva sam i smirena, a starijim osobama već sam pomagala s kupnjom i svakodnevnim šetnjama. Živim samo 2,5 km od vas pa mogu pouzdano dolaziti. Rado bih je prvo upoznala. Irena",
        "Dobar dan, zainteresirana sam za ovaj posao. Poslijepodnevne šetnje, manja kupnja i razgovor mi odgovaraju, a mogu početi sljedeći tjedan. Kada bi vam odgovaralo da razgovaramo o detaljima? Irena"
      ]
    },
    clean: {
      title: "Tjedno temeljito čišćenje obiteljske kuće s trima spavaćim sobama",
      desc: "Dobar dan, tražimo temeljitu i pouzdanu osobu za redovito čišćenje, glačanje i pospremanje doma svakog četvrtka ujutro. Kuća ima tri spavaće sobe, dvije kupaonice i malu vrtnu terasu. Osiguravamo sva sredstva za čišćenje i svu opremu, a imamo i druželjubivu mačku.",
      tags: ["Četvrtkom ujutro", "3 spavaće sobe", "Sredstva osigurana", "Dom s mačkom"],
      replies: [
        "Dobar dan, Jana, rado ću preuzeti tjedno čišćenje četvrtkom ujutro. Imam višegodišnje iskustvo u čišćenju obiteljskih kuća i glačanju, a mačke mi ne smetaju. Možemo li se kratko čuti? Irena",
        "Dobar dan, Jana, termin četvrtkom ujutro mi odgovara, a živim samo 2,5 km od vas. Radim temeljito i pouzdano i rado ću s vama dogovoriti popis zadataka da sve bude po vašoj želji. Irena",
        "Dobar dan, zainteresirana sam za redovito čišćenje vaše obiteljske kuće. Mogu početi već ovaj četvrtak, a rado bih prvo došla na upoznavanje da dogovorimo detalje. Kada bi vam odgovaralo? Irena"
      ]
    },
    tutor: {
      title: "Pomoć iz srednjoškolske matematike i fizike za 15-godišnjaka",
      desc: "Tražimo iskusnog studenta ili instruktora koji bi našem sinu dva puta tjedno pomogao nadoknaditi gradivo iz algebre i fizike prije završnih ispita. Satovi mogu biti kod nas doma poslijepodne ili online, kako vam više odgovara. Motiviran je, samo mu treba netko strpljiv tko će mu stvari objasniti korak po korak.",
      tags: ["Algebra i fizika", "2× tjedno", "Uživo ili online", "Priprema za ispite"],
      replies: [
        "Dobar dan, Jana, rado ću pomoći vašem sinu s algebrom i fizikom prije ispita. Studentica sam i već dvije godine dajem instrukcije srednjoškolcima. Dva puta tjedno mi odgovara. Irena",
        "Dobar dan, Jana, volim objašnjavati matematiku i fiziku korak po korak, a mogu dolaziti k vama ili raditi online. Možemo li početi prvim satom da vidim što vašem sinu najviše treba? Irena",
        "Dobar dan, zainteresirana sam za instrukcije vašem sinu. Pomoći ću mu razumjeti i primjenjivati formule i dva puta tjedno vježbati ispitne zadatke. Kada bi vam odgovaralo da se čujemo? Irena"
      ]
    },
    baby2: {
      title: "Tražimo pouzdanu osobu za čuvanje slatkog mališana",
      desc: "Tražimo ljubaznu i pažljivu osobu za čuvanje djece za zabavnu poslijepodnevnu igru, čitanje priča i redovito čuvanje. Naš mališan voli slikovnice i slaganje kocki. Željeli bismo dogovoriti redovite poslijepodnevne dolaske i zajedno vas upoznati prije prvog čuvanja.",
      tags: ["Mališan", "Poslijepodnevna igra", "Redovito čuvanje", "Čitanje priča"],
      replies: [
        "Dobar dan, Jana, rado ću čuvati vašeg mališana. Poslijepodnevna igra i čitanje priča nešto su u čemu stvarno uživam, a živim samo 2,5 km od vas. Možemo li dogovoriti upoznavanje? Irena",
        "Dobar dan, Jana, imam iskustva s malom djecom i rado ću pomoći s igrom, pričama i redovitim čuvanjem. Kada bi vam odgovaralo da razgovaramo o detaljima? Irena",
        "Dobar dan, zainteresirana sam za čuvanje vašeg mališana. Strpljiva sam i pouzdana i volim kreativnu igru i zajedničko čitanje. Možemo li se ovaj tjedan kratko čuti? Irena"
      ]
    },
    baby3: {
      title: "2 dječaka u dobi od 6 i 4 godine, svaki drugi utorak poslijepodne",
      desc: "Tražimo energičnu i brižnu osobu za redovito čuvanje djece i kreativnu igru. Dječaci vole graditi, crtati i igrati se vani. Na prvom susretu dogovorit ćemo poslijepodnevnu rutinu i pokazati vam njihove omiljene igre.",
      tags: ["2 dječaka", "4–6 godina", "Svaka 2 tjedna", "Kreativna igra"],
      replies: [
        "Dobar dan, Jana, rado ću čuvati vaše dečke svaki drugi utorak poslijepodne. Uživam u energičnoj igri i kreativnim aktivnostima, a živim samo 2,5 km od vas. Možemo li se kratko čuti? Irena",
        "Dobar dan, Jana, čuvanje dvojice dječaka uz kreativnu igru zvuči odlično. Svaki drugi utorak mi odgovara. Kada bi vam odgovaralo da ih prvo upoznam? Irena",
        "Dobar dan, zainteresirana sam za čuvanje vaših sinova svaki drugi utorak poslijepodne. Imam puno energije za aktivnu igru. Možemo li dogovoriti prvi susret? Irena"
      ]
    },
    pet2: {
      title: "Pahuljasta perzijska mačka treba svakodnevnu brigu i pažnju",
      desc: "Tražimo nježnu i pouzdanu osobu za čuvanje mačke koja bi svratila, nahranila našu dragu perzijsku mačku i brinula se da joj je lijepo dok smo odsutni. Pri svakom posjetu molimo za svježu vodu, čišćenje mačjeg zahoda i malo igre. Prije odlaska pokazat ćemo vam gdje je sve i objasniti raspored hranjenja.",
      tags: ["Perzijska mačka", "Svakodnevni posjeti", "Hranjenje", "Dok smo odsutni"],
      replies: [
        "Dobar dan, Jana, rado ću se brinuti o vašoj perzijskoj mački. Nježna sam i pouzdana, a živim samo 2,5 km od vas pa lako mogu svratiti. Možemo li dogovoriti kada da je upoznam? Irena",
        "Dobar dan, Jana, rado ću hraniti vašu mačku i praviti joj društvo dok ste odsutni. Imam iskustva s dugodlakim mačkama. Kada bi vam odgovaralo da se čujemo? Irena",
        "Dobar dan, zainteresirana sam za brigu o vašoj perzijskoj mački. Rado ću dolaziti svaki dan da je nahranim i posvetim joj pažnju. Možemo li prvo dogovoriti upoznavanje? Irena"
      ]
    },
    pet3: {
      title: "Druželjubiv mali pas treba svakodnevne šetnje i igru",
      desc: "Tražimo nježnu i pouzdanu osobu koja voli pse, koja bi svratila, odvela našeg malog psa u ugodnu šetnju i pravila mu društvo. Željeli bismo dogovoriti stalno vrijeme šetnji i najprije zajedno otići u probnu šetnju. Nakon svakog posjeta dobro bi nam došla kratka poruka o tome kako je pas.",
      tags: ["Mali pas", "Svakodnevne šetnje", "Društvo"],
      replies: [
        "Dobar dan, Jana, rado ću svaki dan šetati vašeg psa i praviti mu društvo. Obožavam male pse, a živim samo 2,5 km od vas. Možemo li se naći da me upozna? Irena",
        "Dobar dan, Jana, svakodnevne šetnje i igra s vašim psom zvuče odlično. Pouzdana sam i nježna prema životinjama. Kada bi vam odgovaralo da dogovorimo raspored? Irena",
        "Dobar dan, zainteresirana sam za šetanje vašeg psa i druženje s njim. Imam iskustva s malim pasminama. Možemo li dogovoriti probnu šetnju? Irena"
      ]
    },
    senior2: {
      title: "Svakodnevno društvo i obavljanje poslova za mog oca",
      desc: "Tražimo strpljivu i toplu osobu koja će pomagati s poslijepodnevnim šetnjama, manjom kupnjom i ugodnim razgovorima. Otac voli šetnje po susjedstvu i razgovor uz čaj. Trajanje posjeta i eventualnu kupnju dogovorit ćemo unaprijed kako bi raspored svima odgovarao.",
      tags: ["Svaki dan", "Poslijepodnevne šetnje", "Manja kupnja", "Društvo"],
      replies: [
        "Dobar dan, Jana, rado ću praviti društvo vašem ocu. Uživam u poslijepodnevnim šetnjama, manjoj kupnji i dobrom razgovoru, a živim samo 2,5 km od vas. Možemo li se čuti? Irena",
        "Dobar dan, Jana, strpljiva sam i topla, a starijim osobama već sam pomagala u obavljanju svakodnevnih poslova i pravila im društvo. Kada bi vam odgovaralo da razgovaramo o detaljima? Irena",
        "Dobar dan, zainteresirana sam za ovaj posao. Mogu mu se pridružiti u šetnjama, pomoći pri kupnji i praviti mu društvo, a rado bih prvo upoznala vašeg oca. Možemo li dogovoriti kratak posjet? Irena"
      ]
    },
    senior3: {
      title: "Dragi stariji par treba ljubaznu pomoć poslijepodne",
      desc: "Tražimo brižnu osobu koja bi dragom starijem paru pomagala s lakšim svakodnevnim zadacima i šetnjama te mu pravila društvo. Par bi cijenio pomoć u pripremi manjeg međuobroka i pospremanju svakodnevnih stvari. Zajedno ćemo razgovarati o tome što mogu obavljati sami i gdje bi im dobro došla podrška.",
      tags: ["Stariji par", "Svakodnevni zadaci", "Društvo", "Šetnje"],
      replies: [
        "Dobar dan, Jana, rado ću poslijepodne pomagati paru sa svakodnevnim zadacima i šetnjama te mu praviti društvo. Živim samo 2,5 km od vas. Možemo li dogovoriti susret? Irena",
        "Dobar dan, Jana, pomoć starijem paru s lakšim zadacima i ugodno društvo zvuče divno. Strpljiva sam i pouzdana. Kada bi vam odgovaralo da se čujemo? Irena",
        "Dobar dan, zainteresirana sam za poslijepodnevnu pomoć paru. Volim praviti društvo i pomagati s lakšim svakodnevnim zadacima. Možemo li dogovoriti prvi posjet? Irena"
      ]
    },
    clean2: {
      title: "Tjedno temeljito čišćenje obiteljske kuće s trima spavaćim sobama",
      desc: "Tražimo temeljitu i pouzdanu osobu za redovitu dezinfekciju kupaonica, brisanje prašine i opće održavanje kuće. Čišćenje uključuje usisavanje i pranje podova, čišćenje kuhinje i brisanje dostupnih površina. Prioritete i trajanje svakog dolaska dogovorit ćemo unaprijed.",
      tags: ["Tjedno", "Kupaonice", "Brisanje prašine", "Opće održavanje"],
      replies: [
        "Dobar dan, Jana, rado ću preuzeti tjedno temeljito čišćenje, uključujući kupaonice i brisanje prašine. Živim samo 2,5 km od vas. Možemo li se kratko čuti? Irena",
        "Dobar dan, Jana, temeljitu dezinfekciju kupaonica i opće održavanje obavljam pažljivo svaki tjedan. Kada bi vam odgovaralo da dogovorimo detalje? Irena",
        "Dobar dan, zainteresirana sam za tjedno čišćenje vaše kuće s trima spavaćim sobama. Rado bih prvo došla da vidim što je potrebno. Možemo li dogovoriti termin? Irena"
      ]
    },
    clean3: {
      title: "Jednokratno temeljito čišćenje stana nakon bojanja",
      desc: "Tražimo pedantnu osobu koja bi nam pomogla počistiti nakon bojanja, uključujući uklanjanje prašine i ostataka boje, pranje podova i brisanje površina. Stan će nakon bojanja biti bez namještaja. Molimo i za brisanje prozorskih klupčica i vrata; opseg čišćenja i potrebnu opremu dogovorit ćemo prije dolaska.",
      tags: ["Jednokratni posao", "Prašina i ostaci boje", "Podovi i površine"],
      replies: [
        "Dobar dan, Jana, rado ću pomoći s čišćenjem nakon bojanja, ukloniti prašinu i oprati sve podove i površine. Živim samo 2,5 km od vas. Možemo li dogovoriti termin? Irena",
        "Dobar dan, Jana, pažljivo uklanjam prašinu i ostatke boje te brišem površine. Kada bi vam odgovarao jednokratni dolazak? Irena",
        "Dobar dan, zainteresirana sam za čišćenje nakon bojanja. Pedantna sam i mogu donijeti vlastitu opremu. Možemo li dogovoriti termin ovaj tjedan? Irena"
      ]
    },
    tutor2: {
      title: "Satovi klavira za našu 15-godišnju kćer",
      desc: "Tražimo iskusnu osobu koja bi našu 15-godišnju kćer podučavala sviranju klavira. Željeli bismo pronaći nekoga strpljivog tko će joj pomoći razviti tehniku sviranja i sigurnije svirati nove skladbe. Kod kuće imamo klavir i najviše bi nam odgovarali satovi kod nas poslijepodne. Na prvom satu željeli bismo razgovarati o njezinu trenutačnom znanju i odabrati skladbe koje će rado vježbati.",
      tags: ["Klavir", "15 godina", "Tehnika sviranja"],
      replies: [
        "Dobar dan, Jana, rado ću vašu kćer podučavati klaviru. Imam iskustva u radu s tinejdžerima, a živim samo 2,5 km od vas. Možemo li početi uvodnim satom da vidim što joj najviše treba? Irena",
        "Dobar dan, Jana, volim pomagati mladim pijanistima da razviju tehniku i steknu sigurnost pri sviranju. Kada bi vam odgovaralo da počnemo? Irena",
        "Dobar dan, zainteresirana sam za podučavanje vaše kćeri klaviru. Fleksibilna sam oko dana i termina. Možemo li se kratko čuti i dogovoriti detalje? Irena"
      ]
    },
    tutor3: {
      title: "Strpljive instrukcije za pripremu srednjoškolskih ispita",
      desc: "Tražimo osobu koja studira i koja će našoj kćeri jasno objasniti zahtjevne formule te joj pomoći da stekne sigurnost u matematici i fizici. Željeli bismo prolaziti školske zadatke i vježbati teme koje još nisu jasne. Aktualne materijale možemo poslati prije prvog sata kako biste mogli isplanirati odakle početi.",
      tags: ["Matematika i fizika", "Student/ica", "Priprema za ispite"],
      replies: [
        "Dobar dan, Jana, rado ću pomoći s formulama iz matematike i fizike te s pripremom za ispite. Studentica sam, a živim samo 2,5 km od vas. Možemo li početi probnim satom? Irena",
        "Dobar dan, Jana, volim pomagati u stjecanju samopouzdanja iz matematike i fizike prije ispita. Kada bi vam odgovaralo da dogovorimo raspored? Irena",
        "Dobar dan, zainteresirana sam za instrukcije za srednjoškolske ispite. Mogu objasniti formule korak po korak i prilagoditi se tempu vaše kćeri. Možemo li dogovoriti prvi sat? Irena"
      ]
    }
  }
};
