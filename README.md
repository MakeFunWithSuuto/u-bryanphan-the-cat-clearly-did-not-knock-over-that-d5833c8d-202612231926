# Who, Me?

[![make.fun · u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d](https://make.fun/badge/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d.svg)](https://make.fun/bounty/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d)
[![rank](https://make.fun/badge/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d/MakeFunWithSuuto/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d-202612231926/rank.svg)](https://make.fun/bounty/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d)
[![reward](https://make.fun/badge/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d/MakeFunWithSuuto/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d-202612231926/reward.svg)](https://make.fun/bounty/u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-the-cat-clearly-did-not-knock-over-that-d5833c8d)

![The picture: a ginger cat under a tilted halo whistles and looks away from a toppled mug](screenshots/entry.png)

A ginger cat sits under its own halo, whistling and looking anywhere but down. The "BEST CAT" mug is on its side, the coffee is running off the table, and one white paw is brown up to the ankle.

`main.ts` paints the 1024×1024 picture from scratch and writes it to `/output/entry.png`. It uses no packages, fonts or image files. Fur, coffee, lettering and the PNG encoding are all in this repository.

## Run it

Node 22.18 or later runs the TypeScript directly.

```sh
node main.ts out.png
```

Without an argument it writes `/output/entry.png`. A run takes about 11 seconds.

## Files

| File | What it paints or does |
| --- | --- |
| `main.ts` | Layers the scene, adds vignette and grain, keeps the PNG under 1 MiB |
| `src/room.ts` | Wall, round window behind the head, table, plant |
| `src/cat.ts` | The cat: fur, soaked paw, averted eyes, whistle, halo |
| `src/evidence.ts` | Toppled mug, spill, paw prints, steam |
| `src/canvas.ts` | Shading and soft-edged drawing on a float canvas |
| `src/geometry.ts` | Signed distance shapes |
| `src/noise.ts` | Seeded randomness and value noise |
| `src/png.ts` | PNG encoder |
