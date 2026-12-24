/* rrfolk — who they are. Eight bodies, and from them as many people as we like. DRAFT.
   What all of them share, so that they read as one family: the long figure, one big clear shape, a head of smooth stone, and one
   thing in the colour of the station. What makes each a person: size, stuff, coat or skirt, hat or hair, a word, how they walk. */
(function (G) {
  'use strict';
  /* skin as it is, a little dusty. Never mixed with the paper: a dark person stays dark in the white theme */
  /* what they are made of: never mixed with the paper, a dark person stays dark in the white theme */
  const SKIN = { plaster: [.87, .84, .78], sand: [.79, .69, .55], clay: [.7, .45, .33], copper: [.56, .35, .24], walnut: [.36, .24, .17], basalt: [.24, .23, .25] };
  const W = ['DRONE', 'B-SIDE', 'SLOW', 'HUM', 'MICRO', 'NO WAVE', 'FOG', 'TAPE HISS', 'LOUD', 'MOTORIK', 'LOST & FOUND', 'DUB', 'R', '33 RPM', 'GATE 7', 'SILENCE'], w = q => W.indexOf(q);
  /* fig: the shape (rrmime.js). wear: coat, dress, skirt, short; hem 0 the hips … 1 the ground; sleeve 0 bare, 2 wide; loud: which thing
     has the colour of the station. form: legs, width, head */
  const P = (id, body, skin, fig, o) => [id, Object.assign({ id, body, skin: SKIN[skin], fig }, o)];
  const FOLK = Object.fromEntries([
    P('sol', 'ade', 'walnut', { hair: 'crop', hat: 'phones', wear: 'coat', hem: .62, coatT: .94, lowT: .47, loud: 'phones' }, { form: [1.05, 1, 1] }),
    P('mira', 'mira', 'sand', { hair: 'bob', wear: 'dress', hem: .42, sleeve: 0, loud: 'dress', flare: .2, topT: 1 }),
    P('otto', 'jonas', 'plaster', { hat: 'brim', wear: 'coat', hem: .74, sleeve: 2, coatT: .59, topT: .59, lowT: .35, loud: 'scarf', scarf: 1, fat: 1.12 }, { form: [.97, 1.08, 1] }),
    P('nana', 'yuki', 'copper', { hair: 'bun', hairT: .85, wear: 'dress', hem: .78, fat: 1.22, sleeve: 2, topT: .85, coatT: .85, loud: 'bag', bag: 1 }, { form: [.92, 1.05, 1.03] }),
    P('vic', 'kemal', 'clay', { hair: 'crop', wear: 'coat', hem: .5, coatT: .35, topT: .35, lowT: .83, bag: 1, loud: 'bag', flare: .15 }, { form: [1.08, .95, .97] }),
    P('amma', 'noor', 'basalt', { hair: 'puff', wear: 'skirt', hem: .86, sleeve: 0, loud: 'skirt', topT: 1, flare: .22 }),
    P('bo', 'oskar', 'copper', { hat: 'beanie', fat: 1.28, sleeve: 0, topT: .94, lowT: .59, bell: .012, loud: 'hat' }, { form: [.95, 1.1, 1] }),
    P('lin', 'lin', 'sand', { hair: 'tail', crop: 1, sleeve: 2, bell: .02, topT: 1, lowT: .35, loud: 'top' }, { word: w('SLOW') }),
    P('teo', 'ade', 'copper', { hat: 'peak', sleeve: 0, bell: .014, loud: 'hat', topT: .89, lowT: .41 }, { word: w('B-SIDE') }),
    P('ines', 'noor', 'plaster', { hair: 'long', wear: 'coat', hem: .84, coatT: 1, topT: 1, lowT: .59, loud: 'scarf', scarf: 1 }, { form: [1.05, .92, .97] }),
    P('kwame', 'jonas', 'basalt', { hair: 'crop', hat: 'brim', sleeve: 2, bell: .012, topT: 1, lowT: .94, loud: 'hat' }, { form: [1.06, .95, .98] }),
    P('mei', 'mira', 'plaster', { hair: 'bob', wear: 'short', sleeve: 2, bands: 1, topT: 1, lowT: .29, loud: 'top' }),
    P('ravi', 'oskar', 'clay', { hair: 'crop', hat: 'peak', wear: 'coat', hem: .3, coatT: .73, topT: .73, lowT: .47, loud: 'scarf', scarf: 1, bell: .01 }),
    P('fay', 'yuki', 'walnut', { hair: 'puff', wear: 'dress', hem: .3, sleeve: 2, topT: .65, coatT: .65, lowT: 1, bag: 1, loud: 'bag' }, { form: [1.1, .95, .97] }),
    P('gil', 'kemal', 'plaster', { hat: 'hood', wear: 'coat', hem: .66, sleeve: 2, coatT: .4, topT: .4, lowT: .71, loud: 'none' }, { form: [.97, 1.05, 1.02] }),
    P('zee', 'lin', 'walnut', { hair: 'bob', hat: 'phones', wear: 'skirt', hem: .3, sleeve: 0, topT: 1, coatT: .41, loud: 'phones' }, { word: w('R') }),
    P('hugo', 'ade', 'sand', { hat: 'beanie', sleeve: 2, bell: .016, bands: 1, topT: .71, lowT: .35, loud: 'top' }),
    P('aya', 'mira', 'copper', { hair: 'puff', wear: 'dress', hem: .66, sleeve: 0, loud: 'dress', flare: .26 }, { form: [.98, 1.05, 1] })
  ]);
  for (const k in FOLK) if (FOLK[k].fig.fat > 1.2) FOLK[k].fig.sh = 1.04;
  /* most wear ink; only a few, named by the scene, wear the station's colour */
  const quiet = {}; for (const k in FOLK) quiet[k] = Object.assign({}, FOLK[k], { plain: 1 });
  /* somebody with this body, always the same one for the same thing in their hands */
  const any = (body, key) => { const L = Object.values(FOLK).filter(f => f.body === body), s = String(key || ''); let n = 0; for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 9973; return L[n % L.length] };
  G.RRFolk = { FOLK, any, SKIN, WORDS: W, look: (id, loud) => (loud === false ? quiet : FOLK)[id] };
})(typeof window !== 'undefined' ? window : this);
