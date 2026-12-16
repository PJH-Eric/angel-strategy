'use strict';
// 選關與作答區防回歸：上次選的難度會沿用、「繼續第 N 關」文字五語齊全、作答區有釘選標記：node tests/campaign-ui.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('  ok  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + '\n      ' + e.message.split('\n').slice(0, 6).join('\n      ')); } }
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', f), 'utf8');

t('Store.lastDiff：沒有紀錄用預設、記下後沿用、不合法的值回到預設', () => {
  const mem = {};
  const ls = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const sandbox = { window: {}, localStorage: ls, navigator: {}, sessionStorage: ls };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(read('store.js'), sandbox);
  const S = sandbox.Store;
  assert.strictEqual(S.lastDiff('camp', 'baby'), 'baby');
  S.setLastDiff('camp', 'hard');
  assert.strictEqual(S.lastDiff('camp', 'baby'), 'hard');
  assert.strictEqual(S.lastDiff('daily', 'easy'), 'easy', '各模式分開記');
  S.last.random = 'nope';
  assert.strictEqual(S.lastDiff('random', 'normal'), 'normal');
  assert.strictEqual(JSON.parse(mem['as.last.v1']).camp, 'hard', '寫入本機');
});

t('選關新增文字：五種語言都有，且帶 {n} 的有 {n}', () => {
  const src = read('i18n.js');
  const D = eval('(' + src.match(/const D = (\{[\s\S]*?\n  \});/)[1] + ')');
  ['zh-TW', 'zh-CN', 'en', 'ja', 'ko'].forEach((l) => {
    ['camp.continue', 'camp.preview', 'camp.bossDesc', 'camp.jump', 'camp.current'].forEach((k) => assert.ok(D[l][k], l + ' 缺 ' + k));
    assert.ok(D[l]['camp.continue'].includes('{n}'), l + ' camp.continue 少了 {n}');
  });
});

t('作答區：送出列與算式／答案格都會被標記為可釘選', () => {
  const src = read('puzzle.js');
  assert.ok(/classList\.add\('dock'\)/.test(src) && /classList\.add\('answer-fix'\)/.test(src));
  ['deduce', 'rule', 'scale', 'pyramid'].forEach((k) => assert.ok(new RegExp("case '" + k + "': return dock\\(").test(src), k + ' 沒有套用釘選'));
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', 'style.css'), 'utf8');
  assert.ok(/\.entry \.dock \{ position: sticky; bottom: 0/.test(css) && /\.entry \.answer-fix \{ position: sticky; top: 0/.test(css));
});

console.log('\n' + pass + ' 項通過' + (fail ? '，' + fail + ' 項失敗' : ''));
if (fail) process.exit(1);
