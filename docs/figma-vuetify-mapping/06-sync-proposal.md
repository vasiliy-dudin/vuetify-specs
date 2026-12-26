# Этап 6. Синхронизация переменных с фронтом

**Исходные условия:**
- Токены живут в отдельном репозитории [`lenta-cs-design-tokens`](https://github.com/vasiliy-dudin/lenta-cs-design-tokens):
  - `src/*.json` → `merge-tokens` → `dist/tokens.json`;
  - `build-theme` → `dist/vuetify-theme.js`.
- Формулы считает плагин Figma Computed Variables. Light / Dark — отдельные значения в `$value`; нужны и другие темы.
- На фронте используются только стандартные способы Vuetify: `createVuetify`. SASS — возможно, в будущем.

Что изучено (файлы скачаны с `main` 2026-10-27, ничего не запускалось): `README.md`, `vuetify-theme.config.js`, `scripts/merge-tokens.js`, `scripts/vuetify-theme/{build,selectTokens,resolveValues}.ts`, `src/1-semantic.json`, `src/4-basic.json`, `dist/*`.

## 1. Принцип: у каждой роли своё направление

| Роль | Направление | Владелец | Как поддерживается |
|---|---|---|---|
| **S** | **JSON → фронт** | дизайнер | `build-theme` |
| **M** | **Vuetify → JSON** | Vuetify | вручную; при обновлении Vuetify сверять по выгрузке `vuetify-tokens-extractor` |
| **B** | внутри JSON | дизайнер | `_`-хелперы или `$scope: []` |
| **F** | нет | дизайнер | — |

Фронт не получает обратно вычисленные «зеркала» (`tonal`, состояния, `text/*`), которые Vuetify и так считает сам.

## 2. Что синхронизировать

Текущий конфиг уже следует нужному правилу: **две группы целиком** — `schemes` → `colors`, `vuetify-variables` → `variables`. Это совпадает с ролями S из этапов 3–5, менять подход не нужно.

Не синхронизируются: `tonal`, `text`, `border`, `button`, `states`, `radius`, `spacing`, `breakpoints`, типографика, компонентные группы (покомпонентно), палитры. Причины — этапы 3–5.

## 3. Что поправить в существующем пайплайне

| # | Проблема | Почему это важно | Правка |
|---|---|---|---|
| 1 | **Префиксы правил `Semantic.*` не совпадают с ключом коллекции `Theme`** в `src/1-semantic.json` и `dist/tokens.json`. `selectTokens` молча пропускает несовпавшие токены | при следующем `build-theme` тема будет содержать только `extra`: все цвета Figma пропадут **без ошибки**. Текущий `dist/vuetify-theme.js`, судя по всему, собран до переименования | `prefix: 'Theme.schemes'`, `'Theme.vuetify-variables'`; так же в закомментированных `rename` / `exclude`. Плюс проверка: если правило не выбрало ни одного токена — ошибка сборки |
| 2 | `schemes/shadow` уходит в `colors.shadow`, а Vuetify читает тень из `variables['shadow-color']` | цвет тени из Figma не применяется (сейчас совпадает с дефолтом `#000`) | правило `{ prefix: 'Theme.schemes.shadow', target: 'variables' }` + `rename: { 'Theme.schemes.shadow': 'shadow-color' }`. Более длинный префикс выигрывает, `rename` обходит ошибку «пустое имя» |
| 3 | `extra.light.colors.background` задан, а в `dark` — нет | в тёмной теме фон приложения будет дефолтным `#121212` | `background` / `on-background` — токены в `schemes` (Р4) и убрать из `extra` |
| 4 | `extra` содержит 10–14 цветов фронта, которых нет в Figma (см. ниже) | это изменяемые параметры Vuetify без переменных Figma (п. 1 задачи); их значения никто не сверяет с макетом | разобрать по таблице ниже |
| 5 | Шрифт не синхронизируется | | правило для `Basic.typography.fontFamily` → `variables['font-body']`. Переменные темы выводятся и в `:root` (`theme.ts:415`), `$body-font-family` = `var(--v-font-body, 'Roboto', sans-serif)` — шрифт меняется без SASS |
| 6 | Нужны темы кроме Light / Dark | `modes` в конфиге поддерживает любое число тем | добавить режим в коллекцию `Theme` в Figma и строку в `modes`. Для токенов без значения в новом режиме нужен fallback, иначе — ошибка. Как сейчас ведёт себя resolver, я не проверял |

Цвета из `extra` — сейчас только во фронте:

| Цвет | Light / Dark | Что это, судя по значению | Предложение |
|---|---|---|---|
| `table-surface` | `#FBF9F9` / `#0F0E0D` | = `schemes/surface` | алиас на `surface` в токенах или убрать |
| `secondary-darken-2` | `#5B5E72` / `#5B5E72` | = `schemes/secondary` (Light) | алиас или убрать |
| `primary-darken-1`, `secondary-darken-1`, `error-darken-1` | только Light | вариации Vuetify, значения не из текущей палитры (`#5E43A3` — фиолетовый из старого primary) | проверить использование во фронте; вероятно, наследие |
| `error-text`, `alert-warning` | | компонентные цвета | перенести в компонентные группы токенов, когда дойдём до VAlert |
| `defaultLayout`, `baseLayout`, `actionLayout` | | фоны раскладки | вероятно, `background` / `surface-container-*`; уточнить с разработчиком |
| `defaultIcon`, `menuIcon`, `darken` | | цвета иконок | вероятно, `on-surface` × emphasis; уточнить |

## 4. Порядок применения

1. Правки пайплайна 1–3. Без п. 1 следующая сборка темы сломает фронт.
2. Р7, Р4, Р3 из `05-recommendations.md` (токены). После Р3 `schemes/default` станет алиасом `on-surface`; это безопасно — фронт получает разрешённое значение.
3. Разбор `extra` вместе с разработчиком (п. 4).
4. Проверка: `build-theme` → подключить тему → `vuetify-tokens-extractor` → сравнить `_theme.json` с `tokens.json`; экран VBtn сравнить с макетом.

## 5. На будущее: SASS

Если разработчик включит SASS (`styles.configFile`), `build-theme` можно расширить вторым выходом — `settings.scss` из отдельной группы, например `_sass/*`. SASS-кандидаты (`$border-radius-root`, `$rounded`, `$typography`, `$spacer`, `$grid-breakpoints` + `display.thresholds`, `$button-disabled-*`, `$button-colored-disabled`, `$shadow-key` / `$shadow-ambient`) тогда станут S. До этого `_sass/*` — просто хелперы для формул плагина (Р2); числа те же, переход ничего не ломает.
