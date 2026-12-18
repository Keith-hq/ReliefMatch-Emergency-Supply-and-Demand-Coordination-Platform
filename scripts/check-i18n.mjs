import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../reliefmatch/src/main/webapp/' + name, import.meta.url), 'utf8');
const context = vm.createContext({});
vm.runInContext(read('i18n.js'), context);
const {messages, translate} = context.ReliefMatchI18n;
const tokens = text => [...new Set(Array.from(text.matchAll(/\{([a-zA-Z]+)\}/g), match => match[1]))].sort();

test('every message has an English version and a Chinese version with matching parameters', () => {
  for (const [key, entry] of Object.entries(messages)) {
    assert.equal(entry.length, 2, key);
    const [english, chinese] = entry;
    assert.ok(/[A-Za-z]/.test(english), key + ' has no English text');
    assert.ok(/\p{Script=Han}/u.test(chinese), key + ' has no Chinese text');
    assert.deepEqual(tokens(english), tokens(chinese), key + ' parameter names differ');
  }
});

test('translation references in the page shell and literal renderer calls exist', () => {
  const htmlKeys = Array.from(read('index.html').matchAll(/\bdata-i18n(?:-[\w-]+)?="([\w]+)"/g), match => match[1]);
  const app = read('app.js');
  const renderKeys = Array.from(app.matchAll(/\b(?:t|h|toast|pageHeader|statCard)\('([a-zA-Z]\w*)'/g), match => match[1]);
  assert.ok(htmlKeys.length && renderKeys.length);
  for (const key of [...htmlKeys, ...renderKeys]) assert.ok(Object.hasOwn(messages, key), 'Missing translation: ' + key);
});

test('variable messages translate the complete sentence and retain business identifiers', () => {
  const params = {id:'DM-238', percent:'78%', site:'东部安置点'};
  assert.equal(translate('zh', 'noticeUrgentBody', params), '东部安置点的 DM-238 还有 78% 未满足。');
  assert.equal(translate('en', 'noticeUrgentBody', {...params, site:'East Shelter'}), 'DM-238 is 78% uncovered at East Shelter.');
  assert.throws(() => translate('zh', 'noticeUrgentBody', {id:'DM-238'}), /Missing translation parameter/);
  assert.throws(() => translate('en', 'nonexistent'), /Unknown translation key/);
});
