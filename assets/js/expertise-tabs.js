// Expertise lifecycle segmented control — Variant B winner from
// prototype-expertise-lifecycle.html (branch prototype/expertise-lifecycle).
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

  var active = document.querySelector('[data-stage-btn][aria-selected="true"]');
  playStage(active ? active.dataset.stageBtn : buttons[0].dataset.stageBtn);
})();
