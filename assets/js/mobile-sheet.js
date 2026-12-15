// Mobile bottom-sheet navigation (layouts/partials/navbar.html).
// Loaded site-wide via Params.plugins_js; no-ops when the sheet is absent.
//
// The sheet is a modal dialog (role="dialog" aria-modal="true"), so while it
// is open: Tab cycles inside it, the page behind it is inert, Escape closes
// it, and focus returns to the trigger. Opening Search from the sheet closes
// the sheet instantly (no focus restore) so the search overlay can take focus.
(function () {
  var trigger = document.querySelector('.joey-sheet-trigger');
  var sheet = document.getElementById('joey-sheet');
  var backdrop = document.getElementById('joey-sheet-backdrop');
  var main = document.getElementById('main');
  if (!trigger || !sheet || !backdrop) return;

  var LG = window.matchMedia('(max-width: 991.98px)');
  var lastFocus = null;
  var hideTimer = null;
  var open = false;

  function focusables() {
    return Array.prototype.slice.call(
      sheet.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }

  function setBackgroundInert(on) {
    if (!main) return;
    try { main.inert = on; } catch (e) { /* older engines: attribute below still applies */ }
    if (on) main.setAttribute('inert', '');
    else main.removeAttribute('inert');
  }

  function openSheet() {
    if (open) return;
    open = true;
    lastFocus = document.activeElement;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    sheet.hidden = false;
    backdrop.hidden = false;
    setBackgroundInert(true);
    requestAnimationFrame(function () {
      document.body.classList.add('joey-sheet-open');
    });
    trigger.setAttribute('aria-expanded', 'true');
    var items = focusables();
    if (items.length) items[0].focus();
  }

  // opts.immediate: hide now instead of after the slide-out transition.
  // opts.noRestore: don't move focus back to the trigger (Search takes it).
  function closeSheet(opts) {
    if (!open) return;
    open = false;
    opts = opts || {};
    document.body.classList.remove('joey-sheet-open');
    trigger.setAttribute('aria-expanded', 'false');
    setBackgroundInert(false);
    function hide() { sheet.hidden = true; backdrop.hidden = true; }
    if (opts.immediate) hide();
    else {
      hideTimer = setTimeout(function () { hideTimer = null; hide(); }, 200);
    }
    if (!opts.noRestore && lastFocus && lastFocus.focus) lastFocus.focus();
  }

  trigger.addEventListener('click', function (e) {
    if (!LG.matches) return; // desktop: let Bootstrap collapse handle it
    e.preventDefault();
    e.stopPropagation();
    if (open) closeSheet(); else openSheet();
  });
  backdrop.addEventListener('click', function () { closeSheet(); });
  var closeBtn = sheet.querySelector('[data-joey-sheet-close]');
  if (closeBtn) closeBtn.addEventListener('click', function () { closeSheet(); });

  // Sheet footer Search: this listener runs on the link (target phase) before
  // the theme's delegated .js-search handler on document, so closing here
  // un-inerts the page and hides the sheet before Search opens and focuses.
  var sheetSearch = sheet.querySelector('.js-search');
  if (sheetSearch) {
    sheetSearch.addEventListener('click', function () {
      closeSheet({ immediate: true, noRestore: true });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { closeSheet(); return; }
    if (e.key !== 'Tab') return;
    // Focus trap: keep Tab cycling within the sheet.
    var items = focusables();
    if (!items.length) { e.preventDefault(); return; }
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !sheet.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !sheet.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  });

  // Rotating/resizing past the lg breakpoint dismisses the sheet.
  function onBreakpointChange(e) {
    if (!e.matches && open) closeSheet({ immediate: true });
  }
  if (LG.addEventListener) LG.addEventListener('change', onBreakpointChange);
  else if (LG.addListener) LG.addListener(onBreakpointChange);

  // Keep Bootstrap's collapse from fighting the sheet on mobile.
  var collapse = document.getElementById('navbar-content');
  if (collapse) collapse.classList.remove('show');
})();
