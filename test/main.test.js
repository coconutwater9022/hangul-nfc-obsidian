const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
// obsidian 모듈 대역
const orig = Module._load;
Module._load = function (req, ...rest) {
  if (req === 'obsidian') return { Plugin: class {}, PluginSettingTab: class {}, Setting: class {}, Notice: class {} };
  return orig.call(this, req, ...rest);
};
const P = require('../main.js');

const nfd = (s) => s.normalize('NFD');

test('needsFix: NFD 한글만', () => {
  assert.equal(P.needsFix(nfd('한글.md')), true);
  assert.equal(P.needsFix('한글.md'), false);
  assert.equal(P.needsFix(nfd('café.md')), false); // 한글 아닌 NFD는 건드리지 않는다
  assert.equal(P.needsFix('note.md'), false);
});

test('planRenames: 깊은 것부터, 부모 경로는 원래 이름 유지', () => {
  const paths = [nfd('폴더'), nfd('폴더') + '/' + nfd('노트.md'), 'ok/' + nfd('일기.md'), '정상.md'];
  const plan = P.planRenames(paths);
  assert.deepEqual(plan.map((r) => r.to), [nfd('폴더') + '/노트.md', 'ok/일기.md', '폴더']);
  assert.equal(plan[0].from, nfd('폴더') + '/' + nfd('노트.md'));
});
