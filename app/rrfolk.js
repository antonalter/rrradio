/* rrfolk — who they are. Eight bodies, and from them as many people as we like. DRAFT.
   What all of them share, so that they read as one family: the long figure, clothes drawn with the line of a groove, a face
   that is rubbed out, and one thing in the colour of the station. What makes each a person: body, age, skin, hair, the
   pattern of the cloth, a word on the shirt, how they walk. */
(function (G) {
  'use strict';
  /* skin as it is, a little dusty. Never mixed with the paper: a dark person stays dark in the white theme */
  const SKIN = { deep: [.27, .18, .14], dark: [.37, .25, .19], brown: [.49, .34, .25], copper: [.6, .42, .31], olive: [.69, .52, .39], tan: [.74, .57, .44], light: [.8, .65, .55] };
  const W = ['DRONE', 'B-SIDE', 'SLOW', 'HUM', 'MICRO', 'NO WAVE', 'FOG', 'TAPE HISS', 'LOUD', 'MOTORIK', 'LOST & FOUND', 'DUB', 'R', '33 RPM', 'GATE 7', 'SILENCE'], w = q => W.indexOf(q);
  /* part: not all of them is here (see rrcast). pat: 0 grooves, 1 lines down, 2 slanting, 3 dots, 4 broad bands on the shirt, 9 plain. mask: 0 no face, 1 grooves, 2 shifted planes, 3 a bar. form: legs, width, head */
  const P = (id, body, skin, o) => [id, Object.assign({ body, skin: SKIN[skin], mask: 1, seed: id.length * .37 % 1 }, o)];
  const FOLK = Object.fromEntries([
    P('sol', 'ade', 'deep', { pat: 0, tone: .3, word: w('DUB'), mask: 1 }),
    P('mira', 'mira', 'olive', { pat: 4, tone: .4, word: null, mask: 0 }),
    P('otto', 'jonas', 'light', { pat: 9, tone: .55, hair: 'kemal', grey: .7, mask: 1, form: [.95, 1.12, 1] }),
    P('nana', 'yuki', 'copper', { pat: 3, tone: .35, grey: .8, mask: 2, form: [.88, 1.18, 1.03] }),
    P('vic', 'kemal', 'dark', { pat: 1, tone: .22, part: 3, mask: 3, seed: .2, form: [1.06, .92, .97] }),
    P('amma', 'noor', 'deep', { pat: 2, tone: .35, word: w('LOUD'), mask: 1 }),
    P('bo', 'oskar', 'brown', { pat: 0, tone: .62, hair: 'ade', mask: 0, form: [.93, 1.2, 1] }),
    P('lin', 'lin', 'tan', { pat: 0, tone: .24, word: w('SLOW'), mask: 2 }),
    P('teo', 'ade', 'copper', { pat: 2, tone: .5, word: w('B-SIDE'), hair: 'mira', mask: 3, seed: .8 }),
    P('ines', 'noor', 'tan', { pat: 0, tone: .55, word: w('FOG'), hair: 'lin', grey: .35, mask: 1, form: [1.04, .9, .97] }),
    P('kwame', 'jonas', 'deep', { pat: 1, tone: .5, hair: 'ade', mask: 0, form: [1.05, .95, .98] }),
    P('mei', 'mira', 'light', { pat: 9, tone: .3, word: w('MICRO'), hair: 'yuki', mask: 1 }),
    P('ravi', 'oskar', 'copper', { pat: 1, tone: .4, hair: 'kemal', grey: .12, mask: 1 }),
    P('fay', 'yuki', 'deep', { pat: 0, tone: .5, hair: 'noor', part: 1, mask: 1, form: [1.08, .95, .97] }),
    P('gil', 'kemal', 'olive', { pat: 9, tone: .45, hair: 'jonas', grey: .75, part: 2, mask: 2, form: [.94, 1.1, 1.02] }),
    P('zee', 'lin', 'dark', { pat: 4, tone: .5, word: w('R'), hair: 'mira', mask: 3, seed: .7 }),
    P('hugo', 'ade', 'tan', { pat: 9, tone: .25, word: w('DRONE'), hair: '', mask: 1 }),
    P('aya', 'mira', 'brown', { pat: 0, tone: .55, word: w('HUM'), hair: 'noor', mask: 1, form: [.97, 1.12, 1] })
  ]);
  /* most wear ink; only a few, named by the scene, wear the station's colour */
  const quiet = {}; for (const k in FOLK) quiet[k] = Object.assign({}, FOLK[k], { plain: 1 });
  G.RRFolk = { FOLK, SKIN, WORDS: W, look: (id, loud) => (loud === false ? quiet : FOLK)[id] };
})(typeof window !== 'undefined' ? window : this);
