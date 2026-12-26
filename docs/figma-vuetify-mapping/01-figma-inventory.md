# Этап 1. Инвентаризация переменных Figma

Источник: файл `Design-System` (`o0JCm10a0Qv8xvCxZOnAIE`), чтение через Plugin API, 2026-10-27.
Сверка с Vuetify — только по названиям, по `packages/vuetify/src/composables/theme.ts` (v4.2.0) и `blueprints/md3.ts`. Детальная сверка значений и способов изменения — этапы 2–4.

## Коллекции

| Коллекция | Режимы | Переменных | Примечание |
|---|---|---|---|
| `Theme` | Light, Dark | 146 | В задаче названа `theme` |
| `Basic` | Value | 441 | В задаче названа `global` |

Стили: 36 текстовых, 29 эффектов (`elevation/1–5` — 2 тени, `elevation-OLD/1–24` — 3 тени), 0 стилей заливки.

Чего нет ни у одной переменной: `codeSyntax` (связь с CSS/кодом), описаний (кроме `typography/fontSize/*`). Почти все переменные имеют scope `ALL_SCOPES`.

## Условные обозначения ролей

- **S** — синхронизируется с фронтом (во Vuetify есть изменяемый параметр с тем же смыслом)
- **B** — строительный блок для других переменных
- **M** — зеркало стиля Vuetify, который вычисляется или не меняется (воспроизводит, но не управляет)
- **F** — только Figma (во Vuetify аналога нет)
- **?** — нужно проверить на этапах 2–4

Роли предварительные. «Ссылок» — сколько других переменных ссылаются на данную. Применение к слоям не проверялось.

## Коллекция `Theme`

| Группа | Кол-во | Суть | Ссылок | Роль | Комментарий |
|---|---|---|---|---|---|
| `schemes/*` основные: primary, secondary, tertiary, info, success, warning, error, surface + `on-*` | 16 | Цвета темы | 0–2 | **S** | Есть в теме Vuetify (`tertiary` — кастомный цвет в конфиге docs). `on-*` во Vuetify генерируются автоматически, если не заданы (`theme.ts:316`) |
| `schemes/surface-bright`, `schemes/shadow` | 2 | | 0 | **S?** | `surface-bright` есть в теме Vuetify; `shadow` соответствует переменной темы `shadow-color` |
| `schemes/default`, `on-default` | 2 | Нейтральный цвет компонента | 1 | **?** | Цвета `default` в теме Vuetify нет; вероятно, соответствует `on-surface`/`currentColor` |
| `schemes/*-container`, `on-*-container` | 14 | MD3-контейнеры | 0–2 | **F / S-кандидат** | В теме Vuetify нет; можно добавить как кастомные цвета темы |
| `schemes/*-fixed*`, `inverse-*`, `outline*`, `scrim`, `surface-dim`, `surface-container-*` | 26 | Остальные роли MD3 | 0 | **F / S-кандидат** | То же |
| `tonal/*` | 8 | `schemes/<color>` + opacity 12 % | 0 | **M** | Повторяет underlay варианта `tonal` (`currentColor` × `--v-activated-opacity`). Opacity 12 захардкожена, а не взята из `activated-opacity` |
| `text/primary`, `secondary`, `disabled` | 3 | Чёрный/белый 87 / 60 / 38 % | 4 / 0 / 0 | **M / B** | Во Vuetify это `on-surface` × `high/medium-emphasis-opacity`, `disabled-opacity`. В Figma база — чистый чёрный, а `schemes/on-surface` = `#343231` |
| `border/divider` | 1 | `#000` 12 % | 1 | **M** | = `border-color` × `border-opacity` |
| `elevation/outlined` | 1 | `#e0e0e0` / → divider | 0 | **?** | |
| `radius/*` | 6 | 0, 4, 4, 8, 24, 500 | 0 | **S?** | `sm` = `xs` = 4. Сверить с SASS-картой `$rounded` |
| `states/disabled/*` | 2 | 46 / 26 | 0 | **?** | Дублирует `button/disabled-*` |
| `vuetify-variables/*` | 16 | Переменные темы Vuetify | 0–1 | **S** | Значения Light/Dark совпадают с дефолтами `theme.ts:168–233`. В Figma нет: `shadow-color`, `theme-on-dark`, `theme-on-light`, `elevation-overlay-color`, `elevation-overlay-opacity-step`, `highlight-opacity`. Opacity-переменные не используются ни одной другой переменной |
| Компонентные: `appBar`, `alert/*`, `avatar`, `backdrop`, `breadcrumbs`, `button`, `chips/*`, `dialog/*`, `snackbar`, `stepper`, `scrollbar`, `input/*`, `switch`, `table`, `tooltip`, `rating` | 50 | Значения компонентов | 0 | **? (часто F)** | Многие значения — из MUI-кита, не из Vuetify: alert `#e5f6fd`/`#014361`, tooltip `#616161e5`, snackbar `#323232`, rating `#ffb400`. Разбираю покомпонентно |

