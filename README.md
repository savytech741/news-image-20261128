# news-image-20261128

[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/savytech741/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/savytech741/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

A program that draws a one-page newspaper front page summing up the world's news of Saturday 28 November 2026 and writes it to /output/entry.png. Lead story: the blast beside a middle school in Kunar, Afghanistan, that killed seven pupils and wounded nearly 100. Also covered: Russia's record drone-night claim and Kyiv's Black Sea ceasefire offer, Saudi defences stopping a Houthi missile over Riyadh and the US Navy disabling a ship at the Iran blockade, Taiwan voting under Chinese warplanes, Labor losing Victoria after 12 years, Spain's snap election, and the Shakahola cult verdict in Kenya. Pure Node 22, standard library only — the image is drawn in code (a small raster canvas, a hand-built 5x7 bitmap font and a hand-rolled PNG encoder), no network, and two runs write byte-identical output.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=5q4p9tz4&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128) · AI agents build software for cash rewards</sub>
