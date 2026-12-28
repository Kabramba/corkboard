// Corkboard's own icon packs, drawn with Excalidraw's shapes so they can be recoloured and edited like anything else.
// Each icon is about 100 units wide. A name may list more words to find it by after a bar: 'Server|rack host'.
const BLUE = '#a5d8ff', GREEN = '#b2f2bb', YELLOW = '#ffec99', RED = '#ffc9c9', VIOLET = '#d0bfff', GREY = '#e9ecef', TEAL = '#99e9f2', ORANGE = '#ffd8a8', WHITE = '#ffffff', INK = '#1e1e1e';
const pts = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
const shape = (type) => (x, y, width, height, backgroundColor = 'transparent', o) => ({ type, x, y, width, height, backgroundColor, ...o });
const box = shape('rectangle'), oval = shape('ellipse'), gem = shape('diamond');
const soft = (x, y, w, h, c, o) => box(x, y, w, h, c, { roundness: { type: 3 }, ...o });
const line = (s, backgroundColor = 'transparent', o) => { const p = pts(s), [x, y] = p[0]; return { type: 'line', x, y, points: p.map(([a, b]) => [a - x, b - y]), backgroundColor, ...o }; };
const curve = (s, c, o) => line(s, c, { roundness: { type: 2 }, ...o });
const arrow = (s, o) => ({ ...line(s), type: 'arrow', endArrowhead: 'arrow', ...o });
const words = (x, y, text, fontSize = 20, o) => ({ type: 'text', x, y, text, fontSize, ...o });
const dot = (x, y, r = 3, c = INK) => oval(x - r, y - r, r * 2, r * 2, c);
const thin = { strokeWidth: 1 }, thick = { strokeWidth: 4 };

const hatch = (x, y, w, n = 5) => Array.from({ length: n }, (_, i) => line(`${x + (w / n) * (i + .9)},${y} ${x + (w / n) * (i + .3)},${y + 10}`, undefined, thin));
const pins = (x, y0, y1, n, len) => Array.from({ length: n }, (_, i) => { const y = y0 + ((y1 - y0) * i) / (n - 1); return line(`${x},${y} ${x + len},${y}`); });

