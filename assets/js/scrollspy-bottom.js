// Keep the Contact nav link active when scrolled to the bottom of the home page.
// Bootstrap Scrollspy misses short final sections (#contact + footer) because
// the section top never crosses the scrollspy offset threshold.
(function () {
  var nav = document.getElementById('navbar-main');
  var contact = document.getElementById('contact');
  if (!nav || !contact) return;

  var contactLink = nav.querySelector('.nav-link[data-target="#contact"]');
  if (!contactLink) return;

  var allLinks = Array.prototype.slice.call(nav.querySelectorAll('.navbar-nav .nav-link'));
  var ticking = false;

  function syncBottomNav() {
    ticking = false;
    var scrollBottom = (window.scrollY || window.pageYOffset || 0) + window.innerHeight;
    var docHeight = document.documentElement.scrollHeight;
    if (docHeight - scrollBottom <= 16) {
      allLinks.forEach(function (link) {
        link.classList.toggle('active', link === contactLink);
      });
    }
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(syncBottomNav);
    }
  }, { passive: true });
  window.addEventListener('resize', syncBottomNav, { passive: true });
  syncBottomNav();
})();
