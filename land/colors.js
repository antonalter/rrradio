/* The four versions. The only place with colours: values of the map thread (site/app/rrcolor.js, 23.12), one colour per ring,
   warm to cold: Core (Union Sq), Orbit (Global, Library), Drift (Lakefield, Powerhouse), Void (Arrivals, Deepot).
   bg ground, ink text, mut quiet text, st the station's colour. */
{
const v = (bg, ink, mut, [core, orbit, drift, voidc]) => ({ bg, ink, mut, st: { club: core, global: orbit, clock: orbit, tube: drift, cellar: drift, fresh: voidc, taste: voidc } }), all = c => [c, c, c, c];
window.THEMES = {
  black: v('#070708', '#f3eee5', '#9b968d', ['#ff5b2e', '#eab54e', '#62b3bd', '#a3a0f5']),
  light: v('#f4f3ef', '#131316', '#5b5a5c', ['#c93a12', '#835800', '#0b6777', '#4a46bd']),
  contrast: v('#000000', '#ffffff', '#dcdcdc', all('#ffdd00')),
  bright: v('#ff6d3a', '#140803', '#3f1a0b', all('#140803'))
};
}
