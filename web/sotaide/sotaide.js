const { encode, decode, Raw4, rows, listText } = window.sota;
const sota = window.sota, __plc = window.sota;
{
  const st = document.getElementById('sota-css'), css = st.textContent;
  st.textContent = css.slice(css.indexOf('\n') + 1) + '[data-plc],[data-plc] *{box-sizing:border-box}[data-plc]{font:14px/1.45 system-ui,sans-serif;color:var(--text);letter-spacing:normal;text-transform:none}';
}
window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} addEventListener() {} removeEventListener() {} };
{ const more = {"hub": "<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 5v14M3 8h6M9 8h12M9 16h12\"/></svg>", "dot-up": "<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 14h18M12 3v11\"/><circle cx=\"12\" cy=\"14\" r=\"3\" fill=\"currentColor\"/></svg>", "dot-down": "<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10h18M12 10v11\"/><circle cx=\"12\" cy=\"10\" r=\"3\" fill=\"currentColor\"/></svg>"}, base = window.__sotaIcon; window.__plcIcons = __plc.icons().then((l) => Object.assign(more, l)); window.__sotaIcon = (n) => more[n] || base?.(n) || ''; }
const __VF = {"main/edit.json": "{\"category\":\"System\",\"fields\":{\"main_id\":{\"label\":\"Обгортка (id)\"},\"position\":{\"label\":\"Позиціонування\",\"type\":\"select\",\"options\":[\"static\",\"relative\",\"absolute\",\"fixed\"]},\"z\":{\"label\":\"Z-індекс\"},\"debug\":{\"label\":\"Debug-обведення\"},\"address\":{\"label\":\"Адреса контуру (volume/matter)\"},\"title\":{\"label\":\"Заголовок вкладки\",\"type\":\"text\",\"description\":\"Стоїть на вкладці браузера, у пошуку й у картці, коли посиланням поділились. Порожньо — назва застосунку.\"},\"about\":{\"label\":\"Опис сторінки\",\"type\":\"textarea\",\"description\":\"Одне-два речення для пошуку й картки посилання; на самій сторінці їх не видно.\"},\"image\":{\"label\":\"Малюнок картки\",\"type\":\"text\",\"description\":\"Адреса малюнка для картки посилання, як вона стоїть на сайті. Порожньо — картка без малюнка.\"},\"desk\":{\"label\":\"Ярлик на робочому столі\"},\"label\":{\"label\":\"Назва застосунку\"},\"hide\":{\"label\":\"Приховати в полі логічного редактора\"},\"icon\":{\"label\":\"Значок застосунку\",\"type\":\"icon\",\"options\":[\"\",\"arrow\",\"baby\",\"bell\",\"box\",\"browser\",\"camera\",\"check\",\"clock\",\"close\",\"components\",\"dimmer\",\"eye\",\"filter\",\"folder\",\"ghost\",\"git\",\"grid\",\"help\",\"keyboard\",\"laptop\",\"layout\",\"led\",\"link\",\"logic\",\"menu\",\"monitor\",\"motion\",\"new\",\"open\",\"output\",\"pencil\",\"phone\",\"photo\",\"photoDown\",\"plus\",\"pupil\",\"redo\",\"relay\",\"sage\",\"save\",\"search\",\"server\",\"servo\",\"settings\",\"temperature\",\"terminal\",\"undo\",\"user\",\"wrench\",\"yogi\",\"youtube\"]},\"href\":{\"label\":\"Посилання\",\"type\":\"text\",\"description\":\"Адреса сайту (https://…): ярлик на столі відкриває її замість сторінки застосунку. Порожньо — звичайний застосунок.\"},\"target\":{\"label\":\"Відкривати\",\"type\":\"select\",\"default\":\"tab\",\"description\":\"Де відкривати посилання з ярлика на столі.\",\"options\":[{\"value\":\"tab\",\"label\":\"Вікно Браузера\"},{\"value\":\"window\",\"label\":\"Вікно Sota OS\"}]}}}", "main/main.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"icon icon-tabler icons-tabler-outline icon-tabler-layout-grid\" ><path stroke=\"none\" d=\"M0 0h24v24H0z\" fill=\"none\" /><path d=\"M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\" /><path d=\"M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\" /><path d=\"M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\" /><path d=\"M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\" /></svg>", "toolbar/edit.json": "{\"category\":\"Layout\",\"fields\":{\"center_align\":{\"label\":\"Вирівнювання центру\",\"description\":\"between — між лівим і правим; absolute — поверх рядка по центру\",\"type\":\"select\",\"options\":[\"between\",\"absolute\"]}},\"slots\":{\"left\":{\"id_field\":\"left\",\"label\":\"Toolbar left\"},\"center\":{\"id_field\":\"center\",\"label\":\"Toolbar center\"},\"right\":{\"id_field\":\"right\",\"label\":\"Toolbar right\"}}}", "toolbar/toolbar.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><path d=\"M4 9h16\"/></svg>", "segment/edit.json": "{\"category\":\"UI\",\"fields\":{\"active\":{\"label\":\"Активний\",\"type\":\"text\"},\"items\":{\"label\":\"Сегменти\",\"type\":\"json\"}}}", "segment/segment.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"8\" width=\"18\" height=\"8\" rx=\"2\"/><path d=\"M12 8v8\"/><rect x=\"3\" y=\"8\" width=\"9\" height=\"8\" rx=\"2\" fill=\"currentColor\" fill-opacity=\"0.18\" stroke=\"none\"/></svg>", "divider/edit.json": "{\"category\":\"UI\",\"fields\":{\"direction\":{\"label\":\"Напрям\",\"type\":\"select\",\"options\":[\"vertical\",\"horizontal\"]}}}", "divider/divider.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h2\"/><path d=\"M11 12h2\"/><path d=\"M17 12h2\"/></svg>", "iconbutton/edit.json": "{\"category\":\"UI\",\"fields\":{\"icon\":{\"label\":\"Іконка\",\"type\":\"select\",\"options\":[\"menu\",\"play\",\"pause\",\"stop\",\"plus\",\"minus\",\"close\",\"up\"]},\"variant\":{\"label\":\"Варіант\",\"type\":\"select\",\"options\":[\"default\",\"primary\",\"ghost\",\"danger\"]},\"size\":{\"label\":\"Розмір\",\"type\":\"select\",\"options\":[\"sm\",\"md\",\"lg\"]},\"round\":{\"label\":\"Кругла\"},\"key\":{\"label\":\"Ключ\"}}}", "iconbutton/iconbutton.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"4\"/><path d=\"M10 8l6 4l-6 4z\" fill=\"currentColor\" stroke=\"none\"/></svg>", "statusbar/edit.json": "{\"category\":\"Editor\",\"fields\":{\"left\":{\"label\":\"Зліва\",\"type\":\"text\"},\"center\":{\"label\":\"Центр\",\"type\":\"text\"},\"right\":{\"label\":\"Справа\",\"type\":\"text\"}}}", "statusbar/statusbar.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 16h18\"/><path d=\"M6 18.5h2M11 18.5h3\"/></svg>", "console/edit.json": "{\"category\":\"Debug\",\"fields\":{\"address\":{\"label\":\"Mailbox (топік DNA)\",\"description\":\"Куди публікувати записи консолі; деф. 'console'. dna_watch <mailbox> бачить помилки наживо.\"}}}", "console/console.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"m7 9 3 3-3 3\"/><path d=\"M13 15h4\"/></svg>", "editor/edit.json": "{\"category\":\"Editor\",\"fields\":{}}", "editor/editor.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4\"/><path d=\"M13.5 6.5l4 4\"/></svg>", "window/edit.json": "{\"category\":\"Editor\",\"fields\":{\"title\":{\"label\":\"Заголовок\",\"description\":\"Текст шапки вікна\"},\"mode\":{\"label\":\"Режим\",\"description\":\"tiles (перелік плиток) | content (довільний вміст)\"},\"empty_text\":{\"label\":\"Порожньо\",\"description\":\"Текст коли перелік порожній\"},\"anchor_id\":{\"label\":\"Анкер (id елемента)\",\"description\":\"Позиціювати ПІД цим елементом (dropdown); порожньо = звичайне вікно\"},\"close_outside\":{\"label\":\"Закривати поза кліком\",\"description\":\"Клік поза вікном/анкером або Esc закриває вікно і фаєрить R close\"}}}", "window/window.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4m0 1a1 1 0 0 1 1 -1h14a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-14a1 1 0 0 1 -1 -1z\" /><path d=\"M4 8h16\" /></svg>", "palette/edit.json": "{\"category\":\"Editor\",\"fields\":{}}", "palette/palette.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21a9 9 0 0 1 0 -18a9 8 0 0 1 9 8a4.5 4 0 0 1 -4.5 4h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25\" /><path d=\"M8.5 10.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /><path d=\"M12.5 7.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /><path d=\"M16.5 10.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /></svg>", "inspector/edit.json": "{\"category\":\"Editor\",\"fields\":{}}", "inspector/inspector.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0 -6z\"/><path d=\"M19.5 12a7.5 7.5 0 0 1 -.1 1.1l2 1.6l-2 3.4l-2.4 -1a7.5 7.5 0 0 1 -1.9 1.1l-.4 2.5h-4l-.4 -2.5a7.5 7.5 0 0 1 -1.9 -1.1l-2.4 1l-2 -3.4l2 -1.6a7.5 7.5 0 0 1 0 -2.2l-2 -1.6l2 -3.4l2.4 1a7.5 7.5 0 0 1 1.9 -1.1l.4 -2.5h4l.4 2.5a7.5 7.5 0 0 1 1.9 1.1l2.4 -1l2 3.4l-2 1.6c.06 .36 .1 .73 .1 1.1z\"/></svg>", "canvasgrid/edit.json": "{\"category\":\"Layout\",\"fields\":{\"schema\":{\"label\":\"DNA схема\",\"description\":\"Імʼя DNA-документа для cross-editor sync (опціонально)\"}}}", "canvasgrid/canvasgrid.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><path d=\"M4 12h16\"/><path d=\"M12 4v16\"/></svg>", "logiceditor/edit.json": "{\"category\":\"Layout\",\"fields\":{\"schema\":{\"label\":\"DNA схема\",\"description\":\"Імʼя DNA-документа для cross-editor sync (опц.)\"}}}", "logiceditor/logiceditor.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"6\" rx=\"2\"/><rect x=\"3\" y=\"15\" width=\"6\" height=\"6\" rx=\"2\"/><rect x=\"15\" y=\"15\" width=\"6\" height=\"6\" rx=\"2\"/><path d=\"M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1\"/><path d=\"M12 9v3\"/></svg>", "grid/edit.json": "{\"category\":\"Layout\",\"fields\":{\"parent\":{\"label\":\"Батько (id)\"},\"main_id\":{\"label\":\"Обгортка (id)\"},\"position\":{\"label\":\"Позиціонування\",\"type\":\"select\",\"options\":[\"absolute\",\"relative\",\"fixed\",\"static\"]},\"z\":{\"label\":\"Z-індекс\"}},\"slots\":{\"header\":{\"id_field\":\"header\",\"label\":\"Header\"},\"left\":{\"id_field\":\"left\",\"label\":\"Left\"},\"content\":{\"id_field\":\"content\",\"label\":\"Content\"},\"right\":{\"id_field\":\"right\",\"label\":\"Right\"},\"footer\":{\"id_field\":\"footer\",\"label\":\"Footer\"}}}", "grid/grid.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"4\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/></svg>", "box/box.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect></svg>", "label/label.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polyline points=\"4 7 4 4 20 4 20 7\"></polyline><line x1=\"9\" y1=\"20\" x2=\"15\" y2=\"20\"></line><line x1=\"12\" y1=\"4\" x2=\"12\" y2=\"20\"></line></svg>", "input/input.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"10\" rx=\"2\"></rect><line x1=\"6\" y1=\"10\" x2=\"6\" y2=\"14\"></line></svg>", "click/click.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"10\" rx=\"5\"></rect><line x1=\"8\" y1=\"12\" x2=\"16\" y2=\"12\"></line></svg>", "select/select.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"10\" rx=\"2\"></rect><polyline points=\"13 11 15.5 13.5 18 11\"></polyline></svg>", "clock/clock.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"></circle><polyline points=\"12 7 12 12 8.5 14\"></polyline></svg>", "mark/mark.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polygon points=\"12 2 21 7 21 17 12 22 3 17 3 7\"></polygon><circle cx=\"12\" cy=\"12\" r=\"2.5\"></circle></svg>", "go/go.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"></path><polyline points=\"13 6 19 12 13 18\"></polyline></svg>", "cond/cond.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polygon points=\"12 3 21 12 12 21 3 12\"></polygon><line x1=\"12\" y1=\"9\" x2=\"12\" y2=\"13\"></line><line x1=\"12\" y1=\"16\" x2=\"12.01\" y2=\"16\"></line></svg>", "list/list.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"8\" y1=\"6\" x2=\"21\" y2=\"6\"></line><line x1=\"8\" y1=\"12\" x2=\"21\" y2=\"12\"></line><line x1=\"8\" y1=\"18\" x2=\"21\" y2=\"18\"></line><line x1=\"3\" y1=\"6\" x2=\"3.01\" y2=\"6\"></line><line x1=\"3\" y1=\"12\" x2=\"3.01\" y2=\"12\"></line><line x1=\"3\" y1=\"18\" x2=\"3.01\" y2=\"18\"></line></svg>", "level/level.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"5\" y1=\"20\" x2=\"5\" y2=\"16\"></line><line x1=\"10\" y1=\"20\" x2=\"10\" y2=\"12\"></line><line x1=\"15\" y1=\"20\" x2=\"15\" y2=\"8\"></line><line x1=\"20\" y1=\"20\" x2=\"20\" y2=\"4\"></line></svg>", "map/map.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h7\"></path><path d=\"M4 17h7\"></path><path d=\"M11 7c4 0 4 10 9 10\"></path><polyline points=\"17 14 20 17 17 20\"></polyline></svg>", "tiles/tiles.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"></rect><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"></rect></svg>", "windows/windows.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"14\" height=\"12\" rx=\"2\"></rect><path d=\"M7 20h12a2 2 0 0 0 2-2V8\"></path><line x1=\"3\" y1=\"8\" x2=\"17\" y2=\"8\"></line></svg>", "slider/slider.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"3\" y1=\"12\" x2=\"21\" y2=\"12\"></line><circle cx=\"9\" cy=\"12\" r=\"3\" fill=\"currentColor\"></circle></svg>", "switch/switch.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"10\" rx=\"5\"></rect><circle cx=\"16\" cy=\"12\" r=\"2.5\" fill=\"currentColor\"></circle></svg>", "lamp/lamp.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"5\"></circle><path d=\"M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19\"></path></svg>", "chart/chart.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3v18h18\"></path><polyline points=\"7 15 11 10 14 13 19 6\"></polyline></svg>", "tree/tree.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 6h11\"></path><path d=\"M12 12h8\"></path><path d=\"M15 18h5\"></path><path d=\"M5 6v.01\"></path><path d=\"M8 12v.01\"></path><path d=\"M11 18v.01\"></path></svg>", "circuit/circuit.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3l9 5l-9 5l-9 -5z\"></path><path d=\"M3 13l9 5l9 -5\"></path><path d=\"M12 8v.01\"></path></svg>", "wall/wall.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 4h18v16h-18zM7 16l4 -5l3 3l3 -4\"></path></svg>", "repo/repo.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z\"/><path d=\"M4 7.5 12 12l8-4.5M12 12v9\"/></svg>", "sheet/edit.json": "{\"category\":\"UI\",\"fields\":{\"data\":{\"label\":\"Дані (TSV: рядки — новий рядок, комірки — табуляція)\",\"type\":\"textarea\",\"default\":\"\"},\"view\":{\"label\":\"Лише перегляд\",\"type\":\"boolean\",\"default\":false},\"cls\":{\"label\":\"Клас стилю\"}}}", "sheet/sheet.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"1\"/><line x1=\"3\" y1=\"9\" x2=\"21\" y2=\"9\"/><line x1=\"9\" y1=\"9\" x2=\"9\" y2=\"20\"/><line x1=\"15\" y1=\"9\" x2=\"15\" y2=\"20\"/></svg>", "video/edit.json": "{\"category\":\"Media\",\"fields\":{\"src\":{\"label\":\"Джерело кадру\",\"type\":\"text\",\"default\":\"\",\"description\":\"Порожнє — заставка; webcam — камера браузера; адреса потоку MJPEG / JPEG (напр. http://<камера>/stream) або відео .mp4 / .webm.\"},\"label\":{\"label\":\"Підпис зліва\",\"type\":\"text\",\"default\":\"CAM-01\"},\"meta\":{\"label\":\"Підпис справа\",\"type\":\"text\",\"default\":\"\"},\"cls\":{\"label\":\"Клас стилю\"}},\"debug\":{\"lamp\":\"state\",\"lampOn\":\"live\",\"values\":[\"fps\",\"age\"],\"units\":{\"fps\":\"к/с\",\"age\":\"мс\"}}}", "video/video.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"14\" height=\"14\" rx=\"2\"/><path d=\"M17 9l4-2v10l-4-2\"/></svg>", "joystick/edit.json": "{\"category\":\"UI\",\"fields\":{\"size\":{\"label\":\"Розмір\",\"type\":\"select\",\"default\":\"md\",\"options\":[{\"value\":\"md\",\"label\":\"звичайний\"},{\"value\":\"sm\",\"label\":\"малий\"}]},\"hold\":{\"label\":\"Тримати положення після відпускання\",\"type\":\"boolean\",\"default\":false},\"rate\":{\"label\":\"Подія move не частіше, мс\",\"type\":\"number\",\"default\":100,\"min\":20,\"max\":5000},\"cls\":{\"label\":\"Клас стилю\"}}}", "joystick/joystick.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"15\" cy=\"9\" r=\"3\" fill=\"currentColor\" stroke=\"none\"/></svg>", "search/edit.json": "{\"category\":\"UI\",\"fields\":{\"hint\":{\"label\":\"Підказка в полі\",\"type\":\"text\",\"default\":\"Пошук…\"},\"groups\":{\"label\":\"Фільтри: рядок на категорію «Група / Категорія: а, б, в»\",\"type\":\"textarea\",\"default\":\"\"},\"cls\":{\"label\":\"Клас стилю\"}}}", "search/search.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"M20 20l-5.6-5.6\"/></svg>", "liquid/edit.json": "{\"category\":\"UI\",\"fields\":{\"value\":{\"label\":\"Значення\",\"type\":\"number\",\"default\":0,\"min\":0,\"max\":1000000000},\"max\":{\"label\":\"Повна ємність (100 %)\",\"type\":\"number\",\"default\":100,\"min\":1,\"max\":1000000000},\"status\":{\"label\":\"Колір\",\"type\":\"select\",\"default\":\"ok\",\"options\":[{\"value\":\"ok\",\"label\":\"норма\"},{\"value\":\"info\",\"label\":\"інфо\"},{\"value\":\"warn\",\"label\":\"увага\"},{\"value\":\"danger\",\"label\":\"небезпека\"}]},\"cls\":{\"label\":\"Клас стилю\"}}}", "liquid/liquid.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3.5 14c2-1.3 3.5-1.3 5.5 0s3.5 1.3 5.5 0 3.5-1.3 5.5 0\"/></svg>", "netmenu/netmenu.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 18h.01\"/><path d=\"M9.2 15.2a4 4 0 0 1 5.6 0\"/><path d=\"M6.4 12.4a8 8 0 0 1 11.2 0\"/><path d=\"M3.5 9.5a12 12 0 0 1 17 0\"/></svg>", "devscan/devscan.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"2\"/><path d=\"M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3\"/></svg>", "rows/edit.json": "{\"category\":\"UI\",\"fields\":{\"cols\":{\"label\":\"Стовпці: назви через «|»\",\"type\":\"text\",\"default\":\"Значення\"},\"hint\":{\"label\":\"Підказки в порожніх комірках, через «|»\",\"type\":\"text\",\"default\":\"\"},\"data\":{\"label\":\"Дані (TSV: рядки — новий рядок, комірки — табуляція)\",\"type\":\"textarea\",\"default\":\"\"},\"cls\":{\"label\":\"Клас стилю\"}}}", "rows/rows.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"></rect><path d=\"M3 9h18M3 14.5h18M12 9v11\"></path></svg>", "choice/edit.json": "{\"category\":\"UI\",\"label\":\"Перемикач положень\",\"fields\":{\"items\":{\"label\":\"Положення: «ключ=підпис» через «;»\",\"type\":\"text\",\"default\":\"0=Вимкнена;1=Увімкнена;2=Робоча\",\"description\":\"Усі положення видно одразу, вибране підсвічене. Подія change несе ключ вибраного положення (ключ-число — числом).\"},\"value\":{\"label\":\"Вибране положення (ключ)\",\"type\":\"text\",\"default\":\"\"},\"cls\":{\"label\":\"Клас стилю\"},\"store\":{\"label\":\"Пам'ятати вибір у браузері (ключ)\",\"type\":\"text\",\"default\":\"\",\"description\":\"Перемикачі й заставка з тим самим ключем показують одне; порожньо — не пам'ятати\"}}}", "choice/choice.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"10\" rx=\"2\"></rect><path d=\"M9 7v10M15 7v10\"></path><path d=\"M10.5 14.5h3\" stroke-width=\"2.4\"></path></svg>", "feed/edit.json": "{\"category\":\"UI\",\"fields\":{\"items\":{\"label\":\"Записи: рядок на запис, поля через табуляцію — значення, заголовок, текст, примітка, значок, мітка, вид\",\"type\":\"textarea\",\"default\":\"\"},\"empty\":{\"label\":\"Текст порожнього переліку\",\"type\":\"text\",\"default\":\"\"},\"cls\":{\"label\":\"Клас стилю: dense, plain, quiet\"}}}", "feed/feed.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"></rect><path d=\"M3 9.5h18M3 15h18M7 7h.01M7 12.2h.01M7 17.5h.01\"></path></svg>", "flash/edit.json": "{\"category\":\"UI\",\"fields\":{\"hold\":{\"label\":\"Скільки секунд тримати повідомлення «вдалося» (0 — не ховати)\",\"type\":\"number\",\"default\":5},\"cls\":{\"label\":\"Клас стилю\"}}}", "flash/flash.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"7\" width=\"18\" height=\"10\" rx=\"2\"></rect><path d=\"M7 12l1.5 1.5L11 11M14 12h4\"></path></svg>", "reader/edit.json": "{\"category\":\"UI\",\"fields\":{\"text\":{\"label\":\"Текст: перший рядок — назва файла, далі вміст\",\"type\":\"textarea\",\"default\":\"\"},\"mode\":{\"label\":\"Показ: порожньо — за назвою (.md — Markdown), md, plain\",\"type\":\"text\",\"default\":\"\"},\"empty\":{\"label\":\"Що показати, коли тексту немає (порожньо — сховати)\",\"type\":\"text\",\"default\":\"\"},\"cls\":{\"label\":\"Клас стилю\"}}}", "reader/reader.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"></rect><path d=\"M4 8h16M8 12h8M8 15.5h8M8 19h4\"></path></svg>", "filemanager/edit.json": "{\"category\":\"UI\",\"fields\":{\"path\":{\"label\":\"Корінь WebDAV\",\"type\":\"text\",\"default\":\"/~/files/\"},\"view\":{\"label\":\"Вигляд: list, grid\",\"type\":\"text\",\"default\":\"list\"},\"cls\":{\"label\":\"Клас стилю\"}}}", "filemanager/filemanager.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"3.5\" width=\"19\" height=\"17\" rx=\"2\"></rect><path d=\"M8.5 3.5v17M12 9h6M12 13h6M12 17h4\"></path></svg>", "entitymap/edit.json": "{\"category\":\"UI\",\"fields\":{\"src\":{\"label\":\"Адреса документа карти (map.json; службова /~/… не береться)\",\"type\":\"text\",\"default\":\"/index/map.json\"},\"cls\":{\"label\":\"Клас стилю: dense\"}}}", "entitymap/entitymap.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"9\" y=\"2.5\" width=\"6\" height=\"4.5\" rx=\"1\"></rect><rect x=\"3\" y=\"17\" width=\"6\" height=\"4.5\" rx=\"1\"></rect><rect x=\"15\" y=\"17\" width=\"6\" height=\"4.5\" rx=\"1\"></rect><path d=\"M12 7v4M6 17v-3h12v3\"></path></svg>", "remote/edit.json": "{\"category\":\"UI\",\"fields\":{\"path\":{\"label\":\"Адреса потоку пристрою: /~/desk/ — віддалений стіл ядра Sota OS (компонент kasmvnc)\",\"type\":\"text\",\"default\":\"/~/desk/\"},\"cls\":{\"label\":\"Клас стилю: plain — без рядка кнопок, лише вікно\"}}}", "remote/remote.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"12\" rx=\"1.5\"/><path d=\"M8 20h8M12 16v4\"/><path d=\"m10 8.5 4 1.5-4 1.5z\"/></svg>", "agree/edit.json": "{\"category\":\"UI\",\"fields\":{\"text\":{\"label\":\"Текст; [слова](https://адреса) — посилання\",\"type\":\"text\"},\"need\":{\"label\":\"Згода потрібна\",\"type\":\"checkbox\"},\"value\":{\"label\":\"Увімкнено\",\"type\":\"checkbox\"}}}", "agree/agree.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"7\" width=\"10\" height=\"10\" rx=\"2\"></rect><path d=\"M5.5 12l2 2 3.5-4M16.5 10H21M16.5 14H20\"></path></svg>", "sysview/edit.json": "{\"category\":\"UI\",\"fields\":{\"cls\":{\"label\":\"Вигляд\",\"type\":\"select\",\"options\":[{\"value\":\"\",\"label\":\"Вікно «Система»\"},{\"value\":\"tray\",\"label\":\"Три смужки\"},{\"value\":\"about\",\"label\":\"Версія і плата\"}]}}}", "sysview/sysview.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 20V8M12 20v-7M18 20V4\"/><path d=\"M3 20h18\"/></svg>", "profile/edit.json": "{\"category\":\"UI\",\"fields\":{}}", "profile/profile.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/></svg>", "canvasbutton/edit.json": "{\"category\":\"Debug\",\"label\":\"Кнопка\",\"fields\":{\"label\":{\"label\":\"Напис на кнопці\",\"default\":\"Пуск\"}}}", "canvasbutton/canvasbutton.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"14\" height=\"9\" rx=\"2.5\"/><path d=\"M7 9.5h6\"/><path d=\"M13 14l3 8l2 -4l4 -1z\"/></svg>", "canvasslider/edit.json": "{\"category\":\"Debug\",\"label\":\"Повзунок\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"min\":{\"label\":\"Від\"},\"max\":{\"label\":\"До\"},\"step\":{\"label\":\"Крок\"},\"value\":{\"label\":\"Початкове положення\"}}}", "canvasslider/canvasslider.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12h16\"/><circle cx=\"10\" cy=\"12\" r=\"3\" fill=\"currentColor\" stroke=\"none\"/></svg>", "canvasswitch/edit.json": "{\"category\":\"Debug\",\"label\":\"Перемикач\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"checked\":{\"label\":\"Спочатку ввімкнений\",\"type\":\"checkbox\"}}}", "canvasswitch/canvasswitch.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"8\" width=\"20\" height=\"8\" rx=\"4\"/><circle cx=\"16\" cy=\"12\" r=\"2.5\" fill=\"currentColor\" stroke=\"none\"/></svg>", "canvasjoystick/edit.json": "{\"category\":\"Debug\",\"label\":\"Джойстик\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"rate\":{\"label\":\"Пауза між подіями, мс\"}}}", "canvasjoystick/canvasjoystick.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><line x1=\"12\" y1=\"3\" x2=\"12\" y2=\"21\"/><line x1=\"3\" y1=\"12\" x2=\"21\" y2=\"12\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"currentColor\" stroke=\"none\"/></svg>", "canvasinput/edit.json": "{\"category\":\"Debug\",\"label\":\"Поле вводу\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"placeholder\":{\"label\":\"Напис у порожньому полі\"},\"numeric\":{\"label\":\"Число\",\"type\":\"checkbox\"}}}", "canvasinput/canvasinput.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"7\" width=\"20\" height=\"10\" rx=\"2\"/><line x1=\"6\" y1=\"12\" x2=\"6\" y2=\"12.01\"/><path d=\"M9 10v4\"/></svg>", "canvaslamp/edit.json": "{\"category\":\"Debug\",\"label\":\"Лампа\",\"fields\":{\"label\":{\"label\":\"Підпис\"}}}", "canvaslamp/canvaslamp.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4.5\" fill=\"currentColor\" stroke=\"none\"/></svg>", "monitor/edit.json": "{\"category\":\"Debug\",\"label\":\"Монітор\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"unit\":{\"label\":\"Одиниця\"}}}", "monitor/monitor.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"4\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M6 12l3-3 3 3 4-5\"/></svg>", "canvaschart/edit.json": "{\"category\":\"Debug\",\"label\":\"Графік\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"unit\":{\"label\":\"Одиниця\"},\"span\":{\"label\":\"Вікно, с\"},\"max\":{\"label\":\"Верх шкали\"},\"min\":{\"label\":\"Низ шкали\"}}}", "canvaschart/canvaschart.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"M5 15h3v-5h4v3h3V8h4\"/></svg>", "debug/edit.json": "{\"category\":\"Debug\",\"label\":\"Шина\",\"fields\":{\"label\":{\"label\":\"Підпис\"},\"limit\":{\"label\":\"Рядків\"}}}", "debug/debug.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7 8h2M7 12h6M7 16h4\"/></svg>", "comment/edit.json": "{\"category\":\"Debug\",\"label\":\"Опис\",\"fields\":{\"label\":{\"label\":\"Підпис\"}}}", "comment/comment.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M3 8h18M7 12h10M7 16h6\"/></svg>", "led/led.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"6\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"9\"/></svg>", "led/edit.json": "{\"category\":\"Device\",\"label\":\"Вихід\",\"fields\":{\"icon\":{\"label\":\"Значок\",\"type\":\"icon\",\"default\":\"led\",\"description\":\"Як вихід виглядає на полі: лампочка, реле, розетка, дзвінок, яскравість. Лише в редакторі — на плату не йде.\",\"options\":[\"led\",\"relay\",\"output\",\"bell\",\"dimmer\"]},\"pin\":{\"label\":\"Порт\",\"type\":\"port\",\"default\":2,\"description\":\"Порт плати за назвою з опису плати (board.sa); у переліку — лише вільні порти, що вміють потрібне. Без опису — номер GPIO.\",\"port\":[\"out\"]},\"slow\":{\"label\":\"Повільний ШІМ (реле)\",\"type\":\"boolean\",\"default\":false,\"description\":\"Реле від регулятора: число на set — яку частку періоду вихід увімкнений. Вмикається раз за період, імпульс до 2 % періоду не видається. Число 1 — теж частка; «так» від кнопки чи таймера вмикає повністю.\"},\"period\":{\"label\":\"Період, с\",\"type\":\"number\",\"default\":10,\"min\":1,\"max\":3600,\"when\":\"slow\",\"description\":\"Довжина одного циклу «увімкнено — вимкнено». Для реле з нагрівачем — 10…60 с.\"},\"from\":{\"label\":\"Вхід: від\",\"type\":\"number\",\"default\":0,\"min\":-1000000,\"max\":1000000,\"when\":\"slow\",\"description\":\"Вхідне число, за якого вихід вимкнений (0 %). Як нижня межа виходу регулятора (Min).\"},\"to\":{\"label\":\"Вхід: до\",\"type\":\"number\",\"default\":255,\"min\":-1000000,\"max\":1000000,\"when\":\"slow\",\"description\":\"Вхідне число, за якого вихід увімкнений постійно (100 %): 255, 1024… Як верхня межа виходу регулятора (Max). Менше за «від» — зворотна шкала.\"},\"map\":{\"label\":\"Таблиця узгодження\",\"type\":\"table\",\"default\":\"\",\"description\":\"Для повільного ШІМ: число з set спершу йде через таблицю «вхід → вихід» (рядок із найбільшим входом, не більшим за число), тоді — у шкалу «від…до». Олівець чи подвійний клац по вузлу — вікно таблиці, кошик знімає її з усіх вузлів.\",\"when\":\"slow\"},\"svc\":{\"label\":\"Групи обслуговування\",\"type\":\"text\",\"default\":\"\",\"when\":\"svc\",\"description\":\"Назви груп обслуговування, до яких належить виконавець, через кому. Додають і прибирають у вікні групи (подвійний клац по вузлу «Група обслуговування»).\"},\"svcoff\":{\"label\":\"При вимиканні групи\",\"type\":\"number\",\"default\":0,\"min\":0,\"max\":1,\"when\":\"svc\",\"description\":\"Що на виході, коли група вимкнена (обслуговування) або її немає: 0 — вимкнено, 1 — увімкнено.\"},\"svcon\":{\"label\":\"При вмиканні групи\",\"type\":\"number\",\"default\":1,\"min\":0,\"max\":1,\"when\":\"svc\",\"description\":\"Що на виході, коли група примусово ввімкнена: 0 — вимкнено, 1 — увімкнено.\"},\"res\":{\"label\":\"Моторесурс\",\"type\":\"resgroup\",\"default\":\"\"}},\"debug\":{\"lamp\":\"real\",\"values\":[\"input\"],\"when\":\"slow\",\"hold\":\"svcmode\",\"held\":[\"real\",\"on\"]},\"hidden\":[\"on\",\"off\",\"toggle\"]}", "rgb/rgb.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><circle cx=\"8\" cy=\"15\" r=\"4\"/><circle cx=\"16\" cy=\"15\" r=\"4\"/></svg>", "rgb/edit.json": "{\"label\":\"RGB-світлодіод\",\"category\":\"Device\",\"fields\":{\"color\":{\"label\":\"Колір\",\"type\":\"select\",\"default\":\"white\",\"description\":\"Колір, яким світить увімкнений світлодіод; змінити на ходу — точка setColor (1 червоний, 2 зелений, 4 синій, суми — змішані).\",\"options\":[{\"value\":\"red\",\"label\":\"червоний\"},{\"value\":\"green\",\"label\":\"зелений\"},{\"value\":\"yellow\",\"label\":\"жовтий\"},{\"value\":\"blue\",\"label\":\"синій\"},{\"value\":\"magenta\",\"label\":\"пурпуровий\"},{\"value\":\"cyan\",\"label\":\"блакитний\"},{\"value\":\"white\",\"label\":\"білий\"}]},\"pinR\":{\"label\":\"Порт червоного\",\"type\":\"port\",\"default\":-1,\"description\":\"Порт плати за назвою з опису плати; лише вільні канали RGB-світлодіода.\",\"port\":[\"rgb\"]},\"pinG\":{\"label\":\"Порт зеленого\",\"type\":\"port\",\"none\":true,\"default\":-1,\"description\":\"Порт плати за назвою з опису плати; лише вільні канали RGB-світлодіода.\",\"port\":[\"rgb\"]},\"pinB\":{\"label\":\"Порт синього\",\"type\":\"port\",\"none\":true,\"default\":-1,\"description\":\"Порт плати за назвою з опису плати; лише вільні канали RGB-світлодіода.\",\"port\":[\"rgb\"]}},\"hidden\":[\"setColor\"],\"debug\":{\"lamp\":\"on\"}}", "rtc/rtc.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/><path d=\"M3 12h1M20 12h1\"/></svg>", "schedule/schedule.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"></rect><path d=\"M3 10h18M8 3v4M16 3v4\"></path><path d=\"M12 13v3l2 1.2\"></path></svg>", "schedule/edit.json": "{\"category\":\"Device\",\"label\":\"Розклад\",\"fields\":{\"mode\":{\"label\":\"Режим\",\"type\":\"select\",\"default\":\"day\",\"description\":\"Денний — рядки розкладу за годинами й хвилинами доби («08:30»). Місячний — за днем місяця і часом («15 08:30»). Тактовий — за секундами від старту («90» або «1:30»).\",\"options\":[{\"value\":\"day\",\"label\":\"Денний\"},{\"value\":\"month\",\"label\":\"Місячний\"},{\"value\":\"tick\",\"label\":\"Тактовий (секунди)\"}]},\"loop\":{\"label\":\"Циклічний\",\"type\":\"boolean\",\"default\":true,\"description\":\"Так — після останнього рядка розклад іде спочатку (щодня, щомісяця; у тактовому режимі довжина кола — такт останнього рядка). Ні — чекає на точку start.\"},\"rows\":{\"label\":\"Розклад\",\"type\":\"rows\",\"default\":\"\",\"description\":\"Таблиця «коли → виходи», до 24 рядків: подвійний клац по вузлу на полі.\",\"by\":\"mode\",\"cols\":{\"day\":\"Час (гг:хх)|Виходи\",\"month\":\"День і час|Виходи\",\"tick\":\"Такт, с|Виходи\"},\"hint\":{\"day\":\"08:30|1,3,4\",\"month\":\"15 08:30|1,3,4\",\"tick\":\"90 або 1:30|1,3,4\"},\"check\":{\"day\":[\"^([01]?\\\\d|2[0-3])(:[0-5]\\\\d){0,2}$\",\"^([1-8](,[1-8])*)?$\"],\"month\":[\"^([1-9]|[12]\\\\d|3[01]) ([01]?\\\\d|2[0-3])(:[0-5]\\\\d){0,2}$\",\"^([1-8](,[1-8])*)?$\"],\"tick\":[\"^\\\\d{1,6}(:[0-5]\\\\d){0,2}$\",\"^([1-8](,[1-8])*)?$\"]}}},\"hidden\":[\"stop\",\"out5\",\"out6\",\"out7\",\"out8\",\"done\",\"start\",\"out3\",\"out4\"],\"debug\":{\"lamp\":\"run\"}}", "service/service.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"></rect><path d=\"M8 9v6M12 9v6M16 9v6\"></path><circle cx=\"8\" cy=\"10\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"></circle><circle cx=\"16\" cy=\"14\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"></circle></svg>", "service/edit.json": "{\"category\":\"Device\",\"label\":\"Сервіс\",\"fields\":{\"name\":{\"label\":\"Назва групи обслуговування\",\"type\":\"text\",\"default\":\"\",\"description\":\"За цією назвою виконавці знають свою групу. До 15 байтів (7 кириличних літер із цифрою), без коми. Нова група дістає вільну назву сама.\"},\"mode\":{\"label\":\"Режим\",\"type\":\"select\",\"default\":\"auto\",\"description\":\"Вимкнена — виконавці групи у значенні «при вимиканні» (безпека персоналу під час обслуговування). Увімкнена — у значенні «при вмиканні». Робоча — кожен працює за своїм входом. Те саме задає точка mode числом: 0 · 1 · 2. Учасники групи — подвійний клац по вузлу.\",\"options\":[{\"value\":\"off\",\"label\":\"Вимкнена (обслуговування)\"},{\"value\":\"on\",\"label\":\"Увімкнена (примусово)\"},{\"value\":\"auto\",\"label\":\"Робоча\"}]}},\"debug\":{\"state\":\"state\"}}", "resource/resource.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 17a8 8 0 1 1 14 0\"></path><path d=\"M12 13l3.5-4.5\"></path><circle cx=\"12\" cy=\"13\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"></circle><path d=\"M7 20h10\"></path></svg>", "resource/edit.json": "{\"category\":\"Device\",\"label\":\"Моторесурс\",\"fields\":{\"name\":{\"label\":\"Назва лічильника\",\"type\":\"text\",\"default\":\"\",\"description\":\"Які деталі він рахує — подвійний клац по вузлу. До 15 байтів.\"},\"limit\":{\"label\":\"Межа, годин\",\"type\":\"number\",\"default\":0,\"min\":0,\"max\":500000,\"description\":\"Напрацювання до обслуговування. Коли години дійшли до межі — подія limit (один раз) і змінна over. 0 — без межі.\"}},\"debug\":{\"lamp\":\"run\",\"values\":[\"hours\",\"starts\"]}}", "button/button.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"4\" width=\"13\" height=\"8\" rx=\"2.5\"/><path d=\"M11 11l9 3l-4 2l-2 4l-3 -9\"/></svg>", "button/edit.json": "{\"category\":\"Device\",\"fields\":{\"pin\":{\"label\":\"Порт\",\"type\":\"port\",\"default\":0,\"description\":\"Порт плати за назвою з опису плати (board.sa); у переліку — лише вільні порти, що вміють потрібне. Без опису — номер GPIO.\",\"port\":[\"in\"]},\"high\":{\"label\":\"Натиск — високий рівень\",\"type\":\"boolean\",\"default\":false},\"res\":{\"label\":\"Моторесурс\",\"type\":\"resgroup\",\"default\":\"\"},\"latch\":{\"label\":\"З фіксацією\",\"type\":\"boolean\",\"default\":false,\"description\":\"Кожен натиск перемикає стан: раз — увімкнено, ще раз — вимкнено. Без фіксації стан 1, лише поки кнопку тримають.\"},\"start\":{\"label\":\"Після запуску — увімкнено\",\"type\":\"boolean\",\"default\":false,\"when\":\"latch\",\"description\":\"Стан кнопки одразу після запуску плати. Вмикайте, коли те, чим вона керує, вже працює: тоді перший натиск його вимкне.\"}},\"debug\":{\"lamp\":\"state\"},\"hidden\":[\"press\",\"release\"]}", "wifi/wifi.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 9a15 15 0 0 1 20 0\"></path><path d=\"M5.5 12.5a10 10 0 0 1 13 0\"></path><path d=\"M9 16a5 5 0 0 1 6 0\"></path><line x1=\"12\" y1=\"20\" x2=\"12.01\" y2=\"20\"></line></svg>", "fs/fs.svg": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z\"/><path d=\"M3 11h18\"/></svg>", "fs/edit.json": "{\"fields\":{},\"debug\":{\"values\":[\"op\",\"path\"],\"tail\":[\"path\"]}}", "roles/roles.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3l8 3v6c0 4.5-3.2 8-8 9c-4.800-1-8-4.500-8-9v-6z\"></path><path d=\"M9 12l2 2l4-4\"></path></svg>", "login/login.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"8\" cy=\"15\" r=\"4\"></circle><path d=\"M11 12l9-9\"></path><path d=\"M16 7l3 3\"></path></svg>", "timer/timer.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"></circle><polyline points=\"12 6 12 12 16 14\"></polyline></svg>", "timer/edit.json": "{\"category\":\"Device\",\"fields\":{\"Interval\":{\"label\":\"Interval — інтервал, мс\",\"type\":\"number\",\"default\":1000,\"description\":\"Проміжок між спрацюваннями таймера в мілісекундах.\",\"min\":1,\"max\":2147483647},\"Enable\":{\"label\":\"Enable — працює після запуску\",\"type\":\"boolean\",\"default\":true,\"description\":\"Так — іде одразу після запуску схеми; ні — чекає команди.\"},\"AutoStop\":{\"label\":\"AutoStop — зупинитись після N\",\"type\":\"number\",\"default\":0,\"description\":\"Після скількох спрацювань спинитись. 0 — іде постійно. Кожен запуск лічить заново.\",\"min\":0,\"max\":2147483647}},\"hidden\":[\"doStop\",\"onStop\",\"doToggle\",\"doTimer\"],\"debug\":{\"lamp\":\"Enabled\"}}", "web/web.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M3 12h18\"></path><path d=\"M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18\"></path></svg>", "users/users.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6\"/><path d=\"M16 5.2a3.5 3.5 0 0 1 0 5.6\"/><path d=\"M18.5 14.6c1.9.9 3 2.7 3 5.4\"/></svg>", "apps/apps.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.5\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.5\"></rect><line x1=\"17.5\" y1=\"14\" x2=\"17.5\" y2=\"21\"></line><line x1=\"14\" y1=\"17.5\" x2=\"21\" y2=\"17.5\"></line></svg>", "gpio/gpio.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"8\" width=\"16\" height=\"8\" rx=\"2\"></rect><path d=\"M8 8V4M12 8V4M16 8V4M8 20v-4M12 20v-4M16 20v-4\"></path></svg>", "gpio/edit.json": "{\"category\":\"Device\",\"fields\":{\"pin\":{\"label\":\"Порт\",\"type\":\"port\",\"default\":5,\"description\":\"Порт плати за назвою з опису плати (board.sa); у переліку — лише вільні порти, що вміють потрібне. Без опису — номер GPIO.\",\"port\":[\"in\",\"out\"]},\"mode\":{\"label\":\"Режим\",\"type\":\"select\",\"default\":\"in\",\"description\":\"Вхід читає рівень, вихід його задає.\",\"options\":[{\"value\":\"in\",\"label\":\"вхід\"},{\"value\":\"out\",\"label\":\"вихід\"},{\"value\":\"pullup\",\"label\":\"вхід із підтяжкою\"}]},\"value\":{\"label\":\"Рівень\",\"type\":\"checkbox\",\"default\":false,\"description\":\"Для виходу — що подати на пін.\"},\"inv\":{\"label\":\"Інверсія\",\"type\":\"checkbox\",\"default\":false,\"description\":\"Активний рівень — низький.\"}},\"debug\":{\"lamp\":\"value\"},\"hidden\":[\"on\",\"off\",\"toggle\",\"rise\",\"fall\"]}", "teleport/teleport.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15.6 12C15.6 12.2 15.7 12.9 15.7 13.4C15.7 13.8 15.7 14.2 15.6 14.7C15.4 15.1 15.2 15.5 15 15.9C14.9 16.4 14.8 16.9 14.5 17.4C14.3 17.8 13.9 18.4 13.4 18.8C13 19.2 12.4 19.7 11.8 20C11.1 20.3 10.3 20.6 9.5 20.8C8.7 20.9 7.2 21 6.8 21C6.3 21.1 6.3 20.9 6.8 21C7.3 21.1 8.7 21.6 9.6 21.7C10.5 21.8 11.4 21.6 12.2 21.4C13.1 21.2 13.9 20.8 14.6 20.4C15.3 19.9 16 19.4 16.5 18.8C17 18.2 17.5 17.5 17.7 16.8C17.9 16.1 17.8 15.3 17.6 14.6C17.5 14 17.2 13.4 16.9 12.9C16.6 12.5 15.8 12.2 15.6 12C15.4 11.8 15.6 11.8 15.6 12ZM13.8 15.1C13.6 15.2 13.1 15.7 12.7 15.9C12.3 16.1 11.9 16.3 11.5 16.4C11 16.5 10.6 16.5 10.1 16.6C9.6 16.7 9.2 16.9 8.6 16.9C8.1 16.9 7.5 16.8 6.8 16.6C6.2 16.5 5.5 16.2 4.9 15.8C4.3 15.4 3.7 14.8 3.2 14.2C2.6 13.6 1.9 12.4 1.6 12C1.3 11.6 1.5 11.6 1.6 12C1.7 12.4 2 13.9 2.4 14.7C2.8 15.5 3.4 16.3 4 16.9C4.6 17.5 5.3 18.1 6.1 18.5C6.8 18.9 7.6 19.1 8.4 19.3C9.2 19.4 10 19.5 10.7 19.3C11.4 19.1 12.1 18.6 12.5 18.2C13 17.8 13.4 17.2 13.7 16.7C13.9 16.2 13.8 15.4 13.8 15.1C13.8 14.8 14 15 13.8 15.1ZM10.2 15.1C10 15 9.3 14.7 9 14.5C8.6 14.3 8.2 14.1 7.9 13.7C7.6 13.4 7.4 13 7.1 12.7C6.8 12.3 6.4 12 6.1 11.5C5.8 11 5.5 10.5 5.4 9.8C5.2 9.2 5.2 8.5 5.2 7.8C5.2 7 5.4 6.2 5.7 5.5C5.9 4.7 6.6 3.4 6.8 3C7 2.6 7.1 2.6 6.8 3C6.5 3.3 5.3 4.3 4.8 5C4.3 5.8 4 6.7 3.7 7.5C3.5 8.4 3.4 9.3 3.4 10.1C3.5 10.9 3.6 11.8 3.9 12.5C4.2 13.2 4.5 14 5 14.5C5.5 15 6.3 15.3 6.9 15.6C7.5 15.8 8.2 15.8 8.8 15.8C9.3 15.7 10 15.2 10.2 15.1C10.4 15 10.4 15.2 10.2 15.1ZM8.4 12C8.4 11.8 8.3 11.1 8.3 10.6C8.3 10.2 8.3 9.8 8.4 9.3C8.6 8.9 8.8 8.5 9 8.1C9.1 7.6 9.2 7.1 9.5 6.6C9.7 6.2 10.1 5.6 10.6 5.2C11 4.8 11.6 4.3 12.2 4C12.9 3.7 13.7 3.4 14.5 3.2C15.3 3.1 16.8 3 17.2 3C17.6 3 17.7 3.1 17.2 3C16.7 2.9 15.3 2.4 14.4 2.3C13.5 2.2 12.6 2.4 11.8 2.6C10.9 2.8 10.1 3.2 9.4 3.6C8.7 4.1 8 4.6 7.5 5.2C7 5.8 6.5 6.5 6.3 7.2C6.1 7.9 6.2 8.7 6.4 9.4C6.5 10 6.8 10.6 7.1 11.1C7.4 11.5 8.2 11.8 8.4 12C8.6 12.2 8.4 12.2 8.4 12ZM10.2 8.9C10.4 8.8 10.9 8.3 11.3 8.1C11.7 7.9 12.1 7.7 12.5 7.6C13 7.5 13.4 7.5 13.9 7.4C14.4 7.3 14.8 7.2 15.4 7.1C15.9 7.1 16.6 7.2 17.2 7.4C17.8 7.5 18.4 7.8 19.1 8.2C19.7 8.6 20.3 9.2 20.8 9.8C21.4 10.4 22.1 11.6 22.4 12C22.7 12.4 22.5 12.4 22.4 12C22.3 11.6 22 10.1 21.6 9.3C21.2 8.5 20.6 7.7 20 7.1C19.4 6.5 18.7 5.9 17.9 5.5C17.2 5.2 16.4 4.9 15.6 4.7C14.8 4.6 14 4.5 13.3 4.7C12.6 4.9 11.9 5.4 11.5 5.8C11 6.2 10.6 6.8 10.3 7.3C10.1 7.8 10.2 8.6 10.2 8.9C10.2 9.2 10 9 10.2 8.9ZM13.8 8.9C14 9 14.7 9.3 15 9.5C15.4 9.7 15.8 9.9 16.1 10.3C16.4 10.6 16.6 11 16.9 11.3C17.2 11.7 17.6 12 17.9 12.5C18.2 13 18.5 13.5 18.6 14.2C18.8 14.8 18.9 15.5 18.8 16.2C18.8 16.9 18.6 17.8 18.3 18.6C18.1 19.4 17.4 20.6 17.2 21C17 21.4 16.9 21.4 17.2 21C17.5 20.7 18.6 19.7 19.2 19C19.7 18.2 20 17.3 20.3 16.5C20.5 15.6 20.6 14.7 20.6 13.9C20.5 13.1 20.4 12.2 20.1 11.5C19.8 10.8 19.5 10 19 9.5C18.5 9 17.7 8.7 17.1 8.4C16.5 8.2 15.8 8.2 15.2 8.2C14.7 8.3 14 8.8 13.8 8.9C13.6 9 13.6 8.8 13.8 8.9Z\" fill=\"currentColor\" stroke=\"none\"></path></svg>", "teleport/edit.json": "{\"category\":\"System\",\"dynamic\":true,\"fields\":{\"name\":{\"label\":\"Імʼя\",\"type\":\"text\",\"default\":\"\",\"description\":\"Спільне імʼя двох кінців телепорта: компонента у веб-групі і запису в групі пристрою.\"},\"poll\":{\"label\":\"Опитування, мс\",\"type\":\"number\",\"default\":0,\"description\":\"Лише у веб-групі: як часто питати пристрій про події і змінні (від 200; 0 — не питати).\",\"min\":0,\"max\":3600000}}}", "esp8266/esp8266.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\"></rect><path d=\"M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4\"></path></svg>", "devices/devices.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5h8v6h-8z\"/><path d=\"M13 13h8v6h-8z\"/><path d=\"M7 11v4h6\"/><path d=\"M17 13v-4h-6\"/></svg>", "loader/loader.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v11\"></path><path d=\"M7.5 9.5 12 14l4.5-4.5\"></path><rect x=\"4\" y=\"17\" width=\"16\" height=\"4\" rx=\"1\"></rect></svg>", "loader/edit.json": "{\"fields\":{},\"debug\":{\"lamp\":\"state\",\"values\":[\"version\",\"free\"],\"units\":{\"free\":\"Б\"}}}", "am2301/am2301.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 14.5V5a2 2 0 0 1 4 0v9.5a3.5 3.5 0 1 1-4 0z\"></path><path d=\"M18 4c1.5 2 2.5 3.3 2.5 4.5a2.5 2.5 0 0 1-5 0C15.5 7.3 16.5 6 18 4z\"></path></svg>", "am2301/edit.json": "{\"category\":\"Device\",\"fields\":{\"pin\":{\"label\":\"Порт датчика\",\"type\":\"port\",\"default\":14,\"description\":\"Порт плати за назвою з опису плати (board.sa); у переліку — лише вільні порти, що вміють потрібне. Без опису — номер GPIO.\",\"port\":[\"bus\"]},\"period\":{\"label\":\"Період виміру, мс (не менше 2000)\",\"type\":\"number\",\"default\":5000,\"min\":2000,\"max\":86400000},\"res\":{\"label\":\"Моторесурс\",\"type\":\"resgroup\",\"default\":\"\"}},\"hidden\":[\"read\",\"onFail\"],\"debug\":{\"values\":[\"temp\",\"hum\"]}}", "pid/pid.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 17c3 0 4-10 7-10s3 7 5 7 2-3 6-3\"></path><path d=\"M3 11h18\" stroke-dasharray=\"2 3\"></path></svg>", "pid/edit.json": "{\"category\":\"Device\",\"fields\":{\"Kp\":{\"label\":\"Kp — пропорційний\",\"type\":\"text\",\"default\":\"1\",\"description\":\"Коефіцієнт П. Дробове число — через крапку чи кому: 0.35, 2,5.\"},\"Ki\":{\"label\":\"Ki — інтегральний\",\"type\":\"text\",\"default\":\"0\",\"description\":\"Коефіцієнт І: накопичення помилки за секунду (множиться на dt у секундах).\"},\"Kd\":{\"label\":\"Kd — диференційний\",\"type\":\"text\",\"default\":\"0\",\"description\":\"Коефіцієнт Д: по швидкості зміни входу (ділиться на dt у секундах); зміна уставки стрибка не дає.\"},\"dt\":{\"label\":\"dt — крок, мс\",\"type\":\"number\",\"default\":100,\"description\":\"Як часто рахувати (і на скільки множити Ki та ділити Kd). Як у бібліотеці GyverPID — 100 мс.\",\"min\":10,\"max\":60000},\"Min\":{\"label\":\"Min — нижня межа виходу\",\"type\":\"number\",\"default\":0,\"description\":\"Вихід і інтегральна складова не опускаються нижче.\",\"min\":-1000000,\"max\":1000000},\"Max\":{\"label\":\"Max — верхня межа виходу\",\"type\":\"number\",\"default\":255,\"description\":\"Як у GyverPID — 255; для ШІМ (pwm.set) — 1023.\",\"min\":-1000000,\"max\":1000000},\"Reverse\":{\"label\":\"Reverse — зворотний напрямок\",\"type\":\"boolean\",\"default\":false,\"description\":\"Більший вихід зменшує вхід (охолодження замість нагріву).\"},\"Mode\":{\"label\":\"Mode — режим П\",\"type\":\"select\",\"default\":\"error\",\"description\":\"По помилці — звичайний ПІД; по швидкості (ON_RATE) — П рахується від зміни входу, без перерегулювання.\",\"options\":[{\"value\":\"error\",\"label\":\"по помилці (ON_ERROR)\"},{\"value\":\"rate\",\"label\":\"по швидкості (ON_RATE)\"}]},\"Setpoint\":{\"label\":\"Setpoint — уставка\",\"type\":\"text\",\"default\":\"0\",\"description\":\"Бажане значення входу. Змінюється і наживо — точкою doSetpoint.\"},\"Auto\":{\"label\":\"Auto — рахувати кожні dt\",\"type\":\"boolean\",\"default\":true,\"description\":\"Так — подія onOutput кожні dt мс, щойно прийшов перший вхід; ні — лише за викликом doCompute.\"}},\"hidden\":[\"doCompute\",\"doReset\"],\"debug\":{\"values\":[\"Output\",\"Input\"]}}", "memory/memory.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\"></rect><path d=\"M9 3v3M15 3v3M9 18v3M15 18v3M9 10h6M9 14h4\"></path></svg>", "memory/edit.json": "{\"category\":\"Device\",\"fields\":{\"Default\":{\"label\":\"Default — значення за замовчуванням\",\"type\":\"text\",\"default\":\"0\",\"description\":\"Що в комірці після створення і після doClear. Ціле («0», «-5») стає числом, решта — текстом.\"}},\"hidden\":[\"doClear\",\"doDefault\"],\"shown\":[\"Value\"],\"debug\":{\"values\":[\"Value\"]}}", "mqtt/mqtt.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20a1 1 0 1 0 0.01 0\"></path><path d=\"M4 14a6 6 0 0 1 6 6\"></path><path d=\"M4 8a12 12 0 0 1 12 12\"></path><path d=\"M15 4h5v5\"></path><path d=\"M20 4l-6 6\"></path></svg>", "mqtt/edit.json": "{\"category\":\"Network\",\"fields\":{\"broker\":{\"label\":\"Брокер (адреса:порт)\",\"type\":\"text\",\"default\":\"\",\"description\":\"IP або імʼя брокера і порт, напр. 192.0.2.10:1883 (порт типово 1883). Порожнє — клієнт вимкнено.\"},\"address\":{\"label\":\"Своя скринька\",\"type\":\"text\",\"default\":\"\",\"description\":\"Топік-адреса цієї плати, напр. sota/th16: плата слухає sota/th16/i і відповідає в sota/th16/o тими самими пакетами, що живий канал редактора. Порожнє — схема через брокер не ходить.\"},\"user\":{\"label\":\"Користувач\",\"type\":\"text\",\"default\":\"\",\"description\":\"Логін на брокері (порожнє — без входу).\"},\"pass\":{\"label\":\"Пароль\",\"type\":\"password\",\"default\":\"\",\"description\":\"Пароль на брокері: на платі зберігається, назад не показується.\"},\"pubs\":{\"label\":\"Публікувати (топік на рядок)\",\"type\":\"textarea\",\"default\":\"\",\"description\":\"Рядок 1 — топік точки pub1, рядок 2 — pub2… (до 8): дані виклику точки йдуть у цей топік.\"},\"subs\":{\"label\":\"Підписка (фільтр на рядок)\",\"type\":\"textarea\",\"default\":\"\",\"description\":\"Фільтри топіків (+ — рівень, # — решта), до 8: повідомлення — подія message і подія subK рядка, з яким збігся топік.\"}},\"hidden\":[\"pub2\",\"pub3\",\"pub4\",\"pub5\",\"pub6\",\"pub7\",\"pub8\",\"sub2\",\"sub3\",\"sub4\",\"sub5\",\"sub6\",\"sub7\",\"sub8\",\"up\",\"down\"]}", "hub/hub.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h16M4 17h16M12 7v10\"></path><path d=\"M3 5.500v3M3 15.500v3M21 5.500v3M21 15.500v3\"></path></svg>", "hub/edit.json": "{\"category\":\"Logic\",\"fields\":{\"icon\":{\"label\":\"Вигляд\",\"type\":\"icon\",\"options\":[\"hub\",\"dot-up\",\"dot-down\"],\"default\":\"hub\",\"description\":\"Планка або крапка на перетині ліній: друга лінія входить згори чи знизу. Крапка вміщує до 3 входів в 1 вихід або 1 вхід у до 3 виходів. Лише в редакторі — на плату не йде.\"},\"ins\":{\"label\":\"Входів\",\"type\":\"number\",\"default\":1,\"description\":\"Скільки точок-входів (від 1 до 8). Виклик у будь-який вхід запускає всі виходи.\",\"min\":1,\"max\":8},\"outs\":{\"label\":\"Виходів\",\"type\":\"number\",\"default\":2,\"description\":\"Скільки подій-виходів (від 1 до 8). Спрацьовують по черзі, згори вниз.\",\"min\":1,\"max\":8}}}", "linkmqtt/edit.json": "{\"category\":\"Link\",\"title\":\"MQTT\",\"fields\":{\"where\":{\"label\":\"Брокер (вузол:порт)\",\"type\":\"text\",\"default\":\"\",\"description\":\"IP або імʼя брокера і порт, напр. 192.0.2.10:1883 чи broker.emqx.io (порт типово 1883, без TLS). Разом із протоколом це адреса контуру: mqtt:вузол:порт.\"},\"user\":{\"label\":\"Користувач\",\"type\":\"text\",\"default\":\"\",\"description\":\"Логін на брокері (порожньо — без входу).\"},\"pass\":{\"label\":\"Пароль\",\"type\":\"password\",\"default\":\"\",\"description\":\"Пароль на брокері: на платі зберігається, назад не показується. Порожньо — не міняти.\"}}}", "sysinfo/sysinfo.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"1.5\"></rect><path d=\"M9.5 14.5v-2M12 14.5v-5M14.5 14.5v-3.5\"></path><path d=\"M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3\"></path></svg>", "auth/auth.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"></rect><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"></path></svg>", "desktop/desktop.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\"></rect><line x1=\"8\" y1=\"21\" x2=\"16\" y2=\"21\"></line><line x1=\"12\" y1=\"17\" x2=\"12\" y2=\"21\"></line></svg>", "link/link.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" ><path d=\"M9 15l6 -6\" /><path d=\"M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464\" /><path d=\"M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463\" /></svg>", "net/net.svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 9a15 15 0 0 1 20 0\"></path><path d=\"M5.5 12.5a10 10 0 0 1 13 0\"></path><path d=\"M9 16a5 5 0 0 1 6 0\"></path><line x1=\"12\" y1=\"20\" x2=\"12.01\" y2=\"20\"></line></svg>", "esp8266/editor.json": "{\"level\":{\"schema\":{\"ide\":{\"Sota\":[\"web\",1],\"main\":{\"@k\":\"main\",\"@f\":\"insert\",\"main_id\":\"app-root\",\"grid\":{\"cols\":[{\"nat\":240,\"min\":240,\"max\":240,\"resize\":true},{\"nat\":900},{\"nat\":260,\"min\":260,\"max\":260,\"resize\":true}],\"rows\":[{\"nat\":40,\"min\":40,\"max\":40},{\"nat\":600},{\"nat\":0,\"min\":0,\"max\":0},{\"nat\":24,\"min\":24,\"max\":24}],\"cells\":{\"app-left\":{\"col\":0,\"row\":0,\"rowSpan\":3},\"app-content-logic\":{\"col\":1,\"row\":1,\"visible\":true},\"app-content-visual\":{\"col\":1,\"row\":1,\"visible\":false},\"app-hidden\":{\"col\":1,\"row\":2,\"visible\":false},\"app-right\":{\"col\":2,\"row\":0,\"rowSpan\":3},\"app-status\":{\"col\":0,\"row\":3,\"colSpan\":3},\"app-hud\":{\"col\":1,\"row\":0}}},\"points\":{\"R\":[{\"name\":\"save\",\"type\":\"rlink\",\"visible\":true},{\"name\":\"put\",\"type\":\"rlink\",\"visible\":true},{\"name\":\"drop\",\"type\":\"rlink\",\"visible\":true},{\"name\":\"forget\",\"type\":\"rlink\",\"visible\":true}],\"B\":[{\"name\":\"name\",\"type\":\"val\",\"visible\":true},{\"name\":\"data\",\"type\":\"val\",\"visible\":true}],\"L\":[{\"name\":\"done\",\"type\":\"fn\",\"visible\":true},{\"name\":\"fail\",\"type\":\"fn\",\"visible\":true}]}},\"tb\":{\"@k\":\"toolbar\",\"@f\":\"insert\",\"main_id\":\"app-hud\",\"left\":\"tb-left\",\"center\":\"tb-center\",\"right\":\"tb-right\"},\"bUndoL\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"undo\",\"key\":\"undoL\",\"title\":\"Скасувати (Ctrl+Z)\"},\"bRedoL\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"redo\",\"key\":\"redoL\",\"title\":\"Повторити (Ctrl+Shift+Z)\"},\"bShotL\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"photoDown\",\"key\":\"shotL\",\"title\":\"Зберегти схему картинкою (у файлі — сама схема)\"},\"dDel\":{\"@k\":\"divider\",\"@f\":\"insert\",\"main_id\":\"tb-left\"},\"bClose\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"close\",\"key\":\"close\",\"title\":\"Видалити виділене (Delete)\"},\"bField\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-right\",\"icon\":\"settings\",\"key\":\"field\",\"title\":\"Налаштування поля\",\"@l\":{\"click\":[\"fieldMenu\",\"toggle\",{}]}},\"fieldMenu\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"anchor_id\":\"tb-right\",\"close_outside\":true,\"mode\":\"tiles\",\"title\":\"\"},\"ph\":{\"@k\":\"toolbar\",\"@f\":\"insert\",\"main_id\":\"app-left\",\"left\":\"ph-left\",\"center\":\"ph-center\",\"right\":\"ph-right\"},\"phTab\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ph-left\",\"icon\":\"components\",\"key\":\"palTab\",\"title\":\"Компоненти\"},\"phName\":{\"@k\":\"label\",\"@f\":\"insert\",\"main_id\":\"ph-center\",\"text\":\"Компоненти\",\"cls\":\"sota-head-name ph-pal\"},\"phLevel\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ph-right\",\"icon\":\"filter\",\"key\":\"level\",\"title\":\"Рівень користувача: які компоненти показувати\",\"@l\":{\"click\":[\"levelMenu\",\"toggle\",{}]}},\"phAdd\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ph-right\",\"icon\":\"plus\",\"key\":\"palAdd\",\"title\":\"Маркетплейс: встановити деталі з репозиторіїв\"},\"levelMenu\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"anchor_id\":\"ph-right\",\"close_outside\":true,\"mode\":\"tiles\",\"title\":\"\"},\"pal\":{\"@k\":\"palette\",\"@f\":\"insert\",\"main_id\":\"app-left\",\"source\":\"/~ide/esp8266/editor.json\"},\"ed\":{\"@k\":\"editor\",\"@f\":\"insert\"},\"le\":{\"@k\":\"logiceditor\",\"@f\":\"insert\",\"main_id\":\"app-content-logic\"},\"ih\":{\"@k\":\"toolbar\",\"@f\":\"insert\",\"main_id\":\"app-right\",\"left\":\"ih-left\",\"center\":\"ih-center\"},\"ihSet\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ih-left\",\"icon\":\"wrench\",\"key\":\"settings\",\"title\":\"Налаштування\",\"@l\":{\"click\":[\"insp\",\"setTab\",{\"key\":\"settings\"}]}},\"ihPts\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ih-left\",\"icon\":\"output\",\"key\":\"points\",\"title\":\"Точки\",\"@l\":{\"click\":[\"insp\",\"setTab\",{\"key\":\"points\"}]}},\"ihNameS\":{\"@k\":\"label\",\"@f\":\"insert\",\"main_id\":\"ih-center\",\"text\":\"Налаштування\",\"cls\":\"sota-head-name ih-s\"},\"ihNameP\":{\"@k\":\"label\",\"@f\":\"insert\",\"main_id\":\"ih-center\",\"text\":\"Точки\",\"cls\":\"sota-head-name ih-p\"},\"insp\":{\"@k\":\"inspector\",\"@f\":\"insert\",\"main_id\":\"app-right\"},\"sb\":{\"@k\":\"statusbar\",\"@f\":\"insert\",\"main_id\":\"app-status\",\"buttons\":[],\"center\":\"SotaIDE\",\"right\":\"Тягніть, щоб пересунути · від точки до точки — дріт\"},\"log\":{\"@k\":\"console\",\"@f\":\"insert\",\"address\":\"console\"},\"devWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Пристрої\"},\"mktWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Маркетплейс\"},\"mapWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Таблиця узгодження\"},\"findWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Пошук\"},\"mdWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Опис\"},\"svcWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Сервіс\"},\"resWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Моторесурс\"},\"schWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Розклад\"}}}},\"components\":[{\"type\":\"led\",\"category\":\"Device\",\"label\":\"Вихід\",\"plug\":0,\"level\":1},{\"type\":\"rgb\",\"category\":\"Device\",\"label\":\"RGB-світлодіод\",\"plug\":23,\"level\":1},{\"type\":\"rtc\",\"category\":\"Device\",\"level\":4},{\"type\":\"schedule\",\"category\":\"Device\",\"label\":\"Розклад\",\"plug\":25,\"level\":1},{\"type\":\"service\",\"category\":\"Device\",\"label\":\"Сервіс\",\"plug\":26,\"level\":1},{\"type\":\"resource\",\"category\":\"Device\",\"label\":\"Моторесурс\",\"plug\":27,\"level\":1},{\"type\":\"button\",\"category\":\"Device\",\"plug\":1,\"level\":1},{\"type\":\"wifi\",\"category\":\"Device\",\"level\":3},{\"type\":\"fs\",\"category\":\"Device\",\"level\":4},{\"type\":\"roles\",\"category\":\"Device\",\"level\":4},{\"type\":\"login\",\"category\":\"Device\",\"level\":4},{\"type\":\"timer\",\"category\":\"Device\",\"plug\":8,\"level\":1},{\"type\":\"users\",\"category\":\"Device\",\"level\":4},{\"type\":\"apps\",\"category\":\"Device\",\"level\":3},{\"type\":\"gpio\",\"category\":\"Device\",\"hidden\":true,\"plug\":12,\"level\":2},{\"type\":\"teleport\",\"category\":\"System\",\"level\":3},{\"type\":\"devices\",\"category\":\"Device\",\"level\":4},{\"type\":\"loader\",\"category\":\"Device\",\"level\":3},{\"type\":\"am2301\",\"category\":\"Device\",\"plug\":18,\"level\":1},{\"type\":\"pid\",\"category\":\"Device\",\"plug\":20,\"level\":2},{\"type\":\"memory\",\"category\":\"Device\",\"plug\":21,\"level\":2},{\"type\":\"mqtt\",\"category\":\"Network\",\"hidden\":true,\"level\":2},{\"type\":\"hub\",\"category\":\"Logic\",\"visual\":false,\"level\":2},{\"type\":\"sysinfo\",\"category\":\"Device\",\"level\":4},{\"type\":\"web\",\"label\":\"UI\",\"category\":\"Platform\",\"level\":2},{\"type\":\"esp8266\",\"label\":\"Група\",\"icon\":\"components\",\"category\":\"Platform\",\"level\":3},{\"type\":\"canvasbutton\",\"label\":\"Кнопка\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasslider\",\"label\":\"Повзунок\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasswitch\",\"label\":\"Перемикач\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasjoystick\",\"label\":\"Джойстик\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasinput\",\"label\":\"Поле вводу\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvaslamp\",\"label\":\"Лампа\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"monitor\",\"label\":\"Монітор\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvaschart\",\"label\":\"Графік\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"debug\",\"label\":\"Шина\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"comment\",\"label\":\"Опис\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":4},{\"type\":\"link\",\"label\":\"Посилання\",\"category\":\"Desktop\",\"level\":1}],\"system\":[\"desk\",\"setup\",\"ide\",\"files\",\"kasm\",\"pi\",\"checks\",\"kb\",\"build\",\"git\",\"users\"]}", "web/editor.json": "{\"level\":{\"schema\":{\"ide\":{\"Sota\":[\"web\",1],\"main\":{\"@k\":\"main\",\"@f\":\"insert\",\"main_id\":\"app-root\",\"grid\":{\"cols\":[{\"nat\":240,\"min\":240,\"max\":240,\"resize\":true},{\"nat\":900},{\"nat\":260,\"min\":260,\"max\":260,\"resize\":true}],\"rows\":[{\"nat\":40,\"min\":40,\"max\":40},{\"nat\":600},{\"nat\":0,\"min\":0,\"max\":0},{\"nat\":24,\"min\":24,\"max\":24}],\"cells\":{\"app-left\":{\"col\":0,\"row\":0,\"rowSpan\":3},\"app-content-logic\":{\"col\":1,\"row\":1,\"visible\":true},\"app-content-visual\":{\"col\":1,\"row\":1,\"visible\":false},\"app-hidden\":{\"col\":1,\"row\":2,\"visible\":false},\"app-right\":{\"col\":2,\"row\":0,\"rowSpan\":3},\"app-status\":{\"col\":0,\"row\":3,\"colSpan\":3},\"app-hud\":{\"col\":1,\"row\":0}}},\"points\":{\"R\":[{\"name\":\"save\",\"type\":\"rlink\",\"visible\":true},{\"name\":\"put\",\"type\":\"rlink\",\"visible\":true},{\"name\":\"drop\",\"type\":\"rlink\",\"visible\":true},{\"name\":\"forget\",\"type\":\"rlink\",\"visible\":true}],\"B\":[{\"name\":\"name\",\"type\":\"val\",\"visible\":true},{\"name\":\"data\",\"type\":\"val\",\"visible\":true}],\"L\":[{\"name\":\"done\",\"type\":\"fn\",\"visible\":true},{\"name\":\"fail\",\"type\":\"fn\",\"visible\":true}]}},\"tb\":{\"@k\":\"toolbar\",\"@f\":\"insert\",\"main_id\":\"app-hud\",\"left\":\"tb-left\",\"center\":\"tb-center\",\"right\":\"tb-right\"},\"seg\":{\"@k\":\"segment\",\"@f\":\"insert\",\"@l\":{\"change\":[\"segHub\",\"in1\",{}]},\"main_id\":\"tb-left\",\"items\":[{\"key\":\"logic\",\"label\":\"Logic\"},{\"key\":\"visual\",\"label\":\"Visual\"}],\"active\":\"logic\"},\"segHub\":{\"@k\":\"hub\",\"@f\":\"insert\",\"main_id\":null,\"ins\":1,\"outs\":2,\"@l\":{\"out1\":[\"main\",\"switchView\",{}],\"out2\":[\"seg\",\"setActive\",{}]}},\"dA\":{\"@k\":\"divider\",\"@f\":\"insert\",\"main_id\":\"tb-left\"},\"bUndoL\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"undo\",\"key\":\"undoL\",\"title\":\"Скасувати (Ctrl+Z)\"},\"bRedoL\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"redo\",\"key\":\"redoL\",\"title\":\"Повторити (Ctrl+Shift+Z)\"},\"bShotL\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"photoDown\",\"key\":\"shotL\",\"title\":\"Зберегти схему картинкою (у файлі — сама схема)\"},\"dDel\":{\"@k\":\"divider\",\"@f\":\"insert\",\"main_id\":\"tb-left\"},\"bClose\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-left\",\"icon\":\"close\",\"key\":\"close\",\"title\":\"Видалити виділене (Delete)\"},\"bTv\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"@l\":{\"click\":[\"cg\",\"setDevice\",{\"mode\":\"tv\"}]},\"main_id\":\"tb-center\",\"icon\":\"monitor\",\"key\":\"tv\",\"active\":true,\"title\":\"Desktop\"},\"bLaptop\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"@l\":{\"click\":[\"cg\",\"setDevice\",{\"mode\":\"laptop\"}]},\"main_id\":\"tb-center\",\"icon\":\"laptop\",\"key\":\"laptop\",\"title\":\"Laptop\"},\"bPhone\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"@l\":{\"click\":[\"cg\",\"setDevice\",{\"mode\":\"phone\"}]},\"main_id\":\"tb-center\",\"icon\":\"phone\",\"key\":\"phone\",\"title\":\"Phone\"},\"bGuides\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"@l\":{\"click\":[\"cg\",\"toggleGuides\",{}]},\"main_id\":\"tb-right\",\"icon\":\"grid\",\"key\":\"guides\",\"active\":true,\"title\":\"Направляючі (режим 1↔2)\"},\"bEye\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"@l\":{\"click\":[\"cg\",\"togglePreview\",{}]},\"main_id\":\"tb-right\",\"icon\":\"eye\",\"key\":\"run\",\"title\":\"Робочий режим (3)\"},\"bCamera\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"@l\":{\"click\":[\"cg\",\"saveSnapshot\",{}]},\"main_id\":\"tb-right\",\"icon\":\"camera\",\"key\":\"shot\",\"title\":\"Знімок під ширину\"},\"bField\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"tb-right\",\"icon\":\"settings\",\"key\":\"field\",\"title\":\"Налаштування поля\",\"@l\":{\"click\":[\"fieldMenu\",\"toggle\",{}]}},\"fieldMenu\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"anchor_id\":\"tb-right\",\"close_outside\":true,\"mode\":\"tiles\",\"title\":\"\"},\"ph\":{\"@k\":\"toolbar\",\"@f\":\"insert\",\"main_id\":\"app-left\",\"left\":\"ph-left\",\"center\":\"ph-center\",\"right\":\"ph-right\"},\"phTab\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ph-left\",\"icon\":\"components\",\"key\":\"palTab\",\"title\":\"Компоненти\"},\"phName\":{\"@k\":\"label\",\"@f\":\"insert\",\"main_id\":\"ph-center\",\"text\":\"Компоненти\",\"cls\":\"sota-head-name ph-pal\"},\"phLevel\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ph-right\",\"icon\":\"filter\",\"key\":\"level\",\"title\":\"Рівень користувача: які компоненти показувати\",\"@l\":{\"click\":[\"levelMenu\",\"toggle\",{}]}},\"phAdd\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ph-right\",\"icon\":\"plus\",\"key\":\"palAdd\",\"title\":\"Маркетплейс: встановити деталі з репозиторіїв\"},\"levelMenu\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"anchor_id\":\"ph-right\",\"close_outside\":true,\"mode\":\"tiles\",\"title\":\"\"},\"pal\":{\"@k\":\"palette\",\"@f\":\"insert\",\"main_id\":\"app-left\",\"source\":\"/~ide/web/editor.json\"},\"ed\":{\"@k\":\"editor\",\"@f\":\"insert\"},\"cg\":{\"@k\":\"canvasgrid\",\"@f\":\"insert\",\"@l\":{\"select\":[\"insp\",\"refresh\",{}],\"change\":[\"insp\",\"refresh\",{}],\"hidden\":[\"hiddenWin\",\"setItems\",{}]},\"main_id\":\"app-content-visual\"},\"le\":{\"@k\":\"logiceditor\",\"@f\":\"insert\",\"main_id\":\"app-content-logic\"},\"ih\":{\"@k\":\"toolbar\",\"@f\":\"insert\",\"main_id\":\"app-right\",\"left\":\"ih-left\",\"center\":\"ih-center\"},\"ihSet\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ih-left\",\"icon\":\"wrench\",\"key\":\"settings\",\"title\":\"Налаштування\",\"@l\":{\"click\":[\"insp\",\"setTab\",{\"key\":\"settings\"}]}},\"ihPts\":{\"@k\":\"iconbutton\",\"@f\":\"insert\",\"main_id\":\"ih-left\",\"icon\":\"output\",\"key\":\"points\",\"title\":\"Точки\",\"@l\":{\"click\":[\"insp\",\"setTab\",{\"key\":\"points\"}]}},\"ihNameS\":{\"@k\":\"label\",\"@f\":\"insert\",\"main_id\":\"ih-center\",\"text\":\"Налаштування\",\"cls\":\"sota-head-name ih-s\"},\"ihNameP\":{\"@k\":\"label\",\"@f\":\"insert\",\"main_id\":\"ih-center\",\"text\":\"Точки\",\"cls\":\"sota-head-name ih-p\"},\"insp\":{\"@k\":\"inspector\",\"@f\":\"insert\",\"@l\":{\"change\":[\"cg\",\"update\",{}],\"visible\":[\"cg\",\"setWidgetVisible\",{}]},\"main_id\":\"app-right\"},\"hiddenWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"@l\":{\"pick\":[\"cg\",\"restoreWidget\",{}],\"close\":[\"main\",\"toggleDrawer\",{\"cell\":\"app-hidden\"}]},\"main_id\":\"app-hidden\",\"title\":\"Приховані компоненти\",\"mode\":\"tiles\",\"empty_text\":\"Немає прихованих\"},\"sb\":{\"@k\":\"statusbar\",\"@f\":\"insert\",\"@l\":{\"click\":[\"main\",\"toggleDrawer\",{\"cell\":\"app-hidden\",\"size\":160}]},\"main_id\":\"app-status\",\"buttons\":[{\"key\":\"hidden\",\"icon\":\"keyboard\",\"title\":\"Приховані компоненти\"}],\"center\":\"SotaIDE\",\"right\":\"Тягніть, щоб пересунути · від точки до точки — дріт\"},\"log\":{\"@k\":\"console\",\"@f\":\"insert\",\"address\":\"console\"},\"devWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Пристрої\"},\"mktWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Маркетплейс\"},\"mapWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Таблиця узгодження\"},\"findWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Пошук\"},\"mdWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Опис\"},\"svcWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Сервіс\"},\"resWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Моторесурс\"},\"schWin\":{\"@k\":\"window\",\"@f\":\"insert\",\"open\":false,\"overlay\":true,\"mode\":\"content\",\"title\":\"Розклад\"}}}},\"components\":[{\"type\":\"box\",\"category\":\"UI\",\"visual\":true,\"level\":2},{\"type\":\"label\",\"category\":\"UI\",\"visual\":true,\"level\":1},{\"type\":\"input\",\"category\":\"UI\",\"visual\":true,\"level\":2},{\"type\":\"click\",\"category\":\"UI\",\"visual\":true,\"level\":1},{\"type\":\"select\",\"category\":\"UI\",\"visual\":true,\"level\":2},{\"type\":\"clock\",\"category\":\"UI\",\"visual\":true,\"level\":2},{\"type\":\"mark\",\"category\":\"UI\",\"visual\":true,\"level\":3},{\"type\":\"list\",\"category\":\"UI\",\"visual\":true,\"level\":2},{\"type\":\"level\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"tiles\",\"category\":\"UI\",\"visual\":true,\"level\":3},{\"type\":\"windows\",\"category\":\"UI\",\"visual\":true,\"level\":3},{\"type\":\"slider\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":1},{\"type\":\"switch\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":1},{\"type\":\"lamp\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":1},{\"type\":\"chart\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"tree\",\"category\":\"UI\",\"visual\":true,\"level\":3},{\"type\":\"circuit\",\"category\":\"UI\",\"visual\":true,\"level\":4},{\"type\":\"go\",\"category\":\"UI\",\"visual\":false,\"level\":3},{\"type\":\"cond\",\"category\":\"UI\",\"visual\":false,\"level\":3},{\"type\":\"map\",\"category\":\"UI\",\"visual\":false,\"extra\":true,\"level\":3},{\"type\":\"teleport\",\"category\":\"System\",\"visual\":false,\"level\":3},{\"type\":\"sheet\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"video\",\"category\":\"Media\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"joystick\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"search\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"liquid\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":1},{\"type\":\"netmenu\",\"category\":\"UI\",\"visual\":true,\"level\":3},{\"type\":\"devscan\",\"category\":\"UI\",\"visual\":true,\"level\":3},{\"type\":\"rows\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"choice\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":1},{\"type\":\"feed\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"flash\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"reader\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"filemanager\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":2},{\"type\":\"agree\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":4},{\"type\":\"sysview\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":4},{\"type\":\"profile\",\"category\":\"UI\",\"visual\":true,\"extra\":true,\"level\":4},{\"type\":\"hub\",\"category\":\"Logic\",\"visual\":false,\"level\":2},{\"type\":\"grid\",\"category\":\"Layout\",\"level\":3},{\"type\":\"canvasbutton\",\"label\":\"Кнопка\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasslider\",\"label\":\"Повзунок\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasswitch\",\"label\":\"Перемикач\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasjoystick\",\"label\":\"Джойстик\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvasinput\",\"label\":\"Поле вводу\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvaslamp\",\"label\":\"Лампа\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"monitor\",\"label\":\"Монітор\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"canvaschart\",\"label\":\"Графік\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"debug\",\"label\":\"Шина\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":2},{\"type\":\"comment\",\"label\":\"Опис\",\"category\":\"Відладка\",\"visual\":false,\"tool\":true,\"extra\":true,\"level\":4}]}"};
const __TABLE = [{"id": 0, "name": "led", "platform": "esp8266", "cfg": 20, "slots": ["pin", "on", "inv", "color", "pinG", "pinB", "slow", "period", "from", "to", "map", "rows", "duty", "input", "svc", "svcoff", "svcon", "svcmode", "real", "res"], "points": ["on", "off", "toggle", "set"], "events": []}, {"id": 23, "name": "rgb", "platform": "esp8266", "cfg": 6, "slots": ["pinR", "pinG", "pinB", "color", "on", "inv"], "points": ["on", "off", "toggle", "set", "setColor"], "events": []}, {"id": 24, "name": "rtc", "platform": "esp8266", "cfg": 2, "builtin": true, "slots": ["tz", "server", "time", "date", "synced"], "points": [], "events": ["minute"]}, {"id": 25, "name": "schedule", "platform": "esp8266", "cfg": 4, "slots": ["mode", "loop", "rows", "t0", "run", "step", "state"], "points": ["start", "stop"], "events": ["out1", "out2", "out3", "out4", "out5", "out6", "out7", "out8", "done"]}, {"id": 26, "name": "service", "platform": "esp8266", "cfg": 2, "slots": ["name", "mode", "alarm", "state"], "points": ["mode", "alarm"], "events": ["change"]}, {"id": 27, "name": "resource", "platform": "esp8266", "cfg": 4, "slots": ["name", "limit", "sec", "starts", "run", "hours", "over"], "points": ["reset"], "events": ["limit"]}, {"id": 1, "name": "button", "platform": "esp8266", "cfg": 6, "slots": ["pin", "high", "pressed", "res", "latch", "start", "state"], "points": [], "events": ["press", "release", "change"]}, {"id": 2, "name": "adc", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 165, "name": "mq135gas", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 166, "name": "apepump", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 3, "name": "wifi", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["name", "pass", "ssid", "ip", "rssi", "ap", "trial", "list", "kinds"], "points": ["apply", "scan", "ap"], "events": ["changed", "found"]}, {"id": 4, "name": "fs", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["name", "data", "view", "path", "op", "from", "why", "user"], "points": ["save", "delete", "put", "drop"], "events": ["done", "fail", "changed"]}, {"id": 5, "name": "roles", "platform": "esp8266", "cfg": 4, "secret": ["users", "asks"], "builtin": true, "slots": ["tree", "users", "asks", "self"], "points": [], "events": []}, {"id": 6, "name": "login", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["user", "pass", "open", "keep", "again", "self"], "points": ["login", "logout", "join"], "events": ["ok", "fail", "out", "short", "wait", "sent", "taken", "full", "pending"]}, {"id": 7, "name": "update", "platform": "esp8266", "slots": [], "points": []}, {"id": 8, "name": "timer", "platform": "esp8266", "cfg": 3, "slots": ["Interval", "Enable", "AutoStop", "Enabled"], "points": ["doTimer", "doStop", "doToggle", "set"], "events": ["onTimer", "onStop", "change"]}, {"id": 9, "name": "web", "platform": "esp8266", "cfg": 1, "builtin": true, "slots": ["name", "in0", "in1", "in2", "in3", "in4", "in5", "in6", "in7", "out0", "out1", "out2", "out3", "out4", "out5", "out6", "out7", "ev0", "ev1", "ev2", "ev3", "ev4", "ev5", "ev6", "ev7", "user", "role", "now", "val0", "val1", "val2", "val3", "val4", "val5", "val6", "val7", "rights", "ava"], "points": ["u0", "u1", "u2", "u3", "u4", "u5", "u6", "u7", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7"], "events": ["e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7"]}, {"id": 10, "name": "users", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["name", "role", "pass", "tree", "list", "view", "right", "self", "asks", "me"], "points": ["add", "del", "settree", "grant", "accept", "reject", "setself", "own"], "events": ["done", "fail", "bad"]}, {"id": 11, "name": "apps", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["list", "fw"], "points": [], "events": []}, {"id": 12, "name": "gpio", "platform": "esp8266", "cfg": 4, "slots": ["pin", "mode", "value", "inv"], "points": ["on", "off", "toggle", "set"], "events": ["change", "rise", "fall"]}, {"id": 13, "name": "pwm", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 14, "name": "teleport", "platform": "esp8266", "cfg": 1, "builtin": true, "slots": ["name", "in0", "in1", "in2", "in3", "in4", "in5", "in6", "in7", "out0", "out1", "out2", "out3", "out4", "out5", "out6", "out7", "ev0", "ev1", "ev2", "ev3", "ev4", "ev5", "ev6", "ev7", "user", "role", "now", "val0", "val1", "val2", "val3", "val4", "val5", "val6", "val7"], "points": ["u0", "u1", "u2", "u3", "u4", "u5", "u6", "u7", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7"], "events": ["e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7"]}, {"id": 15, "name": "esp8266", "platform": "esp8266", "cfg": 3, "builtin": true, "slots": ["name", "address", "period"], "points": [], "events": []}, {"id": 16, "name": "devices", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["name", "url", "key", "kname", "list", "keys", "found", "issued"], "points": ["add", "del", "issue", "revoke", "scan", "adopt"], "events": ["done", "fail", "found"]}, {"id": 17, "name": "loader", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["classes", "free", "state", "error", "repos", "sums", "used", "got", "version", "board", "sketch", "area", "sign", "up", "heap", "block", "reset", "exc", "epc", "addr", "err", "start", "why", "fails", "base", "next", "abi", "docs", "webs", "ticks", "ms", "tick", "gap", "stack", "avail", "step", "left", "all", "skip"], "points": ["get", "remove", "repos", "put", "relink", "doc", "fw", "start", "check", "update"], "events": ["done", "fail"]}, {"id": 18, "name": "am2301", "platform": "esp8266", "cfg": 6, "slots": ["pin", "period", "temp", "hum", "state", "res"], "points": ["read"], "events": ["onTemp", "onHum", "onFail"]}, {"id": 19, "name": "llm", "platform": "esp8266", "cfg": 0, "builtin": true, "slots": ["url", "model", "key", "about", "opts"], "points": ["get", "set", "about"], "events": ["cfg", "fail", "done"]}, {"id": 20, "name": "pid", "platform": "esp8266", "cfg": 10, "slots": ["Kp", "Ki", "Kd", "dt", "Min", "Max", "Reverse", "Mode", "Setpoint", "Auto", "Input", "Output", "Integral"], "points": ["doInput", "doSetpoint", "doCompute", "doReset"], "events": ["onOutput"]}, {"id": 21, "name": "memory", "platform": "esp8266", "cfg": 1, "slots": ["Default", "Value"], "points": ["doValue", "doClear", "doDefault"], "events": ["onData"]}, {"id": 22, "name": "mqtt", "platform": "esp8266", "cfg": 6, "slots": ["broker", "address", "user", "pass", "pubs", "subs", "state", "topic", "payload"], "points": ["send", "pub1", "pub2", "pub3", "pub4", "pub5", "pub6", "pub7", "pub8"], "events": ["message", "up", "down", "sub1", "sub2", "sub3", "sub4", "sub5", "sub6", "sub7", "sub8"]}, {"id": 16, "name": "window", "platform": "web", "slots": ["in", "title", "src"], "points": ["close"], "events": []}, {"id": 18, "name": "filemanager", "platform": "web", "only": "linux,esp32", "slots": ["in", "path", "view", "cls", "room"], "points": ["refresh"], "events": []}, {"id": 19, "name": "addressbar", "platform": "web", "slots": [], "points": []}, {"id": 20, "name": "canvasgrid", "platform": "web", "slots": [], "points": []}, {"id": 21, "name": "palette", "platform": "web", "slots": [], "points": []}, {"id": 22, "name": "inspector", "platform": "web", "slots": [], "points": []}, {"id": 23, "name": "logiceditor", "platform": "web", "slots": [], "points": []}, {"id": 24, "name": "box", "platform": "web", "slots": ["in", "cls"], "points": [], "events": []}, {"id": 25, "name": "label", "platform": "web", "slots": ["in", "text", "cls"], "points": [], "events": []}, {"id": 26, "name": "input", "platform": "web", "slots": ["in", "hint", "type", "value", "cls", "rule", "form"], "points": ["focus"], "events": ["enter"]}, {"id": 27, "name": "click", "platform": "web", "slots": ["in", "text", "cls", "off", "form"], "points": [], "events": ["press"]}, {"id": 28, "name": "select", "platform": "web", "slots": ["in", "options", "store", "cls", "value"], "points": [], "events": ["change"]}, {"id": 29, "name": "clock", "platform": "web", "slots": ["in", "cls", "short"], "points": ["set"], "events": []}, {"id": 32, "name": "mark", "platform": "web", "slots": ["in", "cls", "anim"], "points": [], "events": []}, {"id": 33, "name": "sotaide", "platform": "web", "module": true, "slots": ["in", "group"], "points": [], "events": [], "needs": ["page"]}, {"id": 34, "name": "page", "platform": "web", "module": true, "slots": ["in", "group"], "points": [], "events": []}, {"id": 35, "name": "go", "platform": "web", "slots": ["url"], "points": ["open"], "events": ["back"]}, {"id": 36, "name": "cond", "platform": "web", "slots": ["value"], "points": [], "events": ["yes", "no"]}, {"id": 37, "name": "list", "platform": "web", "slots": ["in", "items", "view", "cls", "value", "rest"], "points": ["click"], "events": ["pick"]}, {"id": 38, "name": "level", "platform": "web", "slots": ["in", "value", "cls"], "points": [], "events": []}, {"id": 39, "name": "map", "platform": "web", "slots": ["value", "map", "text"], "points": [], "events": ["change"]}, {"id": 40, "name": "tiles", "platform": "web", "slots": ["in", "items", "cls", "value"], "points": [], "events": ["pick"]}, {"id": 41, "name": "windows", "platform": "web", "slots": ["in", "open"], "points": ["open"], "events": []}, {"id": 42, "name": "slider", "platform": "web", "slots": ["in", "value", "min", "max", "cls"], "points": [], "events": ["change"]}, {"id": 43, "name": "switch", "platform": "web", "slots": ["in", "value", "cls", "text"], "points": [], "events": ["change"]}, {"id": 44, "name": "lamp", "platform": "web", "slots": ["in", "value", "text", "cls"], "points": ["on", "off", "set"], "events": []}, {"id": 45, "name": "chart", "platform": "web", "slots": ["in", "value", "max", "cls", "min", "target"], "points": ["set", "target"], "events": []}, {"id": 46, "name": "tree", "platform": "web", "slots": ["in", "items", "mark", "bits", "cls", "value", "title", "edit", "right", "toggle"], "points": [], "events": ["pick", "rename", "move", "add", "grant"]}, {"id": 47, "name": "circuit", "platform": "web", "slots": ["in", "cls"], "points": [], "events": []}, {"id": 48, "name": "hub", "platform": "esp8266", "cfg": 2, "builtin": true, "slots": ["ins", "outs"], "points": ["in1", "in2", "in3", "in4", "in5", "in6", "in7", "in8"], "events": ["out1", "out2", "out3", "out4", "out5", "out6", "out7", "out8"]}, {"id": 30, "name": "git", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 200, "name": "linkmqtt", "platform": "esp8266", "cfg": 3, "link": "mqtt", "slots": ["where", "user", "pass", "state"], "points": ["send", "reset"], "events": []}, {"id": 48, "name": "hub", "platform": "web", "slots": ["ins", "outs"], "points": ["in1", "in2", "in3", "in4", "in5", "in6", "in7", "in8"], "events": ["out1", "out2", "out3", "out4", "out5", "out6", "out7", "out8"]}, {"id": 49, "name": "cell", "platform": "web", "slots": ["of", "col", "row", "colSpan", "rowSpan", "visible"], "points": [], "events": []}, {"id": 50, "name": "col", "platform": "web", "slots": ["of", "nat", "min", "max"], "points": [], "events": []}, {"id": 51, "name": "row", "platform": "web", "slots": ["of", "nat", "min", "max"], "points": [], "events": []}, {"id": 52, "name": "view", "platform": "web", "slots": ["of", "width"], "points": [], "events": []}, {"id": 53, "name": "place", "platform": "web", "slots": ["view", "cell", "col", "row", "colSpan", "rowSpan", "visible"], "points": [], "events": []}, {"id": 54, "name": "pair", "platform": "web", "slots": ["in", "from"], "points": ["open", "key"], "events": ["kname", "ask", "got", "add"]}, {"id": 55, "name": "grid", "platform": "web", "slots": ["in", "parent", "position", "z"], "points": [], "events": []}, {"id": 56, "name": "chat", "platform": "web", "slots": ["in", "title", "history", "cls", "prompt", "work", "total", "used"], "points": ["say", "note", "busy", "cfg", "show", "hide", "clear", "conf", "ctx", "rows", "part"], "events": ["send", "config", "stop", "more"]}, {"id": 57, "name": "repo", "platform": "web", "slots": ["in", "urls", "cls", "url", "pick", "repos", "note", "find", "have", "sums", "mode", "used", "platform", "docs", "webs"], "points": ["load", "choose", "fetch", "add", "del", "done", "fail"], "events": ["plug", "save", "drop", "relink"]}, {"id": 58, "name": "sheet", "platform": "web", "slots": ["in", "data", "view", "cls", "value"], "points": ["set", "clear"], "events": ["change"]}, {"id": 59, "name": "video", "platform": "web", "slots": ["in", "src", "label", "meta", "cls", "state", "fps", "kbps", "age", "agemax", "dropped"], "points": ["rec", "snap", "cross", "frame", "zoom", "audio"], "events": ["onRec", "onSnap", "onCross", "onZoom"]}, {"id": 60, "name": "joystick", "platform": "web", "slots": ["in", "size", "hold", "cls", "rate", "value"], "points": [], "events": ["move", "stop"]}, {"id": 61, "name": "search", "platform": "web", "slots": ["in", "hint", "groups", "cls", "value"], "points": [], "events": ["change", "enter"]}, {"id": 62, "name": "liquid", "platform": "web", "slots": ["in", "value", "status", "max", "cls"], "points": ["set"], "events": []}, {"id": 63, "name": "netmenu", "platform": "web", "slots": ["in", "cls", "ssid", "ip", "rssi", "trial", "list", "name", "pass", "kinds", "lock"], "points": ["lost", "back"], "events": ["apply", "scan", "none", "skip", "nolink", "open"]}, {"id": 64, "name": "devscan", "platform": "web", "slots": ["in", "cls", "nearby", "list", "me", "name", "url", "key"], "points": ["found", "done", "fail", "rescan"], "events": ["add", "scan", "del"]}, {"id": 65, "name": "rows", "platform": "web", "slots": ["in", "data", "cols", "hint", "cls", "value", "pick"], "points": ["set", "clear"], "events": ["change"]}, {"id": 66, "name": "choice", "platform": "web", "slots": ["in", "items", "cls", "value", "store", "role"], "points": ["set"], "events": ["change"]}, {"id": 67, "name": "feed", "platform": "web", "slots": ["in", "items", "cls", "empty", "value"], "points": [], "events": ["pick"]}, {"id": 68, "name": "flash", "platform": "web", "slots": ["in", "cls", "hold"], "points": ["ok", "err", "clear"], "events": []}, {"id": 69, "name": "reader", "platform": "web", "slots": ["in", "text", "cls", "mode", "empty"], "points": [], "events": []}, {"id": 28, "name": "agent", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 122, "name": "mcp", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 121, "name": "find", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 123, "name": "build", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 70, "name": "zbpresence", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 71, "name": "zbmotion", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 72, "name": "zbrelay", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 31, "name": "camera", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 116, "name": "tilemap", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 140, "name": "power", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 141, "name": "epd", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 145, "name": "ds18b20", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 73, "name": "web3d", "platform": "web", "slots": ["in", "cls"], "points": ["level"], "events": []}, {"id": 114, "name": "gis", "platform": "web", "slots": ["in", "cls", "center", "zoom", "pitch", "ready", "lon", "lat"], "points": ["center", "view"], "events": ["pick"]}, {"id": 170, "name": "mnemo", "platform": "web", "slots": ["in", "cls", "ready", "count"], "points": [], "events": []}, {"id": 84, "name": "entitymap", "platform": "web", "slots": ["in", "src", "value", "cls"], "points": ["open"], "events": ["pick"]}, {"id": 85, "name": "layer", "platform": "web", "slots": ["at", "name", "x", "y", "w", "h", "icon", "bx", "by", "blx", "brx", "bty", "bby", "side", "kind", "shown", "hide", "gone", "label", "key", "cls", "to", "fn", "value"], "points": [], "events": []}, {"id": 86, "name": "desc", "platform": "web", "slots": ["type", "portable_id", "platform", "category", "caption", "label", "visual", "resize", "bus", "doc", "free", "sub", "title", "dynamic"], "points": [], "events": []}, {"id": 87, "name": "file", "platform": "web", "slots": ["name", "list"], "points": [], "events": []}, {"id": 88, "name": "point", "platform": "web", "slots": ["side", "name", "type", "visible"], "points": [], "events": []}, {"id": 89, "name": "option", "platform": "web", "slots": ["key", "value", "kind"], "points": [], "events": []}, {"id": 90, "name": "field", "platform": "web", "slots": ["key", "label", "type", "default", "description", "min", "max", "none", "by", "catalog", "ide", "when"], "points": [], "events": []}, {"id": 91, "name": "variant", "platform": "web", "slots": ["value", "label"], "points": [], "events": []}, {"id": 92, "name": "item", "platform": "web", "slots": ["key", "value", "kind"], "points": [], "events": []}, {"id": 93, "name": "board", "platform": "web", "slots": ["board", "title", "short", "brand", "platform", "heap", "block", "about", "docs", "core", "why", "kit", "relay"], "points": [], "events": [], "data": true}, {"id": 94, "name": "port", "platform": "web", "slots": ["name", "pin", "can", "inv", "share", "about"], "points": [], "events": [], "data": true}, {"id": 95, "name": "kit", "platform": "web", "slots": ["name", "list"], "points": [], "events": [], "data": true}, {"id": 96, "name": "has", "platform": "web", "slots": ["class"], "points": [], "events": [], "data": true}, {"id": 97, "name": "right", "platform": "web", "slots": ["branch", "role", "bits"], "points": [], "events": [], "data": true}, {"id": 98, "name": "account", "platform": "web", "secret": ["salt", "hash", "since"], "slots": ["name", "role", "salt", "hash", "since"], "points": [], "events": [], "data": true}, {"id": 163, "name": "ask", "platform": "web", "secret": ["salt", "hash"], "slots": ["name", "salt", "hash", "when"], "points": [], "events": [], "data": true}, {"id": 99, "name": "entry", "platform": "web", "slots": ["name", "size", "live", "kind", "gz", "sum"], "points": [], "events": [], "data": true}, {"id": 100, "name": "use", "platform": "web", "slots": ["pin"], "points": [], "events": [], "data": true}, {"id": 101, "name": "addr", "platform": "web", "secret": ["secret"], "slots": ["scheme", "user", "secret", "to"], "points": [], "events": [], "data": true}, {"id": 102, "name": "proto", "platform": "web", "slots": ["slot", "state", "scheme", "user", "to"], "points": [], "events": [], "data": true}, {"id": 103, "name": "chan", "platform": "web", "slots": ["state", "name", "info", "level", "why"], "points": [], "events": [], "data": true}, {"id": 104, "name": "plug", "platform": "web", "slots": ["class", "sum", "chip", "code", "end", "tocode", "todata", "block", "at"], "points": [], "events": [], "data": true}, {"id": 105, "name": "webc", "platform": "web", "slots": ["name"], "points": [], "events": [], "data": true}, {"id": 106, "name": "source", "platform": "web", "slots": ["url"], "points": [], "events": [], "data": true}, {"id": 107, "name": "endpoint", "platform": "web", "secret": ["key"], "slots": ["url", "model", "key", "opts", "about"], "points": [], "events": [], "data": true}, {"id": 108, "name": "pkey", "platform": "web", "secret": ["key"], "slots": ["name", "user", "role", "key"], "points": [], "events": [], "data": true}, {"id": 109, "name": "peer", "platform": "web", "secret": ["key"], "slots": ["name", "to", "key"], "points": [], "events": [], "data": true}, {"id": 110, "name": "seen", "platform": "web", "slots": ["name", "to", "owner"], "points": [], "events": [], "data": true}, {"id": 111, "name": "app", "platform": "web", "slots": ["key", "icon", "name"], "points": [], "events": [], "data": true}, {"id": 112, "name": "net", "platform": "web", "slots": ["level", "open", "name"], "points": [], "events": [], "data": true}, {"id": 113, "name": "broker", "platform": "web", "secret": ["pass", "token"], "slots": ["mqtt", "user", "pass", "base", "web", "token"], "points": [], "events": [], "data": true}, {"id": 161, "name": "kasmvnc", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 162, "name": "remote", "platform": "web", "only": "linux", "slots": ["in", "path", "state", "cls"], "points": ["refresh"], "events": ["open"]}, {"id": 117, "name": "pulse", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 167, "name": "fw", "platform": "web", "slots": ["version", "sketch", "area", "sign", "key", "err", "board", "reset", "exc", "up", "epc", "addr", "heap", "blk", "slot", "files", "start", "why", "fails"], "points": [], "events": [], "data": true}, {"id": 168, "name": "area", "platform": "web", "slots": ["base", "next", "free", "abi", "chip", "area", "used", "live", "docs", "busy"], "points": [], "events": [], "data": true}, {"id": 118, "name": "blinker", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 119, "name": "tickcell", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 120, "name": "nestcell", "platform": "esp8266", "cfg": 0, "thin": 1}, {"id": 188, "name": "checks", "platform": "esp8266", "cfg": 0, "only": 1, "thin": 1}, {"id": 189, "name": "wall", "platform": "web", "slots": ["in", "store", "arts", "pick", "every", "tag", "link"], "points": [], "events": []}, {"id": 210, "name": "agree", "platform": "web", "only": "linux,esp32", "slots": ["in", "text", "need", "value"], "points": ["pass"], "events": ["yes", "no", "held", "free"]}, {"id": 144, "name": "sysinfo", "platform": "esp8266", "cfg": 0, "only": "esp32,linux", "builtin": true, "slots": ["state", "load"], "points": [], "events": ["load"]}, {"id": 146, "name": "sysstat", "platform": "web", "slots": ["board", "version", "up", "heap", "heapmin", "heapall", "docs", "docsall", "cpu", "rssi"], "points": [], "events": [], "data": true}, {"id": 147, "name": "systask", "platform": "web", "slots": ["name", "core", "load", "stack", "mem"], "points": [], "events": [], "data": true}, {"id": 148, "name": "sysview", "platform": "web", "only": "linux,esp32", "slots": ["in", "cls", "state", "load"], "points": ["set"], "events": ["open"]}, {"id": 149, "name": "profile", "platform": "web", "only": "linux,esp32", "slots": ["in", "cls", "user", "role", "ava", "me"], "points": ["saved", "wrong", "denied"], "events": ["change"]}, {"id": 150, "name": "own", "platform": "web", "secret": ["old", "pass"], "slots": ["old", "pass", "ava"], "points": [], "events": [], "data": true}];
const __NAMES = [{"led": ["Вихід", "Output"], "rgb": ["RGB-діод", "RGB LED"], "rtc": ["Годинник", "Clock"], "schedule": ["Розклад", "Schedule"], "service": ["Сервіс", "Service"], "sysinfo": ["Стан системи", "System state"], "resource": ["Ресурс", "Run hours"], "button": ["Кнопка", "Button"], "timer": ["Таймер", "Timer"], "memory": ["Пам'ять", "Memory"], "hub": ["Хаб", "Hub"], "adc": ["АЦП", "Analog in"], "pwm": ["ШІМ", "PWM"], "gpio": ["GPIO", "GPIO"], "pulse": ["Імпульси", "Pulse"], "pid": ["ПІД", "PID"], "blinker": ["Мигалка", "Blinker"], "tickcell": ["Такти", "Ticker"], "nestcell": ["Вкладена", "Nested"], "am2301": ["AM2301", "AM2301"], "ds18b20": ["DS18B20", "DS18B20"], "mq135gas": ["MQ-135", "MQ-135"], "apepump": ["Насос APE", "APE pump"], "power": ["Живлення", "Power"], "epd": ["E-ink", "E-ink"], "wifi": ["Wi-Fi", "Wi-Fi"], "fs": ["Сховище", "Storage"], "roles": ["Права", "Permissions"], "login": ["Вхід", "Sign-in"], "users": ["Люди", "Users"], "apps": ["Програми", "Apps"], "devices": ["Пристрої", "Devices"], "loader": ["Установник", "Loader"], "teleport": ["Телепорт", "Teleport"], "mqtt": ["MQTT", "MQTT"], "mcp": ["MCP", "MCP"], "find": ["Пошук", "Search"], "build": ["Збирач", "Builder"], "checks": ["Перевірки", "Checks"], "git": ["Git", "Git"], "kasmvnc": ["Екран ПК", "PC screen"], "camera": ["Камера", "Camera"], "tilemap": ["Карта", "Map tiles"], "zbpresence": ["Людина", "Presence"], "zbmotion": ["Рух", "Motion"], "zbrelay": ["Реле", "Relay"], "web": ["UI", "UI"], "esp8266": ["Група", "Group"], "link": ["Посилання", "Link"], "mnemo": ["Мнемо", "Mimic"], "web3d": ["3D План", "3D Plan"], "gis": ["Карта GIS", "GIS map"], "eink": ["E-ink", "E-ink"], "box": ["Підкладка", "Box"], "label": ["Напис", "Label"], "input": ["Ввід", "Input"], "click": ["Кнопка", "Button"], "select": ["Вибір", "Select"], "clock": ["Годинник", "Clock"], "mark": ["Знак", "Logo"], "list": ["Перелік", "List"], "level": ["Рівень", "Level"], "tiles": ["Ярлики", "App icons"], "windows": ["Вікна", "Windows"], "slider": ["Повзунок", "Slider"], "switch": ["Тумблер", "Switch"], "lamp": ["Індикатор", "Lamp"], "chart": ["Графік", "Chart"], "tree": ["Дерево", "Tree"], "circuit": ["Тло", "Backdrop"], "go": ["Перехід", "Go to"], "cond": ["Умова", "Condition"], "map": ["Заміна", "Remap"], "sheet": ["Таблиця", "Sheet"], "video": ["Відео", "Video"], "joystick": ["Джойстик", "Joystick"], "search": ["Пошук", "Search"], "liquid": ["Рідина", "Liquid"], "netmenu": ["Мережа", "Network"], "devscan": ["Поруч", "Nearby"], "rows": ["Рядки", "Rows"], "choice": ["Режим", "Choice"], "feed": ["Стрічка", "Feed"], "flash": ["Банер", "Banner"], "reader": ["Читанка", "Reader"], "flasher": ["Встановлення", "Installer"], "tally": ["Облік", "Analytics"], "notice": ["Повідомлення", "Notice"], "pinout": ["Виводи плати", "Board pins"], "agree": ["Згода з умовами", "Consent"], "sysview": ["Система", "System"], "profile": ["Обліковий запис", "Account"], "filemanager": ["Файли", "Files"], "grid": ["Сітка", "Grid"], "canvasbutton": ["Кнопка", "Button"], "canvasslider": ["Повзунок", "Slider"], "canvasswitch": ["Тумблер", "Switch"], "canvaslamp": ["Лампа", "Lamp"], "canvasjoystick": ["Джойстик", "Joystick"], "canvasinput": ["Ввід", "Input"], "canvaschart": ["Графік", "Chart"], "monitor": ["Монітор", "Monitor"], "debug": ["Шина", "Bus"], "comment": ["Опис", "Note"], "pipemn": ["Труба", "Pipe"], "cablemn": ["Лінія", "Line"], "valvemn": ["Заслінка", "Valve"], "pumpmn": ["Насос", "Pump"], "sensormn": ["Датчик", "Sensor"], "mixermn": ["Мішалка", "Mixer"], "burnermn": ["Пальник", "Burner"], "tankmn": ["Резервуар", "Tank"], "fanmn": ["Вентилятор", "Fan"], "filtermn": ["Фільтр", "Filter"], "compressormn": ["Компресор", "Compressor"], "generatormn": ["Генератор", "Generator"], "augermn": ["Шнек", "Auger"], "motormn": ["Двигун", "Motor"], "hexmn": ["Обмінник", "Exchanger"]}, {"Відладка": ["Відладка", "Debug"], "Platform": ["Платформа", "Platform"], "Device": ["Пристрій", "Device"], "Logic": ["Логіка", "Logic"], "Desktop": ["Стіл", "Desktop"], "UI": ["Інтерфейс", "UI"], "Layout": ["Розкладка", "Layout"], "System": ["Система", "System"], "Media": ["Медіа", "Media"], "Network": ["Мережа", "Network"], "Editor": ["Редактор", "Editor"], "Other": ["Інше", "Other"], "Шаблони": ["Шаблони", "Templates"], "Карта": ["Карта", "Map"], "Zigbee2mqtt": ["Zigbee", "Zigbee"], "Обладнання": ["Обладнання", "Equipment"], "Лінії": ["Лінії", "Lines"], "Прилади": ["Прилади", "Instruments"], "Моделі": ["Моделі", "Models"], "3D": ["3D", "3D"]}, {"Компоненти": "Components", "Пошук...": "Search…", "Нічого не знайдено": "Nothing found", "Маркетплейс: встановити деталі з репозиторіїв": "Marketplace: install components from repositories", "Рівень користувача: які компоненти показувати": "User level: which components to show", "Нова розмова": "New conversation", "Налаштування мережі: адреса, модель, ключ (на пристрої)": "Model settings: address, model, key (stored on the device)"}];
const __PARTS = ["adc", "apepump", "blinker", "ds18b20", "mq135gas", "nestcell", "pulse", "pwm", "tickcell"];
const __EDIT = {}, __EDITNEEDS = {}; for (const n of ["am2301", "button", "fs", "gpio", "hub", "led", "linkmqtt", "loader", "memory", "mqtt", "pid", "resource", "rgb", "schedule", "service", "teleport", "timer"]) { const j = JSON.parse(__VF[n + '/edit.json']); __EDIT[n] = j.fields || {}; __EDITNEEDS[n] = j.needs || []; }
{
  const real = window.fetch.bind(window);
  window.fetch = (u, o) => {
    let p = '';
    try { p = new URL(typeof u === 'string' || u instanceof URL ? u : u.url, location.href).pathname; } catch (e) {   }
    const i = p.indexOf('/~ide/'), key = i >= 0 ? p.slice(i + 6) : p.startsWith('/index/') ? p.slice(7) : null;
    if (key === null || p.startsWith('/index/plug/') || /^\/index\/(?!wall\/)([^/]+)\/(?!\1\.|conf\.|edit\.)[^/]+\.(svg|sa)$/.test(p) || (i < 0 && !(key in __VF) && /\.(js|css|md|plug|wasm)$|\/(conf|tools|brief|board)\.json$|(^|\/)conf\.sa$/.test(key))) return real(u, o);
    const f = __VF[key];
    return Promise.resolve(f === undefined ? new Response('', { status: 404 }) : new Response(f));
  };
}
{ const st = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: ":root{--sota-surface: var(--bg);--sota-border: var(--border);--sota-fg: var(--text);--sota-fg-dim: var(--text-3);}:root{--ed-line: rgba(255,255,255,.08);--ed-line-2: rgba(255,255,255,.04);--ed-node: rgba(255,255,255,.07);--ed-node-line: rgba(255,255,255,.2);--ed-chip: #1c2029;}html[data-theme=light]{--ed-line: rgba(0,0,0,.12);--ed-line-2: rgba(0,0,0,.05);--ed-node: rgba(255,255,255,.7);--ed-node-line: rgba(0,0,0,.22);--ed-chip: #fff;}.sota-palette, .sota-inspector{background: var(--bg);border: 0;color: var(--text-2);font-family: var(--font-sans);}.sota-palette-title, .sota-inspector-tabs{display: none;}[id^=\"app-left-\"] > .sota-toolbar, [id^=\"app-right-\"] > .sota-toolbar{position: relative;height: 40px;margin: 0 8px;padding: 0;border: 0;border-bottom: 1px solid var(--border);background: var(--bg);flex: none;box-sizing: border-box;}[id^=\"app-left-\"] > .sota-palette, [id^=\"app-right-\"] > .sota-inspector{height: calc(100% - 41px);}.sota-head-name{position: absolute;left: 0;right: 0;top: 0;line-height: 40px;text-align: center;pointer-events: none;font-size: 10px;font-weight: 600;letter-spacing: .08em;text-transform: uppercase;color: var(--text-3);}[id^=\"ph-\"] > .sota-iconbutton, [id^=\"ih-\"] > .sota-iconbutton{position: relative;z-index: 1;width: 26px;height: 26px;padding: 0;border: 0;border-radius: 4px;background: none;color: var(--text-3);}[id^=\"ph-\"] > .sota-iconbutton svg, [id^=\"ih-\"] > .sota-iconbutton svg{width: 16px;height: 16px;stroke-width: 1.5;display: block;}[id^=\"ph-\"] > .sota-iconbutton:hover, [id^=\"ih-\"] > .sota-iconbutton:hover{background: var(--hover);color: var(--text);}[id^=\"ph-\"] > .sota-iconbutton.active, [id^=\"ih-\"] > .sota-iconbutton.active{background: var(--accent-weak);color: var(--accent-2);}body:not(.plc-picked) .sota-iconbutton[data-key=\"close\"], body:not(.plc-picked) .sota-divider[id$=\"-dDel\"]{display: none;}body.plc-market-off .sota-iconbutton[data-key=\"palAdd\"]{opacity: .4;pointer-events: none;}body.plc-market-off .sota-iconbutton[data-key=\"palAdd\"]{pointer-events: auto;cursor: help;}body:has([id$=\"-levelMenu\"].sota-window:not(.sota-window-closed)) .sota-iconbutton[data-key=\"level\"], body:has([id$=\"-fieldMenu\"].sota-window:not(.sota-window-closed)) .sota-iconbutton[data-key=\"field\"]{background: var(--accent-weak);color: var(--accent-2);}[id^=\"app-left\"] .sota-iconbutton[data-key=\"palTab\"]{background: var(--accent-weak);color: var(--accent-2);}[id^=\"app-right-\"]:has(.sota-inspector-pane[data-pane=\"points\"]:not([hidden])) .sota-iconbutton[data-key=\"points\"], [id^=\"app-right-\"]:not(:has(.sota-inspector-pane[data-pane=\"points\"]:not([hidden]))) .sota-iconbutton[data-key=\"settings\"]{background: var(--accent-weak);color: var(--accent-2);}.ih-p, [id^=\"app-right-\"]:has(.sota-inspector-pane[data-pane=\"points\"]:not([hidden])) .ih-s{display: none;}[id^=\"app-right-\"]:has(.sota-inspector-pane[data-pane=\"points\"]:not([hidden])) .ih-p{display: block;}.sota-toolbar:has(.sota-seg-btn.active[data-key=\"logic\"]) .sota-iconbutton:is([data-key=\"tv\"], [data-key=\"laptop\"], [data-key=\"phone\"], [data-key=\"guides\"], [data-key=\"run\"], [data-key=\"shot\"]), .sota-toolbar:has(.sota-seg-btn.active[data-key=\"visual\"]) .sota-iconbutton:is([data-key=\"shotL\"], [data-key=\"field\"]){display: none;}.sota-palette-search{padding: 8px;border: 0;}.sota-palette-search-input, .sota-input{font-family: var(--font-sans);font-size: 12px;padding: 6px 8px;background: transparent;border: 1px solid var(--border);border-radius: 4px;color: var(--text);}.sota-input:hover{border-color: var(--border-2);}.sota-inspector-field{margin-bottom: 6px;}.sota-inspector-key{margin-bottom: 2px;line-height: 1.3;}.sota-inspector .sota-input:not([type=\"checkbox\"]){padding: 3px 8px;}.sota-inspector .sota-input[type=\"checkbox\"]{margin: 1px 0 0;}.sota-palette-search-input:focus, .sota-input:focus{border-color: var(--accent);background: transparent;box-shadow: none;}.sota-palette-search-input::placeholder, .sota-input::placeholder{color: var(--text-3);}select.sota-input option{background: var(--surface-2);color: var(--text);}.sota-palette-list{padding: 0 8px 8px;}.sota-palette-group-title{font-size: 10px;letter-spacing: .08em;color: var(--text-3);padding: 10px 2px 6px;}.sota-palette-group-grid{grid-template-columns: repeat(3, minmax(0, 1fr));gap: 6px;padding: 0;}.sota-palette-item{min-width: 0;padding: 9px 2px 7px;gap: 5px;background: transparent;border: 1px solid var(--border);border-radius: 6px;}.sota-palette-item:hover{background: var(--hover);border-color: var(--border-2);}.sota-palette-icon{color: var(--text-2);}.sota-palette-icon svg{width: 18px;height: 18px;stroke-width: 1.5;}.sota-palette-name{font-size: 11px;color: var(--text-3);word-break: normal;overflow: hidden;text-overflow: ellipsis;max-width: 100%;white-space: nowrap;}.sota-palette-item:hover .sota-palette-icon, .sota-palette-item:hover .sota-palette-name{color: var(--text);}.sota-palette-empty, .sota-inspector-empty{font-size: 12px;color: var(--text-3);padding-top: 16px;}.sota-toolbar{background: var(--bg);border: 0;box-shadow: none;padding: 0 8px;}.sota-toolbar .sota-iconbutton, .sota-scope-back{vertical-align: middle;width: 28px;height: 28px;padding: 0;margin: 0 1px;font-size: 13px;background: transparent;border: 0;border-radius: 4px;color: var(--text-2);}.sota-toolbar .sota-iconbutton:hover, .sota-scope-back:hover{background: var(--hover);color: var(--text);border: 0;}.sota-toolbar .sota-iconbutton.active{background: var(--accent-weak);color: var(--accent-2);}.sota-toolbar .sota-iconbutton[data-variant=\"danger\"]{color: rgba(242,87,87,.6);}.sota-toolbar .sota-iconbutton[data-variant=\"danger\"]:hover{background: var(--danger-weak);color: var(--danger);}.sota-iconbutton:focus-visible, .sota-scope-back:focus-visible{box-shadow: 0 0 0 1px var(--accent);}.sota-iconbutton svg{stroke-width: 1.5;}.sota-scope-back{font-size: 15px;margin-right: 6px;}.sota-segment{vertical-align: middle;height: 22px;border: 1px solid var(--border-2);border-radius: 4px;margin: 0 6px 0 2px;}.sota-seg-btn{background: transparent;color: var(--text-3);font-family: var(--font-sans);padding: 0 10px;}.sota-seg-btn + .sota-seg-btn{border-left: 1px solid var(--border-2);}.sota-seg-btn:hover{color: var(--text);}.sota-seg-btn.active{background: var(--accent-weak);color: var(--accent-2);font-weight: 500;}.sota-divider-vertical{vertical-align: middle;height: 16px;margin: 0 6px;background: var(--border-2);}.sota-divider-horizontal{background: var(--border);}.sota-statusbar{background: var(--bg);border-top: 1px solid var(--border);color: var(--text-3);font-family: var(--font-sans);}.sota-sb-text b{color: var(--text-2);font-weight: 500;}.sota-sb-btn{color: var(--text-3);}.sota-sb-btn:hover{color: var(--text);}.sota-inspector-body{padding: 0 8px 8px;}.sota-inspector-meta, .sota-inspector-points-title{border-color: var(--border);}.sota-inspector-key{color: var(--text-2);font-size: 11px;}.sota-inspector-desc, .sota-inspector-points-title, .sota-inspector-point-type{color: var(--text-3);}.sota-inspector-point{color: var(--text);}.sota-inspector-point-type{border-color: var(--border-2);}.sota-inspector-points-title{display: flex;align-items: center;justify-content: space-between;min-height: 30px;padding: 8px 4px 6px;box-sizing: border-box;}.sota-inspector-points-title .sota-inspector-addpoint{float: none;flex: none;display: inline-flex;align-items: center;justify-content: center;}.sota-inspector-point .sota-inspector-delpoint{flex: none;display: inline-flex;align-items: center;justify-content: center;}.sota-inspector-addpoint, .sota-inspector-delpoint{background: transparent;border: 1px solid var(--border-2);color: var(--text-2);border-radius: 4px;}.sota-inspector-addpoint:hover{background: var(--hover);color: var(--text);}.sota-inspector-delpoint:hover{background: var(--danger-weak);color: var(--danger);border-color: transparent;}.sota-inspector-type, .sota-inspector-dyntitle{color: var(--accent-2);}.sota-le-field{background-color: var(--bg);}html[data-theme=light] .sota-le-field{background-image: url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='6' height='6'><rect x='5' y='5' width='2' height='2' fill='%23b4bdbf'/></svg>\");}.sota-node-back{fill: var(--bg);}.sota-le-layer-comps rect[id$=\"_body\"]{fill: var(--ed-node);stroke: var(--ed-node-line);}.sota-le-canvas text{fill: var(--text-2);}html[data-theme=light] .sota-le-layer-comps image{filter: brightness(.3);}.sota-canvasgrid, .sota-cg-area, .sota-cg-ruler, .sota-cg-corner{background: var(--bg);color: var(--text-2);}.sota-cg-ruler-h, .sota-cg-corner{border-bottom-color: var(--ed-line);}.sota-cg-ruler-v, .sota-cg-corner-tl{border-right-color: var(--ed-line);}.sota-cg-ruler-r, .sota-cg-corner-tr{border-left-color: var(--ed-line);}.sota-cg-frame{outline-color: var(--ed-line);background-image: linear-gradient(var(--ed-line-2) 1px, transparent 1px), linear-gradient(90deg, var(--ed-line-2) 1px, transparent 1px);}.sota-cg-cell{border-right-color: var(--ed-line-2);border-bottom-color: var(--ed-line-2);}.sota-cg-cell:hover{background: var(--hover);}.sota-cg-edge-l, .sota-cg-edge-r, .sota-cg-edge-b{background: var(--ed-line);}.sota-cg-edge-handle{background: var(--text-3);border-color: var(--ed-line);}.sota-cg-edge-label, .sota-cg-zone-badge{background: var(--ed-chip);color: var(--text-2);border-color: var(--border-2);}.sota-cg-zone-btn.lit{color: var(--text-2);border-color: var(--border-2);}.sota-cg-zone-btn.lit:hover{background: var(--hover);}.sota-cg-zone-btn.lit.active{color: var(--accent-2);background: var(--accent-weak);border-color: var(--accent);}.sota-cg-snap-marker{background: var(--accent);}.sota-cg-snap-marker-lbl{color: var(--accent);}.sota-cg-widget-hide{color: var(--text-3);}.sota-cg-widget-hide:hover, .sota-cg-widget-delete:hover{background: var(--hover);}.sota-cg-widget-resize:hover svg path{stroke: var(--text);}.sota-window.sota-window-anchor{min-width: 230px;padding: 4px;background: var(--surface-2);border: 1px solid var(--border-2);border-radius: 6px;box-shadow: 0 10px 30px var(--shadow);font: 13px/1.4 var(--font-sans);}.sota-window-anchor .sota-window-head{display: none;}.sota-window-anchor .sota-window-body-tiles{display: block;padding: 0;}.sota-window-anchor .sota-window-tile{display: flex;flex-direction: row;align-items: center;justify-content: flex-start;gap: 10px;width: auto;height: auto;padding: 7px 10px;border: 0;border-radius: 4px;background: transparent;color: var(--text-2);cursor: pointer;transform: none;opacity: 1;}.sota-window-anchor .sota-window-tile:hover{background: var(--hover);color: var(--text);}.sota-window-anchor .sota-window-tile-icon{width: 16px;height: 16px;flex: none;}.sota-window-anchor .sota-window-tile-icon svg{width: 16px;height: 16px;stroke-width: 1.5;display: block;}.sota-window-anchor .sota-window-tile-label{font: inherit;color: inherit;text-align: left;white-space: nowrap;max-width: none;overflow: visible;}.sota-node-flat{stroke: var(--text-2);}.sota-le-layer-comps rect.sota-flat-body{fill-opacity: .3;}.sota-dot .sota-node-flat{stroke: #4f8ef7;stroke-width: 1.5;}.sota-le-layer-comps .sota-dot:not(:hover) rect.sota-flat-body{fill-opacity: 0;stroke-opacity: 0;}.sota-dot:not(:hover) path[data-label].sota-wired:not(.plc-hot){fill-opacity: 0;stroke-opacity: 0;}.sota-dot:has(.plc-hot) .sota-dot-c{fill: #00cd00;}.sota-window.sota-window-overlay{display: flex;flex-direction: column;width: min(940px, 94vw);max-width: none;min-width: 0;height: min(700px, 90vh);max-height: none;border: 1px solid var(--border);border-radius: 10px;overflow: hidden;background: var(--bg);box-shadow: 0 0 0 100vmax rgba(0, 0, 0, .55), 0 20px 60px rgba(0, 0, 0, .6);}.sota-window-overlay.sota-window-closed{display: none;}.sota-window-overlay .sota-window-body{position: static;flex: 1;padding: 0;overflow: hidden;}.sota-window-overlay iframe{width: 100%;height: 100%;border: 0;display: block;}.sota-grid-split{position: absolute;width: 6px;cursor: col-resize;z-index: 30;touch-action: none;}.sota-grid-split::after{content: \"\";position: absolute;left: 2px;top: 0;bottom: 0;width: 2px;background: transparent;transition: background .12s;}.sota-grid-split:hover::after, .sota-grid-split.drag::after{background: var(--accent);}body:has(.sota-grid-split.drag){cursor: col-resize;user-select: none;}.sota-inspector-icopick{display: flex;align-items: center;gap: 8px;width: 100%;text-align: left;cursor: pointer;color: var(--text);}.sota-inspector-icopick i{display: flex;align-items: center;justify-content: center;width: 16px;height: 16px;font: 500 12px var(--font-sans);font-style: normal;color: var(--text-2);}.sota-inspector-icopick i svg{width: 16px;height: 16px;}.sota-inspector-icopick span{flex: 1;overflow: hidden;text-overflow: ellipsis;white-space: nowrap;}.sota-inspector-icopick b{font-weight: 400;color: var(--text-3);transition: transform .15s;}.sota-inspector-icopick.open b{transform: rotate(180deg);}.sota-inspector-icos[hidden]{display: none;}.sota-inspector-icos{display: grid;grid-template-columns: repeat(auto-fill, 28px);gap: 2px;margin-top: 4px;}.sota-inspector-ico{display: flex;align-items: center;justify-content: center;width: 28px;height: 28px;padding: 0;border: 1px solid transparent;border-radius: 4px;background: none;color: var(--text-2);font: 500 12px var(--font-sans);cursor: pointer;}.sota-inspector-ico:hover{background: var(--hover);color: var(--text);}.sota-inspector-ico.on{border-color: var(--accent);color: var(--text);}.sota-inspector-ico svg{width: 16px;height: 16px;}.sota-peer-box{fill: none;stroke: green;stroke-width: 1.25;stroke-linecap: square;opacity: 0;animation: sota-peer-in 2.6s ease-out forwards;}.sota-peer-px{animation: sota-peer-in 2.6s ease-out forwards;}.sota-peer-px .sota-px{color: green;}.sota-peer-px text{fill: green;font: 600 6.5px/1 var(--font-mono, ui-monospace, monospace);letter-spacing: .22em;text-transform: uppercase;}@keyframes sota-peer-in{0%{opacity: 0;}12%, 75%{opacity: .9;}100%{opacity: 0;}}.sota-inspector-devpick{display: flex;align-items: center;gap: 8px;width: 100%;text-align: left;cursor: pointer;color: var(--text);}.sota-inspector-devpick span{flex: 1;overflow: hidden;text-overflow: ellipsis;white-space: nowrap;}.sota-inspector-devpick b{font-weight: 400;color: var(--text-3);transition: transform .15s;}.sota-inspector-devpick.open b{transform: rotate(180deg);}.sota-inspector-devs{margin-top: 4px;padding: 4px;border: 1px solid var(--border-2);border-radius: var(--radius, 4px);background: var(--surface);}.sota-inspector-dev{display: flex;align-items: center;gap: 6px;min-height: 30px;padding: 0 4px 0 8px;border-radius: 4px;cursor: pointer;color: var(--text);}.sota-inspector-dev:hover{background: var(--hover);}.sota-inspector-dev.on{color: var(--accent);}.sota-inspector-dev span{flex: 1;overflow: hidden;text-overflow: ellipsis;white-space: nowrap;}.sota-inspector-devdel{display: grid;place-items: center;width: 26px;height: 26px;padding: 0;border: 0;border-radius: 4px;background: none;color: var(--text-3);cursor: pointer;}.sota-inspector-devdel:hover{background: var(--hover);color: var(--text);}.sota-inspector-devedit + .sota-inspector-devdel{margin-left: 2px;}.plc-rescan{float: right;display: inline-grid;place-items: center;width: 22px;height: 22px;margin: -2px 8px 0 0;border-radius: 4px;color: var(--text-2);cursor: pointer;}.plc-rescan:hover{background: var(--hover);color: var(--text);}.plc-rescan.spin svg{animation: plcspin 1s linear infinite;}@keyframes plcspin{to{transform: rotate(360deg);}}.sota-window.sota-window-overlay.plc-narrow{width: min(460px, 94vw);height: min(560px, 90vh);}.sota-logiceditor circle.plc-dot{fill: var(--text-3);pointer-events: none;transition: fill .04s;}.sota-logiceditor circle.plc-dot.plc-on{fill: var(--ok, #2faa5a);}.sota-logiceditor circle.plc-dot.plc-s0{fill: #d9b400;}.sota-logiceditor circle.plc-dot.plc-s1{fill: var(--ok, #2faa5a);}.sota-logiceditor circle.plc-dot.plc-s2{animation: plcauto 1.2s steps(1, end) infinite;}.sota-logiceditor circle.plc-dot.plc-s3{fill: #d64545;}@keyframes plcauto{0%{fill: var(--ok, #2faa5a);}50%{fill: var(--text-3);}}.plc-svcbox .rows-head, .plc-svcbox .rows-row{grid-template-columns: minmax(0, 2.2fr) minmax(0, 1fr) minmax(0, 1fr);}.sota-window.sota-window-overlay.plc-narrow:has(.plc-svcbox){width: min(620px, 94vw);}.sota-logiceditor{user-select: none;-webkit-user-select: none;}.sota-logiceditor input, .sota-logiceditor textarea{user-select: text;-webkit-user-select: text;}.sota-logiceditor circle.plc-run{fill: var(--ok, #2faa5a);pointer-events: none;}.sota-logiceditor path[data-label].plc-hot{fill: #00cd00;stroke: #008600;}.sota-logiceditor g.plc-bars rect{fill: var(--text-2);opacity: .25;}.sota-logiceditor g.plc-bars rect.on{opacity: 1;}.sota-logiceditor g.plc-off path{fill: none;stroke: var(--text-2);stroke-width: .8;}.sota-logiceditor g.plc-off line{stroke: var(--text-2);stroke-width: 1;stroke-linecap: round;}.sota-logiceditor path.plc-miss{pointer-events: none;fill: none;stroke: #d9b400;stroke-linecap: round;}.sota-logiceditor g.plc-batt rect.plc-batt-body{fill: none;stroke: var(--text-2);stroke-width: .7;}.sota-logiceditor g.plc-batt rect.plc-batt-tip{fill: var(--text-2);}.sota-logiceditor g.plc-batt-hi rect.plc-batt-fill{fill: var(--ok, #2faa5a);}.sota-logiceditor g.plc-batt-mid rect.plc-batt-fill{fill: #d9b400;}.sota-logiceditor g.plc-batt-lo rect.plc-batt-fill{fill: #d64545;}.sota-logiceditor text.plc-val{font: 7px ui-monospace, monospace;fill: var(--text-2);pointer-events: none;}.sota-logiceditor rect[stroke=\"#ff8800\"]{stroke: var(--text-2);}.sota-logiceditor rect[stroke=\"#ff8800\"][stroke-dasharray]{fill: var(--hover);}.sota-logiceditor path[fill=\"#ff8800\"]{fill: var(--text);stroke: var(--text-2);}.plc-sch{height: 100%;box-sizing: border-box;padding: 10px;display: flex;}.plc-sch > .rows{flex: 1;}.plc-sch input.plc-bad{box-shadow: inset 0 0 0 1px var(--danger);background: var(--danger-weak);}.plc-md{height: 100%;box-sizing: border-box;display: flex;flex-direction: column;}.plc-md-bar{flex: none;display: flex;gap: 8px;justify-content: flex-end;padding: 8px 10px 0;}.plc-md-bar[hidden], .plc-md-bar [hidden]{display: none;}.plc-md-bar button{font: inherit;padding: 3px 10px;border: 1px solid var(--border);border-radius: 4px;background: var(--bg);color: var(--text);cursor: pointer;}.plc-md-bar button.on, .plc-md-bar .plc-md-save{border-color: var(--accent);}.plc-md-host{flex: 1;min-height: 0;overflow: auto;padding: 10px;}.plc-md-host textarea{width: 100%;height: 100%;min-height: 240px;box-sizing: border-box;resize: none;font-family: monospace;}.plc-sch-note{flex: none;color: var(--danger);font-size: 12px;}.plc-sch-note:empty{display: none;}.plc-mapbox{flex-direction: column;gap: 8px;}.plc-map-name{flex: none;}.plc-maprows{flex: 1;min-height: 0;display: flex;}.plc-maprows > .rows{flex: 1;}.plc-user .sota-palette-item[data-type=web]{display:none}body.plc-ro .sota-inspector-pane :is(input, textarea, select, button, label){pointer-events: none;}body.plc-ro .sota-inspector-pane :is(.sota-inspector-field, .sota-inspector-point, .sota-inspector-dynrow){opacity: .7;}" }));
  new MutationObserver(() => { if (document.head.lastElementChild !== st) document.head.appendChild(st); }).observe(document.head, { childList: true }); }
function makeBoardRead(classes, Refuse = Error) {
  const B = Object.fromEntries(['board', 'port', 'kit', 'has', 'proto', 'chan'].map((n) => [n, classes.find((c) => c.name === n)]).filter(([, c]) => c));
  const CAN = ['out', 'in', 'pwm', 'bus', 'rgb', 'adc', 'epd'], KITS = ['plugs', 'web', 'without'];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function boardObj(recs, where = 'плата', device = false) {
    const byId = new Map(Object.entries(B).map(([n, c]) => [c.id, n])), rows = [];
    for (const r of recs) {
      if (r.op === 'main') continue;
      if (r.op === 'WIRE') throw new Refuse(`${where}: дріт в описі плати`);
      if (r.op !== 'CLASS' || !byId.has(r.class)) throw new Refuse(`${where}: клас ${r.op === 'CLASS' ? r.class : r.op} — не з опису плати`);
      const n = byId.get(r.class);
      rows.push([n, Object.fromEntries(r.pairs.map(([k, v]) => [B[n].slots[k], v]))]);
      if (!device && (['has', 'proto', 'chan'].includes(n) || has(rows.at(-1)[1], 'relay'))) throw new Refuse(`${where}: relay і has (і proto, chan) — лише у відповіді ядра (QUERY 2), не в описі плати`);
    }
    if (!rows.length || rows[0][0] !== 'board' || rows.slice(1).some(([n]) => n === 'board')) throw new Refuse(`${where}: перший запис — не голова board (чи голів кілька)`);
    const h = rows[0][1], out = {};
    for (const k of ['board', 'title', 'short', 'brand', 'platform', 'about']) if (has(h, k)) out[k] = h[k];
    out.ports = rows.slice(1).filter(([n]) => n === 'port').map(([, s]) => {
      const p = {};
      for (const k of ['name', 'pin', 'can', 'inv', 'share', 'about']) if (has(s, k)) p[k] = k === 'can' ? CAN.filter((c, i) => (s[k] >> i) & 1) : s[k];
      return p;
    });
    if (has(h, 'heap') || has(h, 'block')) out.memory = Object.fromEntries(['heap', 'block'].filter((k) => has(h, k)).map((k) => [k, h[k]]));
    if (['docs', 'core', 'why'].some((k) => has(h, k))) out.budget = Object.fromEntries(['docs', 'core', 'why'].filter((k) => has(h, k)).map((k) => [k, h[k]]));
    const kits = rows.slice(1).filter(([n]) => n === 'kit').map(([, s]) => [s.list || 0, s.name]);
    if (h.kit || kits.length) {
      out.kit = { plugs: [], web: [] };
      for (const [j, x] of kits) (out.kit[KITS[j]] ||= []).push(x);
    }
    if (has(h, 'relay')) out.relay = h.relay;
    const cls = rows.filter(([n]) => n === 'has').map(([, s]) => s.class);
    if (cls.length) out.classes = cls;
    for (const k of ['proto', 'chan']) {
      const got = rows.filter(([n]) => n === k).map(([, s]) => s);
      if (got.length) out[k] = got;
    }
    return out;
  }
  return { B, CAN, KITS, boardObj };
}
const __BOARD = makeBoardRead(__TABLE, Error);
function makeSp(j, encode, decode) {
  const SIDES = ['L', 'R', 'T', 'B'];
  function toolsOut(tools) {
    const out = [];
    for (const [key, c] of Object.entries(tools?.nodes || {})) {
      out.push({ key, cls: c['@k'] });
      for (const [name, value] of Object.entries(c)) if (name[0] !== '@' && value !== undefined) out.push({ key, name, value });
      for (const [name, l] of Object.entries(c['@l'] || {})) out.push({ key, name, to: l[0], fn: l[1] });
    }
    for (const [key, name, to, fn] of tools?.wires || []) out.push({ key, name, to, fn });
    return out;
  }
  function toolsIn(list) {
    let t;
    const T = () => (t ||= { nodes: {} });
    for (const v of list || []) {
      const tool = t?.nodes[v.key];
      if (v.cls !== undefined) T().nodes[v.key] = { '@k': v.cls };
      else if ('value' in v) { if (tool) tool[v.name] = v.value; }
      else if (v.to !== undefined) { if (tool) (tool['@l'] ||= {})[v.name] = [v.to, v.fn]; else (T().wires ||= []).push([v.key, v.name, v.to, v.fn]); }
    }
    return t;
  }
  const isTool = (v) => v.cls !== undefined || v.to !== undefined || 'value' in v;
  function pack(sp) {
    const out = [], put = (o) => out.push(encode(j.layRec(o)));
    const sides = (key, p) => SIDES.forEach((s, side) => (p?.[s] || []).forEach((name) => put({ key, side, name })));
    for (const [g, v] of Object.entries(sp || {})) {
      out.push(encode({ op: 'main', address: null, group: g, platform: 0 }));
      if (g === '.gone') { for (const [name, gone] of Object.entries(v || {})) put({ name, gone }); continue; }
      for (const [key, n] of Object.entries(v?.editor?.nodes || {})) {
        if (key === 'main') { sides(undefined, n?.points); if (n?.hide !== undefined) put({ hide: n.hide }); if (typeof n?.icon === 'string' && n.icon) put({ icon: n.icon }); continue; }
        put({ key, ...j.edLay(n) });
        sides(key, n?.pts);
      }
      toolsOut(v?.editor?.tools).forEach(put);
    }
    const all = new Uint8Array(out.reduce((k, x) => k + x.length, 0));
    out.reduce((o, x) => (all.set(x, o), o + x.length), 0);
    return all;
  }
  function read(d) {
    const obj = (t) => { try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
    if (typeof d === 'string') { if (!d || d[0] === '{') return d ? obj(d) : {}; d = new TextEncoder().encode(d); }
    if (!d?.length) return {};
    if (d[0] === 0x7b) return obj(new TextDecoder().decode(d));
    const out = {}, tl = {};
    let g = null;
    for (let i = 0, r; i < d.length; i += r.used) {
      try { r = decode(d, i); } catch (e) { break; }
      if (!r?.used) break;
      if (r.rec.op === 'main') { g = r.rec.address === null && typeof r.rec.group === 'string' ? r.rec.group : null; if (g !== null) out[g] = g === '.gone' ? {} : { editor: { nodes: {} } }; continue; }
      const v = g === null ? null : j.layVal(r.rec);
      if (!v) continue;
      if (g === '.gone') { if (typeof v.name === 'string') out[g][v.name] = v.gone ?? ''; continue; }
      const N = out[g].editor.nodes;
      if (isTool(v)) (tl[g] ||= []).push(v);
      else if (v.side !== undefined) { const n = v.key === undefined ? (N.main ||= {}) : (N[v.key] ||= {}), p = v.key === undefined ? (n.points ||= {}) : (n.pts ||= {}); (p[SIDES[v.side]] ||= []).push(v.name); }
      else if (v.hide !== undefined) (N.main ||= {}).hide = v.hide;
      else if (v.key === undefined && typeof v.icon === 'string') (N.main ||= {}).icon = v.icon;
      else if (v.key !== undefined) N[v.key] = j.layEd(v);
    }
    for (const [g, list] of Object.entries(tl)) { const t = toolsIn(list); if (t) out[g].editor.tools = t; }
    return out;
  }
  return { pack, read, toolsOut, toolsIn };
}

sota.design = true;
const DEV = {};
for (const c of __TABLE) if (c.platform === 'esp8266' && c.cfg !== undefined) DEV[c.name] = DEV['#' + c.id] = c.thin ? Object.assign(c, { slots: [], points: [], events: [] }) : c;
const proxy = (c) => {
  root[c.name] = { insert() {}, update() {} };
  let hid = new Set(), shown = new Set();
  try { const e = JSON.parse(__VF[`${c.name}/edit.json`] || '{}'); hid = new Set(e.hidden || []); shown = new Set(e.shown || []); } catch (e) { hid = new Set(); }
  const pt = (name, type) => ({ name, type, ...(hid.has(name) ? { visible: false } : {}) });
  sota.confs[c.name] = { type: c.name, platform: 'esp8266', category: 'Device', mono: !!c.mono,
    option: Object.fromEntries(Object.entries(__EDIT[c.name] || {}).filter(([, f]) => f.default !== undefined).map(([k, f]) => [k, f.default])),
    points: { L: (c.points || []).map((name) => pt(name, 'fn')), R: (c.events || []).map((name) => pt(name, 'rlink')),
      T: (c.slots || []).slice(0, c.cfg).map((name) => ({ name, type: 'var', visible: false })), B: (c.slots || []).map((name) => ({ name, type: 'val', visible: shown.has(name) })) } };
};
for (const c of __TABLE) if (c.platform === 'esp8266' && c.cfg !== undefined && c.name !== 'teleport' && c.name !== 'hub' && !c.link) proxy(c);

const opts = (c, k) => __EDIT[c.name]?.[k]?.options;
const toDev = (c, k, v) => {
  const o = opts(c, k);
  if (o) { const i = o.findIndex((x) => (x.value ?? x) === v); return i < 0 ? null : i; }
  const t = __EDIT[c.name]?.[k]?.type;
  if (typeof v === 'number' && (t === 'text' || t === 'textarea')) return String(v);
  if (typeof v === 'number' && !Number.isInteger(v)) return Math.round(v);
  if ((t === 'number' || t === 'port') && typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v)) v = Math.round(+v);
  if (typeof v === 'number') { const f = __EDIT[c.name]?.[k] || {}; v = Math.max(typeof f.min === 'number' ? f.min : -2147483647, Math.min(typeof f.max === 'number' ? f.max : 2147483647, v)); }
  return v;
};
const devVal = (v) => (typeof v === 'number' && (!Number.isInteger(v) || Math.abs(v) > 2147483647) ? String(v) : v);
const fromDev = (c, k, v) => { const o = opts(c, k); return o && typeof v === 'number' && o[v] !== undefined ? (o[v].value ?? o[v]) : v; };

const G = {};
let chain = Promise.resolve();
const muted = new Map();
const mkNode = (type, vals, links) => ({ '@c': 'c', '@k': type, ...vals, ...(links ? { '@l': links } : {}) }), mkSet = (vals) => ({ '@c': 'u', ...vals }), mkLinks = (links) => mkSet({ '@l': links }), clsOf = (cart) => cart['@k'], linkOf = (cart) => cart?.['@l'] || {};
async function silent(group, carts) {
  const keys = Object.keys(carts).map((id) => group + '/' + id);
  for (const k of keys) muted.set(k, (muted.get(k) || 0) + 1);
  try { await sota.dna({ [group]: carts }); } finally { for (const k of keys) { const n = muted.get(k) - 1; if (n) muted.set(k, n); else muted.delete(k); } }
}
let noteT = 0;
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let missHtml = '';
window.onsotamissing = (ks) => {
  const html = ks.length ? `<span style="color:#b45309;font-weight:600">${ks.map((k) => `<a href="/market#${esc(k)}">«${esc(k)}»</a>`).join(', ')} ${esc(window.sota?.t?.('@missing') || 'не встановлено — до маркетплейсу')}</span>` : '';
  if (html !== missHtml && !noteT) for (const g of Object.keys(G)) sota.pub(`scope_${g}_ide.sb.update`, { center: html });
  missHtml = html;
  return true;
};
 let noteNow = '';
function showNote(text, bad) {
   noteNow = text;
  const html = text ? `<span style="color:${bad ? '#dc2626' : '#15803d'};font-weight:600">${esc(text)}</span>` : missHtml;
  for (const g of Object.keys(G)) sota.pub(`scope_${g}_ide.sb.update`, { center: html });
  clearTimeout(noteT);
  noteT = 0;
  if (text && !bad) noteT = setTimeout(() => { noteT = 0; showNote(''); }, 8000);
}
const note = (text, bad) => { console[bad ? 'warn' : 'log']('[plc]', text); window.dispatchEvent(new CustomEvent('plc-note', { detail: { text, bad: !!bad } })); showNote(text, bad); };

let wireFree = 0;
function wireBusy(group, src, ln, t, freed) {
  if (!Array.isArray(t) || typeof t[0] !== 'string' || typeof t[1] !== 'string') return '';
  for (const i of sota.list(group) || []) for (const [n, x] of Object.entries(i.links || {})) {
    if (!Array.isArray(x) || (i.id === src && n === ln) || freed?.has(i.id + '.' + n)) continue;
    if (x[0] === t[0] && x[1] === t[1]) return i.id + '.' + n;
  }
  return '';
}
function wireFreed(ids, group) {
  const out = new Set(), now = new Map((sota.list(group) || []).map((i) => [i.id, i.links || {}]));
  for (const [id, c] of Object.entries(ids || {})) if (c && typeof c === 'object' && c['@l'] && typeof c['@l'] === 'object') for (const [n, t] of Object.entries(c['@l'])) {
    const cur = now.get(id)?.[n];
    if (!Array.isArray(cur) || !Array.isArray(t) || t[0] !== cur[0] || t[1] !== cur[1]) out.add(id + '.' + n);
  }
  return out;
}
const LINKNEW = {};
let BOARD = null;
const FARB = {}, FARQ = {};
const portFields = (type) => Object.entries(__EDIT[type] || {}).filter(([, f]) => f && f.type === 'port');
const descOf = (g) => (G[g]?.plat !== 'esp8266' ? null : ADDR[g] ? FARB[ADDR[g]] || null : BOARD);
const kcOf = (g) => { const d = descOf(g), kc = d?.classes; return Array.isArray(kc) && d.platform === 'esp32' && PLUGS && !ADDR[g] ? [...new Set([...kc, ...PLUGS])] : kc; };
const portOf = (pin, desc = BOARD) => desc?.ports?.find((p) => p.pin === +pin) || null;
const portPin = (group, v) => {
  if (typeof v !== 'string' || !v.trim() || Number.isFinite(+v)) return v;
  const s = v.trim().toLowerCase(), g = /^(?:gpio|io)\s*(\d+)$/.exec(s), p = descOf(group)?.ports?.find((x) => String(x.name).trim().toLowerCase() === s);
  return p ? p.pin : g ? +g[1] : v;
};
const portNames = (group) => (descOf(group)?.ports || []).map((x) => `${x.name} (${x.pin})`).join(', ');
const sameDev = (g, h) => G[g]?.plat === 'esp8266' && G[h]?.plat === 'esp8266' && (ADDR[g] || '') === (ADDR[h] || '');
const argsOf = (i) => ({ ...(sota.confs[i.type]?.option || {}), ...i.vars, ...i.args });
function boardFits(type, desc = BOARD) {
  if (!desc?.ports) return true;
  const e = __EDIT[type] || {}, can = (want) => desc.ports.some((p) => (p.can || []).some((c) => want.includes(c)));
  for (const f of Object.values(e)) if (f && f.type === 'port' && !f.none && !can(f.port || [])) return false;
  return (__EDITNEEDS[type] || []).every((n) => can([n]));
}
function portsTaken(group, id, key, moving) {
  const out = new Map();
  out.kinds = new Map();
  for (const g of Object.keys(G)) if (sameDev(g, group)) for (const i of sota.list(g) || []) {
    const a = argsOf(i);
    for (const [k] of portFields(i.type)) {
      if (g === group && ((i.id === id && k === key) || moving?.has(i.id + '/' + k))) continue;
      const v = a[k] === '' || a[k] === null || a[k] === undefined ? NaN : +a[k];
      if (!Number.isInteger(v) || v < 0) continue;
      if (!out.has(v)) out.set(v, `${g}/${i.id}`);
      if (!out.kinds.has(v)) out.kinds.set(v, new Set());
      out.kinds.get(v).add(i.type);
    }
  }
  return out;
}
const mates = (p, taken, type) => { const k = taken.kinds?.get(p.pin); return !!p.share && (!k || (k.size === 1 && k.has(type))); };
function portPlan(group, ids) {
  const fields = [];
  for (const [id, c0] of Object.entries(ids || {})) {
    const type = c0 && typeof c0 === 'object' && !muted.has(group + '/' + id) ? c0['@k'] || typeOf(group, id) : null;
    for (const [k] of type ? portFields(type) : []) {
      const v = c0[k] === undefined && c0['@k'] && !node(group, id) && descOf(group) ? -1 : c0[k];
      if (v !== undefined && v !== null && v !== '') fields.push([id, type, k, v]);
    }
  }
  const moving = new Set(fields.map(([id, , k]) => id + '/' + k));
  for (;;) {
    const pins = new Map(), why = new Map();
    let again = false;
    for (const [id, type, k, v] of fields) {
      const w = +v === -1 ? '' : portWhy(group, id, type, k, v, pins, moving);
      why.set(id + '/' + k, w);
      if (w) again = moving.delete(id + '/' + k) || again;
      else if (+v >= 0 && !portOf(v, descOf(group))?.share) pins.set(+v, `${group}/${id}`);
    }
    if (!again) return why;
  }
}
function portWhy(group, id, type, key, v, also, moving) {
  const f = __EDIT[type]?.[key], pin = +v;
  const B = descOf(group);
  if (!B || !f || !Number.isInteger(pin)) return '';
  if (pin < 0) return f.none ? '' : 'порт не вибрано';
  const p = portOf(pin, B);
  if (!p) return `порту з піном ${pin} в описі плати ${B.board} немає`;
  if (gpins(group) && !gpins(group).has(pin)) return `порт «${p.name}» не дозволено правами групи`;
  if (!p.can.some((c) => (f.port || []).includes(c))) return `порт «${p.name}» не вміє ${(f.port || []).join(' / ')}`;
  const taken = portsTaken(group, id, key, moving);
  const who = mates(p, taken, type) ? '' : also?.get(pin) || taken.get(pin);
  return who ? `порт «${p.name}» уже зайнятий: ${who} (один порт — один компонент)` : '';
}
const PICK = '?', OWNNEW = new Set();
const foreign = () => !!BOARD?.platform && BOARD.platform !== 'esp8266';
const OWNPLAT = 'linux';
const groupIcon = (id) => { if (!G[id]) return ''; const m = sota.list(id).find((i) => i.id === 'main'), k = ({ ...m?.vars, ...m?.args }).icon; return typeof k === 'string' ? k : ''; };
const ownIcon = (group, id) => {
  if (KIDS[id]?.plat !== 'esp8266' || KIDS[id].parent !== group) return null;
  const mine = groupIcon(id) && window.__sotaIcon?.(groupIcon(id));
  if (mine) return mine;
  const a = ADDR[id], far = FARB[a]?.platform;
  if (!a || a === PICK) return window.__sotaIcon?.('components') || null;
  return (far && far !== 'esp8266' ? window.__sotaIcon?.('server') : __VF['esp8266/esp8266.svg']) || null;
};
const dnaRaw = sota.dna;
sota.dna = async (schema) => {
  if (schema && typeof schema === 'object') for (const [group, ids] of Object.entries(schema)) if (G[group] && ids && typeof ids === 'object') for (const [id, c] of Object.entries(ids)) {
    if (c && typeof c === 'object' && c['@k'] === OWNPLAT) { OWNNEW.add(id); ids[id] = { ...c, '@k': 'esp8266' }; }
    else if (c && typeof c === 'object' && c['@k'] === 'link') {
      LINKNEW[id] = { href: 'https://', target: 'tab', icon: 'link', desk: true };
      ids[id] = { ...c, '@k': 'web' };
    }
    else if (c && typeof c === 'object' && c['@c'] === 'c' && typeof c['@k'] === 'string' && c['@k'].startsWith('tpl:')) {
      const name = c['@k'].slice(4);
      delete ids[id];
      void Promise.resolve().then(() => { const ed = sota.getEditor?.(group), pos = ed?.[id]?.pos; if (ed) delete ed[id]; return tplPlace(group, name, pos); });
    }  else if (c && typeof c === 'object' && c['@c'] === 'c' && viewBad(group, c['@k'])) { delete ids[id]; note(viewNo(group, c['@k']), true); }
    else if (c && typeof c === 'object' && SUBS[c['@k']]?.page && G[group].plat === 'esp8266') { VIEWNEW[id] = c['@k']; ids[id] = { ...c, '@k': 'web' }; }
    else if (c && typeof c === 'object' && c['@k'] === 'web' && c['@c'] === 'c') delete LINKNEW[id];
    else if (c && typeof c === 'object' && c['@c'] === 'd' && KIDS[id]?.plat === 'esp8266' && hiddenOf(id) && !muted.has(group + '/' + id)) { delete ids[id]; if (ghosts) note(`приховану групу «${id}» не видалено: спершу зніміть «Приховати в полі»`, true); }
  }
  if (wireFree || !schema || typeof schema !== 'object') return dnaRaw(schema);
  const out = {};
  for (const [group, ids] of Object.entries(schema)) {
    if (!ids || typeof ids !== 'object' || !G[group]) { out[group] = ids; continue; }
    if (ro(group)) {
      const keep = Object.fromEntries(Object.entries(ids).filter(([id, c]) => roPass(group, id, c)));
      if (Object.keys(keep).length < Object.keys(ids).length && shown()?.group === group) roStop(group);
      out[group] = keep;
      continue;
    }
    const freed = wireFreed(ids, group), taken = new Map(), g2 = {}, pins = new Map(), plan = portPlan(group, ids);
    for (const [id, c0] of Object.entries(ids)) {
      let c = c0;
      const type = c && typeof c === 'object' && !muted.has(group + '/' + id) ? c['@k'] || typeOf(group, id) : null;
      if (type && c['@k'] && !node(group, id) && descOf(group)) for (const [k, f] of portFields(type)) if (c[k] === undefined && !f.none) c = { ...c, [k]: -1 };
      for (const [k] of type ? portFields(type) : []) if (c[k] !== undefined && c[k] !== null && c[k] !== '') {
        const why = plan.get(id + '/' + k) || '';
        if (why) { note(`${id}.${k} не змінено: ${why}`, true); c = { ...c }; delete c[k]; } else if (+c[k] >= 0 && !portOf(c[k], descOf(group))?.share) pins.set(+c[k], `${group}/${id}`);
        if (!why && descOf(group) && k === portFields(type)[0][0] && +c[k] >= 0 && c.inv === undefined && DEV[type]?.slots?.includes('inv')) c = { ...c, inv: !!portOf(c[k], descOf(group))?.inv };
      }
      if (!c || typeof c !== 'object' || !c['@l'] || typeof c['@l'] !== 'object' || Array.isArray(c['@l']) || muted.has(group + '/' + id)) { g2[id] = c; continue; }
      const l = {};
      for (const [ln, t] of Object.entries(c['@l'])) {
        const key = Array.isArray(t) ? t[0] + '.' + t[1] : '', who = key && (taken.get(key) || wireBusy(group, id, ln, t, freed));
        if (who) { note(`дріт ${id}.${ln} → ${key} не покладено: у точку ${key} уже йде дріт від ${who} — одна точка, одна лінія; розгалузити — hub`, true); continue; }
        if (key) taken.set(key, id + '.' + ln);
        l[ln] = t;
      }
      if (Object.keys(l).length || Object.keys(c).some((k) => k !== '@l' && k !== '@c' && k !== '@by')) g2[id] = { ...c, '@l': l };
    }
    out[group] = g2;
  }
  const res = await dnaRaw(out);
  for (const [group, ids] of Object.entries(out)) if (G[group] && ids && typeof ids === 'object') for (const [id, c] of Object.entries(ids)) {
    if (!c || typeof c !== 'object' || typeof c.icon !== 'string' || muted.has(group + '/' + id)) continue;
    if (__EDIT[c['@k'] || typeOf(group, id)]?.icon?.type === 'icon') sota.setEditor?.(group, id, { icon: c.icon });
  }
  return res;
};

let boot = null, stale = false;
function restarted() {
  if (stale) return;
  stale = true;
  note('плату перезапущено: незбережені правки на ній зникли. Схему перечитую з пристрою — складіть зміни заново і збережіть.', true);
  setTimeout(() => location.reload(), 2500);
}
const refusal = (b) => (b.length === 8 && b[0] === 1 && !b[1] && !b[2] && !b[3] && b[4] === 7 && !b[5] && b[6] < 128 && !b[7] ? b[6] : 0);
const WHY = { 1: 400, 6: 403, 8: 507, 9: 404, 10: 401, 11: 401, 12: 409, 13: 502, 14: 409 };
async function device(url, o) {
  if (stale) throw new Error('плату перезапущено — схему перечитую');
  if (o && o.method === 'POST' && o.body && __plc.live && (await __plc.live().ready(), __plc.live().up)) {
    const r = await __plc.wire(url, o.body);
    if (stale) throw new Error('плату перезапущено — схему перечитую');
    return { ok: r.ok, status: r.status, reason: r.reason || 0, headers: null, arrayBuffer: async () => (r.bytes || new Uint8Array(0)).slice().buffer };
  }
  let r = await __plc.api(url, boot ? { ...o, headers: { ...(o.headers || {}), 'X-Boot': boot } } : o);
  if (r.ok && o?.method === 'POST') {
    const b = new Uint8Array(await r.arrayBuffer()), why = refusal(b), h = r.headers;
    r = { ok: !why, status: why ? WHY[why] || 400 : 200, reason: why, headers: h, arrayBuffer: async () => b.slice().buffer };
  }
  const now = r.headers?.get?.('x-boot');
  if (r.status === 409 && now && boot && now !== boot) {
    stale = true;
    note('плату перезапущено: незбережені правки на ній зникли. Схему перечитую з пристрою — складіть зміни заново і збережіть.', true);
    setTimeout(() => location.reload(), 2500);
    throw new Error('плату перезапущено — схему перечитую');
  }
  if (now && !boot) boot = now;
  return r;
}
const ADDR = {};
const wire = (g) => { const i = String(g).indexOf('@'); return i < 0 ? g : String(g).slice(0, i); };
const farKey = (g) => (ADDR[g] === g ? ROOT : wire(g));
const DOWN = {};
const farState = (to, r) => { const down = r.reason === 13 || r.reason === 9 || r.reason === 10 ? true : r.ok ? false : DOWN[to];
  if (down !== undefined && DOWN[to] !== down) { DOWN[to] = down; restyle(); } };
const pack = (group, recs, to = null) => {
  const parts = [encode({ op: 'main', address: to, group, platform: 0 }), ...recs.map(encode)], body = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { body.set(p, o); o += p.length; }
  return body;
};
const listOf = async (r) => listText(new Uint8Array(await r.arrayBuffer())).split('\n').filter(Boolean).map((l) => l.split(' '));
const unpack = (b) => { const out = []; for (let i = 0; i < b.length;) { const d = decode(b, i); if (!d) { out.bad = 1; break; } out.push(d.rec); i += d.used; } return out; };
async function twice(read, ask) {
  if (read) { const r = await ask().catch(() => null); if (r && (r.ok || r.status || r.reason)) return r; await new Promise((ok) => setTimeout(ok, 400)); }
  return ask();
}
async function post(group, recs, addr) {
   if (KIDS[group]?.mono?.edit && addr === undefined) return monoPost(group, recs);
  const to = (addr === undefined ? ADDR[group] : addr) || null;
  const r = await  twice(!to && recs.length && recs.every((x) => x.op === 'QUERY'), () =>  device('/~/dna', { method: 'POST', body: pack(wire(group), recs, to) }) ) ;
  if (to) farState(to, r);
  if (!r.ok) throw Object.assign(new Error(!to ? (r.reason ? `пристрій відмовив: ${REASON[r.reason] || r.reason}` : r.status ? `пристрій відповів ${r.status}` : 'пристрій не відповів')
    : r.reason === 13 ? `пристрій «${to}» недосяжний` : r.reason === 9 ? `пристрою «${to}» немає в переліку`
    : r.reason === 10 ? `пристрій «${to}» не прийняв ключ: додайте його на сторінці «Пристрої» заново` : r.reason === 6 ? `немає прав на «${to}» чи на цьому пристрої (сеанс скінчився?) — увійдіть заново`
    : r.reason ? `пристрій «${to}» відмовив: ${REASON[r.reason] || r.reason}` : r.status === 401 || r.status === 403 ? 'немає прав на цьому пристрої (сеанс скінчився?) — увійдіть заново'
    : r.status ? `пристрій «${to}» відповів ${r.status}` : `пристрій «${to}» не відповів (звʼязку немає)`), { reason: r.reason || 0 });
  return unpack(new Uint8Array(await r.arrayBuffer()));
}
const REASON = ['', 'хибний формат', 'невідомий клас', 'хибне посилання', 'хибний слот', 'хибна точка', 'немає прав', 'імʼя зайняте', 'немає місця',
  'невідома адреса', 'хибний підпис', 'повтор', 'відладчик вимкнено', 'пристрій недосяжний', 'пристрій перезапущено'];
const failed = (res) => { const f = res.find((r) => r.op === 'FAIL'); if (f) note(`пристрій відмовив: ${REASON[f.reason] || f.reason} (#${f.ref})`, true); return !!f; };

const cpts = (id) => __plc.contourPoints(mainOf(id)?.vars?.points);
const tpPair = (name) => { for (const [wg, w] of Object.entries(G)) if (w.plat === 'web') for (const i of sota.list(wg)) if (i.type === 'teleport' && (i.vars?.name || i.id) === name) return i; return null; };
const tpPts = (name, own) => __plc.contourPoints((tpPair(name) || own)?.vars?.points, false);
const node = (group, id) => sota.list(group).find((i) => i.id === id);
const isPort = (group, id) => isWeb(group, id) || node(group, id)?.type === 'teleport';
const ports = (group, id) => { if (isWeb(group, id)) return cpts(id); const n = node(group, id); return tpPts(n?.vars?.name || id, n); };
const typeOf = (group, id) => sota.list(group).find((i) => i.id === id)?.type;
const isWeb = (group, id) => KIDS[id]?.parent === group && KIDS[id].plat === 'web';
const isDev = (group, id) => KIDS[id]?.parent === group && KIDS[id].plat === 'esp8266';
const own = (group) => __plc.contourPoints(mainOf(group)?.vars?.points);
const idx = (list, name) => (list || []).indexOf(name);
const at = (i, base) => (i < 0 ? -1 : base + i);
const evIdx = (group, id, name) => (id === 'main' ? idx(own(group).L, name) : isDev(group, id) ? idx(cpts(id).R, name)
  : isPort(group, id) ? idx(ports(group, id).R, name) : idx(DEV[typeOf(group, id)]?.events, name));
const ptIdx = (group, id, name) => (id === 'main' ? idx(own(group).R, name) : isDev(group, id) ? idx(cpts(id).L, name)
  : isPort(group, id) ? at(idx(ports(group, id).L, name), 8) : idx(DEV[typeOf(group, id)]?.points, name));
const srcSlot = (group, id, name) => (id === 'main' ? idx(own(group).T, name) : isDev(group, id) ? at(idx(cpts(id).B, name), 3)
  : isPort(group, id) ? at(idx(ports(group, id).B, name), 1) : idx(DEV[typeOf(group, id)]?.slots, name));
const dstSlot = (group, id, name) => (id === 'main' ? idx(own(group).B, name) : isDev(group, id) ? at(idx(cpts(id).T, name), 11)
  : isPort(group, id) ? at(idx(ports(group, id).T, name), 9) : idx(DEV[typeOf(group, id)]?.slots, name));

let FS = null;
async function findFs(groups) {
  for (const d of groups) {
    if (FS) return;
    let n = 0;
    for (const r of await post(d, [{ op: 'QUERY', sel: 0, values: [] }]).catch(() => [])) {
      if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
      if (r.op === 'CLASS' && DEV['#' + r.class]?.name === 'fs') { FS = { group: d, n }; return; }
    }
  }
}
const SPS = {}, SPDIRTY = new Set(), SP_MAX = 2048, SP = makeSp(__plc.journal, encode, decode);
const spName = () => (HOME || ROOT) + '.sp';
const spOwn = (group) => post(group, [{ op: 'QUERY', sel: 3, values: [] }], null).then((got) => SP.read(got.find((r) => r.op === 'CHANGE')?.pairs[0]?.[1] || '')).catch(() => ({}));
async function spLoad(addr) {
  const k = addr || '';
  if (HOME && !addr && !(k in SPS)) SPS[k] = spOwn(HOME);
  if (!(k in SPS)) {
    const fs = addr ? await remoteFs(addr).catch(() => null) : FS;
    if (!fs) return {};
    SPS[k] = (async () => {
      try {
        const got = await post(fs.group, [{ op: 'CHANGE', ref: fs.n, pairs: [[0, spName()]] }, { op: 'QUERY', sel: 1, values: [{ ref: fs.n }] }], addr || null);
        return SP.read(got.find((r) => r.op === 'CHANGE')?.pairs?.find(([s]) => s === 2)?.[1] || '');
      } catch (e) { return {}; }
    })();
  }
  return SPS[k];
}
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v), eqv = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
function merge3(was, mine, now, list) {
  if (eqv(was, mine)) return now;
  if (eqv(was, now)) return mine;
  if (isMap(mine) && isMap(now)) return Object.fromEntries([...new Set([...Object.keys(now), ...Object.keys(mine)])].map((k) => [k, merge3(was?.[k], mine[k], now[k], list || k === 'points' || k === 'pts')]).filter(([, v]) => v !== undefined));
  if (!list || !Array.isArray(mine) || !Array.isArray(now)) return mine;
  const nm = (x) => x?.name ?? x, W = (was || []).map(nm), M = mine.map(nm), my = (x) => mine[M.indexOf(nm(x))];
  const ren = new Map(W.length === M.length ? W.map((n, k) => [n, mine[k]]).filter(([n, x]) => !M.includes(n) && !W.includes(nm(x))) : []);
  const out = now.filter((x) => !W.includes(nm(x)) || M.includes(nm(x)) || ren.has(nm(x))).map((x) => ren.get(nm(x)) ?? (W.includes(nm(x)) ? merge3(was[W.indexOf(nm(x))], my(x), x) : x));
  return [...out, ...mine.filter((x) => !W.includes(nm(x)) && !out.some((o) => nm(o) === nm(x)))];
}
const parsed = (t) => { try { return JSON.parse(t || '{}'); } catch (e) { return {}; } };
async function spFresh(k) {
  const was = SPS[k];
  if (!was || SPDIRTY.has(k)) return;
  delete SPS[k];
  if (!Object.keys(await spLoad(k || null)).length) SPS[k] = was;
}
const webForm = (group, carts) => { try { return __plc.journal.unpack(__plc.journal.pack(group, carts)); } catch (e) { return null; } };
async function webNow(group) {
  try { const r = await __plc.api('/~/web/' + encodeURIComponent(group)), carts = r.ok && __plc.journal.unpack(new Uint8Array(await r.arrayBuffer())); return carts ? { carts, text: JSON.stringify(canon(carts)) } : null; } catch (e) { return null; }
}
 let SYSTEM = null;
async function systemGroups() {
  if (!SYSTEM) { try { SYSTEM = new Set((await builtin('esp8266')).system || []); } catch (e) { SYSTEM = new Set(); } }
  return SYSTEM;
}
async function loadGroup(group) {
  toolsDrop(group);
  if (noRead(group)) RIGHT[group] = 'none';
  const M = KIDS[group]?.mono;
  if (M) { if (M.edit) delete RIGHT[group]; else RIGHT[group] = 'view'; }
  const ask = M ? M.sp[M.g] : ADDR[group] === PICK || RIGHT[group] === 'none' ? [] : await post(group, [{ op: 'QUERY', sel: 4, values: [] }, { op: 'QUERY', sel: 0, values: [] }]).catch((e) => { if (e.reason === 6 && !ADDR[group]) return [{ op: 'FAIL', ref: 0, reason: 6 }]; throw e; });
  const said = ask[0]?.op === 'CHANGE' && ask[0].ref === 0 ? ask[0].pairs?.find(([sl]) => sl === 259)?.[1] : undefined, old = ask[0]?.op === 'FAIL' && ask[0].ref === 0 && ask[0].reason === 1;
  const recs = said !== undefined || old ? ask.slice(1) : ask;
  if (typeof said === 'number') BITS[group] = said; else delete BITS[group];
  if (recs.some((r) => r.op === 'FAIL' && r.reason === 6) && !recs.some((r) => r.op === 'CLASS')) RIGHT[group] = 'none';
  const g = G[group] = { n: 1, ids: {}, byN: {}, wires: {}, plat: 'esp8266', view: '{}', dirty: false };
  if (RIGHT[group] === 'none') {
    await silent(group, { main: { '@k': 'main', main_id: null, sota: ['esp8266', 1] } });
    g.tools = '';
    return g;
  }
  if (typeof said === 'number' && !(HOME && ownGroup(group))) {
    if (!(said & 4)) RIGHT[group] = 'none'; else if (!(said & 2)) RIGHT[group] = 'view'; else delete RIGHT[group];
    if (RIGHT[group] === 'none') { await silent(group, { main: { '@k': 'main', main_id: null, sota: ['esp8266', 1] } }); g.tools = ''; return g; }
  } else if (!M && typeof said !== 'number' && !RIGHT[group] && !ownGroup(group)) {
    RIGHT[group] = 'view';
    if (!rightsMute) { rightsMute = true; note('пристрій не каже прав (старе ядро) — чужі групи показано лише для перегляду', true); }
  }
  const carts = { main: { '@k': 'main', main_id: null, sota: ['esp8266', 1], ...(ADDR[group] ? { address: ADDR[group] } : {}) } }, wires = [], saved = {}, raw = {}, placed = new Set();
  let cn = 1, view = null;
  for (const r of recs) {
    if (r.op === 'CLASS') {
      let c = DEV['#' + r.class];
      if (!c) { c = DEV['#' + r.class] = DEV['cls' + r.class] = { id: r.class, name: 'cls' + r.class, slots: [], points: [], events: [], cfg: 0, stub: true }; proxy(c); }
      const page = c.name === 'web' || c.name === 'esp8266' ? r.pairs.find(([s]) => s === 0)?.[1] : null;
      const far = ADDR[group] || '';
      const id = typeof page === 'string' && page ? (M ? group + '.' + page : far && !page.includes('@') ? page + '@' + far : page) : c.name + (c.stub ? '_' : '') + g.n, cart = { '@k': c.name, main_id: null };
      if (c.name === 'fs' && !FS) FS = { group, n: g.n };
      if (c.name === 'esp8266') {
        if (!KIDS[id]) KIDS[id] = { parent: group, plat: 'esp8266', fresh: false, mono: M && { ...M, g: page } };
        const ad = r.pairs.find(([s]) => s === 1)?.[1];
        if (typeof ad === 'string' && ad) ADDR[id] = ad; else if (far) ADDR[id] = far;
      }
      else if (c.name === 'web') {
        if (!KIDS[id]) KIDS[id] = { parent: group, plat: 'web', fresh: true, ghost: true, ...(far ? { far } : {}) };
        else if (KIDS[id].plat === 'web' && group !== ROOT) KIDS[id].parent = group;
        const bits = far ? undefined : r.pairs.find(([s]) => s === 36)?.[1];
        if (KIDS[id].plat === 'web' && typeof bits === 'number') {
          KIDS[id].bits = bits;
          if (!(bits & 4)) RIGHT[id] = 'none'; else if (!(bits & 2)) RIGHT[id] = 'view'; else delete RIGHT[id];
        }
      }
      else if (c.name === 'teleport') cart.name = String(r.pairs.find(([s]) => s === 0)?.[1] ?? '');
      else for (const [s, v] of r.pairs) {
        const k = c.slots[s] ?? 's' + s;
        if (c.name === 'fs' && k === 'view') { if (typeof v === 'string') { g.view = v; try { view = JSON.parse(v); } catch (e) { view = null; } } }
        else cart[k] = fromDev(c, k, v);
      }
      saved[id] = c.name === 'web' || c.name === 'esp8266' ? wire(id) : c.name + (c.stub ? '_' : '') + cn;
      raw[id] = c.name === 'web' || c.name === 'esp8266' ? wire(id) : c.name + (c.stub ? '_' : '') + g.n;
      carts[id] = cart; g.ids[id] = g.n; g.byN[g.n] = id; g.n++; cn++;
    } else if (r.op === 'WIRE') { wires.push([g.n, r]); g.n++; cn++; }
    else if (r.op === 'CHANGE' && !r.ref) { const per = r.pairs.find(([s]) => s === 0)?.[1]; if (per) carts.main.period = per;
      { const gp = r.pairs.find(([sl]) => sl === 248)?.[1], gm = r.pairs.find(([sl]) => sl === 249)?.[1];
        const gt = gpText(gp); if (gt) { const gp = gt; carts.main.gports = gp; carts.main.glimit = true; for (const n of gp.split(',')) if (n !== '-') carts.main['gp' + n] = true; }
        if (gm) carts.main.gmem = gm; }
      const nm = r.pairs.find(([sl]) => sl === 240)?.[1]; if (typeof nm === 'string' && nm) { carts.main.devname = nm; if (group === ROOT) NET.devname = nm; } }
    else if (r.op === 'UNMAKE') g.n++;
    else if (r.op === 'main' && !ADDR[group] && typeof r.address === 'string' && r.address) g.home = r.address;
  }
  for (const id of Object.keys(carts)) if ((carts[id]['@k'] === 'web' || carts[id]['@k'] === 'esp8266') && KIDS[id]?.parent === group) await ensure(id).catch(() => {});
  {
    const shut = (n) => { const id = g.byN[n]; return id && carts[id]['@k'] === 'esp8266' && KIDS[id]?.parent === group && RIGHT[id] === 'none' ? id : null; }, pts = {};
    const at = (id, side, i, word) => { if (i < 0) return; const l = ((pts[id] ||= { L: [], R: [], T: [], B: [] })[side]); while (l.length <= i) l.push(word + l.length); };
    for (const [, r] of wires) {
      if (r.sort === 0) { if (shut(r.dst)) at(shut(r.dst), 'L', r.dp, 'in'); if (shut(r.src)) at(shut(r.src), 'R', r.sp, 'out'); }
      else if (r.sort === 1) { if (shut(r.src)) at(shut(r.src), 'B', r.sp - 3, 'put'); if (shut(r.dst)) at(shut(r.dst), 'T', r.dp - 11, 'get'); }
    }
    const kind = { L: 'fn', R: 'rlink', T: 'var', B: 'val' };
    for (const [id, p] of Object.entries(pts)) await silent(id, { main: { '@c': 'u', points: Object.fromEntries(Object.entries(p).map(([s, l]) => [s, l.map((name) => ({ name, type: kind[s], visible: true }))])) } });
  }
  const fsAt = M ? null : ADDR[group] ? await remoteFs(ADDR[group]).catch(() => null) : FS;
  let spn = (await spLoad(ADDR[group]))[farKey(group)]?.editor?.nodes;
  if (!spn && !HOME && !ADDR[group] && group.startsWith('u-')) spn = (await spOwn(group))[group]?.editor?.nodes;
  if (!spn && RIGHT[group] === 'view' && !ADDR[group]) spn = (await spRoot())[group]?.editor?.nodes;
  if (spn && typeof spn === 'object') { view = clone(spn); g.view = JSON.stringify(spn); }
  const kept = TOOLKEEP[group];
  delete TOOLKEEP[group];
  let spt = kept || (await spLoad(ADDR[group]))[farKey(group)]?.editor?.tools;
  if (!spt && RIGHT[group] === 'view' && !ADDR[group]) spt = (await spRoot())[group]?.editor?.tools;
  if (!spt && !HOME && !ADDR[group] && group.startsWith('u-')) spt = (await spOwn(group))[group]?.editor?.tools;
  else if (view !== null) g.old = true;
  if (view === null && fsAt && (ADDR[group] || group !== FS.group)) {
    const got = await post(fsAt.group, [{ op: 'CHANGE', ref: fsAt.n, pairs: [[0, farKey(group)]] }, { op: 'QUERY', sel: 1, values: [{ ref: fsAt.n }] }], ADDR[group] || null).catch(() => []);
    const text = got.find((r) => r.op === 'CHANGE')?.pairs?.find(([slot]) => slot === 2)?.[1];
    if (typeof text === 'string') { g.view = text; g.old = true; try { view = JSON.parse(text); } catch (e) { view = null; } }
  }
  const mine = Object.fromEntries(['L', 'R', 'T', 'B'].map((s) => [s, [...(view?.main?.points?.[s] || [])]]));
  const fill = (s, n, word) => { while (mine[s].length <= n) mine[s].push(word + mine[s].length); };
  for (const [, r] of wires) { if (!r.src) fill(r.sort ? 'T' : 'L', r.sp, r.sort ? 'get' : 'in'); if (!r.dst) fill(r.sort ? 'B' : 'R', r.dp, r.sort ? 'put' : 'out'); }
  if (typeof view?.main?.hide === 'boolean' ? view.main.hide : (await systemGroups()).has(wire(group))) carts.main.hide = true;
  if (typeof view?.main?.icon === 'string' && view.main.icon) carts.main.icon = view.main.icon;
  const KIND = { L: 'fn', R: 'rlink', T: 'var', B: 'val' };
  if (Object.values(mine).some((l) => l.length)) carts.main.points = Object.fromEntries(Object.entries(mine).map(([s, l]) => [s, l.map((name) => ({ name, type: KIND[s], visible: true }))]));
  g.byN[0] = 'main';
  const web = (id) => carts[id]['@k'] === 'web' && KIDS[id]?.parent === group, cls = (id) => DEV[carts[id]['@k']];
  const tpOwn = {};
  for (const [id, cart] of Object.entries(carts)) {
    if (cart['@k'] !== 'teleport' || tpPair(cart.name)) continue;
    const had = view?.[saved[id]]?.pts || view?.[raw[id]]?.pts || {}, p = Object.fromEntries(['L', 'R', 'T', 'B'].map((s) => [s, Array.isArray(had[s]) ? had[s].filter((x) => typeof x === 'string') : []]));
    const need = (s, n, word) => { while (n >= 0 && p[s].length <= n) p[s].push(word + p[s].length); };
    for (const [, r] of wires) { if (g.byN[r.src] === id) need(r.sort ? 'B' : 'R', r.sort ? r.sp - 1 : r.sp, r.sort ? 'put' : 'out'); if (g.byN[r.dst] === id) need(r.sort ? 'T' : 'L', r.sort ? r.dp - 9 : r.dp - 8, r.sort ? 'get' : 'in'); }
    tpOwn[id] = p;
    if (['L', 'R', 'T', 'B'].some((s) => p[s].length)) cart.points = Object.fromEntries(['L', 'R', 'T', 'B'].map((s) => [s, p[s].map((name) => ({ name, type: KIND[s], visible: true }))]));
  }
   for (const [id, cart] of Object.entries(carts)) { const had = view?.[saved[id]]?.pts || view?.[raw[id]]?.pts, p = had && ptsRead(group, clsOf(cart), had); if (p && Object.keys(p).length) cart.points = p; }
  const ghosts = [];
  for (const [n, r] of wires) {
    const src = g.byN[r.src], dst = g.byN[r.dst];
    if (!src || !dst || r.sort > 1) continue;
    const dev = (id) => (clsOf(carts[id]) === 'esp8266' && KIDS[id]?.parent === group ? cpts(id) : null);
    const tp = (id) => (clsOf(carts[id]) === 'teleport' ? (tpPair(carts[id].name) ? tpPts(carts[id].name) : tpOwn[id]) : null);
    const ps = !r.src || dev(src) ? null : web(src) ? cpts(src) : tp(src), pd = !r.dst || dev(dst) ? null : web(dst) ? cpts(dst) : tp(dst);
    let name, tgt;
    if (r.sort === 0) {
      name = (!r.src ? mine.L[r.sp] : dev(src) ? dev(src).R[r.sp] : ps ? ps.R[r.sp] : cls(src).events[r.sp]) ?? 'e' + r.sp;
      tgt = (!r.dst ? mine.R[r.dp] : dev(dst) ? dev(dst).L[r.dp] : pd ? pd.L[r.dp - 8] : cls(dst).points[r.dp]) ?? 'p' + r.dp;
    } else {
      name = (!r.src ? mine.T[r.sp] : dev(src) ? dev(src).B[r.sp - 3] : ps ? ps.B[r.sp - 1] : cls(src).slots[r.sp]) ?? 's' + r.sp;
      tgt = (!r.dst ? mine.B[r.dp] : dev(dst) ? dev(dst).T[r.dp - 11] : pd ? pd.T[r.dp - 9] : cls(dst).slots[r.dp]) ?? 's' + r.dp;
    }
    (carts[src]['@l'] ||= {})[name] = [dst, tgt, {}];
    g.wires[src + '.' + name] = n;
    const hubN = (c, k, d) => (c?.['@k'] === 'hub' ? Math.min(8, Math.max(1, Number(c[k]) || d)) : 99);
    if (r.sort === 0 && (+(/^in(\d+)$/.exec(tgt) || [])[1] > hubN(carts[dst], 'ins', 1) || +(/^out(\d+)$/.exec(name) || [])[1] > hubN(carts[src], 'outs', 2))) ghosts.push(`${src}.${name} → ${dst}.${tgt}`);
  }
  if (ghosts.length) setTimeout(() => note(`група «${group}»: дроти в точки хаба, яких у нього немає (на полі не видно, сигнал гине): ${ghosts.join(', ')}. Перекладіть дріт або додайте хабу точку`, true), 600);
  let key = saved;
  if (view && typeof view === 'object') {
    delete view.main;
    const live = {}, moved = Object.keys(saved).filter((id) => raw[id] !== saved[id]);
    const hit = (names) => Object.keys(names).filter((id) => view[names[id]]).length;
    key = moved.length && hit(raw) > hit(saved) ? raw : saved;
    if (key === raw) { g.dirty = true; note(`групу «${group}» плата переклала по-новому: натисніть «Зберегти», щоб закріпити її і розкладку`); }
    for (const [id, cart] of Object.entries(carts)) {
      if (key[id]) live[key[id]] = id;
      for (const ln of Object.keys(linkOf(cart))) live[lidOf(key[id] || id, ln)] = lidOf(id, ln);
    }
    for (const [k, v] of Object.entries(view)) {
      const id = live[k] || (carts[k] ? null : k);
      if (id && v && typeof v === 'object') { sota.setEditor?.(group, id, v); if (v.pos) placed.add(id); if (typeof v.icon === 'string' && carts[id]) carts[id].icon = v.icon; }
    }
  }
  if (spt?.nodes && typeof spt.nodes === 'object') await Promise.all([...new Set(Object.values(spt.nodes).map((c) => c?.['@k']).filter((k) => typeof k === 'string' && isTool(k)))].map(toolHave));
  const tools = toolsInto(carts, spt, Object.fromEntries(Object.keys(carts).flatMap((id) => (kept ? [[id, id]] : [[id, id], [key[id] || id, id]]))), group);
  const nodes = Object.keys(carts).filter((id) => id !== 'main'), forms = nodes.filter((id) => carts[id]['@k'] === 'web'), parts = nodes.filter((id) => carts[id]['@k'] !== 'web');
  if ( !placed.size && twoRows(group, carts, nodes, wires, g.byN)) {
  } else if ( view === null && forms.length && forms.length <= 3 && parts.length <= 3) {
    parts.forEach((id, i) => autoPlace(group, id, [14, 10 + 18 * i]));
    forms.forEach((id, i) => autoPlace(group, id, [56, 10 + 18 * i]));
  } else if (placed.size && nodes.some((id) => !placed.has(id))) {
    aiPlace(group, nodes.filter((id) => !placed.has(id) && !Array.isArray(sota.getEditor?.(group, id)?.pos)));
  } else if (forms.length) {
    const free = nodes.filter((id) => !placed.has(id)), side = free.filter((id) => carts[id]['@k'] === 'esp8266'), body = free.filter((id) => carts[id]['@k'] !== 'esp8266');
    const depth = Object.fromEntries(body.map((id) => [id, 0])), cols = {};
    for (let pass = 0; pass < 3; pass++) for (const id of body) for (const t of Object.values(linkOf(carts[id]))) if (Array.isArray(t) && t[0] !== id && t[0] in depth) depth[t[0]] = Math.max(depth[t[0]], Math.min(3, depth[id] + 1));
    let top = 14;
    for (const id of placed) { const p = sota.getEditor?.(group, id)?.pos; if (Array.isArray(p)) top = Math.max(top, p[1] + 16); }
    side.forEach((id, i) => autoPlace(group, id, [4 + 10 * i, top - 10]));
    const rank = {};
    for (const [, r] of wires) { const src = g.byN[r.src]; if (src && r.sort <= 1) rank[src] = Math.min(rank[src] ?? 99, r.dp); }
    for (const id of body) (cols[depth[id]] ||= []).push(id);
    const tall = Math.max(0, ...Object.values(cols).map((c) => c.length)), mid = top + 9 * (tall - 1) / 2, X = [8, 23, 42, 61];
    for (const [c, ids] of Object.entries(cols)) ids.sort((a, b) => (rank[a] ?? 99) - (rank[b] ?? 99)).forEach((id, i) => autoPlace(group, id, [X[c], ids.length === 1 ? Math.round(mid - 1) : top + 9 * i]));
    if (!placed.size && body.length) sota.setEditor?.(group, `scope_${group}_ide-le-kontur`, { size: [Math.max(...Object.keys(cols).map((c) => X[c])) + 10, top + 9 * (tall - 1) + 13] });
  }
  for (const id of nodes) if (carts[id]['@k'] === 'esp8266') sota.setEditor?.(group, id, { name: view?.[saved[id]]?.name || id, ...(sota.getEditor?.(group, id)?.icon === 'server' ? { icon: null } : {}) });
  await silent(group, carts);
  for (const id of tools) toolOn(group, id, carts[id]['@k'], true);
  g.tools = kept ? '?' : toolsText(group, (id) => key[id] || id);
  return g;
}

function out(group, id, cart) {
  const g = G[group], g0 = g;
  if (!g || !cart || typeof cart !== 'object') return;
  if (g.plat === 'esp8266' && typeof cart['@f'] === 'string' && cart['@c'] === undefined && id !== 'main') {
    chain = chain.then(async () => {
      await farFresh(group);
      const g = G[group];
      if (!g) return;
      const N = g.ids[id], p = ptIdx(group, id, cart['@f']);
      if (!N || p < 0) return note(`виклик ${id}.${cart['@f']} на пристрої неможливий: ${!N ? 'вузла на пристрої немає' : 'такої точки немає'}`, true);
      failed(await post(group, [{ op: 'INVOKE', ref: N, point: p, pairs: cart.value === undefined ? [] : [[0, devVal(cart.value)]] }]));
    }).catch((e) => note(String(e.message || e), true));
    return;
  }
  if (id !== 'main' && cart['@c'] === 'u' && ('ins' in cart || 'outs' in cart) && typeOf(group, id) === 'hub') hubTrim(group, id, cart);
  if (id === 'main') {
    if (g.plat !== 'esp8266' || !cart['@l'] || typeof cart['@l'] !== 'object') return;
    cart = mkLinks(cart['@l']);
  } else if (platformOp(group, id, cart) === 'stop') return;
  if (g.plat !== 'esp8266') { if (cart['@c'] === 'u' && whenKey(typeOf(group, id), cart)) setTimeout(inspRefresh, 0); return; }
  if (id !== 'main' && cart['@c'] === 'u') { cart = extCart(group, id, cart); if (!cart) return; }
  if (id !== 'main' && cart['@c'] === 'u' && ('map' in cart || 'rows' in cart) && isMapType(typeOf(group, id))) { cart = mapCart(group, id, cart); if (!cart) return; }
  chain = chain.then(async () => {
    await farFresh(group);
    const g = G[group];
    if (!g) return;
    const stale = g !== g0;
    const cmd = cart['@c'], recs = [], after = [];
    let made = null;
    const soft = []; let kind = '';
    if (cmd === 'd') {
      const N = g.ids[id];
      if (!N) return;
      recs.push({ op: 'UNMAKE', ref: N });
      after.push(() => { delete g.ids[id]; delete g.byN[N]; for (const k of Object.keys(g.wires)) if (k.startsWith(id + '.')) delete g.wires[k]; });
    } else {
      let N = id === 'main' ? 0 : g.ids[id];
      const links = cart['@l'], isMain = id === 'main';
      const type = isMain ? 'main' : N ? typeOf(group, id) : cart['@k'] || typeOf(group, id), c = isMain ? { slots: [], cfg: 0 } : DEV[type];
      if (!c) return N ? undefined : note(`«${type}» — не клас пристрою: у групі на пристрої його не буде`, true);
      const pairs = [];
      if (type === 'web' || type === 'esp8266') { if (!N) { pairs.push([0, id]); if (type === 'esp8266' && ADDR[id]) pairs.push([1, ADDR[id]]); } }
      else if (type === 'teleport') { if (!N || cart.name !== undefined) pairs.push([0, String(cart.name || id)]); }
      else {
        const vals = N || isMain ? cart : { ...(sota.confs[type]?.option || {}), ...cart };
        for (const [k, v] of Object.entries(vals)) {
          const s = c.slots.indexOf(k), w = __EDIT[type]?.[k]?.type === 'port' ? portPin(group, v) : v, d = s >= 0 && s < c.cfg && w !== null && typeof w !== 'object' ? toDev(c, k, w) : null;
          if (d !== null) { pairs.push([s, d]); if (!N && !isMain && !(k in cart)) soft.push([s, k]); }
        }
        kind = type;
      }
      if (!N && !isMain) {
        if (cmd === 'u' && !(type === 'esp8266' && links)) return;
        N = g.n;
        recs.push({ op: 'CLASS', class: c.id, pairs });
        made = { n: N, cls: c.id };
        after.push(() => { g.ids[id] = N; g.byN[N] = id; g.n++; setTimeout(() => { if (BUS.group === group) void busSeed(group); }, 300); });
      } else if (pairs.length) { recs.push({ op: 'CHANGE', ref: N, pairs }); if (whenKey(type, cart)) after.push(() => setTimeout(inspRefresh, 0)); }
      if (links && typeof links === 'object') for (const [name, tgt] of Object.entries(links)) {
        const key = id + '.' + name, old = g.wires[key];
        if (old && Array.isArray(tgt) && !toolAt(group, tgt[0]) && (tgt[0] === 'main' || g.ids[tgt[0]] !== undefined) && (evIdx(group, id, name) < 0 ? srcSlot(group, id, name) < 0 || dstSlot(group, tgt[0], tgt[1]) < 0 : ptIdx(group, tgt[0], tgt[1]) < 0)) continue;
         if (old) { recs.push({ op: 'UNMAKE', ref: old }); after.push(() => delete g.wires[key]); }
        if (!Array.isArray(tgt)) continue;
        if (toolAt(group, tgt[0])) { toolSeed(group); continue; }
        let M = tgt[0] === 'main' ? 0 : g.ids[tgt[0]];
        if (M === undefined && isDev(group, tgt[0])) {
          const T = tgt[0], at = g.n + recs.filter((r) => r.op === 'CLASS' || r.op === 'WIRE').length;
          M = at;
          recs.push({ op: 'CLASS', class: DEV.esp8266.id, pairs: [[0, T]] });
          after.push(() => { g.ids[T] = at; g.byN[at] = T; g.n = Math.max(g.n, at + 1); });
        }
        let sort = 0, sp = evIdx(group, id, name), dp = ptIdx(group, tgt[0], tgt[1]);
        if (sp < 0) { sort = 1; sp = srcSlot(group, id, name); dp = dstSlot(group, tgt[0], tgt[1]); }
        if (M === undefined || sp < 0 || dp < 0) { note(`дріт ${id}.${name} → ${tgt[0]}.${tgt[1]} на пристрої неможливий`, true); continue; }
        const W = g.n + recs.filter((r) => r.op === 'CLASS' || r.op === 'WIRE').length;
        recs.push({ op: 'WIRE', sort, src: N, sp, dst: M, dp });
        after.push(() => { g.wires[key] = W; g.n = Math.max(g.n, W + 1); });
      }
    }
    if (!recs.length) return;
    let res = await post(group, recs);
    const cut = [], noSlot = (rs) => made && recs.length === 1 && rs.some((r) => r.op === 'FAIL' && r.reason === 4 && r.ref === made.n);
    while (soft.length && noSlot(res)) {
      const top = soft.reduce((a, b) => (b[0] > a[0] ? b : a));
      soft.splice(soft.indexOf(top), 1); cut.push(top[1]);
      recs[0] = { ...recs[0], pairs: recs[0].pairs.filter(([sl]) => sl !== top[0]) };
      res = await post(group, recs);
    }
    if (cut.length && !res.some((r) => r.op === 'FAIL')) {
      const names = cut.reverse().map((k) => `«${__EDIT[kind]?.[k]?.label || k}»`).join(', ');
      note(`деталь «${kind}» на пристрої старіша за редактор: ${cut.length > 1 ? 'поля' : 'поле'} ${names} у ній не діє — оновіть деталь із магазину (і ядро пристрою)`, true);
    }
    const bad = failed(res), fails = res.filter((r) => r.op === 'FAIL');
    if (fails.some((r) => r.reason === 6) && G[group] === g && !RIGHT[group] && !ownGroup(group)) {
      RIGHT[group] = 'view'; roSaid.add(group);
      note(`немає прав правити групу «${group}»: тепер вона лише для перегляду; правку не збережено — схему перечитано з пристрою`, true);
      await reloadGroup(group); restyle(); roBody();
      return;
    }
    const stub = bad && made && fails.length === 1 && fails[0].reason === 2 && fails[0].ref === made.n && G[group] === g && await stubAt(group, made.n, made.cls);
    if (!bad || stub) { for (const f of after) f(); g.dirty = true; if (stub) { (g.miss ||= new Map()).set(made.n, made.cls); missDraw(); } if (stale && G[group] === g) await reloadGroup(group); }
    else if (G[group] === g && (recs.length > 1 || (made && fails.some((r) => r.reason === 2)))) await reloadGroup(group);
  }).catch((e) => note(String(e.message || e), true));
}

function hubTrim(group, id, cart) {
  const cur = node(group, id), now = { ...(cur ? argsOf(cur) : {}), ...cart }, ins = Math.min(8, Math.max(1, Number(now.ins) || 1)), outs = Math.min(8, Math.max(1, Number(now.outs) || 2)), gone = [];
  for (const i of sota.list(group)) for (const [name, t] of Object.entries(i.links || {})) {
    if (!Array.isArray(t)) continue;
    const k = t[0] === id ? +(/^in(\d+)$/.exec(t[1]) || [])[1] : 0, o = i.id === id ? +(/^out(\d+)$/.exec(name) || [])[1] : 0;
    if (k > ins || o > outs) gone.push([i.id, name, k > ins ? `${i.id}.${name} → ${id}.${t[1]}` : `${id}.${name}`]);
  }
  if (!gone.length) return;
  setTimeout(() => { for (const [src, name] of gone) void sota.dna({ [group]: { [src]: mkLinks({ [name]: null }) } }); }, 0);
  note(`хаб ${id}: точок стало менше — знято дроти знятих точок: ${gone.map((x) => x[2]).join(', ')}`);
}

function rewire(group, node) {
  if (G[group]?.plat !== 'esp8266') return;
  for (const i of sota.list(group)) {
    if (toolAt(group, i.id)) continue;
    const mine = Object.fromEntries(Object.entries(i.links || {}).filter(([, t]) => Array.isArray(t) && (i.id === node || t[0] === node)));
    if (Object.keys(mine).length) out(group, i.id, mkLinks(mine));
  }
}

const VIEW_MAX = 1200;
const lidOf = (id, name) => ('wh_' + id + '__' + name).replace(/[^\w]/g, '_');
const AUTO = {};
function twoRows(group, carts, nodes, wires, byN) {
  const page = (id) => clsOf(carts[id]) === 'web', body = nodes.filter((id) => clsOf(carts[id]) !== 'esp8266'), ends = Object.fromEntries(body.map((id) => [id, { L: new Set(), R: new Set(), T: new Set(), B: new Set(), to: {} }])), dirs = new Set();
  for (const [, r] of wires) { const a = byN[r.src], b = byN[r.dst];
    if (r.sort > 1 || !ends[a] || !ends[b] || a === b) continue;
    ends[a][r.sort ? 'B' : 'R'].add(r.sp); ends[b][r.sort ? 'T' : 'L'].add(r.dp);
    ends[a].to[b] = (ends[a].to[b] || 0) + 1; ends[b].to[a] = (ends[b].to[a] || 0) + 1;
    if (!r.sort && page(a) !== page(b)) dirs.add(a + '>' + b);
  }
  if (![...dirs].some((k) => dirs.has(k.split('>').reverse().join('>')))) return false;
  const span = (id, a, b) => Math.max(6, ends[id][a].size + 2, ends[id][b].size + 2), many = (id) => Object.values(ends[id].to).reduce((n, k) => n + k, 0);
  const near = (id) => Object.keys(ends[id].to).some((o) => page(o) !== page(id)), rows = [body.filter((id) => !page(id)), body.filter(page)], cols = Math.max(...rows.map((r) => r.length));
  const row = rows.map((r) => { const l = r.filter(near); return [...l, ...Array(Math.max(...rows.map((q) => q.filter(near).length)) - l.length).fill(null)]; });
  const orders = (l) => (l.length < 2 ? [l] : l.flatMap((v, i) => (l.indexOf(v) < i ? [] : orders(l.filter((_, j) => j !== i)).map((q) => [v, ...q]))));
  const far = (p, q) => p.reduce((s, id, i) => s + (id ? q.reduce((n, o, j) => n + (o ? (ends[id].to[o] || 0) * Math.abs(i - j) : 0), 0) : 0), 0);
  let best = row; if (row[0].length <= 5) { let least = Infinity; for (const p of orders(row[0])) for (const q of orders(row[1])) { const k = far(p, q); if (k < least) { least = k; best = [p, q]; } } }
  rows.forEach((r, k) => { for (const id of r) if (!near(id)) { const i = best[k].lastIndexOf(null); if (i >= 0) best[k][i] = id; else best[k].push(id); } });
  const wide = Array.from({ length: Math.max(cols, ...best.map((r) => r.length)) }, (_, i) => Math.max(...best.map((r) => (r[i] ? span(r[i], 'T', 'B') + 6 + 2 * Math.min(8, Math.ceil(many(r[i]) / 2)) : 0))));
  const x = [], y = [12]; let end = 12; for (const w of wide) { x.push(end); end += w; }
  const tall = (r) => Math.max(6, ...r.map((id) => (id ? span(id, 'L', 'R') : 0)));
  y.push(y[0] + tall(best[0]) + 18);
  best.forEach((r, k) => r.forEach((id, i) => { if (id) autoPlace(group, id, [x[i], y[k]]); }));
  sota.setEditor?.(group, `scope_${group}_ide-le-kontur`, { size: [end + 4, y[1] + tall(best[1]) + 12] });
  return true;
}
function webColumn(group, carts, view) {
  const ids = Object.keys(carts).filter((id) => id !== 'main'), low = (id) => { const names = Object.entries(linkOf(carts[id])).filter(([, t]) => Array.isArray(t)).map(([n]) => n), down = sota.confs[clsOf(carts[id])]?.points?.B || []; return names.some((n) => down.some((x) => x.name === n)) ? 2 : +!!names.length; };
  if (ids.length < 2 || ids.length > 5 || Object.values(view || {}).some((v) => Array.isArray(v?.pos)) || ids.some((id) => Object.values(linkOf(carts[id])).some((t) => Array.isArray(t) && t[0] !== 'main'))) return;
  ids.sort((a, b) => low(a) - low(b)).forEach((id, i) => autoPlace(group, id, [10, 5 + 11 * i]));
  sota.setEditor?.(group, `scope_${group}_ide-le-kontur`, { size: [34, 5 + 11 * ids.length] });
}
const autoPlace = (group, id, pos) => { AUTO[group + '/' + id] = pos.join(','); sota.setEditor?.(group, id, { pos }); };
const FILL = {};
const SIDES = ['L', 'R', 'T', 'B'], plainDev = (group, type) => G[group]?.plat === 'esp8266' && DEV[type] && !['teleport', 'web', 'esp8266', 'hub'].includes(type) && sota.confs[type]?.points;
function ptsKept(group, i) {
  const own = i.vars?.points || i.args?.points, base = own && plainDev(group, i.type), out = {};
  if (!base) return null;
  let odd = false;
  for (const s of SIDES) for (const x of base[s] || []) {
    const o = own[s]?.find?.((y) => y?.name === x.name), was = x.visible !== false, now = o ? o.visible !== false : was;
    if (now !== was) odd = true;
    if (now) (out[s] ||= []).push(x.name);
  }
  return !odd ? null : Object.keys(out).length ? out : { L: [''] };
}
function ptsRead(group, type, had) {
  const base = plainDev(group, type);
  return base && Object.fromEntries(SIDES.map((s) => [s, (base[s] || []).filter((x) => (x.visible !== false) !== !!had[s]?.includes(x.name)).map((x) => ({ ...x, visible: !!had[s]?.includes(x.name) }))]).filter(([, l]) => l.length));
}
function viewOf(group) {
  const ed = sota.getEditor?.(group) || {}, ids = new Set(), lids = new Set(), nodes = {};
  const sized = new Set();
  for (const i of sota.list(group)) { ids.add(i.id); if (sota.confs[i.type]?.resize) sized.add(i.id); for (const n of Object.keys(i.links || {})) if (i.links[n]) lids.add(lidOf(i.id, n)); }
  const own = (id, v) => Array.isArray(v?.pos) && AUTO[group + '/' + id] !== v.pos.join(',');
  const arranged = Object.entries(ed).some(([id, v]) => ids.has(id) && own(id, v));
  for (const [id, v] of Object.entries(ed)) {
    if (!v || typeof v !== 'object') continue;
    const o = {}, frame = id.endsWith('-kontur');
    const filled = !frame && Array.isArray(v.pos) && FILL[group + '/' + id] === v.pos.join(',');
    if (Array.isArray(v.pos) && !filled && (frame || (ids.has(id) && (arranged || own(id, v))))) o.pos = [v.pos[0], v.pos[1]];
    if (Array.isArray(v.size) && (frame || sized.has(id))) o.size = [v.size[0], v.size[1]];
    if (v.bend && Object.keys(v.bend).length && lids.has(id)) o.bend = v.bend;
    if (typeof v.name === 'string' && v.name && v.name !== id && ids.has(id) && (G[group]?.plat === 'web' || (KIDS[id]?.plat === 'esp8266' && KIDS[id].parent === group))) o.name = v.name;
    if (typeof v.icon === 'string' && v.icon && ids.has(id)) o.icon = v.icon;
    if (Object.keys(o).length) nodes[id] = o;
  }
   for (const i of sota.list(group)) { const pts = ptsKept(group, i); if (pts) nodes[i.id] = { ...(nodes[i.id] || {}), pts }; }
  return nodes;
}
async function savedNames(group) {
  const g = G[group], num = {};
  let n = 1, cn = 1;
  for (const r of await post(group, [{ op: 'QUERY', sel: 0, values: [] }])) {
    if (r.op === 'CLASS') num[n] = cn;
    if (r.op === 'CLASS' || r.op === 'WIRE') { n++; cn++; } else if (r.op === 'UNMAKE') n++;
  }
  return (id) => { const N = g.ids[id], t = typeOf(group, id); return !N || t === 'web' || t === 'esp8266' ? id : t + (num[N] ?? N); };
}
async function devView(group, keep = {}) {
  const g = G[group], live = viewOf(group), hid = hiddenOf(group), odd = hid !== (await systemGroups()).has(group);
  for (const i of sota.list(group)) if (i.type === 'teleport' && !tpPair(tpName(i) || i.id)) { const p = tpPts('', i), pts = Object.fromEntries(['L', 'R', 'T', 'B'].filter((s) => p[s].length).map((s) => [s, p[s]])); if (Object.keys(pts).length) live[i.id] = { ...(live[i.id] || {}), pts }; }
  const P = own(group), named = ['L', 'R', 'T', 'B'].filter((s) => P[s].length);
  const ico = groupIcon(group);
  if (!Object.keys(live).length && !named.length && !odd && !ico) return '{}';
  const saved = keep.saved = await savedNames(group);
  const lids = {};
  for (const i of sota.list(group)) for (const ln of Object.keys(i.links || {})) lids[lidOf(i.id, ln)] = lidOf(saved(i.id), ln);
  const mv = { ...(named.length ? { points: Object.fromEntries(named.map((s) => [s, P[s]])) } : {}), ...(odd ? { hide: hid } : {}), ...(ico ? { icon: ico } : {}) };
  const names = Object.keys(mv).length ? { main: mv } : {};
  const pack = (bends) => JSON.stringify({ ...names, ...Object.fromEntries(Object.entries(live).map(([k, v]) => [lids[k] || saved(k), bends ? v : { ...v, bend: undefined }]).filter(([, v]) => Object.values(v).some((x) => x !== undefined))) });
  const fits = (t) => new TextEncoder().encode(t).length <= VIEW_MAX;
  let text = pack(true);
  if (!fits(text)) { text = pack(false); note(`розкладка «${group}» не вміщується: перегини дротів не збережено`, true); }
  if (!fits(text)) { note(`розкладка «${group}» не вміщується у сховище пристрою: положення вузлів не збережено`, true); return null; }
  return text;
}
async function saveDev(group, always) {
   if (KIDS[group]?.mono?.edit) return monoSave(group);
  if (ADDR[group] === PICK) return true;
  const g = G[group], keep = {}, view = await devView(group, keep), dev = ADDR[group] || '', tl = toolsIn(group) ? toolsText(group, keep.saved || await savedNames(group)) : '';
  if (view === null && tl !== (g.tools || '') && g.tools !== '?') note(`відладочні вузли «${group}» теж не збережено: вони лежать поруч із розкладкою`, true);
  if (view !== null && (view !== g.view || tl !== (g.tools || '') || g.old)) {
     await spFresh(dev);
     const sp = await spLoad(ADDR[group]);
     const L = sp[farKey(group)]?.editor;
    if (L) {
      const mine = { nodes: JSON.parse(view), tools: parsed(tl) }, all = merge3({ nodes: parsed(g.view), tools: parsed(g.tools) }, mine, { nodes: L.nodes || {}, tools: L.tools || {} }), t = Object.values(all.tools || {}).some((x) => Object.keys(x || {}).length);
      if (!Object.keys(all.nodes || {}).length && !t) delete sp[farKey(group)]; else sp[farKey(group)] = { editor: { nodes: all.nodes || {}, ...(t ? { tools: all.tools } : {}) } };
      if (!eqv(all, mine) && !dev) NEWS.add(group);
    } else  if (view === '{}' && !tl) delete sp[farKey(group)]; else sp[farKey(group)] = { editor: { nodes: JSON.parse(view), ...(tl ? { tools: JSON.parse(tl) } : {}) } };
     if (!dev) TOLD.add(group);
     SPDIRTY.add(dev);
  }
  if (!always && !g.dirty) { if (view !== null) { g.view = view; g.tools = tl; } return true; }
  if (ADDR[group]) { if (!(await remoteFsCall(ADDR[group], 0, farKey(group)))) return false; }
  else { const fired = await uplink(IDE, 'save', { name: group }); if (!fired || !fired.includes('done')) return false; }
  wrote++;
  g.dirty = false;
  if (view !== null) { g.view = view; g.tools = tl; }
  return true;
}
async function spSave() {
  const bad = [];
  for (const dev of [...SPDIRTY]) {
    const sp = await spLoad(dev || null), text = SP.pack(sp);
    if (text.length > SP_MAX) { bad.push(`${spName()}${dev ? ' на ' + dev : ''}: більше ${SP_MAX} Б`); continue; }
    const put = async (data) => (dev ? remoteFsCall(dev, 0, spName(), data) : !!(await uplink(IDE, 'save', { name: spName(), data: old4(data) }))?.includes('done'));
    let ok = await put(text);
    if (!ok && text.length) { const old = JSON.stringify(sp); ok = new TextEncoder().encode(old).length <= SP_MAX && await put(old); }
    if (!ok) { bad.push(`${spName()}${dev ? ' на ' + dev : ''}`); continue; }
    wrote++;
    SPDIRTY.delete(dev);
     if (!dev) tell();
     for (const [name, g] of Object.entries(G)) {
      if (g.plat !== 'esp8266' || !g.old || (ADDR[name] || '') !== dev) continue;
      const done = dev ? await remoteFsCall(dev, 0, farKey(name), '{}') : !!(await uplink(IDE, 'save', { name, data: '{}' }))?.includes('done');
      if (done) g.old = false;
    }
  }
  return bad;
}

const snapOf = (group) => JSON.stringify([ unseat(group,  sota.serialize(group) || {} ) , viewOf(group)]);

function unseat(group, carts) {
  const was = JSON.parse(G[group]?.base || '[{}]')[0];
  for (const [id, c] of Object.entries(carts)) if (/-lehost$/.test(c?.main_id)) { carts[id] = { ...c, main_id: was[id]?.main_id ?? null }; if (was[id] && !('main_id' in was[id])) delete carts[id].main_id; }
  return carts;
}
const IDLE = { insert() {}, update() {} };
async function webLater(carts) {
  const reg = await sota.loadRegistry?.().catch(() => null), out = new Set();
  for (const k of new Set(Object.entries(carts).filter(([id]) => id !== 'main').map(([, c]) => clsOf(c)))) {
    const e = !sota.root[k] && !__plc.journal.alien(k) && reg?.entities.find((x) => x.type === 'component' && x.name === k && (!x.platform || x.platform === 'web'));
    if (e && (sota.confs[k] ||= await __plc.confAt(`/${e.path.replace(/^\//, '')}`, __plc.ver || '').catch(() => null))) out.add(k);
  }
  return out;
}
async function webWake(group) {
  const late = G[group]?.late, all = late && sota.serialize(group);
  if (!all) return;
  delete G[group].late;
  const ids = Object.keys(all).filter((id) => late.has(clsOf(all[id])));
  await Promise.all([...late].map((k) => sota.resolve(k).catch(() => null)));
  for (const id of ids) await silent(group, { [id]: { ...mkNode(clsOf(all[id])), ...all[id] } });
}
async function loadWeb(group, fresh , got ) {
  let carts;
  toolsDrop(group);
  if (group === IDE && !ideSaved) { carts = JSON.parse(JSON.stringify((await builtin('web')).level.schema.ide)); delete carts.Sota; }
  else if (fresh) {
    const r = await __plc.api('/~/web/' + encodeURIComponent(group)).catch(() => null);
    if (r && r.ok) { carts = __plc.journal.unpack(new Uint8Array(await r.arrayBuffer())); fresh = false; }
    else carts = { main: { '@k': 'main', main_id: 'app-root', sota: ['web', 1], grid: { cols: [{ nat: 400 }, { nat: 400 }], rows: [{ nat: 300 }, { nat: 300 }], cells: {} },  ...(KIDS[group]?.sub ? { desk: false } : {}), ...(KIDS[group]?.view ? { desk: false, sub: KIDS[group].view } : {}),  ...(LINKNEW[group] || {}) } };
  }
   else if (got) carts = got;
   else {
    const r = await __plc.api('/~/web/' + encodeURIComponent(group));
    if (!r.ok) throw new Error(`групи web «${group}» немає (${r.status})`);
    carts = __plc.journal.unpack(new Uint8Array(await r.arrayBuffer()));
  }
  const g = G[group] = { plat: 'web', root: carts.main?.main_id ?? 'app-root' , now: fresh ? '' : JSON.stringify(canon(carts))  };
   if (KIDS[group] && SUBS[carts.main?.sub]?.page) KIDS[group].view = carts.main.sub;
  const view = carts.editor?.nodes, spt = carts.editor?.tools || SP.toolsIn(carts.editor?.lay);
  delete carts.editor;
  if (spt?.nodes && typeof spt.nodes === 'object') await Promise.all([...new Set(Object.values(spt.nodes).map((c) => c?.['@k']).filter((k) => typeof k === 'string' && isTool(k)))].map(toolHave));
   g.own = new Set(Object.keys(carts).filter((id) => isTool(clsOf(carts[id]))));
   const tools = toolsInto(carts, spt, Object.fromEntries(Object.keys(carts).map((id) => [id, id])), group);
  if (view && typeof view === 'object') for (const [id, v] of Object.entries(view)) if (v && typeof v === 'object') sota.setEditor?.(group, id, v);
   webColumn(group, carts, view);
  const sys = typeof carts.main?.hide !== 'boolean' && (await systemGroups()).has(group);
  await silent(group, { main: { ...carts.main, main_id: null, ...(sys ? { hide: true } : {}) } });
   const late = await webLater(carts);
   for (const [id, cart] of Object.entries(carts)) if (id !== 'main') {  const k = late.has(clsOf(cart)) && clsOf(cart); if (k) sota.root[k] = IDLE;  await silent(group, { [id]: cart });  if (k) delete sota.root[k];  }
   if (late.size) g.late = late;
   for (const id of tools) toolOn(group, id, carts[id]['@k'], true);
   g.sysHid = sys;
   g.form = await saveWeb(group, true);
   g.base = fresh && !KIDS[group]?.ghost ? '' : snapOf(group);
  if (!fresh) liveStart(group);
  return g;
}

const LIVE_WEB = {};
const noTools = (group, c) => {
  for (const [id, x] of Object.entries(c)) {
    if (toolAt(group, id) || (x && typeof x['@k'] === 'string' && isTool(x['@k'])  && !G[group]?.own?.has(id) )) { delete c[id]; continue; }
    const l = x && x['@l'];
    if (l && typeof l === 'object' && Object.values(l).some((t) => Array.isArray(t) && toolAt(group, t[0]))) x['@l'] = Object.fromEntries(Object.entries(l).filter(([, t]) => !(Array.isArray(t) && toolAt(group, t[0]))));
  }
  return c;
};
const webSnap = (group) => { const c = noTools(group, sota.serialize(group) || {}); for (const [id, x] of Object.entries(c)) { if (x && x['@k'] === 'web') delete c[id];  else c[id] = subNode(x);  } delete c.editor; return c; };
const NOLIVE = {};
function liveStart(group) { delete NOLIVE[group]; try { LIVE_WEB[group] = sota.journal.session(webSnap(group)); } catch (e) { LIVE_WEB[group] = null; } }
function liveOut(group, id, cart) {
  const at = LIVE_WEB[group];
  if (!at || id === 'editor' || !cart || cart['@k'] === 'web') return;
  if (cart['@l'] && typeof cart['@l'] === 'object' && Object.values(cart['@l']).some((t) => Array.isArray(t) && toolAt(group, t[0]))) {
    cart = { ...cart, '@l': Object.fromEntries(Object.entries(cart['@l']).map(([n, t]) => [n, Array.isArray(t) && toolAt(group, t[0]) ? null : t])) };
  }
  try {
    const next = at.n, recs = sota.journal.delta(at, webSnap(group), id, cart);
    if (recs === null) LIVE_WEB[group] = null;
    else if (recs.length) void __plc.wire('/~/web/' + encodeURIComponent(group), sota.journal.packet(group, String(next), recs));
  } catch (e) { LIVE_WEB[group] = null; }
}

async function saveWeb(group , only ) {
  const carts = noTools(group,  unseat(group,  sota.serialize(group) || {} ) ), tl = toolsIn(group) ? toolsOf(group) : null;
  if (carts.main) carts.main.main_id = G[group].root;
  for (const [id, c] of Object.entries(carts)) {
    if (c && c['@k'] === 'web') delete carts[id];
     else if (c && SUBS[c['@k']]) { carts[id] = subNode(c); delete carts[id]['@f']; }
    else if (c && c['@f'] === 'insert') delete c['@f'];
  }
  const view = viewOf(group);
  if (Object.keys(view).length || tl) carts.editor = { nodes: view, ...(tl ? { lay: SP.toolsOut(tl) } : {}) };
   if (only) return webForm(group, carts);
  const g = G[group], mine = webForm(group, carts), dev = g.now && g.form && mine && await webNow(group);
  let mixed = false;
  if (dev && dev.text !== g.now) { const all = merge3(g.form, mine, dev.carts); mixed = !eqv(all, mine); for (const k in carts) delete carts[k]; Object.assign(carts, all); }
   let data;
  try { data = __plc.journal.pack(group, carts); } catch (e) { data = JSON.stringify(carts); note(`сторінку «${group}» збережено знімком, не журналом: ${e.message || e}`); }
  data = old4(data);
  const fired = await uplink(IDE, 'put', { name: group, data });
  const r = { ok: !!fired && fired.includes('done') };
   if (r.ok) { g.form = mine; g.now = mixed ? '-' : JSON.stringify(canon(webForm(group, carts) || JSON.parse(data))); if (mixed) NEWS.add(group); TOLD.add(group); tell(); }
   if (r.ok) { liveStart(group); void __plc.wire('/~/web/' + encodeURIComponent(group), sota.journal.packet(group, '0', [])); }
  note(r.ok ? `сторінку «${group}» збережено на пристрої` : `сторінку «${group}» зберегти не вдалось: немає місця у сховищі груп web або немає прав`, !r.ok);
  return r.ok;
}

const AUTO_MS = 10000;
let autoT = 0, autoPending = false, autoRun = null, userAt = 0, aiAt = 0, wrote = 0;
for (const ev of ['pointerdown', 'keydown', 'input', 'change']) globalThis.addEventListener?.(ev, () => { userAt = Date.now(); }, true);
const byPerson = () => Date.now() - userAt < 3000 || Date.now() - aiAt < 3000;
function autoMark() { if (!byPerson()) return; autoPending = true; clearTimeout(autoT); autoT = setTimeout(() => void autoFlush(), AUTO_MS); }
async function autoFlush() {
  clearTimeout(autoT); autoT = 0;
  while (autoRun) await autoRun;
  if (!autoPending) return;
  autoPending = false;
  autoRun = saveAll(true).finally(() => { autoRun = null; });
  return autoRun;
}
const NEWS = new Set(), TOLD = new Set(), newsAt = () => '/~/web/' + encodeURIComponent(spName());
let newsT = 0;
function tell() { for (const x of TOLD) void __plc.wire(newsAt(), sota.journal.packet(x, '0', [])); TOLD.clear(); if (NEWS.size) newsSoon(); }
function newsHear(b) { for (const x of b.length ? unpack(b) : []) if (x.op === 'main' && x.group) NEWS.add(x.group); if (NEWS.size) newsSoon(); }
function newsSoon() { clearTimeout(newsT); newsT = setTimeout(() => void newsTake(), 350); }
async function newsTake() {
  while (autoRun) await autoRun;
  autoRun = (async () => {
    if (autoPending) { autoPending = false; clearTimeout(autoT); autoT = 0; await saveAll(true); }
    const names = [...NEWS];
    NEWS.clear();
    chain = chain.then(() => newsApply(names)).catch((e) => note(String(e.message || e), true));
    await chain;
  })().finally(() => { autoRun = null; });
}
async function newsApply(names) {
  const up = new Set(), said = [];
  for (const x of names) {
    const g = G[x], k = KIDS[x], was = JSON.stringify(cpts(x));
    if (!g || ADDR[x] || g.remote || k?.mono || RIGHT[x] === 'none') continue;
    if (g.plat === 'web') {
      const dev = await webNow(x), seen = shown()?.group === x;
      if (!dev || dev.text === g.now || !k) continue;
      RELOAD.add(x);
      try { await sota.unload(x); delete G[x]; k.fresh = false; await ensure1(x, dev.carts); } finally { RELOAD.delete(x); }
      delete HIST[x];
      if (G[k.parent]) await mirror(k.parent, x);
      if (seen && shown()?.group === x) await enter(x, true);
      said.push(`сторінка «${x}» оновилась`);
    } else {
      await spFresh('');
      const L = (await spLoad(null))[x]?.editor;
      if (eqv(L?.nodes || {}, parsed(g.view)) && eqv(L?.tools || {}, parsed(g.tools))) continue;
      await reloadGroup(x, true);
      said.push(`група «${x}» оновилась`);
    }
    if (k && G[k.parent]?.plat === 'esp8266' && JSON.stringify(cpts(x)) !== was) up.add(k.parent);
  }
  for (const x of up) await reloadGroup(x);
  if (!said.length) return;
  restyle();
  void applyLevel();
  note(`зміни з іншого місця: ${said.join('; ')}`);
}
 globalThis.addEventListener?.('visibilitychange', () => { if (globalThis.document?.visibilityState === 'hidden') void autoFlush(); });
globalThis.addEventListener?.('pagehide', () => void autoFlush());
__plc.onClose?.(() => autoFlush());
globalThis.addEventListener?.('beforeunload', (e) => {
  if (!autoPending && !autoRun) return;
  void autoFlush();
  e.preventDefault(); e.returnValue = '';
});
const WATCHED = new Set(), RELOAD = new Set();
const CAPTION = { click: 'text', label: 'text', lamp: 'text', input: 'hint' };
function autoCaption(group, id, cart) {
  const k = CAPTION[cart?.['@k']];
  if (!k || cart[k] !== undefined) return;
  setTimeout(() => {
    const i = sota.list(group).find((x) => x.id === id);
    if (!i || String(({ ...i.vars, ...i.args })[k] ?? '').trim()) return;
    const base = i.type.charAt(0).toUpperCase() + i.type.slice(1), used = new Set(sota.list(group).map((x) => String(({ ...x.vars, ...x.args })[CAPTION[x.type]] ?? '')));
    let name = String(sota.getEditor?.(group, id)?.name || '').trim();
    for (let n = 1; !name; n++) if (!used.has(`${base} ${n}`)) name = `${base} ${n}`;
    void sota.dna({ [group]: { [id]: { '@c': 'u', [k]: name } } });
  }, 150);
}
const tpName = (i) => String(({ ...i.vars, ...i.args }).name || '').trim();
function autoTeleport(group, id, cart) {
  if (cart?.['@k'] !== 'teleport' || String(cart.name ?? '').trim()) return;
  setTimeout(() => {
    const me = sota.list(group).find((x) => x.id === id);
    if (!me || tpName(me)) return;
    const used = new Set();
    for (const g of Object.keys(G)) for (const i of sota.list(g) || []) if (i.type === 'teleport' && i !== me) used.add(tpName(i) || i.id);
    let n = 1;
    while (used.has('tp' + n)) n++;
    void sota.dna({ [group]: { [id]: { '@c': 'u', name: 'tp' + n } } });
  }, 150);
}
const TOOLCAT = {}, TOOLS = {}, TOOLKEEP = {};
const isTool = (type) => (TOOLCAT[type] ??= (() => { try { return JSON.parse(__VF[type + '/edit.json'] || '{}').category === 'Debug'; } catch (e) { return false; } })());
const toolAt = (group, id) => !!TOOLS[group + '/' + id];
const TOOLDOC = {};
function toolDoc(type) {
  if (typeof TOOLDOC[type] === 'boolean') return TOOLDOC[type];
  TOOLDOC[type] ||= __plc.confAt(`/index/${type}/`, __plc.ver || '').then((c) => !!c, () => false).then((ok) => {
    TOOLDOC[type] = ok;
    for (const g of Object.keys(G)) { const pal = sota.list(`scope_${g}_ide`).find((i) => i.type === 'palette'); if (pal?.state) pal.state.leveled = false; }
    void applyLevel();
  });
  return false;
}
async function toolHave(type) { toolDoc(type); if (typeof TOOLDOC[type] !== 'boolean') await TOOLDOC[type]; return TOOLDOC[type] === true; }
function webCarried(c) {
  const kit = BOARD?.kit?.web ? new Set(BOARD.kit.web) : null;
  return !c.extra || !kit || kit.has(c.type) || Object.keys(G).some((w) => G[w].plat === 'web' && sota.list(w).some((i) => i.type === c.type)) || toolDoc(c.type);
}
const TOOLLOST = {};
const toolsIn = (group) => Object.values(TOOLS).some((x) => x.group === group) || !!TOOLLOST[group];
const toolWhy = () => (DBG === 'on' ? 'редактор зараз не слухає обмін цієї групи' : DBG === 'none' ? 'ядро пристрою зібране без відладчика' : 'відладчик пристрою вимкнено: увімкніть його в налаштуваннях головної групи');
function toolShow(group, id, name, run) {
  if (BUS.group !== group) return;
  busAct(id);
  hot(portEl(id, name));
  if (run) busRun(document.getElementById(lidOf(id, name)));
}
function toolFail(group, id, why, quiet) {
  if (!quiet) note(`«${id}»: ${why}`, true);
  sota.pub(`${group}.${id}.fail`, { why });
}
function toolFire(group, id, ev, data) {
  const g = G[group], t = node(group, id)?.links?.[ev], x = TOOLS[group + '/' + id];
  if (!g || !x || roStop(group)) return;
  if (sota.confs[x.type]?.doc) return noteDo(x.type, 'fire', group, id, ev, data);
  toolShow(group, id, ev, Array.isArray(t));
  if (!Array.isArray(t)) {
    if (Object.values(node(group, id)?.links || {}).some(Array.isArray)) return;
    const again = Date.now() - (x.nowire || 0) <= 300;
    x.nowire = Date.now();
    return toolFail(group, id, `дріт не підʼєднано — подію «${ev}» нікому передати`, again);
  }
  const [tid, fn] = t, value = data && typeof data === 'object' ? data.value : undefined;
  const done = (v) => { if ((sota.confs[x.type]?.points?.L || []).some((pt) => pt.name === 'done')) sota.pub(`${group}.${id}.done`, { event: ev, value: v }); };
  if (toolAt(group, tid)) { toolShow(group, tid, fn); return done(value); }
  if (g.plat === 'web') {
    const at = LIVE_WEB[group];
    if (tid === 'main') return toolFail(group, id, 'ціль — контур сторінки: викликати його звідси не можна');
    if (at === undefined) return done(value);
    if (!at) {
      if (!NOLIVE[group]) { NOLIVE[group] = true; note(`«${id}»: у відкриті вікна сторінки «${group}» виклик не йде, доки її не збережено`, true); }
      return done(value);
    }
    const lastW = value !== undefined && (sota.confs[x.type]?.latest || []).includes(ev);
    if (lastW && x.wait?.[ev]) { x.wait[ev].value = value; return; }
    const jobW = { value };
    if (lastW) (x.wait ||= {})[ev] = jobW;
    chain = chain.then(async () => {
      if (lastW) delete x.wait[ev];
      const now = LIVE_WEB[group], v = jobW.value;
      if (!now) return done(v);
      const pk = sota.journal.packet(group, String(now.n), [{ op: 'INVOKE', ref: 0, point: 0, pairs: [[2, tid], [3, fn], ...(v === undefined ? [] : [[0, devVal(v)]])] }]);
      const r = await __plc.wire('/~/web/' + encodeURIComponent(group), pk);
      if (r && r.ok) return done(v);
      toolFail(group, id, (r && r.reason ? `пристрій відмовив: ${REASON[r.reason] || r.reason}` : r && r.status ? `пристрій відмовив (код ${r.status})` : 'пристрій не відповів') + ' — у відкриті вікна сторінки виклик не пішов');
    }).catch((e) => toolFail(group, id, String(e.message || e)));
    return;
  }
  if (g.plat !== 'esp8266') return toolFail(group, id, 'у групі цієї платформи виклик із відладочного вузла не зроблено');
  const last = value !== undefined && (sota.confs[x.type]?.latest || []).includes(ev);
  if (last && x.wait?.[ev]) { x.wait[ev].value = value; return; }
  const job = { value };
  if (last) (x.wait ||= {})[ev] = job;
  chain = chain.then(async () => {
    if (last) delete x.wait[ev];
    const N = g.ids[tid], p = tid === 'main' ? -1 : ptIdx(group, tid, fn), v = job.value;
    if (!N || p < 0) return toolFail(group, id, tid === 'main' ? 'ціль — контур групи: викликати його звідси не можна' : !N ? `вузла «${tid}» на пристрої немає` : `точки «${fn}» у «${tid}» немає`);
    const f = (await post(group, [{ op: 'INVOKE', ref: N, point: p, pairs: v === undefined ? [] : [[0, devVal(v)]] }])).find((r) => r.op === 'FAIL');
    if (f) toolFail(group, id, `пристрій відмовив: ${REASON[f.reason] || f.reason}`); else done(v);
  }).catch((e) => toolFail(group, id, String(e.message || e)));
}
function toolFeed(group, id, name, value) {
  if (!name || !toolsIn(group)) return;
  const t = node(group, id)?.links?.[name];
  if (!Array.isArray(t) || !toolAt(group, t[0])) return;
  sota.pub(`${group}.${t[0]}.${t[1]}`, { value });
  toolShow(group, t[0], t[1]);
}
function toolBus(group, who, point, kind, value) {
  if (!point || !toolsIn(group)) return;
  for (const x of Object.values(TOOLS)) if (x.group === group && sota.confs[x.type]?.bus) sota.pub(`${group}.${x.id}.log`, { who, point, kind, value });
}
const toolSeed = (group) => setTimeout(() => { if (BUS.group === group) void busSeed(group); }, 0);
function toolsStale() {
  for (const x of Object.values(TOOLS)) if (x.group !== BUS.group) sota.pub(`${x.group}.${x.id}.stale`, { why: toolWhy() });
}
let LINK = 0;
globalThis.setInterval?.(() => {
  const g = BUS.group;
  if (__plc.live?.().up) { if (LINK === 2 && g && G[g]?.plat !== 'web') void busSeed(g); LINK = 1; return; }
  if (LINK !== 1 || !g) return;
  LINK = 2;
  for (const x of Object.values(TOOLS)) if (x.group === g) sota.pub(`${g}.${x.id}.stale`, { why: 'зв\'язок із пристроєм зник: дані старі' });
}, 1000);
function toolName(group, id) {
  const i = node(group, id), c = i && sota.confs[i.type];
  if (!c) return;
  const name = String((c.caption && argsOf(i)[c.caption]) ||  inLang(PNAME[i.type]) ||  c.label || i.type);
  if (sota.getEditor?.(group, id)?.name !== name) sota.setEditor(group, id, { name });
}
function toolOn(group, id, type, quiet) {
  const key = group + '/' + id, offs = [];
  if (TOOLS[key]) return;
  for (const pt of sota.conf(type)?.points?.R || []) { const topic = `${group}.${id}.${pt.name}`, h = (data) => toolFire(group, id, pt.name, data); sota.sub(topic, h); offs.push(() => sota.unsub(topic, h)); }
  TOOLS[key] = { group, id, type, off: () => offs.forEach((f) => f()) };
  toolName(group, id);
  if (!quiet && BUS.group !== group) sota.pub(`${group}.${id}.stale`, { why: toolWhy() });
  if (sota.conf(type)?.doc) toolFire(group, id, 'open');
}
function toolOff(group, id) { const key = group + '/' + id; TOOLS[key]?.off(); delete TOOLS[key]; }
function toolsDrop(group) { for (const x of Object.values(TOOLS)) if (x.group === group) toolOff(group, x.id); }
function toolCart(group, id, cart) {
  if (!cart || typeof cart !== 'object') return false;
  const type = TOOLS[group + '/' + id]?.type || (typeof cart['@k'] === 'string' && isTool(cart['@k']) ? cart['@k'] : '');
  if (!type) return false;
  if (cart['@c'] === 'd') toolOff(group, id); else if (cart['@c'] !== undefined) {  if (EN && !TOOLS[group + '/' + id]) autoWords(group, id, cart);  toolOn(group, id, type); toolName(group, id); }
  return true;
}
const NOTE = {};
const noteDo = (type, fn, ...a) => (NOTE[type] ||= import(`/index/${type}/ide.js${__plc.ver || ''}`).then((m) => m.attach({ G, KIDS, node, silent, autoMark, toolShow, snapOf, sota, picked })))
  .then((h) => h[fn](...a), () => { delete NOTE[type]; note(`немає документа /index/${type}/ide.js`, true); });
function toolsOf(group, rename = (id) => id) {
  const nodes = {}, wires = [];
  for (const i of sota.list(group)) {
    const links = Object.entries(i.links || {}).filter(([, t]) => Array.isArray(t));
    if (!toolAt(group, i.id)) { for (const [n, t] of links) if (toolAt(group, t[0])) wires.push([rename(i.id), n, t[0], t[1]]); continue; }
    const cart = { '@k': i.type }, def = sota.confs[i.type]?.option || {};
    for (const [k, v] of Object.entries(i.vars || {})) if (k !== 'main_id' && k[0] !== '@' && k[0] !== '_' && v !== undefined && JSON.stringify(v) !== JSON.stringify(def[k])) cart[k] = v;
    if (links.length) cart['@l'] = Object.fromEntries(links.map(([n, t]) => [n, [toolAt(group, t[0]) ? t[0] : rename(t[0]), t[1]]]));
    nodes[i.id] = cart;
  }
  const lost = TOOLLOST[group];
  if (lost) {
    for (const [id, c] of Object.entries(lost.nodes)) nodes[id] ??= c;
    for (const [src, n, to] of lost.links) if (nodes[src] && !lost.nodes[src]) (nodes[src]['@l'] ||= {})[n] ??= to;
    for (const [src, n, id, fn] of lost.wires) if (node(group, src)) wires.push([rename(src), n, id, fn]);
  }
  return Object.keys(nodes).length ? { nodes, ...(wires.length ? { wires } : {}) } : null;
}
const toolsText = (group, rename) => { const o = toolsIn(group) ? toolsOf(group, rename) : null; return o ? JSON.stringify(o) : ''; };
function toolsInto(carts, spt, back, group) {
  const made = [], lost = { nodes: {}, links: [], wires: [] };
  delete TOOLLOST[group];
  if (!spt || typeof spt !== 'object' || !spt.nodes || typeof spt.nodes !== 'object') return made;
  const at = (k) => (Object.hasOwn(spt.nodes, k) ? k : back[k]);
  const fine = (c) => !!c && typeof c === 'object' && typeof c['@k'] === 'string' && isTool(c['@k']);
  for (const [id, c] of Object.entries(spt.nodes)) if (!carts[id] && fine(c) && TOOLDOC[c['@k']] !== true) lost.nodes[id] = c;
  for (const [id, c] of Object.entries(spt.nodes)) {
    if (carts[id] || !fine(c) || lost.nodes[id]) continue;
    const cart = { ...c, main_id: null, '@l': {} };
    for (const [n, t] of Object.entries(c['@l'] || {})) if (Array.isArray(t) && lost.nodes[t[0]]) lost.links.push([id, n, [t[0], t[1]]]); else if (Array.isArray(t) && at(t[0])) cart['@l'][n] = [at(t[0]), t[1], {}];
    carts[id] = cart; made.push(id);
  }
  for (const w of Array.isArray(spt.wires) ? spt.wires : []) {
    const src = Array.isArray(w) ? back[w[0]] : null;
    if (src && carts[src] && made.includes(w[2])) (carts[src]['@l'] ||= {})[w[1]] = [w[2], w[3], {}];
    else if (src && carts[src] && lost.nodes[w[2]]) lost.wires.push([src, w[1], w[2], w[3]]);
  }
  if (Object.keys(lost.nodes).length) {
    TOOLLOST[group] = lost;
    note(`відладочні вузли ${Object.keys(lost.nodes).map((id) => `«${id}»`).join(', ')} не показано: на цьому пристрої немає їхніх документів (у файлі проєкту вони лишаються)`, true);
  }
  return made;
}

const placed = (group, id, c) => !!c && 'main_id' in c && (Object.keys(c).length === 2 ? /-lehost$/.test(c.main_id) || JSON.parse(G[group]?.base || '[{}]')[0][id]?.main_id === c.main_id : !!clsOf(c) && /-lehost$/.test(c.main_id) && !!document.getElementById(c.main_id));
 function watch(group) {
  if (WATCHED.has(group)) return;
  WATCHED.add(group);
  sota.sub(group + '.@c', (env) => {
    if (RELOAD.has(group)) return;
    if (ro(group) && Object.entries(env || {}).some(([id, c]) => !roPass(group, id, c))) return void restyle();
    if (Object.entries(env || {}).some(([id, c]) => !muted.has(group + '/' + id) && !(c?.['@f'] && c['@c'] === undefined)  && !placed(group, id, c) )) autoMark();
    restyle();
    touch(group, Object.entries(env || {}).some(([id, c]) => !muted.has(group + '/' + id) && !(c?.['@f'] && c['@c'] === undefined)));
    for (const [id, cart] of Object.entries(env || {})) {
      if (cart && cart['@c'] === 'd' && id !== 'main' && id !== 'editor') {
        if (typeof sota.getEditor?.(group, id)?.icon === 'string') sota.setEditor(group, id, { icon: null });
        const dead = [];
        for (const i of sota.list(group)) for (const [ln, t] of Object.entries(i.links || {})) if (Array.isArray(t) && t[0] === id) { i.links[ln] = null; dead.push(i.id + '.' + ln); }
        if (dead.length && G[group]?.plat === 'esp8266') chain = chain.then(() => { for (const k of dead) delete G[group]?.wires?.[k]; });
      }
      if (muted.has(group + '/' + id)  || (G[group]?.plat === 'web' && !toolAt(group, id) && placed(group, id, cart)) ) continue;
      if (id !== 'main' && id !== 'editor' && toolCart(group, id, cart)) continue;
      if (G[group]?.plat === 'web') liveOut(group, id, cart);
      if (G[group]?.plat === 'web' && cart?.['@c'] === 'c') autoCaption(group, id, cart);
      if (cart?.['@c'] === 'c')  { if (EN) autoWords(group, id, cart);  autoTeleport(group, id, cart);  }
      resWatch(group, id, cart);
      svcWatch(group, id, cart);
      if (id === 'main' && cart && typeof cart === 'object') {
        if ('address' in cart && KIDS[group]?.plat === 'esp8266') void setDevice(group, cart.address);
        if ('period' in cart && KIDS[group]?.plat === 'esp8266') setPeriod(group, cart.period);
        if (!HOME && KIDS[group]?.plat === 'esp8266' && Object.keys(cart).some((k) => /^g(mem|limit|p\d+)$/.test(k))) setRights(group);
        if (group === ROOT && 'devname' in cart) setNet(cart);
        if (group === ROOT && 'kdebug' in cart) setDebug(cart.kdebug === true || cart.kdebug === 'true');
        if (group === ROOT) linkEdit(cart);
        if (KIDS[group]) void toNode(group, cart);
        if (G[group]?.plat === 'esp8266') { out(group, 'main', cart); if (settingsOf(cart).points) rewire(group, 'main'); }
      } else if (id !== 'editor') out(group, id, cart);
      else for (const [nid, v] of Object.entries(cart?.nodes || {})) {
        if (KIDS[nid]?.plat !== 'web' || KIDS[nid].parent !== group || typeof v?.name !== 'string') continue;
        const now = v.name === nid ? '' : v.name.trim();
        void (async () => {
          if (!G[nid]) await ensure(nid).catch(() => {});
          const main = sota.list(nid).find((i) => i.id === 'main'), was = ({ ...main?.vars, ...main?.args }).label || '';
          if (main && now !== was) { await sota.dna({ [nid]: { main: { '@c': 'u', label: now } } }); autoMark(); }
        })();
      }
    }
  });
}

const IDE = 'sotaide', safe = new URLSearchParams(location.search).has('safe');
let ideSaved = false, custom = null;
const tpls = {};
const EN = (() => { try { return localStorage.getItem('lang') === 'en'; } catch (e) { return false; } })(), [PNAME, PCAT, PTEXT] = __NAMES, inLang = (pair) => pair?.[EN ? 1 : 0];
sota.pal = { name: (c) => inLang(PNAME[c.type]) || c.label || c.type, cat: (n) => inLang(PCAT[n]) || n, key: (t) => Object.keys(PCAT).find((k) => PCAT[k].includes(t)) || t, text: (s) => (EN && PTEXT[s]) || s, all: (c) => (PNAME[c.type] || []).join(' ') };
const levelWords = (t) => { if (EN) for (const c of Object.values(t.level?.schema?.ide || {})) for (const k of ['text', 'title']) if (PTEXT[c?.[k]]) c[k] = PTEXT[c[k]]; return t; };
document.documentElement.lang = EN ? 'en' : 'uk';
const TR = (EN && await Promise.all(['page', 'sotaide'].map((x) => import(`/${x}/words.js${__plc.ver || ''}`).catch(() => null))).then(([a, b]) => a?.words(b?.MORE))) || ((s) => s);
const autoWords = (group, id, cart) => setTimeout(() => {
  const i = node(group, id), put = {}, base = i && { ...sota.confs[i.type]?.option, ...Object.fromEntries(Object.entries(__EDIT[i.type] || {}).map(([k, f]) => [k, f?.default])) };
  for (const [k, v] of Object.entries(base || {})) if (typeof v === 'string' && cart[k] === undefined && TR(v) !== v) put[k] = TR(v);
  if (Object.keys(put).length) void svcPut({ g: group, id }, put);
}, 150);
const builtin = async (plat) => (tpls[plat] ||= await (async () => {
  const t = await (await fetch(`/~ide/${plat}/editor.json`)).json();
   levelWords(t);
  return t;
})());
const cubesGet = sota.loadRegistry?.().then((r) => (r?.cubes ? import(r.cubes + (__plc.ver || '')) : null)).catch(() => null);
async function cubesRun() {
  const all = Object.entries((await cubesGet)?.default || {}).filter(([n]) => !sota.root?.[n] && !WEBC?.has(n));
  for (const [n] of all) sota.confs[n] ||= await __plc.confAt(`/index/${n}/`, __plc.ver || '').catch(() => null);
  for (const [n, c] of all) {
    if (c.css) document.head.appendChild(Object.assign(document.createElement('style'), { textContent: c.css })).dataset.cube = n;
    await c.run().catch((e) => console.error(n, e));
  }
}
const SUBS = {};
const VIEWNEW = {};
const viewBad = (group, type) => { const v = SUBS[KIDS[group]?.view]; return !!v?.kit && typeof type === 'string' && !v.kit.includes(type); };
const viewNo = (group, type) => `${SUBS[KIDS[group].view].refuse || 'такого кубика тут немає'} («${type}»)`;
document.addEventListener?.('drop', (e) => {
  const g = shown()?.group, type = e.dataTransfer?.getData('application/x-sota-widget') || '';
  if (type && viewBad(g, type)) { e.stopPropagation(); e.preventDefault(); note(viewNo(g, type), true); }
}, true);
const ownSlots = (type) => __TABLE.find((c) => c.name === type && c.platform === 'web')?.slots || [];
const webYes = (v) => (typeof v !== 'string' ? v : /^(true|on|1)$/i.test(v.trim()) ? true : /^(false|off|0|)$/i.test(v.trim()) ? false : v);
const webSlots = (type) => Object.values(sota.CLASSES || {}).find((c) => c.name === type)?.slots || [];
const subPoints = (type) => { const c = sota.conf?.(type)?.points || {}; return Object.fromEntries(Object.entries(c).map(([side, l]) => [side, (l || []).filter((x) => x?.name && x.name !== 'insert' && x.name !== 'update')])); };
const subNode = (c) => (c && SUBS[c['@k']] ? Object.fromEntries(Object.entries(c).filter(([k]) => k[0] === '@' || k === 'main_id' || k === 'points' || ownSlots(c['@k']).includes(k))) : c);
async function subsLoad() {
  const reg = await sota.loadRegistry?.().catch(() => null);
  for (const e of reg?.entities || []) {
    if (!e.sub || SUBS[e.name]) continue;
    if (e.shop) { if (!WEBC) await plugsNow().catch(() => null); if (!WEBC?.has(e.name)) continue; }
    try {
      const m = await import(`/index/${e.name}/sub.js${__plc.ver || ''}`), sub = await m.sub({ sota, vf: __VF, note, journal: __plc.journal, ver: __plc.ver || '', relevel: () => {
        delete tpls[e.name];
        for (const g of Object.keys(G)) { const pal = sota.list(`scope_${g}_ide`).find((i) => i.type === 'palette'); if (pal?.state) pal.state.leveled = false; }
        void applyLevel(); } }), base = await builtin(e.sub);
      if (sub.tile && sub.needs) __EDITNEEDS[sub.tile.type] = sub.needs;
      if (sub.tile && !base.components.some((c) => c.type === sub.tile.type)) { base.components.push(sub.tile); __VF[`${e.sub}/editor.json`] = JSON.stringify(base); }
      __VF[`${e.name}/editor.json`] = JSON.stringify(sub.level(e.sub === 'web' ? base : await builtin('web')));
      SUBS[e.name] = sub;
    } catch (err) {   }
  }
}
window.__sotaLevelTpl = async (group) => {
  roSaid.delete(group); roBody(group);
  const plat =  KIDS[group]?.sub || KIDS[group]?.view ||  G[group]?.plat || 'web', t = await builtin(plat);
  if (plat !== 'web' || safe || !ideSaved) return t;
  return (custom ||= await __plc.api('/~/web/' + IDE).then((r) => (r.ok ? r.arrayBuffer().then((x) => __plc.journal.unpack(new Uint8Array(x))) : null)).then((ide) => { if (ide) delete ide.editor; return ide && ide.main ? { ...t, level: { schema: { ide } } } : t; }).catch(() => t));
};

const old4 = (d) => (d instanceof Uint8Array && Raw4 && !(d instanceof Raw4) ? Raw4.from(d) : d);
async function uplink(app, name, vars = {}, data) {
  const P = cpts(app), k = P.R.indexOf(name);
  if (k < 0) { note(`у контурі «${app}» немає точки ${name}`, true); return null; }
  const pairs = Object.entries(vars).map(([v, val]) => [1 + P.B.indexOf(v), val]).filter(([slot]) => slot > 0);
  if (data !== undefined) pairs.unshift([0, data]);
  const r = await device(`/${encodeURIComponent(app)}/`, { method: 'POST', body: pack('', [{ op: 'INVOKE', ref: 0, point: k, pairs }]) });
  uplink.status = r.status;
  if (!r.ok) { note(r.reason === 9 ? `вузла «${app}» в групі пристрою немає` : r.reason === 8 || r.status === 413 || r.status === 507 ? 'запит не вміщується в памʼять пристрою' : `пристрій відмовив: ${r.reason ? REASON[r.reason] || r.reason : r.status}`, true); return null; }
  const fired = [];
  fired.val = {};
  for (const x of unpack(new Uint8Array(await r.arrayBuffer()))) {
    if (x.op === 'FAIL') { failed([x]); return null; }
    if (x.op === 'CHANGE') { const s = Object.fromEntries(x.pairs), now = s[27] || 0; P.L.forEach((ev, j) => { if (now >> j & 1) { fired.push(ev); fired.val[ev] = s[28 + j]; } }); }
  }
  return fired;
}

async function saveWebs() {
  for (const [k, v] of Object.entries(KIDS)) if (v.fresh && !G[k]) await ensure(k).catch(() => {});
  for (const name of GONE) await uplink(IDE, 'drop', { name });
  GONE.clear();
  const failed = [];
   subRights();
  for (const [name, w] of Object.entries(G) .sort((a, b) => !!KIDS[a[0]]?.sub - !!KIDS[b[0]]?.sub) ) if (w.plat === 'web' && !w.remote && !RIGHT[name] && snapOf(name) !== w.base) {
    if (await saveWeb(name)) { wrote++; w.base = snapOf(name); if (KIDS[name]) KIDS[name].fresh = false; if (name === IDE) { ideSaved = true; custom = null; } }
     else if (KIDS[name]?.sub) { failed.push(name); await subRefused(name); }
    else { failed.push(name); await pageBits(name); }
  }
  return failed;
}
async function subRefused(name) {
  const k = KIDS[name];
  await pageBits(k.parent);
  if (!RIGHT[k.parent]) SUBNO.add(name);
  subRight(name);
  if (RIGHT[name] && !roSaid.has(name)) {
    roSaid.add(name);
    note(`немає прав правити план «${name}»: тепер він лише для перегляду; правку не збережено`, true);
    restyle(); roBody();
  }
}
async function pageBits(name) {
  const k = KIDS[name];
  if (!k || k.far || !k.parent) return;
  const recs = await post(k.parent, [{ op: 'QUERY', sel: 0, values: [] }]).catch(() => []);
  const r = recs.find((x) => x.op === 'CLASS' && DEV['#' + x.class]?.name === 'web' && x.pairs.some(([s, v]) => s === 0 && v === name));
  const b = r?.pairs.find(([s]) => s === 36)?.[1];
  if (typeof b !== 'number') return;
  k.bits = b;
  const was = RIGHT[name];
  if (!(b & 4)) RIGHT[name] = 'none'; else if (!(b & 2)) RIGHT[name] = 'view'; else delete RIGHT[name];
  if (RIGHT[name] && !was) {
    note(`немає прав правити сторінку «${name}»: тепер вона лише для перегляду; правку не збережено`, true);
    roSaid.add(name); restyle(); roBody();
  }
}

const saves = new Set();
function onSave(group) {
  if (saves.has(group)) return;
  saves.add(group);
  aiHook(group);
  sota.sub(`scope_${group}_ide.main.save`, () => void saveAll());
}
async function saveAll(quiet) {
   const w0 = wrote;
   try {
    if (!FS && !G.ide && !KIDS.ide) { note(`зберегти не вдалось: вузла «${IDE}» в групі пристрою немає — групу редактора знято`, true); return { ok: false, error: 'немає групи редактора' }; }
    if (!quiet) showNote('зберігаю…');
    const webBad = await saveWebs();
    await chain;
    const bad = [];
    const left = [];
    for (const name of [...GONE_DEV]) {
      const at = GONE_AT[name] || null, where = at ? ` «${at}»` : '';
      await GONE_TRY[name]; delete GONE_TRY[name];
      let why = '', live = GONE_LIVE.has(name);
      if (live) {
        why = await post(name, [{ op: 'UNMAKE', ref: 0 }], at).then((res) => (res.some((r) => r.op === 'FAIL') ? 'пристрій відмовив' : '')).catch((e) => String(e.message || e));
        if (!why) { GONE_LIVE.delete(name); live = false; }
      }
      if (!why) { if (at) why = await remoteFsCall(at, 1, name).then((ok) => (ok ? '' : 'пристрій відмовив')).catch((e) => String(e.message || e)); else await uplink(IDE, 'forget', { name }); }
      if (/немає в переліку/.test(why)) {
        note(`групу «${name}» лишено на пристрої${where}: його немає в переліку пристроїв`, true);
        GONE_LIVE.delete(name);
      } else if (why) {
        left.push(name);
        note(live ? `групу «${name}» не прибрано з пристрою${where} (${why}): вона там працює далі — збережіть ще раз, коли він буде на звʼязку`
          : `групу «${name}» знято з памʼяті пристрою${where}, а збережене не прибрано (${why}): після перезапуску вона повернеться — збережіть ще раз`, true);
        continue;
      }
      const sp = await spLoad(at);
      if (sp[name]) { delete sp[name]; SPDIRTY.add(at || ''); }
      delete GONE_AT[name];
      GONE_DEV.delete(name);
    }
    {
      const sp = await spLoad(null), want = Object.fromEntries(left.map((n) => [n, GONE_AT[n] || '']));
      if (JSON.stringify(sp['.gone'] || {}) !== JSON.stringify(want)) { if (left.length) sp['.gone'] = want; else delete sp['.gone']; SPDIRTY.add(''); }
    }
    const byAi = aiTake();
    for (const [name, w] of Object.entries(G)) if (w.plat === 'esp8266' && !RIGHT[name] && !(await saveDev(name, byAi.has(name)).catch(() => false))) bad.push(name);
    bad.push(...await spSave().catch((e) => [`${spName()}: ${e.message || e}`]));
    if (!bad.length) for (const t in NOTE) await noteDo(t, 'saved');
    if (LAST && !bad.length) { await post(LAST, [{ op: 'UNMAKE', ref: 0 }]).catch(() => {}); LAST = ''; FS = null; }
    if (bad.length || ((!quiet || wrote > w0) && !left.length && !webBad.length)) note(bad.length ? `не збережено: ${bad.join(', ')} — немає місця у сховищі груп або немає прав` : quiet ? 'збережено' : ro(shown()?.group) ? `проєкт збережено; група «${shown().group}» — лише для перегляду, її не змінено` : 'проєкт збережено на пристрої', bad.length > 0);
    return bad.length || webBad.length ? { ok: false, error: `не збережено: ${[...bad, ...webBad].join(', ')}` } : left.length ? { ok: false, error: `не прибрано з пристрою: ${left.join(', ')}` } : { ok: true };
   } catch (e) { note(`проєкт зберегти не вдалось: ${e.message || e}`, true); return { ok: false, error: String(e.message || e) }; }
}

const aiDev = async (fn) => { try { return await fn(); } catch (e) { if (!/fetch|network|мереж/i.test(String(e.message || e))) throw e; await new Promise((r) => setTimeout(r, 1000)); return fn(); } };
const AI_DOCS = {};
const aiDoc = (path, json) => (AI_DOCS[path] ||= __plc.api(path).then((r) => { if (!r.ok) throw new Error(`немає документа ${path} (${r.status})`); return json ? r.json() : r.text(); }).catch((e) => { delete AI_DOCS[path]; throw e; }));
const aiFrame = (group) => `scope_${group}_ide-le-kontur`;
function aiBody(group, id) {
  const e = sota.getEditor?.(group, id) || {}, t = typeOf(group, id), d = t && isTool(t) ? sota.conf(t)?.size : null;
  const ok = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isFinite(x) && x > 0);
  if (ok(e.size)) return e.size;
  if (ok(d)) return d;
  const pts = (t && (sota.confs?.[t] || sota.conf(t))?.points) || {}, n = (a, b) => Math.max(...[a, b].map((k) => (pts[k] || []).filter((x) => x.visible !== false).length));
  const grow = (k) => (k > 5 ? k + 1 - (k % 2) : 5);
  return [grow(n('T', 'B')), grow(n('L', 'R'))];
}
async function aiRepos() {
  if (!G.setup && !KIDS.setup) return [];
  let n = 0;
  for (const r of await aiDev(() => post('setup', [{ op: 'QUERY', sel: 0, values: [] }]))) {
    if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    if (r.op === 'CLASS' && r.class === DEV.loader.id) {
      const got = (await aiDev(() => post('setup', [{ op: 'QUERY', sel: 1, values: [{ ref: n }] }]))).find((x) => x.op === 'CHANGE');
      const v = got?.pairs?.find(([s]) => s === 4)?.[1];
      const q = rows(v);
      return (q || []).map((x) => String(x[0] ?? '').trim()).filter((x) => /^https?:\/\/\S+$/.test(x));
    }
  }
  return [];
}
const AI_NODE = [7, 8];
function aiPlace(group, fresh) {
  if (!fresh.length) return;
  const K = `scope_${group}_ide-le-kontur`, fr = sota.getEditor?.(group, K) || {}, [fx, fy] = Array.isArray(fr.pos) ? fr.pos : [0, 0];
  let [fw, fh] = Array.isArray(fr.size) ? fr.size : [80, 60];
  const [W, H] = AI_NODE, taken = [];
  const cell = (id) => { const [w, h] = aiBody(group, id); return [Math.max(W, w + 2), Math.max(H, h + 3)]; };
  for (const i of sota.list(group)) if (i.id !== 'main' && !fresh.includes(i.id)) { const p = sota.getEditor?.(group, i.id)?.pos; if (Array.isArray(p)) taken.push([p[0], p[1], ...cell(i.id)]); }
  const shown = sota.list(group).filter((i) => i.id !== 'main' && !fresh.includes(i.id) && !(KIDS[i.id]?.parent === group && G[i.id] && hiddenOf(i.id)));
  if (!shown.length) {
    const GAP = 8, cells = fresh.map(cell), row = cells.reduce((a, [w]) => a + w, 0) + (fresh.length - 1) * GAP, tall = Math.max(...cells.map(([, h]) => h));
    if (row + 8 > fw || tall + 8 > fh) { fw = Math.max(fw, row + 8); fh = Math.max(fh, tall + 8); sota.setEditor?.(group, K, { size: [fw, fh] }); }
    let x = fx + Math.max(4, Math.floor((fw - row) / 2));
    const y = fy + Math.max(4, Math.floor((fh - tall) / 2));
    fresh.forEach((id, k) => { const spot = [x, y]; autoPlace(group, id, spot); FILL[group + '/' + id] = spot.join(','); x += cells[k][0] + GAP; });
    return;
  }
  for (const id of fresh) {
    const [w, h] = cell(id), free = (x, y) => taken.every(([bx, by, bw, bh]) => x + w <= bx || bx + bw <= x || y + h <= by || by + bh <= y);
    let spot = null;
    if (w + 8 > fw) { fw = w + 8; sota.setEditor?.(group, K, { size: [fw, fh] }); }
    for (let y = fy + 4; !spot && y + h <= fy + fh - 2; y += 3) for (let x = fx + 4; x + w <= fx + fw - 2; x += 3) if (free(x, y)) { spot = [x, y]; break; }
    if (!spot) { spot = [fx + 4, fy + fh - 2]; fh += h + 2; sota.setEditor?.(group, K, { size: [fw, fh] }); }
    autoPlace(group, id, spot);
    FILL[group + '/' + id] = spot.join(',');
    taken.push([spot[0], spot[1], w, h]);
  }
}

const aiTake = () => new Set();
function aiHook(group) {
}

let ROOT = 'sota';
let HOME = '';
const KIDS = {};
const RIGHT = {};
const BITS = {};
let rightsMute = false;
let SPR = null;
const spRoot = () => (SPR ||= spOwn(ROOT));
const ownGroup = (group) => { const w = wire(group); return !HOME || group === HOME || w === HOME || (w.startsWith('f-' + HOME.slice(2) + '-') && /^\d+$/.test(w.slice(HOME.length + 1))); };
const SUBNO = new Set();
function subRight(id) {
  const k = KIDS[id];
  if (!k?.sub || (RIGHT[id] && !k.inh)) return;
  const r = SUBNO.has(id) ? 'view' : RIGHT[k.parent];
  if (r) { RIGHT[id] = r; k.inh = true; } else if (k.inh) { delete RIGHT[id]; k.inh = false; }
}
const subRights = () => { for (const id of Object.keys(KIDS)) subRight(id); };
const ro = (group) => !!group && ( subRight(group),  !!RIGHT[group]);
const roPass = (group, id, c) => muted.has(group + '/' + id) || (id === 'editor' && !!c?.['@f'] && c['@c'] === undefined)
  || (!!c && typeof c === 'object' && (toolAt(group, id) || (c['@c'] === 'c' && isTool(c['@k'])) || (c['@c'] === 'u' && Object.keys(c).every((k) => k === '@c' || k === 'main_id'))));
const roSaid = new Set();
let roAt = '';
function roStop(group) {
  if (!ro(group)) return false;
  window.__plcRoTries = (window.__plcRoTries || 0) + 1;
  const at = shown()?.group || '';
  if (at !== roAt) { roAt = at; roSaid.clear(); }
  if (!roSaid.has(group)) { roSaid.add(group); note(`група «${group}» — лише для перегляду: змінити в ній нічого не можна`, true); }
  return true;
}
const noRead = (group) => !!HOME && !ownGroup(group) && group !== ROOT && !ADDR[group] && KIDS[group]?.plat === 'esp8266' && !KNOWN.has(group);
const GONE = new Set();
let LAST = '';
const GONE_DEV = new Set();
const GONE_LIVE = new Set();
const GONE_TRY = {};
const LIVE = new Set();
const KNOWN = new Set();
root.web = root.esp8266 = { insert() {}, update() {} };
root.grid = { insert() {}, update() {} };
sota.confs.web = { type: 'web', platform: 'web', category: 'Platform', option: {}, points: { L: [], R: [], T: [], B: [] } };
sota.confs[OWNPLAT] = { type: OWNPLAT, platform: 'esp8266', category: 'Platform', option: {}, points: { L: [], R: [], T: [], B: [] } };
root[OWNPLAT] = root.esp8266;
sota.confs.esp8266 = { type: 'esp8266', platform: 'esp8266', category: 'Platform', option: {}, points: { L: [], R: [], T: [], B: [] } };
sota.confs.link = { type: 'link', platform: 'web', category: 'Desktop', option: {}, points: { L: [], R: [], T: [], B: [] } };

const settingsOf = (cart) => Object.fromEntries(Object.entries(cart).filter(([k]) => k[0] !== '@' && k !== 'main_id'));
const mainOf = (group) => sota.list(group).find((i) => i.id === 'main');

const APPICON = {};
const appIconOf = (id) => {
  if (G[id]) { const m = mainOf(id); return Promise.resolve(({ ...m?.vars, ...m?.args }).icon || __plc.appIcon?.(id) || ''); }
  return (APPICON[id] ||= __plc.api('/~/web/' + encodeURIComponent(id)).then(async (r) => (r.ok ? __plc.journal.unpack(new Uint8Array(await r.arrayBuffer())).main?.icon : '') || __plc.appIcon?.(id) || '').catch(() => ''));
};
const compIcon = (group, id) => {
  const t = typeOf(group, id);
  if (__EDIT[t]?.icon?.type !== 'icon') return null;
  const i = node(group, id), k = (i && ({ ...i.vars, ...i.args }).icon) || sota.getEditor?.(group)?.[id]?.icon;
  const svg = k && window.__sotaIcon?.(k);
  return svg ? Promise.resolve(svg) : null;
};
sota.nodeIcon = (group, id) => (missDraw(), KIDS[id]?.plat === 'web' && KIDS[id].parent === group ? appIconOf(id).then((k) => (k && window.__sotaIcon?.(k)) || window.__sotaTypeIcon?.( KIDS[id].sub || KIDS[id].view ||  'web')) : ((own) => (own ? Promise.resolve(own) : compIcon(group, id)))(ownIcon(group, id)));

async function mirror(parent, id, name) {
  if (name) sota.setEditor?.(parent, id, { name });
  const pts = mainOf(id)?.vars?.points;
  const has = sota.list(parent).some((i) => i.id === id), p = pts ? { points: JSON.parse(JSON.stringify(pts)) } : {};
  if (has && !pts) return;
  await silent(parent, { [id]: has ? { '@c': 'u', ...p } : { '@k':  KIDS[id]?.sub ||  KIDS[id]?.plat || 'web', main_id: null, ...p } });
}

async function toNode(group, cart) {
  const patch = settingsOf(cart), parent = KIDS[group].parent;
  if ('icon' in patch) delete APPICON[group];
  if (!Object.keys(patch).length || !sota.list(parent).some((i) => i.id === group)) return;
   const back = !!HIST[group]?.busy, was = patch.points && clone(node(parent, group)?.vars?.points), f = patch.points && follow(group, was, patch.points, back);
  if (f) await aside(parent, back, f.cut);
  await silent(parent, { [group]: { '@c': 'u', ...patch } });
  if (patch.points) rewire(parent, group);
   if (f) await aside(parent, back, f.tie);
  if (patch.points && back) await aside(parent, back, () => regrow(group, was, patch.points));
}

async function toMain(id, cart , back ) {
  const patch = settingsOf(cart);
   if (KIDS[id]?.sub) for (const k of ownSlots(KIDS[id].sub)) delete patch[k];
   if (KIDS[id]?.sub && patch.points) { const own = subPoints(KIDS[id].sub), cur = mainOf(id)?.vars?.points || {};
    patch.points = Object.fromEntries(Object.entries(patch.points).map(([side, l]) => [side, Array.isArray(l) ? l.filter((x) => !(own[side] || []).some((o) => o.name === x?.name) || (cur[side] || []).some((o) => o?.name === x?.name)) : l])); }
  if (!Object.keys(patch).length) return;
  await ensure(id);
   if (patch.points) {
    const was = clone(mainOf(id)?.vars?.points), f = follow(id, was, patch.points, back);
    return aside(id, back, async () => { if (f) await f.cut(); await sota.dna({ [id]: { main: mkSet(patch) } }); if (f) await f.tie(); if (back) await regrow(id, was, patch.points); });
  }
  await sota.dna({ [id]: { main: { '@c': 'u', ...patch } } });
}

const isBox = (group, id) => KIDS[id]?.parent === group, CALLER = ['user', 'role', 'ava'];
const rimOf = (group, id) => isBox(group, id) || id === 'main' && !!KIDS[group];
const namesIn = (pts) => new Set(SIDES.flatMap((s) => (pts?.[s] || []).map((x) => x?.name).filter(Boolean)));
function wiredAt(group, id) {
  const out = new Set();
  for (const i of sota.list(group)) for (const [ln, t] of Object.entries(i.links || {})) if (Array.isArray(t)) { if (i.id === id) out.add(ln); if (t[0] === id) out.add(t[1]); }
  return out;
}
const showWired = (p, wired) => (wired.size ? Object.fromEntries(Object.entries(p).map(([s, l]) => [s, Array.isArray(l) ? l.map((x) => (x.visible === false && wired.has(x.name) ? { ...x, visible: true } : x)) : l])) : p);
const pointWired = (group, id, name) => wiredAt(group, id).has(name) || (id === 'main' && KIDS[group] ? wiredAt(KIDS[group].parent, group).has(name) : isBox(group, id) && wiredAt(id, 'main').has(name));
const CUT = {};
function follow(id, was, now, back) {
  const had = namesIn(was), has = namesIn(now), gone = new Set([...had].filter((n) => !has.has(n))), ren = {}, cut = {}, tie = [], put = (g, src, ln, t) => { ((cut[g] ||= {})[src] ||= {})[ln] = t; };
  if (!gone.size) return null;
  for (const s of SIDES) { const a = was?.[s] || [], b = now?.[s] || []; if (a.length === b.length) a.forEach((x, k) => { if (gone.has(x?.name) && b[k]?.name && !had.has(b[k].name)) { ren[x.name] = b[k].name; gone.delete(x.name); } }); }
  const kept = {}, lost = {};
  for (const [g, at] of [[KIDS[id].parent, id], [id, 'main']]) for (const i of sota.list(g)) for (const [ln, t] of Object.entries(i.links || {})) {
    if (!Array.isArray(t)) continue;
    const ends = [i.id === at && ln, t[0] === at && t[1]].filter((n) => n && (gone.has(n) || ren[n]));
    if (!ends.length) continue;
    put(g, i.id, ln, null);
    const dead = ends.filter((n) => gone.has(n));
    for (const n of dead) { (kept[n] ||= []).push({ g, src: i.id, ln, t: clone(t), bend: clone(sota.getEditor?.(g, lidOf(i.id, ln))?.bend) }); lost[n] = (lost[n] || 0) + 1; }
    if (!dead.length) tie.push([g, i.id, i.id === at && ren[ln] || ln, t[0] === at && ren[t[1]] ? [t[0], ren[t[1]], ...t.slice(2)] : clone(t)]);
  }
  Object.assign(CUT[id] ||= {}, Object.fromEntries([...gone].map((n) => [n, kept[n] || []])));
  return {
    cut: async () => {
      for (const [g, m] of Object.entries(cut)) await sota.dna({ [g]: Object.fromEntries(Object.entries(m).map(([src, l]) => [src, mkLinks(l)])) });
      if (!back) for (const [n, k] of Object.entries(lost)) note(`точку «${n}» видалено з обох боків рамки, разом із нею знято дротів: ${k}`);
    },
    tie: async () => { for (const [g, src, ln, t] of tie) await sota.dna({ [g]: { [src]: mkLinks({ [ln]: t }) } }); },
  };
}
async function regrow(id, was, now) {
  const had = namesIn(was);
  for (const n of namesIn(now)) if (!had.has(n)) for (const { g, src, ln, t, bend } of CUT[id]?.[n] || []) {
    const from = node(g, src);
    if (!from || !node(g, t[0]) || Array.isArray(from.links?.[ln]) || wireBusy(g, src, ln, t)) continue;
    await sota.dna({ [g]: { [src]: mkLinks({ [ln]: t }) } });
    if (Object.keys(bend).length) sota.setEditor?.(g, lidOf(src, ln), { bend });
  }
}
async function aside(g, quiet, fn) {
  const h = quiet ? HIST[g] : null;
  if (!h || h.busy) return fn();
  settle(g, true);
  h.busy = true;
  try { await fn(); await chain; } finally { clearTimeout(h.t); h.busy = false; h.user = false; h.last = shot(g); }
}
const softNode = (group, id) => node(group, id)?.type === 'teleport';
function showPoint(group, id, side, name, vis) {
  const was = sota.getEditor?.(group, id)?.shown || {}, l = (was[side] || []).filter((x) => x !== name), k = group + '/editor', n = muted.get(k) || 0;
  muted.set(k, n + 1);
  try { sota.setEditor?.(group, id, { shown: { ...was, [side]: vis ? [...l, name] : l } }); } finally { if (n) muted.set(k, n); else muted.delete(k); }
}
const INNER = new Set(['insert', 'update', 'fail', 'done', 'stale', 'clear', 'log', 'pick', 'paste', 'offer']);
function barePts(group, id, p) {
  const tool = toolAt(group, id);
  if (!p || id === 'main' || !tool && !plainDev(group, node(group, id)?.type)) return p;
  return Object.fromEntries(Object.entries(p).map(([s, l]) => [s, !Array.isArray(l) || l.some((x) => x.visible !== false) ? l : l.map((x) => (tool && INNER.has(x.name) ? x : { ...x, soft: true }))]));
}
function wiredTop(group, id, p) {
  const slots = DEV[node(group, id)?.type]?.slots; if (!p || !slots) return p;
  const have = new Set((p.T || []).map((x) => x.name)), calls = new Set((p.L || []).map((x) => x.name)), add = [];
  for (const i of sota.list(group)) for (const t of Object.values(i.links || {})) if (Array.isArray(t) && t[0] === id && slots.includes(t[1]) && !have.has(t[1]) && !calls.has(t[1])) { have.add(t[1]); add.push(t[1]); }
  return add.length ? { ...p, T: [...(p.T || []), ...slots.filter((n) => add.includes(n)).map((name) => ({ name, type: 'var', visible: true }))] } : p;
}
function softPts(group, id, p) {
  const on = sota.getEditor?.(group, id)?.shown || {}, src = new Set(), dst = new Set();
  for (const i of sota.list(group)) for (const [ln, t] of Object.entries(i.links || {})) if (Array.isArray(t)) { if (i.id === id) src.add(ln); if (t[0] === id) dst.add(t[1]); }
  return Object.fromEntries(Object.entries(p || {}).map(([s, l]) => [s, l.map((x) => ((s === 'R' || s === 'B' ? src : dst).has(x.name) || on[s]?.includes(x.name) ? { ...x, visible: true } : x.visible === false ? x : { ...x, visible: false, soft: true }))]));
}
const pointsOf0 = sota.pointsOf;
sota.pointsOf = (group, id) => {
  { const h = node(group, id); if (h?.type === 'hub') return sota.hubPoints({ ...h.vars, ...h.args }); }
  if (G[group]?.plat === 'esp8266') {
    const n = node(group, id), pair = n?.type === 'teleport' ? tpPair(n.vars?.name || id) : null;
    if (pair) { const wg = Object.keys(G).find((g) => sota.list(g).includes(pair) || sota.list(g).some((i) => i.id === pair.id && i.type === 'teleport' && i.vars === pair.vars)); if (wg) {  const q = pointsOf0(wg, pair.id); if (q) return softPts(group, id, q);  return pointsOf0(wg, pair.id); } }
     if (n?.type === 'teleport') return softPts(group, id, pointsOf0(group, id));
  }
  const p = KIDS[id]?.parent === group && G[id] ? pointsOf0(id, 'main') : null;
   if (!p) { const q = barePts(group, id, wiredTop(group, id, pointsOf0(group, id))); return q && id === 'main' && KIDS[group] ? showWired(q, wiredAt(KIDS[group].parent, group)) : q; }
  if (!p) return pointsOf0(group, id);
  const linked = new Set();
  for (const i of sota.list(id)) for (const [ln, t] of Object.entries(i.links || {})) { if (i.id === 'main') linked.add(ln); else if (Array.isArray(t) && t[0] === 'main') linked.add(t[1]); }
  for (const side of Object.keys(p)) p[side] = p[side].map((x) => (linked.has(x.name) ? { ...x, visible: true } : x));
   { const out = wiredAt(group, id), page = KIDS[id].plat === 'web';
    for (const s of SIDES) if (p[s]) p[s] = p[s].filter((x) => !(page && s === 'T' && CALLER.includes(x.name) && !out.has(x.name))).map((x) => (out.has(x.name) ? { ...x, visible: true } : x.visible === false ? x : { ...x, soft: true })); }
   if (KIDS[id]?.sub) for (const [side, own] of Object.entries(subPoints(KIDS[id].sub))) { const have = new Set((p[side] || []).map((x) => x.name)); p[side] = [...own.filter((x) => !have.has(x.name)).map((x) => ({ ...x, visible: true })), ...(p[side] || [])]; }
  return p;
};

function platformOp(group, id, cart) {
  const cmd = cart['@c'], kid = KIDS[id]?.parent === group ? KIDS[id] : null;
  if (kid) {
    if (cmd !== 'd') { void toMain(id, cart).catch((e) => note(String(e.message || e), true)); return 'go'; }
    delete KIDS[id];
    DROPPED[id] = kid;
    if (kid.plat === 'esp8266') {
      if (G[id]) { void sota.unload(id); delete G[id]; }
      const self = id === FS?.group && !ADDR[id];
      const at = ADDR[id] || null;
      if (at && at === id) {
        for (const k of Object.keys(KIDS)) if (k.endsWith('@' + id)) { if (G[k]) { void sota.unload(k); delete G[k]; } delete KIDS[k]; delete ADDR[k]; }
        void post(id, [{ op: 'CHANGE', ref: 0, pairs: [[250, null]] }], at).catch(() => {});
        delete ADDR[id];
        return 'go';
      }
      if (at === PICK) { delete ADDR[id]; delete GONE_AT[id]; return 'go'; }
      if (self) { LAST = id; note(`групу «${id}» буде знято з пристрою при збереженні; у ній компонент, що зберігає проєкт, — далі цей редактор зберігати не зможе`); }
      else GONE_TRY[id] = post(id, [{ op: 'UNMAKE', ref: 0 }], at).then((res) => { if (res.some((r) => r.op === 'FAIL')) throw new Error('пристрій відмовив'); note(`групу «${id}» знято з памʼяті пристрою; зі збережених вона зникне при збереженні`); })
        .catch((e) => { GONE_LIVE.add(id); note(`групу «${id}» не знято з пристрою${at ? ` «${at}»` : ''} (${e.message || e}): вона там працює далі, збереження спробує ще раз`, true); });
      if (at) { GONE_AT[id] = at; delete ADDR[id]; } else delete GONE_AT[id];
      GONE_DEV.add(id);
      return 'go';
    }
    GONE.add(id);
    if (id === IDE) { ideSaved = false; custom = null; }
    if (G[id]) { void sota.unload(id); delete G[id]; }
    note(`сторінку «${id}» буде видалено з пристрою при збереженні`);
    return 'go';
  }
  const plat = cart['@k'];
  if (plat !== 'web' && plat !== 'esp8266'  && !SUBS[plat] ) return 'go';
  let res = 'go';
  const drop = (why) => { res = 'stop'; note(why, true); void silent(group, { [id]: { '@c': 'd' } }); };
  const mine = !!HOME && plat === 'esp8266' && id[0] !== 'f';
  if (((/^[a-z0-9_-]{1,23}$/.test(id) && (G[id] || KIDS[id])) || mine) && cmd === 'c' && !cart['@by']) {
    const base = mine ? HOME.replace('u', 'f') + '-' : id.replace(/\d+$/, '') || id;
    let k = 1, free = '';
    while (k < 99 && (G[free = base + k] || KIDS[free] || sota.list(group).some((i) => i.id === free))) k++;
    res = 'stop';
    const pos = sota.getEditor?.(group, id)?.pos;
    if (OWNNEW.delete(id)) OWNNEW.add(free);
     if (VIEWNEW[id]) { VIEWNEW[free] = VIEWNEW[id]; delete VIEWNEW[id]; }
    void silent(group, { [id]: { '@c': 'd' } }).then(() => sota.dna({ [group]: { [free]: { ...cart } } })).then(() => { const at = pos || sota.getEditor?.(group, id)?.pos; if (at) sota.setEditor?.(group, free, { pos: at }); })
      .catch((e) => note(String(e.message || e), true));
    if (!mine) note(`імʼя «${id}» у проєкті вже зайняте — вузол названо «${free}»`);
  }
  else if (!/^[a-z0-9_-]{1,23}$/.test(id) || G[id] || KIDS[id]) drop(`«${id}» — не годиться як назва (латиниця, цифри, до 23 знаків, без повторів)`);
  else {
    KIDS[id] =  SUBS[plat] ? { parent: group, plat: 'web', sub: plat, fresh: true } : VIEWNEW[id] ? { parent: group, plat, fresh: true, view: VIEWNEW[id] } :  { parent: group, plat, fresh: true };
     delete VIEWNEW[id];
    GONE.delete(id); GONE_DEV.delete(id); GONE_LIVE.delete(id); delete GONE_AT[id]; delete GONE_TRY[id]; if (LAST === id) LAST = '';
    const here = OWNNEW.delete(id);
    const pick = plat === 'esp8266' && (HOME ? true : !here && foreign() && !ADDR[group]);
    if (pick) ADDR[id] = PICK;
    else if (plat === 'esp8266') LIVE.add(id);
    sota.setEditor?.(group, id, { name: id });
    void ensure(id).then(() => { if (pick) restyle(); }).catch((e) => note(String(e.message || e), true));
    note( SUBS[plat] ? `«${id}» — ${SUBS[plat].tile?.label || plat}: подвійний клац — зайти всередину` : KIDS[id].view ? `«${id}» — ${SUBS[KIDS[id].view]?.tile?.label || KIDS[id].view}: подвійний клац — зайти всередину` :  plat === 'web' ? `нова сторінка «${id}»: подвійний клац — зайти в неї` : pick ? `група «${id}» — для плати esp8266: оберіть їй пристрій (налаштування вузла, поле «Пристрій»)` : `нова група пристрою «${id}»: подвійний клац — зайти в неї`);
  }
  return res;
}

const ENSURING = {};
function ensure(group) {
  if (G[group] && !ENSURING[group]) return Promise.resolve();
  return (ENSURING[group] ||= ensure1(group).finally(() => { delete ENSURING[group]; }));
}
async function ensure1(group , got ) {
  if (G[group]) return;
  const k = KIDS[group];
  if (!k) throw new Error(`групи «${group}» в проєкті немає`);
  if (k.plat === 'esp8266') { await loadGroup(group); if (!RIGHT[group] && (LIVE.has(group) || !KNOWN.has(group))) G[group].dirty = true; }
  else if (k.far) { G[group] = { plat: 'web', root: 'app-root', remote: k.far }; await silent(group, { main: { '@k': 'main', main_id: null, sota: ['web', 1] } }); G[group].base = snapOf(group); return; }
  else await loadWeb(group, k.fresh , got );
  watch(group);
  for (const [id, c] of Object.entries(KIDS)) {
    if (c.parent !== group) continue;
    const m = c.plat === 'web' && G[id] ? mainOf(id) : null;
    await mirror(group, id, ({ ...m?.vars, ...m?.args }).label || id);
  }
}

window.__sotaIsChild = (child, parent) => KIDS[child]?.parent === parent;
const show0 = window.__sotaShowLevel;
const levelCode = async (group) => {
  const l = Object.values((await window.__sotaLevelTpl(group).catch(() => null))?.level?.schema || {}).flatMap((g) => Object.values(g || {}).map((c) => c && clsOf(c)));
  await Promise.all([...new Set(l)].filter((k) => typeof k === 'string' && !sota.root[k]).map((k) => sota.resolve(k).catch(() => null)));
};
let shows = 0;
 const show = async (group, force) => {   const n = ++shows; await Promise.all([webWake(group), levelCode(group)]); if (n !== shows) return false;  await show0(group, force);  };
function fitSnapshot(group) {
  const cg = sota.list(`scope_${group}_ide`).find((i) => i.type === 'canvasgrid');
  if (!cg?.dom || cg.dom.__plcFit) return;
  (cg.dom.__plcFit = new ResizeObserver(() => requestAnimationFrame(() => { if (cg.dom.offsetParent && cg.state.frameW > 0) cg.state.applySnapshotForWidth?.(cg.state.frameW); }))).observe(cg.dom);
}
const hiddenOf = (group) => { const m = sota.list(group).find((i) => i.id === 'main'); return ({ ...m?.vars, ...m?.args }).hide === true; };
let ghosts = false, ghostCss = null, ghostT = 0;
try { ghosts = localStorage.getItem('ide.ghosts') === '1'; } catch (e) {   }
function hiddenRules() {
   subRights();
  const rules = [];
  for (const [id, k] of Object.entries(KIDS)) {
    if (!G[id] || !G[k.parent] || !hiddenOf(id)) continue;
    const root = `[id="scope_${k.parent}_ide-le"]`, sel = [`${root} .sota-le-layer-comps g[data-widget-id="${id}"]`];
    for (const i of sota.list(k.parent)) for (const [ln, t] of Object.entries(i.links || {})) if (i.id === id || (Array.isArray(t) && t[0] === id)) sel.push(`${root} path[id="${lidOf(i.id, ln)}"]`);
    rules.push(sel.join(',') + (ghosts ? '{opacity:.35}' : '{display:none}'));
  }
  for (const [id, k] of Object.entries(KIDS))
    if (ADDR[id] && (ADDR[id] === PICK || DOWN[ADDR[id]]) && G[k.parent]) rules.push(`[id="scope_${k.parent}_ide-le"] .sota-le-layer-comps g[data-widget-id="${id}"]{opacity:.38;filter:grayscale(1)}`);
  for (const g of Object.keys(G)) if (RIGHT[g] === 'view') {
    const f = `[id="scope_${g}_ide-le"]`;
    rules.push(`${f} .sota-le-layer-comps g[data-widget-id] > :not(circle.plc-dot, text.plc-val, g.plc-bars, g.plc-batt, g[id*="_side_"], foreignObject){opacity:.45}`,
      `${f} .sota-le-layer-comps g[data-widget-id] > g[id*="_side_"] > :not(.plc-hot){opacity:.45}`,
      `${f} path[id^="wh_"]{opacity:.45}`, `${f} .sota-le-layer-comps foreignObject *{pointer-events:none !important}`);
  }
  for (const [id, k] of Object.entries(KIDS))
    if (RIGHT[id] === 'none' && G[k.parent]) rules.push(`[id="scope_${k.parent}_ide-le"] .sota-le-layer-comps g[data-widget-id="${id}"]{opacity:.4;filter:grayscale(1);cursor:not-allowed}`);
  return rules.join('\n');
}
function restyle() {
  if (!document.head) return;
  clearTimeout(ghostT);
  ghostT = setTimeout(() => {
    if (!ghostCss) document.head.appendChild(ghostCss = document.createElement('style'));
    ghostCss.textContent = hiddenRules();
  }, 0);
}
const monoTop = (g) => { while (KIDS[g]?.mono && KIDS[KIDS[g].parent]?.mono) g = KIDS[g].parent;
  return KIDS[g]?.mono && BOARD?.platform === 'linux' ? { what: typeOf(KIDS[g].parent, g), to: ADDR[KIDS[g].parent] || MYNAME } : null; };
let making = null;
async function monoBuilder() {
  if (BOARD?.platform !== 'linux' || !DEV.build) return null;
  for (const g of [...KNOWN].filter((x) => !ADDR[x] && !KIDS[x]?.mono)) {
    let n = 1;
    for (const r of await post(g, [{ op: 'QUERY', sel: 0, values: [] }], null).catch(() => [])) {
      if (r.op === 'CLASS' && r.class === DEV.build.id) return { g, n };
      if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    }
  }
  return null;
}
async function monoMake(group) {
  const m = monoTop(group);
  if (!m) return;
  const at = await monoBuilder();
  if (!at) return void note('збирача на цьому Sota OS немає — поставте вузол «Збирач» у будь-яку групу й натисніть ще раз', true);
  const f = (await post(at.g, [{ op: 'CHANGE', ref: at.n, pairs: [[2, m.what], [3, ''], [4, m.to]] }, { op: 'INVOKE', ref: at.n, point: 0, pairs: [] }], null)
    .catch((e) => [{ op: 'FAIL', why: e.message }])).find((r) => r.op === 'FAIL');
  if (f) return void note(`збирач не прийняв: ${f.why || REASON[f.reason] || f.reason}`, true);
  clearTimeout(making);
  let said = '', left = 1300;
  const look = async () => {
    window.__monoLooks = (window.__monoLooks || 0) + 1;
    const r = (await post(at.g, [{ op: 'QUERY', sel: 1, values: [{ ref: at.n }] }], null).catch(() => [])).find((x) => x.op === 'CHANGE');
    const s = new Map(r?.pairs || []), st = s.get(5), step = String(s.get(6) ?? '');
    if (step && step !== said) note(said = step, st === 3);
    if ((st === 1 || !r) && --left > 0) making = setTimeout(look, 2000);
  };
  look();
}
const monoAsk = async (b, recs) => (await post(b.g, recs, null).catch((e) => [{ op: 'FAIL', why: String(e.message || e) }]));
const monoStep = (res) => { const s = new Map(res.find((r) => r.op === 'CHANGE')?.pairs || []); return { step: String(s.get(6) ?? ''), scheme: s.get(8) }; };
async function monoLook(what) {
  const b = await monoBuilder();
  if (!b) return null;
  const res = await monoAsk(b, [{ op: 'CHANGE', ref: b.n, pairs: [[2, what]] }, { op: 'INVOKE', ref: b.n, point: 3, pairs: [] }, { op: 'QUERY', sel: 1, values: [{ ref: b.n }] }]);
  const { step, scheme } = monoStep(res), f = res.find((r) => r.op === 'FAIL');
  if (f || !(scheme instanceof Uint8Array) || !scheme.length) { note(`схему «${what}» з теки не прочитано${step || f?.why ? ': ' + (step || f.why) : ''} — показано з документа деталі, лише для перегляду`, true); return null; }
  return scheme;
}
const monoNum = (r) => r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE';
const monoAt = (list, n) => { let k = 0; for (let i = 0; i < list.length; i++) if (monoNum(list[i]) && ++k === n) return i; return -1; };
const monoMerge = (r, pairs) => { const m = new Map(r.pairs || []); for (const [s, v] of pairs) m.set(s, v); r.pairs = [...m]; };
function monoPost(group, recs) {
  const M = KIDS[group].mono, list = M.sp[M.g], out = [];
  for (const r of recs) {
    if (r.op === 'CLASS' || r.op === 'WIRE') {
      list.push(JSON.parse(JSON.stringify(r)));
      const pg = r.op === 'CLASS' && r.class === DEV.esp8266?.id ? r.pairs.find(([s]) => s === 0)?.[1] : null;
      if (typeof pg === 'string' && pg && !M.sp[pg]) { M.sp[pg] = []; M.sp.$.push({ head: { op: 'main', address: null, group: pg, platform: 0 }, recs: M.sp[pg], body: true }); }
    } else if (r.op === 'CHANGE' && !r.ref) {
      let c = list.find((x) => x.op === 'CHANGE' && !x.ref);
      if (!c) list.unshift(c = { op: 'CHANGE', ref: 0, pairs: [] });
      monoMerge(c, r.pairs);
    } else if (r.op === 'CHANGE' || r.op === 'UNMAKE') {
      const i = r.ref ? monoAt(list, r.ref) : -1;
      if (i < 0 || list[i].op === 'UNMAKE' || (r.op === 'CHANGE' && list[i].op !== 'CLASS')) { out.push({ op: 'FAIL', ref: r.ref, reason: r.ref ? 3 : 6, values: [] }); continue; }
      if (r.op === 'CHANGE') { monoMerge(list[i], r.pairs); continue; }
      const was = list[i];
      list[i] = { op: 'UNMAKE', ref: r.ref };
      if (was.op === 'CLASS') for (let j = 0; j < list.length; j++) if (list[j].op === 'WIRE' && (list[j].src === r.ref || list[j].dst === r.ref)) list[j] = { op: 'UNMAKE', ref: 0 };
    } else if (r.op === 'QUERY' && r.sel === 0) out.push(...list.map((x) => ({ ...x })));
  }
  M.sp.$dirty = true;
  return out;
}
function monoPack(sp) {
  const parts = [];
  for (const p of sp.$) {
    parts.push(encode(p.head));
    if (!p.body) { for (const r of p.recs) parts.push(encode(r)); continue; }
    const to = {}; let k = 0, n = 0;
    for (const r of p.recs) if (monoNum(r)) { k++; if (r.op !== 'UNMAKE') to[k] = ++n; }
    for (const r of p.recs) {
      if (r.op === 'UNMAKE') continue;
      parts.push(encode(r.op === 'WIRE' ? { ...r, src: r.src ? to[r.src] : 0, dst: r.dst ? to[r.dst] : 0 } : r.op === 'CHANGE' && r.ref ? { ...r, ref: to[r.ref] } : r));
    }
  }
  const out = new Uint8Array(parts.reduce((s, x) => s + x.length, 0)); let o = 0;
  for (const x of parts) { out.set(x, o); o += x.length; }
  return out;
}
async function monoSave(group) {
  const M = KIDS[group].mono, sp = M.sp;
  if (!G[group]?.dirty && !sp.$dirty) return true;
  const top = monoTop(group), b = top && await monoBuilder();
  if (!b) { note('збирача на цьому Sota OS немає — схему не збережено', true); return false; }
  const bytes = monoPack(sp);
  const res = await monoAsk(b, [{ op: 'CHANGE', ref: b.n, pairs: [[2, top.what], [8, bytes]] }, { op: 'INVOKE', ref: b.n, point: 2, pairs: [] }, { op: 'QUERY', sel: 1, values: [{ ref: b.n }] }]);
  const { step } = monoStep(res), f = res.find((r) => r.op === 'FAIL');
  if (f) { note(`схему «${top.what}» не збережено: ${step || f.why || REASON[f.reason] || f.reason}`, true); return false; }
  note(step || `збережено: схема ${top.what}`);
  sp.$dirty = false;
  DEV[top.what].mono = bytes;
  for (const [x, w] of Object.entries(G)) if (KIDS[x]?.mono?.sp === sp) w.dirty = false;
  wrote++;
  return true;
}
function menuItems(group) {
  const scope = `scope_${group}_ide`;
  const k = field()?.i.state.view?.k;
  const items = [{ id: 'ghosts', icon: 'ghost', label: (ghosts ? '✓ ' : '') + 'Показувати приховані' },
    { id: 'zoom1', icon: 'search', label: 'Масштаб 100 %' + (k && Math.abs(k - 1) > 0.01 ? ` (зараз ${Math.round(k * 100)} %)` : '') }, { id: 'zoomFit', icon: 'layout', label: 'Показати всю схему' }];
   { const m = monoTop(shown()?.group); if (m) items.push({ id: 'make', icon: 'output', label: `Зібрати й залити «${m.what}» на ${m.to}` }); }
  sota.pub(`${scope}.fieldMenu.setItems`, { items });
  sota.pub(`${scope}.levelMenu.setItems`, { items: LEVELS.map(([icon, label], i) => ({ id: 'level' + (i + 1), icon, label: (userLevel === i + 1 ? '✓ ' : '') + label })) });
}
const menuSubs = new Set();
function menus(group) {
  const scope = `scope_${group}_ide`;
  tplField(group);
  if (menuSubs.has(group)) return;
  menuSubs.add(group);
  for (const b of ['bField', 'phLevel']) sota.sub(`${scope}.${b}.click`, () => menuItems(group));
  sota.sub(`${scope}.fieldMenu.pick`, (p) => {
    const id = String(p?.id || ''), v = field()?.i.state.view;
    if (id === 'zoom1' || id === 'zoomFit') { if (v) id === 'zoom1' ? v.reset() : v.fit(); sota.pub(`${scope}.fieldMenu.close`, {}); return; }
     if (id === 'make') { sota.pub(`${scope}.fieldMenu.close`, {}); return void monoMake(shown()?.group); }
    ghosts = !ghosts;
    try { localStorage.setItem('ide.ghosts', ghosts ? '1' : '0'); } catch (e) {   }
    restyle();
    sota.pub(`${scope}.fieldMenu.close`, {});
  });
  sota.sub(`${scope}.levelMenu.pick`, (p) => {
    const n = +String(p?.id || '').slice(5);
    if (n >= 1 && n <= 4) { userLevel = n; try { localStorage.setItem('ide.level', String(n)); } catch (e) {   } }
    sota.pub(`${scope}.levelMenu.close`, {});
    void applyLevel();
  });
  sota.sub(`${scope}.devWin.close`, () => inspRefresh());
  sota.sub(`${scope}.bClose.click`, () => void delPicked());
}
function picked() {
  const s = shown();
  if (!s) return { group: null, ids: [] };
  if (s.i.type === 'logiceditor') return { group: s.group, ids: s.i.state.sel?.ids?.() || [] };
  const w = s.i.state.selectedWidget?.wid;
  return { group: s.group, ids: w ? [w] : [] };
}
async function delPicked() {
  const { group, ids } = picked(), gone = ids.filter((id) => id !== 'main');
  if (!group || !gone.length || roStop(group)) return;
  const s = shown();
  if (s?.i.type === 'logiceditor') s.i.state.sel?.set?.([]); else if (s) s.i.state.selectedWidget = null;
  await sota.dna({ [group]: Object.fromEntries(gone.map((id) => [id, { '@c': 'd' }])) });
}
let onScreen = null, viewMode = null;
globalThis.setInterval?.(() => {
  try {
    document.body.classList.toggle('plc-picked', picked().ids.some((id) => id !== 'main'));
    const s = shown(), g = s?.group, mode = g && `${g}:${s.i.type}`;
    if (mode && mode !== viewMode) { viewMode = mode; void applyLevel(); }
    if (g && g !== onScreen) {
      if (onScreen) void autoFlush();
      onScreen = g;
      try { localStorage.setItem('ide.group', g); } catch (e) {   }
    }
  } catch (e) {   }
}, 300);
const LEVELS = [['baby', 'Немовля'], ['pupil', 'Школяр'], ['sage', 'Вчений'], ['yogi', 'Просвітлений']];
let userLevel = 2;
try { userLevel = Math.max(1, Math.min(4, +localStorage.getItem('ide.level') || 2)); } catch (e) {   }
let PLUGS = null, PLUGS_KEY = '';
let PLUGSIG = null, PLUGSNO = false, WEBC = null;
async function plugsFirst() {
  await boardLoad().catch(() => null);
  if (PLUGS || PLUGSNO || BOARD?.platform === 'linux') return;
  const s = await plugsNow().catch(() => null);
  if (s) { PLUGS = s; PLUGS_KEY = '#' + [...s].sort((a, b) => a - b).join(); } else if (KNOWN.size) PLUGSNO = true;
  await partLoad();
}
function plugsLive() {
  const heard = (b) => {
    for (const x of unpack(b)) {
      const v = x.op === 'CHANGE' && x.pairs.find(([s]) => s === 10);
      if (!v) continue;
      const sig = String(v[1]);
      if (sig === PLUGSIG) continue;
      PLUGSIG = sig;
      void plugsWatch();
    }
  };
  addEventListener('pagehide', __plc.live().sub('/market/', heard));
  const kin = (() => { try { return top.sota?.live ? top : window; } catch (e) { return window; } })(), near = (e) => { if (e.url === '/market/') heard(new Uint8Array(e.bytes)); };
  kin.addEventListener('sota:took', near);
  addEventListener('pagehide', () => kin.removeEventListener('sota:took', near));
}
async function plugsNow() {
  if (!G.setup && !KIDS.setup  && !KNOWN.has('setup') ) return null;
  let n = 0;
  for (const r of await post('setup', [{ op: 'QUERY', sel: 0, values: [] }])) {
    if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    if (r.op === 'CLASS' && r.class === DEV.loader.id) {
      const l = (await post('setup', [{ op: 'QUERY', sel: 1, values: [{ ref: n }] }])).find((x) => x.op === 'CHANGE')?.pairs, v = l?.find(([s]) => s === 0)?.[1];
       WEBC = new Set((rows(l?.find(([s]) => s === 28)?.[1]) || []).map((x) => x[0]));
      const q = rows(v);
      return new Set((q || []).map((x) => x[0]).filter((x) => x !== undefined && x !== '').map(Number));
    }
  }
  return null;
}
async function plugsWatch() {
  const s = await plugsNow().catch(() => null), key = s ? '#' + [...s].sort((a, b) => a - b).join() : '';
   if (!s && !PLUGSNO && KNOWN.size) { PLUGSNO = true; if ((await partLoad()).includes(true)) void applyLevel(); }
  if (key === PLUGS_KEY) { if (await partRetry(false)) void applyLevel(); return; }
  const first = PLUGS_KEY === '' && PLUGS === null;
  PLUGS = s; PLUGS_KEY = key;
  if (!first && Array.isArray(BOARD?.classes)) { boardAt = null; await boardLoad().catch(() => null); }
  await partRetry(true);
  for (const g of Object.keys(G)) { const pal = sota.list(`scope_${g}_ide`).find((i) => i.type === 'palette'); if (pal?.state) pal.state.leveled = false; }
  void applyLevel();
}
globalThis.setTimeout?.(plugsWatch, 1500);
 if (0)  globalThis.setInterval?.(plugsWatch, 3000);
globalThis.addEventListener?.('focus', () =>  { for (const id of objWant()) OBJTRY[id] = 0;  plugsWatch() ; } );
async function applyLevel(tries = 12) {
  let late = false;
  busSync();
  missDraw();
  for (const [group, g] of Object.entries(G)) {
    const pal = sota.list(`scope_${group}_ide`).find((i) => i.type === 'palette');
    if (!pal?.state?.refresh) { late = late || !!sota.list(`scope_${group}_ide`).length || !pal; continue; }
    const comps = (await builtin( KIDS[group]?.sub || KIDS[group]?.view ||  g.plat || 'web').catch(() => ({}))).components || [];
    if (g.plat === 'esp8266') for (const c of comps) if (c.plug !== undefined) PLUGOF[c.type] = c.plug;
    const visual = !!sota.list(`scope_${group}_ide`).find((i) => i.type === 'canvasgrid')?.dom?.offsetParent;
    const here = (c) => c.plug === undefined || !PLUGS || ADDR[group] || PLUGS.has(c.plug);
    if (g.plat === 'esp8266' && ADDR[group] && !FARB[ADDR[group]] && !FARQ[ADDR[group]]) void boardFar(ADDR[group]);
    const suits = (c) => g.plat !== 'esp8266' || boardFits(c.type, descOf(group)) || (c.plug !== undefined && !ADDR[group] && !!PLUGS?.has(c.plug));
    const carried = (c) => c.tool ? toolDoc(c.type) : g.plat !== 'web' || webCarried(c);
    const kc = g.plat === 'esp8266' ? kcOf(group) : null;
    const known = (c) => (DEV[c.type]?.only ? Array.isArray(kc) && kc.includes(DEV[c.type].id) : !Array.isArray(kc) || !DEV[c.type] || kc.includes(DEV[c.type].id));
    const fit = (c) => !c.hidden && (userLevel >= 4 || (c.level || 4) <= userLevel) && (!visual || c.visual !== false) && here(c) && suits(c) && carried(c) && known(c);
    const want = userLevel >= 4 && !visual && !comps.some((c) => !here(c) || c.hidden || !suits(c) || !carried(c) || !known(c)) ? null : comps.filter(fit).map((c) => c.type);
    if (JSON.stringify(pal.state.filter || null) === JSON.stringify(want) && pal.state.leveled) continue;
    pal.state.filter = want; pal.state.leveled = true;
    pal.state.refresh();
  }
  missDraw();
  if (late && tries > 0) setTimeout(() => void applyLevel(tries - 1), 400);
  for (const g of Object.keys(G)) menuItems(g);
}
const GONE_AT = {}, RFS = {};
async function devList() {
  let n = 0;
  if (!KIDS.setup) return [];
  for (const r of await post('setup', [{ op: 'QUERY', sel: 0, values: [] }], null).catch(() => [])) {
    if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    if (r.op === 'CLASS' && DEV['#' + r.class]?.name === 'devices') { const v = r.pairs.find(([s]) => s === 4)?.[1], q = rows(v);
      return (q || []).filter((x) => x[0] !== undefined).map((x) => ({ name: String(x[0]), url: String(x[1] ?? '') })); }
  }
  return [];
}
async function remoteFs(addr) {
  if (RFS[addr]) return RFS[addr];
  let n = 0;
  for (const r of await post('ide', [{ op: 'QUERY', sel: 0, values: [] }], addr)) {
    if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    if (r.op === 'CLASS' && DEV['#' + r.class]?.name === 'fs') return (RFS[addr] = { group: 'ide', n });
  }
  throw new Error(`на пристрої «${addr}» немає компонента fs`);
}
async function remoteFsCall(addr, point, name, data) {
  const fs = await remoteFs(addr);
  const res = await post(fs.group, [{ op: 'CHANGE', ref: fs.n, pairs: data === undefined ? [[0, name]] : [[0, name], [1, old4(data)]] }, { op: 'INVOKE', ref: fs.n, point, pairs: [] }], addr);
  return !failed(res);
}
async function goneRestore() {
  const gone = (await spLoad(null))['.gone'], said = [];
  if (!gone || typeof gone !== 'object') return said;
  for (const [name, at] of Object.entries(gone)) {
    if (KIDS[name] || at === PICK) continue;
    GONE_DEV.add(name); GONE_LIVE.add(name);
    if (at) GONE_AT[name] = String(at);
    said.push(`групу «${name}» ще не прибрано з пристрою${at ? ` «${at}»` : ''} — збережіть проєкт, коли він буде на звʼязку`);
  }
  return said;
}
async function orphanScan() {
  const away = Object.entries(G).filter(([name, g]) => g.plat === 'esp8266' && g.home && !ADDR[name]).map(([name, g]) => `«${name}» («${g.home}»)`), lost = [];
  await boardLoad();
  const sys = await systemGroups();
  for (const d of MYNAME ? await devList().catch(() => []) : []) {
    const list = async () => { const r = await __plc.api('/~/dna/' + encodeURIComponent(d.name)).catch(() => null); return r && r.ok ? (await listOf(r)).map((w) => w[0]) : null; };
    for (const name of (await list()) || []) {
      if (sys.has(name) || name === ROOT || name.endsWith('.sp') || (KIDS[name] && ADDR[name] === d.name) || GONE_DEV.has(name)) continue;
      if (!(await list())?.includes(name)) continue;
      let head;
      try { head = (await post(name, [{ op: 'QUERY', sel: 0, values: [] }], d.name)).find((x) => x.op === 'main'); } catch (e) { break; }
      if (typeof head?.address === 'string' && head.address.toLowerCase() === MYNAME.toLowerCase()) lost.push(`«${name}» («${d.name}»)`);
    }
  }
  return { away, lost };
}
async function openNotes() {
  const gone = await goneRestore(), { away, lost } = await orphanScan(), said = [...gone];
  if (lost.length) said.push(`на пристроях працюють групи без вузла на полі: ${lost.join(', ')}`);
  if (away.length) said.push(`вузол на іншому пристрої: ${away.join(', ')}`);
  if (said.length) note(said.join(' · '), gone.length + lost.length > 0);
}
let DBG = 'off';
let boardAt = null, MYNAME = '';
const descRecs = (res) => { const r = res.filter((x) => x.op === 'CLASS'); try { return r.length ? __BOARD.boardObj(r, 'QUERY 2', true) : null; } catch (e) { return null; } };
const descIn = (res) => { const p = res.find((r) => r.op === 'CHANGE' && r.ref === 0)?.pairs || [], t = p.find(([k]) => k === 0)?.[1], j = typeof t === 'string' && t ? JSON.parse(t) : descRecs(res);
  return { desc: j && Array.isArray(j.ports) ? j : null, name: String(p.find(([k]) => k === 1)?.[1] || ''), dbg: String(p.find(([k]) => k === 2)?.[1] || 'none'), pairs: p }; };
const docLoad = (url, again = '') => ( url.then ? url :  import(url + (__plc.ver || '') + (again ? (__plc.ver ? '&' : '?') + again : ''))).then(({ VF, TABLE = [], PAL = [], SCHEME }) => {
  if (SCHEME) for (const c of TABLE) c.mono = SCHEME;
  Object.assign(__VF, VF);
  if (PAL.length) try {
    const t = JSON.parse(__VF['esp8266/editor.json']);
    t.components.push(...PAL.filter((p) => !t.components.some((c) => c.type === p.type)));
    __VF['esp8266/editor.json'] = JSON.stringify(t);
    delete tpls.esp8266;
    for (const g of Object.keys(G)) { const pal = sota.list(`scope_${g}_ide`).find((i) => i.type === 'palette'); if (pal?.state) pal.state.leveled = false; }
  } catch (e) {   }
  for (const c of TABLE) if ((!DEV[c.name] || DEV[c.name].thin) && c.cfg !== undefined) { const o = DEV[c.name]; if (o) { __TABLE.splice(__TABLE.indexOf(o), 1); delete root[c.name]; } __TABLE.push(c); DEV[c.name] = DEV['#' + c.id] = c; }
  for (const c of __TABLE) if (DEV[c.name] === c && VF[`${c.name}/edit.json`]) {
    const j = JSON.parse(VF[`${c.name}/edit.json`]);
    __EDIT[c.name] = j.fields || {}; __EDITNEEDS[c.name] = j.needs || [];
    if (root[c.name]) proxy(c);
  }
  for (const c of TABLE) if (DEV[c.name] === c && !root[c.name] && !c.link) proxy(c);
  return true;
}, (e) => { console.warn(`[редактор] опис деталей ${url} не взято:`, e); return false; });
const kernelLoad = (plat) => (kernelLoad.p ||= docLoad(`/sotaide/${plat}.js`));
 const kernelNeed = (d) => d.platform !== 'esp32' || !Array.isArray(d.classes) || d.classes.some((id) => DEV['#' + id]?.thin && DEV['#' + id].only);
const PARTOK = new Set(), PARTTRY = {};
const partGet = (n) => docLoad(`/index/${n}/ide.js`, PARTTRY[n] ? `r=${PARTTRY[n]}` : '').then((ok) => { PARTTRY[n] = (PARTTRY[n] || 0) + 1; if (ok) PARTOK.add(n); return ok; });
function readPart(desc, bytes) {
  const COLS = ['id', 'new', 'name', 'platform', 'why', 'sota', 'cfg', 'builtin', 'sub', 'only', 'module', 'link', 'data', 'base'], SKIP = ['new', 'on', 'why', 'sota', 'hiasm'];
  const at = desc.byClass(desc.unpack(bytes)), [head, ...more] = at.get('cls') || [], face = Object.fromEntries((at.get('face') || []).map((r) => r.pairs.map((p) => p[1])));
  if (!head) return null;
  const c = { slots: [], points: [], events: [] };
  for (const [k, v] of head.pairs) c[COLS[k]] = v;
  for (const r of more) { const [of, v, key] = [0, 1, 2].map((k) => r.pairs.find((p) => p[0] === k)?.[1]); if (key !== undefined) (c[of] ||= {})[key] = v; else if (v !== undefined) (c[of] ||= []).push(v); }
  for (const k of SKIP) delete c[k];
  const n = c.name, e = at.has('edit') ? desc.obj(at.get('edit'), 'edit') : { fields: {} }, level = e.level;
  delete e.level; delete e.market; delete e.scheme;
  return { VF: { [`${n}/edit.json`]: JSON.stringify(e), ...(face.icon ? { [`${n}/${n}.svg`]: face.icon } : {}) }, TABLE: [c],
    PAL: [{ type: n, category: e.category || 'Device', plug: c.id, level: level || 4, title: face.title }], ...(face.scheme ? { SCHEME: [...face.scheme] } : {}) };
}

const OBJOK = new Set(), OBJTRY = {};
const objHere = (id) => !!PLUGS?.has(id) || (Array.isArray(BOARD?.classes) && BOARD.classes.includes(id));
const objWant = () => [...new Set([...(PLUGS || []), ...(Array.isArray(BOARD?.classes) ? BOARD.classes : []), ...(PLUGSNO || BOARD?.platform === 'linux' ? __TABLE.filter((c) => c.thin && !c.only).map((c) => c.id) : [])])]
  .filter((id) => !OBJOK.has(id) && (DEV['#' + id] ? DEV['#' + id].thin : !__TABLE.some((c) => c.id === id)));
const OBJGO = {}, objGet = (id) => OBJGO[id] ||= docLoad(__plc.api(`/index/plug/${id}.sa`, { cache: 'no-cache' }).then(async (r) => { const p = r.ok && readPart(__plc.desc, new Uint8Array(await r.arrayBuffer())); if (!p) throw new Error(`/index/plug/${id}.sa: ${r.status}`); return p; }))
  .then((ok) => { OBJTRY[id] = (OBJTRY[id] || 0) + 1; if (ok) { OBJOK.add(id); delete BUS_SHOW[DEV['#' + id].name]; } return ok; }).finally(() => { delete OBJGO[id]; });
const objLoad = () => Promise.all(objWant().map(objGet));
let OBJT = 0;
async function objRetry(fresh) {
  clearTimeout(OBJT);
  if (fresh) for (const id of objWant()) OBJTRY[id] = 0;
  let got = false;
  for (const id of objWant()) {
    if ((OBJTRY[id] || 0) >= (objHere(id) ? 3 : 1)) continue;
    if (await objGet(id)) got = true;
    else if (OBJTRY[id] >= 3) note(`деталь ${DEV['#' + id] ? `«${DEV['#' + id].name}»` : `класу ${id}`} стоїть на пристрої, але її опису для редактора немає — відкрийте «Компоненти»: магазин докладе його сам`, true);
  }
  if (objWant().some((id) => objHere(id) && (OBJTRY[id] || 0) < 3)) OBJT = setTimeout(async () => { if (await objRetry(false)) void applyLevel(); }, 1500);
  return got;
}
const partLoad = () =>  1 ? objLoad() :  Promise.all(__PARTS.filter((n) => !PARTOK.has(n)).map(partGet));
const partHere = (n) => { const id = DEV[n]?.id; return id !== undefined && (!!PLUGS?.has(id) || (Array.isArray(BOARD?.classes) && BOARD.classes.includes(id))); };
async function partRetry(fresh) {
   if (1) return objRetry(fresh);
  if (fresh) for (const n of __PARTS) if (!PARTOK.has(n)) PARTTRY[n] = Math.min(PARTTRY[n] || 0, 1);
  let got = false;
  for (const n of __PARTS) {
    if (PARTOK.has(n) || !partHere(n) || (PARTTRY[n] || 0) >= 3) continue;
    if (await partGet(n)) got = true;
    else if (PARTTRY[n] >= 3) note(`для «${n}» на пристрої немає файла /index/${n}/ide.js: полів і плитки деталі немає — поставте її з магазину знову або оновіть пристрій`, true);
  }
  return got;
}
const boardLoad = () => (boardAt ||= post(ROOT, [{ op: 'QUERY', sel: 2, values: [] }], null).then(async (res) => { farWatch(); const d = descIn(res); if (d.desc?.platform && d.desc.platform !== 'esp8266'  && kernelNeed(d.desc) ) await kernelLoad(d.desc.platform);  BOARD = d.desc;  await partLoad(); MYNAME = d.name; DBG = d.dbg; netIn(d.desc); busSync(); BOARD = d.desc; missDraw(); return BOARD; })
  .catch(() => { boardAt = null; return (BOARD = null); }));
let farT = 0;
async function farProbe() {
  if (document.visibilityState === 'hidden') return;
  for (const addr of new Set(Object.keys(KIDS).filter((id) => ADDR[id] && ADDR[id] !== PICK && G[KIDS[id].parent]).map((id) => ADDR[id])))
    await post(ROOT, [{ op: 'QUERY', sel: 2, values: [] }], addr).catch(() => null);
}
const farWatch = () => { if (!farT) { farT = setInterval(() => void farProbe(), 45000); void farProbe(); } };
const boardFar = (addr) => (FARB[addr] ? Promise.resolve(FARB[addr]) : FARQ[addr] && Date.now() - FARQ[addr].t < 15000 ? FARQ[addr].p
  : (FARQ[addr] = { t: Date.now(), p: post(ROOT, [{ op: 'QUERY', sel: 2, values: [] }], addr).then((res) => {
    const j = descIn(res).desc;
    if (j) { FARB[addr] = j; void applyLevel(); }
    return FARB[addr] || null;
  }).catch(() => null) }).p);
const boardFor = (group) => (G[group]?.plat !== 'esp8266' ? Promise.resolve(null) : ADDR[group] ? boardFar(ADDR[group]) : boardLoad());
function platformTile(b) {
  if (!b?.platform || b.platform === 'esp8266') return;
  try {
    const t = JSON.parse(__VF['esp8266/editor.json']), at = (t.components || []).findIndex((c) => c.type === 'esp8266');
    if (at < 0 || t.components.some((c) => c.type === OWNPLAT)) return;
    t.components[at] = { ...t.components[at], type: OWNPLAT };
    __VF['esp8266/editor.json'] = JSON.stringify(t);
    delete tpls.esp8266;
    for (const g of Object.keys(G)) { const pal = sota.list(`scope_${g}_ide`).find((i) => i.type === 'palette'); if (pal?.state) pal.state.leveled = false; }
  } catch (e) {   }
}
boardLoad().then((b) => { platformTile(b); if (foreign()) for (const [id, k] of Object.entries(KIDS)) if (k.plat === 'esp8266') sota.setEditor?.(k.parent, id, { icon: null }); return applyLevel(); });
let TPLM = null, TPLT = null, TPLNO = false;
const tplIde = () => (TPLM ||= (TPLNO ? Promise.reject() : import('/sotaide/copy.js' + (__plc.ver || ''))).then((m) => m.tplAttach({ sota, journal: __plc.journal, table: __TABLE, vf: __VF, G, KIDS, ADDR, DEV, KNOWN, PLUGOF, PICK, REASON, SP,
  post, pack, unpack, spLoad, devView, groupIcon, note, roStop, kcOf, portOf, portFields, portsTaken, mates, ensure, byPerson, tile: () => (foreign() ? OWNPLAT : 'esp8266'),
  board: () => BOARD, plugs: () => PLUGS, home: () => HOME, chain: () => chain, indexed: (t) => { TPLT = t; }, mark: () => { userAt = Date.now(); autoMark(); },
  relevel: () => { delete tpls.esp8266; for (const g of Object.keys(G)) { const pal = sota.list(`scope_${g}_ide`).find((i) => i.type === 'palette'); if (pal?.state) pal.state.leveled = false; } void applyLevel(); } }))
  .catch(() => { TPLM = null; TPLNO = true; throw new Error('шаблони груп — у редакторі Sota OS: редактор цієї плати їх не несе'); }));
const tplDo = (fn, ...a) => tplIde().then((m) => m[fn](...a), (e) => { note(String(e.message || e), true); return null; });
const tplSave = (parent, node, section) => tplDo('save', parent, node, section), tplPlace = (group, name, pos) => tplDo('place', group, name, pos), tplGone = (name, sure) => tplDo('drop', name, sure);
async function tplLoad() {
  if (!TPLM) { await boardLoad().catch(() => null); if (!foreign()) return; }
   const was = TPLT;
  const r = await fetch('/tpl/tpl-index.sa', { cache: 'no-store' }).catch(() => null);
  if (r?.status === 404 && !HOME) void fetch('/tpl/tpl-index.sa', { method: 'PUT', headers: { 'X-Kind': '0' }, body: '# sota-tpl 1\n' }).catch(() => {});
  const has = (t) => (/^main /m.test(t || '') ? t : ''), text = r?.ok ? has(await r.text()) : r?.status === 404 ? '' : null;
   if (TPLT !== was) return;
  if (text === null || text === has(TPLT)) return;
  TPLT = text;
  await tplDo('index', text);
}
const tplAt = (p) => !!(p && p.out !== false && document.elementFromPoint(p.x, p.y)?.closest?.('.sota-palette')), tplSubs = new Set();
function tplField(group) {
  if (tplSubs.has(group)) return;
  tplSubs.add(group);
  sota.sub(`scope_${group}_ide.le.dragover`, (p) => { if (!TPLNO && (TPLM || tplAt(p))) void tplIde().then((m) => m.over(group, p), () => {}); });
  sota.sub(`scope_${group}_ide.le.dragout`, (p) => { if (tplAt(p)) void tplDo('dropped', group, p); else if (TPLM) void tplIde().then((m) => m.over(group, null), () => {}); });
}
globalThis.setTimeout?.(() => void tplLoad(), 0);
globalThis.addEventListener?.('focus', () => void tplLoad());
async function portEdit(type, group, edit, id) {
  if (!edit?.fields || !Object.values(edit.fields).some((f) => f?.type === 'port')) return edit;
  const b = await boardFor(group), fields = {}, ok = gpins(group);
  const cur = node(group, id), a = cur ? argsOf(cur) : {};
  for (const [k, f] of Object.entries(edit.fields)) {
    if (f?.type !== 'port') { fields[k] = f; continue; }
    if (!b) { fields[k] = { ...f, type: 'number', label: f.label + ' (GPIO)' }; continue; }
    const now = a[k] === undefined || a[k] === null || a[k] === '' ? null : +a[k], taken = portsTaken(group, id, k), options = [];
    const fit = b.ports.filter((p) => Number.isInteger(p.pin) && p.can.some((c) => (f.port || []).includes(c)));
    if (f.none && !fit.length && !(now >= 0)) continue;
    if (f.none) options.push({ value: '-1', label: 'немає' });
    for (const p of fit) if ((mates(p, taken, type) || !taken.has(p.pin) || p.pin === now) && (!ok || ok.has(p.pin) || p.pin === now)) options.push({ value: String(p.pin), label: p.name });
    const able = fit.length > 0;
    if (!f.none && (now === null || now < 0)) options.unshift({ value: String(now ?? -1), label: able ? '— оберіть порт —' : 'на цій платі немає порту для цього' });
    else if (now !== null && now >= 0 && !options.some((o) => +o.value === now)) options.unshift({ value: String(now), label: portOf(now, b) ? `${portOf(now, b).name} — не для цього` : '— оберіть порт —' });
    else if (now !== null && now >= 0 && taken.has(now) && !mates(portOf(now, b) || {}, taken, type)) options.find((o) => +o.value === now).label += ` — зайнятий: ${taken.get(now)}`;
    const about = portOf(now, b)?.about;
    fields[k] = { ...f, type: 'select', options, description: (about ? about + '. ' : '') + 'Лише вільні порти плати, що вміють потрібне.' };
  }
  return { ...edit, fields };
}
function whenEdit(edit, group, id) {
  if (edit?.fields && Object.values(edit.fields).some((f) => f?.type === 'rows')) edit = { ...edit, fields: Object.fromEntries(Object.entries(edit.fields).filter(([, f]) => f?.type !== 'rows')) };
  if (!edit?.fields || !Object.values(edit.fields).some((f) => f?.when)) return edit;
  const cur = node(group, id), a = cur ? argsOf(cur) : {};
  return { ...edit, fields: Object.fromEntries(Object.entries(edit.fields).filter(([, f]) => !f?.when || !!(a[f.when] ?? edit.fields[f.when]?.default))) };
}
const whenKey = (type, cart) => Object.values(__EDIT[type] || {}).some((f) => f?.when && f.when in cart);
const isLinkApp = (group) => { const m = KIDS[group]?.plat === 'web' && mainOf(group), v = m ? { ...m.vars, ...m.args } : {};
  return !!m && (v.target === 'tab' || v.target === 'window' || /^https?:\/\//.test(String(v.href || ''))); };
const LINK_FIELDS = ['label', 'hide', 'icon', 'href', 'target'];
let INSP = {};
window.__sotaEditHook = async (type, group, edit, id) => {
  INSP = { type, group, id };
  if (type !== 'main') return whenEdit(resEdit(mapEdit(await extEdit(type, group, await portEdit(type, group, edit, id), id), group, id), group), group, id);
  if (edit?.fields && (edit.fields.href || edit.fields.target) && !isLinkApp(group)) {
    const { href, target, ...rest } = edit.fields; void href; void target; edit = { ...edit, fields: rest };
  }
  if (isLinkApp(group) && edit?.fields) return { ...edit, fields: Object.fromEntries(LINK_FIELDS.filter((k) => edit.fields[k]).map((k) => [k, k === 'label' ? { ...edit.fields[k], label: 'Назва на столі' } : edit.fields[k]])) };
  const gicon = edit?.fields?.icon && G[group]?.plat === 'esp8266' && KIDS[group] ? { icon: { ...edit.fields.icon, label: 'Значок', description: 'Значок вузла групи й плитки її шаблона' } } : null;
  if (edit?.fields && G[group]?.plat === 'esp8266') edit = { ...edit, fields: KIDS[group] && edit.fields.hide ? { hide: edit.fields.hide } : {} };
  if (edit && group === ROOT && G[group]?.plat === 'esp8266') {
    await boardLoad();
    if (MYNAME && !mainOf(ROOT)?.vars?.devname && !mainOf(ROOT)?.args?.devname) await silent(ROOT, { main: { '@c': 'u', devname: MYNAME } });
    return { ...edit, fields: { devname: { label: 'Назва пристрою', type: 'text', default: MYNAME, description: 'Під цією назвою пристрій відповідає на пошук, знайомиться з іншими і стоїть у мережі; вона ж — його скринька у зв\'язках. Латинські літери, цифри й «-», до 16 знаків. Порожньо — заводська назва' },
      ...(await linkFields()), ...(await debugField()) } };
  }
  if (type !== 'main' || !edit || G[group]?.plat !== 'esp8266' || !KIDS[group] || KIDS[group].plat !== 'esp8266') return gicon && edit ? { ...edit, fields: { ...edit.fields, ...gicon } } : edit;
  const list = await devList(), now = ADDR[group] || '';
  if (now && now !== PICK && !list.some((d) => d.name === now)) list.push({ name: now, url: 'немає в переліку' });
  const here = now === PICK ? [{ value: PICK, label: 'оберіть пристрій' }] : now && foreign() ? [] : [{ value: '', label: 'цей пристрій' }];
  return { ...edit, fields: { ...edit.fields, address: { label: 'Пристрій', type: 'device', description: 'На якому пристрої живе ця група; кошик — прибрати пристрій із переліку',
    options: [...here, ...list.map((d) => ({ value: d.name, label: `${d.name} — ${d.url}`, del: d.url !== 'немає в переліку' })), { value: '+', label: 'Додати…' }] },
    ...(!HOME && now !== PICK ? await rightsFields(group) : {}),
    ...(now && now !== PICK ? { period: { label: 'Період обміну, мс', type: 'number', description: 'Змінні (червоні лінки згори і знизу) ідуть між пристроями не частіше, ніж раз на цей період; не задано — 1000' } } : {}), ...gicon } };
};
function setNet(cart) {
  const v = String(cart.devname ?? '').trim().toLowerCase(), bad = (t) => { note(t, true); void silent(ROOT, { main: { '@c': 'u', devname: NET.devname ?? MYNAME } }).then(inspRefresh); };
  if (v && !/^[a-z0-9][a-z0-9-]{0,15}$/.test(v)) return bad('назва пристрою: латинські літери, цифри й «-», до 16 знаків');
  if (v === (NET.devname ?? MYNAME)) return;
  chain = chain.then(async () => {
    if (failed(await post(ROOT, [{ op: 'CHANGE', ref: 0, pairs: [[240, v]] }]))) return bad('пристрій не прийняв назву');
    G[ROOT].dirty = true; autoMark();
    boardAt = null; await boardLoad(); NET.devname = MYNAME; await silent(ROOT, { main: { '@c': 'u', devname: MYNAME } }); inspRefresh();
  }).catch((e) => note(String(e.message || e), true));
}
async function debugField() {
  if (DBG === 'none') return {};
  const m = mainOf(ROOT), cur = ({ ...m?.vars, ...m?.args }).kdebug, on = DBG === 'on';
  if (cur !== on) await silent(ROOT, { main: { '@c': 'u', kdebug: on } });
  return { kdebug: { label: 'Відладчик', type: 'boolean', default: true, description: 'Увімкнений — ядро видає обмін слухачам: на схемі видно події, виклики й змінні наживо (кружки у вузлах, точка на дроті). Без слухачів він нічого не коштує; поки редактор дивиться — швидкість пристрою трохи падає. Вимкнений — робочий режим' } };
}
function setDebug(on) {
  if (DBG === 'none' || on === (DBG === 'on')) return;
  chain = chain.then(async () => {
    if (failed(await post(ROOT, [{ op: 'CHANGE', ref: 0, pairs: [[241, on ? 'on' : 'off']] }]))) { await silent(ROOT, { main: { '@c': 'u', kdebug: DBG === 'on' } }); return inspRefresh(); }
    DBG = on ? 'on' : 'off'; G[ROOT].dirty = true; autoMark();
    busSync();
  }).catch((e) => note(String(e.message || e), true));
}
const BUS = { group: '', off: null, on: {}, act: {}, seen: {}, vals: {}, st: {}, hold: {}, raw: {}, hid: {}, obs: null, raf: 0, ask: 0 };
const BUS_ACT = 150, BUS_SPEED = 0.16, BUS_TRAIN = 8;
const svgEl = (tag, cls) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); e.setAttribute('class', cls); return e; };
const boxOf = (body) => { const m = /translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(body.getAttribute('transform') || ''); return { x: m ? +m[1] : 0, y: m ? +m[2] : 0, w: +body.getAttribute('width') || 0, h: +body.getAttribute('height') || 0 }; };
const valText = (v) => (typeof v === 'number' ? String(Math.round(v * 10) / 10) : typeof v === 'boolean' ? (v ? '1' : '0') : String(v ?? '')).slice(0, 7);
const tailText = (v) => { const s = String(v ?? ''); return s.length > 7 ? '…' + s.slice(-6) : s; };
function busDots() {
  BUS.raf = 0;
  if (!BUS.group) return;
  const now = Date.now();
  for (const id in BUS.act) { if (BUS.seen[id] === BUS.act[id]) continue; if (now - BUS.act[id] >= BUS_ACT) { BUS.act[id] = now; setTimeout(busDraw, BUS_ACT + 30); } BUS.seen[id] = BUS.act[id]; }
  const nodes = sota.list(BUS.group), types = Object.fromEntries(nodes.map((x) => [x.id, x.type])), args = Object.fromEntries(nodes.filter((x) => showOf(x.type).when).map((x) => [x.id, argsOf(x)]));
  document.querySelectorAll('.sota-logiceditor .sota-le-root rect[id$="_body"]').forEach((body) => {
    const g = body.parentNode, id = body.id.slice(0, -5), kontur = /-kontur$/.test(id);
    let d = g.querySelector(':scope > circle.plc-dot');
    if (!kontur && types[id] === 'hub') return void d?.remove();
    const sh = !kontur && types[id] ? showOf(types[id]) : null, vis = !!sh?.values.length && (!sh.when || !!args[id]?.[sh.when]);
    { let eye = g.querySelector(':scope > g.plc-off');
      if (!sh || sh.off < 0 || !BUS.hid[id]) eye?.remove();
      else {
        if (!eye) { eye = svgEl('g', 'plc-off'); eye.appendChild(svgEl('title', '')).textContent = 'сховано';
          eye.appendChild(svgEl('path', '')).setAttribute('d', 'M0 3.5C1.5 1.3 3 .5 4.5 .5S7.5 1.3 9 3.5C7.5 5.7 6 6.5 4.5 6.5S1.5 5.7 0 3.5ZM4.5 2.2a1.3 1.3 0 1 0 0 2.6a1.3 1.3 0 0 0 0-2.6');
          const cut = eye.appendChild(svgEl('line', '')); for (const [a, val] of [['x1', .8], ['y1', 6.6], ['x2', 8.2], ['y2', .4]]) cut.setAttribute(a, val);
          g.appendChild(eye); }
        const b = boxOf(body), tr = `translate(${b.x + 2.5} ${b.y + 2})`;
        if (eye.getAttribute('transform') !== tr) eye.setAttribute('transform', tr);
      } }
    const held = !!sh?.held.length && sh.hold >= 0 && (BUS.hold[id] === 0 || BUS.hold[id] === 1);
    const unit = (k) => { const v = BUS.vals[id]?.[k]; return v === undefined || !sh.units?.[k] ? v : valText(v) + sh.units[k]; };
    const shown = held ? [BUS.raw[id]?.[sh.held[0]], vis ? BUS.vals[id]?.[0] : BUS.raw[id]?.[sh.held[1]]] : vis ? [unit(0), unit(1) ?? (sh.fixed || undefined)] : null;
    if ((sh?.values.length || sh?.held.length) && !shown) g.querySelectorAll(':scope > text.plc-val, :scope > g.plc-bars, :scope > g.plc-batt').forEach((x) => x.remove());
    if (shown) {
      if (sh.lamp < 0 && sh.hold < 0) d?.remove();
      for (const k of [0, 1]) {
        const v = shown[k];
        let x = g.querySelector(`:scope > text.plc-val[data-k="${k}"]`);
        let bars = g.querySelector(`:scope > g.plc-bars[data-k="${k}"]`);
        const raw = !held && vis && sh.bars?.[k] ? BUS.vals[id]?.[k] : undefined;
        if (typeof raw === 'number') {
            x?.remove();
            if (!bars) { bars = svgEl('g', 'plc-bars'); bars.dataset.k = k; bars.appendChild(svgEl('title', '')); for (let i = 0; i < 4; i++) bars.appendChild(svgEl('rect', '')); g.appendChild(bars); }
            const b = boxOf(body), lit = raw >= 140 ? 4 : raw >= 90 ? 3 : raw >= 40 ? 2 : raw >= 1 ? 1 : 0, x0 = b.x + b.w / 2 - 5.5, y0 = k ? b.y + 9 : b.y + b.h - 2;
            const tip = `якість зв'язку ${Math.round(raw)} із 255`;
            if (bars.firstChild.textContent !== tip) bars.firstChild.textContent = tip;
            [...bars.querySelectorAll('rect')].forEach((r, i) => { const h = 2 + i * 1.5, at = { x: x0 + i * 3, y: y0 - h, width: 2, height: h };
              for (const [a, val] of Object.entries(at)) if (r.getAttribute(a) !== String(val)) r.setAttribute(a, val);
              r.classList.toggle('on', i < lit); });
            continue;
        }
        bars?.remove();
        let batt = g.querySelector(`:scope > g.plc-batt[data-k="${k}"]`);
        const pct = !held && vis && sh.battery?.[k] ? BUS.vals[id]?.[k] : undefined;
        if (typeof pct === 'number') {
            x?.remove();
            if (!batt) { batt = svgEl('g', 'plc-batt'); batt.dataset.k = k; batt.appendChild(svgEl('title', '')); for (const c of ['plc-batt-body', 'plc-batt-tip', 'plc-batt-fill']) batt.appendChild(svgEl('rect', c)); g.appendChild(batt); }
            const b = boxOf(body), p = Math.max(0, Math.min(100, pct)), x0 = b.x + b.w / 2 - 5.5, y0 = k ? b.y + 3 : b.y + b.h - 8, lvl = p >= 50 ? 'hi' : p >= 20 ? 'mid' : 'lo';
            const want = `plc-batt plc-batt-${lvl}`, tip = `заряд батареї ${Math.round(p)} %`;
            if (batt.getAttribute('class') !== want) batt.setAttribute('class', want);
            if (batt.firstChild.textContent !== tip) batt.firstChild.textContent = tip;
            const put = (r, at) => { for (const [a, val] of Object.entries(at)) if (r.getAttribute(a) !== String(val)) r.setAttribute(a, val); };
            put(batt.querySelector('.plc-batt-body'), { x: x0, y: y0, width: 9.5, height: 5.5, rx: 1 });
            put(batt.querySelector('.plc-batt-tip'), { x: x0 + 9.5, y: y0 + 1.75, width: 1.2, height: 2 });
            put(batt.querySelector('.plc-batt-fill'), { x: x0 + 1.25, y: y0 + 1.25, width: Math.round(Math.max(0.8, 7 * p / 100) * 100) / 100, height: 3 });
            continue;
        }
        batt?.remove();
        if (v === undefined) { x?.remove(); continue; }
        if (!x) { x = svgEl('text', 'plc-val'); x.dataset.k = k; x.setAttribute('text-anchor', 'middle'); g.appendChild(x); }
        const b = boxOf(body), tx = String(b.x + b.w / 2), ty = String(k ? b.y + 8 : b.y + b.h - 3);
        if (x.getAttribute('x') !== tx) x.setAttribute('x', tx);
        if (x.getAttribute('y') !== ty) x.setAttribute('y', ty);
        const s = !held && sh.tail?.[k] ? tailText(v) : valText(v);
        if (x.textContent !== s) x.textContent = s;
      }
      if (sh.lamp < 0 && sh.hold < 0) return;
      d = g.querySelector(':scope > circle.plc-dot');
    }
    if (!d) { d = svgEl('circle', 'plc-dot' + (kontur ? ' plc-kontur' : '')); d.setAttribute('r', kontur ? 3 : 2.5); g.appendChild(d); }
    const b = boxOf(body), k = kontur ? 7 : 5, cx = String(b.x + b.w - k), cy = String(b.y + k);
    if (d.getAttribute('cx') !== cx) d.setAttribute('cx', cx);
    if (d.getAttribute('cy') !== cy) d.setAttribute('cy', cy);
    const st = sh && sh.state >= 0 ? BUS.st[id] : sh && sh.hold >= 0 && (BUS.hold[id] === 0 || BUS.hold[id] === 1) ? BUS.hold[id] : undefined;
    for (const k of [0, 1, 2, 3]) d.classList.toggle('plc-s' + k, st === k);
    d.classList.toggle('plc-on', st === undefined && (kontur || !!BUS.on[id] || now - (BUS.act[id] || 0) < BUS_ACT));
  });
}
const busDraw = () => { if (!BUS.raf) BUS.raf = requestAnimationFrame(busDots); };
const PLUGOF = {};
function missOf(group) {
  const g = G[group], s = new Set();
  if (!g) return s;
  for (const [n, cls] of g.miss || []) { const id = g.byN[n]; if (id && DEV[typeOf(group, id)]?.id === cls) s.add(id); }
  if (g.plat !== 'esp8266') return s;
  const d = descOf(group), kc = kcOf(group), mine = !!PLUGS && !ADDR[group];
  for (const i of sota.list(group)) {
    const c = i.id !== 'main' && DEV[i.type];
    if (!c) continue;
    const plug = c.stub ? c.id : PLUGOF[i.type];
    if (Array.isArray(kc) ? !kc.includes(c.id) : (!!d && !!c.only) || (plug !== undefined && mine && !PLUGS.has(plug))) s.add(i.id);
  }
  return s;
}
function missDots() {
  missDraw.raf = 0;
  const s = shown(), field = s?.i.type === 'logiceditor' ? s.i.dom : null;
  if (!field) return;
  const set = missOf(s.group);
  field.querySelectorAll('rect[id$="_body"]').forEach((body) => {
    const g = body.parentNode, id = body.id.slice(0, -5);
    let m = g.querySelector(':scope > path.plc-miss'), t = g.querySelector(':scope > title.plc-miss');
    if (!set.has(id)) { m?.remove(); t?.remove(); return; }
    if (!t) { t = svgEl('title', 'plc-miss'); t.textContent = 'на пристрої цього класу немає'; g.insertBefore(t, g.firstChild); }
    if (!m) { m = g.appendChild(svgEl('path', 'plc-miss')); m.setAttribute('d', 'M.5 3.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M1.4 5.6L5.6 1.4'); }
    const b = boxOf(body), tr = `translate(${b.x + 2.5} ${b.y + b.h - 9.5})`;
    if (m.getAttribute('transform') !== tr) m.setAttribute('transform', tr);
  });
}
function missDraw() { if (!missDraw.raf && globalThis.requestAnimationFrame) missDraw.raf = requestAnimationFrame(missDots); }
const BUS_SHOW = {};
const showOf = (type) => (BUS_SHOW[type] ||= (() => { let d = {}; try { d = JSON.parse(__VF[type + '/edit.json'] || '{}').debug || {}; } catch (e) { d = {}; }
  const at = (n) => (DEV[type]?.slots ||  webSlots(type) ||  []).indexOf(n);
  return { units: (d.values || []).slice(0, 2).filter((n) => at(n) >= 0).map((n) => String(d.units?.[n] || '')), fixed: String(d.fixed || ''), bars: (d.values || []).slice(0, 2).filter((n) => at(n) >= 0).map((n) => (d.bars || []).includes(n)), battery: (d.values || []).slice(0, 2).filter((n) => at(n) >= 0).map((n) => (d.battery || []).includes(n)), tail: (d.values || []).slice(0, 2).filter((n) => at(n) >= 0).map((n) => (d.tail || []).includes(n)),
    lamp: d.lamp ? at(d.lamp) : -1, values: (d.values || []).slice(0, 2).map(at).filter((i) => i >= 0), when: String(d.when || ''), state: d.state ? at(d.state) : -1, hold: d.hold ? at(d.hold) : -1, held: (d.held || []).slice(0, 2).map(at).filter((i) => i >= 0), off: d.off ? at(d.off) : -1, lampOn: typeof d.lampOn === 'string' ? d.lampOn : null }; })());
function busVal(id, type, sl, v) {
  const s = showOf(type), k = s.values.indexOf(sl);
  if (sl === s.state && typeof v === 'number') BUS.st[id] = v;
  if (s.held.includes(sl)) (BUS.raw[id] ||= {})[sl] = v;
  if (sl === s.hold && typeof v === 'number') BUS.hold[id] = v;
  if (sl === s.off) BUS.hid[id] = v === true || (typeof v === 'number' && v !== 0);
  if (sl === s.lamp) BUS.on[id] = s.lampOn !== null ? v === s.lampOn : v === true || (typeof v === 'number' && v !== 0);
  else if (k >= 0 && v !== null && v !== undefined && v !== '') (BUS.vals[id] ||= {})[k] = v;
}
async function busSeed(group) {
  const recs = await post(group, [{ op: 'QUERY', sel: 0, values: [] }]).catch(() => []), types = Object.fromEntries(sota.list(group).map((x) => [x.id, x.type]));
  if (BUS.group !== group) return;
  let n = 0;
  for (const r of recs) {
    if (r.op !== 'CLASS' && r.op !== 'WIRE' && r.op !== 'UNMAKE') continue;
    n++;
    const id = r.op === 'CLASS' ? G[group]?.byN[n] : '';
    if (!id || !types[id]) continue;
    const had = { ...BUS.vals[id] }, lit = BUS.on[id];
    for (const [sl, v] of r.pairs) { busVal(id, types[id], sl, v); toolFeed(group, id, DEV[types[id]]?.slots?.[sl], v); }
    if (BUS.vals[id]) Object.assign(BUS.vals[id], had);
    if (lit !== undefined) BUS.on[id] = lit;
  }
  busDraw();
}
function busAct(id) {
  BUS.act[id] = Date.now();
  busDraw();
  setTimeout(busDraw, BUS_ACT + 30);
}
function busRun(wire) {
  const layer = wire?.parentNode, len = wire?.getTotalLength?.() || 0;
  if (!layer || !len || layer.querySelectorAll(`circle.plc-run[data-wire="${wire.id}"]`).length >= BUS_TRAIN) return;
  const dot = svgEl('circle', 'plc-run'), t0 = performance.now(), ms = Math.max(220, Math.min(1400, len / BUS_SPEED));
  dot.setAttribute('r', 2.2); dot.dataset.wire = wire.id;
  layer.appendChild(dot);
  const step = (t) => {
    const k = (t - t0) / ms;
    if (k >= 1 || !wire.isConnected || BUS.group === '') return dot.remove();
    const p = wire.getPointAtLength(len * k);
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
    requestAnimationFrame(step);
  };
  step(t0);
}
function busSync() {
  for (const h of Object.values(EXTLIVE)) h?.leave?.(shown()?.group);
  const at = shown(), g = at?.group, web = !!g && G[g]?.plat === 'web';
  const far = !!g && !!ADDR[g] && ADDR[g] !== PICK && !!BOARD?.relay && !DOWN[ADDR[g]];
  const want = DBG === 'on' && at?.i?.type === 'logiceditor' && g && !KIDS[g]?.mono && (web || (G[g]?.plat === 'esp8266' && (!ADDR[g] || far))) ? g : '';
  document.querySelectorAll('.sota-logiceditor').forEach((e) => e.classList.toggle('plc-debug', !!want));
  if (want === BUS.group) { toolsStale(); return void (want && busDraw()); }
  if (BUS.off) { try { BUS.off(); } catch (e) {   } }
  BUS.group = want; BUS.off = null; BUS.on = {}; BUS.act = {}; BUS.seen = {}; BUS.vals = {}; BUS.st = {}; BUS.hold = {}; BUS.raw = {}; BUS.hid = {};
  toolsStale();
  BUS.obs?.disconnect(); BUS.obs = null;
  clearInterval(BUS.ask); BUS.ask = 0;
  document.querySelectorAll('.plc-val, .plc-bars, .plc-batt, .plc-dot, .plc-run').forEach((e) => e.remove());
  if (!want) return;
  BUS.off = __plc.live().sub('/~/bus/' + encodeURIComponent(want), (b) => busRecs(want, b));
  const root = document.querySelector('.sota-logiceditor');
  if (root) { BUS.obs = new MutationObserver(busDraw); BUS.obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['width', 'height'] }); }
  busDraw();
  if (!web) return void busSeed(want);
  const path = '/~/bus/' + encodeURIComponent(want), ask = () => { try { __plc.live().say(path, encode({ op: 'QUERY', sel: 1, values: [] })); } catch (e) {   } };
  setTimeout(() => { if (BUS.group === want) ask(); }, 400);
  if (KIDS[want]?.sub && sota.busTap) { const offTap = sota.busTap(want), off0 = BUS.off; BUS.off = () => { offTap(); off0?.(); }; }
  if (KIDS[want]?.sub) setTimeout(() => { if (BUS.group === want) { try { __plc.live().say(path, encode({ op: 'QUERY', sel: 2, values: [] })); } catch (e) {   } } }, 700);
  if (sota.busLive?.(want)) { for (const [id, name, v] of sota.busSnap(want)) { const type = sota.list(want).find((x) => x.id === id)?.type, sl = type ? webSlots(type).indexOf(name) : -1; if (sl >= 0) busVal(id, type, sl, v); } busDraw(); }
  BUS.ask = setInterval(ask, 10000);
}
const hot = (el, ms = 450) => { if (!el) return; el.classList.add('plc-hot'); clearTimeout(el.__plcHot); el.__plcHot = setTimeout(() => el.classList.remove('plc-hot'), ms); };
const portEl = (id, label) => { const n =  [...document.querySelectorAll('.sota-logiceditor [id]')].find((x) => x.id === id) ||  document.getElementById(id); return n ? [...n.querySelectorAll('path[data-label]')].find((p) => p.dataset.label === label) || null : null; };
function busRecs(group, b) {
  const g = G[group];
  if (!g || BUS.group !== group) return;
  window.__plcBus?.(group, b);
  for (const r of unpack(b)) {
    const wid = r.pairs?.find(([k]) => k === 2)?.[1], wname = r.pairs?.find(([k]) => k === 3)?.[1];
    if (r.op === 'INVOKE' && !r.ref && typeof wid === 'string' && typeof wname === 'string') {
      if (!sota.list(group).some((x) => x.id === wid)) continue;
       {
        const val = r.pairs.find(([k]) => k === 0), type = sota.list(group).find((x) => x.id === wid).type, sl = val ? webSlots(type).indexOf(wname) : -1;
        if (sl >= 0) busVal(wid, type, sl, webYes(val[1]));
      }
      const port = portEl(wid, wname), wire = document.getElementById(lidOf(wid, wname));
      toolBus(group, wid, wname, port?.dataset.side === 'L' ? 'call' : 'event', r.pairs.find(([k]) => k === 0)?.[1]);
      if (port?.dataset.side !== 'L') toolFeed(group, wid, wname, r.pairs.find(([k]) => k === 0)?.[1]);
      busAct(wid);
      hot(port);
      if (wire && port?.dataset.side !== 'L') busRun(wire);
      continue;
    }
    if (r.op === 'QUERY') continue;
    const id = r.ref ? g.byN[r.ref] : 'main', node = id && sota.list(group).find((x) => x.id === id);
    if (!node) continue;
    const c = DEV[node.type], brd = KIDS[id]?.parent === group && (node.type === 'web' || node.type === 'esp8266') ? cpts(id) : node.type === 'teleport' ? ports(group, id) : null;
    if (r.op === 'INVOKE') {
      const ev = r.pairs.some(([k, v]) => k === 1 && v === true);
      const name = id === 'main' ? (ev ? own(group).L : own(group).R)?.[r.point] : brd ? (ev ? brd.R[r.point] : brd.L[r.point - (node.type === 'web' || node.type === 'teleport' ? 8 : 0)]) : ev ? c?.events?.[r.point] : c?.points?.[r.point];
      if (id !== 'main') busAct(id);
      if (name) { hot(portEl(id === 'main' ? aiFrame(group) : id, name)); if (ev) busRun(document.getElementById(lidOf(id, name))); }
      if (name) toolBus(group, id, name, ev ? 'event' : 'call', r.pairs.find(([k]) => k === 0)?.[1]);
      if (name && ev) toolFeed(group, id, name, r.pairs.find(([k]) => k === 0)?.[1]);
    } else if (r.op === 'CHANGE' && id !== 'main') {
      for (const [sl, v] of r.pairs) { busVal(id, node.type, sl, v); toolFeed(group, id, c?.slots?.[sl], v); toolBus(group, id, c?.slots?.[sl], 'var', v); }
      busAct(id);
    }
  }
}
const EXT = {}, EXTLIVE = {}, EXTBAD = {};
let extTry = 0;
const extName = (type) => { const n = Object.values(__EDIT[type] || {}).find((f) => f && typeof f.ide === 'string')?.ide || ''; return /^[a-z0-9][a-z0-9_-]{0,30}$/.test(n) ? n : ''; };
function extOf(type) {
  const n = extName(type);
  if (!n || Date.now() - (EXTBAD[n] || 0) < 10000) return null;
  const ver = __plc.ver || '', again = extTry ? `${ver ? '&' : '?'}r=${extTry}` : '';
  return (EXT[n] ||= import(`/index/${n}/ide.js${ver}${again}`)
    .then((m) => (EXTLIVE[n] = m.attach({ G, DEV, post, failed, note, node, argsOf, typeOf, silent, inspRefresh, sota, shown })))
    .catch(() => { delete EXT[n]; EXTBAD[n] = Date.now(); extTry++; note(`для «${type}» на пристрої немає файла /index/${n}/ide.js: перелік і дії деталі недоступні — поставте її з магазину знову або оновіть пристрій`, true); return null; }));
}
const extEdit = async (type, group, edit, id) => { const h = await extOf(type); return h?.edit ? h.edit(type, group, edit, id) : edit; };
function extCart(group, id, cart) {
  const type = typeOf(group, id), n = extName(type);
  if (!n) return cart;
  if (EXTLIVE[n]) return EXTLIVE[n].cart ? EXTLIVE[n].cart(group, id, cart) : cart;
  const p = extOf(type);
  if (p) void p.then((h) => { if (h) out(group, id, cart); });
  return null;
}
let LINKSEL = '';
let PROTO = [], CHAN = [], NEWV = {}, LINKBUSY = false;
const LINK_SLOTS = [242, 243, 244, 245];
const linkKinds = () => __TABLE.filter((c) => c.platform === 'esp8266' && c.link && boardFits(c.name));
const kindOf = (scheme) => __TABLE.find((c) => c.platform === 'esp8266' && c.link === scheme);
const linkForm = (c) => { try { return JSON.parse((c && __VF[c.name + '/edit.json']) || '{}'); } catch (e) { return {}; } };
const linkTitle = (scheme) => linkForm(kindOf(scheme)).title || ({ ws: 'WS', webdav: 'WebDAV' })[scheme] || scheme;
const LINK_STATE = (st) => (st === 2 ? 'з\'єднано' : st === 1 ? 'з\'єднуюсь…' : st === 0 || st === undefined ? 'не налаштовано' : st === -1 ? 'сервер не відповідає' : st === -2 ? 'з\'єднання обірвалось' : st === -4 ? 'сервер мовчить' : st === -5 ? 'немає пам\'яті'
  : st === -6 ? 'бібліотеки протоколу немає на пристрої' : st === -7 ? 'бібліотека не прийняла адресу' : st <= -10 ? 'сервер відмовив у вході' : 'помилка ' + st);
const addrParts = (addr) => { const i = addr.indexOf(':'), scheme = addr.slice(0, i), rest = addr.slice(i + 1), at = rest.lastIndexOf('@');
  if (at < 0) return { scheme, user: '', pass: '', where: rest };
  const cred = rest.slice(0, at), c = cred.indexOf(':');
  return { scheme, user: c < 0 ? cred : cred.slice(0, c), pass: c < 0 ? '' : cred.slice(c + 1), where: rest.slice(at + 1) }; };
const addrOf = (scheme, x) => `${scheme}:${x.user || x.pass ? x.user + (x.pass ? ':' + x.pass : '') + '@' : ''}${x.where}`;
const netIn = (d) => {
  PROTO = (d?.proto || []).map((x) => ({ slot: +x.slot, state: +x.state, addr: addrOf(String(x.scheme || ''), { user: String(x.user || ''), pass: '*', where: String(x.to || '') }) }));
  CHAN = (d?.chan || []).map((x) => ({ state: +x.state, name: String(x.name || ''), info: String(x.info || '') })); };
const netLoad = async () => { boardAt = null; await boardLoad(); };
const CHAN_T = { wifi: 'Wi-Fi', uart: 'UART', lora: 'LoRa', eth: 'Ethernet', lte: 'LTE', bt: 'Bluetooth' };
const chanLabel = (c) => { const t = CHAN_T[c.name] || c.name;
  if (c.state === -9) return `${t} — заготовка: кадри цим каналом ще не носяться`;
  const sp = c.info.lastIndexOf(' '), net = sp < 0 ? c.info : c.info.slice(0, sp), ip = sp < 0 ? '' : c.info.slice(sp + 1);
  return `${t}${net ? ' — ' + net : ''}${ip ? ' · ' + ip : ''} · ${c.state === 2 ? 'на зв\'язку' : c.state === 1 ? 'своя точка доступу' : 'немає мережі'}`; };
let CHANSEL = '';
async function linkFields() {
  await netLoad();
  const slot = +(/^a:(\d+)$/.exec(LINKSEL)?.[1] || 0), neu = /^new:(.+)$/.exec(LINKSEL)?.[1], sel = slot && PROTO.find((x) => x.slot === slot);
  if ((slot && !sel) || (neu && !DEV[neu]?.link) || (/^b:/.test(LINKSEL) && !PROTO.some((x) => !x.slot && 'b:' + addrParts(x.addr).scheme === LINKSEL))) LINKSEL = '';
  const rows = PROTO.map((x) => { const p = addrParts(x.addr);
    return x.slot ? { value: 'a:' + x.slot, label: `${linkTitle(p.scheme)} — ${p.user ? p.user + '@' : ''}${p.where} · ${LINK_STATE(x.state)}`, del: true } : { value: 'b:' + p.scheme, label: `${linkTitle(p.scheme)} — у ядрі · працює` }; });
  if (LINKSEL.startsWith('new:')) rows.push({ value: LINKSEL, label: `${linkTitle(DEV[neu].link)} — нова адреса: заповніть «куди»` });
  const F = { link: { label: 'Протоколи', type: 'device', description: 'Чим пристрій говорить — програмна частина зв\'язку. WS і WebDAV несе ядро: ними працюють сторінки у своїй мережі. Решта — адреси контуру (протокол і куди): так пристрій досяжний поза своєю мережею. Бібліотека протоколу ставиться на плату сама, щойно адресу задано; адрес може бути до чотирьох',
    options: [{ value: '', label: '— оберіть, щоб налаштувати —' }, ...rows, { value: '+', label: 'Додати…' }] } };
  const patch = { link: LINKSEL };
  if (LINKSEL === '+') {
    F.linkkind = { label: 'Протокол', type: 'select', default: '', description: 'Протоколи, які ця плата потягне. Поки протокол не вибрано й адресу не задано, на пристрої він місця не займає',
      options: [{ value: '', label: '— оберіть протокол —' }, ...linkKinds().map((c) => ({ value: c.name, label: linkForm(c).title || c.link }))] };
    patch.linkkind = '';
  } else if (LINKSEL && LINKSEL === (sel ? 'a:' + slot : 'new:' + neu)) {
    const c = sel ? kindOf(addrParts(sel.addr).scheme) : DEV[neu], now = sel ? addrParts(sel.addr) : { where: NEWV.where || '', user: NEWV.user || '' };
    const form = linkForm(c).fields || { where: { label: 'Куди', type: 'text', default: '' }, user: { label: 'Користувач', type: 'text', default: '' }, pass: { label: 'Секрет', type: 'password', default: '' } };
    for (const [k, f] of Object.entries(form)) { F['link_' + k] = { ...f }; patch['link_' + k] = f.type === 'password' ? '' : String(now[k] ?? f.default ?? ''); }
  }
  if (CHAN.length) {
    if (!CHAN.some((c) => c.name === CHANSEL)) CHANSEL = (CHAN.find((c) => c.state > 0) || CHAN[0]).name;
    F.chan = { label: 'Канали', type: 'select', default: CHANSEL, description: 'Чим байти їдуть фізично — апаратна частина зв\'язку. Wi-Fi: ним працюють WS, WebDAV і всі протоколи; мережу задають у «Налаштуваннях». UART — заготовка: канал оголошено в ядрі, кадри ним ще не носяться. Сюди ж стануть LoRa, Ethernet, LTE, Bluetooth',
      options: CHAN.map((c) => ({ value: c.name, label: chanLabel(c) })) };
    patch.chan = CHANSEL;
  }
  const m = mainOf(ROOT), cur = { ...m?.vars, ...m?.args };
  if (Object.entries(patch).some(([k, v]) => String(cur[k] ?? '') !== String(v))) await silent(ROOT, { main: { '@c': 'u', ...patch } });
  return F;
}
function linkEdit(cart) {
  if ('chan' in cart && CHAN.some((c) => c.name === cart.chan)) CHANSEL = String(cart.chan);
  if ('link' in cart && String(cart.link || '') !== LINKSEL) { LINKSEL = String(cart.link || ''); NEWV = {}; inspRefresh(); return; }
  if (cart.linkkind && DEV[cart.linkkind]?.link) { LINKSEL = 'new:' + cart.linkkind; NEWV = {}; inspRefresh(); return; }
  const neu = /^new:(.+)$/.exec(LINKSEL)?.[1], slot = +(/^a:(\d+)$/.exec(LINKSEL)?.[1] || 0), cur = slot ? PROTO.find((x) => x.slot === slot) : null;
  if (LINKBUSY || (!neu && !cur) || !Object.keys(cart).some((k) => k.startsWith('link_'))) return;
  const old = cur ? addrParts(cur.addr) : { scheme: DEV[neu].link, user: NEWV.user || '', pass: '', where: NEWV.where || '' };
  const val = (k) => ('link_' + k in cart ? String(cart['link_' + k] ?? '').trim() : null);
  const where = val('where') ?? old.where, user = val('user') ?? old.user, typed = val('pass') || (neu ? NEWV.pass || '' : '');
  if (where === old.where && user === old.user && !val('pass') && (cur || !where)) return;
  const bad = (t) => { note(t, true); inspRefresh(); };
  if (/\s/.test(where + user + typed) || where.includes('@') || user.includes(':')) return bad('адреса: без пробілів; у «куди» не буває «@», у користувача — «:»');
  if (neu) NEWV = { where, user, pass: typed };
  if (!where) return cur ? bad('«куди» не може бути порожнім; щоб прибрати адресу — кошик навпроти неї') : undefined;
  const addr = addrOf(old.scheme, { where, user, pass: typed || (old.pass ? '*' : '') });
  if (addr.length > 110) return bad('адреса задовга (до 110 знаків)');
  LINKBUSY = true;
  chain = chain.then(async () => {
    const c = kindOf(old.scheme), at = slot || LINK_SLOTS.find((s) => !PROTO.some((x) => x.slot === s));
    if (!at) return bad('адрес уже чотири — більше контур не тримає');
    if (c && !(await plugEnsure(c))) return inspRefresh();
    const sec = typed || (old.pass ? '*' : '');
    const val = recBytes([['addr', [[0, old.scheme], ...(user ? [[1, user]] : []), ...(sec ? [[2, sec]] : []), [3, where]]]]);
    if (failed(await post(ROOT, [{ op: 'CHANGE', ref: 0, pairs: [[at, val]] }]))) return bad('пристрій не прийняв адресу');
    G[ROOT].dirty = true; autoMark();
    LINKSEL = 'a:' + at; NEWV = {};
    inspRefresh();
    setTimeout(inspRefresh, 2500);
  }).catch((e) => note(String(e.message || e), true)).finally(() => { LINKBUSY = false; });
}
async function loaderAt() {
  let n = 0;
  if (!KIDS.setup) return 0;
  for (const r of await post('setup', [{ op: 'QUERY', sel: 0, values: [] }], null).catch(() => [])) {
    if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    if (r.op === 'CLASS' && DEV['#' + r.class]?.name === 'loader') return n;
  }
  return 0;
}
async function plugEnsure(c) {
  const L = await loaderAt();
  if (!L) { note('на пристрої немає компонента loader (група setup) — бібліотеку протоколу не поставити', true); return false; }
  const have = (res) => { const v = res.find((r) => r.op === 'CHANGE' && r.ref === L)?.pairs.find(([sl]) => sl === 0)?.[1], q = rows(v);
    return (q || []).map((x) => x[0]).filter((x) => x !== undefined && x !== '').map(Number); };
  if (have(await post('setup', [{ op: 'QUERY', sel: 1, values: [{ ref: L }] }], null)).includes(c.id)) return true;
  const f = await fetch(`/index/${c.name}/${c.name}.plug${__plc.ver || ''}`).catch(() => null);
  if (!f || !f.ok) { note(`файлу бібліотеки «${c.name}» на пристрої немає — додайте протокол із маркетплейсу`, true); return false; }
  const b = new Uint8Array(await f.arrayBuffer());
  let bin = '';
  for (const x of b) bin += String.fromCharCode(x);
  const res = await post('setup', [{ op: 'INVOKE', ref: L, point: 3, pairs: [[0, btoa(bin)]] }, { op: 'QUERY', sel: 1, values: [{ ref: L }] }], null);
  if (failed(res) || !have(res).includes(c.id)) { note(`бібліотека «${linkTitle(c.link)}» на пристрій не стала (немає місця чи пам'яті)`, true); return false; }
  return true;
}
async function linkDel(slot) {
  if (!PROTO.some((p) => p.slot === +slot)) await netLoad();
  const x = PROTO.find((p) => p.slot === +slot), p = x && addrParts(x.addr);
  if (!x || !confirm(`Прибрати адресу «${linkTitle(p.scheme)} — ${p.where}»?\n\nПристрій перестане бути досяжним цим шляхом.`)) return;
  chain = chain.then(async () => {
    if (failed(await post(ROOT, [{ op: 'CHANGE', ref: 0, pairs: [[x.slot, '']] }]))) return;
    G[ROOT].dirty = true; autoMark();
    if (LINKSEL === 'a:' + x.slot) LINKSEL = '';
    inspRefresh();
  }).catch((e) => note(String(e.message || e), true));
}
const NET = {};
const gpText = (v) => { const q = rows(v); if (!q) return '';
  const use = __TABLE.find((c) => c.name === 'use')?.id, u = q.filter((x) => x.cls === use);
  return u.length ? u.filter((x) => x[0] !== undefined).map((x) => +x[0]).join(',') || '-' : ''; };
const recBytes = (rows) => { const parts = rows.map(([c, pairs]) => encode({ op: 'CLASS', class: __TABLE.find((x) => x.name === c).id, pairs })), out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let k = 0; for (const x of parts) { out.set(x, k); k += x.length; } return out; };
const pinned = (ports) => ports.filter((p) => Number.isInteger(p.pin));
const gpins = (group) => { const m = mainOf(group), t = ({ ...m?.vars, ...m?.args }).gports; return t ? new Set(String(t).split(',').map(Number)) : null; };
async function rightsFields(group) {
  const b = await boardFor(group), on = gpins(group);
  return { gmem: { label: 'Памʼять групи, Б', type: 'number' },
    ...(pinned(b?.ports || []).length ? { glimit: { label: 'Обмежити порти', type: 'boolean' } } : {}),
    ...(on && b ? Object.fromEntries(pinned(b.ports).map((p) => ['gp' + p.pin, { label: `Порт «${p.name}»`, type: 'boolean' }])) : {}) };
}
function setRights(group) {
  chain = chain.then(async () => {
    const m = mainOf(group), a = { ...m?.vars, ...m?.args }, bd = await boardFor(group), ports = pinned(bd?.ports || []);
    const pins = !a.glimit ? null : a.gports ? ports.filter((p) => a['gp' + p.pin]).map((p) => p.pin) : ports.map((p) => p.pin);
    const list = pins && (pins.sort((x, y) => x - y).join(',') || '-');
    const val = list && recBytes(pins.length ? pins.map((p) => ['use', [[0, p]]]) : [['use', []]]);
    if (failed(await post(group, [{ op: 'CHANGE', ref: 0, pairs: [[248, val], [249, Math.round(+a.gmem) || 0]] }]))) return;
    await silent(group, { main: { '@c': 'u', gports: list || '', ...Object.fromEntries(ports.map((p) => ['gp' + p.pin, !!pins?.includes(p.pin)])) } });
    G[group].dirty = true; autoMark(); inspRefresh();
  }).catch((e) => note(String(e.message || e), true));
}
function setPeriod(group, want) {
  const per = Math.max(1, Math.min(60000, Math.round(+want) || 1000)), parent = KIDS[group]?.parent;
  chain = chain.then(async () => {
    const N = parent && G[parent]?.ids[group];
    if (N && !failed(await post(parent, [{ op: 'CHANGE', ref: N, pairs: [[2, per]] }]))) G[parent].dirty = true;
    if (!failed(await post(group, [{ op: 'CHANGE', ref: 0, pairs: [[0, per]] }]))) G[group].dirty = true;
  }).catch((e) => note(String(e.message || e), true));
}
const inspRefresh = () => { for (const g of Object.keys(G)) sota.pub(`scope_${g}_ide.insp.refresh`, {}); };
async function deviceNode(group, addr, parent, N) {
  await chain;
  if (KIDS[addr] || G[addr]) { note(`пристрій «${addr}» уже стоїть на полі вузлом — зайдіть у нього`, true); return 'fail'; }
  const res = await post(addr, [{ op: 'QUERY', sel: 0, values: [] }], addr), head = res.find((r) => r.op === 'main');
  if (head?.group !== ROOT) {
    if (!res.some((r) => r.op === 'CLASS' || r.op === 'WIRE')) await post(addr, [{ op: 'UNMAKE', ref: 0 }], addr).catch(() => {});
    note(`пристрій «${addr}» ще не вміє віддавати свою головну схему (старе ядро): на ньому буде окрема група «${group}»`, true);
    return 'old';
  }
  const pos = sota.getEditor?.(parent, group)?.pos;
  if (failed(await post(parent, [{ op: 'CHANGE', ref: N, pairs: [[0, addr], [1, addr]] }]))) return 'fail';
  if (ADDR[group] !== PICK) {
    await post(group, [{ op: 'UNMAKE', ref: 0 }], null).catch(() => {});
    await uplink(IDE, 'forget', { name: group }).catch(() => {});
  }
  await boardLoad();
  if (MYNAME) await post(addr, [{ op: 'CHANGE', ref: 0, pairs: [[250, MYNAME]] }], addr).catch(() => {});
  delete KIDS[group]; delete ADDR[group]; KNOWN.delete(group); LIVE.delete(group);
  if (G[group]) { await sota.unload(group); delete G[group]; }
  await reloadGroup(parent);
  if (pos) sota.setEditor?.(parent, addr, { pos });
  G[parent].dirty = true;
  autoMark(); inspRefresh();
  note(`«${addr}»: вузол показує схему самого пристрою — подвійний клац заходить у неї; збережіть проєкт`);
  return 'ok';
}
async function setDevice(group, want, own) {
  const now = ADDR[group] || '', addr = String(want || ''), parent = KIDS[group]?.parent, N = parent && G[parent]?.ids[group];
  if (addr === now) return;
  const back = async () => { await silent(group, { main: { '@c': 'u', address: now } }); if (parent) await silent(parent, { [group]: { '@c': 'u', address: now } }); inspRefresh(); };
  if (addr === '+') { await back(); return void deviceDialog(); }
  if (!N) { await back(); return void note('пристрій задають групі, яка має вузол на полі іншої групи', true); }
  if (sota.list(group).some((i) => i.id !== 'main')) { await back(); return void note(`у групі «${group}» вже є компоненти: перенести її на інший пристрій поки не можна — оберіть пристрій для нової порожньої групи`, true); }
  if (addr && addr !== PICK && (!now || now === PICK) && !HOME && !own) {
    const how = await deviceNode(group, addr, parent, N).catch((e) => { note(`«${addr}»: ${e.message || e}`, true); return 'fail'; });
    if (how === 'fail') await back();
    if (how !== 'old') return;
  }
  try {
    await chain;
    await post(group, [{ op: 'QUERY', sel: 0, values: [] }], addr || null);
    await post(group, [{ op: 'UNMAKE', ref: 0 }], now || null).catch(() => {});
    if (now) await remoteFsCall(now, 1, group).catch(() => false); else await uplink(IDE, 'forget', { name: group });
    if (addr) ADDR[group] = addr; else delete ADDR[group];
    if (failed(await post(parent, [{ op: 'CHANGE', ref: N, pairs: [[1, addr]] }]))) throw new Error('вузол групи не прийняв адресу');
    G[parent].dirty = true; G[group].dirty = true;
    G[group].n = 1; G[group].ids = {}; G[group].wires = {}; G[group].byN = { 0: 'main' };
    LIVE.add(group);
    await silent(parent, { [group]: { '@c': 'u', address: addr } });
    sota.setEditor?.(parent, group, { icon: null });
    inspRefresh();
    note(addr ? `група «${group}» тепер на пристрої «${addr}»: збережіть проєкт` : `група «${group}» тепер на цьому пристрої: збережіть проєкт`);
  } catch (e) { if (now) ADDR[group] = now; else delete ADDR[group]; await back(); note(`групу «${group}» на «${addr || 'цей пристрій'}» перенести не вдалось: ${e.message || e}`, true); }
}
let MK_OK = false, MK_T = 0, MK_WAIT = 0, MK_FAIL = 0 , MK_WHY = '' ;
async function marketCheck() {
  let ok = false, none = !G.setup && !KIDS.setup, fail = false , why = '' ;
  for (const u of none ? [] : await aiRepos().catch(() => { fail = true; return []; })) {
     const host = u.split('/')[2], bare = `Магазин недоступний: у ${host} немає каталогу компонентів`;
    try {
      const r = await fetch((u.endsWith('/') ? u : u + '/') + 'data/index/index.json', { signal: AbortSignal.timeout(5000), cache: 'no-cache' });
      if (r.ok && ((await r.json()).entities || []).some((e) => e.type === 'repository')) { ok = true; break; }
       why ||= r.ok ? bare : `Магазин недоступний: ${host} відповів помилкою ${r.status}`;
    }
    catch (e) {  why ||= e.name === 'SyntaxError' ? bare : `Магазин недоступний: ${host} не відповідає — перевірте інтернет`;    }
  }
  MK_OK = ok;
   const mine = MK_WHY && noteNow === MK_WHY;
  MK_WHY = ok ? '' : none || fail ? 'Магазин недоступний: налаштування пристрою не відкрились' : why || 'Магазин недоступний: немає репозиторію. Додайте його в «Налаштуваннях», вкладка «Магазин і оновлення»';
  if (mine && MK_WHY !== noteNow) { if (MK_WHY) note(MK_WHY, true); else showNote(''); }
  globalThis.document?.body?.classList.toggle('plc-market-off', !ok);
  if (!none) MK_WAIT = 0;
  if (!fail) MK_FAIL = 0;
  const soon = ok ? 0 : none && MK_WAIT++ < 60 ? 1000 : fail && MK_FAIL++ < 6 ? 5000 : 0;
  globalThis.clearTimeout?.(MK_T);
   if (soon)  MK_T = globalThis.setTimeout?.(marketCheck, soon || 60000);
}
globalThis.document?.body?.classList.add('plc-market-off');
MK_T = globalThis.setTimeout?.(marketCheck, 2500);
globalThis.addEventListener?.('focus', () => marketCheck());
 globalThis.addEventListener?.('online', () => marketCheck());
async function marketDialog() {
   if (!MK_OK) { if (MK_WHY) note(MK_WHY, true); const was = noteNow; await marketCheck(); return void (MK_WHY && noteNow !== MK_WHY && (noteNow === was || !noteNow) && note(MK_WHY, true)); }
  if (!MK_OK) return;
  const g = shown()?.group || ROOT, base = G[g]?.plat || KIDS[g]?.plat || 'esp8266', scope = `scope_${g}_ide`;
  const board = base === 'esp8266' && !ADDR[g] ? String((await boardLoad().catch(() => null))?.board || '') : '';
  const plat = board || base;
  sota.pub(`${scope}.mktWin.setContent`, { html: `<iframe src="/market/?platform=${encodeURIComponent(plat)}"></iframe>` });
  sota.pub(`${scope}.mktWin.open`, {});
}
window.__sotaDevDel = async (name) => {
  { const h = EXTLIVE[extName(INSP.type)]; if (h?.devDel) return h.devDel(INSP.group, INSP.id, String(name)); }
  if (/^a:\d+$/.test(String(name))) return linkDel(String(name).slice(2));
  if (isMapType(INSP.type) && mapTables(INSP.group).has(String(name))) return mapDel(INSP.group, String(name));
  if (!name || !confirm(`Видалити пристрій «${name}» з переліку?\n\nГрупи, що живуть на ньому, втратять звʼязок, доки його не додадуть знову.`)) return;
  let n = 0, at = 0;
  for (const r of await post('setup', [{ op: 'QUERY', sel: 0, values: [] }], null).catch(() => [])) {
    if (r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE') n++;
    if (r.op === 'CLASS' && DEV['#' + r.class]?.name === 'devices') { at = n; break; }
  }
  if (!at) return void note('на пристрої немає компонента devices — видалити нічим', true);
  const res = await post('setup', [{ op: 'CHANGE', ref: at, pairs: [[0, name]] }, { op: 'INVOKE', ref: at, point: 1, pairs: [] }], null).catch(() => null);
  if (!res || failed(res) || (await devList()).some((d) => d.name === name)) return void note(`пристрій «${name}» не видалено: плата відмовила`, true);
  note(`пристрій «${name}» прибрано з переліку`);
  delete FARB[name]; delete FARQ[name];
  inspRefresh();
};
const SCH = { group: '', id: '' };
function rowsDef(type, a) {
  const f = Object.values(__EDIT[type] || {}).find((x) => x?.type === 'rows') || {}, of = (o) => (o && typeof o === 'object' ? o[a[f.by]] ?? Object.values(o)[0] : o) || '';
  return { cols: of(f.cols), hint: of(f.hint), check: [].concat(of(f.check) || []) };
}
function rowsCheck(host, def) {
  const bad = [], cols = String(def.cols).split('|'), hint = String(def.hint).split('|');
  document.querySelectorAll(`.${host} .rows-row`).forEach((r, i) => {
    const ins = [...r.querySelectorAll('input')], blank = ins.every((x) => !x.value.trim());
    ins.forEach((inp, c) => { const ok = blank || !def.check[c] || new RegExp(def.check[c]).test(inp.value.trim()); inp.classList.toggle('plc-bad', !ok); if (!ok) bad.push([i, c]); });
  });
  const note = document.querySelector(`.${host}-note`);
  if (note) note.textContent = bad.length ? `Рядок ${bad[0][0] + 1}, «${cols[bad[0][1]]}»: пишіть як «${hint[bad[0][1]] || '…'}»${bad.length > 1 ? ` (і ще ${bad.length - 1})` : ''} — таблицю не записано` : '';
  return !bad.length;
}
const RWIN = {};
function rowsClose(win) {
  const w = RWIN[win];
  if (!w) return;
  delete RWIN[win];
  sota.unsub(`${w.scope}.${w.cube}.change`, w.fn);
  void sota.dna({ [w.scope]: { [w.cube]: { '@c': 'd' } } });
  sota.pub(`${w.scope}.${win}.setContent`, { html: '' });
}
async function rowsOpen(win, cube, host, title, group, o) {
  rowsClose(win);
  const scope = `scope_${shown()?.group || group}_ide`;
  await sota.resolve('rows').catch(() => null);
  sota.pub(`${scope}.${win}.setContent`, { html: o.html || `<div id="${host}" class="plc-sch"></div>` });
  sota.pub(`${scope}.${win}.open`, {});
  await sota.dna({ [scope]: { [cube]: { '@c': 'c', '@k': 'rows', main_id: host, cols: o.cols, hint: o.hint, data: o.data, ...(o.pick ? { pick: o.pick } : {}) } } });
  const fn = (m) => { if (typeof m?.value === 'string') o.change(m.value); };
  RWIN[win] = { scope, cube, fn };
  sota.sub(`${scope}.${cube}.change`, fn);
  for (const head of document.querySelectorAll('.sota-window-overlay .sota-window-head')) {
    const t = head.querySelector('.sota-window-title')?.textContent;
    if ((t !== title  && t !== TR(title) ) || head.__plcRows) continue;
    head.__plcRows = true;
    head.parentElement.classList.add('plc-narrow');
    head.querySelector('.sota-window-close')?.addEventListener('click', () => rowsClose(win));
  }
}
function schedClose() { rowsClose('schWin'); SCH.id = ''; }
async function schedDialog(group, id) {
  const node = sota.list(group).find((i) => i.id === id);
  if (!node || node.type !== 'schedule' || roStop(group)) return;
  const a = { ...node.vars, ...node.args }, def = rowsDef('schedule', a);
  await rowsOpen('schWin', 'schRows', 'plc-sch', 'Розклад', group, { cols: def.cols, hint: def.hint, data: String(a.rows ?? ''),
    html: '<div class="plc-sch plc-mapbox"><div id="plc-sch" class="plc-maprows"></div><div class="plc-sch-note"></div></div>',
    change: (text) => { if (rowsCheck('plc-sch', def)) void sota.dna({ [group]: { [id]: { '@c': 'u', rows: text } } }); } });
  rowsCheck('plc-sch', def);
  Object.assign(SCH, { group, id });
}
const isSvcType = (type) => !!__EDIT[type]?.svc;
const svcList = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
const SVCN = {};
const svcLabel = (type) => {  if (inLang(PNAME[type])) return inLang(PNAME[type]);
  try { return JSON.parse(__VF[type + '/edit.json'] || '{}').label || type; } catch (e) { return type; } };
function svcActs() {
  const out = [];
  for (const g of Object.keys(G)) if (G[g].plat === 'esp8266') for (const i of sota.list(g) || []) if (isSvcType(i.type)) out.push({ g, id: i.id, type: i.type, a: argsOf(i) });
  return out;
}
function svcScan() { for (const g of Object.keys(G)) if (G[g].plat === 'esp8266') for (const i of sota.list(g) || []) if (i.type === 'service') SVCN[g + '/' + i.id] = String(argsOf(i).name || ''); }
const svcMembers = (name) => svcActs().filter((x) => svcList(x.a.svc).includes(name));
const svcText = (name) => svcMembers(name).map((x) => `${x.g}/${x.id}\t${x.a.svcoff ?? 0}\t${x.a.svcon ?? 1}`).join('\n');
const svcPick = (group) => svcActs().map((x) => { const far = !sameDev(x.g, group); return `${x.g}/${x.id}\t${x.id} · ${svcLabel(x.type)} · ${x.g}${far ? ' ' +  TR( '— інша плата, згодом' )  : ''}\t${far ? '-' : ''}`; }).join('\n');
const svcPut = (x, carts) => sota.dna({ [x.g]: { [x.id]: { '@c': 'u', ...carts } } });
function svcApply(group, name, text) {
  const want = new Map(), all = svcActs(), num = (t) => (/^-?\d+$/.test(String(t ?? '').trim()) ? +String(t).trim() : null);
  for (const l of String(text || '').split('\n')) { const [key, off, on] = l.split('\t'); if (key && key.trim()) want.set(key.trim(), { off: num(off), on: num(on) }); }
  let moved = false;
  for (const x of all) {
    const key = x.g + '/' + x.id, mine = svcList(x.a.svc), w = want.get(key), is = mine.includes(name);
    if (!w) { if (is) { moved = true; void svcPut(x, { svc: mine.filter((n) => n !== name).join(', ') }); } continue; }
    if (!sameDev(x.g, group)) continue;
    const c = {};
    if (!is) { moved = true; c.svc = [...mine, name].join(', '); }
    if (w.off !== null && w.off !== +(x.a.svcoff ?? 0)) c.svcoff = w.off;
    if (w.on !== null && w.on !== +(x.a.svcon ?? 1)) c.svcon = w.on;
    if (Object.keys(c).length) void svcPut(x, c);
  }
  if (moved) setTimeout(() => { const w = RWIN.svcWin; if (w && SVCW.name === name) void sota.dna({ [w.scope]: { [w.cube]: { '@c': 'u', data: svcText(name), pick: svcPick(SVCW.group) } } }); inspRefresh(); }, 500);
}
const SVCW = { group: '', name: '' };
function svcClose() { rowsClose('svcWin'); SVCW.name = ''; }
async function svcDialog(group, id) {
  const n = node(group, id), name = n ? String(argsOf(n).name || '') : '';
  if (!n || n.type !== 'service' || !name || roStop(group)) return;
  Object.assign(SVCW, { group, name });
  await rowsOpen('svcWin', 'svcRows', 'plc-svc', 'Сервіс', group, { cols: 'Пристрій|При вимиканні|При вмиканні', hint: '|0|1', data: svcText(name), pick: svcPick(group),
    html: '<div id="plc-svc" class="plc-sch plc-svcbox"></div>', change: (text) => svcApply(SVCW.group, SVCW.name, text) });
}
function svcWatch(group, id, cart) {
  if (G[group]?.plat !== 'esp8266' || !cart || typeof cart !== 'object') return;
  const key = group + '/' + id, cmd = cart['@c'];
  if (cmd === 'c' && cart['@k'] === 'service') {
    if (String(cart.name ?? '').trim()) { SVCN[key] = String(cart.name).trim(); return; }
    setTimeout(() => {
      const me = node(group, id);
      if (!me || String(argsOf(me).name || '').trim()) return;
      svcScan();
      const used = new Set(Object.entries(SVCN).filter(([k]) => k !== key).map(([, v]) => v));
      let k = 1;
      while (used.has( TR( 'Сервіс ' + k ) )) k++;
      SVCN[key] =  TR( 'Сервіс ' + k ) ;
      void sota.dna({ [group]: { [id]: { '@c': 'u', name:  TR( 'Сервіс ' + k )  } } });
    }, 150);
    return;
  }
  if (!(key in SVCN)) return;
  const old = SVCN[key], others = () => Object.entries(SVCN).some(([k, v]) => k !== key && v === old);
  if (cmd === 'd') {
    delete SVCN[key];
    if (old && !others()) for (const x of svcMembers(old)) void svcPut(x, { svc: svcList(x.a.svc).filter((n) => n !== old).join(', ') });
    if (SVCW.name === old) svcClose();
  } else if (cmd === 'u' && 'name' in cart) {
    const neu = String(cart.name ?? '').trim();
    if (neu === old) return;
    if (!neu || neu.includes(',') || new TextEncoder().encode(neu).length > 15) { note('назва групи: до 15 байтів (7 кириличних літер із цифрою), без коми', true); void silent(group, { [id]: { '@c': 'u', name: old } }).then(inspRefresh); return; }
    SVCN[key] = neu;
    if (old && !others()) for (const x of svcMembers(old)) void svcPut(x, { svc: svcList(x.a.svc).map((n) => (n === old ? neu : n)).join(', ') });
    if (SVCW.name === old) SVCW.name = neu;
  }
}
if (typeof document !== 'undefined' && document.addEventListener) setInterval(svcScan, 3000);
const RESN = {};
const resNodes = (group) => { const out = []; for (const g of Object.keys(G)) if (G[g].plat === 'esp8266' && (!group || sameDev(g, group))) for (const i of sota.list(g) || []) if (i.type === 'resource') out.push({ g, id: i.id, name: String(argsOf(i).name || '') }); return out; };
const resUsers = (name) => { const out = []; for (const g of Object.keys(G)) if (G[g].plat === 'esp8266') for (const i of sota.list(g) || []) if (__EDIT[i.type]?.res && String(argsOf(i).res || '') === name) out.push({ g, id: i.id }); return out; };
function resScan() { for (const r of resNodes()) RESN[r.g + '/' + r.id] = r.name; }
function resEdit(edit, group) {
  if (edit?.fields?.res?.type !== 'resgroup') return edit;
   if (edit) { const { res, ...fields } = edit.fields; return { ...edit, fields }; }
  const names = [...new Set(resNodes(group).map((r) => r.name).filter(Boolean))];
  return { ...edit, fields: { ...edit.fields, res: { ...edit.fields.res, type: 'select', options: [{ value: '', label: names.length ? 'немає' : 'немає (лічильників ще не поставлено)' }, ...names.map((n) => ({ value: n, label: n }))] } } };
}
const RESW = { group: '', name: '' };
const resActs = () => { const out = []; for (const g of Object.keys(G)) if (G[g].plat === 'esp8266') for (const i of sota.list(g) || []) if (__EDIT[i.type]?.res?.type === 'resgroup') out.push({ g, id: i.id, type: i.type, res: String(argsOf(i).res || '') }); return out; };
const resText = (group, name) => resActs().filter((x) => x.res === name && sameDev(x.g, group)).map((x) => `${x.g}/${x.id}`).join('\n');
const resPick = (group, name) => resActs().filter((x) => sameDev(x.g, group)).map((x) => `${x.g}/${x.id}\t${[x.id, svcLabel(x.type), x.g].join(' · ')}${x.res && x.res !== name ? ' → ' + x.res : ''}`).join('\n');
function resApply(group, name, text) {
  const want = new Set(String(text || '').split('\n').map((l) => l.split('\t')[0].trim()).filter(Boolean));
  let moved = false;
  for (const x of resActs()) {
    const on = want.has(x.g + '/' + x.id);
    if (!sameDev(x.g, group) || on === (x.res === name)) continue;
    moved = true;
    void sota.dna({ [x.g]: { [x.id]: mkSet({ res: on ? name : '' }) } });
  }
  if (moved) setTimeout(() => { const w = RWIN.resWin; if (w && RESW.name === name) void sota.dna({ [w.scope]: { [w.cube]: mkSet({ data: resText(group, name), pick: resPick(group, name) }) } }); }, 500);
}
function resClose() { rowsClose('resWin'); RESW.name = ''; }
async function resDialog(group, id) {
  const n = node(group, id), name = n ? String(argsOf(n).name || '') : '';
  if (!name || roStop(group)) return;
  Object.assign(RESW, { group, name });
  await rowsOpen('resWin', 'resRows', 'plc-res', 'Моторесурс', group, { cols: 'Пристрій', hint: '', data: resText(group, name), pick: resPick(group, name),
    html: '<div id="plc-res" class="plc-sch plc-resbox"></div>', change: (text) => resApply(RESW.group, RESW.name, text) });
}
function resWatch(group, id, cart) {
  if (G[group]?.plat !== 'esp8266' || !cart || typeof cart !== 'object') return;
  const key = group + '/' + id, cmd = cart['@c'];
  if (cmd === 'c' && cart['@k'] === 'resource') {
    if (String(cart.name ?? '').trim()) { RESN[key] = String(cart.name).trim(); return; }
    setTimeout(() => {
      const me = node(group, id);
      if (!me || String(argsOf(me).name || '').trim()) return;
      resScan();
      const used = new Set(Object.entries(RESN).filter(([k]) => k !== key).map(([, v]) => v));
      let k = 1;
      while (used.has( TR( 'Ресурс ' + k ) )) k++;
      RESN[key] =  TR( 'Ресурс ' + k ) ;
      void sota.dna({ [group]: { [id]: { '@c': 'u', name:  TR( 'Ресурс ' + k )  } } });
    }, 150);
    return;
  }
  if (!(key in RESN)) return;
  const old = RESN[key], others = () => Object.entries(RESN).some(([k, v]) => k !== key && v === old);
  if (cmd === 'd') {
    delete RESN[key];
     if (RESW.name === old) resClose();
    if (old && !others()) for (const x of resUsers(old)) void sota.dna({ [x.g]: { [x.id]: { '@c': 'u', res: '' } } });
  } else if (cmd === 'u' && 'name' in cart) {
    const neu = String(cart.name ?? '').trim();
    if (neu === old) return;
    if (!neu || new TextEncoder().encode(neu).length > 15) { note('назва лічильника: до 15 байтів (7 кириличних літер із цифрою)', true); void silent(group, { [id]: { '@c': 'u', name: old } }).then(inspRefresh); return; }
    RESN[key] = neu;
     if (RESW.name === old) RESW.name = neu;
    if (old && !others()) for (const x of resUsers(old)) void sota.dna({ [x.g]: { [x.id]: { '@c': 'u', res: neu } } });
  }
  setTimeout(inspRefresh, 300);
}
if (typeof document !== 'undefined' && document.addEventListener) setInterval(resScan, 3000);
const isMapType = (type) => __EDIT[type]?.map?.type === 'table';
const MAPWIN = { group: '', name: '' };
const MAP_OPS = ['+'];
function mapNodes(group) {
  const out = [];
  for (const g of Object.keys(G)) if (sameDev(g, group)) for (const i of sota.list(g) || []) if (isMapType(i.type)) { const a = argsOf(i); out.push({ g, id: i.id, map: String(a.map || ''), rows: String(a.rows || '') }); }
  return out;
}
function mapTables(group, skip) {
  const t = new Map();
  for (const n of mapNodes(group)) if (n.map && !MAP_OPS.includes(n.map) && n.g + '/' + n.id !== skip && !t.has(n.map)) t.set(n.map, n.rows);
  return t;
}
function mapEdit(edit, group, id) {
  if (edit?.fields?.map?.type !== 'table') return edit;
  const names = [...mapTables(group).keys()];
  const options = [{ value: '', label: 'немає' }, ...names.map((n) => ({ value: n, label: n, edit: true, del: true })), { value: '+', label: 'Додати…' }];
  return { ...edit, fields: { ...edit.fields, map: { ...edit.fields.map, type: 'device', options } } };
}
function mapCart(group, id, cart) {
  const key = group + '/' + id, same = (rows, name) => { for (const n of mapNodes(group)) if (n.map === name && n.g + '/' + n.id !== key && n.rows !== rows) void sota.dna({ [n.g]: { [n.id]: { '@c': 'u', rows } } }); };
  if (!('map' in cart)) {
    const cur = node(group, id), name = String((cur ? argsOf(cur) : {}).map || ''), rows = String(cart.rows ?? '');
    if (name && !MAP_OPS.includes(name)) same(rows, name);
    return cart;
  }
  const pick = String(cart.map ?? '');
  let name = pick, rows;
  if (pick === '+') { const have = mapTables(group); let n = 1; while (have.has(`Таблиця ${n}`)) n++; name = `Таблиця ${n}`; rows = ''; }
  else if ('rows' in cart) rows = String(cart.rows ?? '');
  else {
    const own = mapNodes(group).find((n) => n.g + '/' + n.id === key);
    rows = !name ? '' : mapTables(group, key).get(name) ?? (own && own.map === name ? String(own.rows ?? '') : '');
  }
  void silent(group, { [id]: { '@c': 'u', map: name, rows } }).then(() => { inspRefresh(); if (pick === '+') void mapDialog(group, id); });
  if ('rows' in cart && name) same(rows, name);
  return { ...cart, map: name, rows };
}
async function mapDel(group, name) {
  const users = mapNodes(group).filter((n) => n.map === name);
  if (!confirm(`Видалити таблицю «${name}»?\n\nЇї буде знято з вузлів, де вона стоїть: ${users.map((n) => n.id).join(', ')}.`)) return;
  if (MAPWIN.name === name) mapClose();
  for (const n of users) await sota.dna({ [n.g]: { [n.id]: { '@c': 'u', map: '', rows: '' } } });
  inspRefresh();
}
function mapRename(group, old, neu) {
  neu = String(neu || '').trim();
  if (!neu || neu === old) return old;
  if (MAP_OPS.includes(neu) || /[\n\t]/.test(neu) || new TextEncoder().encode(neu).length > 31) { note('назва таблиці: до 31 байта (15 кириличних літер), без переходів рядка', true); return old; }
  if (mapTables(group).has(neu)) { note(`таблиця «${neu}» вже є`, true); return old; }
  for (const n of mapNodes(group)) if (n.map === old) void sota.dna({ [n.g]: { [n.id]: { '@c': 'u', map: neu, rows: n.rows } } });
  setTimeout(inspRefresh, 300);
  return neu;
}

function mapClose() { rowsClose('mapWin'); MAPWIN.name = ''; }
function mapDialog(group, id) {
  const n = node(group, id);
  return n && isMapType(n.type) && !roStop(group) ? mapOpen(group, String(argsOf(n).map || '')) : null;
}
window.__sotaDevEdit = (name) => { const h = EXTLIVE[extName(INSP.type)]; if (h?.devEdit) return h.devEdit(INSP.group, INSP.id, String(name)); if (isMapType(INSP.type)) void mapOpen(INSP.group, String(name)); };
async function mapOpen(group, name) {
  const have = mapTables(group);
  if (!name || MAP_OPS.includes(name) || !have.has(name)) return;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  Object.assign(MAPWIN, { group, name });
  await rowsOpen('mapWin', 'mapRows', 'plc-map', 'Таблиця узгодження', group, { cols: 'Вхід|Вихід', hint: '25|34', data: have.get(name),
    html: `<div class="plc-sch plc-mapbox"><input class="sota-input plc-map-name" value="${esc(name)}" title="Назва таблиці" spellcheck="false"/><div id="plc-map" class="plc-maprows"></div></div>`,
    change: (text) => { const u = mapNodes(MAPWIN.group).find((x) => x.map === MAPWIN.name); if (u) void sota.dna({ [u.g]: { [u.id]: { '@c': 'u', rows: text } } }); } });
  const inp = document.querySelector('.plc-map-name');
  inp?.addEventListener('change', () => { MAPWIN.name = mapRename(MAPWIN.group, MAPWIN.name, inp.value); inp.value = MAPWIN.name; });
}
document.addEventListener?.('dblclick', (e) => {
  const g = e.target.closest?.('.sota-logiceditor .sota-le-layer-comps g[data-widget-id]'), group = shown()?.group;
  const hit = g && group ? sota.list(group).find((i) => i.id === g.dataset.widgetId) : null, map = hit && isMapType(hit.type) && String(argsOf(hit).map || '');
   if (hit?.type === 'resource') { e.stopPropagation(); e.preventDefault(); return void resDialog(group, hit.id); }
  if (hit?.type === 'service') { e.stopPropagation(); e.preventDefault(); return void svcDialog(group, hit.id); }
  if (!hit || (hit.type !== 'schedule' && !map)) return;
  e.stopPropagation(); e.preventDefault();
  void (map ? mapDialog(group, hit.id) : schedDialog(group, hit.id));
}, true);
function deviceDialog() {
  const scope = `scope_${shown()?.group || ROOT}_ide`;
  sota.pub(`${scope}.devWin.setContent`, { html: '<iframe src="/devices/"></iframe>' });
  sota.pub(`${scope}.devWin.open`, {});
  for (const head of document.querySelectorAll('.sota-window-overlay .sota-window-head')) {
    if (head.querySelector('.sota-window-title')?.textContent !== 'Пристрої' || head.querySelector('.plc-rescan')) continue;
    head.parentElement.classList.add('plc-narrow');
    const b = head.insertBefore(document.createElement('span'), head.querySelector('.sota-window-close')?.nextSibling || null);
    b.className = 'plc-rescan'; b.title = 'Шукати знову';
    head.querySelector('.sota-window-close')?.addEventListener('click', () => sota.pub(`${scope}.devWin.setContent`, { html: '' }));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';
    b.onclick = () => {
      const w = head.parentElement.querySelector('iframe')?.contentWindow;
      w?.sota?.pub?.('devices.ds.rescan', {}); b.classList.add('spin');
      const t0 = Date.now(), t = setInterval(() => { if (Date.now() - t0 > 400 && (!w?.document?.querySelector('.ds-busy') || Date.now() - t0 > 12000)) { clearInterval(t); b.classList.remove('spin'); } }, 200);
    };
  }
}

const HIST = {}, HIST_MAX = 40, DROPPED = {};
const clone = (x) => JSON.parse(JSON.stringify(x ?? {}));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const canon = (x) => (Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x);
const shot = (group) => ({ carts: clone( unseat(group,  sota.serialize(group)  || {}) ), ed: clone(sota.getEditor(group)) });
let pressed = false;
window.addEventListener?.('mousedown', () => { pressed = true; }, true);
window.addEventListener?.('mouseup', () => { pressed = false; }, true);
window.addEventListener?.('mousemove', (e) => { pressed = !!(e.buttons & 1); }, true);
const histOpen = (group) => { HIST[group] ||= { undo: [], redo: [], last: shot(group), user: false, busy: false, t: 0 }; };
function touch(group, real) {
  const h = HIST[group];
  if (!h) return;
  if (real && !h.busy) h.user = true;
  clearTimeout(h.t);
  h.t = setTimeout(() => settle(group), 350);
}
function settle(group, now) {
  const h = HIST[group];
  if (!h || h.busy) return;
  clearTimeout(h.t);
  if (pressed && !now) { h.t = setTimeout(() => settle(group), 200); return; }
  const cur = shot(group);
  if (h.user && !same(cur, h.last)) { h.undo.push( { ...h.last, pts: boxDiff(group, h.last, cur) } ||  h.last); if (h.undo.length > HIST_MAX) h.undo.shift(); h.redo.length = 0; }
  h.last = cur;
  h.user = false;
}
const boxDiff = (group, a, b) => Object.fromEntries(Object.keys(b.carts).filter((id) => isBox(group, id) && a.carts[id] && !same(a.carts[id].points || {}, b.carts[id].points || {})).map((id) => [id, [clone(a.carts[id].points), clone(b.carts[id].points)]]));
const flipPts = (pts) => Object.fromEntries(Object.entries(pts || {}).map(([id, [a, b]]) => [id, [b, a]]));
function stepPts(cur, to, from) {
  if (same(canon(cur), canon(from))) return clone(to);
  const at = (l, n) => (l || []).find((x) => x?.name === n);
  return Object.fromEntries(SIDES.map((s) => {
    const l = (cur[s] || []).filter((x) => !at(from[s], x?.name) || at(to[s], x.name)).map((x) => { const a = at(from[s], x?.name), b = at(to[s], x?.name); return a && b && !same(a, b) ? clone(b) : x; });
    (to[s] || []).forEach((x, k) => { if (!at(from[s], x.name) && !at(l, x.name)) l.splice(Math.min(k, l.length), 0, clone(x)); });
    return [s, l];
  }).filter(([s, l]) => l.length || cur[s]));
}
function shown() {
  for (const g of Object.keys(G)) for (const i of sota.list(`scope_${g}_ide`)) if ((i.type === 'logiceditor' || i.type === 'canvasgrid'  || Object.values(SUBS).some((x) => x.field === i.type) ) && i.dom?.offsetParent) return { group: g, i };
  return null;
}
const isLink = (id) => id.startsWith('wh_');
async function restore(group, A, B) {
  const a = A.carts, b = B.carts, lost = [];
  let made = 0;
  const put = (id, cart) => sota.dna({ [group]: { [id]: cart } });
  const place = (pick) => {
    for (const id of new Set([...Object.keys(A.ed), ...Object.keys(B.ed)])) {
      if (!pick(id) || isLink(id) || !B.ed[id] || typeof B.ed[id] !== 'object' || same(A.ed[id], B.ed[id])) continue;
      sota.setEditor(group, id, B.ed[id]);
    }
  };
  place((id) => id.endsWith('-kontur'));
  place((id) => !id.endsWith('-kontur') && id !== 'tools');
  for (const id of Object.keys(a)) if (!(id in b) && id !== 'main') await put(id, { '@c': 'd' });
  for (const [id, c] of Object.entries(b)) {
    if (id in a) continue;
    const { '@l': l, '@v': v, '@f': f, ...rest } = c;
    if (c['@k'] === 'web' || c['@k'] === 'esp8266'  || SUBS[c['@k']] ) {
      const was = DROPPED[id];
      if (!was || was.plat !== 'web' || !GONE.has(id)) { lost.push(id); continue; }
      KIDS[id] = { ...was, parent: group };
      GONE.delete(id); delete DROPPED[id];
      if (id === IDE) { ideSaved = !was.fresh; custom = null; }
      await ensure(id).catch((e) => note(String(e.message || e), true));
      await put(id,  SUBS[c['@k']] ? { '@c': 'c', ...subNode(rest) } :  mkNode('web', { main_id: null }));
      await mirror(group, id);
      continue;
    }
    await put(id, { '@c': 'c', ...rest, ...(v ? { '@v': v } : {}) });
    made++;
  }
  for (const [id, c] of Object.entries(b)) {
    if (!(id in a) || KIDS[id]?.parent === group) continue;
    const p = {};
    for (const [k, v] of Object.entries(c)) if (k[0] !== '@' && k !== 'main_id' && !same(v, a[id][k])) p[k] = v;
     if (id === 'main' && a[id].points && !c.points) p.points = {};
    for (const k of Object.keys(a[id])) if (k[0] !== '@' && k !== 'main_id' && !(k in c)  && !(k in p) ) {
      const d = sota.confs[c['@k'] || a[id]['@k']]?.option?.[k];
      if (d !== undefined || G[group]?.plat !== 'esp8266') p[k] = d === undefined ? null : d;
    }
    if (!same(c['@v'] || {}, a[id]['@v'] || {})) p['@v'] = c['@v'] || {};
    if (Object.keys(p).length) await put(id, { '@c': 'u', ...p });
  }
   for (const [id, [to, from]] of Object.entries(B.pts || {})) if (isBox(group, id) && mainOf(id)) { await toMain(id, { points: stepPts(clone(mainOf(id).vars?.points), to, from) }, true); await chain; }
  const cur = sota.serialize(group) || {};
  const moves = [];
  for (const [id, c] of Object.entries(b)) {
    if (!cur[id]) continue;
    for (const n of new Set([...Object.keys(cur[id]['@l'] || {}), ...Object.keys(c['@l'] || {})])) {
      const x = cur[id]['@l']?.[n] || null, y = c['@l']?.[n] || null;
      if (same(x, y) || (y && y[0] !== 'main' && !cur[y[0]])) continue;
       if (y && [[id, n], y].some(([d, nm]) => isBox(group, d) && mainOf(d) && !namesIn(sota.pointsOf(group, d)).has(nm))) { if (x) moves.push([id, n, x, null]); continue; }
      moves.push([id, n, x, y]);
    }
  }
  wireFree++;
  try {
    for (const [id, n, x] of moves) if (x) await put(id, mkLinks({ [n]: null }));
    for (const [id, n, , y] of moves) if (y) await put(id, mkLinks({ [n]: y }));
  } finally { wireFree--; }
  const ed = sota.getEditor(group) || {};
  for (const id of new Set([...Object.keys(ed), ...Object.keys(B.ed)])) {
    if (!isLink(id)) continue;
    const x = ed[id]?.bend || {}, y = B.ed[id]?.bend || {};
    if (!same(x, y)) sota.setEditor(group, id, { bend: y });
  }
  if (made && G[group]?.plat === 'web' && b.main?.grid) await put('main', { '@c': 'u', grid: clone(b.main.grid) });
  if (lost.length) note(`відкат не повертає групу пристрою чи збережену сторінку: ${lost.join(', ')} — група повернеться після перезапуску плати, якщо проєкт не зберігати`, true);
  return !lost.length;
}
async function histGo(back) {
  const s = shown();
  if (!s || roStop(s.group)) return;
  if (s.i.type === 'canvasgrid') return void formGo(s, back);
  const h = HIST[s.group];
  if (!h || h.busy) return;
  settle(s.group, true);
  const from = back ? h.undo : h.redo;
   const bare = (x) => canon({ carts: x.carts, ed: x.ed });
  while (from.length && same( bare(from.at(-1)), bare(h.last)) || from.length && same( canon(from.at(-1)), canon(h.last))) from.pop();
  if (!from.length) return void note(back ? 'скасовувати нічого' : 'повторювати нічого');
  const to = from.pop();
  (back ? h.redo : h.undo).push( { ...h.last, pts: flipPts(to.pts) } ||  h.last);
  h.busy = true;
  let ok = true;
  try { ok = await restore(s.group, h.last, to); await chain; await new Promise((r) => setTimeout(r, 150)); }
  catch (e) { ok = false; note(String(e.message || e), true); }
  finally { clearTimeout(h.t); h.busy = false; h.user = false; h.last = shot(s.group); }
  if (ok) note(back ? 'скасовано' : 'повторено');
}
const GRAVE = {};
const piece = (carts, id) => ({ cart: carts[id], into: Object.entries(carts).flatMap(([y, c]) => Object.entries(c['@l'] || {}).filter(([, t]) => Array.isArray(t) && t[0] === id).map(([n, t]) => [y, n, t])) });
async function formGo(s, back) {
  const cg = s.i, group = s.group, h = HIST[group], wids = () => new Set(Object.values(cg.state.widgets || {}).map((w) => w?.dnaId).filter(Boolean));
  if (h?.busy) return;
  if (h) { settle(group, true); h.busy = true; }
  try {
    const was = wids(), carts = sota.serialize(group) || {};
    sota.pub(`scope_${group}_ide.${cg.id}.${back ? 'undo' : 'redo'}`, {});
    await new Promise((r) => setTimeout(r, 0));
    const now = wids();
    let changed = false;
    for (const id of was) if (!now.has(id) && carts[id]) { GRAVE[group + '/' + id] = piece(carts, id); await sota.dna({ [group]: { [id]: { '@c': 'd' } } }); changed = true; }
    for (const id of now) {
      if (was.has(id) || carts[id]) continue;
      const old = [h?.last, ...[...(h?.undo || [])].reverse()].find((x) => x?.carts[id]), p = GRAVE[group + '/' + id] || (old ? piece(old.carts, id) : null);
      if (!p?.cart) continue;
      const { '@l': l, '@f': f, ...rest } = p.cart;
      await sota.dna({ [group]: { [id]: { '@c': 'c', ...rest } } });
      for (const [n, t] of Object.entries(l || {})) if (Array.isArray(t)) await sota.dna({ [group]: { [id]: mkLinks({ [n]: t }) } });
      for (const [y, n, t] of p.into) if (y !== id && node(group, y) && !node(group, y).links?.[n]) await sota.dna({ [group]: { [y]: mkLinks({ [n]: t }) } });
      changed = true;
    }
    if (changed) cg.state.rerender?.();
    await new Promise((r) => setTimeout(r, 100));
  } finally { if (h) { clearTimeout(h.t); h.busy = false; h.user = false; h.last = shot(group); } }
}

const CLIP_MAX = 100000, CLIP_NODES = 64;
const field = () => { const s = shown(); return s && s.i.type === 'logiceditor' && s.i.state.sel ? s : null; };
const typing = (e) => !!e.target?.matches?.('input,textarea,select,[contenteditable="true"]') || !!String(window.getSelection?.() || '');
function clipText(only) {
  const s = field();
  if (!s) return null;
  const group = s.group, dev = G[group].plat === 'esp8266', carts = sota.serialize(group) || {};
  const ids = (only || s.i.state.sel.ids()).filter((id) => carts[id] && KIDS[id]?.parent !== group), set = new Set(ids);
  if (!ids.length) return null;
  const pos = (id) => s.i.state.sel.pos(id) || sota.getEditor(group, id)?.pos || [0, 0];
  const x0 = Math.min(...ids.map((id) => pos(id)[0])), y0 = Math.min(...ids.map((id) => pos(id)[1])), dna = {}, editor = {};
  for (const id of ids) {
    const c = carts[id], cls = dev ? DEV[c['@k']] : null, o = { '@k': c['@k'] };
    for (const [k, v] of Object.entries(c)) {
      if (k[0] === '@' || k === 'main_id' || v === null) continue;
      if (cls && !(cls.slots.indexOf(k) >= 0 && cls.slots.indexOf(k) < cls.cfg)) continue;
      o[k] = v;
    }
    if (c['@k'] === 'teleport' && !String(o.name ?? '').trim()) o.name = id;
    const l = Object.fromEntries(Object.entries(c['@l'] || {}).filter(([, t]) => Array.isArray(t) && set.has(t[0])));
    if (Object.keys(l).length) o['@l'] = l;
    dna[id] = o;
    editor[id] = { pos: [pos(id)[0] - x0, pos(id)[1] - y0] };
  }
  return JSON.stringify({ sota: G[group].plat, dna, editor });
}
async function pasteText(text, where) {
  const s = field();
  if (!s || typeof text !== 'string' || text.length > CLIP_MAX) return false;
  if (roStop(s.group)) return true;
  let d;
  try { d = JSON.parse(text); } catch (e) { return false; }
  if (!d || typeof d !== 'object' || typeof d.sota !== 'string' || !d.dna || typeof d.dna !== 'object') return false;
  const group = s.group, plat = G[group].plat, ok = new Set(((await builtin( KIDS[group]?.view ||  plat)).components || []).filter((c) => c.category !== 'Platform').map((c) => c.type));
  const have = new Set(sota.list(group).map((i) => i.id)), ids = {}, bad = new Set();
  for (const [old, c] of Object.entries(d.dna).slice(0, CLIP_NODES)) {
    const type = c && typeof c === 'object' ? c['@k'] : null;
    if (typeof type !== 'string' || !ok.has(type)) { bad.add(String(type)); continue; }
    let n = 1;
    while (have.has(type + n)) n++;
    have.add(ids[old] = type + n);
  }
  if (!Object.keys(ids).length) { note(`вставляти нічого: ${[...bad].join(', ')} — не компоненти цієї платформи`, true); return true; }
  const at = where || s.i.state.sel.at() || [8, 8], hidden = `scope_${group}_ide-${s.i.id}-hidden`;
  let k = 0;
  for (const [old, id] of Object.entries(ids)) {
    const c = d.dna[old], p = d.editor?.[old]?.pos, vars = {};
    for (const [key, v] of Object.entries(c)) if (key[0] !== '@' && key !== 'main_id' && v !== undefined) vars[key] = v;
    sota.setEditor(group, id, { pos: Array.isArray(p) && p.every(Number.isFinite) ? [Math.max(1, at[0] + p[0]), Math.max(1, at[1] + p[1])] : [at[0] + 3 * k, at[1] + 3 * k] });
    await sota.dna({ [group]: { [id]: { '@c': 'c', '@k': c['@k'], main_id: plat === 'web' ? hidden : null, ...vars } } });
    k++;
  }
  for (const [old, id] of Object.entries(ids)) for (const [n, t] of Object.entries(d.dna[old]['@l'] || {})) {
    if (Array.isArray(t) && ids[t[0]] && typeof t[1] === 'string') await sota.dna({ [group]: { [id]: mkLinks({ [n]: [ids[t[0]], t[1], {}] }) } });
  }
  await chain;
  setTimeout(() => s.i.state.sel.set(Object.values(ids)), 250);
  note(`вставлено: ${Object.keys(ids).length}` + (bad.size ? ` · пропущено (не компоненти цієї платформи): ${[...bad].join(', ')}` : ''), bad.size > 0);
  return true;
}
document.addEventListener?.('copy', (e) => {
  if (typing(e)) return;
  const t = clipText();
  if (!t) return;
  e.clipboardData.setData('text/plain', t);
  e.preventDefault();
  note('скопійовано: вставити можна в іншу групу, в інший редактор або в повідомлення');
});
document.addEventListener?.('cut', (e) => {
  if (typing(e)) return;
  if (roStop(field()?.group)) return void e.preventDefault();
  const s = field(), t = clipText();
  if (!t) return;
  e.clipboardData.setData('text/plain', t);
  e.preventDefault();
  for (const id of Object.keys(JSON.parse(t).dna)) void sota.dna({ [s.group]: { [id]: { '@c': 'd' } } });
});
document.addEventListener?.('paste', (e) => {
  if (typing(e) || !field()) return;
  if (roStop(field().group)) return void e.preventDefault();
  const t = e.clipboardData?.getData('text/plain') || '', f = pngOf(e.clipboardData?.files);
  if (!t.startsWith('{"sota"')) { if (f) { e.preventDefault(); void fromPng(f); } return; }
  e.preventDefault();
  void pasteText(t).then((done) => { if (!done) note('у буфері обміну не схема', true); });
});
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc32 = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function pngPut(png, text) {
  const data = new TextEncoder().encode('sota\0' + text.replace(/[\u0080-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')));
  const ch = new Uint8Array(12 + data.length), v = new DataView(ch.buffer);
  v.setUint32(0, data.length); ch.set([116, 69, 88, 116], 4); ch.set(data, 8);
  v.setUint32(8 + data.length, crc32(ch.subarray(4, 8 + data.length)));
  const out = new Uint8Array(png.length + ch.length);
  out.set(png.subarray(0, 33)); out.set(ch, 33); out.set(png.subarray(33), 33 + ch.length);
  return out;
}
function pngGet(png) {
  if (png.length < 45 || png[0] !== 137 || png[1] !== 80 || png[2] !== 78 || png[3] !== 71) return null;
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength), str = (a, b) => String.fromCharCode(...png.subarray(a, b));
  for (let o = 8; o + 12 <= png.length;) {
    const n = v.getUint32(o), type = str(o + 4, o + 8);
    if (o + 12 + n > png.length || type === 'IEND') break;
    if (type === 'tEXt' && n > 5 && n <= CLIP_MAX && str(o + 8, o + 13) === 'sota\0') return new TextDecoder().decode(png.subarray(o + 13, o + 8 + n));
    o += 12 + n;
  }
  return null;
}
const INK = ['display', 'visibility', 'opacity', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'color'];
async function shotPng() {
  const s = field();
  if (!s) return null;
  const group = s.group, picked = s.i.state.sel.ids(), whole = !picked.length;
  const ids = (whole ? s.i.state.sel.all() : picked).filter((id) => !(KIDS[id] && G[id] && hiddenOf(id) && !ghosts)), set = new Set(ids), text = clipText(ids);
  if (!text) { note('на полі немає компонентів, які можна зберегти схемою', true); return null; }
  const svg = s.i.dom.querySelector('.sota-le-canvas'), R = svg.getBoundingClientRect(), wires = new Set();
  const end = (id) => set.has(id) || (id === 'main' && whole);
  for (const i of sota.list(group)) for (const [ln, t] of Object.entries(i.links || {})) if (Array.isArray(t) && end(i.id) && end(t[0])) wires.add(lidOf(i.id, ln));
  const keep = (el) => (el.matches('path') ? wires.has(el.id) : set.has(el.id) || (whole && el.id.endsWith('-kontur')));
  const copy = svg.cloneNode(true), src = svg.querySelectorAll('*'), dst = copy.querySelectorAll('*');
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    for (const p of INK) dst[i].style.setProperty(p, cs.getPropertyValue(p));
    const top = /sota-le-layer/.test(el.parentNode?.getAttribute?.('class') || '');
    if (!top) return;
    if (!keep(el) || cs.display === 'none') { dst[i].setAttribute('data-drop', '1'); return; }
    const r = el.getBoundingClientRect();
    x0 = Math.min(x0, r.left - R.left); y0 = Math.min(y0, r.top - R.top); x1 = Math.max(x1, r.right - R.left); y1 = Math.max(y1, r.bottom - R.top);
  });
  for (const el of copy.querySelectorAll('[data-drop],[id$="_sel"]')) el.remove();
  if (!(x1 > x0)) return null;
  const zk = s.i.state.view?.k || 1, pad = 14 * zk, W = Math.ceil(x1 - x0 + 2 * pad), H = Math.ceil(y1 - y0 + 2 * pad), K = 2 / zk;
  copy.setAttribute('viewBox', `${Math.floor(x0) - pad} ${Math.floor(y0) - pad} ${W} ${H}`);
  copy.setAttribute('width', W * K); copy.setAttribute('height', H * K);
  copy.style.cssText = '';
  let bg = 'rgb(10,12,16)';
  for (let el = svg; el && el.nodeType === 1; el = el.parentNode) { const c = getComputedStyle(el).backgroundColor; if (c && !/^rgba\(.*, 0\)$|transparent/.test(c)) { bg = c; break; } }
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' })), img = new Image();
  try { await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('картинку схеми намалювати не вдалось')); img.src = url; }); await img.decode?.().catch(() => {}); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = W * K; cv.height = H * K;
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
  c.drawImage(img, 0, 0, cv.width, cv.height);
  const raw = await new Promise((r) => cv.toBlob(r, 'image/png'));
  return { blob: new Blob([pngPut(new Uint8Array(await raw.arrayBuffer()), text)], { type: 'image/png' }), text, nodes: Object.keys(JSON.parse(text).dna).length, group };
}
async function shotSave() {
  const p = await shotPng().catch((e) => { note(String(e.message || e), true); return null; });
  if (!p) return;
  const a = document.createElement('a'), url = URL.createObjectURL(p.blob);
  a.href = url; a.download = `sota-${p.group}.png`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  note(`схему збережено картинкою sota-${p.group}.png (компонентів: ${p.nodes}). Надсилайте її ФАЙЛОМ, не фото; одержувач кидає файл на поле логіки`);
}
const pngOf = (files) => [...(files || [])].find((f) => f.type === 'image/png' || /\.png$/i.test(f.name || '')) || null;
async function fromPng(file, at) {
  const t = file.size > 8e6 ? null : pngGet(new Uint8Array(await file.arrayBuffer()));
  if (!t) return void note('у цій картинці схеми немає. Картинку зі схемою надсилають і зберігають ФАЙЛОМ: фото месенджер перекодовує, і схема з нього зникає', true);
  if (!(await pasteText(t, at))) note('схему з картинки прочитати не вдалось', true);
}
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
document.addEventListener?.('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener?.('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  const f = pngOf(e.dataTransfer.files), s = field();
  if (!f) return void note('це не картинка зі схемою (потрібен файл PNG, збережений редактором)', true);
  if (!s) return void note('схему з картинки вставляють на полі логіки', true);
  const r = s.i.dom.querySelector('.sota-le-canvas').getBoundingClientRect(), cell = s.i.state.sel.cell || 6;
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  const v = s.i.state.view || { k: 1, x: 0, y: 0 };
  void fromPng(f, inside ? [Math.max(1, Math.round((e.clientX - r.left - v.x) / v.k / cell)), Math.max(1, Math.round((e.clientY - r.top - v.y) / v.k / cell))] : null);
});
const roField = (e) => { const f = e.target?.closest?.('[id^="scope_"][id$="_ide-le"]'), g = f ? f.id.slice(6, -7) : ''; return g && G[g] && ro(g) ? g : ''; };
const roInsp = (e) => !!e.target?.closest?.('[class*="sota-inspector"]') && document.body.classList.contains('plc-ro');
function roBody(group = shown()?.group) { document.body?.classList.toggle('plc-ro', ro(group)); }
let roDown = null;
document.addEventListener?.('mousedown', (e) => {
  const g = roField(e);
  roDown = g ? [e.clientX, e.clientY] : null;
  if (g && e.target.closest('path[data-label], [id$="_resize"], path[id^="wh_"]')) { e.stopPropagation(); e.preventDefault(); roStop(g); }
}, true);
document.addEventListener?.('mousemove', (e) => {
  if (!e.buttons || !roDown) return;
  const g = roField(e);
  if (!g) return;
  e.stopPropagation();
  if (Math.abs(e.clientX - roDown[0]) + Math.abs(e.clientY - roDown[1]) > 4) roStop(g);
}, true);
document.addEventListener?.('dragover', (e) => { if (roField(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener?.('drop', (e) => { const g = roField(e); if (g) { e.stopPropagation(); e.preventDefault(); roStop(g); } }, true);
document.addEventListener?.('keydown', (e) => {
  if (roInsp(e) && !['Tab', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); return void roStop(shown()?.group); }
  if (e.target?.matches?.('input,textarea,select,[contenteditable="true"]')) return;
  const s = shown(), ctrl = e.ctrlKey || e.metaKey;
  if (!s || !ro(s.group)) return;
  if (e.code === 'Delete' || e.code === 'Backspace' || (ctrl && ['KeyZ', 'KeyY', 'KeyX', 'KeyV'].includes(e.code))) { e.stopPropagation(); e.preventDefault(); roStop(s.group); }
}, true);
document.addEventListener?.('beforeinput', (e) => { if (roInsp(e)) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener?.('focusin', (e) => { if (roInsp(e) && e.target?.matches?.('input,textarea,select,[contenteditable="true"]')) e.target.blur(); }, true);

window.addEventListener?.('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target?.matches?.('input,textarea,select,[contenteditable="true"]')) return;
  if (e.code === 'KeyZ') { e.preventDefault(); void histGo(!e.shiftKey); }
  else if (e.code === 'KeyY') { e.preventDefault(); void histGo(false); }
  else if (e.code === 'KeyA' && field()) {
    e.preventDefault();
    const s = field();
    s.i.state.sel.set(s.i.state.sel.all().filter((id) => !(KIDS[id] && G[id] && hiddenOf(id) && !ghosts)));
  }
});

document.addEventListener?.('click', (e) => {
  if (e.target.closest?.('.sota-iconbutton[data-key="shotL"]')) return void shotSave();
  if (e.target.closest?.('.sota-iconbutton[data-key="palAdd"]')) return void marketDialog();
  const hb = e.target.closest?.('.sota-iconbutton[data-key="undoL"],.sota-iconbutton[data-key="redoL"]');
  if (hb) return void histGo(hb.dataset.key === 'undoL');
});

const FOREIGN = new Set();
let foreignT = 0, foreignAt = 0;
const FARNEW = new Set();
const farGroup = (dev, grp) => {
  const low = (x) => String(x).toLowerCase(), main = low(grp) === low(ROOT) || low(grp) === low(dev);
  return Object.keys(ADDR).filter((g) => ADDR[g] === dev && (main ? g === dev : g !== dev && low(wire(g)) === low(grp)));
};
async function farReload(group) {
  const live = () => !!ADDR[group] && ADDR[group] !== PICK && G[group]?.plat === 'esp8266' && !RELOAD.has(group) && !ENSURING[group];
  if (!live()) return false;
  await post(ROOT, [{ op: 'QUERY', sel: 2, values: [] }], ADDR[group]).catch(() => {});
  if (!live() || DOWN[ADDR[group]]) return false;
  try { await reloadGroup(group); } finally {  }
  return true;
}
async function farStale(group) {
  const g = G[group];
  if (!g || RIGHT[group] === 'none') return false;
  const recs = await post(group, [{ op: 'QUERY', sel: 0, values: [] }]).catch(() => null);
  if (!recs || G[group] !== g || recs.some((r) => r.op === 'FAIL')) return false;
  const wires = new Set(Object.values(g.wires));
  let n = 1;
  for (const r of recs) {
    const id = g.byN[n];
    if (r.op === 'CLASS') { const c = id && DEV[typeOf(group, id)]; if (!id || (c && c.id !== r.class)) return true; n++; }
    else if (r.op === 'WIRE') { if (id) return true; n++; }
    else if (r.op === 'UNMAKE') { if (id || wires.has(n)) return true; n++; }
  }
  return n !== g.n;
}
const farFresh = async (group) => { if (ADDR[group] && FARNEW.has(group)) { FARNEW.delete(group); try { await farReload(group); } catch (e) { note(String(e.message || e), true); } } };
async function stubAt(group, n, cls) {
  const recs = await post(group, [{ op: 'QUERY', sel: 0, values: [] }]).catch(() => []);
  let k = 1;
  for (const r of recs) {
    if (r.op === 'CLASS') { if (k === n) return r.class === cls; k++; }
    else if (r.op === 'WIRE' || r.op === 'UNMAKE') k++;
  }
  return false;
}
async function reloadGroup(name , layer ) {
  const ed = clone(sota.getEditor?.(name) || {}), was = new Set(sota.list(name).map((i) => i.id)), seen = shown()?.group === name;
  RELOAD.add(name);
  try {
    if (FS?.group === name) FS = null;
    const dirty = !!G[name]?.dirty, miss = G[name]?.miss;
    const hid = G[name] ? hiddenOf(name) : null, sv = (() => { try { return JSON.parse(G[name]?.view || '{}')?.main?.hide; } catch (e) { return undefined; } })();
    const ownHide = hid !== null && hid !== (typeof sv === 'boolean' ? sv : (await systemGroups()).has(wire(name)));
    if ( !layer &&  toolsIn(name)) TOOLKEEP[name] = toolsOf(name);
    await sota.unload(name);
    delete G[name];
    await loadGroup(name);
    G[name].dirty = dirty;
    if (ownHide && hiddenOf(name) !== hid) await silent(name, { main: { '@c': 'u', hide: hid } });
    if (miss) G[name].miss = miss;
    for (const [id, c] of Object.entries(KIDS)) {
      if (c.parent !== name) continue;
      const m = c.plat === 'web' && G[id] ? mainOf(id) : null;
      await mirror(name, id, ({ ...m?.vars, ...m?.args }).label || id);
    }
     if (!layer)  for (const [id, v] of Object.entries(ed)) if (v && typeof v === 'object' && (was.has(id) || id.endsWith('-kontur')) && (id.endsWith('-kontur') || sota.list(name).some((i) => i.id === id))) sota.setEditor?.(name, id, v);
  } finally { RELOAD.delete(name); }
  delete HIST[name];
  if (seen && (!shown() || shown().group === name)) await enter(name, true);
}
async function foreignApply() {
  const names = [...FOREIGN];
  FOREIGN.clear();
  const r = await __plc.api('/~/dna').catch(() => null), live = r && r.ok ? new Set((await listOf(r)).map((w) => w[0])) : null;
  if (!live) return;
  const said = [];
  for (const name of live) if (RIGHT[name] === 'none') {
    delete RIGHT[name]; KNOWN.add(name);
    names.push(name);
    if (KIDS[name]?.parent) names.push(KIDS[name].parent);
  }
  for (const [id, k] of Object.entries(KIDS)) {
    if (k.plat !== 'esp8266' || ADDR[id] || live.has(id) || !KNOWN.has(id) || GONE_DEV.has(id)) continue;
    const parent = k.parent;
    if (shown()?.group === id || KIDS[shown()?.group]?.parent === id) {  await enter(G[parent] ? parent : ROOT); }
    RELOAD.add(id);
    try { if (G[id]) { await sota.unload(id); delete G[id]; } } finally { RELOAD.delete(id); }
    delete KIDS[id]; KNOWN.delete(id); LIVE.delete(id); delete HIST[id];
    if (G[parent] && !G[parent].ids[id] && sota.list(parent).some((i) => i.id === id)) await silent(parent, { [id]: { '@c': 'd' } });
    else if (G[parent]) names.push(parent);
    said.push(`групу «${id}» знято`);
  }
  for (const name of new Set(names)) {
    if (!live.has(name) || ADDR[name]) continue;
    if (!KIDS[name] && name !== ROOT) {
      KNOWN.add(name);
      KIDS[name] = { parent: ROOT, plat: 'esp8266', fresh: false };
      await ensure(name);
      await mirror(ROOT, name, name);
      said.push(`нова група «${name}»${G[name]?.home ? ` (з пристрою «${G[name].home}», прихована)` : ''}`);
      continue;
    }
    if (G[name]?.plat !== 'esp8266') continue;
    try { await reloadGroup(name); } finally {  }
    said.push(`група «${name}» оновилась`);
  }
  const fars = [...FARNEW];
  FARNEW.clear();
  for (const key of fars) {
    try { if (await farReload(key)) said.push(`група «${farKey(key)}» пристрою «${ADDR[key]}» оновилась`); }
    catch (e) { note(String(e.message || e), true); }
  }
  restyle();
  void applyLevel();
  if (said.length) note(`зміни з іншого місця: ${said.join('; ')}`);
}

const monoSp = (t) => { try { const sp = {}, order = [], r = unpack(new Uint8Array(t)); let cur;
  if (!r.bad) for (const x of r) if (x.op === 'main') { const body = !sp[x.group]; cur = body ? (sp[x.group] = []) : []; order.push({ head: x, recs: cur, body }); } else cur.push(x);
  Object.defineProperty(sp, '$', { value: order, writable: true });
  return !r.bad && sp; } catch (e) {   } };
 let started, STARTED = new Promise((r) => { started = r; });
const early = (g, f) => (STARTED ? STARTED.then(() => enter(g, f)) : enter(g, f));
 const enter = window.__sotaOpenScope = window.__sotaShowLevel = async (group, force) => {
  const at = shown()?.group, mt = !KIDS[group] && at && typeOf(at, group);
  if (DEV[mt]?.mono) { let fresh = null; fresh = await monoLook(mt);
    const sp = monoSp(fresh || DEV[mt].mono); if (!sp) return void note(`схему «${mt}» не прочитати — увійти не можна`, true); KIDS[group] = { parent: at, plat: 'esp8266', mono: { sp, g: mt, edit: !!fresh } }; }
  if (HOME && group !== HOME && KIDS[group]?.parent !== HOME && group !== ROOT && KIDS[group]?.plat !== 'esp8266'  && !(KIDS[group]?.sub && KIDS[KIDS[group].parent]?.parent === HOME) ) return;
   subRight(group);
  if (RIGHT[group] === 'none') return void note(KIDS[group]?.plat === 'web' ? `немає прав на сторінку «${group}»` : `немає прав на групу «${group}» (або її немає на пристрої)`, true);
  if (HOME && ADDR[group] && !ownGroup(group)) return void note(`група «${wire(group)}» на іншому пристрої — не ваша: туди заходить її власник`, true);
  roSaid.delete(group);
  if (KIDS[group]?.far) return void note(`сторінку «${wire(group)}» складено на пристрої «${KIDS[group].far}»: її відкриває редактор на самому пристрої`, true);
  if (ADDR[group] === PICK) return void note(`групі «${group}» ще не обрано пристрій: оберіть його в налаштуваннях вузла (поле «Пристрій»)`, true);
  if (ADDR[group] && DOWN[ADDR[group]]) {
    await post(ROOT, [{ op: 'QUERY', sel: 2, values: [] }], ADDR[group]).catch(() => {});
    if (DOWN[ADDR[group]]) return void note(`пристрій «${ADDR[group]}» не на зв'язку: у групу «${group}» зараз не зайти`, true);
  }
  void autoFlush();
  if (!force && ADDR[group] && G[group]?.plat === 'esp8266' && shown()?.group !== group) {
    const p = chain.then(async () => (shown()?.group !== group && (FARNEW.has(group) || await farStale(group)) ? farReload(group) : false));
    chain = p.catch(() => {});
    try { await p; FARNEW.delete(group); } catch (e) { return void note(String(e.message || e), true); }
  }
  try { await ensure(group); } catch (e) { return void note(String(e.message || e), true); }
  if (isLinkApp(group)) return void note(`«${group}» — посилання: адреса й спосіб відкриття — в інспекторі вузла`);
  try { localStorage.setItem('ide.group', group); } catch (e) {   }
  if (await show(group, force) === false) return;
  histOpen(group);
  menus(group);
  restyle();
  void applyLevel();
  fitSnapshot(group);
  onSave(group);
  backFix(group);
  roBody(group);
};
 window.__sotaOpenScope = window.__sotaShowLevel = early;
const parentOf = (group) => Object.keys(G).find((x) => x !== group && G[x].plat === 'esp8266' && G[x].ids?.[group]) || (KIDS[group]?.parent && KIDS[group].parent !== group ? KIDS[group].parent : ROOT);
function backFix(group) {
  if (group === ROOT || document.querySelector('[data-sota-scope="back"]')) return;
  const parent = parentOf(group);
  for (const host of document.querySelectorAll('[id^="tbL-left"], [id^="tbV-left"], [id^="tb-left"]')) {
    const back = document.createElement('button');
    back.dataset.sotaScope = 'back';
    back.className = 'sota-scope-back';
    back.title = `← ${parent}`;
    back.textContent = '←';
    back.addEventListener('click', () => void enter(parent));
    host.insertBefore(back, host.firstChild);
  }
}

__plc.def(33, 'sotaide', ['in', 'group'], [], [], {
  async make(n) {
    let was = '';
    try { was = localStorage.getItem('ide.group') || ''; } catch (e) { was = ''; }
    const want = new URLSearchParams(location.search).get('group') || n.v.group || was;
     const unread = new Set();
    const names = async (u) => { const r = await  twice(true, () =>  __plc.api(u) ) .catch(() => null);  if (!r?.ok) unread.add(u);  return r && r.ok ? (await listOf(r)).map((w) => { if (u === '/~/dna') { KNOWN.add(w[0]); if (w[1] === 'live') LIVE.add(w[0]); } return w[0]; }) : []; };
    document.body.style.background = 'var(--bg)';
    {
      const hub = __plc.live();
      hub.onboot(restarted);
      addEventListener('pagehide', hub.sub('/~/dna', (b) => {
        if (!b.length) return;
        for (const x of unpack(b)) {
          if (x.op === 'FAIL') return;
          if (typeof x.address === 'string' && x.address) { for (const g of farGroup(x.address, x.group)) FARNEW.add(g); continue; }
          if (x.group != null) FOREIGN.add(x.group);
        }
        foreignAt ||= Date.now();
        clearTimeout(foreignT); foreignT = setTimeout(() => { foreignAt = 0; chain = chain.then(foreignApply).catch((e) => note(String(e.message || e), true)); }, Date.now() - foreignAt > 1000 ? 0 : 350);
      }));
    }
    try {
      await window.__plcIcons;
      const devs = await names('/~/dna'), webs = await names('/~/web');
       plugsLive(); await plugsFirst(); await cubesRun(); await subsLoad();
      ROOT = 'sota';
      { const r = await device(`/${IDE}/`, { method: 'POST', body: pack('', []) }).catch(() => null), me = {};
        if (r?.ok) for (const x of unpack(new Uint8Array(await r.arrayBuffer()))) if (x.op === 'CHANGE') Object.assign(me, Object.fromEntries(x.pairs));
        HOME = me[26] && me[26] !== 'admin' && me[26] !== 'anon' && /^\w/.test(me[25] || '') ? 'u-' + me[25] : '';
        document.body.classList.toggle('plc-user', !!HOME);
        if (HOME && !devs.includes(HOME)) {
          const made = await post(HOME, [], null).catch(() => null);
          if (made && !made.some((r) => r.op === 'FAIL')) { devs.push(HOME); KNOWN.add(HOME); LIVE.add(HOME); }
        } }
       addEventListener('pagehide', __plc.live().sub(newsAt(), newsHear));
       ideSaved = webs.includes(IDE);
      for (const w of new Set([...webs, IDE])) {
        KIDS[w] = { parent: ROOT, plat: 'web', fresh: false };
        await ensure(w).catch((e) => note(`${w}: ${e.message || e}`, true));
      }
      for (const w of Object.keys(G)) if (G[w].plat === 'web') for (const i of sota.list(w)) {
        if (!SUBS[i.type] || i.id === w || KIDS[i.id]?.parent === w) continue;
        KIDS[i.id] = { parent: w, plat: 'web', sub: i.type, fresh: !webs.includes(i.id) };
        await ensure(i.id).catch((e) => note(`${i.id}: ${e.message || e}`, true));
        await mirror(w, i.id);
      }
      { const sys = await systemGroups();
        await findFs([...devs.filter((d) => sys.has(d)), ROOT, ...devs.filter((d) => d !== ROOT && !sys.has(d))]); }
      await loadGroup(ROOT);
      if (LIVE.has(ROOT)) G[ROOT].dirty = true;
      watch(ROOT);
      for (const d of devs) {
        if (d === ROOT || KIDS[d]) continue;
        KIDS[d] = { parent: ROOT, plat: 'esp8266', fresh: false };
        await ensure(d).catch((e) =>  (unread.add(d),  note(`${d}: ${e.message || e}`, true) ) );
        await mirror(ROOT, d, d);
      }
      const g = G[ROOT];
      for (const w of Object.keys(KIDS)) {
        if (KIDS[w].plat !== 'web' || !G[KIDS[w].parent]) continue;
        { const m = sota.list(w).find((i) => i.id === 'main'); sota.setEditor?.(KIDS[w].parent, w, { name: ({ ...m?.vars, ...m?.args }).label || w }); }
         if (KIDS[w].parent !== ROOT && G[w]?.sysHid) { G[w].sysHid = false; const kept = G[w].base; await silent(w, { main: mkSet({ hide: false }) }); if (kept) G[w].base = snapOf(w); }
        if (KIDS[w].parent !== ROOT) continue;
         if (!g.ids[w] && unread.size) continue;
        if (!g.ids[w] && !ro(ROOT) && !(await systemGroups()).has(w)) await sota.dna({ [ROOT]: { [w]: mkNode('web', { main_id: null }) } });
        await mirror(ROOT, w);
      }
      await chain;
      const mine = HOME && KIDS[HOME] ? HOME : '';
      if (mine) await enter(mine);
      else { onSave(ROOT); await show(ROOT); histOpen(ROOT); menus(ROOT); }
      restyle(); roBody();
      void applyLevel();
       for (const d of unread) if (KIDS[d]) {
        const again = () => setTimeout(() => { chain = chain.then(async () => { if (G[d]) return; await ensure(d); await mirror(ROOT, d, d); restyle(); void applyLevel(); note(`групу «${d}» прочитано`); }).catch(again); }, 4000);
        again();
      }
      void openNotes().catch(() => {});
      if (!HOME && want && want !== ROOT && KIDS[want]) await enter(want);
    } catch (e) { document.body.appendChild(__plc.el('div', 'err', `SotaIDE: ${e.message || e}`)); }
    finally { __plc.ready?.();  started(); STARTED = null;  }
  } });
window.__plcIde = {  merge3, note, viewBad, softNode, showPoint, isBox, rimOf, pointWired, mkNode, mkLinks,  tplSave, tplPlace, tplGone, tplLoad, RIGHT, BITS, ro, hold: (ms) => { chain = chain.then(() => new Promise((r) => setTimeout(r, ms))); }, repos: aiRepos, debugState: () => ({ dbg: DBG, bus: BUS.group }), busSync, applyLevel: () => applyLevel(), linkFields, linkDel, linkSel: (v) => (v === undefined ? LINKSEL : (LINKSEL = v)), net: () => ({ proto: PROTO, chan: CHAN }), devView, schedDialog, schedClose, svcDialog, svcClose, svcText, mapDialog, mapClose, mapTables: (g) => Object.fromEntries(mapTables(g)), clipText, pasteText, farProbe, down: () => ({ ...DOWN }), post: (g, recs) => post(g, recs, null), boardFits, descOf, boardFor, descIn, portEdit, EDIT: __EDIT, shown, saveAll, spSave, autoFlush, auto: () => ({ pending: autoPending, timer: !!autoT }), ADDR, devList, setDevice, deviceDialog, menuItems, G, KIDS, HIST, histGo, settle, clipText, pasteText, shotPng, pngGet, pngPut, hiddenRules, applyLevel, root: () => ROOT, post, loadGroup, loadWeb, saveWeb, enter : early , uplink, viewOf, devView, saveDev, chain: () => chain };
