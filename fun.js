/* Вкладка «Развлечения»: игры, генераторы, фотобудка, идеи на канун, сценарий вечера.
   Всё работает без сети. Отметки «сыграли/сделали» хранятся в этом браузере, по комнате.
   Пользовательский текст (имена, названия) выводится только через textContent. */
(function(){
'use strict';

/* ---------------- данные ---------------- */
const GAMES = [
  { id:'chain', t:'Новогодняя цепочка', tags:['table','calm'], ppl:'от 3', min:'5–7', props:'ничего',
    rules:'Первый называет зимнее или праздничное слово, следующий — слово на его последнюю букву. Повторы запрещены, на ответ пять секунд. Кто замешкался — выбывает, последний оставшийся выигрывает.',
    ex:'ёлка → апельсин → носок → корица…' },
  { id:'films', t:'Угадай фильм по пересказу', tags:['table','team'], ppl:'от 4', min:'10', props:'карточки с пересказами',
    rules:'Ведущий пересказывает сюжет новогоднего фильма, не называя героев и места. Кто первым угадал — получает очко. Можно давать подсказки по одной: угадал после первой — 3 очка, после второй — 2.',
    ex:'«После бани не в тот самолёт — и чужая квартира, как своя» — «Ирония судьбы».' },
  { id:'dish', t:'Объясни блюдо', tags:['table','team'], ppl:'от 4', min:'7–10', props:'бумажки с названиями блюд',
    rules:'Тянешь название блюда со стола и за 30 секунд объясняешь его, не называя ни блюдо, ни продукты. Блюда берите прямо из вашего меню — так смешнее.',
    ex:'«Вечный соперник шубы за место в холодильнике».', menu:true },
  { id:'toast3', t:'Тост из трёх слов', tags:['table'], ppl:'от 3', min:'5–10', props:'генератор ниже',
    rules:'Каждый получает три случайных слова и за 20 секунд сочиняет тост, где есть все три. Лучший выбирают аплодисментами.',
    ex:'«Будильник, лыжи, северное сияние».', tool:'toast' },
  { id:'abc', t:'Тосты по алфавиту', tags:['table','calm'], ppl:'от 3', min:'весь вечер', props:'ничего',
    rules:'Каждый следующий тост начинается со следующей буквы алфавита. Сложные буквы (Ы, Ь, Ъ) пропускаем, на Ё и Й — по желанию. Генератор подскажет, чья буква.',
    ex:'А — «А давайте…», Б — «Будем…»', tool:'abc' },
  { id:'truth', t:'Правда или выдумка', tags:['table','calm'], ppl:'от 3', min:'5–10', props:'генератор ниже',
    rules:'Ведущий читает утверждение про Новый год, все одновременно показывают большой палец вверх (правда) или вниз (выдумка). За верный ответ — очко.',
    ex:'«Старый Новый год встречают в ночь с 13 на 14 января» — правда.', tool:'truth' },
  { id:'ad', t:'Рекламная пауза', tags:['active','team'], ppl:'от 4', min:'10–15', props:'список нелепых «товаров»',
    rules:'Каждому достаётся бесполезная вещь, которую нужно продать за минуту: со слоганом, «скидкой» и отзывами довольных покупателей. Побеждает самая убедительная реклама.',
    ex:'Варежка без пары, вчерашний салат, гирлянда без батареек.' },
  { id:'news', t:'Новости из будущего', tags:['table','team'], ppl:'от 4', min:'10', props:'бумага, ручки',
    rules:'За три минуты каждый придумывает три заголовка новостей за 1–3 января. Читаем вслух голосом диктора, голосуем за лучший выпуск.',
    ex:'«Семья третий день не может доесть оливье: эксперты бессильны».' },
  { id:'horo', t:'Шуточные предсказания', tags:['table','calm'], ppl:'от 4', min:'10', props:'бумага, шапка',
    rules:'Каждый пишет предсказание на год для соседа слева, не подписывая. Листки — в шапку. Вытягиваем, читаем, угадываем, кому и кто написал. Генератор выдаст готовые, если фантазия устала.',
    ex:'«В феврале ты наконец разберёшь коробку с гирляндами».', tool:'predict' },
  { id:'croc', t:'Крокодил', tags:['active','team'], ppl:'от 4', min:'15+', props:'генератор слов и таймер',
    rules:'Показываешь слово без слов и звуков, команда угадывает за минуту. Угадали — очко обеим сторонам: и показавшему, и угадавшему.',
    ex:'Бой курантов, бенгальский огонь, холодец.', tool:'croc' },
  { id:'hat', t:'Шляпа', tags:['active','team'], ppl:'от 4', min:'20+', props:'бумажки, шапка или колпак',
    rules:'Каждый пишет 5–6 слов, все бумажки — в шапку. Играем парами: за 30 секунд объясняешь напарнику как можно больше слов. Раунд 2 — те же слова жестами, раунд 3 — одним словом.',
    ex:'В третьем раунде всё помнят по первым двум — и это самое смешное.' },
  { id:'memory', t:'Запомни покупки', tags:['table','calm'], ppl:'от 3', min:'5', props:'бумага, ручки',
    rules:'Ведущий один раз зачитывает список из 8 покупок, за 40 секунд все записывают по памяти. Во втором раунде — 12 позиций и пара нелепых вещей.',
    ex:'Возьмите позиции прямо из вашего списка покупок.', shop:true },
  { id:'santa', t:'Тайный Санта', tags:['calm'], ppl:'от 3', min:'жеребьёвка — минута', props:'жеребьёвка ниже, недорогие подарки',
    rules:'Заранее тянем жребий: каждый тайно дарит подарок одному человеку. Договоритесь о бюджете. Под ёлкой угадываем, кто чей Санта.',
    ex:'Жеребьёвка ниже передаётся по кругу на одном телефоне.', tool:'santa' },
  { id:'quiz', t:'Квиз про год', tags:['table','team'], ppl:'от 4', min:'15–20', props:'вопросы про вашу компанию',
    rules:'Один из гостей заранее готовит 10 вопросов про события вашего года: кто куда ездил, кто что учудил. Две команды отвечают на бумажках.',
    ex:'«Сколько раз за год Аня теряла ключи?»' },
];
const TAGS = { all:'Все', table:'За столом', active:'Подвижные', team:'Командные', calm:'Спокойные' };

const TOAST_WORDS = ['мандарин','чемодан','варежки','холодильник','отпуск','снеговик','электричка','премия','сосед','будильник','северное сияние','диван','лыжи','удача','кот','салют','пельмени','валенки','ипотека','гирлянда','самовар','спортзал','дача','понедельник','носки с оленями','маршрутка','фейерверк','шуба','шампанское','каток','термос','кредит','баня','пряник','телевизор','бабушка','сугроб','лотерея','дед мороз','курица','навигатор'];
const CROC_WORDS = ['бой курантов','бенгальский огонь','холодец','Снегурочка','ёлочная игрушка','салют','снежный ангел','каток','хоровод','оливье','мандарин','подарок под ёлкой','сосулька','снеговик','санки','дед мороз','олень','гирлянда','шампанское','пельмени','загадывать желание','фотографироваться','упаковывать подарок','лепить снежок','танцевать вальс','открывать бутылку','резать торт','кататься с горки','кукушка в часах','хлопушка','конфетти','лыжник','ледяная горка','шуба','валенки','тройка лошадей','варежки','телевизор с курантами','обращение президента','морозко','снежинка','колпак','тост','пряничный человечек','звезда на ёлке','бой подушками','ёлочный базар','новогодний свитер','серпантин'];
const PREDICTIONS = [
  'В этом году ты наконец найдёшь вторую варежку — в кармане старой куртки.',
  'Весной тебя ждёт неожиданная премия. Или неожиданная скидка. Что-то неожиданное точно будет.',
  'Летом ты окажешься у воды. Возможно, это будет море, но не исключена ванна.',
  'Год пройдёт под знаком хорошего сна: будильник будет сдаваться первым.',
  'Тебе предстоит выучить новое слово и вставлять его во все разговоры.',
  'Кто-то за этим столом в этом году позовёт тебя в путешествие. Соглашайся.',
  'В феврале ты наконец разберёшь коробку с гирляндами. В декабре снова запутаешь.',
  'Твой холодильник будет полон, а весы — снисходительны.',
  'Год подарит тебе новое хобби. Старые хобби отнесутся с пониманием.',
  'Ты станешь чьим-то любимым человеком в чате — за мемы.',
  'Деньги придут оттуда, откуда не ждал. Проверь карманы зимних курток.',
  'Тебя ждёт карьерный рост. Минимум — на одну ступеньку стремянки, когда будешь снимать гирлянду.',
  'В этом году ты научишься готовить блюдо, которое потом будешь приносить на все праздники.',
  'Удача будет рядом весь год. Иногда — буквально, на соседнем стуле.',
  'Тебя ждёт встреча со старым другом и долгий разговор до утра.',
  'Твоя главная суперсила года — вовремя сказать «давайте закажем пиццу».',
  'В мае ты будешь гордиться собой. Причина пока засекречена.',
  'Год пройдёт так, что в следующий Новый год будет что рассказать в квизе про год.',
  'Ты купишь вещь, которая окажется самой полезной покупкой года. Скорее всего, это будет зарядка.',
  'Тебя ждёт много солнечных дней и как минимум один спонтанный пикник.',
];
const TRUTHS = [
  ['Старый Новый год встречают в ночь с 13 на 14 января.', true, 'Это Новый год по старому, юлианскому календарю.'],
  ['Новый год во всех регионах России наступает одновременно.', false, 'В стране 11 часовых поясов: первыми празднуют на Камчатке и Чукотке.'],
  ['Куранты на Спасской башне бьют 12 раз в полночь.', true, 'Сначала звучит перезвон, потом двенадцать ударов колокола.'],
  ['Китайский Новый год всегда наступает 1 января.', false, 'Он «плавает» по лунному календарю: в 2027 году — 6 февраля.'],
  ['Встречать Новый год с 31 декабря на 1 января в России ввёл Пётр I.', true, 'Указ вышел в 1699 году, праздновали уже 1700-й.'],
  ['Кремлёвскую ёлку впервые устроили в 1990-х.', false, 'Первая кремлёвская ёлка прошла в 1954 году, а сам праздник с ёлкой вернули в 1935-м.'],
  ['Мандарины стали символом Нового года отчасти потому, что зимой это был один из немногих свежих фруктов.', true, 'Их привозили из Абхазии и Грузии как раз к декабрю.'],
  ['Салат оливье придумали в СССР в 1960-х.', false, 'Его автор — повар Люсьен Оливье, ресторан «Эрмитаж» в Москве, XIX век.'],
  ['В декабре 31 день.', true, 'И последний из них — самый длинный по количеству дел.'],
  ['По восточному календарю 2027 год — год Козы.', true, 'Огненной Козы; он начнётся 6 февраля 2027 года.'],
];
const ABC = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ'.split('');

const PHOTO = [
  { t:'«До» и «после» стола', d:'Снимите сервированный стол перед приходом гостей и тот же стол с того же места в полпервого ночи. Лучшая пара кадров вечера.' },
  { t:'Гирлянда в кадре', d:'Поднесите гирлянду почти к объективу, а людей поставьте в паре метров: огоньки превратятся в мягкие золотые круги. Нужна только одна гирлянда.' },
  { t:'Общий кадр с пробежкой', d:'Телефон на полку, таймер 10 секунд — и все бегут на место. Эмоции получаются живыми. Не мучайте группу дольше пары минут: на десятом дубле все устают.' },
  { t:'Репортаж подготовки', d:'Не постановка, а процесс: развешиваем гирлянды, режем салаты, заворачиваем подарки. Крупные планы рук и мандаринов смотрятся отлично даже на обычной кухне.' },
  { t:'Дресс-код с оленями', d:'Договоритесь заранее о свитерах, пижамах или носках в одном стиле. Тогда любой кадр выглядит как задумано.' },
  { t:'«2027» бенгальскими огнями', d:'Ночной режим или длинная выдержка 3–5 секунд, телефон неподвижно. Кто-то пишет огнём цифры в воздухе — зеркально, справа налево.' },
  { t:'Каждый год в одной позе', d:'Один и тот же угол у ёлки, одни и те же позы. Через несколько лет из этих кадров получается смешная и трогательная лента.' },
  { t:'Прогулка после курантов', d:'Снежки, снежный ангел, какао из термоса на фоне городской иллюминации. Если снега нет — огни города и бенгальские огни выручат.' },
  { t:'Народная сказка вместо Санты', d:'Платки, валенки, связка баранок, самовар — выглядит свежее примелькавшейся красно-белой гаммы.' },
  { t:'Фотозона за 10 минут', d:'Завесьте окно или кусок стены мишурой, поставьте кресло и плед, добавьте свечи (лучше светодиодные). Готово.' },
];
const EVE = [
  { id:'gingerbread', t:'Испечь и расписать пряники', d:'Вырезать снеговиков и ёлки, потом всем вместе расписать глазурью. Пряники можно повесить на ёлку или раздать гостям с собой.' },
  { id:'orange', t:'Сушёные апельсины и помандеры', d:'Кружочки апельсина сушатся в духовке пару часов при 120–150°. В целые мандарины втыкайте гвоздику — дом пахнет праздником.' },
  { id:'wreath', t:'Венок из лапника', d:'Основа, еловые ветки, шишки, пара шаров и лента. Под разговоры собирается за вечер.' },
  { id:'wrap', t:'Упаковать подарки самим', d:'Крафт-бумага, белая гуашь, нитки, шишки. Подписать каждый подарок от руки.' },
  { id:'jar', t:'Банка желаний', d:'Каждый пишет желания на год, сворачивает и перевязывает ниткой. Банку открываете в следующем декабре.' },
  { id:'cards', t:'Открытки от руки', d:'Несколько тёплых строк бабушкам, друзьям, соседям. Можно отправить и тем, кого давно не видели.' },
  { id:'playlist', t:'Три плейлиста', d:'Тихий — к ужину, бодрый — к играм, спокойный — к позднему чаю. Скачайте на телефон: 31-го связь часто подводит.' },
  { id:'shop', t:'Закупиться заранее', d:'31 декабря полки пустеют. Список покупок у вас уже собран по отделам — осталось отметить купленное.', shop:true },
  { id:'ice', t:'Ледяные украшения', d:'Две миски, вода, шишки, ягоды, веточки. Заморозить — и повесить ледяной венок во дворе на ленте.' },
  { id:'walk', t:'Прогулка к главной ёлке', d:'Термос с чаем, пряники, каток или ярмарка. Хорошо 30-го — без толпы и спешки.' },
  { id:'theatre', t:'Театр теней или маскарад', d:'Простыня, лампа и бумажные силуэты — или маски и грим из подручного. Детям и взрослым одинаково весело.' },
  { id:'speech', t:'Пятиминутка итогов', d:'Каждый готовит короткую речь: чем запомнился год и чего хочется от следующего. Произносим ближе к полуночи.' },
  { id:'santa', t:'Жеребьёвка Тайного Санты', d:'Лучше за неделю, чтобы успеть с подарками. Жеребьёвка есть в генераторах выше.' },
];
const PLAN = [
  ['18:00', 'Сбор гостей', 'аперитив, фото «до» стола, фотозона'],
  ['19:00', 'Закуски и салаты', 'застольные игры: цепочка, угадай фильм'],
  ['20:30', 'Горячее', 'тосты по алфавиту, правда или выдумка'],
  ['21:30', 'Подвижные игры', 'крокодил, шляпа, рекламная пауза'],
  ['22:30', 'Фотобудка', 'общий кадр у ёлки, гирлянда в кадре'],
  ['23:15', 'Итоги года', 'пятиминутки, предсказания, банка желаний'],
  ['23:55', 'Бокалы', 'наполнить бокалы, загадать желание'],
  ['00:00', 'Куранты!', 'бенгальские огни, «2027» на длинной выдержке'],
  ['00:30', 'Подарки', 'Тайный Санта, торт и чай'],
  ['01:30', 'Прогулка', 'салют, снежки, какао из термоса'],
];
const SOURCES = [
  ['Конкурсы и игры на Новый год 2027 — Travelto', 'https://travelto.ru/blog/konkursy-na-novyj-god/'],
  ['15 новогодних игр — РБК', 'https://www.rbc.ru/life/news/675ca8c89a7947fda90c2973'],
  ['Игры на Новый год — Mail «В фокусе»', 'https://vfokuse.mail.ru/articles/64103967-igry-na-novyj-god/'],
  ['Новогодняя фотосессия: 5 сюжетов — Профи.ру', 'https://profi.ru/media/novogodnjaja-fotosessija-5-nebanalnyh-sjuzhetov-dlja-prazdnichnyh-snimkov'],
  ['Новогодняя фотозона своими руками — Леди Mail', 'https://lady.mail.ru/article/538856-novogodnyaya-fotozona-svoimi-rukami/'],
  ['19 идей новогодних традиций — Мел', 'https://mel.fm/zhizn/razvlecheniya/716298-19-idey-novogodnikh-traditsy-dlya-vsey-semi-vy-eshche-uspeyete-vvesti-ikh-v-obikhod-do-31-dekabrya'],
  ['Как встретить Новый год: 25 идей — Лайфхакер', 'https://lifehacker.ru/kak-vstretit-novyj-god/'],
  ['Конкурсы на Новый год — Лента.ру', 'https://lenta.ru/articles/2024/12/03/konkursy-na-novyy-god/'],
  ['Топ-10 идей для новогодней вечеринки — 360', 'https://360.ru/tekst/interesnoe/top-10-idej-kak-raznoobrazit-novogodnjuju-vecherinku/'],
  ['Как фотографироваться на праздниках — РБК Стиль', 'https://style.rbc.ru/impressions/5a3985409a79470fe1e0d68e'],
];

/* ---------------- утилиты ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
const pickOne = a => a[Math.floor(Math.random()*a.length)];
function shuffle(a){ a = a.slice(); for(let i=a.length-1; i>0; i--){ const j = Math.floor(Math.random()*(i+1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function roomCode(){ try{ return (window.state && state.room && state.room.code) || 'default'; }catch(e){ return 'default'; } }
function getRoomState(){ try{ return typeof state !== 'undefined' ? state : null; }catch(e){ return null; } }
function marksKey(){ return 'nymenu:fun:' + (getRoomState() ? getRoomState().room.code : 'default'); }
function loadMarks(){ try{ return JSON.parse(localStorage.getItem(marksKey()) || '{}'); }catch(e){ return {}; } }
function saveMarks(m){ try{ localStorage.setItem(marksKey(), JSON.stringify(m)); }catch(e){} }
function toast(m){ if(typeof showToast === 'function') showToast(m); }
function participants(){ const s = getRoomState(); return ((s && s.participants) || []).filter(p=>!p.deleted).map(p=>p.name).filter(Boolean); }
function menuDishes(){ const s = getRoomState(); return ((s && s.dishes) || []).filter(d=>!d.deleted).map(d=>d.name); }

/* ---------------- отрисовка ---------------- */
let built = false, filter = 'all', countdownTimer = 0, crocTimer = 0;
function build(){
  const root = $('#funView'); if(!root) return;
  root.innerHTML = '';
  const marks = loadMarks();

  // герой
  const hero = el('section', 'fun-hero');
  hero.appendChild(el('div', 'fun-kicker', 'Развлечения · 31 декабря'));
  hero.appendChild(el('h2', 'serif', 'Чем занять вечер, кроме оливье'));
  hero.appendChild(el('p', 'fun-lead', 'Игры для компании, генераторы прямо в телефоне, фотобудка и дела на канун. Всё работает без интернета.'));
  const cd = el('div', 'fun-countdown'); cd.id = 'funCountdown'; hero.appendChild(cd);
  const heroBtns = el('div', 'fun-hero-btns');
  const rnd = el('button', 'btn primary', '🎲 Случайная игра'); rnd.type = 'button';
  rnd.addEventListener('click', ()=>{
    const pool = GAMES.filter(g=>filter==='all' || g.tags.includes(filter));
    const g = pickOne(pool); const card = document.getElementById('game-' + g.id);
    if(card){ card.scrollIntoView({ behavior:'smooth', block:'center' }); card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
  });
  heroBtns.appendChild(rnd);
  [['#fun-games', 'Игры'], ['#fun-tools', 'Генераторы'], ['#fun-photo', 'Фото'], ['#fun-eve', 'Накануне'], ['#fun-plan', 'Сценарий']].forEach(([h, t])=>{
    const a = el('a', 'fun-jump', t); a.href = h;
    a.addEventListener('click', ev=>{ ev.preventDefault(); const t2 = document.querySelector(h); if(t2) t2.scrollIntoView({ behavior:'smooth', block:'start' }); });
    heroBtns.appendChild(a);
  });
  hero.appendChild(heroBtns);
  root.appendChild(hero);

  // игры
  const gs = el('section', 'fun-sec'); gs.id = 'fun-games';
  gs.appendChild(el('h3', 'serif', 'Игры для компании'));
  const chips = el('div', 'fun-chips');
  Object.entries(TAGS).forEach(([k, v])=>{
    const c = el('button', 'fun-chip' + (filter===k ? ' on' : ''), v); c.type = 'button';
    c.addEventListener('click', ()=>{ filter = k; chips.querySelectorAll('.fun-chip').forEach(x=>x.classList.toggle('on', x===c)); grid.querySelectorAll('.game').forEach(card=>{ card.hidden = !(k==='all' || card.dataset.tags.split(' ').includes(k)); }); });
    chips.appendChild(c);
  });
  gs.appendChild(chips);
  const grid = el('div', 'fun-grid');
  GAMES.forEach(g=>{
    const card = el('article', 'game'); card.id = 'game-' + g.id; card.dataset.tags = g.tags.join(' ');
    const head = el('div', 'game-head'); head.appendChild(el('h4', null, g.t));
    const lab = el('label', 'game-done'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!marks['g:' + g.id];
    cb.addEventListener('change', ()=>{ const m = loadMarks(); m['g:' + g.id] = cb.checked; saveMarks(m); card.classList.toggle('played', cb.checked); });
    lab.appendChild(cb); lab.appendChild(document.createTextNode(' сыграли')); head.appendChild(lab);
    card.classList.toggle('played', cb.checked);
    card.appendChild(head);
    card.appendChild(el('div', 'game-meta', `👥 ${g.ppl} · ⏱ ${g.min} мин · 🎒 ${g.props}`));
    card.appendChild(el('p', 'game-rules', g.rules));
    card.appendChild(el('p', 'game-ex', g.ex));
    if(g.menu){
      const b = el('button', 'btn small', 'Взять блюда из нашего меню'); b.type = 'button';
      const out = el('div', 'game-out');
      b.addEventListener('click', ()=>{ const ds = menuDishes(); out.textContent = ds.length ? shuffle(ds).join(' · ') : 'В меню пока пусто — добавьте блюда.'; });
      card.appendChild(b); card.appendChild(out);
    }
    if(g.shop){
      const b = el('button', 'btn small', 'Список из наших покупок'); b.type = 'button';
      const out = el('div', 'game-out');
      b.addEventListener('click', ()=>{
        let names = [];
        try{ names = Array.from(aggregate().groups.values()).map(x=>x.name); }catch(e){}
        out.textContent = names.length ? shuffle(names).slice(0, 8).join(', ') : 'Мандарины, зелёный горошек, гирлянда, салфетки, шоколад, батарейки, скотч, лимонад';
      });
      card.appendChild(b); card.appendChild(out);
    }
    if(g.tool){
      const b = el('a', 'fun-jump small', 'К генератору ↓'); b.href = '#tool-' + g.tool;
      b.addEventListener('click', ev=>{ ev.preventDefault(); const t2 = document.getElementById('tool-' + g.tool); if(t2){ t2.scrollIntoView({ behavior:'smooth', block:'center' }); t2.classList.remove('flash'); void t2.offsetWidth; t2.classList.add('flash'); } });
      card.appendChild(b);
    }
    grid.appendChild(card);
  });
  gs.appendChild(grid);
  root.appendChild(gs);

  // генераторы
  const ts = el('section', 'fun-sec'); ts.id = 'fun-tools';
  ts.appendChild(el('h3', 'serif', 'Генераторы на вечер'));
  ts.appendChild(el('p', 'fun-sub', 'Положите телефон в центр стола или передавайте по кругу.'));
  const tg = el('div', 'fun-tools');
  tg.appendChild(toolCard('toast', '🥂 Тост из трёх слов', box=>{
    const out = el('div', 'tool-big', 'Нажмите «Новые слова»'); box.appendChild(out);
    const b = el('button', 'btn primary', 'Новые слова'); b.type = 'button';
    b.addEventListener('click', ()=>{ out.textContent = shuffle(TOAST_WORDS).slice(0, 3).join(' · '); });
    box.appendChild(b);
  }));
  tg.appendChild(toolCard('croc', '🐊 Крокодил: слово и минута', box=>{
    const out = el('div', 'tool-big tool-secret', 'Слово увидит только показывающий'); box.appendChild(out);
    const timer = el('div', 'tool-timer', '1:00'); box.appendChild(timer);
    const row = el('div', 'tool-row');
    const b = el('button', 'btn primary', 'Слово'); b.type = 'button';
    const hide = el('button', 'btn', 'Спрятать и старт'); hide.type = 'button';
    b.addEventListener('click', ()=>{ out.textContent = pickOne(CROC_WORDS); out.classList.remove('hidden-word'); });
    hide.addEventListener('click', ()=>{
      out.classList.add('hidden-word'); clearInterval(crocTimer); let left = 60;
      timer.textContent = '1:00'; timer.classList.remove('over');
      crocTimer = setInterval(()=>{ left--; timer.textContent = '0:' + String(Math.max(0, left)).padStart(2, '0'); if(left<=0){ clearInterval(crocTimer); timer.textContent = 'Время!'; timer.classList.add('over'); if(navigator.vibrate) navigator.vibrate(300); } }, 1000);
    });
    row.appendChild(b); row.appendChild(hide); box.appendChild(row);
  }));
  tg.appendChild(toolCard('predict', '🔮 Предсказание на 2027', box=>{
    const who = el('div', 'tool-who'); box.appendChild(who);
    const out = el('div', 'tool-quote', 'Нажмите — и год приоткроет тайну'); box.appendChild(out);
    const b = el('button', 'btn primary', 'Предсказать'); b.type = 'button';
    b.addEventListener('click', ()=>{ const ps = participants(); who.textContent = ps.length ? 'Для: ' + pickOne(ps) : ''; out.textContent = pickOne(PREDICTIONS); });
    box.appendChild(b);
  }));
  tg.appendChild(toolCard('abc', '🔤 Тосты по алфавиту', box=>{
    let i = -1;
    const out = el('div', 'tool-letter', '—'); box.appendChild(out);
    const who = el('div', 'tool-who'); box.appendChild(who);
    const row = el('div', 'tool-row');
    const next = el('button', 'btn primary', 'Следующая буква'); next.type = 'button';
    const rs = el('button', 'btn', 'Сначала'); rs.type = 'button';
    next.addEventListener('click', ()=>{ i = (i + 1) % ABC.length; out.textContent = ABC[i]; const ps = participants(); who.textContent = ps.length ? 'Тост говорит: ' + ps[i % ps.length] : ''; });
    rs.addEventListener('click', ()=>{ i = -1; out.textContent = '—'; who.textContent = ''; });
    row.appendChild(next); row.appendChild(rs); box.appendChild(row);
  }));
  tg.appendChild(toolCard('truth', '🤔 Правда или выдумка', box=>{
    let cur = null, order = shuffle(TRUTHS), k = 0;
    const out = el('div', 'tool-quote', 'Нажмите «Вопрос»'); box.appendChild(out);
    const ans = el('div', 'tool-answer'); box.appendChild(ans);
    const row = el('div', 'tool-row');
    const q = el('button', 'btn primary', 'Вопрос'); q.type = 'button';
    const a = el('button', 'btn', 'Ответ'); a.type = 'button';
    q.addEventListener('click', ()=>{ if(k >= order.length){ order = shuffle(TRUTHS); k = 0; } cur = order[k++]; out.textContent = cur[0]; ans.textContent = ''; ans.className = 'tool-answer'; });
    a.addEventListener('click', ()=>{ if(!cur) return; ans.textContent = (cur[1] ? 'Правда. ' : 'Выдумка. ') + cur[2]; ans.className = 'tool-answer ' + (cur[1] ? 'yes' : 'no'); });
    row.appendChild(q); row.appendChild(a); box.appendChild(row);
  }));
  tg.appendChild(toolCard('santa', '🎁 Жеребьёвка Тайного Санты', box=>{
    const ta = el('textarea', 'tool-names'); ta.rows = 3; ta.placeholder = 'Имена через запятую';
    ta.value = participants().join(', ');
    box.appendChild(ta);
    const stage = el('div', 'tool-quote', 'Каждый по очереди берёт телефон и смотрит только свою пару.'); box.appendChild(stage);
    const row = el('div', 'tool-row');
    const go = el('button', 'btn primary', 'Перемешать'); go.type = 'button';
    const show = el('button', 'btn', 'Показать следующему'); show.type = 'button'; show.disabled = true;
    let pairs = [], idx = 0, revealed = false;
    go.addEventListener('click', ()=>{
      const names = ta.value.split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
      if(new Set(names).size !== names.length){ stage.textContent = 'Имена повторяются — сделайте их разными.'; return; }
      if(names.length < 3){ stage.textContent = 'Нужно хотя бы три имени.'; return; }
      // перестановка-цикл: никто не тянет сам себя
      const order = shuffle(names); pairs = order.map((n, i)=>[n, order[(i + 1) % order.length]]);
      pairs = shuffle(pairs); idx = 0; revealed = false;
      stage.textContent = `Готово. Первым телефон берёт: ${pairs[0][0]}`; show.disabled = false; show.textContent = 'Я ' + pairs[0][0] + ' — показать';
    });
    show.addEventListener('click', ()=>{
      if(!pairs.length) return;
      if(!revealed){ stage.textContent = `${pairs[idx][0]}, ты даришь подарок: ${pairs[idx][1]}`; revealed = true; show.textContent = 'Скрыть и передать дальше'; return; }
      idx++; revealed = false;
      if(idx >= pairs.length){ stage.textContent = 'Все узнали свои пары. Тсс!'; show.disabled = true; show.textContent = 'Показать следующему'; return; }
      stage.textContent = `Передайте телефон: ${pairs[idx][0]}`; show.textContent = 'Я ' + pairs[idx][0] + ' — показать';
    });
    row.appendChild(go); row.appendChild(show); box.appendChild(row);
  }));
  ts.appendChild(tg);
  root.appendChild(ts);

  // фото
  const ps = el('section', 'fun-sec'); ps.id = 'fun-photo';
  ps.appendChild(el('h3', 'serif', 'Совместные фото'));
  const pw = el('div', 'photo-wrap');
  const booth = el('div', 'booth'); buildBooth(booth); pw.appendChild(booth);
  const pl = el('ol', 'photo-list');
  PHOTO.forEach(p=>{ const li = el('li'); li.appendChild(el('b', null, p.t)); li.appendChild(el('span', null, p.d)); pl.appendChild(li); });
  pw.appendChild(pl);
  ps.appendChild(pw);
  root.appendChild(ps);

  // накануне
  const es = el('section', 'fun-sec'); es.id = 'fun-eve';
  es.appendChild(el('h3', 'serif', 'Чем заняться накануне'));
  es.appendChild(el('p', 'fun-sub', 'Отмечайте сделанное — отметки сохраняются в этом браузере.'));
  const eg = el('div', 'eve-grid');
  EVE.forEach(e=>{
    const card = el('label', 'eve');
    const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!marks['e:' + e.id];
    cb.addEventListener('change', ()=>{ const m = loadMarks(); m['e:' + e.id] = cb.checked; saveMarks(m); card.classList.toggle('done', cb.checked); updateEveCount(); });
    card.classList.toggle('done', cb.checked);
    card.appendChild(cb);
    const body = el('span', 'eve-body'); body.appendChild(el('b', null, e.t)); body.appendChild(el('span', null, e.d));
    if(e.shop){
      const b = el('button', 'btn small', 'Открыть список покупок'); b.type = 'button';
      b.addEventListener('click', ev=>{ ev.preventDefault(); window.setView && setView('table'); const r = document.getElementById('receipt'); if(r){ if(window.innerWidth < 1024){ const t = document.querySelector('#tabbar [data-tab="shop"]'); t && t.click(); } r.scrollIntoView({ behavior:'smooth' }); } });
      body.appendChild(b);
    }
    card.appendChild(body); eg.appendChild(card);
  });
  const ec = el('div', 'eve-count'); ec.id = 'eveCount'; es.appendChild(ec);
  es.appendChild(eg);
  root.appendChild(es);

  // сценарий
  const sc = el('section', 'fun-sec'); sc.id = 'fun-plan';
  sc.appendChild(el('h3', 'serif', 'Сценарий вечера 31 декабря'));
  sc.appendChild(el('p', 'fun-sub', 'Подвижные игры — до полуночи, после курантов — подарки, чай и прогулка. 5–7 игр на вечер достаточно.'));
  const tl = el('ol', 'timeline');
  PLAN.forEach(([tm, t, d])=>{ const li = el('li'); li.dataset.time = tm; li.appendChild(el('time', null, tm)); const b = el('div'); b.appendChild(el('b', null, t)); b.appendChild(el('span', null, d)); li.appendChild(b); tl.appendChild(li); });
  sc.appendChild(tl);
  root.appendChild(sc);

  // источники
  const src = el('section', 'fun-sec fun-src');
  src.appendChild(el('h3', 'serif', 'Откуда идеи'));
  const ul = el('ul');
  SOURCES.forEach(([t, u])=>{ const li = el('li'); const a = el('a', null, t); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.appendChild(a); ul.appendChild(li); });
  src.appendChild(ul);
  src.appendChild(el('p', 'fun-sub', 'Правила пересказаны своими словами и подогнаны под домашний вечер.'));
  root.appendChild(src);

  built = true;
  updateEveCount();
}
function updateEveCount(){
  const ec = document.getElementById('eveCount'); if(!ec) return;
  const m = loadMarks(), n = EVE.filter(e=>m['e:' + e.id]).length;
  ec.textContent = `Сделано ${n} из ${EVE.length}`;
}
function toolCard(id, title, fill){
  const c = el('article', 'tool'); c.id = 'tool-' + id;
  c.appendChild(el('h4', null, title)); fill(c); return c;
}

/* ---------------- фотобудка ---------------- */
function buildBooth(box){
  box.appendChild(el('h4', null, '📸 Фотобудка'));
  box.appendChild(el('p', 'fun-sub', 'Четыре кадра подряд с отсчётом — и праздничная фотополоска. Можно и из готовых фото.'));
  const stage = el('div', 'booth-stage');
  const video = el('video'); video.playsInline = true; video.muted = true; video.autoplay = true;
  const count = el('div', 'booth-count');
  const ph = el('div', 'booth-ph', 'Камера выключена');
  stage.appendChild(video); stage.appendChild(ph); stage.appendChild(count);
  box.appendChild(stage);
  const row = el('div', 'tool-row');
  const cam = el('button', 'btn', 'Включить камеру'); cam.type = 'button';
  const shoot = el('button', 'btn primary', 'Снять 4 кадра'); shoot.type = 'button'; shoot.disabled = true;
  const up = el('label', 'btn'); up.textContent = 'Из галереи';
  const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.multiple = true; file.hidden = true; up.appendChild(file);
  row.appendChild(cam); row.appendChild(shoot); row.appendChild(up);
  box.appendChild(row);
  const result = el('div', 'booth-result'); box.appendChild(result);
  let stream = null;
  cam.addEventListener('click', async ()=>{
    if(stream){ stream.getTracks().forEach(t=>t.stop()); stream = null; video.srcObject = null; ph.hidden = false; cam.textContent = 'Включить камеру'; shoot.disabled = true; return; }
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast('Камера недоступна в этом браузере — выберите фото из галереи'); return; }
    try{
      stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'user', width:{ ideal:960 }, height:{ ideal:720 } }, audio:false });
      video.srcObject = stream; ph.hidden = true; cam.textContent = 'Выключить камеру'; shoot.disabled = false;
    }catch(e){ toast('Нет доступа к камере — выберите фото из галереи'); }
  });
  shoot.addEventListener('click', async ()=>{
    shoot.disabled = true; const shots = [];
    for(let i=0; i<4; i++){
      for(let s=3; s>0; s--){ count.textContent = s; await wait(800); }
      count.textContent = '✨'; stage.classList.add('flashing');
      const c = document.createElement('canvas'); c.width = video.videoWidth || 640; c.height = video.videoHeight || 480;
      const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(video, 0, 0, c.width, c.height);
      shots.push(c); await wait(250); stage.classList.remove('flashing'); count.textContent = '';
      await wait(350);
    }
    showStrip(result, shots); shoot.disabled = false;
  });
  file.addEventListener('change', async ()=>{
    const fs = [...file.files].slice(0, 4); if(!fs.length) return;
    const imgs = await Promise.all(fs.map(f=>new Promise(res=>{ const im = new Image(); im.onload = ()=>res(im); im.onerror = ()=>res(null); im.src = URL.createObjectURL(f); })));
    showStrip(result, imgs.filter(Boolean)); file.value = '';
  });
}
const wait = ms => new Promise(r=>setTimeout(r, ms));
function cover(g, img, x, y, w, h){
  const iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
  const s = Math.max(w/iw, h/ih), sw = w/s, sh = h/s;
  g.drawImage(img, (iw - sw)/2, (ih - sh)/2, sw, sh, x, y, w, h);
}
function makeStrip(frames){
  const W = 600, pad = 30, fw = W - pad*2, fh = Math.round(fw*.72), head = 120, foot = 110;
  const H = head + frames.length*(fh + 18) - 18 + foot;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0F2B23'; g.fillRect(0, 0, W, H);
  for(let i=0; i<90; i++){ g.fillStyle = `rgba(247,239,221,${.15 + Math.random()*.4})`; g.beginPath(); g.arc(Math.random()*W, Math.random()*H, Math.random()*2.2 + .5, 0, Math.PI*2); g.fill(); }
  g.strokeStyle = '#D9B45B'; g.lineWidth = 3; g.strokeRect(12, 12, W - 24, H - 24);
  g.fillStyle = '#F7EFDD'; g.font = 'italic 44px Georgia, serif'; g.textAlign = 'center';
  g.fillText('С Новым 2027!', W/2, 78);
  frames.forEach((f, i)=>{
    const y = head + i*(fh + 18);
    g.fillStyle = '#F7EFDD'; g.fillRect(pad - 6, y - 6, fw + 12, fh + 12);
    cover(g, f, pad, y, fw, fh);
  });
  const s = getRoomState();
  const title = (s && s.room && s.room.title) || 'Новогодний стол';
  const d = new Date();
  g.fillStyle = '#D9B45B'; g.font = 'italic 26px Georgia, serif';
  g.fillText(title, W/2, H - foot + 52);
  g.fillStyle = 'rgba(247,239,221,.7)'; g.font = '16px system-ui, sans-serif';
  g.fillText(d.toLocaleDateString('ru-RU', { day:'numeric', month:'long', year:'numeric' }), W/2, H - foot + 80);
  // гирлянда сверху
  const cols = ['#C6403C', '#5A8F4A', '#F2762E', '#D9B45B', '#6B8FB0'];
  for(let i=0; i<11; i++){ const x = 40 + i*(W - 80)/10, y = 104 + Math.sin(i/10*Math.PI)*8; g.fillStyle = cols[i%5]; g.beginPath(); g.ellipse(x, y, 6, 8, 0, 0, Math.PI*2); g.fill(); }
  return c;
}
function showStrip(box, frames){
  box.innerHTML = '';
  if(!frames.length) return;
  const c = makeStrip(frames);
  const img = el('img', 'booth-strip'); img.alt = 'Фотополоска'; img.src = c.toDataURL('image/jpeg', .9);
  const a = el('a', 'btn primary', 'Скачать фотополоску'); a.href = img.src; a.download = 'novyj-god-2027.jpg';
  box.appendChild(img); box.appendChild(a);
}

