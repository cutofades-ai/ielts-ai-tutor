// Формат теории: "# " заголовок, "- " пункт, "> " пример, "! " типичная ошибка, остальное — абзац. **жирный** поддерживается.
export const TOPICS = [
{id:"be",lvl:"A1",t:"Глагол to be",f:"am/is/are, отрицания и вопросы",th:`# Формы
- I **am**, he/she/it **is**, you/we/they **are**. Краткие формы: I'm, he's, they're.
- Отрицание: am not, isn't, aren't. Вопрос — инверсия: Are you ready?
# Когда используем
- Имя, возраст, профессия, национальность, состояние, местоположение.
> She is a doctor. We aren't at home. Is he your brother?
! I am agree → I agree (agree — обычный глагол, to be не нужен).
! She has 20 years → She is 20.`},
{id:"articles",lvl:"A1",t:"Артикли a / an / the",f:"a, an, the и нулевой артикль",th:`# a / an
- **a** перед согласным звуком (a book, a university), **an** перед гласным звуком (an hour, an apple). Важен звук, а не буква.
- Используем с исчисляемыми существительными в единственном числе, когда предмет назван впервые или один из многих.
# the
- Конкретный или уже упомянутый предмет, единственный в своём роде (the sun), превосходная степень (the best), реки, моря, горные цепи, страны во мн.ч. (the Alps, the USA).
# Нулевой артикль
- Неисчисляемые и множественное число в общем смысле: Water is important. Children need love. Большинство стран и городов, языки, виды спорта, приёмы пищи.
> I saw a man. The man was tall.
! I like the music (вообще) → I like music.`},
{id:"plurals",lvl:"A1",t:"Множественное число, this/that",f:"plural nouns, irregular plurals, this/these/that/those",th:`# Образование
- Обычно +s (cats). После s, x, ch, sh — +es (boxes). Согласная + y → ies (city → cities). f/fe → ves (knife → knives).
- Исключения: man → men, woman → women, child → children, person → people, foot → feet, tooth → teeth, mouse → mice.
# Указательные местоимения
- this/these — рядом, that/those — вдали.
> These books are mine. Those people are tourists.
! peoples → people (уже мн.ч.). informations, advices, news, furniture не имеют мн.ч.`},
{id:"present_simple",lvl:"A1",t:"Present Simple",f:"Present Simple: факты, привычки, расписания",th:`# Форма
- I/you/we/they + V; he/she/it + V**s/es**. Отрицание: don't/doesn't + V. Вопрос: Do/Does + подлежащее + V.
# Использование
- Регулярные действия, факты, расписания, постоянные ситуации.
- Маркеры: always, usually, often, sometimes, never, every day.
> She works in a bank. Water boils at 100°C. Do you play tennis?
! He don't like → He doesn't like.
! Does she works? → Does she work? (после does/did глагол без -s).`},
{id:"pronouns",lvl:"A1",t:"Местоимения и притяжательные",f:"personal, object and possessive pronouns, 's",th:`# Местоимения
- Субъектные: I, you, he, she, it, we, they. Объектные: me, you, him, her, it, us, them.
# Притяжательные
- Перед существительным: my, your, his, her, its, our, their. Самостоятельные: mine, yours, his, hers, ours, theirs.
- Притяжательный падеж: John's car, the students' books.
> This is my book. This book is mine.
! it's (it is/has) ≠ its (принадлежность). your/you're, their/they're/there — разные слова.`},
{id:"there_is",lvl:"A1",t:"There is/are, some/any",f:"there is/there are, some, any",th:`# There is / there are
- there is — единственное число и неисчисляемые; there are — множественное. Отрицание: there isn't/aren't. Вопрос: Is there...? Are there...?
# some / any
- some — в утверждениях; any — в отрицаниях и вопросах. В просьбах и предложениях тоже some: Would you like some tea?
> There are some apples. Are there any shops nearby?
! There is many people → There are many people.`},
{id:"can_imperative",lvl:"A1",t:"Can и повелительное наклонение",f:"can/can't, imperatives",th:`# can / can't
- can + глагол без to, форма одна для всех лиц. Умение, возможность, разрешение, просьба. Вопрос: Can you...?
# Повелительное
- Глагол без подлежащего: Open the window. Отрицание: Don't + V. Вежливо: Please...
> I can swim. She can't drive. Don't be late!
! She cans → She can. I can to swim → I can swim.`},
{id:"present_cont",lvl:"A2",t:"Present Continuous",f:"Present Continuous vs Present Simple, stative verbs",th:`# Форма
- am/is/are + V-ing. Правописание: make → making, run → running, lie → lying.
# Использование
- Действие в момент речи (I'm reading), временная ситуация (I'm staying with friends), договорённости на ближайшее будущее (We're meeting at six), раздражающие повторы с always.
# Глаголы состояния
- В continuous обычно не используются: know, like, love, want, need, understand, believe, belong, prefer.
> I'm working from home this week.
! I am knowing → I know. I'm wanting → I want.`},
{id:"past_simple",lvl:"A2",t:"Past Simple",f:"Past Simple regular and irregular verbs",th:`# Форма
- Правильные: +ed (worked, studied, stopped). Неправильные: go → went, see → saw, have → had, make → made, take → took, buy → bought, write → wrote.
- Отрицание и вопрос: didn't / did + V1.
# Использование
- Завершённое действие в прошлом, обычно с указанием времени: yesterday, last year, in 2019, two days ago.
> Did you go out last night? I didn't see him.
! I didn't went → I didn't go. Did you saw → Did you see.`},
{id:"countable",lvl:"A2",t:"Исчисляемые/неисчисляемые, кванторы",f:"countable and uncountable nouns, much/many/few/little",th:`# Неисчисляемые
- water, money, advice, information, news, furniture, luggage, progress, research, knowledge, traffic, equipment. Нет мн.ч., глагол в ед.ч.
# Кванторы
- many/few/a few + исчисляемые; much/little/a little + неисчисляемые; a lot of/some/any — оба типа.
- few/little = почти нет (негативно); a few/a little = немного (нейтрально).
> There isn't much traffic. How many students are there?
! many informations → much information. a research → a piece of research.`},
{id:"comparatives",lvl:"A2",t:"Степени сравнения",f:"comparatives and superlatives",th:`# Образование
- Короткие прилагательные: -er / -est (taller, the tallest); big → bigger; happy → happier.
- Длинные (2+ слога): more / the most beautiful.
- Исключения: good → better → best, bad → worse → worst, far → further → furthest.
# Конструкции
- than — сравнение; as ... as — равенство; not as ... as — неравенство.
> London is bigger than Paris. It is the most expensive city.
! more better → better. the most tallest → the tallest.`},
{id:"future_basic",lvl:"A2",t:"Будущее: will, going to",f:"will vs going to vs Present Continuous for future",th:`# will
- Спонтанные решения, предсказания, обещания, предложения помощи: I'll help you.
# going to
- Заранее принятые планы и предсказания по видимым признакам: Look at those clouds — it's going to rain.
# Present Continuous
- Договорённости с временем и местом: I'm seeing the dentist at 5.
> I'm going to study medicine.
! After if/when/as soon as — настоящее время, не will: If it rains, we'll stay.`},
{id:"prepositions_tp",lvl:"A2",t:"Предлоги времени и места",f:"prepositions of time and place: at, on, in, for, since",th:`# Время
- **at** — точное время (at 5, at night); **on** — дни и даты (on Monday, on 5 May); **in** — месяцы, годы, сезоны, части дня (in May, in 2020, in the morning).
- for + период (for two years); since + начало (since 2019).
# Место
- **at** — точка (at the bus stop); **on** — поверхность (on the table); **in** — внутри (in the box, in London).
> I was born in 1998, on 5 May, at 6 a.m.
! depend of → depend on. arrive to → arrive at/in.`},
{id:"adverbs",lvl:"A2",t:"Наречия",f:"adverbs of frequency, manner and degree",th:`# Частотности
- always, usually, often, sometimes, rarely, never стоят перед основным глаголом и после to be: She is never late.
# Образа действия
- Прилагательное + ly: quick → quickly. Исключения: good → well, fast → fast, hard → hard (hardly = едва).
# Степени
- very, quite, really, too (слишком), enough (после прилагательного: big enough).
> He drives carefully. It's too cold to swim.
! She speaks English good → well.`},
{id:"modals_oblig",lvl:"A2",t:"Must, have to, should",f:"must, have to, should, mustn't, don't have to",th:`# Различия
- **must** — внутренняя необходимость, сильный совет; **have to** — внешнее обязательство (правило, закон); **should / ought to** — совет.
- **mustn't** — запрет; **don't have to** — нет необходимости (значения разные!).
> You mustn't smoke here. You don't have to come.
! must to go → must go. He must goes → He must go.`},
{id:"present_perfect",lvl:"B1",t:"Present Perfect",f:"Present Perfect vs Past Simple, for/since, already/yet/ever",th:`# Форма
- have/has + V3 (past participle).
# Использование
- Жизненный опыт: I've been to Japan. Результат сейчас: I've lost my keys. Период до сих пор: for/since. Слова: just, already, yet, ever, never, so far, recently.
# Present Perfect или Past Simple
- Если названо конкретное время в прошлом (yesterday, in 2010, last week) — только Past Simple.
> I've lived here for five years / since 2019. Have you ever tried sushi?
! I have seen him yesterday → I saw him yesterday.`},
{id:"past_cont_perfect",lvl:"B1",t:"Past Continuous и Past Perfect",f:"Past Continuous, Past Perfect, when/while",th:`# Past Continuous
- was/were + V-ing — процесс в момент в прошлом или фон: I was reading when he called. while — длительное действие, when — короткое.
# Past Perfect
- had + V3 — действие до другого прошлого действия: When I arrived, the film had already started.
# Рассказ в прошлом
- Past Simple — основные события, Past Continuous — фон, Past Perfect — то, что было раньше.
> She was cooking while he was watching TV.
! After he has left, I... → After he had left, I...`},
{id:"cond01",lvl:"B1",t:"Условные 0 и 1 типа",f:"zero and first conditional, unless, when, as soon as",th:`# Zero conditional
- If + Present, Present — общие истины: If you heat ice, it melts.
# First conditional
- If + Present, will + V — реальное будущее: If it rains, we'll stay home.
# Важно
- После if/when/unless/as soon as/before/until — Present, не will. unless = if not.
> Unless you hurry, you'll miss the train.
! If I will see him → If I see him.`},
{id:"passive_simple",lvl:"B1",t:"Страдательный залог (основы)",f:"passive voice in different tenses",th:`# Форма
- be + V3. Время передаёт be: is made, was built, will be done, has been sent, is being repaired.
# Когда используем
- Исполнитель неизвестен, неважен или очевиден; научный и формальный стиль; описание процессов в Writing Task 1.
- by + исполнитель — только если он важен.
> The bridge was built in 1990. Glass is made from sand.
! It was happened → It happened. Непереходные глаголы (happen, occur, arrive, take place, die) не имеют passive.`},
{id:"reported_basic",lvl:"B1",t:"Косвенная речь (основы)",f:"reported speech statements and questions, say vs tell",th:`# Сдвиг времён
- Present Simple → Past Simple, am/is/are → was/were, will → would, can → could, Present Perfect → Past Perfect.
- Слова: today → that day, tomorrow → the next day, here → there, now → then.
# say / tell
- tell + объект (He told me), say без объекта (He said that...).
# Вопросы
- Порядок слов утвердительный: She asked where I lived.
> He said he was tired. She asked me if I wanted tea.
! He said me → He told me. She asked where did I live → where I lived.`},
{id:"gerund_inf",lvl:"B1",t:"Герундий и инфинитив",f:"verb patterns: gerund vs infinitive",th:`# Только -ing
- enjoy, avoid, mind, finish, suggest, consider, keep, practise, admit, deny, risk, imagine; после предлогов: interested in learning.
# Только to + V
- want, hope, decide, plan, manage, agree, refuse, promise, afford, learn, expect, would like.
# Разный смысл
- stop doing (прекратить) / stop to do (остановиться, чтобы); remember doing (помнить, что делал) / to do (не забыть сделать); try doing (попробовать) / to do (пытаться).
! I look forward to see → to seeing. I suggest to go → I suggest going.`},
{id:"relative_def",lvl:"B1",t:"Определительные придаточные",f:"defining relative clauses: who, which, that, whose, where",th:`# Слова
- **who** — люди, **which** — вещи, **that** — и то и другое, **whose** — принадлежность, **where** — место, **when** — время.
# Defining
- Без запятых, нужны для смысла. Местоимение-объект можно опустить: The book (that) I read.
> The man who lives next door is a doctor. The city where I grew up...
! The man which → who/that. The man who he lives → The man who lives (подлежащее не дублируем).`},
{id:"questions_tags",lvl:"B1",t:"Вопросы, tags, косвенные вопросы",f:"question forms, question tags, indirect questions",th:`# Вопросы
- С вспомогательным: Where do you live? К подлежащему — без do: Who called you?
# Question tags
- Утверждение → отрицательный tag, отрицание → утвердительный: You're tired, aren't you? She can swim, can't she?
# Вежливые косвенные вопросы
- Порядок слов утвердительный, без do: Could you tell me where the station is?
! Do you know where is the station? → where the station is.`},
{id:"used_to",lvl:"B1",t:"Used to, be used to",f:"used to, would, be/get used to",th:`# used to + V
- Привычка или состояние в прошлом, которых больше нет: I used to smoke. Отрицание: didn't use to.
# be/get used to + V-ing
- Привыкнуть: I'm used to getting up early. I'm getting used to the climate.
# would
- Повторяющиеся действия в прошлом (но не состояния): We would play football every day.
! I used to living → I used to live / I'm used to living.`},
{id:"cond23",lvl:"B2",t:"Условные 2, 3 типа и смешанные",f:"second, third and mixed conditionals, inversion",th:`# Second
- If + Past Simple, would + V — нереальное настоящее/будущее: If I had more time, I would travel. С be — were: If I were you...
# Third
- If + Past Perfect, would have + V3 — нереальное прошлое: If she had studied, she would have passed.
# Mixed
- If I had taken that job, I would be rich now.
# Инверсия (формально)
- Had I known, I would have come. Were he here, ... Should you need help, ...
! If I would have time → If I had time.`},
{id:"perfect_cont",lvl:"B2",t:"Perfect Continuous",f:"Present/Past Perfect Continuous vs Perfect Simple",th:`# Present Perfect Continuous
- have/has been + V-ing — процесс, длившийся до сих пор, акцент на длительности или видимом результате: I've been working for three hours.
# Perfect Simple и Continuous
- Simple — результат или количество: I've written three emails. Continuous — процесс: I've been writing emails all morning.
# Past Perfect Continuous
- had been + V-ing — длительность до момента в прошлом: She had been waiting for an hour when he arrived.
! I've been knowing him → I've known him (глаголы состояния).`},
{id:"future_adv",lvl:"B2",t:"Продвинутые формы будущего",f:"Future Continuous, Future Perfect, be about to, be likely to",th:`# Future Continuous
- will be + V-ing — процесс в момент в будущем: At 8 o'clock I'll be flying.
# Future Perfect
- will have + V3 — завершится к моменту в будущем: By 2030, the city will have built a new metro.
# Другие способы
- be about to (вот-вот), be due to (по расписанию), be likely/unlikely to, be bound to (непременно).
# Для IELTS
- It is likely that..., X is expected to rise, X is set to double.
> By next year, I will have finished the course.`},
{id:"modals_deduction",lvl:"B2",t:"Модальные: предположения и прошлое",f:"modals of deduction, past modals, should have, needn't have",th:`# Предположение сейчас
- must (уверен, что да), can't (уверен, что нет), may/might/could (возможно): He must be at work.
# В прошлом
- must have + V3, can't have + V3, might have + V3: She can't have left — her coat is here.
# Упрёк, сожаление
- should have + V3 — надо было; needn't have + V3 — зря сделал; could have + V3 — была возможность.
> You should have told me earlier.
! must have to... — после модального глагола не ставим to.`},
{id:"passive_adv",lvl:"B2",t:"Passive: продвинутые формы",f:"reporting passive, causative have/get, passive with modals",th:`# Reporting passive
- It is said/believed/thought that... или He is said to be... / to have been...: It is widely believed that technology improves lives.
# Causative
- have/get + объект + V3 — действие делает кто-то другой: I had my car repaired.
# Пассив с модальными
- must be done, should have been told, can't be explained.
# Пассив + герундий
- She hates being kept waiting.`},
{id:"reported_full",lvl:"B2",t:"Косвенная речь (полная)",f:"reporting verbs, reported commands, modal changes",th:`# Модальные
- will → would, can → could, may → might, must → had to; should/might/would не меняются.
# Приказы и просьбы
- ask/tell/order + объект + to V: She told me to wait.
# Глаголы-посредники
- admit, deny, promise, warn, advise, insist, suggest + -ing/that; accuse sb of doing, apologise for doing, congratulate on.
# Без сдвига времён
- Если сказанное остаётся актуальным: He said he lives in Paris.
! He suggested me to go → He suggested that I go / He suggested going.`},
{id:"relative_adv",lvl:"B2",t:"Придаточные: расширенная тема",f:"non-defining relative clauses, reduced relatives, which referring to a clause",th:`# Non-defining
- С запятыми, дополнительная информация; that не используется: My brother, who lives in Rome, is a pilot.
# which о целой фразе
- He passed the exam, which surprised us.
# Предлог + whom/which
- The person to whom I spoke... (формально).
# Сокращённые
- The man talking to John (who is talking); the report written by Anna (which was written).
! My brother, that lives in Rome → who.`},
{id:"linking",lvl:"B2",t:"Связующие слова (cohesion)",f:"linking words and cohesive devices for IELTS Writing",th:`# Добавление
- moreover, furthermore, in addition, besides.
# Контраст
- however, nevertheless, on the other hand, whereas, while, although/even though; despite/in spite of + существительное/-ing.
# Причина и следствие
- because of, due to, owing to, as a result, consequently, therefore, thus.
# Пример и вывод
- for instance, such as, in particular; In conclusion, To sum up, Overall.
# Пунктуация
- However — после точки или точки с запятой и с запятой после него.
! despite of → despite. Although ..., but ... → Although ..., ... (но не ставим).
! Не используйте один и тот же линкер много раз — это снижает Coherence & Cohesion.`},
{id:"wish",lvl:"B2",t:"Wish, if only, would rather",f:"wish, if only, it's time, would rather",th:`# Настоящее
- wish + Past Simple: I wish I had more time. were для всех лиц: I wish I were taller.
# Прошлое
- wish + Past Perfect: I wish I had studied harder.
# Раздражение
- wish + would: I wish he would stop talking.
# Родственные
- It's time we left. I'd rather you stayed.
! I wish I would have → I wish I had.`},
{id:"comparison_adv",lvl:"B2",t:"Сравнения: продвинутый уровень",f:"the more ... the more, modifiers, twice as ... as",th:`# Конструкции
- The + comparative, the + comparative: The more you practise, the better you get.
- Постепенное изменение: more and more difficult, cheaper and cheaper.
# Усилители
- much/far/a lot/considerably + comparative; slightly/a little; by far the best; easily the largest.
# Кратность
- twice as high as; three times more than; nearly double.
> The figure for Japan was considerably higher than that for Spain.`},
{id:"phrasal",lvl:"B2",t:"Фразовые глаголы",f:"phrasal verbs, separable and inseparable, formal equivalents",th:`# Виды
- Неразделяемые: look after sb. Разделяемые: turn off the light / turn it off (местоимение только внутри). С предлогом: look forward to, put up with, come up with.
# Формальные эквиваленты (для Writing)
- find out → discover, set up → establish, go up → increase, put off → postpone, deal with → address, look into → investigate, carry out → conduct, point out → indicate.
# В Speaking
- Фразовые глаголы уместны и повышают естественность.
! turn off it → turn it off.`},
{id:"task1_lang",lvl:"B2",t:"IELTS Writing Task 1: язык описания",f:"IELTS Task 1 language: trends, comparisons, overview",th:`# Тренды
- Рост: rise, increase, grow, climb. Падение: fall, decline, drop, decrease. Стабильность: remain stable, level off, plateau. Колебания: fluctuate. Пик: peak at.
# Скорость
- sharply, dramatically, steadily, gradually, slightly, marginally.
# Структуры
- There was a sharp rise in X. / X rose sharply. The figure for X; accounted for; the proportion of...
# Сравнение
- nearly twice as high as, three times higher than; by contrast, whereas.
# Overview
- Overall, ... Обязателен, иначе Task Achievement не выше 5. Предлоги: from ... to; between ... and; by 2010; over the period.
! Не пишите мнение и причины — только описание данных.`},
{id:"task2_lang",lvl:"B2",t:"IELTS Writing Task 2: структура и фразы",f:"IELTS Task 2 essay structure and argument language",th:`# Структура
- Introduction: перефразируйте вопрос и дайте тезис. 2 основных абзаца: мысль → объяснение → пример. Conclusion: повторите позицию.
# Фразы
- Some people argue that...; While it is true that...; It could be argued that...; For instance...; This would lead to...; In conclusion, I firmly believe that...
# Типы вопросов
- Opinion, discussion, problem–solution, advantages/disadvantages, two-part.
# Ошибки
- Не отвечаете на все части вопроса; копируете формулировку; слишком общие примеры; меньше 250 слов.`},
{id:"inversion",lvl:"C1",t:"Инверсия",f:"inversion after negative adverbials, conditional inversion",th:`# Отрицательные наречия в начале
- Never have I seen..., Rarely does..., Hardly ... when, No sooner ... than, Not only ... but also, Only after/when/if ..., Little did he know.
- Вспомогательный глагол ставится перед подлежащим.
# Условная инверсия
- Had I known..., Were it not for..., Should you need...
# so / such
- So rapidly did it grow that...
> No sooner had he left than it began to rain.
! No sooner ... when → than.`},
{id:"cleft",lvl:"C1",t:"Эмфаза и расщеплённые предложения",f:"cleft sentences, emphasis, emphatic do",th:`# It-cleft
- It was John who broke the window. It is education that matters most.
# Wh-cleft
- What I need is more time. What surprised me was the price.
# Другие
- The reason I came is that...; All I want is...
# Emphatic do
- I do agree. Используйте умеренно, чтобы не звучать неестественно.`},
{id:"subjunctive",lvl:"C1",t:"Сослагательное наклонение (формально)",f:"formal subjunctive: suggest that he go, it is essential that",th:`# Структура
- suggest/recommend/insist/demand/propose + (that) + подлежащее + V (инфинитив без to): I suggest that he go. It is essential that she be informed.
# should
- Допустимо: It is vital that he should attend.
# Фиксированные формы
- If I were you; Long live...; God save...
# В Writing
- It is advisable that... вместо You should.`},
{id:"participle",lvl:"C1",t:"Причастные обороты",f:"participle clauses: present, past, perfect",th:`# Типы
- Present: Walking home, I met an old friend (одновременные действия).
- Past (пассив): Built in 1900, the bridge is still used.
- Perfect: Having finished, she left (действие раньше).
# Правило
- Подлежащее главного предложения совпадает с логическим подлежащим причастия.
# Висячее причастие — ошибка
- Walking down the street, the tree fell on him. → ...a tree fell on him.
> Having completed the survey, the researchers concluded...`},
{id:"nominalisation",lvl:"C1",t:"Номинализация",f:"nominalisation in academic writing",th:`# Идея
- Глаголы и прилагательные → существительные: increase → an increase, develop → development, important → importance, fail → failure.
# Пример
- People are worried that unemployment is rising. → The rise in unemployment is a cause for concern.
# Зачем
- Повышает лексическую плотность и академичность; часто в Task 2.
# Типичные конструкции
- the growing number of..., a significant reduction in..., the availability of...`},
{id:"hedging",lvl:"C1",t:"Hedging и академический стиль",f:"hedging, formal register, avoiding generalisations",th:`# Смягчение
- may, might, could, tend to, appear to, seem to, is likely to, to some extent, in most cases, generally.
# Избегайте абсолютов
- always/never/all/everyone → many, most, in many cases.
# Безличные формы
- It can be argued that... It is often claimed that...
# Регистр
- Без сокращений и разговорных слов: kids → children, a lot of → numerous/a great deal of, I think → In my opinion / I would argue that.
! Everyone knows that... → It is widely acknowledged that...`},
{id:"dep_prepositions",lvl:"C1",t:"Зависимые предлоги",f:"dependent prepositions with verbs, adjectives, nouns",th:`# Прилагательные
- interested in, good at, responsible for, capable of, aware of, afraid of, dependent on, similar to, different from, famous for, keen on.
# Глаголы
- depend on, rely on, consist of, result in / result from, contribute to, lead to, focus on, benefit from, suffer from, object to.
# Существительные
- increase in, demand for, reason for, solution to, impact/effect on, cause of.
! discuss about → discuss. emphasise on → emphasise. reason of → reason for.`},
{id:"word_formation",lvl:"C1",t:"Словообразование",f:"word formation: prefixes, suffixes, word families",th:`# Суффиксы
- Существительные: -tion, -ment, -ness, -ity, -ance. Прилагательные: -ful, -less, -able, -ive, -ous, -al. Наречия: -ly. Глаголы: -ise, -en, -ify.
# Префиксы
- un-, in-/im-/il-/ir- (отрицание), dis-, mis-, re-, over-, under-, pre-.
# Зачем в IELTS
- Gap-fill в Listening и Reading требует правильной формы слова; в Writing — Lexical Resource.
> economy → economic, economical (бережливый), economist, economically.`},
{id:"ellipsis",lvl:"C2",t:"Эллипсис и подстановка",f:"ellipsis and substitution for cohesion",th:`# Эллипсис
- Опущение повторяющихся слов: She opened the door and (she) went in. He said he would help, and he did.
# Подстановка
- one/ones, do so, so/not: I hope so. I hope not. I think so.
# Зачем
- Звучит естественно и избегает повторов; важно для беглой речи и связности.
! Не опускайте слова, если смысл станет неясным.`},
{id:"concession",lvl:"C2",t:"Уступительные конструкции",f:"advanced concession structures: albeit, notwithstanding, much as",th:`# Структуры
- much as / however much, try as he might, whatever/whoever, be that as it may, albeit + прилагательное, notwithstanding + существительное, granted that, even so, all the same.
- Прилагательное + as + подлежащее + глагол: Tired as she was, she kept working. Strange though it may seem, ...
# В Task 2
- Используйте для баланса: уступка + опровержение.
> Albeit expensive, the programme has proved effective.`},
{id:"style_punct",lvl:"C2",t:"Пунктуация и разнообразие предложений",f:"punctuation and sentence variety for GRA band 7+",th:`# Запятая
- После вводных слов; между независимыми частями с союзом; вокруг non-defining clauses.
# Точка с запятой
- Между двумя связанными независимыми предложениями без союза; перед however.
# Двоеточие и тире
- Двоеточие — пояснение или перечисление; тире и скобки — дополнительная информация.
# Comma splice
- Две независимые части нельзя соединять только запятой: ... → ...; however, ...
# Для Band 7+
- Сочетайте простые, сложносочинённые, сложноподчинённые предложения.`},
];
