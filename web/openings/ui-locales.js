/* The source UI is English. Each row contains English, Uzbek (Latin), and Russian. */
(() => {
  "use strict";
  const labels = new Map();
  const rows = `
Opening Explorer|Debyut tadqiqotchisi|Исследователь дебютов
Guided practice|Yo‘naltirilgan mashq|Тренировка с подсказками
Board, coach and sound settings|Taxta, murabbiy va ovoz sozlamalari|Настройки доски, тренера и звука
Trie, hash tables and a linked stack in C++ (WebAssembly)|C++ dagi trie, xesh-jadvallar va bog‘langan stek (WebAssembly)|Trie, хеш-таблицы и связный стек на C++ (WebAssembly)
Your opening progress was added to your account.|Debyut natijalaringiz hisobingizga qo‘shildi.|Ваш прогресс по дебютам добавлен в аккаунт.
Your account progress could not be loaded.|Hisobingizdagi natijalarni yuklab bo‘lmadi.|Не удалось загрузить прогресс аккаунта.
This change could not be saved to your account.|Bu o‘zgarishni hisobingizga saqlab bo‘lmadi.|Не удалось сохранить изменение в аккаунте.
The login details did not match an account.|Kiritilgan ma’lumotlarga mos hisob topilmadi.|Данные для входа не совпадают ни с одним аккаунтом.
Use a username between 2 and 50 characters.|2 dan 50 tagacha belgidan iborat foydalanuvchi nomini kiriting.|Имя пользователя должно содержать от 2 до 50 символов.
Enter a valid email address.|To‘g‘ri elektron pochta manzilini kiriting.|Введите действительный адрес эл. почты.
Use a password between 8 and 128 characters.|8 dan 128 tagacha belgidan iborat parol kiriting.|Пароль должен содержать от 8 до 128 символов.
That username or email is already registered.|Bu foydalanuvchi nomi yoki pochta allaqachon ro‘yxatdan o‘tgan.|Это имя пользователя или адрес уже зарегистрированы.
Back|Orqaga|Назад
Analysis|Tahlil|Анализ
Game analysis|Partiya tahlili|Анализ партии
Engine lines|Dvigatel variantlari|Варианты движка
Number of engine lines|Dvigatel variantlari soni|Количество вариантов движка
Game moves|Partiya yurishlari|Ходы партии
Import PGN|PGN kiritish|Импорт PGN
Write or paste one game…|Bitta partiyani yozing yoki joylashtiring…|Введите или вставьте одну партию…
Load game|Partiyani yuklash|Загрузить партию
New analysis|Yangi tahlil|Новый анализ
Variations|Variantlar|Варианты
Play either side or import a game.|Ikkala tomon uchun yuring yoki partiyani yuklang.|Играйте за обе стороны или загрузите партию.
Invalid PGN. Check the moves and try again.|PGN xato. Yurishlarni tekshirib, qayta urining.|Ошибка PGN. Проверьте ходы и повторите попытку.
Game loaded|Partiya yuklandi|Партия загружена
Engine off|Dvigatel o‘chirilgan|Движок выключен
Stalemate|Pat|Пат
Play first move|Birinchi yurishni bajarish|Сыграть первый ход
No engine line available|Dvigatel varianti mavjud emas|Нет доступного варианта движка
Home|Bosh sahifa|Главная
Find the next move in this line.|Bu variantdagi keyingi yurishni toping.|Найдите следующий ход в этом варианте.
Classic|Klassik|Классика
Fantasy|Fantaziya|Фэнтези
Spatial|Fazoviy|Объёмные
Celtic|Keltcha|Кельтские
Amsterdam Attack|Amsterdam hujumi|Амстердамская атака
Creepy Crawly Formation|Sudraluvchi tuzilma|Построение «Ползучее»
Formation|Tuzilma|Построение
Global Opening|Global debyut|Глобальное начало
Lasker Simul Special|Laskerning seans debyuti|Сеансный дебют Ласкера
Sodium Attack|Natriy hujumi|Натриевая атака
Valencia Opening|Valensiya debyuti|Валенсийское начало
Colle System|Kolle tizimi|Система Колле
Zukertort Defense|Sukertort himoyasi|Защита Цукерторта
English Orangutan|Ingliz orangutani|Английский орангутанг
Australian Defense|Avstraliya himoyasi|Австралийская защита
Montevideo Defense|Montevideo himoyasi|Защита Монтевидео
Pterodactyl Defense|Pterodaktil himoyasi|Защита «Птеродактиль»
Zaire Defense|Zair himoyasi|Заирская защита
Robatsch Defense|Robach himoyasi|Защита Робача
Wade Defense|Ueyd himoyasi|Защита Уэйда
Basque Opening|Bask debyuti|Баскское начало
Canard Opening|Kanard debyuti|Начало «Канар»
Döry Defense|Dyori himoyasi|Защита Дёри
Marienbad System|Marienbad tizimi|Мариенбадская система
Pseudo Queen's Indian Defense|Soxta yangi hind himoyasi|Псевдоновоиндийская защита
Mexican Defense|Meksika himoyasi|Мексиканская защита
Queen's Indian Accelerated|Tezlashtirilgan yangi hind himoyasi|Ускоренная новоиндийская защита
Vulture Defense|Tasqara himoyasi|Защита «Стервятник»
Benko Gambit Declined|Rad etilgan Benko gambiti|Отказанный волжский гамбит
Carr Defense|Karr himoyasi|Защита Карра
Fried Fox Defense|Frayd-Foks himoyasi|Защита «Жареная лиса»
Lemming Defense|Lemming himoyasi|Защита «Лемминг»
Bongcloud Attack|Bongklaud hujumi|Атака Бонгклауд
Danish Gambit Declined|Rad etilgan Daniya gambiti|Отказанный северный гамбит
Vienna Gambit, with Max Lange Defense|Vena gambiti, Maks Lange himoyasi bilan|Венский гамбит с защитой Макса Ланге
Dresden Opening|Drezden debyuti|Дрезденское начало
Irish Gambit|Irland gambiti|Ирландский гамбит
Blackmar-Diemer Gambit Declined|Rad etilgan Blekmar–Dimer gambiti|Отказанный гамбит Блэкмара — Димера
Richter-Veresov Attack|Rixter–Veresov hujumi|Дебют Рихтера — Вересова
Rubinstein Opening|Rubinshteyn debyuti|Дебют Рубинштейна
Semi-Slav Defense Accepted|Qabul qilingan yarim slavyan himoyasi|Принятая полуславянская защита
Neo-Grünfeld Defense|Yangi Gryunfeld himoyasi|Неогрюнфельдская защита
Catalan Opening|Katalon debyuti|Каталонское начало
Blumenfeld Countergambit|Blyumenfeld qarshi gambiti|Контргамбит Блюменфельда
Blumenfeld Countergambit Accepted|Qabul qilingan Blyumenfeld qarshi gambiti|Принятый контргамбит Блюменфельда
Queen's Pawn, Mengarini Attack|Farzin piyodasi debyuti, Mengarini hujumi|Дебют ферзевой пешки, атака Менгарини
Normal Variation|Odatiy variant|Обычный вариант
Modern Variations|Zamonaviy variantlar|Современные варианты
Old Sicilian|Eski Sitsiliya varianti|Старый сицилианский вариант
Two Knights Defense|Ikki ot himoyasi|Защита двух коней
Mieses-Kotrč Variation|Mizes–Kotrch varianti|Вариант Мизеса — Котрча
Knight Variation|Ot varianti|Вариант коня
Giuoco Piano|Sokin o‘yin|Тихая игра
Zukertort Variation|Sukertort varianti|Вариант Цукерторта
Morphy Defense|Morfi himoyasi|Защита Морфи
Bowdler Attack|Boudler hujumi|Атака Боудлера
King's English Variation|Shoh qanoti ingliz varianti|Королевский английский вариант
Accelerated London System|Tezlashtirilgan London tizimi|Ускоренная лондонская система
Berlin Defense|Berlin himoyasi|Берлинская защита
Open|Ochiq variant|Открытый вариант
West Indian Defense|G‘arbiy hind himoyasi|Западноиндийская защита
Wayward Queen Attack|Farzinning erta hujumi|Ранний выход ферзя
French Variation|Fransuz varianti|Французский вариант
Advance Variation|Piyodani oldinga surish varianti|Вариант продвижения
Closed|Yopiq variant|Закрытый вариант
Queen's Knight Variation|Farzin oti varianti|Вариант ферзевого коня
Najdorf Variation|Naydorf varianti|Вариант Найдорфа
Steinitz Defense|Steynits himoyasi|Защита Стейница
Anti-Fried Liver Defense|Fegatello hujumiga qarshi himoya|Защита против атаки Фегателло
Reversed Sicilian|Ranglar almashgan Sitsiliya himoyasi|Сицилианская защита с переменой цвета
Knight Attack|Ot hujumi|Атака конём
Leonardis Variation|Leonardis varianti|Вариант Леонардиса
Marshall Defense|Marshall himoyasi|Защита Маршалла
Three Knights Game|Uch ot o‘yini|Партия трёх коней
Paulsen Variation|Paulsen varianti|Вариант Паульсена
Modern Variation|Zamonaviy variant|Современный вариант
Exchange Variation|Almashuv varianti|Разменный вариант
Old Variation|Eski variant|Старый вариант
Modern Bishop's Opening|Zamonaviy fil debyuti|Современный дебют слона
Normal Defense|Odatiy himoya|Обычная защита
Alapin Variation|Alapin varianti|Вариант Алапина
King's Knight's Gambit|Shoh oti gambiti|Гамбит королевского коня
Classical Variation|Klassik variant|Классический вариант
Old Benoni|Eski Benoni|Старый Бенони
Declined Variation|Rad etilgan variant|Отказанный вариант
Paulsen Attack|Paulsen hujumi|Атака Паульсена
Steinitz Attack|Steynits hujumi|Атака Стейница
Queen's Gambit Invitation|Farzin gambitiga taklif|Приглашение к ферзевому гамбиту
Dutch Variation|Golland varianti|Голландский вариант
Italian Variation|Italyancha variant|Итальянский вариант
Modern Line|Zamonaviy davom|Современное продолжение
Giuoco Pianissimo|Juda sokin o‘yin|Тишайшая игра
Black Mustang Defense|Qora mustang himoyasi|Защита «Чёрный мустанг»
Dragon Variation|Ajdarho varianti|Вариант дракона
Tarrasch Variation|Tarrash varianti|Вариант Тарраша
Falkbeer Variation|Falkber varianti|Вариант Фалькбеера
Caro Variation|Karo varianti|Вариант Каро
Boi Variation|Boi varianti|Вариант Бои
Saduleto Variation|Saduleto varianti|Вариант Садулето
Scotch Gambit|Shotland gambiti|Шотландский гамбит
Winawer Variation|Vinaver varianti|Вариант Винавера
Damiano Variation|Damiano varianti|Вариант Дамиано
Reversed Rat|Ranglar almashgan Rat himoyasi|Защита «Крыса» с переменой цвета
Queen's Knight Defense|Farzin oti himoyasi|Защита ферзевого коня
Cozio Defense|Kotsio himoyasi|Защита Коцио
Spanish Variation|Ispancha variant|Испанский вариант
Hillbilly Attack|Hillbilli hujumi|Атака Хиллбилли
Reversed Nimzowitsch|Ranglar almashgan Nimsovich himoyasi|Дебют Нимцовича с переменой цвета
Accelerated Dragon|Tezlashtirilgan ajdarho|Ускоренный дракон
Kennedy Variation|Kennedi varianti|Вариант Кеннеди
Albin Countergambit|Albin qarshi gambiti|Контргамбит Альбина
Scandinavian Variation|Skandinaviya varianti|Скандинавский вариант
Evans Gambit|Evans gambiti|Гамбит Эванса
Jaenisch Counterattack|Yanish qarshi hujumi|Контратака Яниша
Chigorin Defense|Chigorin himoyasi|Защита Чигорина
Paulsen Attack Variation|Paulsen hujumi varianti|Вариант атаки Паульсена
Benoni Gambit Accepted|Qabul qilingan Benoni gambiti|Принятый гамбит Бенони
Three Knights Variation|Uch ot varianti|Вариант трёх коней
Max Lange Defense|Maks Lange himoyasi|Защита Макса Ланге
Schallopp Defense|Shallop himoyasi|Защита Шаллопа
Short Variation|Short varianti|Вариант Шорта
Panov Attack|Panov hujumi|Атака Панова
Rare Defenses|Kam uchraydigan himoyalar|Редкие защиты
Symmetrical Defense|Simmetrik himoya|Симметричная защита
Two Knights Attack|Ikki ot hujumi|Атака двух коней
Falkbeer Countergambit|Falkber qarshi gambiti|Контргамбит Фалькбеера
Paulsen Countergambit|Paulsen qarshi gambiti|Контргамбит Паульсена
Sämisch Variation|Zemish varianti|Вариант Земиша
Nimzowitsch Variation|Nimsovich varianti|Вариант Нимцовича
Fianchetto Variation|Fianketto varianti|Вариант фианкетто
Standard Line|Odatiy davom|Стандартное продолжение
Rubinstein System|Rubinshteyn tizimi|Система Рубинштейна
Balogh Defense|Balog himoyasi|Защита Балога
Copenhagen Defense|Kopengagen himoyasi|Копенгагенская защита
Symmetrical Variation|Simmetrik variant|Симметричный вариант
Falkbeer Countergambit Accepted|Qabul qilingan Falkber qarshi gambiti|Принятый контргамбит Фалькбеера
Austrian Attack|Avstriya hujumi|Австрийская атака
Traditional Line|An’anaviy davom|Традиционное продолжение
Antal Defense|Antal himoyasi|Защита Антала
Accelerated Move Order|Tezlashtirilgan yurishlar tartibi|Ускоренный порядок ходов
From's Gambit|From gambiti|Гамбит Фрома
Botvinnik-Carls Defense|Botvinnik–Karls himoyasi|Защита Ботвинника — Карльса
Konstantinopolsky|Konstantinopolskiy varianti|Вариант Константинопольского
Harmonist|Garmonist varianti|Вариант «Гармонист»
Classical Defense|Klassik himoya|Классическая защита
Standard Defense|Standart himoya|Стандартная защита
Réti Accepted|Qabul qilingan Reti gambiti|Принятый гамбит Рети
Napoleon Attack|Napoleon hujumi|Атака Наполеона
Reversed Alekhine|Ranglar almashgan Alyoxin himoyasi|Защита Алехина с переменой цвета
Reversed French|Ranglar almashgan fransuz himoyasi|Французская защита с переменой цвета
Fully Accepted Variation|To‘liq qabul qilingan variant|Полностью принятый вариант
Ryder Gambit|Rayder gambiti|Гамбит Райдера
Zeller Defense|Zeller himoyasi|Защита Целлера
Main Line|Asosiy davom|Главное продолжение
Grob Gambit|Grob gambiti|Гамбит Гроба
Fianchetto Defense|Fianketto himoyasi|Защита фианкетто
Hartlaub-Charlick Gambit|Hartlaub–Charlik gambiti|Гамбит Хартлауба — Чарлика
Mlotkowski Variation|Mlotkovskiy varianti|Вариант Млотковского
Guatemala Defense|Gvatemala himoyasi|Гватемальская защита
Two Knights Variation|Ikki ot varianti|Вариант двух коней
Big Center Variation|Katta markaz varianti|Вариант с большим центром
Sicilian Variation|Sitsiliya varianti|Сицилианский вариант
Bugayev Attack|Bugayev hujumi|Атака Бугаева
Czech Defense|Chex himoyasi|Чешская защита
Marshall Attack|Marshall hujumi|Атака Маршалла
Crab Variation|Qisqichbaqa varianti|Вариант «Краб»
Hammerschlag|Bolg‘a zarbasi|Удар молота
Blackmar Gambit|Blekmar gambiti|Гамбит Блэкмара
Cannstatter Variation|Kannstatt varianti|Каннштаттский вариант
Ukrainian Variation|Ukraina varianti|Украинский вариант
Marshall Gambit|Marshall gambiti|Гамбит Маршалла
Meadow Hay Trap|Yaylov tuzog‘i|Ловушка «Луговое сено»
Pietrowsky Defense|Petrovskiy himoyasi|Защита Петровского
Wade-Smyslov Variation|Ueyd–Smislov varianti|Вариант Уэйда — Смыслова
Borg Gambit|Borg gambiti|Гамбит Борга
Maróczy Gambit|Marotsi gambiti|Гамбит Мароци
Fritz Gambit|Frits gambiti|Гамбит Фрица
Keres Defense|Keres himoyasi|Защита Кереса
Transpositional Variation|Yurishlar tartibi almashgan variant|Вариант с перестановкой ходов
Bilguer Variation|Bilger varianti|Вариант Бильгера
Mason Countergambit|Meyson qarshi gambiti|Контргамбит Мэзона
Winawer Defense|Vinaver himoyasi|Защита Винавера
Zaitsev System|Zaytsev tizimi|Система Зайцева
Picklepuss Defense|Piklpuss himoyasi|Защита Пиклпусс
Beginner's Trap|Yangi o‘rganuvchilar tuzog‘i|Ловушка для начинающих
Anti-Philidor|Anti-Filidor|Анти-Филидор
Lion's Jaw|Arslon jag‘i|Львиная пасть
Lithuanian Variation|Litva varianti|Литовский вариант
Czech Variation|Chex varianti|Чешский вариант
with Nc3|Nc3 bilan|с Nc3
Smith Gambit|Smit gambiti|Гамбит Смита
Portuguese Gambit|Portugal gambiti|Португальский гамбит
Zilbermints Gambit|Zilbermints gambiti|Гамбит Зильберминца
Robot|Robot|Робот
Owl|Boyqush|Сова
Fox|Tulki|Лиса
Cat|Mushuk|Кот
Panda|Panda|Панда
Penguin|Pingvin|Пингвин
Current opening|Joriy debyut|Текущий дебют
Quick start|Tez boshlash|Быстрый старт
Saved|Saqlangan|Сохранённые
Get started|Boshlash|Начать
Hear a preview|Ovozni tinglash|Послушать пример
Coach voice|Murabbiy ovozi|Голос тренера
Game over|O‘yin tugadi|Партия окончена
New board|Yangi taxta|Новая доска
Resign this game?|Bu partiyada taslim bo‘lasizmi?|Сдаться в этой партии?
White resigned|Oqlar taslim bo‘ldi|Белые сдались
Black resigned|Qoralar taslim bo‘ldi|Чёрные сдались
King's Pawn Game|Shoh piyodasi debyuti|Дебют королевской пешки
Queen's Pawn Game|Farzin piyodasi debyuti|Дебют ферзевой пешки
King's Knight Opening|Shoh oti debyuti|Дебют королевского коня
Sicilian Defense|Sitsiliya himoyasi|Сицилианская защита
French Defense|Fransuz himoyasi|Французская защита
Indian Defense|Hind himoyasi|Индийская защита
Queen's Gambit|Farzin gambiti|Ферзевый гамбит
Italian Game|Italyancha partiya|Итальянская партия
Ruy Lopez|Ispancha partiya (Ruy Lopes)|Испанская партия
Scandinavian Defense|Skandinaviya himoyasi|Скандинавская защита
English Opening|Ingliz debyuti|Английское начало
Zukertort Opening|Sukertort debyuti|Дебют Цукерторта
Philidor Defense|Filidor himoyasi|Защита Филидора
Caro-Kann Defense|Karo–Kann himoyasi|Защита Каро — Канн
Bishop's Opening|Fil debyuti|Дебют слона
Horwitz Defense|Gorvits himoyasi|Защита Горвица
Scotch Game|Shotlandcha partiya|Шотландская партия
Van't Kruijs Opening|Van Kruys debyuti|Дебют ван Круйса
Petrov's Defense|Petrov himoyasi|Русская партия
Pirc Defense|Pirts himoyasi|Защита Пирца — Уфимцева
Center Game|Markaziy debyut|Центральный дебют
Queen's Gambit Declined|Rad etilgan farzin gambiti|Отказанный ферзевый гамбит
Queen's Gambit Accepted|Qabul qilingan farzin gambiti|Принятый ферзевый гамбит
Three Knights Opening|Uch ot debyuti|Дебют трёх коней
Slav Defense|Slavyan himoyasi|Славянская защита
King's Gambit|Shoh gambiti|Королевский гамбит
Nimzowitsch Defense|Nimsovich himoyasi|Дебют Нимцовича
Alekhine Defense|Alyoxin himoyasi|Защита Алехина
Center Game Accepted|Qabul qilingan markaziy debyut|Принятый центральный дебют
Hungarian Opening|Venger debyuti|Венгерское начало
Nimzo-Larsen Attack|Nimsovich–Larsen hujumi|Дебют Нимцовича — Ларсена
Modern Defense|Zamonaviy himoya|Современная защита
King's Indian Defense|Eski hind himoyasi|Староиндийская защита
Owen Defense|Ouen himoyasi|Защита Оуэна
Bird Opening|Byord debyuti|Дебют Бёрда
Four Knights Game|To‘rt ot debyuti|Дебют четырёх коней
Mieses Opening|Mizes debyuti|Дебют Мизеса
Vienna Game|Vena partiyasi|Венская партия
King's Gambit Accepted|Qabul qilingan shoh gambiti|Принятый королевский гамбит
Dutch Defense|Golland himoyasi|Голландская защита
Van Geet Opening|Van Get debyuti|Дебют ван Гета
Englund Gambit|Englund gambiti|Гамбит Энглунда
Polish Opening|Polsha debyuti|Польское начало
Benoni Defense|Benoni himoyasi|Защита Бенони
Nimzo-Indian Defense|Nimsovichning hind himoyasi|Защита Нимцовича
Danish Gambit|Daniya gambiti|Северный гамбит
Elephant Gambit|Fil gambiti|Слоновый гамбит
East Indian Defense|Sharqiy hind himoyasi|Восточноиндийская защита
Danish Gambit Accepted|Qabul qilingan Daniya gambiti|Принятый северный гамбит
Ponziani Opening|Ponsiani debyuti|Дебют Понциани
Mikenas Defense|Mikenas himoyasi|Защита Микенаса
Saragossa Opening|Saragosa debyuti|Сарагосское начало
Blackmar-Diemer Gambit|Blekmar–Dimer gambiti|Гамбит Блэкмара — Димера
English Defense|Ingliz himoyasi|Английская защита
Grünfeld Defense|Gryunfeld himoyasi|Защита Грюнфельда
King's Gambit Declined|Rad etilgan shoh gambiti|Отказанный королевский гамбит
Grob Opening|Grob debyuti|Дебют Гроба
King's Indian Attack|Eski hind hujumi|Староиндийское начало
St. George Defense|Avliyo Georgiy himoyasi|Защита Святого Георгия
Réti Opening|Reti debyuti|Дебют Рети
Old Indian Defense|Qadimgi hind himoyasi|Древнеиндийская защита
Queen's Indian Defense|Yangi hind himoyasi|Новоиндийская защита
Trompowsky Attack|Trompovskiy hujumi|Атака Тромповского
Kádas Opening|Kadash debyuti|Дебют Кадаша
Ware Opening|Uer debyuti|Дебют Уэра
Latvian Gambit|Latviya gambiti|Латышский гамбит
Anderssen's Opening|Andersen debyuti|Дебют Андерсена
Barnes Opening|Barns debyuti|Дебют Барнса
Portuguese Opening|Portugal debyuti|Португальское начало
Rapport-Jobava System|Rapport–Jobava tizimi|Система Раппорта — Джобавы
Barnes Defense|Barns himoyasi|Защита Барнса
Benko Gambit|Benko gambiti|Волжский гамбит
Goldsmith Defense|Goldsmit himoyasi|Защита Голдсмита
Polish Opening, with d5|Polsha debyuti, d5 bilan|Польское начало с d5
Clemenz Opening|Klemens debyuti|Дебют Клеменца
Polish Defense|Polsha himoyasi|Польская защита
Amar Opening|Amar debyuti|Дебют Амара
Paleface Attack|Palefeys hujumi|Атака Палефейс
Duras Gambit|Duras gambiti|Гамбит Дураса
London System|London tizimi|Лондонская система
Rat Defense|Rat himoyasi|Защита «Крыса»
Tarrasch Defense|Tarrash himoyasi|Защита Тарраша
Ware Defense|Uer himoyasi|Защита Уэра
Yusupov-Rubinstein System|Yusupov–Rubinshteyn tizimi|Система Юсупова — Рубинштейна
Blackmar-Diemer Gambit Accepted|Qabul qilingan Blekmar–Dimer gambiti|Принятый гамбит Блэкмара — Димера
Borg Defense|Borg himoyasi|Защита Борга
Gunderam Defense|Gunderam himoyasi|Защита Гундерама
Semi-Slav Defense|Yarim slavyan himoyasi|Полуславянская защита
Benko Gambit Accepted|Qabul qilingan Benko gambiti|Принятый волжский гамбит
Latvian Gambit Accepted|Qabul qilingan Latviya gambiti|Принятый латышский гамбит
Englund Gambit Declined|Rad etilgan Englund gambiti|Отказанный гамбит Энглунда
Rapport-Jobava System, with e6|Rapport–Jobava tizimi, e6 bilan|Система Раппорта — Джобавы с e6
Slav Indian|Slavyan-hind debyuti|Славяно-индийское начало
Torre Attack|Torre hujumi|Атака Торре
Amazon Attack|Amazonka hujumi|Атака Амазонки
Hippopotamus Defense|Begemot himoyasi|Защита «Бегемот»
Kangaroo Defense|Kenguru himoyasi|Защита «Кенгуру»
King's Pawn Opening|Shoh piyodasi boshlanishi|Начало королевской пешки
Lion Defense|Arslon himoyasi|Защита «Лев»
Bogo-Indian Defense|Bogolyubovning hind himoyasi|Защита Боголюбова
Opening Explorer home|OE bosh sahifasi|Главная страница OE
Main navigation|Asosiy menyu|Главное меню
Explorer|Debyutlar|Обзор
Explore|O‘rganish|Изучение
Play|O‘ynash|Играть
Library|Kutubxona|Библиотека
Progress|Natijalar|Результаты
Practice|Mashq|Тренировка
Explore openings|Debyutlarni o‘rganish|Изучить дебюты
Explore a position|Vaziyatni o‘rganish|Изучить позицию
Guided practice|Murabbiy bilan mashq|Тренировка с тренером
Study board|Tahlil taxtasi|Доска для анализа
Analysis board|Tahlil taxtasi|Доска для анализа
Choose an opening|Debyut tanlash|Выбрать дебют
Select an opening|Debyutni tanlang|Выберите дебют
Pick an opening|Debyut tanlash|Выбрать дебют
Begin practice|Mashqni boshlash|Начать тренировку
Start practice|Mashqni boshlash|Начать тренировку
Continue practice|Mashqni davom ettirish|Продолжить тренировку
Finish practice|Mashqni yakunlash|Завершить тренировку
Train an opening|Debyutni mashq qilish|Отработать дебют
Your repertoire|Repertuaringiz|Ваш репертуар
New session|Yangi mashg‘ulot|Новое занятие
Open board|Taxtani ochish|Открыть доску
Back to home|Bosh sahifaga|На главную
Open library|Kutubxonani ochish|Открыть библиотеку
Free exploration|Erkin tahlil|Свободный анализ
My progress|Natijalarim|Мои результаты
Quit this lesson?|Darsni yakunlaysizmi?|Завершить урок?
End lesson|Darsni yakunlash|Завершить урок
Cancel|Bekor qilish|Отмена
Settings|Sozlamalar|Настройки
Appearance|Ko‘rinish|Оформление
Sound|Ovoz|Звук
Coach|Murabbiy|Тренер
Board|Taxta|Доска
Pieces|Donalar|Фигуры
Language|Til|Язык
Light|Yorug‘|Светлая
Dark|Qorong‘i|Тёмная
Light mode|Yorug‘ rejim|Светлая тема
Dark mode|Qorong‘i rejim|Тёмная тема
Switch to light mode|Yorug‘ rejimga o‘tish|Включить светлую тему
Switch to dark mode|Qorong‘i rejimga o‘tish|Включить тёмную тему
Move sounds|Yurish ovozlari|Звуки ходов
Volume|Ovoz balandligi|Громкость
Voice|Ovozli sharh|Голос
Read aloud|Ovoz chiqarib o‘qish|Прочитать вслух
Speak automatically|Avtomatik o‘qish|Озвучивать автоматически
Listen|Tinglash|Послушать
Stop|To‘xtatish|Остановить
End practice|Mashqni yakunlash|Завершить тренировку
Resign|Taslim bo‘lish|Сдаться
Resume|Davom ettirish|Продолжить
Board theme|Taxta rangi|Тема доски
Piece set|Donalar uslubi|Комплект фигур
Coach avatar|Murabbiy avatari|Аватар тренера
System voice|Qurilma ovozi|Системный голос
Choose your coach|Murabbiyni tanlang|Выберите тренера
Sound preview|Ovozni sinash|Проверить звук
Checkmate|Mot|Мат
Resignation|Taslim bo‘lish|Сдача партии
Settings saved|Sozlamalar saqlandi|Настройки сохранены
Board & pieces|Taxta va donalar|Доска и фигуры
Audio|Ovoz|Звук
Board sounds|Taxta ovozlari|Звуки доски
Move|Yurish|Ход
Capture|Dona olish|Взятие
Check|Shoh|Шах
Sound on|Ovoz yoqilgan|Звук включён
Sound off|Ovoz o‘chirilgan|Звук выключен
Voice unavailable in this language|Qurilmada bu til uchun ovoz yo‘q|На устройстве нет голоса для этого языка
More|Yana|Ещё
Forest|O‘rmon|Лес
Walnut|Yong‘oq|Орех
Ocean|Okean|Океан
Slate|Tosh|Сланец
Plum|Olxo‘ri|Слива
Sand|Qum|Песок
Sources|Manbalar|Источники
Close|Yopish|Закрыть
Overview|Sharh|Обзор
Moves|Yurishlar|Ходы
Strategy|Strategiya|Стратегия
Opening library|Debyutlar kutubxonasi|Библиотека дебютов
Starting position|Boshlang‘ich vaziyat|Начальная позиция
Open position|Ochiq vaziyat|Открытая позиция
Previous move|Oldingi yurish|Предыдущий ход
Next move|Keyingi yurish|Следующий ход
Latest move|Oxirgi yurish|Последний ход
Flip board|Taxtani aylantirish|Перевернуть доску
Interactive chessboard|Interaktiv shaxmat taxtasi|Интерактивная шахматная доска
Stockfish evaluation|Stockfish bahosi|Оценка Stockfish
Analyzing…|Tahlil qilinmoqda…|Идёт анализ…
Engine offline|Tahlil tizimi ishlamayapti|Движок недоступен
Unavailable|Mavjud emas|Недоступно
Draw|Durang|Ничья
White|Oqlar|Белые
Black|Qoralar|Чёрные
Study sections|Tahlil bo‘limlari|Разделы анализа
Remove saved opening|Saqlanganlardan olib tashlash|Удалить из сохранённых
Save opening|Debyutni saqlash|Сохранить дебют
Opening family|Debyutlar guruhi|Семейство дебютов
Last recognized|Oxirgi aniqlangan debyut|Последний распознанный дебют
The idea|Asosiy g‘oya|Основная идея
Book continuations|Nazariy davomlar|Теоретические продолжения
Moves played|O‘ynalgan yurishlar|Сыгранные ходы
Move insight|Yurish izohi|Смысл хода
Middlegame plan|O‘yin o‘rtasidagi reja|План на миттельшпиль
Watch for|Nimaga e’tibor berish kerak|На что обратить внимание
In the game sample|Partiyalar namunasida|По выборке партий
Practice this opening|Bu debyutni mashq qilish|Отработать этот дебют
Train as|Tomonni tanlang|Играть за
Lesson complete|Dars yakunlandi|Урок завершён
Into the middlegame|O‘yin o‘rtasiga o‘tish|Переход в миттельшпиль
Choose a lesson|Dars tanlash|Выбрать урок
Repeat|Takrorlash|Повторить
Opponent’s reply|Raqibning javobi|Ответ соперника
Opponent’s move|Raqibning yurishi|Ход соперника
Your move|Sizning yurishingiz|Ваш ход
Last move|Oxirgi yurish|Последний ход
Show hint|Maslahat olish|Подсказка
Restart lesson|Darsni qayta boshlash|Начать урок заново
Lesson plan|Dars rejasi|План урока
Promote your pawn|Piyodani qaysi donaga almashtirasiz?|В какую фигуру превратить пешку?
Queen|Farzin|Ферзь
Rook|Rux|Ладья
Knight|Ot|Конь
Bishop|Fil|Слон
Find a position by name, ECO code, or move sequence.|Vaziyatni nomi, ECO kodi yoki yurishlari bo‘yicha qidiring.|Ищите позицию по названию, коду ECO или ходам.
Search openings or moves|Debyut yoki yurishni qidiring|Поиск по дебютам и ходам
Search openings|Debyut qidirish|Поиск дебютов
Opening collection|Debyutlar to‘plami|Коллекция дебютов
Practice collection|Mashq debyutlari|Дебюты для тренировки
Guided teaching lines|Murabbiy bilan o‘rganiladigan variantlar|Учебные варианты
All opening lines|Barcha variantlar|Все варианты
Saved openings|Saqlangan debyutlar|Сохранённые дебюты
No matching openings.|Debyut topilmadi.|Дебюты не найдены.
Show more openings|Ko‘proq debyut ko‘rsatish|Показать ещё дебюты
Your training record is saved in this browser.|Natijalaringiz shu brauzerda saqlanadi.|Результаты сохраняются в этом браузере.
Total XP|Jami XP|Всего XP
Current level|Hozirgi daraja|Текущий уровень
Lines & sides learned|O‘zlashtirilgan variant va tomonlar|Освоенные варианты с учётом цвета
Completed practice|Yakunlangan mashqlar|Завершённые тренировки
Your first lesson awaits|Birinchi darsni boshlang|Начните первый урок
Finish a line to earn 10 XP, or 20 XP for an unaided run.|Variantni yakunlasangiz 10 XP, yordamsiz va xatosiz o‘ynasangiz 20 XP olasiz.|Пройдите вариант и получите 10 XP. Без ошибок и подсказок — 20 XP.
Featured openings|Tanlangan debyutlar|Избранные дебюты
Browse library|Kutubxonaga o‘tish|В библиотеку
Project & sources|Loyiha va manbalar|Проект и источники
About Opening Explorer|Opening Explorer haqida|Об Opening Explorer
Opening dataset|Debyutlar bazasi|База дебютов
Stockfish credits|Stockfish mualliflari|Авторы Stockfish
Project credits|Loyiha manbalari|Авторы и источники
DSA report|DSA hisoboti|Отчёт по алгоритмам
Find the next move in this line. Drag a piece or select its starting and ending squares.|Keyingi yurishni toping. Donani suring yoki ikkala katakni ketma-ket tanlang.|Найдите следующий ход. Перетащите фигуру или нажмите сначала на неё, затем на поле.
Follow the opponent’s move and consider what it changes.|Raqibning yurishini kuzating. Vaziyat qanday o‘zgardi?|Посмотрите на ход соперника. Что изменилось?
You recalled every move unaided.|Barcha yurishlarni yordamsiz topdingiz.|Вы нашли все ходы без подсказок.
You finished the line. An unaided run earns full credit.|Variantni yakunladingiz. To‘liq ball uchun yordamsiz va xatosiz o‘ynang.|Вариант пройден. Для полного балла сыграйте без ошибок и подсказок.
Full credit already earned.|Bu variant uchun to‘liq ballni olgansiz.|Максимальный балл уже получен.
This lesson could not advance.|Darsni davom ettirib bo‘lmadi.|Не удалось перейти к следующему ходу.
That move is illegal in this position.|Bu vaziyatda bunday yurish mumkin emas.|В этой позиции такой ход невозможен.
Opening removed from saved list.|Debyut saqlanganlar ro‘yxatidan olindi.|Дебют удалён из сохранённых.
Opening saved to your library.|Debyut kutubxonangizga saqlandi.|Дебют сохранён в библиотеке.
Browser storage is unavailable. Progress lasts for this session.|Brauzer xotirasi ishlamayapti. Natijalar faqat shu mashg‘ulotda saqlanadi.|Хранилище браузера недоступно. Результаты сохранятся только до конца сеанса.
Full index unavailable. The practice collection is available.|To‘liq baza ochilmadi. Mashq debyutlari mavjud.|Полная база недоступна. Тренировочная коллекция доступна.
No further line in this move order. Play a legal move or step back to explore another branch.|Bu ketma-ketlik uchun bazada davom yo‘q. Yurish qiling yoki ortga qaytib boshqa variantni tanlang.|В базе нет продолжения для этого порядка ходов. Сделайте ход или вернитесь к развилке.
White moves first. Use a central pawn or develop a knight to start exploring the opening tree.|Birinchi yurish oqlarniki. Markazdagi piyodani suring yoki otni o‘yinga chiqaring.|Первыми ходят белые. Начните с центральной пешки или выведите коня.
Before a pawn break, check captures, checks and threats for both sides. A break can open lines toward your own king.|Piyoda bilan yorib kirishdan oldin ikki tomonning dona olishlari, shohlari va tahdidlarini tekshiring. O‘z shohingizga yo‘l ochilib qolishi mumkin.|Перед пешечным подрывом проверьте взятия, шахи и угрозы за обе стороны. Подрыв может открыть линии к вашему королю.
Finish developing the minor pieces, compare the two pawn centers, and prepare a pawn break that opens a file for a rook. Check the opponent’s forcing replies before committing.|Ot va fillarni o‘yinga chiqaring. Markazdagi piyodalarni taqqoslang va ruxga ochiq vertikal beradigan piyoda yurishini tayyorlang. Avval raqibning majburiy javoblarini hisoblang.|Завершите развитие лёгких фигур, сравните пешечные центры и подготовьте подрыв, открывающий вертикаль для ладьи. Сначала рассчитайте форсирующие ответы соперника.
OE recognizes opening positions, explores shared move sequences, and turns recorded lines into practice for either side. Signed-in players keep XP and saved openings in their Chess Lab account; guests keep them in this browser.|OE debyutni taniydi, davomlarini ko‘rsatadi va har ikki tomonda mashq qilishga yordam beradi. Hisobga kirgan o‘yinchilarning XP va saqlangan debyutlari Chess Lab hisobida, mehmonlarniki esa shu brauzerda saqlanadi.|OE распознаёт дебюты, показывает продолжения и позволяет отрабатывать варианты за оба цвета. У вошедших игроков XP и сохранённые дебюты хранятся в аккаунте Chess Lab, у гостей — в этом браузере.
Opening names and moves come from the CC0 Lichess collection. The practice collection draws on move frequencies in a sample of 19,113 distinct Lichess games. A game can reach multiple opening lines. Standard chess rules are checked by chess.js and evaluation comes from Stockfish 19.|Debyutlar va yurishlar Lichess’ning CC0 to‘plamidan olingan. Mashqlar 19 113 ta Lichess partiyasidagi yurishlar chastotasi asosida tanlangan. Bir partiya bir necha variantga kirishi mumkin. Yurishlarni chess.js tekshiradi, vaziyatni Stockfish 19 baholaydi.|Названия и ходы взяты из коллекции Lichess под лицензией CC0. Варианты для тренировок отобраны по частоте ходов в 19 113 партиях Lichess. Одна партия может входить в несколько вариантов. Правила проверяет chess.js, позицию оценивает Stockfish 19.
STUDY ROOM|TAHLIL|АНАЛИЗ
GUIDED PRACTICE|MURABBIY BILAN MASHQ|ТРЕНИРОВКА С ТРЕНЕРОМ
OPENING STUDY|DEBYUT TAHLILI|ИЗУЧЕНИЕ ДЕБЮТА
REPERTOIRE|REPERTUAR|РЕПЕРТУАР
TRAINING RECORD|MASHQ NATIJALARI|РЕЗУЛЬТАТЫ ТРЕНИРОВОК
Explore the moves, understand the ideas, and build your repertoire.|Yurishlarni o‘rganing va debyut repertuaringizni tuzing.|Изучайте ходы и формируйте свой дебютный репертуар.
`;
  for (const row of rows.trim().split("\n")) {
    const [key, uz, ru] = row.split("|");
    labels.set(key, { uz, ru });
  }

  const squarePieces = {
    pawn: ["piyoda", "белая пешка", "чёрная пешка"],
    knight: ["ot", "белый конь", "чёрный конь"],
    bishop: ["fil", "белый слон", "чёрный слон"],
    rook: ["rux", "белая ладья", "чёрная ладья"],
    queen: ["farzin", "белый ферзь", "чёрный ферзь"],
    king: ["shoh", "белый король", "чёрный король"],
  };
  function translate(line, lang) {
    const label = key => labels.get(key)?.[lang];
    const uz = lang === "uz";
    if (label(line)) return label(line);
    let m;
    // ECO names often consist of a family, a variation and a subvariation.
    // Keep unknown proper names intact while localizing their known components.
    const familyEnd = line.indexOf(": ");
    if (familyEnd > 0 && label(line.slice(0, familyEnd))) {
      const family = label(line.slice(0, familyEnd));
      const variation = translate(line.slice(familyEnd + 2), lang);
      return family + ": " + variation;
    }
    if (line.includes(", ") && !/[.!?]/.test(line)) {
      const parts = line.split(", ");
      if (parts.some(key => label(key))) return parts.map(key => label(key) || key).join(", ");
    }
    if ((m = /^([a-h][1-8]) empty$/.exec(line)))
      return m[1] + (uz ? " bo‘sh" : " пусто");
    if ((m = /^([a-h][1-8]) (white|black) (pawn|knight|bishop|rook|queen|king)$/.exec(line))) {
      const names = squarePieces[m[3]], white = m[2] === "white";
      return m[1] + " " + (uz ? (white ? "oq " : "qora ") + names[0] : names[white ? 1 : 2]);
    }
    if ((m = /^(White|Black) to move( · check)?$/.exec(line)))
      return (uz ? (m[1] === "White" ? "Yurish oqlarniki" : "Yurish qoralarniki") : (m[1] === "White" ? "Ход белых" : "Ход чёрных")) + (m[2] ? (uz ? " · shoh" : " · шах") : "");
    if ((m = /^(Last move|Your move|Opponent’s move|White|Black) · (.+)$/.exec(line)))
      return label(m[1]) + " · " + m[2];
    if ((m = /^([\d\s/]+) plies$/.exec(line)))
      return uz ? m[1] + " yarim yurish" : "Полуходов: " + m[1];
    if ((m = /^([\d,.\s]+) opening lines$/.exec(line)))
      return uz ? m[1] + " ta variant" : "Вариантов: " + m[1];
    if ((m = /^Level (\d+)$/.exec(line)))
      return uz ? m[1] + "-daraja" : "Уровень " + m[1];
    if ((m = /^(\d+) XP to level (\d+)$/.exec(line)))
      return uz ? m[2] + "-darajagacha " + m[1] + " XP" : "До уровня " + m[2] + " ещё " + m[1] + " XP";
    if ((m = /^(?:\+(\d+) XP\. )?(You recalled every move unaided\.|You finished the line\. An unaided run earns full credit\.)( Full credit already earned\.)?$/.exec(line)))
      return (m[1] ? "+" + m[1] + " XP. " : "") + label(m[2]) + (m[3] ? " " + label("Full credit already earned.") : "");
    if ((m = /^(\S+) is legal but outside this lesson\. (.+)$/.exec(line))) {
      const move = /^Try (\S+)\.$/.exec(m[2]);
      const tip = move ? (uz ? move[1] + " yurishini sinang." : "Попробуйте " + move[1] + ".") : (uz ? "Rejani ko‘ring yoki maslahat oling." : "Посмотрите план или откройте подсказку.");
      return (uz ? m[1] + " mumkin, ammo bu variantga kirmaydi. " : "Ход " + m[1] + " возможен, но не входит в этот вариант. ") + tip;
    }
    if ((m = /^Book alternative\. Continue with (.+)\.$/.exec(line)))
      return uz ? "Boshqa nazariy davom. Keyingi variant — " + translate(m[1], lang) + "." : "Другой теоретический ход. Продолжайте вариант «" + translate(m[1], lang) + "».";
    if ((m = /^Names for this position: (.+)$/.exec(line)))
      return (uz ? "Bu vaziyatning nomlari: " : "Названия этой позиции: ") + m[1].split(/ [·?] /).map(name => translate(name, lang)).join(" · ");
    if ((m = /^([\d,\s.]+) of ([\d,\s.]+) historical games reached the defining move sequence of (.+)\.$/.exec(line)))
      return uz ? m[2] + " ta partiyadan " + m[1] + " tasida «" + translate(m[3], lang) + "» ketma-ketligi uchragan." : "В " + m[1] + " из " + m[2] + " партий встретилась последовательность ходов дебюта «" + translate(m[3], lang) + "».";
    if ((m = /^Look for (\S+)\.(?: (.+))?$/.exec(line)))
      return (uz ? m[1] + " yurishini ko‘rib chiqing." : "Рассмотрите ход " + m[1] + ".") + (m[2] ? " " + translate(m[2], lang) : "");
    if ((m = /^Correct\.(?: (.+))?$/.exec(line)))
      return (uz ? "To‘g‘ri." : "Верно.") + (m[1] ? " " + translate(m[1], lang) : "");
    return window.lessonText?.(line, lang) || line;
  }

  // Restore English using the caller's canonical text when changing languages.
  window.uiText = (english, lang = "en") => {
    if (typeof english !== "string" || !["uz", "ru"].includes(lang) || !english.trim()) return english;
    const interior = english.trim();
    const text = translate(interior.replace(/\s+/g, " "), lang);
    return text === interior ? english : english.slice(0, english.indexOf(interior)) + text + english.slice(english.indexOf(interior) + interior.length);
  };
})();
