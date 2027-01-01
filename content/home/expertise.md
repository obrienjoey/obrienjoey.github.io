+++
# A Blank widget.
widget = "blank"  # See https://sourcethemes.com/academic/docs/page-builder/
headless = true  # This file represents a page section.
active = true  # Activate this widget? true/false
weight = 25  # Order that this section will appear.

title = "Expertise"
subtitle = "Quantitative risk & model validation"

[design]
  # Choose how many columns the section has. Valid values: 1 or 2.
  columns = "2"

[design.background]
  # Apply a background color, gradient, or image.
+++

<!-- Segmented lifecycle stage — Variant B winner from prototype-expertise-lifecycle.html
     (branch prototype/expertise-lifecycle). Tab logic: assets/js/expertise-tabs.js
     (loaded via Params.plugins_js). Panels 2-3 start hidden; without JS stage 1
     still reads standalone. -->
<div class="proto-lifecycle-seg">
  <div class="proto-seg" role="tablist" aria-label="Lifecycle stage">
    <button type="button" role="tab" id="expertise-tab-cal" data-stage-btn="cal" aria-selected="true" aria-controls="expertise-panel-cal">Calibration &amp; pricing</button>
    <button type="button" role="tab" id="expertise-tab-xva" data-stage-btn="xva" aria-selected="false" aria-controls="expertise-panel-xva">Exposure &amp; valuation</button>
    <button type="button" role="tab" id="expertise-tab-val" data-stage-btn="val" aria-selected="false" aria-controls="expertise-panel-val">Independent challenge</button>
  </div>

  <div class="proto-stage-panel proto-stage-body" data-stage-panel="cal" role="tabpanel" id="expertise-panel-cal" aria-labelledby="expertise-tab-cal">
    <div>
      <h3>Curves, Derivatives &amp; Market Data</h3>
      <div class="proto-stage-pair">
        <div class="proto-stage-sub"><strong>Derivative Pricing</strong><span>Multi-curve SOFR bootstrapping, swaps, caps, floors, swaptions, credit, and FX instruments.</span></div>
        <div class="proto-stage-sub"><strong>Open Source Risk Engine</strong><span>XML market configuration, Python trade adaptors, and C++ QuantLib parity checks.</span></div>
      </div>
    </div>
    <figure class="proto-stage-viz mb-0">
      <svg viewBox="0 0 480 200" aria-hidden="true">
        <line x1="24" y1="162" x2="456" y2="162" stroke="var(--p-hairline)" stroke-width="1.5"/>
        <path class="proto-curve-base" d="M36 132 C 130 96, 230 62, 330 50 S 428 42, 448 38" fill="none" stroke="var(--p-hairline)" stroke-width="2" stroke-dasharray="5 4"/>
        <path class="draw" data-cal-path="1" style="--len:480" d="M36 132 C 130 96, 230 62, 330 50 S 428 42, 448 38" fill="none" stroke="var(--p-accent)" stroke-width="3.5"/>
        <g class="fade-late" data-cal-nodes="1">
          <circle cx="36" cy="132" r="5" fill="var(--p-paper)" stroke="var(--p-accent)" stroke-width="3"/>
          <circle cx="168" cy="84" r="5" fill="var(--p-paper)" stroke="var(--p-accent)" stroke-width="3"/>
          <circle cx="330" cy="50" r="5" fill="var(--p-paper)" stroke="var(--p-accent)" stroke-width="3"/>
          <circle cx="448" cy="38" r="5" fill="var(--p-paper)" stroke="var(--p-accent)" stroke-width="3"/>
        </g>
      </svg>
      <div class="proto-viz-control">
        <label for="cal-shock-slider">Parallel shock</label>
        <input id="cal-shock-slider" type="range" min="-50" max="100" step="5" value="0" data-cal-slider>
        <output for="cal-shock-slider" data-cal-out>0 bp · 10Y 4.15%</output>
      </div>
      <figcaption>Discount &amp; forward spline</figcaption>
    </figure>
  </div>

  <div class="proto-stage-panel proto-stage-body" data-stage-panel="xva" role="tabpanel" id="expertise-panel-xva" aria-labelledby="expertise-tab-xva" hidden>
    <div>
      <h3>Counterparty Credit &amp; XVA Engine</h3>
      <div class="proto-stage-pair">
        <div class="proto-stage-sub"><strong>XVA Modelling</strong><span>CVA, DVA, FVA, MVA, and KVA attribution alongside Jacobian par sensitivities.</span></div>
        <div class="proto-stage-sub"><strong>Counterparty Risk</strong><span>Monte Carlo PFE profiles, ISDA SIMM initial margin, and CSA netting mechanics.</span></div>
      </div>
    </div>
    <figure class="proto-stage-viz mb-0">
      <svg viewBox="0 0 480 200" aria-hidden="true">
        <line x1="24" y1="100" x2="456" y2="100" stroke="var(--p-hairline)" stroke-width="1.5"/>
        <rect class="bar" data-xva-bar="cva" style="animation-delay:.02s" x="66" y="34" width="58" height="66" rx="4" fill="var(--p-accent)"/>
        <rect class="bar bar-neg" data-xva-bar="dva" style="animation-delay:.06s" x="166" y="100" width="58" height="40" rx="4" fill="var(--p-green)"/>
        <rect class="bar" data-xva-bar="fva" style="animation-delay:.10s" x="266" y="54" width="58" height="46" rx="4" fill="var(--p-blue)"/>
        <rect class="bar" data-xva-bar="kva" style="animation-delay:.14s" x="366" y="68" width="58" height="32" rx="4" fill="var(--p-ink-soft)"/>
        <g class="fade-late" fill="var(--p-ink-soft)" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-weight="600" font-size="13" text-anchor="middle">
          <text x="95" y="24" data-xva-lbl="cva">CVA</text>
          <text x="195" y="162" data-xva-lbl="dva">DVA</text>
          <text x="295" y="44" data-xva-lbl="fva">FVA</text>
          <text x="395" y="58" data-xva-lbl="kva">KVA</text>
        </g>
      </svg>
      <div class="proto-viz-control">
        <label for="xva-csa-slider">CSA margin</label>
        <input id="xva-csa-slider" type="range" min="0" max="100" step="10" value="0" data-xva-slider>
        <output for="xva-csa-slider" data-xva-out>0% VM · Net 10.4 bp</output>
      </div>
      <figcaption>XVA bridge</figcaption>
    </figure>
  </div>

  <div class="proto-stage-panel proto-stage-body" data-stage-panel="val" role="tabpanel" id="expertise-panel-val" aria-labelledby="expertise-tab-val" hidden>
    <div>
      <h3>Validation &amp; Supervisory Governance</h3>
      <div class="proto-stage-pair">
        <div class="proto-stage-sub"><strong>Model Validation</strong><span>Historical risk-factor backtesting, challenger prototypes, and stress testing.</span></div>
        <div class="proto-stage-sub"><strong>Regulatory Compliance</strong><span>Audit-ready documentation aligned with PRA SS1/23, FRTB, and Basel IV.</span></div>
      </div>
    </div>
    <figure class="proto-stage-viz mb-0">
      <svg viewBox="0 0 480 200" aria-hidden="true">
        <rect x="24" y="28" width="220" height="132" rx="6" fill="var(--p-green)" opacity="0.14"/>
        <rect x="244" y="28" width="136" height="132" rx="6" fill="#f59e0b" opacity="0.18"/>
        <rect x="380" y="28" width="76" height="132" rx="6" fill="var(--p-accent)" opacity="0.18"/>
        <path class="draw" style="--len:520" d="M36 136 Q 130 52, 220 86 T 452 140" fill="none" stroke="var(--p-ink-strong)" stroke-width="3"/>
        <line data-val-marker="1" x1="176" y1="20" x2="176" y2="168" stroke="var(--p-green)" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle data-val-dot="1" cx="176" cy="80" r="5" fill="var(--p-paper)" stroke="var(--p-green)" stroke-width="3"/>
      </svg>
      <div class="proto-viz-control">
        <label for="val-exc-slider">Exceptions</label>
        <input id="val-exc-slider" type="range" min="0" max="12" step="1" value="3" data-val-slider>
        <output for="val-exc-slider" data-val-out>3 / 250 · Green zone</output>
      </div>
      <figcaption>Traffic-light backtest</figcaption>
    </figure>
  </div>
</div>
