// Run before the application loads so a saved dark preference does not flash light.
(function () {
 var theme = 'light';
 try { if (window.localStorage.getItem('moneysheet.theme') === 'dark') theme = 'dark'; } catch (_) {}
 document.documentElement.dataset.theme = theme;
 document.documentElement.style.colorScheme = theme;
 var meta = document.querySelector('meta[name="theme-color"]');
 if (meta) meta.setAttribute('content', theme === 'dark' ? '#18181a' : '#ffffff');
})();
