/**
 * test/smoke.test.js — 冒烟测试
 *
 * 测试 common 模块的纯逻辑（无需云函数环境）
 *
 * 运行：
 *   cd cloudfunctions
 *   node test/smoke.test.js
 *
 * 期望输出：所有 case 通过；exit code 0
 */

const path = require('path');

// 引入 common 模块
const wxUtils = require('../common/wx-utils');
const sensitive = require('../common/sensitive');
const logger = require('../common/logger');

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${msg}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${msg}`);
  }
}

function group(name, fn) {
  console.log(`\n=== ${name} ===`);
  fn();
}

group('wx-utils.ok / fail / safe', () => {
  const r1 = wxUtils.ok({ x: 1 });
  assert(r1.code === 0, 'ok returns code 0');
  assert(r1.data.x === 1, 'ok carries data');

  const r2 = wxUtils.fail(wxUtils.CODE.PARAM_MISSING, 'no field');
  assert(r2.code === 4000, 'fail sets code');
  assert(r2.msg === 'no field', 'fail carries msg');

  const r3 = wxUtils.fail(wxUtils.CODE.NOT_FOUND);
  assert(r3.msg === '资源不存在', 'fail uses default msg');

  // safe 包装
  const safeFn = wxUtils.safe(async () => {
    return wxUtils.ok({ a: 2 });
  });
  safeFn({}, {}).then(r => {
    assert(r.code === 0, 'safe() returns ok');
    assert(r.data.a === 2, 'safe() carries data');
  });
});

group('wx-utils.requireFields / truncate', () => {
  let threw = false;
  try { wxUtils.requireFields({}, ['a']); } catch (e) { threw = true; }
  assert(threw, 'requireFields throws on missing');

  threw = false;
  try { wxUtils.requireFields({a:1}, ['a']); } catch (e) { threw = true; }
  assert(!threw, 'requireFields passes when present');

  // 缺字段时也通过
  threw = false;
  try { wxUtils.requireFields({a:1, b:''}, ['a', 'b']); } catch (e) { threw = true; }
  assert(threw, 'requireFields treats empty string as missing');

  assert(wxUtils.truncate('hello', 10) === 'hello', 'truncate keeps short');
  assert(wxUtils.truncate('helloworld', 5) === 'hello', 'truncate cuts long');
  assert(wxUtils.truncate(null) === '', 'truncate handles null');
});

group('sensitive', () => {
  assert(sensitive.hasSensitive('这是一段暴力内容'), 'detects violence');
  assert(!sensitive.hasSensitive('这是一段正常内容'), 'passes normal text');
  assert(sensitive.findSensitive('毒品交易').length > 0, 'finds drug');

  const masked = sensitive.maskOutput('包含暴力内容');
  assert(masked.indexOf('***') !== -1, 'maskOutput replaces with ***');
  assert(masked.indexOf('暴力') === -1, 'maskOutput removes the word');

  const deep = sensitive.maskDeep({ title: '暴力', list: ['毒品', 'ok'] });
  assert(deep.title.indexOf('***') !== -1, 'maskDeep handles string');
  assert(deep.list[0].indexOf('***') !== -1, 'maskDeep handles array');
  assert(deep.list[1] === 'ok', 'maskDeep keeps clean values');
});

group('logger.timer / format', () => {
  // 不实际跑 console，避免污染输出
  const t = logger.timer('test');
  assert(typeof t.end === 'function', 'timer returns end fn');
  t.end('test');  // 静默
});

setTimeout(() => {
  console.log(`\n----------------------------------------`);
  console.log(`Smoke test result: ${passed} passed, ${failed} failed`);
  console.log(`----------------------------------------`);
  process.exit(failed > 0 ? 1 : 0);
}, 200);
