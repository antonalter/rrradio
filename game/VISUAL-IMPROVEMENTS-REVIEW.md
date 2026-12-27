# Visual Improvements Review — RRRadio Game

**Branch:** `visual-aniso-tech`  
**Date:** 27 Dec 2026  
**Status:** Experimental / for Anton review

---

## 1. Core Goal

Improve visual quality of buildings, walls, facades and interior surfaces **without abandoning the existing hand-drawn / procedural / stylized aesthetic**.

No photorealism. No heavy PBR. Stay on the current drawn base (simple geometry, ink, glow, flat shading) and only layer new material behaviour on top.

---

## 2. Dual Aesthetic

### A. Matte + Graphic (walls, facades)
- Flat, matte surfaces
- Strong graphic language: posters, geometric patterns, signage
- Dominant on most structural surfaces

### B. Glossy / Tech (glass, metal, plastic, partitions)
- Stylized specular highlights
- Soft simplified reflections / light streaks
- Controlled by level of disclosure

---

## 3. Progressive Intensity by Level

| Level   | Matte dominance | Tech / Gloss intensity | Feeling              |
|---------|-----------------|------------------------|----------------------|
| Player  | 90–100%         | 10–20%                 | Familiar “old” city  |
| Ride    | 70–80%          | 40–60%                 | Transition           |
| City    | 50–60%          | 80–100%                | Full tech layer      |
| Lab     | configurable    | can be highest         | Most modern          |

Controlled by uniform `tech` (0.0 → 1.0) from `levels.js`.

---

## 4. What Was Added in This Branch

### Anisotropic Specular (simplified Ward)

For metal / tech surfaces:

- Stretched highlights along a tangent direction (brushed metal look)
- Cheap (few dots + one exp)
- Object-space tangent (no UV required)
- Strength multiplied by `tech`

**Temporary metal detection:** `q1.z > 0.7` (high self-glow).  
Later replace with proper material type flag.

### Files

- `game/rrsites-aniso-fs.js` — full fragment shader ready to drop into `rrsites.js`
- This review document

---

## 5. How to Test

1. Copy the `FS` string from `rrsites-aniso-fs.js` into `rrsites.js`
2. Add uniform:
   ```js
   U.tech = g.getUniformLocation(prog, 'tech');
   ```
3. Each frame:
   ```js
   g.uniform1f(U.tech, techLevel); // 0.15 Player / 0.55 Ride / 0.9 City
   ```
4. Make some surfaces use high self-glow (`m('X', 0.6, 0.85)` or similar) so they pick up the anisotropic layer

---

## 6. Open Questions for Anton

- How strong should the gloss be at City level?
- Keep temporary `q1.z > 0.7` flag or introduce proper material type now?
- Any preference for tangent direction on frames/partitions?
- Proceed to glass fresnel next, or first tune metal?

---

**Ready for review.** Live site untouched.
