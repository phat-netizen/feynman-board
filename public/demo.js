// A ready-made lesson with one classic mistake, so a newcomer sees the whole loop without teaching or spending anything.
const DEMO = ui => {
  const vi = ui === 'vi', round = (x, y, rx, ry = rx) => Array.from({ length: 49 }, (_, i) => [Math.round(x + rx * Math.cos(i / 48 * 6.283)), Math.round(y + ry * Math.sin(i / 48 * 6.283))]);
  const strokes = [], log = [];
  const draw = (g, t, t1, c, p, more = {}) => {
    if (!strokes.some(s => s.g === g)) log.push({ t, k: 'draw', g });
    const x = p.map(q => q[0]), y = p.map(q => q[1]), w = more.tx ? more.tx.length * 18 : 0, h = more.tx ? 50 : 0;
    strokes.push({ id: strokes.length, page: 0, g, t, t1, c, p, b: [Math.min(...x), Math.min(...y), Math.max(...x) + w, Math.max(...y) + h], ...more });
  };
  const say = (t, text) => log.push({ t, k: 'say', text });
  say(500, vi ? 'Hôm nay mình giảng vì sao có mùa. Ở giữa là mặt trời.' : 'Today I will explain why we have seasons. The Sun is in the middle.');
  draw(1, 900, 2400, 1, round(600, 350, 75)); draw(1, 2500, 3400, 1, [[vi ? 535 : 568, 435]], { tx: vi ? 'Mặt trời' : 'Sun' });
  say(5200, vi ? 'Trái đất đi một vòng quanh mặt trời hết một năm.' : 'The Earth takes one year to go around the Sun.');
  draw(2, 5500, 8200, 0, round(600, 350, 430, 235));
  draw(3, 9000, 9900, 3, round(170, 350, 42)); draw(3, 10000, 10700, 3, [[vi ? 65 : 20, 400]], { tx: vi ? 'Hè' : 'Summer' });
  draw(4, 11400, 12300, 3, round(1030, 350, 42)); draw(4, 12400, 13100, 3, [[1060, 400]], { tx: vi ? 'Đông' : 'Winter' });
  const p = round(170, 350, 30); log.push({ t: 14000, k: 'point', gs: [3], b: [140, 320, 200, 380], p, d: 2500 });
  say(14100, vi ? 'Mùa hè nóng hơn vì lúc đó trái đất ở gần mặt trời hơn.' : 'Summer is hotter because the Earth is closer to the Sun then.');
  log.push({ t: 19500, k: 'stu', m: 'ask', g: 3, text: vi ? 'Vậy mùa hè là cả trái đất cùng nóng một lúc hả bạn?' : 'So in summer the whole Earth gets hot at the same time?' });
  say(24500, vi ? 'À không, mỗi nơi một khác. Với lại trục trái đất còn bị nghiêng nữa.' : 'Well no, it depends on where you are. Oh, and the axis is tilted too.');
  draw(5, 25500, 26500, 2, [[143, 283], [152, 305], [170, 350], [188, 395], [197, 417]]);
  const j = vi ? {
    verdict: 'Bạn nắm đường đi của trái đất, nhưng nguyên nhân sinh ra mùa thì chưa đúng.',
    wrong: [{ quote: 'Mùa hè nóng hơn vì lúc đó trái đất ở gần mặt trời hơn', why: 'Trái đất ở xa mặt trời nhất vào đầu tháng 7, đúng giữa mùa hè của bán cầu Bắc.', correct: 'Mùa có là do trục trái đất nghiêng khoảng 23,5 độ. Nửa nào ngả về phía mặt trời thì nắng chiếu thẳng hơn và ngày dài hơn, nên nóng hơn.' }],
    missing: [{ point: 'Hai bán cầu có mùa ngược nhau', why: 'Việt Nam vào hè thì Úc vào đông. Khoảng cách tới mặt trời không giải thích được điều này.' }],
    confusing: [{ quote: 'trục trái đất còn bị nghiêng nữa', why: 'Đây mới là ý chính, nhưng bạn nói lướt qua và không nối nó với mùa.', try: 'Cầm đèn pin chiếu thẳng rồi chiếu xiên xuống bàn: chiếu xiên thì vệt sáng loang rộng và yếu đi.' }],
    delivery: ['Trục nghiêng được vẽ cuối cùng. Vẽ nó ngay khi vẽ trái đất thì hình tự giải thích được mùa.'],
    solid: ['Trái đất đi một vòng quanh mặt trời hết một năm.'], reteach: ['Trục nghiêng tạo ra mùa thế nào? Tự kiểm tra: vì sao Úc đón Giáng sinh giữa mùa hè?'],
  } : {
    verdict: 'You know how the Earth moves, but the cause of the seasons is not right yet.',
    wrong: [{ quote: 'Summer is hotter because the Earth is closer to the Sun then', why: 'The Earth is farthest from the Sun in early July, in the middle of the northern summer.', correct: 'Seasons come from the tilt of the axis, about 23.5 degrees. The half leaning toward the Sun gets more direct light and longer days, so it is hotter.' }],
    missing: [{ point: 'The two hemispheres have opposite seasons', why: 'When it is summer in Europe it is winter in Australia. Distance from the Sun cannot explain that.' }],
    confusing: [{ quote: 'the axis is tilted too', why: 'This is the main idea, but you mentioned it in passing and never connected it to the seasons.', try: 'Shine a torch straight down on a table, then at an angle: the slanted light spreads out and gets weaker.' }],
    delivery: ['The tilted axis came last. Draw it together with the Earth and the picture explains the seasons by itself.'],
    solid: ['The Earth goes around the Sun once a year.'], reteach: ['How does the tilt make seasons? Check yourself: why is Christmas in the middle of summer in Australia?'],
  };
  const r = vi ? { understood: ['Trái đất đi quanh mặt trời, một vòng là một năm.', 'Mùa hè là lúc trái đất ở gần mặt trời nên nóng.'], unclear: ['Trục bị nghiêng thì liên quan gì tới mùa?'] }
    : { understood: ['The Earth goes around the Sun, once a year.', 'Summer is when the Earth is close to the Sun, so it is hot.'], unclear: ['What does the tilted axis have to do with seasons?'] };
  return { demo: true, topic: vi ? 'Vì sao có mùa?' : 'Why do we have seasons?', last: 27000, strokes, log, report: { r, j } };
};