/* ---------------- обратный отсчёт и сценарий ---------------- */
function tick(){
  const cd = document.getElementById('funCountdown'); if(!cd) return;
  const now = new Date(), ny = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
  let s = Math.max(0, Math.floor((ny - now)/1000));
  const isNewYearMorning = now.getMonth()===0 && now.getDate()===1;
  const d = Math.floor(s/86400); s -= d*86400; const h = Math.floor(s/3600); s -= h*3600; const m = Math.floor(s/60); s -= m*60;
  cd.innerHTML = '';
  if(isNewYearMorning){ cd.appendChild(el('div', 'cd-label', 'С Новым годом! 🎉')); return; }
  [[d, 'дн'], [h, 'ч'], [m, 'мин'], [s, 'сек']].forEach(([v, u])=>{ const b = el('div', 'cd-box'); b.appendChild(el('b', null, String(v).padStart(2, '0'))); b.appendChild(el('span', null, u)); cd.appendChild(b); });
  cd.appendChild(el('div', 'cd-label', `до ${ny.getFullYear()} года`));
  // в канун подсвечиваем текущий пункт сценария
  if(now.getMonth()===11 && now.getDate()===31){
    const mins = now.getHours()*60 + now.getMinutes();
    let cur = null;
    document.querySelectorAll('#fun-plan li').forEach(li=>{ const [hh, mm] = li.dataset.time.split(':').map(Number); const t = (hh < 6 ? hh + 24 : hh)*60 + mm; li.classList.remove('now'); if(t <= mins) cur = li; });
    if(cur) cur.classList.add('now');
  }
}

window.Fun = {
  show(){ if(!built) build(); tick(); clearInterval(countdownTimer); countdownTimer = setInterval(tick, 1000); },
  hide(){ clearInterval(countdownTimer); },
  rebuild(){ built = false; },
  data:{ GAMES, PHOTO, EVE, PLAN, SOURCES },
  _makeStrip:makeStrip,
};
})();
