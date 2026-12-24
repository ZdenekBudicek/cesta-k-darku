/* ------------------------------------------------------------------
   TADY SE DÁ VŠECHNO PŘEPSAT: texty, otázky, pořadí i obtížnost.
   Stačí změnit text mezi uvozovkami, soubor uložit a obnovit stránku.

   {osloveni} se všude nahradí tím, co je níž v "osloveni".
   Jednotlivý krok vyzkoušíš rovnou, když za adresu přidáš ?krok=4
------------------------------------------------------------------- */
window.NASTAVENI = {

  osloveni: "zlato",          // třeba "Terezko"
  podpis: "",                 // třeba "Tvůj Honza"; prázdné = nic se nezobrazí

  uvod: {
    nadpis: "Cesta k dárku",
    text: "Pod stromeček to tentokrát nebude jen tak, {osloveni}. Čekají tě otázky, hry a jeden kvíz. Teprve pak se bude rozbalovat.",
    tlacitko: "Začít"
  },

  /* Kroky jdou za sebou přesně v tomhle pořadí.
     Otázka má vždy správnou odpověď ANO a "ne" určuje, co dělá tlačítko NE:
       "utika"     uhýbá před myší i prstem
       "roste"     po každém kliknutí na NE se ANO zvětší
       "prohazuje" tlačítka si vymění místo
       "meni"      NE se přepíše na ANO
       "shodi"     chvíli utíká, pak ho srazí sněhová koule              */
  kroky: [
    {
      typ: "otazka", ne: "utika",
      text: "Byla jsi letos hodná?",
      hlasky: [
        "Tudy cesta nevede.",
        "Tohle tlačítko Ježíšek neschválil.",
        "Skoro. Ale ne.",
        "Je rychlejší než ty.",
        "To druhé se nehýbe. Jen říkám."
      ],
      poAno: "Věděl jsem to."
    },
    {
      typ: "hra", hra: "had", cil: 8,
      nadpis: "Světelný řetěz",
      text: "Posbírej žárovky na stromeček. Řetěz se nesmí zamotat sám do sebe.",
      vyhra: "Svítí to. Jdeme dál."
    },
    {
      typ: "otazka", ne: "roste",
      text: "Máš mě ráda?",
      hlasky: [
        "Asi ses překlikla.",
        "Zkus to ještě jednou a pomalu.",
        "Tohle budu dělat, že jsem neviděl.",
        "Nápověda: je to to velké červené.",
        "Už skoro není kam klikat."
      ],
      neTexty: ["Ne", "Určitě ne?", "Fakt ne?", "Opravdu?", "Ani trochu?", "ne"],
      poAno: "Já tebe taky."
    },
    {
      typ: "hra", hra: "pexeso",
      nadpis: "Vánoční pexeso",
      text: "Najdi všech šest dvojic.",
      vyhra: "Paměť ti slouží. To si budu pamatovat."
    },
    {
      typ: "otazka", ne: "prohazuje",
      text: "Dostanu pusu?",
      hlasky: [
        "Hups, prohodily se.",
        "A zase.",
        "Takhle můžeme pokračovat do Silvestra.",
        "Ta tlačítka jsou na mojí straně."
      ],
      poAno: "Mám to písemně."
    },
    {
      /* Kvíz o tobě. Odpovědi jsou z jejího pohledu, "spravne" je pořadí
         správné odpovědi od nuly. "vedle" jsou hlášky ke špatným odpovědím
         ve stejném pořadí jako odpovědi (u té správné nech "").          */
      typ: "kviz",
      nadpis: "Jak dobře mě znáš?",
      otazky: [
        {
          text: "Kdo má u nás doma vždycky pravdu?",
          odpovedi: ["Můj kluk", "Já, samozřejmě", "Google"],
          spravne: 1,
          vedle: ["Kéž by.", "", "Ani ten si netroufne odporovat."]
        },
        {
          text: "Kdo z nás dvou je roztomilejší?",
          odpovedi: ["Ty", "Remíza", "Já, a ani to není těsné"],
          spravne: 2,
          vedle: ["Lichotíš mi, ale ne.", "Hezký pokus.", ""]
        },
        {
          text: "Jak dlouho trval tenhle web?",
          odpovedi: ["Pět minut", "Celý rok", "Nevím, ale zasloužíš si za něj pusu"],
          spravne: 2,
          vedle: ["Děkuju za důvěru.", "Tolik zase ne. Ale hezky se to poslouchá.", ""]
        },
        {
          text: "Jak poznáš, že tě mám rád?",
          odpovedi: ["Říkám to pořád", "Nechám ti poslední kousek pizzy", "Udělal jsem ti kvůli tomu celý web"],
          spravne: 2,
          vedle: ["To taky. Ale je tu lepší důkaz.", "To už je skoro žádost o ruku.", ""]
        }
      ],
      vyhra: "Plný počet. Znáš mě až moc dobře."
    },
    {
      typ: "hra", hra: "cukrovi", cil: 25,
      nadpis: "Cukroví padá z nebe",
      text: "Chytej cukroví do ošatky, pět kousků v řadě a počítá se dvakrát. Uhlí nech spadnout.",
      vyhra: "Do večera z toho nezbyde ani drobek."
    },
    {
      typ: "otazka", ne: "meni",
      text: "Jsem nejlepší kluk na světě?",
      hlasky: ["Vida, obě tlačítka jsou najednou zajedno."],
      poAno: "Nikdo tě nenutil. Skoro."
    },
    {
      typ: "hra", hra: "stromecek", cil: 5,
      nadpis: "Rozsviť stromeček",
      text: "Dívej se, v jakém pořadí se ozdoby rozsvítí, a pak to zopakuj.",
      vyhra: "Stromeček svítí. Chybí pod ním jen dárek."
    },
    {
      typ: "hra", hra: "sane",
      nadpis: "Dovez dárek domů",
      text: "Vyhýbej se komínům a mrakům. Dárek je křehký, tak opatrně.",
      vyhra: "Dárek je v bezpečí doma. Zbývá poslední otázka."
    },
    {
      typ: "otazka", ne: "shodi",
      text: "Chceš už svůj dárek?",
      hlasky: [
        "Na poslední chvíli?",
        "Teď už necouvneš.",
        "Dobře, tak jinak."
      ],
      poAno: "Tak pojď."
    }
  ],

  rozbaleni: {
    nadpis: "Tohle je pro tebe",
    pokyny: ["Klepni na mašli.", "Ještě stuha.", "A teď víko!"]
  },

  darek: {
    zamrzly: "Cestou to zamrzlo",
    setri: "Setři námrazu a uvidíš, co je pod ní.",
    nadpis: "Veselé Vánoce, {osloveni}!",
    obrazek: "obrazky/prekvapeni.jpg",
    jmeno: "Stray Kids",
    popis: "2027 Season’s Greetings: Paper Tale",
    vzkaz: "Zasloužila sis ho. Každým kliknutím na ANO.",
    /* {pocet} = kolikrát zkusila kliknout na NE */
    bilance: "Mimochodem, NE jsi zkusila {pocet}×. Neprošlo ani jednou.",
    bilanceNula: "Mimochodem, NE jsi nezkusila ani jednou. Věděl jsem to."
  }
};
