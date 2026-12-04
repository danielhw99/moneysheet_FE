// Run before the application loads so a saved theme preference does not flash light.
(function () {
 var theme = 'light';
 try { var saved = window.localStorage.getItem('moneysheet.theme'); if (saved === 'dark' || saved === 'retro') theme = saved; } catch (_) {}
 document.documentElement.dataset.theme = theme;
 document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
 var meta = document.querySelector('meta[name="theme-color"]');
 if (meta) meta.setAttribute('content', theme === 'dark' ? '#18181a' : theme === 'retro' ? '#e8dfcb' : '#ffffff');
})();