## Коллекция `Basic`

| Группа | Кол-во | Суть | Ссылок | Роль | Комментарий |
|---|---|---|---|---|---|
| `colors-m3/*` | 144 | 8 тональных палитр × 18 тонов: primary, secondary, tertiary, error, neutral, neutral-variant, warning, success | только 4 тона neutral | **B** (по замыслу) | `schemes/*` почти не ссылаются на палитру — заданы hex-ом, и значения уже разошлись (`schemes/primary` `#3545e1` ≠ `primary-40` `#3444e0`). Палитры `info` нет |
| `colors-m2/*` | 252 | 18 палитр MD2 × 14 тонов | только `grey` (13) | **B / F** | Соответствует `vuetify/util/colors`, но во Vuetify это просто JS-константы, не тема |
| `spacing/1–12` | 12 | Шаг 8 px | 0 | **S?** | Сверить со шкалой отступов Vuetify (SASS `$spacer`, утилиты `ma-*`) |
| `breakpoints/*` | 5 | 444 / 600 / 900 / 1200 / 1536 | 0 | **S?** | Похожи на брейкпоинты MUI. Сверить с `display.thresholds` Vuetify |
| `typography/fontFamily` | 1 | Roboto | 0 | **S?** | Привязана к текстовым стилям |
| `typography/fontSize/*`, `fontWeight/*`, `lineHeight/*` | 27 | Tailwind-подобная шкала | 0 | **B** | `lineHeight/*` имеют пустой scope (скрыты из пикеров). `fontSize` привязан только к `text/body1` |

## Стили

| Стили | Суть | Роль | Комментарий |
|---|---|---|---|
| `text/h1–h6`, `body1/2`, `subtitle1/2`, `overline`, `caption` | Шкала MD2 | **?** | Сверить с типографикой Vuetify 4 (SASS `$typography`, классы `text-*`) |
| `button/*`, `chips`, `input/*` и т. п. (компонентные) | | **?** | Покомпонентно |
| `elevation/1–5` | Тени MD3 (2 слоя) | **S? / M** | По форме совпадают с тенью VBtn в выгрузке экстрактора. Сверить с уровнями elevation Vuetify 4 |
| `elevation-OLD/1–24` | Тени MD2 (3 слоя) | **F** (устаревшие?) | |

## Замечания, найденные по ходу