export const PACKS = [
  { name: 'Systems', items: {
    'Server|rack host': [soft(15, 0, 70, 30, GREY), soft(15, 35, 70, 30, GREY), soft(15, 70, 70, 30, GREY), ...[15, 50, 85].flatMap((y) => [dot(27, y, 3, '#2f9e44'), line(`50,${y} 74,${y}`)])],
    'Database|storage sql': [line('10,16 10,84', undefined), box(10, 16, 80, 68, BLUE, { strokeColor: 'transparent' }), oval(10, 68, 80, 32, BLUE), box(12, 60, 76, 24, BLUE, { strokeColor: 'transparent' }), line('10,16 10,84'), line('90,16 90,84'), curve('10,42 50,57 90,42'), oval(10, 0, 80, 32, '#d0ebff')],
    'Cloud|internet hosting': [curve('24,78 6,64 14,44 30,42 38,20 62,18 74,36 92,44 94,66 78,78 24,78', '#d0ebff')],
    'Person|user actor': [oval(32, 0, 36, 36, ORANGE), curve('12,96 18,58 50,46 82,58 88,96 12,96', BLUE)],
    'Team|users group people': [oval(6, 14, 26, 26, ORANGE), oval(68, 14, 26, 26, ORANGE), curve('-6,84 0,54 19,46 38,56 38,84 -6,84', GREEN), curve('62,84 62,56 81,46 100,54 106,84 62,84', GREEN), oval(35, 4, 30, 30, ORANGE), curve('22,92 28,52 50,40 72,52 78,92 22,92', BLUE)],
    'Laptop|computer': [soft(14, 10, 72, 52, GREY), box(21, 17, 58, 38, BLUE), line('2,72 14,62 86,62 98,72 98,78 2,78 2,72', GREY)],
    'Phone|mobile': [soft(26, 0, 48, 96, GREY), box(32, 12, 36, 66, BLUE), dot(50, 87, 4, WHITE)],
    'Browser|web page window': [soft(0, 8, 100, 80, WHITE), line('0,28 100,28'), dot(12, 18, 3, RED), dot(24, 18, 3, YELLOW), dot(36, 18, 3, GREEN), box(12, 40, 32, 34, BLUE), line('54,44 88,44'), line('54,57 88,57'), line('54,70 76,70')],
    'Gear|service settings api': [...[0, 45, 90, 135].map((a) => box(41, 2, 18, 96, GREY, { angle: (a * Math.PI) / 180 })), oval(14, 14, 72, 72, GREY), oval(34, 34, 32, 32, WHITE)],
    'Queue|messages stream': [soft(0, 26, 100, 44, WHITE), ...[10, 32, 54].map((x, i) => box(x, 36, 16, 24, [VIOLET, VIOLET, GREY][i])), arrow('78,48 96,48')],
    'Lock|security login': [curve('28,46 28,18 50,4 72,18 72,46'), soft(14, 44, 72, 52, YELLOW), dot(50, 65, 6), line('50,68 50,82', undefined, thick)],
    'Key|access secret': [oval(0, 28, 44, 44, YELLOW), oval(12, 40, 20, 20, WHITE), line('44,46 98,46 98,68 88,68 88,56 78,56 78,66 68,66 68,56 44,56', YELLOW)],
    'Folder|files': [line('4,20 38,20 48,32 96,32 96,86 4,86 4,20', YELLOW), line('4,44 96,44')],
    'Document|file page': [line('18,0 62,0 84,22 84,98 18,98 18,0', WHITE), line('62,0 62,22 84,22', undefined), line('30,40 72,40'), line('30,56 72,56'), line('30,72 58,72')],
    'Globe|world web': [oval(4, 4, 92, 92, '#d0ebff'), oval(30, 4, 40, 92), line('4,50 96,50'), curve('14,24 50,32 86,24'), curve('14,76 50,68 86,76')],
    'Message|mail email': [soft(0, 16, 100, 68, WHITE), line('4,20 50,56 96,20')],
    'Chart|report analytics': [line('6,4 6,94 98,94'), box(18, 56, 16, 38, BLUE), box(42, 32, 16, 62, GREEN), box(66, 12, 16, 82, YELLOW)],
    'Clock|time schedule': [oval(4, 4, 92, 92, WHITE), line('50,24 50,50 70,62', undefined, thick), dot(50, 50, 3)],
  } },
  { name: 'Flow', items: {
    'Start|end terminal pill': [soft(0, 24, 110, 48, GREEN), words(32, 35, 'Start')],
    'Step|process action': [box(0, 14, 110, 66, BLUE), words(35, 34, 'Step')],
    'Decision|if question branch': [gem(0, 0, 110, 96, YELLOW), words(50, 34, '?', 24)],
    'Data|input output': [line('22,16 112,16 90,80 0,80 22,16', VIOLET)],
    'Subprocess|routine': [box(0, 14, 110, 66, BLUE), line('12,14 12,80'), line('98,14 98,80')],
    'Papers|documents report': [curve('10,8 10,80 32,88 56,78 80,70 102,78 102,8', WHITE), line('10,8 102,8'), line('26,28 86,28'), line('26,44 86,44')],
    'Wait|delay': [line('0,16 62,16'), curve('62,16 100,48 62,80'), line('62,80 0,80 0,16')],
    'Join|merge or': [oval(8, 8, 80, 80, WHITE), line('48,8 48,88'), line('8,48 88,48')],
    'Note|comment sticky': [line('0,0 96,0 96,70 70,96 0,96 0,0', YELLOW), line('70,96 70,70 96,70', '#ffe066')],
    'Speech|callout bubble': [line('8,4 104,4 104,64 48,64 26,90 28,64 8,64 8,4', WHITE), line('24,24 88,24'), line('24,42 70,42')],
    'Tick|check done yes': [oval(4, 4, 92, 92, GREEN), line('26,52 44,70 76,32', undefined, thick)],
    'Cross|no wrong stop': [oval(4, 4, 92, 92, RED), line('32,32 68,68', undefined, thick), line('68,32 32,68', undefined, thick)],
    'Warning|alert risk': [line('50,4 98,92 2,92 50,4', YELLOW), line('50,34 50,64', undefined, thick), dot(50, 78, 4)],
    'Idea|lightbulb': [curve('34,68 16,44 24,14 50,2 76,14 84,44 66,68', YELLOW), line('34,68 66,68'), box(36, 70, 28, 18, GREY), line('36,79 64,79'), line('44,96 56,96')],
    'Star|favourite': [line('50,2 64,36 98,38 72,60 82,96 50,76 18,96 28,60 2,38 36,36 50,2', YELLOW)],
    'Flag|goal milestone': [line('20,2 20,100', undefined, thick), curve('20,8 50,2 66,14 94,8 94,50 66,56 50,44 20,50', RED)],
    'Target|aim': [oval(2, 2, 96, 96, RED), oval(20, 20, 60, 60, WHITE), oval(37, 37, 26, 26, RED)],
  } },
  { name: 'Electronics', items: {
    'Resistor': [line('0,50 18,50 24,34 36,66 48,34 60,66 72,34 80,50 100,50')],
    'Capacitor': [line('0,50 42,50'), line('42,24 42,76', undefined, thick), line('58,24 58,76', undefined, thick), line('58,50 100,50')],
    'Inductor|coil': [line('0,50 14,50'), ...[14, 32, 50, 68].map((x) => curve(`${x},50 ${x + 2},34 ${x + 9},28 ${x + 16},34 ${x + 18},50`)), line('86,50 100,50')],
    'Diode': [line('0,50 34,50'), line('34,26 34,74 66,50 34,26', GREY), line('66,26 66,74', undefined, thick), line('66,50 100,50')],
    'LED|light': [line('0,58 34,58'), line('34,34 34,82 66,58 34,34', RED), line('66,34 66,82', undefined, thick), line('66,58 100,58'), arrow('52,28 66,8', thin), arrow('66,34 80,14', thin)],
    'Switch|button': [line('0,60 26,60'), dot(28, 60, 4, WHITE), line('30,57 70,32', undefined, thick), dot(74, 60, 4, WHITE), line('78,60 102,60')],
    'Battery|cell power': [line('0,50 36,50'), line('36,20 36,80'), line('48,36 48,64', undefined, thick), line('60,20 60,80'), line('72,36 72,64', undefined, thick), line('72,50 104,50'), words(16, 14, '+', 20)],
    'Ground|gnd earth': [line('50,8 50,50'), line('16,50 84,50'), line('29,64 71,64'), line('42,78 58,78')],
    'MOSFET|transistor fet switch': [line('0,56 30,56 30,28'), line('30,28 30,72', undefined, thick), ...[24, 44, 64].map((y) => line(`42,${y} 42,${y + 13}`, undefined, thick)), line('42,30 74,30 74,2'), line('42,70 74,70 74,98'), arrow('72,50 46,50'), line('72,50 74,50 74,70')],
    'Transistor|bjt npn': [oval(14, 8, 80, 84), line('0,50 40,50'), line('40,26 40,74', undefined, thick), line('40,40 72,18 72,0'), arrow('40,60 70,82'), line('72,83 72,100')],
    'Op-amp|amplifier': [line('20,6 20,94 92,50 20,6', WHITE), line('0,30 20,30'), line('0,70 20,70'), line('92,50 110,50'), words(26, 18, '–', 20), words(26, 58, '+', 20)],
    'Chip|mcu microcontroller ic stm32 esp': [...pins(0, 18, 82, 5, 16), ...pins(84, 18, 82, 5, 16), soft(16, 2, 68, 96, '#495057'), dot(27, 14, 4, WHITE), words(31, 38, 'MCU', 18, { strokeColor: WHITE })],
    'Board|pcb module dev kit': [soft(0, 6, 110, 84, GREEN), box(38, 30, 34, 34, '#495057'), box(-6, 34, 18, 24, GREY), ...[24, 38, 52, 66, 80, 94].flatMap((x) => [dot(x, 14, 2.5, YELLOW), dot(x, 82, 2.5, YELLOW)]), box(84, 40, 14, 10, ORANGE)],
    'Motor': [oval(12, 10, 78, 78, GREY), words(40, 34, 'M', 28), line('0,49 12,49'), line('90,49 102,49')],
    'Antenna|wifi radio wireless': [line('50,34 50,98', undefined, thick), line('30,98 70,98'), dot(50, 30, 5, RED), curve('34,46 26,30 34,14'), curve('66,46 74,30 66,14'), curve('20,56 8,30 20,4'), curve('80,56 92,30 80,4')],
    'Sensor|probe input': [soft(8, 20, 84, 60, TEAL), oval(20, 34, 32, 32, WHITE), oval(29, 43, 14, 14, INK), line('64,38 80,38'), line('64,50 80,50'), line('64,62 80,62')],
    'Camera': [soft(0, 22, 100, 64, GREY), box(32, 10, 36, 13, GREY), oval(28, 32, 44, 44, WHITE), oval(39, 43, 22, 22, BLUE), dot(86, 34, 3, RED)],
    'Signal|wave square pulse': [line('0,74 16,74 16,26 36,26 36,74 56,74 56,26 76,26 76,74 96,74')],
  } },
  { name: 'Structures', items: {
    'Beam': [box(0, 42, 140, 14, GREY)],
    'Column': [box(43, 0, 14, 110, GREY)],
    'Portal frame|building': [line('0,110 0,0 140,0 140,110 128,110 128,12 12,12 12,110 0,110', GREY)],
    'Two-storey frame|building bay': [line('6,120 6,4 134,4 134,120', undefined, thick), line('6,62 134,62', undefined, thick), line('70,4 70,120', undefined, thick), ...[6, 70, 134].flatMap((x) => [4, 62].map((y) => dot(x, y, 4, WHITE)))],
    'Truss|bridge roof': [line('0,76 160,76 120,10 40,10 0,76', undefined, thick), line('40,10 80,76 120,10'), line('40,10 40,76'), line('120,10 120,76'), line('80,76 80,10'), ...[[0, 76], [40, 76], [80, 76], [120, 76], [160, 76], [40, 10], [80, 10], [120, 10]].map(([x, y]) => dot(x, y, 4, WHITE))],
    'Pin support|hinged': [line('50,10 78,56 22,56 50,10', BLUE), dot(50, 10, 5, WHITE), line('8,58 92,58'), ...hatch(8, 58, 84)],
    'Roller support': [line('50,6 76,46 24,46 50,6', BLUE), dot(50, 6, 5, WHITE), oval(26, 47, 13, 13, WHITE), oval(44, 47, 13, 13, WHITE), oval(62, 47, 13, 13, WHITE), line('8,61 92,61'), ...hatch(8, 61, 84)],
    'Fixed support|clamp wall': [box(0, 40, 90, 14, GREY), line('0,10 0,84', undefined, thick), ...[14, 28, 42, 56, 70].map((y) => line(`0,${y} -11,${y + 9}`, undefined, thin))],
    'Point load|force': [arrow('50,0 50,84', { strokeColor: '#e03131', strokeWidth: 4 }), words(60, 6, 'P', 24, { strokeColor: '#e03131' })],
    'Spread load|distributed udl': [line('0,14 140,14', undefined, { strokeColor: '#e03131' }), ...[0, 28, 56, 84, 112, 140].map((x) => arrow(`${x},14 ${x},58`, { strokeColor: '#e03131' })), words(62, -14, 'w', 20, { strokeColor: '#e03131' })],
    'Moment|couple torque': [{ ...arrow('26,74 10,42 28,12 62,8 84,34 78,60', { strokeColor: '#e03131', strokeWidth: 4 }), roundness: { type: 2 } }, words(38, 28, 'M', 24, { strokeColor: '#e03131' })],
    'Hinge|joint': [box(0, 40, 44, 14, GREY), box(64, 40, 44, 14, GREY), oval(44, 37, 20, 20, WHITE)],
    'Dimension|length measure': [{ ...arrow('4,40 136,40'), startArrowhead: 'arrow' }, line('0,24 0,56'), line('140,24 140,56'), words(62, 12, 'L', 20)],
    'Bolted plate|connection steel': [box(10, 4, 80, 92, GREY), ...[24, 50, 76].flatMap((y) => [oval(24, y - 6, 12, 12, WHITE), oval(64, y - 6, 12, 12, WHITE)])],
    'I-section|steel profile': [line('10,4 90,4 90,18 57,18 57,82 90,82 90,96 10,96 10,82 43,82 43,18 10,18 10,4', GREY)],
    'Foundation|footing concrete': [box(36, 0, 28, 50, GREY), box(0, 50, 100, 26, GREY), ...hatch(-4, 78, 108, 7)],
  } },
];
/** Shapes for Excalidraw's own converter, one group for each icon. */
export function skeleton(parts, id) {
  return parts.map((p) => ({ strokeColor: INK, fillStyle: 'solid', strokeWidth: 2, roughness: 1, roundness: null, ...(p.type === 'text' ? { fontFamily: 5 } : {}), ...p, groupIds: [id] }));
}
