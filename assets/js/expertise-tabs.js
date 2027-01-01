// Expertise lifecycle segmented control + lightweight interactive quant diagrams.
// Loaded site-wide via Params.plugins_js; no-ops when the control is absent.
// Panels 2..n start hidden in the markup, so without JS the first stage
// still reads standalone.
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-stage-btn]"));
  if (!buttons.length) return;
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-stage-panel]"));

  function playStage(key) {
    buttons.forEach(function (btn) {
      btn.setAttribute("aria-selected", btn.dataset.stageBtn === key ? "true" : "false");
    });
    panels.forEach(function (panel) {
      var on = panel.dataset.stagePanel === key;
      panel.hidden = !on;
      panel.classList.remove("play");
      if (on) {
        void panel.offsetWidth; // restart the viz animation
        panel.classList.add("play");
      }
    });
  }

  buttons.forEach(function (btn, i) {
    btn.addEventListener("click", function () {
      playStage(btn.dataset.stageBtn);
    });
    btn.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = buttons[(i + 1) % buttons.length];
      else if (e.key === "ArrowLeft") next = buttons[(i + buttons.length - 1) % buttons.length];
      else if (e.key === "Home") next = buttons[0];
      else if (e.key === "End") next = buttons[buttons.length - 1];
      if (!next) return;
      e.preventDefault();
      next.focus();
      playStage(next.dataset.stageBtn);
    });
  });

  // 1. Calibration & pricing: parallel rate shock shifts the forward spline
  var calSlider = document.querySelector("[data-cal-slider]");
  var calPath = document.querySelector("[data-cal-path]");
  var calNodes = document.querySelectorAll("[data-cal-nodes] circle");
  var calOut = document.querySelector("[data-cal-out]");
  if (calSlider && calPath && calNodes.length === 4 && calOut) {
    var baseY = [132, 84, 50, 38];
    var updateCal = function () {
      var bp = parseInt(calSlider.value, 10) || 0;
      var dy = -bp * 0.24; // +100 bp lifts curve by 24px
      var y0 = (baseY[0] + dy).toFixed(1);
      var y1 = (baseY[1] + dy).toFixed(1);
      var y2 = (baseY[2] + dy).toFixed(1);
      var y3 = (baseY[3] + dy).toFixed(1);
      var c1y = (96 + dy).toFixed(1);
      var c2y = (62 + dy).toFixed(1);
      var c3y = (42 + dy).toFixed(1);
      calPath.setAttribute(
        "d",
        "M36 " + y0 + " C 130 " + c1y + ", 230 " + c2y + ", 330 " + y2 + " S 428 " + c3y + ", 448 " + y3
      );
      [y0, y1, y2, y3].forEach(function (y, idx) {
        calNodes[idx].setAttribute("cy", y);
      });
      var sign = bp > 0 ? "+" : "";
      var par10y = (4.15 + bp / 100).toFixed(2);
      calOut.textContent = sign + bp + " bp · 10Y " + par10y + "%";
    };
    calSlider.addEventListener("input", updateCal);
    updateCal();
  }

  // 2. Exposure & valuation: CSA variation margin coverage scales XVA bars
  var xvaSlider = document.querySelector("[data-xva-slider]");
  var xvaOut = document.querySelector("[data-xva-out]");
  if (xvaSlider && xvaOut) {
    var barCva = document.querySelector('[data-xva-bar="cva"]');
    var barDva = document.querySelector('[data-xva-bar="dva"]');
    var barFva = document.querySelector('[data-xva-bar="fva"]');
    var barKva = document.querySelector('[data-xva-bar="kva"]');
    var lblCva = document.querySelector('[data-xva-lbl="cva"]');
    var lblDva = document.querySelector('[data-xva-lbl="dva"]');
    var lblFva = document.querySelector('[data-xva-lbl="fva"]');
    var lblKva = document.querySelector('[data-xva-lbl="kva"]');
    var updateXva = function () {
      var vm = (parseInt(xvaSlider.value, 10) || 0) / 100;
      var hCva = Math.round(66 * (1 - 0.72 * vm));
      var hDva = Math.round(40 * (1 - 0.72 * vm));
      var hFva = Math.round(46 * (1 - 0.65 * vm));
      var hKva = Math.round(32 * (1 - 0.55 * vm));
      if (barCva) { barCva.setAttribute("y", 100 - hCva); barCva.setAttribute("height", hCva); }
      if (barDva) { barDva.setAttribute("height", hDva); }
      if (barFva) { barFva.setAttribute("y", 100 - hFva); barFva.setAttribute("height", hFva); }
      if (barKva) { barKva.setAttribute("y", 100 - hKva); barKva.setAttribute("height", hKva); }
      if (lblCva) lblCva.setAttribute("y", 90 - hCva);
      if (lblDva) lblDva.setAttribute("y", 120 + hDva);
      if (lblFva) lblFva.setAttribute("y", 90 - hFva);
      if (lblKva) lblKva.setAttribute("y", 90 - hKva);
      var netBp = (10.4 * (1 - 0.66 * vm)).toFixed(1);
      xvaOut.textContent = Math.round(vm * 100) + "% VM · Net " + netBp + " bp";
    };
    xvaSlider.addEventListener("input", updateXva);
    updateXva();
  }

  // 3. Independent challenge: Basel traffic-light exception count (out of 250 days)
  var valSlider = document.querySelector("[data-val-slider]");
  var valMarker = document.querySelector("[data-val-marker]");
  var valDot = document.querySelector("[data-val-dot]");
  var valOut = document.querySelector("[data-val-out]");
  if (valSlider && valMarker && valDot && valOut) {
    var updateVal = function () {
      var exc = parseInt(valSlider.value, 10) || 0;
      var x = Math.round(44 + (exc / 12) * 392);
      var zone = "Green zone";
      var color = "var(--p-green)";
      if (exc >= 10) {
        zone = "Red zone";
        color = "var(--p-accent)";
      } else if (exc >= 5) {
        zone = "Amber zone";
        color = "#d97706";
      }
      valMarker.setAttribute("x1", x);
      valMarker.setAttribute("x2", x);
      valMarker.setAttribute("stroke", color);
      valDot.setAttribute("cx", x);
      valDot.setAttribute("stroke", color);
      valOut.textContent = exc + " / 250 · " + zone;
    };
    valSlider.addEventListener("input", updateVal);
    updateVal();
  }

  var active = document.querySelector('[data-stage-btn][aria-selected="true"]');
  playStage(active ? active.dataset.stageBtn : buttons[0].dataset.stageBtn);
})();
