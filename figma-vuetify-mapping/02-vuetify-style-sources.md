# Этап 2. Откуда берутся стили во Vuetify 4.2 и чем их менять

Источник — исходники `packages/vuetify/src` (v4.2.0). Объём: тема, глобальные настройки, VBtn.
Учитываются только стандартные способы кастомизации, которые будет использовать фронт: опции `createVuetify` и файл SASS-настроек.

## 1. Каналы изменения

| # | Канал | Где задаётся на фронте | Когда применяется | Что даёт в DOM |
|---|---|---|---|---|
| A | **Цвета темы** `theme.themes.<light/dark>.colors` | `createVuetify({ theme })` | runtime | `--v-theme-<name>: r,g,b`, классы `bg-<name>`, `text-<name>`, `border-<name>` |
| B | **Переменные темы** `theme.themes.<…>.variables` | `createVuetify({ theme })` | runtime | `--v-<name>` (hex → `r, g, b`, числа — как есть) |
| C | **Глобальные SASS-переменные** (`vuetify/settings`) | `settings.scss` + `styles.configFile` в vite-plugin-vuetify (docs: `features/sass-variables.md:59–72`) | сборка | вшиваются в CSS |
| D | **SASS-переменные компонентов** (`$button-*` и т. п.) | тот же `settings.scss` | сборка | вшиваются в CSS |
| E | **Defaults / blueprint** — значения props по умолчанию | `createVuetify({ defaults, blueprint })` | runtime | классы на элементе (`v-btn--variant-*`, `rounded-xl`, `bg-primary`…) |
| F | **Пороги display** `display.thresholds` | `createVuetify({ display })` | runtime | JS-брейкпоинты (`useDisplay`) |

Важно:
- A и B меняются без пересборки CSS. Для каждого режима они задаются отдельно, что естественно ложится на режимы Light/Dark в Figma.
- C и D работают только при сборке Vuetify из SASS с `configFile`. При подключении готового `vuetify/styles` (CSS) они не действуют.
- F и SASS `$grid-breakpoints` (C) — два независимых места. Их нужно держать равными вручную.

## 2. Тема (каналы A, B)

Код: `composables/theme.ts`.

- **Стандартные цвета** (`theme.ts:153–166`): `background`, `surface`, `surface-bright`, `surface-light`, `surface-variant`, `on-surface-variant`, `primary`, `primary-darken-1`, `secondary`, `secondary-darken-1`, `error`, `info`, `success`, `warning`.
- **Кастомные цвета** можно добавлять с любым именем, например `tertiary` в конфиге docs. Для каждого генерируются CSS-переменная и утилиты (`theme.ts:265–270, 431–443`). Так в тему Vuetify можно добавить роли MD3 (`primary-container` и т. п.), если они нужны во фронте.
- **`on-*`**: если не задан явно, Vuetify вычисляет его по контрасту: `theme-on-dark` или `theme-on-light` (`theme.ts:313–325`). Значит, `on-*` в Figma — это S, только если фронт задаёт его явно. Иначе это M (вычисляется).
- **`--v-theme-<name>-overlay-multiplier`** — вычисляемое значение, задать его нельзя. Если яркость цвета > 0.18, в светлой теме множитель = 1, иначе 2; в тёмной теме наоборот (`theme.ts:261–270`). Класс `bg-<name>` выставляет `--v-theme-overlay-multiplier` элементу (`theme.ts:437`).
- **Variations** (`variations: { colors, lighten, darken }`) — автоматические оттенки `<name>-lighten-N` / `-darken-N`. В конфиге docs не используются.
- **Переменные темы** (`theme.ts:168–191` light, `211–234` dark): `border-color`, `border-opacity`, `shadow-color`, `high/medium-emphasis-opacity`, `disabled-opacity`, `idle/hover/focus/selected/activated/pressed/dragged-opacity`, `theme-kbd`, `theme-on-kbd`, `theme-code`, `theme-on-code`, `theme-on-dark`, `theme-on-light`, `elevation-overlay-color`, `elevation-overlay-opacity-step`, `highlight-opacity`.
- **Blueprint `md3`** (`blueprints/md3.ts:118–129`) задаёт только `primary`, `secondary`, `tertiary`, `error`, `surface` светлой темы. Цвета из конфига приложения перекрывают его, а `surface` в конфиге docs не задан, поэтому берётся `#fffbfe` из blueprint.

## 3. Глобальные SASS-настройки (канал C)

Файл: `styles/settings/_variables.scss`, `_elevations.scss`.

