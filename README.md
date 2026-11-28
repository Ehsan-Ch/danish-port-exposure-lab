# Danish Port Exposure Lab

Compare international freight concentration across major Danish ports, then test how a hypothetical reduction in one partner’s cargo volume would affect each port. Choose a baseline year from 2019 to 2025, a direction, a reported partner and a reduction from 0% to 100%. View each port’s partner mix and export the comparison to CSV.

[Open the dashboard](https://ehsan-ch.github.io/danish-port-exposure-lab/)

## Findings

- In 2025, the published aggregate was **69.304 million tonnes** of international freight. Aarhus had the highest positive named-port volume at **10.250 million tonnes**. Its largest reported partner was the **Asia** category, at **22.9%** of its volume.
- **Rødby Færgehavn** handled **8.294 million tonnes**, all assigned to Germany. Its throughput includes ferry freight.
- A **25% reduction** in the traffic assigned to Germany in the 2025 baseline corresponds to **3.744 million tonnes** in the published aggregate, or **5.4%**. Rødby Færgehavn has the largest absolute exposure among named ports, at **2.074 million tonnes**.

## Method

Use annual Statistics Denmark table SKIB44 in thousands of tonnes. Port comparisons keep named reporting units with a positive published total for the selected period and direction. The national summary uses the separately published major-port aggregate. It can differ from the sum of named rows. No effort is made to allocate that difference. SKIB44 measures international throughput by port reporting unit. It includes ferry freight, and its coverage and reported aggregate can differ from country-only tables.

Top-partner share divides the largest positive named country or region category by the published port throughput. The unspecified category remains in the denominator and is displayed separately. Some source labels are regions, and loading or unloading partners can be transshipment locations. Rounding may cause the published total and the sum of individual partners to differ slightly.

Affected weight is recorded partner volume multiplied by the selected reduction. The scenario holds other volumes constant and assumes no rerouting. It estimates exposure to the specified change, with no probability, financial-loss estimate or vessel-level routing. The CSV retains source units and distinguishes the published aggregate from port rows.

## Reproduce

Open `index.html` directly, or run these commands using Python 3.12 and Node 22. No dependencies are required.

```sh
python build.py
python -m unittest -v
node --test test_model.cjs
```

`python build.py --refresh` downloads a newer source response and rebuilds the dashboard snapshot. The build rejects unavailable cells rather than filling them with zero.

## Source

[Statistics Denmark, Statbank SKIB44](https://m.statbank.dk/TableInfo/SKIB44?lang=1), retrieved 28 November 2026. The archived response at `data/skib44.json` reports a source revision of 12 May 2026 at 06:00 UTC. Source data are used under Statistics Denmark’s [CC BY 4.0 terms](https://www.dst.dk/en/Statistik/hjaelp-til-statistikbanken/api). Code is [MIT licensed](LICENSE).
