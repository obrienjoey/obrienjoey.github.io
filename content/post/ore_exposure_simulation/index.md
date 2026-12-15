---
title: "Exposure Simulation and the NPV Cube in ORE"
subtitle: "Simulated Market Scenarios, Reduced to Trade-Level EPE, ENE and PFE"
summary: "How does ORE turn today's market into future counterparty exposure profiles? This hands-on walkthrough follows a single 20-year swap from model calibration and Monte Carlo scenarios to the NPV cube, then rebuilds ORE's EPE, ENE and PFE reports from scratch in a few lines of Python."
date: 2026-12-15T00:00:00Z
draft: false
tags: ["ORE", "quant finance", "counterparty risk", "Exposure", "Python"]
math: true
series: ["ORE Fundamentals"]
---

Pricing a derivative is something many financial libraries can do. Given today's market data, they can calculate the value of a trade, revalue it under different market scenarios, and assess how sensitive it is to changes in market conditions. But counterparty risk requires something more: an understanding of how that value might evolve over time. If a counterparty defaults several years from now, what might the trade be worth at that point?

Answering this question requires more than today's NPV or a set of market risk sensitivities. It requires simulating the evolution of relevant market factors through time and repeatedly revaluing the portfolio along those simulated paths. The result is a distribution of future portfolio values from which exposure profiles and other counterparty risk measures can be derived. While many libraries provide derivative pricing capabilities, far fewer offer this kind of exposure simulation as an integrated capability. This is one of the key features that sets the Open Source Risk Engine (ORE) apart.

This post, Part 6 of the ORE Fundamentals series, walks through how ORE builds that array and how to calculate exposures from it. We run ORE's own Legacy `Example_1` unchanged. Four steps do all the work: calibrate a cross-asset model to today's market, simulate future market scenarios, revalue the trade in every scenario into one array called the PV cube, and reduce that cube to expected positive exposure (EPE), expected negative exposure (ENE) and potential future exposure (PFE).

Netting sets, collateral and XVA stay out of scope here. The next two posts will build directly on this cube, first showing how a CSA reshapes these profiles and then turning them into XVA numbers. Starting with one trade and one uncollateralised cube lets us focus on the core component that all of those later calculations reuse.

Everything runs on the pip-installed module alone:

```bash
pip install open-source-risk-engine
```

## 1. The inputs, run unchanged

