# Этап 4. VBtn: слои, состояния, сопоставление с Figma

**Источники:**
- код `components/VBtn/*`, `styles/tools/_states.sass`, `_variant.sass`;
- замеры computed styles в живом превью docs (`localhost:8095`, светлая тема, конфиг docs + blueprint `md3`). Замер — headless Chromium, скрипт в scratchpad. На странице создавалась разметка `.v-btn` с нужными классами; hover — реальным наведением мыши;
- Figma: страница Button, компоненты `Button NEW` (Color × Variant × State = 90) и `Button / base` (Size × Density = 15).

## 1. Как устроена кнопка во Vuetify

| Слой DOM | Что рисует | Чем задаётся |
|---|---|---|
| `.v-btn` | фон, цвет текста (`currentColor`), тень, рамка, скругление, opacity всего элемента | цвет: класс `bg-<color>` (elevated / flat) или `text-<color>` (остальные); вариант; SASS `$button-*` |
| `.v-btn__underlay` | только tonal: `currentColor` × `activated-opacity` | `_variant.sass` |
| `.v-btn__overlay` | состояния: `currentColor` × opacity состояния | `_states.sass` |
| `::after` | фокус-рамка 2px `currentColor` × 0.25 × multiplier | `VBtn.sass:47–58`, захардкожено |
| `.v-btn__content` | текст, иконки; при loading opacity 0 + VProgressCircular | |

Ключевое: **overlay и underlay всегда красятся цветом текста** (`currentColor`), меняется только их opacity.

## 2. Замеры в превью

| Вариант | Фон | Текст | Overlay (покой / hover) | Underlay | multiplier | Прочее |
|---|---|---|---|---|---|---|
| flat primary | `#3545e1` | `#fff` | 0 / **0.08** | — | **2** | тень уровня 0 |
| elevated primary | `#3545e1` | `#fff` | 0 / (0.08) | — | 2 | тень `0 1px 2px .3, 0 1px 3px 1px .15` = уровень 1 |
| tonal primary | прозрачный | `#3545e1` | 0 / **0.04** | 0.12 | 1 | |
| outlined primary | прозрачный | `#3545e1` | 0 / (0.04) | — | 1 | рамка 1px `currentColor` |
| text primary | прозрачный | `#3545e1` | 0 / (0.04) | — | 1 | |
| flat без цвета | `#fffbfe` (surface) | `#343231` × 0.87 | 0 / **0.04** | — | 1 | |
| tonal без цвета | прозрачный | `#343231` | 0 / … | 0.12 | 1 | нейтральная кнопка |
| **flat primary disabled** | **`#3545e1`** | `#fff` | **0.4615** (белый) | — | 2 | тени нет, opacity элемента 1 |
| outlined primary disabled | прозрачный | `#3545e1` | 0 | — | 1 | **opacity элемента 0.26** |

Общие параметры (для всех): высота 36, padding 16 (= 36 / 2.25), radius 24 (`rounded="xl"` из `md3`), шрифт 14 / 500 / letter-spacing 0.1px (= `label-large`).

Выводы из замеров:
- **multiplier берётся от заливки, на которой лежит overlay.** У flat / elevated это свой `bg-<color>`; у tonal / outlined / text — фон родителя (на surface = 1). Поэтому hover у заливной цветной кнопки — 8 %, у остальных — 4 %.
- **Disabled у заливной кнопки остаётся цветной.** Фон primary, сверху белый overlay 46 %. Это поведение `$button-colored-disabled: true` (значение по умолчанию, `VBtn/_variables.scss:8`). CSS с серым фоном (`VBtn.sass:111–126`) перекрывается классом `bg-primary`. Серой кнопка станет только при `$button-colored-disabled: false` — SASS-кандидат.
- **Pressed как отдельного состояния у VBtn нет.** Нажатие показывается ripple-анимацией (`v-ripple`). `pressed-opacity` используется только в VSlider. Состояние `active` (кнопка выбрана в группе / toggle) = overlay × `activated-opacity` (+ hover / focus).

## 3. Сопоставление с Figma

| Аспект | Figma сейчас | Vuetify | Статус |
|---|---|---|---|
| Структура | один слой: заливка/обводка на `Button / base` | 4 слоя (корень, underlay, overlay, focus-рамка) | нет overlay / underlay |
| Варианты | Default, Elevated, outlined, tonal, text | elevated (по умолчанию), flat, tonal, outlined, text, plain | «Default» в Figma = **flat**; нет plain |
| Цвета | Primary, Secondary, Info, Warning, Error, Success | любой цвет темы + без цвета | нет tertiary и **нейтральной кнопки без цвета** |
| Состояния | Default, Disabled, Loading | + hover, focus (overlay + рамка), active | **нет hover / focus / active** |
| Elevated, тень | эффект `elevation-OLD/3` (MD2) | уровень 1, при hover — 2 (`$button-elevation`) | **не совпадает**; нужен `elevation/1` / `elevation/2` |
| Tonal | заливка `tonal/primary` (primary + 12 %) | underlay `currentColor` × `activated-opacity` | визуально совпадает |
| Outlined | обводка 1px `schemes/primary` | рамка `thin` `currentColor` | совпадает |
| Disabled, без заливки | opacity всего компонента = `button/disabled-nonfilled` (26) | opacity элемента 0.26 | **совпадает** |
| Disabled, заливной | opacity всего компонента = `button/disabled-filled` (46.15) | opacity 1; overlay цвета текста × 0.4615 | значение верное, **но применено не к тому слою**: в Figma полупрозрачна вся кнопка (просвечивает фон под ней), во Vuetify кнопка непрозрачна и высветлена overlay-ем |
| Loading | текст opacity 0 + `Progress / Circular` | content opacity 0 + VProgressCircular | совпадает |
| Скругление | `radius/rounded` (500) | 24px (`$rounded.xl` из blueprint) | на высоте ≤ 48 визуально одинаково; x-large (52) во Vuetify уже не полная «пилюля» |
| Размеры / density | 20 / 28 / 36 / 44 / 52; density −8 / −12 | `$size-scale` 8, `$button-density` 0 / −2 / −3 × 4px | **совпадает** |
| Текст | стиль `button/default`: Roboto Medium 14 | `label-large`: 14 / 500 / 0.1px | совпадает (letter-spacing не проверял) |
| Цвет текста заливной | `schemes/on-primary` `#f8faff` | авто `#fff` (on-primary не задан в конфиге docs) | см. этап 3: `on-*` задавать явно |

