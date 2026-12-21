# Аналоги: платные сервисы и открытые проекты

Обновлено: 21 декабря 2026. Цены взяты из открытых источников, ссылки рядом. Тарифы меняются, а у многих компаний цены не опубликованы: где написано «по запросу», мы цену не знаем. Ошибки и свежие цены присылайте через Issues.

Все перечисленные сервисы измеряют одно и то же физическое явление: изменения цвета кожи от пульса (rPPG). Их отличают модели, обработка сигнала, качество проверки и набор заявленных показателей.

## Платные сервисы и стартапы

| Сервис | Что продаёт | Цена (источник) | Что заявляет | Что важно знать |
|---|---|---|---|---|
| **Shen.AI** (Польша) | SDK для приложений, работает на устройстве | Core €500/мес за 500 сканов, Standard €1 000/мес за 1 000, сверх лимита €0,20 за скан ([pricing.shen.ai](https://pricing.shen.ai/), [shen.ai/pricing](https://shen.ai/pricing)). Сторонние каталоги пишут «от €900/мес» ([SourceForge](https://sourceforge.net/software/product/Shen-AI/)) | 30+ показателей | При 500 сканах в месяц выходит около €1 за скан. Страница тарифов может быть старой |
| **Binah.ai** (Израиль) | SDK и API, лицензия за пользователя или за скан | По запросу. В 2022 году пресса писала про ~$30 за пользователя в год при 10 000 пользователей и ~$12 при 100 000 ([MedCity News](https://medcitynews.com/2022/01/turning-the-smartphone-camera-into-a-blood-pressure-monitor/)) | пульс, дыхание, SpO₂, давление, HRV, стресс | Цены трёхлетней давности, актуальные только через отдел продаж |
| **NuraLogix** (Канада): Anura, DeepAffex | Бесплатное приложение Anura Lite, SDK DeepAffex, «умное зеркало» | Anura Lite бесплатно ([App Store](https://apps.apple.com/us/app/anura-lite/id1358813934)). Зеркало: от $899 до $1 699 и $199 в год, источники расходятся ([Tom's Guide](https://www.tomsguide.com/wellness/fitness/the-7-coolest-wellness-gadgets-and-wearables-i-saw-at-mwc-2026), [Scripps](https://www.scrippsnews.com/science-and-tech/a-mirror-that-can-check-your-vitals-and-more-health-tech-at-ces-2024)). SDK по запросу | давление, риски сердечно-сосудистых заболеваний | Анализ идёт в облаке компании |
| **Upvio Vitals AI** (Австралия) | Платформа для телемедицины | $500 за 500 сканов и месяц доступа ([upvio.com](https://upvio.com/vitals-ai)) | пульс, дыхание, HRV, давление | Около $1 за скан |
| **Presage SmartSpectra** (США) | SDK, eSSESSMENT | eSSESSMENT $10 за участника в месяц. SDK по объёму, а с июля 2026 бесплатно для больниц, клиник и учебных заведений ([пресс-релиз](https://www.prnewswire.com/news-releases/presage-technologies-earns-fda-clearance-for-contactless-vital-signs-makes-them-available-for-free-302818692.html), [presagetech.com](https://presagetech.com/)) | пульс и дыхание с допуском FDA | Бесплатно не для всех и не для коммерческих приложений |
| **FaceHeart** (Тайвань, США) | SDK, медицинские решения | По запросу ([CB Insights](https://www.cbinsights.com/company/faceheart/alternatives-competitors)) | допуск FDA | Объём допуска источники описывают по-разному |
| **Lifelight** (Великобритания) | Приложение для NHS и бизнеса | Бесплатный базовый уровень, платные тарифы по запросу ([ToolCentral](https://www.toolcentral.ai/ai-tools/lifelight-2/)) | давление, пульс, дыхание | |
| **Circadify** | Веб-сканер и SDK | Сканер бесплатный ([trycircadify.com](https://trycircadify.com/)), SDK по запросу | пульс, HRV, дыхание | |
| **JustVitals** | Подписка на приложение | $6,99 в месяц или $76,89 в год ([artemiscareinc.com](https://artemiscareinc.com/just-vitals)) | | |
| **VitalLens** (Rouast Labs) | Приложение и API | Приложение бесплатное ([App Store](https://apps.apple.com/us/app/vitallens-heart-rate-monitor/id6472757649)), цену API мы не нашли | пульс и дыхание | Модель закрыта, API облачный |
| **Saqtau AI** (Казахстан) | Приложение для iOS, пилоты в клиниках | Цена не опубликована ([saqtauai.com](https://saqtauai.com/)) | По их видео: r = 0,95, средняя ошибка 3,1 уд/мин, 73% замеров в пределах ±5 уд/мин на 56 людях | Независимой проверки цифр мы не нашли. Исходный код закрыт: репозитории SDD3108/SaqtauAI и SDD3108/Saqtau отвечают 404 |

### Сколько это стоит на практике

| Сценарий | Shen.AI | Upvio | Binah (оценка 2022) | Tamyr |
|---|---|---|---|---|
| Клиника, 500 замеров в месяц | €500 в месяц | $500 в месяц | по запросу | 0 |
| Приложение, 10 000 пользователей | по запросу (тарифы Pro и Enterprise) | по запросу | ~$300 000 в год | 0 |
| Один замер | ~€1 | ~$1 | — | 0, считается на устройстве пользователя |

У Tamyr нет серверов, поэтому один замер ничего не стоит ни нам, ни пользователю. Все вычисления идут в его браузере.

## Открытые проекты

| Проект | Что это | Лицензия | Чем полезен | Ограничения |
|---|---|---|---|---|
| [open-rppg](https://github.com/KegangWangCCNU/open-rppg) | Python-библиотека, 9 архитектур нейросетей | код MIT, веса по лицензиям статей | Лучший набор готовых весов | Python, не браузер |
| [ME-rPPG](https://github.com/KegangWangCCNU/ME-rPPG) | Потоковая нейросеть пульса | MIT, код и веса | Мала (2,5 МБ) и работает в браузере. Её веса стоят в Tamyr | |
| [rPPG-Toolbox](https://github.com/ubicomplab/rPPG-Toolbox) | Исследовательский набор, 36 файлов весов | RAIL (ограничения на применение) | Стандарт для сравнения методов | Нужен GPU, Python |
| [rPPG-Engine](https://github.com/HogwartLegacy/rPPG-Engine) | Движок на C++ со слиянием методов | Apache-2.0 | Подробные замеры точности на UBFC и MCD | C++, не веб |
| [FacePhys](https://github.com/KegangWangCCNU/FacePhys-Release-Archive) | Сильная лёгкая модель | Только академическое использование, внедрение по письменному разрешению | | Нельзя встраивать в продукт без разрешения |
| [tricorder](https://sacha9214.github.io/tricorder/) | Веб-апп: карта сигнала по лицу, режим пальца с фонариком | MIT | Идеи интерфейса | |
| [Vitals](https://github.com/aboodgitawaida/Vitals) | Веб-апп на Pyodide с маленькой сетью | MIT | Калиброванная уверенность | Обучен на MCD-rPPG, поэтому на этом наборе его нельзя честно сравнивать |
| [pulse-glass](https://github.com/shreenipane/pulse-glass) | Веб-апп | MIT | Не показывает число, когда сигнал плохой | |
| [PulseLens](https://pulselens.ai.studio/) | Веб-апп | MIT | HRV, PDF-отчёт | |
| [pulsecanvas](https://thomasaquinas14.github.io/pulsecanvas/) | Веб-демо | MIT | | |
| [Elata SDK](https://github.com/Elata-Biosciences/elata-bio-sdk) | SDK | MIT | | |
| heartbeat-js | Классическая веб-демонстрация | GPL-3.0 | | Copyleft, мы его не используем |

## Чем Tamyr отличается

- Бесплатно навсегда: нет серверов, подписок и лимитов на замеры.
- Видео не покидает устройство и работает офлайн после первого открытия.
- Точность измерена на открытых данных и опубликована вместе со скриптами, их можно перепроверить ([ACCURACY.md](ACCURACY.md), [RESEARCH.md](RESEARCH.md)).
- Когда сигнал плохой, приложение не показывает число, а не выдаёт случайное.
- Мы не заявляем давление, SpO₂, сахар или «стресс»: по видео с обычной камеры эти показатели надёжно не проверены.
- Код MIT: можно встраивать в свои продукты, включая коммерческие.
