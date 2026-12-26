# Этап 3. Сопоставление: цвета темы, переменные темы, глобальные основы

Каналы изменения A–F — см. `02-vuetify-style-sources.md`. Роли S / B / M / F — см. `01-figma-inventory.md`.
Исходные предпосылки: Vuetify 4.2, blueprint `md3` используется. SASS (каналы C, D) пока не используется, но может использоваться в будущем. Такие параметры помечены **«SASS-кандидат»**: сейчас это M, при включении SASS — S.

Порядок слияния темы: дефолты Vuetify → blueprint → конфиг приложения (`framework.ts:48`, `theme.ts:249`).

> Конфиг docs — это тема сайта документации. Из значений Lenta в нём только `primary` и `on-surface` светлой темы. Поэтому сравнение значений ниже показывает, что придётся перезаписать при синхронизации, а не ошибки в Figma.

## A. Цвета темы

Как менять на фронте: `createVuetify({ theme: { themes: { light: { colors: { <имя>: '#hex' } }, dark: { … } } } })`. Результат — `--v-theme-<имя>` и классы `bg-/text-/border-<имя>`; цвет можно передать в prop `color="<имя>"` любого компонента.

| Figma `schemes/…` | Vuetify `colors.…` | Роль | Сейчас во Vuetify (light / dark) | Figma (light / dark) |
|---|---|---|---|---|
| `primary` | `primary` | **S** | `#3545E1` / `#2196F3` | `#3545e1` / `#b1c5ff` |
| `secondary` | `secondary` | **S** | `#5CBBF6` / `#424242` | `#5b5e72` / `#c2c5dd` |
| `tertiary` | `tertiary` (кастомный) | **S** | `#E57373` / `#E57373` | `#70557c` / `#f8e1ff` |
| `error` | `error` | **S** | `#b3261e` (md3) / `#CF6679` | `#ad2d49` / `#ff6d84` |
| `info` | `info` | **S** | `#2196F3` / `#2196F3` | → `secondary` |
| `success` | `success` | **S** | `#4CAF50` / `#4CAF50` | `#2a6a3d` / `#84d898` |
| `warning` | `warning` | **S** | `#FB8C00` / `#FB8C00` | `#9d4100` / `#ffb68c` |
| `surface` | `surface` | **S** | `#fffbfe` (md3) / `#212121` | `#fbf9f9` / `#0f0e0d` |
| `surface-bright` | `surface-bright` | **S** | `#fafafa` / `#474747` | `#fbf9f9` / `#2e2c2b` |
| `on-surface` | `on-surface` | **S** | `#343231` / авто | `#343231` / `#e8e5e4` |
| `on-primary`, `on-secondary`, `on-tertiary`, `on-error`, `on-info`, `on-success`, `on-warning`, `on-surface-bright` | те же `on-*` | **S** (задавать явно) | авто: белый или чёрный по контрасту (`theme.ts:313–325`) | оттенки, не чисто белый/чёрный |
| `default`, `on-default` | — | **?** | цвета нет; компоненты без `color` используют `surface` / `on-surface` | `→neutral-40` / `→neutral-70` |
| `*-container`, `on-*-container` (14) | — | **F → S-кандидат** | можно добавить как кастомные цвета: `color="primary-container"` даст фон контейнера и текст `on-primary-container` | |
| `*-fixed*`, `inverse-*`, `surface-dim`, `surface-container-*` (22) | — | **F** | стандартные компоненты Vuetify их не используют; можно добавить как кастомные цвета, если понадобятся | |
| `outline`, `outline-variant` | — | **F** | рамки во Vuetify — `border-color` × `border-opacity` | |
| `shadow` | переменная `shadow-color` (канал B) | **S** | `#000000` | `#000000` |
| `scrim` | — | **?** | проверю на компонентах с оверлеем (VDialog, VNavigationDrawer) | |

Почему `on-*` нужно задавать явно. Автоматический `on-*` у Vuetify бывает только белым или чёрным, а в Figma это тонированные цвета. В двух случаях автомат даже выбирает другую сторону: в тёмной теме `error` `#ff6d84` получит белый текст вместо `#490015`, `default` `#b0aaa6` — белый вместо `#342f2c`. Проверено функцией `hasLightForeground` из `util/colorUtils.ts:295`.

Множитель состояний (`overlay-multiplier`, `theme.ts:269`), посчитан для цветов Figma:
- `primary`, `secondary`, `tertiary`, `info`, `success`, `warning`, `error`, `default` — **×2** в обеих темах;
- `surface`, `surface-bright` — **×1**.

