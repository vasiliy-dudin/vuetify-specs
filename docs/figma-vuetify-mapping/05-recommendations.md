# Этап 5. Рекомендации по организации переменных Figma

**Ограничения:**
- структуру токенов глобально не меняем;
- многослойную структуру компонентов Vuetify в Figma не повторяем;
- вычисления делает плагин **Figma Computed Variables**. Источник правды — JSON с формулами; переменные Figma — результат Apply.

**Что проверено о плагине** (сайт и README, 2026-10-27):
- выражения `{alias}`, арифметика, `alpha()`, `lighten / darken / saturate / desaturate / hueShift`;
- режимы — `$value` как объект «режим → значение»;
- `$description`, `$scope`;
- ключи с `_` — вспомогательные, в Figma не попадают;
- экспорт Figma → JSON с сохранением алиасов.

**Чего нет в документации:** поддерживается ли `codeSyntax`; остаётся ли связь, если opacity в `alpha()` задана ссылкой на токен. Я предполагаю, что после Apply она записывается числом — это нужно проверить. Смешивания двух цветов (`mix(a, b, %)`) в списке функций нет.

**Что проверено о Figma** (типы Plugin API):
- у заливки к переменной привязывается только `color`, не opacity заливки (`VariableBindablePaintField = 'color'`);
- у эффектов привязываются `color`, `radius`, `spread`, `offsetX`, `offsetY`;
- `codeSyntax` задаётся через `setVariableCodeSyntax`.

---

## Р1. Состояния — второй заливкой на том же слое

**Проблема.** Во Vuetify состояние — это полупрозрачный overlay поверх фона; в Figma нет ни отдельного слоя, ни переменной для этого. Отдельные «готовые» цвета для каждого состояния теряют связь с параметрами Vuetify.

**Решение.** У слоя кнопки (или любого компонента) две заливки:
1. фон — как сейчас (`schemes/primary`);
2. состояние — переменная-цвет, вычисленная плагином: `alpha(<цвет текста>, <opacity состояния> × <multiplier>)`.

Слой один; вторая заливка повторяет `.v-btn__overlay` (overlay во Vuetify красится цветом текста). Формула в JSON прямо называет параметры Vuetify.

```json
"_state": {
  "hover-x1":  { "$type": "number", "$value": "{vuetify-variables.hover-opacity}" },
  "hover-x2":  { "$type": "number", "$value": "{vuetify-variables.hover-opacity} * 2" },
  "focus-x2":  { "$type": "number", "$value": "{vuetify-variables.focus-opacity} * 2" }
},
"state": {
  "on-primary": {
    "hover": { "$type": "color", "$value": "alpha({schemes.on-primary}, {_state.hover-x2})",
               "$description": "VBtn flat/elevated hover: .v-btn__overlay = currentColor × --v-hover-opacity × overlay-multiplier(2)" }
  },
  "primary": {
    "hover": { "$type": "color", "$value": "alpha({schemes.primary}, {_state.hover-x1})" }
  }
}
```

- **Multiplier.** ×2 — для заливки цветом темы, ×1 — для прозрачных вариантов на surface. Для всех цветов Figma это проверено функциями Vuetify (этап 3). Multiplier живёт только в `_`-хелперах и в Figma не попадает.
- **Сколько переменных.** Одна пара на цвет (заливной и прозрачный вариант) × состояния (hover, focus, active). Для 8 цветов (7 + `default`) × 2 × 3 = **48 цветовых переменных**. Их генерирует плагин, руками они не поддерживаются.
- **Варианты компонентов.** Свойство State расширяется (Hover, Focus, Active), но в каждом варианте меняется только одна заливка.

**Disabled заливной кнопки** — сейчас у всей кнопки opacity 46 %, и через неё просвечивает фон. Правильно: кнопка непрозрачна, вторая заливка = `alpha({schemes.on-<color>}, {button.disabled-filled})`. Значение 46.15 уже верное, меняется только место, куда оно применяется.

## Р2. Вычислять производные переменные формулами, а не хардкодом