1. `schemes/default-container`, Dark = `#7b2b00`. Это `colors-m3/warning-30`, оранжевый. Похоже на ошибку.
2. Дубли: `states/disabled/*` ↔ `button/disabled-*` (46 и 46.15); `radius/sm` = `radius/xs`.
3. Опечатки или нарушения стиля имён: `switch/knowFillDisabled`, `input/filled/Color`, `dialog/size-lg` (800, стоит между `m` и `l`).
4. Значения в формате «ссылка + opacity» (`tonal/*`, `input/*`, `table/bg-striped`) ссылаются на `schemes/*`, `text/primary`, `vuetify-variables/border-color`. Числовую opacity в них нельзя связать с `vuetify-variables/*-opacity`: если Vuetify поменяет `activated-opacity`, Figma этого не узнает.
5. Отличия от текущего конфига docs (`packages/docs/src/plugins/vuetify.ts`): `primary` и `on-surface` совпадают; `secondary` в конфиге `#5CBBF6`, а в Figma `#5b5e72`. `surface` во Vuetify приходит из blueprint `md3` (`#fffbfe`), а в Figma `#fbf9f9`. Подробно — на этапе 3.
6. В Figma нет цветов темы Vuetify `background`, `surface-light`, `surface-variant`, `on-surface-variant`, `primary-darken-1`, `secondary-darken-1`.

## Приложение: все переменные `Theme`, кроме `schemes/*`

Формат: `имя: Light / Dark` (одно значение — одинаково в обоих режимах; `→` — ссылка; `+N%` — ссылка с opacity).

```
text/primary: #000000de / #ffffff        text/secondary: #00000099 / #ffffffb2     text/disabled: #00000061 / #ffffff61
tonal/{primary,secondary,info,warning,error,success,default,tertiary}: →schemes/<same> +12%
border/divider: #0000001f / #ffffff1f    elevation/outlined: #e0e0e0 / →border/divider
radius/none 0, sm 4, xs 4, lg 8, xl 24, rounded 500
states/disabled/filled 46, nonfilled 26
vuetify-variables/border-color #000000/#ffffff, border-opacity .12, high-emphasis .87/1, medium-emphasis .60/.70,
  disabled .38/.50, idle .04/.10, hover .04, focus .12, selected .08, activated .12, pressed .12/.16, dragged .08,
  theme-kbd #eeeeee/#424242, theme-on-kbd #000/#fff, theme-code #f5f5f5/#343434, theme-on-code #000/#ccc
appBar/defaultFill →grey/100 / #ffffff
alert/info color #014361/#b8e7fb bg #e5f6fd/#071318; success #1e4620/#cce8cd bg #edf7ed/#0c130d
alert/warning color #ff8840 bg #fff4e5/#191207; error #5f2120/#f4c7c7 bg #fdeded/#160b0b
avatar/fill →grey/400 / →grey/600       backdrop/fill #00000080            breadcrumbs/collapseFill →grey/100 / →grey/600
button/disabled-filled 46.15, disabled-nonfilled 26
chips/disabled-opacity 30; chips/font-size x-small 10, small 12, default 14, large 16, x-large 18
dialog/size-xs 444, s 600, m 900, l 1200, lg 800
snackbar/fill #323232/#ffffff            stepper/connector →grey/400 / →grey/600   scrollbar/bg →grey/200 / →grey/700
input/filled/bg #00000009 / →text/primary +4%;  bg-hover #00000012 / +8%;  bg-focus #00000023 / +16%
input/filled/border #00000054 / →text/primary +38%;  border-hover #000000c1 / +87%;  border-focus →text/primary
input/filled/border-disabled →schemes/on-surface +38%;  input/filled/Color →schemes/default / #ffffff
input/outlined/border, border-hover — как у filled;  border-focus →text/primary
input/disabled-opacity 38;  input/standard/border #0000006b/#ffffff6b, border-hover #000/#fff
switch/knobFillEnabled →grey/50 / →grey/300;  slideFill #000000 / #ffffff61;  knowFillDisabled →grey/100 / →grey/600
table/bg-striped →vuetify-variables/border-color +4%
tooltip/fill #616161e5                   rating/enabledBorder #0000003b/#ffffff3b, activeFill #ffb400
```

Значения `schemes/*` (60 шт.) и палитр будут в таблице сопоставления на этапе 3.