Отсюда простое правило для Figma: на заливке акцентного цвета все state-opacity удваиваются, на surface остаются как есть. Подробно — на этапе 4.

## B. Переменные темы

Как менять: `theme.themes.<light/dark>.variables.<имя>` → `--v-<имя>`. Любой ключ попадает в CSS-переменную (`theme.ts:273–277`).

| Figma | Vuetify `variables.…` | Роль | Значения совпадают с дефолтами Vuetify? |
|---|---|---|---|
| `vuetify-variables/border-color`, `border-opacity` | те же | **S** | да |
| `vuetify-variables/high-emphasis-opacity`, `medium-emphasis-opacity`, `disabled-opacity` | те же | **S** | да (L/D) |
| `vuetify-variables/idle-`, `hover-`, `focus-`, `selected-`, `activated-`, `pressed-`, `dragged-opacity` | те же | **S** | да (L/D) |
| `vuetify-variables/theme-kbd`, `theme-on-kbd`, `theme-code`, `theme-on-code` | те же | **S** (низкий приоритет) | да |
| `schemes/shadow` | `shadow-color` | **S** | да |

## C. Производные цвета Figma (зеркала, M)

| Figma | Что это во Vuetify | Совпадает? |
|---|---|---|
| `text/primary` | `on-surface` × `high-emphasis-opacity` | **Нет.** В Figma база — `#000`/`#fff`, во Vuetify — `on-surface` (`#343231`). Во Vuetify текст будет `#343231` 87 %, в Figma — чёрный 87 % |
| `text/secondary` | `on-surface` × `medium-emphasis-opacity` | то же |
| `text/disabled` | `on-surface` × `disabled-opacity` | то же |
| `border/divider` | `border-color` × `border-opacity` | да (`#0000001f`) |
| `elevation/outlined` | то же, что divider (на белом фоне ≈ `#e0e0e0`) | визуально да, но в Light задан непрозрачным цветом |
| `tonal/*` | underlay: цвет × `activated-opacity` (`_variant.sass`) | да (12 %), но 12 не связано с `activated-opacity` |
| `states/disabled/filled`, `button/disabled-filled` (46 / 46.15) | `$button-disabled-overlay / $button-disabled-opacity` (`VBtn.sass:126`) | да; **SASS-кандидат** |
| `states/disabled/nonfilled`, `button/disabled-nonfilled` (26) | `$button-disabled-opacity` | да; **SASS-кандидат** |

## D. Глобальные основы (не тема)

| Figma | Vuetify | Как менять | Роль | Совпадает? |
|---|---|---|---|---|
| Эффекты `elevation/1–5` | `$shadow-key` + `$shadow-ambient`, уровни 1–5 (`_elevations.scss`) | цвет: `variables.shadow-color`; прозрачность: `variables.shadow-key-opacity` (0.3) и `shadow-ambient-opacity` (0.15) — runtime, т. к. в SASS это `var(--v-…, fallback)`; геометрия — только SASS | **M** (геометрия), **S-кандидат** (opacity) | **да, один в один**; в Figma цвет и opacity не привязаны к переменным |
| Эффекты `elevation-OLD/1–24` | — (MD2, во Vuetify 4 уровней 0–5) | — | **F** (устарело) | — |
| `radius/none` 0, `lg` 8, `xl` 24 | `$rounded`: `0`, `lg`, `xl` | prop `rounded` (канал E); значения — SASS `$border-radius-root` / `$rounded` | **M**, SASS-кандидат | да |
| `radius/sm` 4 | `$rounded.sm` = 2 | | | **нет** (2 ≠ 4) |
| `radius/xs` 4 | — (нет `xs`) | | **?** | — |
| `radius/rounded` 500 | `pill` 9999px | | **M** | визуально да |
| — | default / `md` 4, `circle` 50 %, `shaped` | | нет в Figma | |
| `spacing/1–12` (шаг 8) | `$spacer` 4px, утилиты `ma-1…16` | SASS `$spacer` | **M**, SASS-кандидат | соответствие `spacing/n` = утилита `n×2` (`spacing/1` = `pa-2`). Нечётных шагов Vuetify (4, 12, 20 px…) в Figma нет |
| `breakpoints/*` 444 / 600 / 900 / 1200 / 1536 | `display.thresholds` + SASS `$grid-breakpoints`: 600 / 840 / 1145 / 1545 / 2138 | JS: `createVuetify({ display })`; CSS — только SASS | сейчас **F** (значения MUI) | **нет** |
| `dialog/size-*` 444 / 600 / 900 / 1200 | те же числа, что брейкпоинты MUI | prop `max-width` (канал E) | **F** | — |
| `typography/fontFamily` Roboto | `--v-font-body` / `--v-font-heading` (CSS-переменные), SASS `$body-font-family` | CSS-переменная в стилях приложения — без SASS | **S** | да |
| Текстовые стили `text/h1…caption` (MD2) | `$typography`: 15 ролей MD3 (`display-large … label-small`) | SASS `$typography`; классы `text-<роль>` | **F** (не соответствуют) | **нет** |
| Компонентные текстовые стили `button/*` и др. | размер из `$typography.label-large` + шкала `size` | | разбираются покомпонентно | `button/default` 14 / Medium = `label-large` — да |
| `typography/fontSize/*`, `fontWeight/*`, `lineHeight/*` | шкалы нет, есть только роли `$typography` | — | **B** (только Figma) | — |
| `colors-m3/*`, `colors-m2/*` | `colors-m2` ≈ `vuetify/util/colors` (JS-константы, не тема) | — | **B** | — |