**Проблема.** Числа в формулах захардкожены (12 в `tonal/*`, 87 / 60 / 38 в `text/*`, 46.15). Если на фронте поменяют `activated-opacity`, Figma этого не отразит. Часть значений расходится с Vuetify.

| Переменная | Сейчас | Формула | Что решает |
|---|---|---|---|
| `tonal/<color>` | `→schemes/<color>` + 12 | `alpha({schemes.<color>}, {vuetify-variables.activated-opacity})` | связь с `activated-opacity` |
| `text/primary` | `#000` 87 % | `alpha({schemes.on-surface}, {vuetify-variables.high-emphasis-opacity})` | **цвет текста как во Vuetify** (`#343231`, а не чёрный) |
| `text/secondary` | `#000` 60 % | `alpha({schemes.on-surface}, {vuetify-variables.medium-emphasis-opacity})` | то же |
| `text/disabled` | `#000` 38 % | `alpha({schemes.on-surface}, {vuetify-variables.disabled-opacity})` | то же |
| `border/divider` | `#0000001f` | `alpha({vuetify-variables.border-color}, {vuetify-variables.border-opacity})` | связь с переменными темы |
| `button/disabled-filled` | 46.15 | `{_btn.disabled-overlay} / {_btn.disabled-opacity}` (хелперы = `$button-disabled-overlay` 0.12, `$button-disabled-opacity` 0.26) | видно происхождение числа |
| `button/disabled-nonfilled` | 26 | `{_btn.disabled-opacity}` | то же |

`text/*` смена базы видна глазу: текст станет тёплым серым вместо чёрного. Это и есть то, что рисует Vuetify.

Ограничение плагина: `alpha()` от уже полупрозрачного цвета записывается фиксированным цветом, без связи. Поэтому база для `alpha()` должна быть непрозрачной: `schemes/*`, а не `text/*`.

## Р3. `schemes/default` = `on-surface`

**Проблема.** Нейтральный цвет в Figma (`#625d5a`) не совпадает с Vuetify. Нейтральный компонент во Vuetify берёт цвет текста родителя: на surface это `on-surface`.

**Решение.** `schemes/default` → `{schemes.on-surface}`; `tonal/default`, `state/default/*` строятся от него. На фронте ничего менять не нужно, роль — **M**.

Альтернатива (кастомный цвет `default` во Vuetify + `defaults`) меняет поведение фронта. Её стоит выбрать, только если нейтраль должна отличаться от цвета текста.

Нюанс: в корне приложения цвет текста — `on-background` × 0.87, на карточках — `on-surface`. Для большинства экранов админки (контент на surface) разница не видна.

## Р4. Добавить недостающие переменные темы

**Проблема.** Компоненты Vuetify используют цвета, которых нет в Figma. Их нельзя ни нарисовать, ни синхронизировать.

| Добавить в `schemes/` | Зачем |
|---|---|
| `background`, `on-background` | фон и текст `v-app` |
| `surface-variant`, `on-surface-variant` | фон / текст chip (elevated / flat), tooltip и др. |
| `surface-light` | используется рядом компонентов (уточнится покомпонентно) |

| Добавить в `vuetify-variables/` | Зачем |
|---|---|
| `shadow-key-opacity` (0.3), `shadow-ambient-opacity` (0.15) | связать тени: цвет тени в `elevation/1–5` = `alpha({schemes.shadow}, …)` (эффекты принимают переменную цвета) |

Остальные (`theme-on-dark`, `theme-on-light`, `elevation-overlay-*`, `highlight-opacity`) не нужны, если все `on-*` заданы явно.

## Р5. Привести основы к Vuetify 4

**Проблема.** Основы взяты из MUI / MD2. Макеты расходятся с тем, что увидит пользователь.