**Переменные Figma, которые использует кнопка:** `schemes/<color>`, `schemes/on-<color>`, `tonal/<color>`, `radius/rounded`, `button/disabled-filled`, `button/disabled-nonfilled`, `typography/fontFamily`, `typography/fontWeight/Medium`, `text/primary` (в `Button / base`).
Переменные `vuetify-variables/*-opacity` и `states/disabled/*` кнопкой не используются.

## 4. Подход: многослойные состояния в Figma (п. 3 задачи)

> **Отклонено дизайнером:** повторять слои Vuetify в компонентах Figma не будем. Актуальный подход — `05-recommendations.md`, Р1 (одна дополнительная заливка на том же слое, цвет считает плагин Figma Computed Variables). Раздел оставлен для истории.

**Принцип.** Повторить в базовом компоненте только те слои Vuetify, которые несут состояние, и назвать их так же, как классы Vuetify. Каждое состояние — это opacity одного слоя, привязанная к переменной, а не отдельный заранее посчитанный цвет. Тогда связь «слой Figma ↔ элемент DOM ↔ параметр Vuetify» читается прямо из макета.

Структура `Button / base`:

```
Button / base            fill = цвет фона (bg-<color> | surface | нет), effect = elevation/N
├─ v-btn__underlay       fill = цвет текста, opacity = tonal: activated-opacity, иначе 0
├─ v-btn__overlay        fill = цвет текста, opacity = состояние × multiplier
├─ focus-ring (::after)  stroke 2px = цвет текста, opacity = 0.25 × multiplier, виден только в Focus
└─ v-btn__content        текст + иконки (opacity 0 в Loading)
```

Значения opacity слоя `v-btn__overlay`:

| State | Vuetify | multiplier ×1 (tonal / outlined / text на surface) | ×2 (flat / elevated цветной) |
|---|---|---|---|
| Default | 0 | 0 | 0 |
| Hover | `hover-opacity` × m | 0.04 | 0.08 |
| Focus | `focus-opacity` × m (+ рамка) | 0.12 | 0.24 |
| Active | `activated-opacity` × m | 0.12 | 0.24 |
| Disabled (заливной) | `$button-disabled-overlay / $button-disabled-opacity` | 0.4615 | 0.4615 |
| Disabled (остальные) | overlay 0, opacity корня 0.26 | — | — |

**Как убрать «×2» из головы дизайнера.** Предлагается небольшая отдельная коллекция `state-layer` с двумя режимами: `×1` и `×2`. Переменные: `hover`, `focus`, `activated`, `focus-ring`.
- В режиме `×1` значения — ссылки на `vuetify-variables/*-opacity`, они меняются вместе с темой.
- В режиме `×2` — числа (0.08, 0.24…), потому что в переменных Figma нельзя умножить ссылку на число (по моим сведениям; это нужно проверить в текущей версии Figma).

Заливные варианты переключают коллекцию в режим `×2` на уровне варианта компонента, остальные остаются в `×1`. Переменная = параметр Vuetify, режим = multiplier, формула — в описании переменной.

**Объём вариантов.** Добавление State = Hover / Focus / Active даёт 6 цветов × 6 вариантов × 6 состояний = 216 вариантов. Чтобы не раздувать набор, состояние лучше держать на уровне `Button / base`, а не дублировать по цветам. Как именно — решается на этапе 5.

## 5. Итог для списков задачи

- **Соответствуют изменяемым параметрам Vuetify:** `schemes/<color>`, `on-<color>` (канал A); `tonal/*` — зеркало от `activated-opacity` (B); `button/disabled-*` — зеркала `$button-disabled-*` (SASS-кандидат).
- **Соответствуют неизменяемому:** фокус-рамка 2px × 0.25, transitions, multiplier (вычисляется по яркости цвета).
- **Нет во Vuetify:** «Default» как отдельного варианта (это flat), тени MD2 `elevation-OLD/*`.
- **Есть во Vuetify, нет в Figma:** hover / focus / active, вариант plain, кнопка без цвета (нейтральная), `tertiary`, hover-тень уровня 2, `$button-colored-disabled` (цветной или серый disabled), `$button-plain-opacity` 0.62.
