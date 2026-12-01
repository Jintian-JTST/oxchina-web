/* Close a :target popup by clicking the dim backdrop or pressing Esc, without jumping the page. */
(function () {
  var close = function () {
    if (!document.querySelector('.popup:target')) return;
    var y = window.pageYOffset; location.hash = '_'; window.scrollTo(0, y);
  };
  document.addEventListener('click', function (e) { if (e.target.classList && e.target.classList.contains('popup')) { e.preventDefault(); close(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