| Что | Изменение | Риск |
|---|---|---|
| `breakpoints/*` | 600 / 840 / 1145 / 1545 / 2138 + `xxl`; `xs` = 0 | `dialog/size-*` сейчас равны старым брейкпоинтам: решить, это размеры диалогов или брейкпоинты |
| Текстовые стили | 15 ролей `$typography` (`display-large … label-small`) с их размером / весом / line-height / letter-spacing | крупнее всего по объёму; старые стили пометить устаревшими, не удалять сразу |
| `radius/*` | `sm` → 2; добавить `md` (4), `pill` (9999), `circle`; `xs` удалить или пометить; `rounded` → переименовать в `pill` | переименование сохраняет привязки (ID не меняется) |
| `elevation-OLD/*` | пометить устаревшими; Elevated-кнопка → `elevation/1`, hover → `elevation/2` | |
| `spacing/*` | значения не трогать; в `$description` указать класс Vuetify (`spacing/1` = `pa-2`, 8px) | |

## Р6. Сделать роль и связь с кодом видимыми

**Проблема.** По переменной нельзя понять, синхронизируется ли она и чему соответствует во Vuetify. Почти все scope — `ALL_SCOPES`, поэтому промежуточные переменные попадают в пикеры.

**Решение без перестройки групп:**
1. **`$description`** у каждой переменной: роль + путь во Vuetify, одной строкой. Например:
   - `sync · theme.colors.primary · --v-theme-primary`
   - `mirror · on-surface × high-emphasis-opacity`
   - `figma-only`
2. **`codeSyntax` (WEB)** = CSS-выражение Vuetify, например `rgb(var(--v-theme-primary))` или `var(--v-hover-opacity)`. Видно разработчику в Dev Mode. Плагин, судя по документации, этого не умеет. Варианты: задать разово скриптом через `setVariableCodeSyntax` или добавить поддержку в плагин.
3. **`$scope`**:
   - строительные блоки (`colors-m2/*`, `colors-m3/*`, `typography/fontSize|fontWeight|lineHeight/*`) — `[]`, скрыть из пикеров;
   - цвета — `ALL_FILLS` / `STROKE_COLOR`;
   - opacity — `OPACITY`.
4. **Чисто вычислительные значения** (multiplier, SASS-константы `$button-*`) хранить как `_`-хелперы JSON, а не как переменные Figma.

## Р7. Исправить ошибки и дубли

Не влияют на структуру, но сбивают при сопоставлении:

| Что | Исправление |
|---|---|
| `schemes/default-container` Dark = `#7b2b00` | исправите сами |
| дубли `states/disabled/*` = `button/disabled-*` | оставить одну пару (`button/*`) |
| `radius/xs` = `radius/sm` | см. Р5 |
| `switch/knowFillDisabled`, `input/filled/Color` | `knobFillDisabled`, `color` |
| `dialog/size-lg` (800 между `m` и `l`) | уточнить смысл |
| Палитра `colors-m3` расходится со `schemes` (`#3545e1` ≠ `#3444e0`) | решить: `schemes` ссылаются на тона палитры (палитра = B) или палитра — справочник (F). Сейчас она ни для чего не используется |

## Порядок и объём

| # | Изменение | Объём | Зависимости |
|---|---|---|---|
| 1 | Р7 — ошибки и дубли | малый | — |
| 2 | Р4 — недостающие цвета темы | малый | — |
| 3 | Р3 — `default` = `on-surface` | малый | — |
| 4 | Р2 — формулы вместо хардкода | средний | плагин |
| 5 | Р6 — описания, codeSyntax, scopes | средний | для codeSyntax — скрипт или доработка плагина |
| 6 | Р1 — состояния второй заливкой (начать с кнопки) | средний | Р2, Р3 |
| 7 | Р5 — основы под Vuetify 4 | крупный (типографика) | — |

## Что нужно проверить в плагине до Р1–Р2

1. Остаётся ли связь, если opacity в `alpha()` — ссылка на токен (`alpha({a}, {b})`)? После Apply в Figma будет число или привязка? (Привязать opacity внутри значения-алиаса к number-переменной Figma, насколько я знаю, не позволяет. Тогда связь будет только в JSON, и после изменения `activated-opacity` нужен повторный Apply.)
2. Работает ли арифметика с алиасами по режимам (Light 0.12 / Dark 0.16 для `pressed-opacity` → `× 2` в каждом режиме)?
3. Поддерживается ли `codeSyntax` или `$extensions`.