| Параметр | Значение по умолчанию | Строка | Что зависит |
|---|---|---|---|
| `$border-radius-root` | 4px | 24 | вся карта `$rounded` |
| `$rounded` | `0`, `sm` = root×0.5 (2), default/`md` = root (4), `lg` ×2 (8), `xl` ×6 (24), `pill` 9999px, `circle` 50%, `shaped` | 101–113 | классы `rounded-*`, prop `rounded` |
| `$spacer` | 4px, 16 шагов | 115–116 | утилиты `ma-*`, `pa-*`, `ga-*` (шаг 4 px) |
| `$size-scale` / `$size-scales` | 8px; x-small −2 … x-large +2 | 355–362 | prop `size` у компонентов |
| `$grid-breakpoints` | xs 0, sm 600, md 840, lg 1145, xl 1545, xxl 2138 | 134–143 | CSS-брейкпоинты; JS — `composables/display.ts:88–95` (те же значения) |
| `$body-font-family` | `var(--v-font-body, 'Roboto', sans-serif)` | 20 | весь текст |
| `$heading-font-family` | `var(--v-font-heading, $body-font-family)` | 203 | display / headline / title-large |
| `$font-size-root`, `$line-height-root` | 1rem, 1.5 | 21–22 | |
| `$typography` | 15 ролей MD3: `display/headline/title/body/label` × `large/medium/small` | 117–… | классы `text-*`, размеры шрифтов компонентов |
| `$states` | ссылки на `var(--v-<state>-opacity)` | 88–99 | все состояния (связывает C с B) |
| `$shadow-key`, `$shadow-ambient` | 6 уровней (0–5), 2 тени на уровень, цвет `--v-shadow-color` × `--v-shadow-key-opacity` (0.3) / `--v-shadow-ambient-opacity` (0.15) | `_elevations.scss:3–31` | prop `elevation`, классы `elevation-*` |
| `$border-color-root` | `rgba(var(--v-border-color), var(--v-border-opacity))` | 23 | рамки (связывает C с B) |

`--v-font-body` и `--v-font-heading` в исходниках Vuetify нигде не задаются. Это точка расширения для CSS приложения, по умолчанию берётся Roboto.

## 4. VBtn (каналы D, E)

Файлы: `components/VBtn/_variables.scss`, `VBtn.sass`, `styles/tools/_variant.sass`, `_states.sass`.

**Слои DOM:** корень `.v-btn` (фон, цвет, тень, рамка), `.v-btn__overlay` (состояния), `.v-btn__underlay` (только tonal), `::after` (фокус-рамка), `.v-btn__content`.

**SASS-переменные (D), значимые для дизайна:**
`$button-height` 36px, `$button-border-radius` = root (4px), `$button-rounded-border-radius` = `$rounded.xl`, `$button-font-size` / `-font-weight` / `-text-letter-spacing` = `label-large`, `$button-text-transform` none, `$button-padding-ratio` 2.25, `$button-elevation` (default 1, hover 2, active 1), `$button-density` (0 / −2 / −3), `$button-plain-opacity` .62, `$button-disabled-opacity` .26, `$button-disabled-overlay` .12, `$button-colored-disabled` true, `$button-background` = surface, `$button-color` = on-surface × high-emphasis.

**Props (E), задаются через `defaults`:** `color`, `base-color`, `variant` (elevated / flat / tonal / outlined / text / plain), `size`, `density`, `rounded`, `elevation`. Blueprint `md3` ставит VBtn `color: 'primary'`, `rounded: 'xl'` (`md3.ts:21–24`).

**Вычисляемые (M, напрямую не задаются):**

| Эффект | Формула | Где |
|---|---|---|
| Hover | opacity overlay = `hover-opacity` × `overlay-multiplier` (1 или 2 в зависимости от яркости цвета) | `_states.sass` |
| Focus | `focus-opacity` × multiplier; + рамка `::after` 2px `currentColor` × 0.25 × multiplier | `_states.sass`, `VBtn.sass:47–58` |
| Active | `activated-opacity` (+ hover/focus) × multiplier | `_states.sass` |
| Tonal | underlay `currentColor` × `activated-opacity` | `_variant.sass` |
| Outlined | рамка `thin solid currentColor` | `_variant.sass` |
| Disabled (text/outlined/tonal) | весь элемент × `$button-disabled-opacity` (0.26) | `VBtn.sass:99–105` |
| Disabled (elevated/flat) | фон surface, текст on-surface × 0.26, overlay opacity = 0.12 / 0.26 = **0.4615** | `VBtn.sass:111–126` |

Отсюда:
- `button/disabled-nonfilled` = 26 в Figma → это `$button-disabled-opacity`.
- `button/disabled-filled` = 46.15 → это `$button-disabled-overlay / $button-disabled-opacity`. Обе переменные Figma — зеркала SASS-переменных: M или S через D.
- **Hover/focus на тёмном цвете (например, `primary` `#3545e1`) удваивается**: 0.04 × 2 = 8 %. Фиксированный процент в Figma будет верен только для одного класса цветов.

**Захардкожено (не меняется стандартно):** `0.25` для фокус-рамки (`VBtn.sass:58`), толщина фокус-рамки 2px, transitions `.2s`, множители иконок `18/21`, `24/21` (`VBtn.sass:169–177`).

## 5. Выводы для сопоставления

1. **Синхронизировать можно в основном каналы A и B (тема) и E (defaults).** У них есть естественные режимы и runtime-применение. C и D (SASS) меняются только через сборку: это константы, а не темы.
2. **Состояния компонентов строятся из небольшого набора переменных.** Это переменные темы `*-opacity`, SASS-константы компонента и вычисляемый `overlay-multiplier`. Каждое состояние в Figma можно описать формулой из этих параметров.
3. **Явные расхождения Figma и Vuetify 4:**
   - типографика: MD2 (`h1…caption`) против MD3 (`display…label`);
   - брейкпоинты: MUI 444 / 600 / 900 / 1200 / 1536 против 600 / 840 / 1145 / 1545 / 2138;
   - отступы: шаг 8 против 4;
   - `radius/sm`: 4 против 2.
