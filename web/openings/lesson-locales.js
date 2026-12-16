/* Move-order annotations correspond to the positions in coach.js. */
(() => {
  const lines = `e4|Oqlar e4 ni egallab, d5 ni nazorat qiladi. Farzin va f1 dagi filning yo‘li ochildi.|Белые занимают e4, берут под контроль d5 и открывают диагонали ферзю и слону f1.
d4|Oqlar markazdan joy olib, c1 dagi filga yo‘l ochdi. d1 dagi farzin piyodani himoya qiladi.|Белые занимают центр и открывают дорогу слону c1. Пешку d4 уже защищает ферзь.
c4|Oqlar d5 ga qanotdan bosim o‘tkazadi. Markazdagi ikki piyoda hali yurishi mumkin.|Белые давят на d5 с фланга и сохраняют свободу выбора для обеих центральных пешек.
Nf3|Ot d4 va e5 ni nazorat qiladi. g1 bo‘shagani uchun qisqa rokirovka yaqinlashdi.|Конь контролирует d4 и e5 и освобождает g1 для короткой рокировки.
e4 e5|Qoralar markazda joy oladi, d4 ni nazorat qiladi va f8 dagi filga yo‘l ochadi.|Чёрные тоже занимают центр, контролируют d4 и открывают диагональ слону f8.
e4 e5 Nf3|Ot rivojlanib, e5 piyodasiga hujum qiladi. Qoralar uni himoya qilishi yoki qarshi hujum boshlashi mumkin.|Конь развивается с нападением на e5. Чёрным нужно защитить пешку или создать встречную угрозу.
e4 e5 Nf3 Nc6|Qoralar otni rivojlantirib, e5 ni himoya qiladi va d4 ga bosimni oshiradi.|Конь выходит с защитой e5 и усиливает давление на d4.
e4 e5 Nf3 Nc6 Bc4|c4 dagi fil f7 ni nishonga oladi. Bu piyodani hozircha faqat shoh himoya qiladi.|Слон с c4 нацелился на f7. Эту пешку пока защищает только король.
e4 e5 Nf3 Nc6 Bc4 Bc5|Qora fil f2 ni nishonga olib, d4 ni nazorat qiladi. Oqlar c3 bilan d4 yurishini tayyorlashi mumkin.|Чёрный слон смотрит на f2 и контролирует d4. Белые могут подготовить d4 ходом c3.
e4 e5 Nf3 Nc6 Bc4 Bc5 c3|c piyoda d4 yurishini tayyorlaydi. Buning evaziga b1 dagi ot uchun c3 katagi band bo‘ldi.|Пешка c готовит продвижение d4. Цена этого плана — поле c3 теперь занято для коня b1.
e4 e5 Nf3 Nc6 Bc4 Bc5 d3|Oqlar e4 ni mustahkamlaydi va c1 dagi filni ochadi. d4 ni donalar tayyor bo‘lganda yurish mumkin.|Белые укрепляют e4 и открывают слона c1. Прорыв d4 можно отложить до завершения развития.
e4 e5 Nf3 Nc6 Bc4 Nf6|Qora ot e4 ga tahdid bilan chiqdi. Oqlar piyodani himoya qilishi yoki f7 ga hujum qilishi mumkin.|Чёрный конь развивается с нападением на e4. Белые выбирают между защитой пешки и атакой на f7.
e4 e5 Nf3 Nc6 Bb5|Fil e5 ni himoya qilayotgan otga bosim qiladi. c6 da almashish qoralar piyodalarini zaiflashtirishi mumkin.|Слон нападает на защитника пешки e5. Размен на c6 может испортить чёрным пешечную структуру ценой пары слонов.
e4 e5 Nf3 Nc6 Bb5 a6|Qoralar filga hujum qiladi. U chekinsa, keyin b5 bilan qanotdan joy olish mumkin.|Чёрные нападают на слона. После его отступления они могут захватить пространство ходом b5.
e4 e5 Nf3 Nf6|Qoralar e4 ga qarshi hujum qiladi. Markazdagi piyodalardan birini olishdan oldin javobni hisoblang.|Чёрные контратакуют пешку e4. Перед взятием центральной пешки рассчитайте ответ.
e4 e5 Nf3 Nc6 d4|Oqlar qoralar rokirovka qilmasidan markazni ochmoqchi. d4 dagi almashuv og‘ir donalarga yo‘l ochadi.|Белые вскрывают центр до рокировки чёрных. Размен на d4 откроет линии для тяжёлых фигур.
e4 e5 f4|Oqlar qora e piyodani markazdan chalg‘itish uchun f piyodani taklif qiladi, lekin shoh himoyasi susayadi.|Белые жертвуют пешку f, чтобы отвлечь пешку e5 от центра. За это приходится платить безопасностью короля.
e4 c5|Qoralar d4 ni qanotdan nazorat qiladi. c piyoda d piyodaga almashsa, rux uchun yarim ochiq c yo‘li paydo bo‘ladi.|Чёрные контролируют d4 с фланга. После размена пешки c на пешку d ладья получит полуоткрытую линию c.
e4 c5 Nf3|Ot markazga chiqadi. d4 dagi almashuvdan keyin oqlar bu katakni ot bilan egallashi mumkin.|Конь развивается к центру. После размена на d4 белые смогут взять ответно конём.
e4 c5 Nf3 d6|d6 piyoda e5 ni nazorat qilib, otning f6 ga chiqishini osonlashtiradi va c8 dagi filga yo‘l ochadi.|Пешка d6 контролирует e5, готовит выход коня на f6 и открывает диагональ слону c8.
e4 c5 Nf3 d6 d4|Oqlar qora donalar rivojlanib ulgurmasidan markazni ochadi va d4 da almashuv taklif qiladi.|Белые предлагают размен на d4 и вскрывают центр до завершения развития чёрных.
e4 c5 Nf3 d6 d4 cxd4|Qoralar qanot piyodasini markaz piyodasiga almashtirdi. Yarim ochiq c yo‘li orqali bosim qilish mumkin.|Чёрные меняют фланговую пешку на центральную. По полуоткрытой линии c можно развить давление.
e4 c5 Nf3 d6 d4 cxd4 Nxd4|Oqlar piyodani qaytarib olib, otni markazga joyladi. Qoralar keyin unga hujum qilib vaqt yutishi mumkin.|Белые отыграли пешку и поставили коня в центр. Чёрные могут выиграть темп нападением на него.
e4 c6|Qoralar d5 ni tayyorlaydi. d5 da almashuv bo‘lsa, c6 piyoda bilan qaytarib olish mumkin.|Чёрные готовят d5. После размена на этом поле можно взять в ответ пешкой c6.
e4 c6 d4 d5|Qoralar e4 ga himoyalangan piyoda bilan hujum qiladi. c8 dagi filning diagonali hali ochiq.|Защищённая пешка d5 атакует e4. Диагональ слона c8 остаётся открытой.
e4 e6|Qoralar d5 yurishini tayyorlaydi, ammo c8 dagi fil vaqtincha piyodalar ortida qoladi.|Чёрные готовят d5, но слон c8 пока остаётся за собственной пешечной цепью.
e4 e6 d4 d5 e5|Oqlar shoh qanotida joy oldi. Qoralar c5 bilan zanjirning asosi — d4 piyodasiga zarba berishi mumkin.|Белые захватывают пространство на королевском фланге. Подрыв c5 ударит по основанию цепи на d4.
d4 d5|Qoralar d5 ni egallaydi, e4 ni nazorat qiladi va c8 dagi filga yo‘l ochadi.|Чёрные занимают d5, контролируют e4 и открывают диагональ слону c8.
d4 d5 c4|Oqlar c piyodani taklif qilib, qora d piyodani markazdan chalg‘itmoqchi.|Белые предлагают пешку c, чтобы отвлечь чёрную пешку d от центра и усилить контроль над e4.
d4 d5 c4 e6|Qoralar d5 ni mustahkamlaydi. Shoh qanotini rivojlantirish oson, ammo c8 dagi filga keyin yo‘l ochish kerak.|Чёрные укрепляют d5 и готовят развитие королевского фланга. Слону c8 ещё предстоит найти выход.
d4 d5 c4 c6|Qoralar d5 ni c piyoda bilan himoya qiladi. e6 yurishidan oldin c8 dagi filni chiqarish mumkin.|Чёрные защищают d5 пешкой c. Слон c8 может выйти за пешечную цепь до хода e6.
d4 d5 c4 dxc4|Qoralar piyodani oldi. Oqlar faol rivojlanib, markazni egallashi va c4 piyodasini qaytarishi mumkin.|Чёрные выиграли пешку ценой влияния на центр. Белые могут занять центр и отыграть c4 развитием фигур.
d4 Nf6|Qora ot e4 ni nazorat qiladi. Qoralar markaziy piyodalar tuzilishini keyin tanlashi mumkin.|Конь контролирует e4. Чёрные пока сохраняют выбор центральной пешечной структуры.
d4 Nf6 c4 g6|Qoralar filni g7 ga chiqarib, uzun diagonal orqali d4 ga bosim qilmoqchi.|Чёрные готовят выход слона на g7, откуда он будет давить на d4 по большой диагонали.
d4 Nf6 c4 e6 Nc3 Bb4|Fil c3 dagi otni shohga bog‘ladi. Qoralar e4 ni nazorat qilib, c3 da almashish bilan tahdid qiladi.|Слон связывает коня c3 с королём. Чёрные борются за e4 и грозят изменить пешечную структуру белых разменом на c3.`;
  const dict = new Map(
    [...(window.familyText || []), ...(window.variationText || [])].map(
      ([en, uz, ru]) => [en, [uz, ru]],
    ),
  );
  for (const line of lines.split("\n")) {
    const [path, uz, ru] = line.split("|");
    dict.set(teachingNotes[path], [uz, ru]);
  }
  const start =
    "Occupy or influence the center, develop your minor pieces, and find a safe square for your king.";
  dict.set(start, [
    "Markazni nazorat qiling, ot va fillarni rivojlantiring, shohni xavfsiz joyga o‘tkazing.",
    "Боритесь за центр, развивайте лёгкие фигуры и обеспечьте безопасность короля.",
  ]);
  dict.set(
    "Finish developing the minor pieces, compare the two pawn centers, and prepare a pawn break that opens a file for a rook. Check the opponent’s forcing replies before committing.",
    [
      "Ot va fillarni rivojlantiring. Ruxga yo‘l ochadigan piyoda yurishini tayyorlang va raqibning javobini hisoblang.",
      "Завершите развитие лёгких фигур. Подготовьте пешечный подрыв, который откроет линию ладье, и проверьте ответы соперника.",
    ],
  );
  dict.set(
    "Before a pawn break, check captures, checks and threats for both sides. A break can open lines toward your own king.",
    [
      "Piyoda yurishidan oldin ikkala tomonning shoh berishlari va olishlarini tekshiring. O‘z shohingizga yo‘l ochilib qolmasin.",
      "Перед подрывом проверьте шахи и взятия обеих сторон. Линии могут открыться и к вашему королю.",
    ],
  );
  window.lessonText = (s, l) =>
    l === "en" ? s : dict.get(s)?.[l === "ru" ? 1 : 0] || s;
  window.localizedCoach = (history, lang) => {
    const text = coach(history);
    if (lang === "en" || dict.has(text)) return window.lessonText(text, lang);
    const ru = lang === "ru",
      m = history.at(-1),
      side = ru
        ? m.color === "w"
          ? "Белые"
          : "Чёрные"
        : m.color === "w"
          ? "Oqlar"
          : "Qoralar";
    if (m.flags.includes("k") || m.flags.includes("q"))
      return ru
        ? side +
            " рокируют. Король уходит из центра, а ладья приближается к центральным линиям."
        : side +
            " rokirovka qildi. Shoh markazdan chiqdi, rux esa markaziy yo‘llarga yaqinlashdi.";
    if (m.san.includes("#"))
      return ru
        ? "Мат. У короля нет защиты от шаха."
        : "Mot. Shoh hujumdan qutula olmaydi.";
    if (m.san.includes("+"))
      return ru
        ? "Шах. Соперник должен защитить короля, прежде чем продолжать развитие."
        : "Shoh! Raqib donalarni rivojlantirishdan oldin shohini himoya qilishi kerak.";
    const attack = /attacks the (\w+) on ([a-h][1-8])/.exec(text);
    const nouns = {
      pawn: ["piyodaga", "пешку"],
      rook: ["ruxga", "ладью"],
      bishop: ["filga", "слона"],
      knight: ["otga", "коня"],
      queen: ["farzinga", "ферзя"],
      king: ["shohga", "короля"],
    };
    if (attack)
      return ru
        ? "С поля " +
            m.to +
            " фигура атакует " +
            nouns[attack[1]][1] +
            " на " +
            attack[2] +
            ". Перед разменом проверьте защиту."
        : m.to +
            " dagi dona " +
            attack[2] +
            " dagi " +
            nouns[attack[1]][0] +
            " hujum qiladi. Almashuvdan oldin himoyani tekshiring.";
    const controls = /pawn now controls (.+?)\./.exec(text);
    if (controls)
      return ru
        ? "Пешка контролирует " +
            controls[1].replace(" and ", " и ") +
            ". Учитывайте эти поля при развитии фигур."
        : "Piyoda " +
            controls[1].replace(" and ", " va ") +
            " kataklarini nazorat qiladi. Raqib donalari bu kataklardan ehtiyot bo‘lishi kerak.";
    if (m.promotion)
      return ru
        ? "Пешка превратилась. Оцените новые угрозы."
        : "Piyoda boshqa donaga aylandi. Yangi tahdidlarni tekshiring.";
    if (text.includes("minor piece"))
      return ru
        ? "Лёгкая фигура выходит с начальной позиции и вступает в борьбу за центр."
        : "Yengil dona boshlang‘ich katagidan chiqib, markaz uchun kurashga qo‘shildi.";
    if (m.piece === "n")
      return ru
        ? "Ищите пешку, которая поддержит коня на " +
            m.to +
            ". Может ли соперник прогнать его пешкой?"
        : m.to +
            " dagi otni himoya qiladigan piyodani toping. Raqib uni piyoda bilan hayday oladimi?";
    if (m.piece === "b")
      return ru
        ? "Проследите диагонали слона с " +
            m.to +
            ". Какой пешечный подрыв откроет ему дорогу?"
        : m.to +
            " dagi filning diagonallarini tekshiring. Qaysi piyoda yurishi unga yo‘l ochadi?";
    if (m.piece === "r")
      return ru
        ? "Найдите поле вторжения по линии " +
            m.to[0] +
            " или пешечный подрыв, который откроет её для ладьи."
        : m.to[0] +
            " yo‘lida rux kirishi mumkin bo‘lgan katakni yoki yo‘lni ochadigan piyoda yurishini toping.";
    return ru
      ? "После хода " +
          m.san +
          " проверьте, какие линии открылись на " +
          m.from +
          " и что фигура контролирует с " +
          m.to +
          "."
      : m.san +
          " dan keyin " +
          m.from +
          " orqali qaysi yo‘llar ochildi? Dona " +
          m.to +
          " dan qaysi kataklarni nazorat qiladi?";
  };
})();
