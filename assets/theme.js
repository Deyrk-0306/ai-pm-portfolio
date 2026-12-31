'use strict';
// Loaded in <head> without defer, so sub-pages open in the theme chosen on the home page.
try { if (localStorage.getItem('cy-theme') === 'dark') document.documentElement.dataset.theme = 'dark'; } catch {}
