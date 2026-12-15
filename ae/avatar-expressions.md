# After Effects — Avatar hero (Mahery)

After Effects ne peut pas être piloté depuis le site. Colle ces expressions dans AE, puis exporte en **Lottie** (Bodymovin) si tu veux remplacer `/avatar.webp` par une anim JSON.

## Setup recommandé

1. Comp 1080×1920 (ou 1080×1080), fond transparent
2. Layer `Avatar` = `avatar.png` (fond transparent)
3. Null `CTRL` avec Slider Controls : `Breath`, `LookX`, `LookY`, `Enter`

## Position (breath + look) — sur Avatar > Position

```js
ctrl = thisComp.layer("CTRL");
breath = ctrl.effect("Breath")("Slider"); // 0–12
lookX = ctrl.effect("LookX")("Slider");   // -40–40
lookY = ctrl.effect("LookY")("Slider");   // -20–20

bx = Math.sin(time * 1.1) * breath;
by = Math.cos(time * 0.85) * breath * 0.55;

value + [bx + lookX, by + lookY];
```

## Scale — entrée avec inertial bounce

Keyframes : 0s → 92%, 0.55s → 100%. Puis expression :

```js
amp = 0.08;
freq = 2.5;
decay = 6.0;
n = 0;
if (numKeys > 0) {
  n = nearestKey(time).index;
  if (key(n).time > time) n--;
}
if (n > 0) {
  t = time - key(n).time;
  v = velocityAtTime(key(n).time - 0.001);
  value + v * (amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t));
} else {
  value;
}
```

## Rotation — léger follow du look

```js
ctrl = thisComp.layer("CTRL");
lookX = ctrl.effect("LookX")("Slider");
value + lookX * 0.04;
```

## Opacity — fade in

Keyframes 0→100% sur 0.45s, ease out. Ou :

```js
ease(time, 0, 0.45, 0, 100);
```

## Export web

1. Window → Extensions → Bodymovin
2. Render JSON
3. Place le fichier dans `src/motion/lottie/` et branche-le via `LottieIcon` / `lottie-web` si tu remplaces l’image statique

Le site utilise déjà l’équivalent web (entrée bounce + idle + parallaxe curseur) sur `.fig-photo`.
