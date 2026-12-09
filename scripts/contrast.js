#!/usr/bin/env node
/* Prints the contrast ratio of the colour pairs the stylesheet uses.
   WCAG AA wants 4.5:1 for normal text and 3:1 for large text and UI edges.

   Run: node scripts/contrast.js */

'use strict';

function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

const pairs = [
  ['classic', 'tomato on page', '#c2411b', '#fbf7ef'],
  ['classic', 'tomato on paper', '#c2411b', '#ffffff'],
  ['classic', 'white on tomato', '#ffffff', '#c2411b'],
  ['classic', 'tomato on tomato-soft', '#c2411b', '#fdeee7'],

  ['classic', 'muted on page', '#6d6459', '#fbf7ef'],
  ['classic', 'herb on herb-soft', '#2b7248', '#e8f2ea'],
  ['classic', 'herb on page', '#2b7248', '#fbf7ef'],
  ['classic', 'ink on page', '#17140f', '#fbf7ef'],
  ['christmas', 'tomato on page', '#b3261e', '#f7f3ea'],
  ['christmas', 'white on tomato', '#ffffff', '#b3261e'],
  ['christmas', 'tomato on tomato-soft', '#b3261e', '#fbe9e6'],

  ['christmas', 'muted on page', '#5c6b60', '#f7f3ea'],
  ['christmas', 'herb on herb-soft', '#1f6b43', '#e6f0e7'],
  ['christmas', 'ink on page', '#14251c', '#f7f3ea']
];

/* --saffron is only a decorative border and a gradient stop, never text, so it
   is left out of the text pairs above */

pairs.forEach(([theme, label, fg, bg]) => {
  const value = ratio(fg, bg);
  const flag = value >= 4.5 ? 'AA text' : value >= 3 ? 'large text / UI only' : 'FAILS';
  console.log(theme.padEnd(10) + label.padEnd(24) + value.toFixed(2).padStart(6) + '  ' + flag);
});