## E. Во Vuetify меняется, а в Figma переменной нет

| Параметр Vuetify | Канал | Нужен ли в Figma |
|---|---|---|
| `colors.background` | A | **Да.** Фон `v-app`, отличается от `surface` |
| `colors.surface-light`, `surface-variant`, `on-surface-variant` | A | Да, если используются компоненты, которые на них опираются (проверю на компонентах; например, VTooltip) |
| `colors.primary-darken-1`, `secondary-darken-1`; `variations` | A | Нет, если фронт их не использует |
| `variables.theme-on-dark`, `theme-on-light` | B | Нет, если все `on-*` заданы явно |
| `variables.elevation-overlay-color`, `elevation-overlay-opacity-step` | B | Проверить: используются в `tools/_elevation.sass` |
| `variables.highlight-opacity` | B | Только для labs `VHighlight` |
| `variables.shadow-key-opacity`, `shadow-ambient-opacity` (нет в дефолтах, но читаются с fallback) | B | Да, если тени будут синхронизироваться |
| `--v-font-heading` | CSS | Да, если шрифт заголовков отличается |
| `display.mobileBreakpoint` (`lg`) | F | Нет (поведение, не стиль) |
| SASS: `$font-size-root`, `$line-height-root`, `$border-radius-root`, `$typography` | C | При переходе на SASS |

## Решения (ответы дизайнера, 2026-10-27)

1. **`schemes/default` — нейтральный цвет компонентов без `color`** (например, chips).
   - Во Vuetify такого цвета темы нет. Компонент без `color` в вариантах tonal / outlined / text наследует `currentColor`, то есть цвет текста родителя. В приложении это `on-background` × `high-emphasis-opacity` (`VApp/_variables.scss:6`), на карточках — `on-surface` × `high-emphasis-opacity`. У VChip вариант по умолчанию `tonal` (`VChip.tsx:110`), underlay = `currentColor` × `activated-opacity`. В вариантах elevated / flat фон берётся из SASS `$chip-background` = `surface-variant`, текст — `on-surface-variant` (`VChip/_variables.scss:7, 14`).
   - Сейчас `schemes/default` (`#625d5a`) не совпадает с тем, что даёт Vuetify (`#343231` × 87 %).
   - Два варианта:
     - **(а) Зеркало.** `default` в Figma = `on-surface` / `on-background` × `high-emphasis-opacity`. На фронте ничего не меняется.
     - **(б) Свой цвет.** Добавить в тему кастомный цвет `default` / `on-default` и включить его через `defaults: { VChip: { color: 'default' } }`. Тогда цвет синхронизируется (S), но меняет поведение «наследую цвет родителя».
   - Выбор — на этапе 5.
2. **Роли MD3 (контейнеры, `surface-container-*` и т. д.) — скорее нужны.** Записываются в конфиг темы как кастомные цвета (канал A) → роль **S**. Кастомные цвета не применяются компонентами автоматически: их используют через `color="…"`, классы `bg-…` или `defaults`.
3. **Типографика должна совпадать с Vuetify 4.** Текстовые стили `text/h1…caption` нужно привести к ролям `$typography` (`display-large … label-small`) — это зеркало (**M**), SASS-кандидат. 
4. **Брейкпоинты привести к Vuetify 4** (600 / 840 / 1145 / 1545 / 2138, плюс `xxl`) → роль **M**. На фронте они меняются через `display.thresholds`; SASS `$grid-breakpoints` — SASS-кандидат.

Добавлено в E: в Figma нет `on-background`.