ORE ships with a large library of example setups, and [Examples/Legacy/Example\_1](https://github.com/OpenSourceRisk/Engine/tree/master/Examples/Legacy/Example_1) is arguably its introductory example for exposure simulation: a single 20-year swap, one netting set, and no collateral. Better still, its input files run straight out of the box on the `open-source-risk-engine` Python module, which we will use here.

Three files control the PV cube.

| File | What it declares |
| --- | --- |
| `ore.xml` | The analytic chain: `npv`, `curves`, `simulation` and `xva`, plus the output filenames and the `quantile = 0.95` parameter. |
| `simulation.xml` | The scenario generator and the model: grid `81,3M`, `Samples 1000`, `Seed 42`, `SobolBrownianBridge`, and the `CrossAssetModel` setup. |
| `portfolio_swap.xml` | The single trade, `Swap_20y`, a 20-year EUR receiver swap on 10,000,000 notional receiving 2% fixed annually against paying `EUR-EURIBOR-6M` semi-annually. |

A fourth file, `netting.xml`, defines the netting set `CPTY_A` with `ActiveCSAFlag=false`, meaning no collateral. We will see how it starts doing real work in the next post of this series. With one trade and no collateral, nothing nets against the swap's value.

The swap runs from 2016-03-01 to 2036-03-01, with the valuation date set to 2016-02-05. Its t₀ NPV is slightly positive at 597.96 EUR because receiving 2% fixed slightly in the money against the February 2016 curve.

Two analytics do the heavy lifting in `ore.xml`. The `simulation` analytic reads `simulation.xml`, generates scenarios, revalues the portfolio in each one, and writes the PV cube (`cube.csv.gz`) alongside `scenariodata.csv.gz`. The `xva` analytic reads that cube and aggregates it into exposure profiles. Its `cva` flag is on in the shipped config, but we ignore CVA here and use the analytic only for the exposure report we cross-check later.

```xml
<Analytic type="simulation">
  <Parameter name="active">Y</Parameter>
  <Parameter name="simulationConfigFile">simulation.xml</Parameter>
  <Parameter name="pricingEnginesFile">../../../Input/pricingengine.xml</Parameter>
  <Parameter name="baseCurrency">EUR</Parameter>
  <Parameter name="cubeFile">cube.csv.gz</Parameter>
  <Parameter name="aggregationScenarioDataFileName">scenariodata.csv.gz</Parameter>
</Analytic>
<Analytic type="xva">
  <Parameter name="active">Y</Parameter>
  <Parameter name="csaFile">netting.xml</Parameter>
  <Parameter name="cubeFile">cube.csv.gz</Parameter>
  <Parameter name="scenarioFile">scenariodata.csv.gz</Parameter>
  <Parameter name="baseCurrency">EUR</Parameter>
  <Parameter name="exposureProfiles">Y</Parameter>
  <Parameter name="exposureProfilesByTrade">Y</Parameter>
  <Parameter name="quantile">0.95</Parameter>
  <Parameter name="allocationMethod">None</Parameter>
  <Parameter name="netCubeOutputFile">netcube.csv</Parameter>
</Analytic>
```

The simulation settings live inside `<Simulation>` in `simulation.xml`, split into three sections: `<Parameters>`, `<CrossAssetModel>`, and `<Market>`. The `<Parameters>` block sets the date grid and Monte Carlo mechanics:

```xml
<Simulation>
  <Parameters>
    <Discretization>Exact</Discretization>
    <Grid>81,3M</Grid>
    <Calendar>EUR,USD,GBP,CHF</Calendar>
    <Sequence>SobolBrownianBridge</Sequence>
    <Scenario>Simple</Scenario>
    <Seed>42</Seed>
    <Samples>1000</Samples>
    <Ordering>Steps</Ordering>
    <DirectionIntegers>JoeKuoD7</DirectionIntegers>
  </Parameters>
  <CrossAssetModel>
    <!-- IR, FX models and correlations (section 2) -->
  </CrossAssetModel>
  <Market>
    <!-- Simulated curves, indices, vols, and AggregationScenarioData* (section 3) -->
  </Market>
</Simulation>
```

`<Grid>81,3M</Grid>` builds 81 simulation dates spaced three months apart from the valuation date, adjusted for holidays using `<Calendar>`. `<Samples>1000</Samples>` sets the path count, drawn with `SobolBrownianBridge` and `<Seed>42</Seed>`. `<Discretization>Exact</Discretization>` steps the Gaussian state variables with their exact transition distribution rather than Euler steps, and `<Scenario>Simple</Scenario>` stores each simulated market state as a plain flat vector of risk-factor values. Changing `<Grid>` or `<Samples>` changes the shape of the PV cube directly.

Because `ore.xml` uses relative paths like `../../../Input/...`, ORE expects the working directory to be `Examples/Legacy/Example_1`. The bundle's `run_exposure.py` handles that directory switch, runs the simulation, and prints the output inventory.

---

## 2. What the model knows before simulating

Before ORE draws a single future path, it has to build a stochastic model of the market and pin it to today's option prices. Otherwise the simulated rate distribution has no link to what the market actually charges for rate volatility. That model is the `<CrossAssetModel>` block in `simulation.xml`. We will skip the SDE derivations here and focus on the calibration components: which market quotes fix the model before simulation starts. For the full equations, see the [ORE methods guide](https://github.com/OpenSourceRisk/Engine/blob/master/Docs/methods.pdf) or [the textbook from several of ORE's original developers](https://link.springer.com/book/10.1057/9781137494849).

The model has three parts:

- **Interest rates.** Each currency gets a one-factor Linear Gauss-Markov (LGM) model, and the EUR block drives our swap. ORE uses LGM as its workhorse for a practical reason: a single Gaussian state variable per currency gives closed-form zero-coupon bond prices at every future grid date. 
- **FX.** Every foreign currency gets a cross-currency LGM block against the EUR base. In `simulation.xml`, USD and GBP have explicit blocks and the `default` block covers CHF and JPY.
- **Correlations.** Instantaneous correlations between the IR and FX factors live in `<InstantaneousCorrelations>`.

Volatility surfaces can be simulated in ORE when needed, but this config sets `<Simulate>false</Simulate>` for both swaption and FX volatilities. ORE carries them forward deterministically using `<ReactionToTimeDecay>ForwardVariance</ReactionToTimeDecay>`, so this run only evolves IR and FX states.

Calibration pins those models to today's market. For each currency, a co-terminal ladder of 11 `CalibrationSwaptions` from 1Y into 19Y down to 19Y into 1Y fixes the piecewise-constant LGM volatility, while mean reversion stays fixed at 0.03. FX options fix the FX volatility.

Two details come back later. First, the model is multi-currency even though our portfolio holds one EUR swap. It evolves EUR, USD, GBP, CHF and JPY states, which is why `scenariodata.csv.gz` in the next section contains USD rows the swap never touches. This is just to demonstrate how multiple currencies can be handled. Indeed, one could remove these other currencies and the example would continue to work. Second, the domestic numeraire is the EUR LGM numeraire, which enters the valuation step in section 4.

---

## 3. Simulated market scenarios

The `simulation` analytic draws 1,000 quasi-random scenarios and steps each one across 81 quarterly grid dates. What you can inspect from that run is `scenariodata.csv.gz`, a slim, gzipped, long-form CSV written alongside the cube.

The file is deliberately incomplete. ORE can dump every risk factor of every scenario, yield-curve nodes included, if you uncomment `scenariodump` in `ore.xml`. By default that stays off because dumping full curves for every path gets huge fast. Instead, ORE records only `AggregationScenarioData`: the small set of scenario-level values that the post-processing (`xva`) stage needs to run exposure, collateral, and XVA calculations from the cube without ever repricing trades again. Think of things like the numeraire (to undo deflation when needed), overnight index fixings (such as `EUR-EONIA` in this 2016 dataset, or `EUR-ESTR` today, to compound collateral balances in a CSA), or FX spots (to convert foreign-currency margin or exposures). The file starts with a registry header followed by `#date,sample,key,value` rows:

```
# dimDates   : 81
# dimSamples : 1000
# keys       : 5
# 0,EUR-EONIA
# 0,EUR-EURIBOR-3M
# 0,USD-LIBOR-3M
# 1,USD
# 2,
#date,sample,key,value
1,0,0,0.020300164979536461
1,0,1,-0.0017523384405930724
1,0,2,0.0082339479972705423
1,0,3,0.88418700364325697
1,0,4,1.0050293525443785
```

There are five keys. The numeraire is always recorded as the last key, one entry per date and sample. `<AggregationScenarioDataIndices>` and `<AggregationScenarioDataCurrencies>` inside `<Market>` select the other four: the index fixings `EUR-EONIA`, `EUR-EURIBOR-3M` and `USD-LIBOR-3M`, plus the FX spot for USD. `EUR` is listed in `<AggregationScenarioDataCurrencies>` too, but ORE skips it because EUR is the base currency and its spot is always 1. The `date` column is 1-based and `sample` is 0-based, giving `81 × 1000 × 5` rows. Notice key 1 starts negative at `-0.00175`, which fits February 2016 when euro money-market rates sat below zero. Key 3 starts around `0.884` EUR per USD, the reciprocal of the `1.1323` EUR/USD quote in the market file.

{{< figure src="scenariodata_paths.png" alt="Simulated FX spot and EUR-EURIBOR-3M fixings across the 81 quarterly grid dates, showing 60 sample paths, the 5th-95th percentile band, and the 1,000-sample mean." caption="Simulated FX spot in EUR per USD (top, the value of 1 USD in base currency EUR) and EUR-EURIBOR-3M fixings (bottom, in %) across the 81 quarterly grid dates, showing 60 sample paths, the 5th-95th percentile band, and the 1,000-sample mean." >}}

---

## 4. How ORE revalues the trade

Scenarios are just market states. The PV cube comes from repricing the swap in every one of them. ORE's valuation engine loops over each grid date and each sample:

1. Load that scenario's simulated EUR discount and projection curves, along with any simulated fixings along the path up to that date, into a simulation market.
2. Price `Swap_20y` on that market using the same pricing engine the `npv` analytic uses today. The swap does not know it is inside a simulation. Cash flows that already paid before the grid date drop off, because on default you only lose remaining future value, and the current floating coupon picks up its fixing from the simulated path.
3. Divide the resulting NPV by that scenario's numeraire.
4. Store the deflated value in the cube at `(trade, date, sample)`.

Step 3 is easy to misread as plain discounting, so it is worth being precise. The numeraire from `scenariodata.csv.gz` is stochastic: it moves path by path with simulated interest rates. Dividing each scenario's NPV by its own numeraire puts every cell in the cube into today's discounted units under the risk-neutral measure. That means the sample average $\mathbb{E}[V(t)^+ / N(t)]$ you compute in section 6 is already the discounted expected exposure needed to integrate against default probabilities for CVA in Part 9. When Basel wants an undiscounted profile instead, ORE divides out today's deterministic discount factor $P(0, t)$ to produce `BaselEE`, covered in section 7.

One trade across 81 grid dates and 1,000 samples means 81,000 repricings, plus one at t₀. On a real book you multiply that by thousands of trades. That is why the PV cube is the expensive artifact in an XVA run, and why netting, collateral and XVA all reuse it rather than repricing.

That direct repricing loop works well for vanilla swaps because each valuation is a fast closed-form calculation. Once a book includes callable or path-dependent exotics like Bermudan swaptions or autocallables, calling a full numerical pricer at every `(date, sample)` cell turns into nested Monte Carlo and runtimes explode. Real-world XVA desks solve that with American Monte Carlo (AMC), regressing continuation values directly across the simulated paths instead of running a sub-simulation inside every cell. ORE supports AMC natively alongside standard cube revaluation, and it is a big enough topic to deserve its own post down the line.

---

## 5. The PV cube

The cube is an array indexed by trade or netting-set id, date, sample and depth. ORE writes the trade-level cube to `cube.csv.gz`. Aggregation then builds a netted cube per netting set and, when `netCubeOutputFile` is set in `ore.xml`, writes it to `netcube.csv`. In practice, this is the set of values which are used for exposure based capital calculations like PFE or XVA.

In this run both files hold identical numbers because the netting set has one trade and no collateral. Its first rows look like this:

```
#Id,NettingSet,DateIndex,Date,Sample,Depth,Value
CPTY_A,,0,2016-02-05,0,0,597.9564
CPTY_A,,1,2016-05-06,1,0,-7735.7788
CPTY_A,,1,2016-05-06,2,0,-95074.4688
```

| Column | Meaning |
|---|---|
| `Id` | The cube entry id. Here it is `CPTY_A`, the netting-set id. |
| `NettingSet` | Blank, because `Id` already identifies a netting set. |
| `DateIndex` | `0` for the single t₀ row, then `1..81` for the simulated grid dates. |
| `Date` | ISO date for that index. |
| `Sample` | Scenario number, 1-based on grid rows. The t₀ row shows `0`. |
| `Depth` | Value slot index. Always `0` here. |
| `Value` | The numeraire-deflated value under that scenario, in base currency EUR. |

The t₀ row is special. It is a single row at `DateIndex 0`, `Sample 0`, `Depth 0` holding today's revaluation of 597.9564 EUR, not a simulated path. The other 81,000 rows are 81 grid dates times 1,000 samples, giving 81,001 data rows in total.

`Depth` is a value-slot index, not a fourth stochastic dimension. Extra slots are allocated only when a feature needs more than one value per `(date, sample)` cell. Here the cube depth is 1. In Part 8, when we turn on a margin period of risk with a close-out grid, ORE stores both the valuation-date value and the close-out value in each cell, bumping `Depth` to 2. Turn on `storeFlows` to track cash flows falling inside the MPOR window, and ORE allocates further slots, depths 3 and 4, for flows paid and received between the default date and close-out.

{{< figure src="netcube_spaghetti.png" alt="The first 100 simulated NPV paths with the 5th-95th percentile envelope across the 81 quarterly grid dates." caption="The first 100 of the 1,000 simulated NPV paths and the 5th-95th percentile envelope across the 81 quarterly grid dates. The single t₀ row sits outside the 81 × 1,000 grid." >}}

---

## 6. Calculating exposures from the cube

Desks read exposure profiles, not raw cubes, and turning one into the other takes very little arithmetic. Write $V[j,k]$ for the cube value at date index $j$ from 0 to 81 and sample $k$ from 1 to $M$, where $M = 1000$. Three formulas give the profiles:

$$\text{EPE}(t_j) = \frac{1}{M}\sum_{k=1}^{M}\max\big(V[j,k],\,0\big)$$

$$\text{ENE}(t_j) = \frac{1}{M}\sum_{k=1}^{M}\max\big(-V[j,k],\,0\big)$$

$$\text{PFE}(t_j) = \max\Big(\text{sort}_k\big(V[j,\cdot]\big)\big[\lfloor q(M-1)+0.5\rfloor\big],\,0\Big),\qquad q = 0.95$$

EPE is the mean of the positive values at a date. ENE is the mean of the negative side, and the two need not match. PFE is a quantile: sort the 1,000 values at that date ascending, read the 0-based index $\lfloor 0.95 \times 999 + 0.5 \rfloor = 949$, and floor the result at zero.

At t₀ there is no distribution to take a percentile of, only today's single NPV:

$$\text{EPE}(t_0) = \max(V_0, 0), \qquad \text{ENE}(t_0) = \max(-V_0, 0), \qquad \text{PFE}(t_0) = V_0$$

In Python, the entire reducer is four small functions:

```python
def pfe_index(quantile, samples):
    return math.floor(quantile * (samples - 1) + 0.5)

def epe(values):
    return sum(max(v, 0.0) for v in values) / len(values)

def ene(values):
    return sum(max(-v, 0.0) for v in values) / len(values)

def pfe(values, quantile=0.95):
    ordered = sorted(values)
    return max(ordered[pfe_index(quantile, len(ordered))], 0.0)
```

To compute the 81 simulated grid dates in pandas, drop the t₀ row, group by date, and apply the three reducers (handling `DateIndex == 0` with the split formula above):

```python
import pandas as pd

cube = pd.read_csv("Output/netcube.csv", comment="#", header=None,
                   names=["Id", "NettingSet", "DateIndex", "Date",
                          "Sample", "Depth", "Value"])
grid = cube[cube.DateIndex > 0]
profile = grid.groupby("Date")["Value"].agg(
    EPE=epe, ENE=ene, PFE=pfe)
```

The bundle's `cross_check_exposure.py` does the full 82-row check using only Python's standard library. None of this code touches ORE or the model. Once the cube exists, exposure is purely a reduction across the sample axis.

## 7. Matching ORE's exposure report

ORE writes the same profiles to `exposure_trade_Swap_20y.csv`, one row per date:

```
#TradeId,Date,Time,EPE,ENE,AllocatedEPE,AllocatedENE,PFE,BaselEE,...
Swap_20y,2016-02-05,0.000000,598,0,0,0,598,598,...
Swap_20y,2016-05-06,0.248634,162395,161787,0,0,687597,163214,...
```

| Column | Meaning |
|---|---|
| `TradeId` | Portfolio trade id, `Swap_20y`. |
| `Date`, `Time` | Grid date and its ACT/ACT ISDA year fraction from today. |
| `EPE` | Per-date mean of positive NPVs (not a time average). |
| `ENE` | Per-date mean of negative NPVs. |
| `AllocatedEPE`, `AllocatedENE` | Netting-set exposure allocated to this trade. Zero here because `allocationMethod = None`. |
| `PFE` | Per-date 95th-percentile of the value distribution, floored at zero. |
| `BaselEE`, `BaselEEE`, `TimeWeightedBasel*` | Regulatory undiscounted variants, summarised below. |

The report's `EPE` column holds the per-date mean of positive NPVs. Some textbooks call this per-date curve EE and reserve EPE for a time average over a horizon; ORE computes that time-averaged measure too, in the regulatory columns below and in `timeaveragedexposure.csv`. We follow ORE's naming and use EPE for the per-date profile throughout this post.

| Column | What it is |
|---|---|
| `BaselEE` | Undiscounted EE: the `EPE` column divided by the deterministic discount factor to that date. |
| `BaselEEE` | Effective EE: the running non-decreasing maximum of `BaselEE`. |
| `TimeWeightedBaselEPE` | Time-weighted running average of `BaselEE`. |
| `TimeWeightedBaselEEPE` | The same average applied to `BaselEEE`, which is Basel EEPE. |

`AllocatedEPE` and `AllocatedENE` stay zero because `allocationMethod = None` selects a no-op allocator. They populate only under a scheme like `Marginal`, and with one trade there is nothing to allocate anyway.

### Reading the profile

At t₀, the 597.96 EUR NPV splits into `EPE` 598, `ENE` 0 and `PFE` 598. Just three months out, the distribution has already opened up: EPE is 162,395 EUR, ENE is 161,787 EUR, and 95% PFE is 687,597 EUR, read straight off index 949 of the sorted 1,000-sample vector.

Look closely at the shape in the chart below. Two features jump out immediately.

First is the classic interest-rate-swap hump, driven by the competition between diffusion and amortization. Early on, rate uncertainty compounds roughly like $\sqrt{t}$ over the short horizon, pulling the exposure upward. Over time, remaining swap duration shrinks linearly toward zero as coupons roll off, pulling the exposure back down. Diffusion dominates for the first five to seven years: EPE peaks at 580,000 EUR on 2021-02-05, ENE peaks at 541,000 EUR, and 95% PFE peaks around year seven at 2,772,627 EUR on 2023-02-06. Then amortization takes over and pulls every curve back to zero. Past maturity, there is nothing left to lose: the final row on 2036-05-06 is all zeros. Because a receiver swap gains when rates fall, the deep in-the-money scenarios driving that 2.77M EUR PFE are the long rate-down paths.

Second is the annual sawtooth, and specifically the fact that the blue EPE line and red dashed ENE line pull apart and then touch again every year. That is a sanity check worth looking for on any swap profile. By definition, $\text{EPE}(t_j) - \text{ENE}(t_j) = \mathbb{E}[V(t_j)/N(t_j)]$, which is today's present value of the remaining swap cash flows from $t_j$ to maturity. Because `Swap_20y` is a 2% par swap on a flat 2% curve, right after both legs reset together on March 1, the remaining swap on the May and August grid dates is still at par, so EPE and ENE have to meet. Between September and March, however, the semi-annual floating leg has already paid while the annual fixed leg has not, leaving six months of accrued 2% fixed coupon in your favour. That lifts the expected remaining NPV by roughly 100,000 EUR and opens a visible gap between EPE and ENE until March 1 resets both legs and brings the two lines right back together.

{{< figure src="exposure_profiles.png" alt="EPE, 95% PFE and ENE exposure profiles across all 82 dates, overlaid on the first 100 simulated NPV paths in grey." caption="EPE (blue), 95% PFE (amber) and ENE (red, dashed) across all 82 dates, overlaid on the first 100 simulated NPV paths in grey." >}}

A 2.77M EUR peak PFE on a 10M EUR swap is an uncollateralised exposure a credit desk would have to manage. That is the exact starting point for Part 8, where we add a second swap and switch on a CSA.

### The cross-check

The bundle's `cross_check_exposure.py` reads `netcube.csv`, recomputes EPE, ENE and PFE at every date with the formulas from section 6, and matches `exposure_trade_Swap_20y.csv` on 82 of 82 rows.

While this check proves the report summarises the cube accurately. It does not prove the cube itself is right. That depends on the model and its calibration, which we cover in the context of pricing in the previous post [Validating Derivative Pricing in ORE](/post/ore_model_validation/).

## 8. What to take into the next post {#summary-and-code}

Three things carry straight into the upcoming CSA and XVA posts:

- **The cube is the reusable core.** Calibrating the LGM model, creating 1,000 scenarios across 81 dates, and repricing the swap 81,000 times produces one numeraire-deflated array (`81,001` rows, depth 1). Downstream analytics never need to reprice; they only aggregate this cube.
- **Exposure profiles are pure reductions.** EPE and ENE are positive-part sample means, PFE is the floored 95th percentile at index 949, and t₀ splits today's NPV.

Next, we will add a second swap to the portfolio and turn on a CSA to see how netting, thresholds, MTAs, MPOR and initial margin reshape these profiles, and after that we turn the profiles into actual XVA numbers.

The downloadable package [here](ore_exposure_simulation_files.zip) contains the unchanged input files, the shared market tree, the runner, the cross-check, the plotting script and a README. Install `open-source-risk-engine`, unzip, run, and every figure and table in this post regenerates on your machine.

---

### Need help with ORE integration?

Exposure simulation is where calibration choices and output interpretation first meet real risk numbers. If you are evaluating ORE for your team, wiring up a production XVA run, or reconciling exposure profiles against an incumbent engine, [get in touch](/#contact). We help teams with ORE integrations and counterparty-risk rollouts.
