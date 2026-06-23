/**
 * test/integration.test.js — 集成测试（云开发模拟）
 *
 * 通过 mock wx-server-sdk，在 Node 本地运行云函数
 * 覆盖：login / addRecord / listRecords / getStats
 *
 * 运行：
 *   npm install --no-save wx-server-sdk@2.6.3
 *   cd cloudfunctions
 *   node test/integration.test.js
 */

const Module = require('module');
const path = require('path');

// ============ mock wx-server-sdk ============
const mockStore = {
  users: [],
  notes: [],
  summaries: [],
  cards: [],
  review_logs: [],
  ai_usage: []
};

let _id = 1;
function newId() { return `mock_id_${_id++}`; }

const mockDB = {
  collection(name) {
    if (!mockStore[name]) mockStore[name] = [];
    return {
      _where: {},
      _data: mockStore[name],
      where(w) { this._where = w; return this; },
      orderBy() { return this; },
      skip() { return this; },
      limit(n) { this._limit = n; return this; },
      field() { return this; },
      async get() {
        let arr = this._data.filter(matches(this._where));
        arr = arr.slice(0, this._limit || 20);
        return { data: arr };
      },
      async count() { return { total: this._data.filter(matches(this._where)).length }; },
      async add({ data }) {
        const doc = { _id: newId(), ...data };
        this._data.push(doc);
        return doc;
      },
      doc(id) {
        return {
          async get() {
            return { data: this._data.find(x => x._id === id) || null };
          },
          async update({ data }) {
            const idx = this._data.findIndex(x => x._id === id);
            if (idx >= 0) Object.assign(this._data[idx], data);
            return { stats: { updated: idx >= 0 ? 1 : 0 } };
          },
          async remove() {
            const idx = this._data.findIndex(x => x._id === id);
            if (idx >= 0) this._data.splice(idx, 1);
            return { stats: { removed: idx >= 0 ? 1 : 0 } };
          }
        };
      }
    };
  },
  command: new Proxy({}, {
    get: () => new Proxy(function(){}, { get: () => () => true })
  }),
  RegExp: ({ regexp }) => ({ _regex: regexp })
};

function matches(where) {
  return (doc) => {
    for (const k in where) {
      const v = where[k];
      if (k === '_openid' && doc._openid !== v) return false;
      if (k === '_id' && doc._id !== v) return false;
    }
    return true;
  };
}

const mockCloud = {
  init: () => mockCloud,
  DYNAMIC_CURRENT_ENV: 'mock-env',
  getWXContext: () => ({ OPENID: 'mock_openid_123', APPID: 'wxmock', UNIONID: '' }),
  database: () => mockDB,
  uploadFile: async ({ cloudPath, fileContent }) => ({ fileID: `cloud://mock/${cloudPath}` }),
  downloadFile: async ({ fileID }) => ({ fileContent: Buffer.from('mock') }),
  openapi: { security: { msgSecCheck: async () => ({ errcode: 0 }) } }
};

// 替换 require('wx-server-sdk')
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request === 'wx-server-sdk') return path.join(__dirname, 'wx-server-sdk-mock.js');
  return origResolve.call(this, request, parent, ...rest);
};
require('fs').writeFileSync(
  path.join(__dirname, 'wx-server-sdk-mock.js'),
  `module.exports = { cloud: ${JSON.stringify({}).slice(0, -1)}, init: () => null };`
);
Module._cache[path.join(__dirname, 'wx-server-sdk-mock.js')] = {
  exports: mockCloud
};

// ============ run tests ============
let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log(`  [PASS] ${msg}`); }
  else { failed++; console.error(`  [FAIL] ${msg}`); }
}
function group(name, fn) {
  console.log(`\n=== ${name} ===`);
  fn();
}

(async () => {
  // 1) login
  group('login', () => {
    const login = require('../login');
    // login 会调 common/auth，再调 common/wx-utils，再 createCollection
    // mock 已就绪
    return login.main({}, {}).then(r => {
      assert(r.code === 0, 'login returns code 0');
      assert(r.data.openid === 'mock_openid_123', 'login returns openid');
      assert(typeof r.data.token === 'string' && r.data.token.includes('.'), 'login returns token');
    });
  });

  // 2) addRecord
  setTimeout(async () => {
    group('addRecord', () => {
      const { main } = require('../addRecord');
      return main({ subject: 'math', title: '微积分笔记', images: ['cloud://x.jpg'] }, {}).then(r => {
        assert(r.code === 0, 'addRecord returns 0');
        assert(r.data._id, 'returns _id');
        assert(r.data.subject === 'math', 'saves subject');
      });
    });

    // 3) listRecords
    setTimeout(async () => {
      group('listRecords', () => {
        const { main } = require('../listRecords');
        return main({ type: 'note', pageSize: 10 }, {}).then(r => {
          assert(r.code === 0, 'listRecords returns 0');
          assert(Array.isArray(r.data.list), 'list is array');
          assert(r.data.list.length >= 1, 'has at least 1 note');
        });
      });

      // 4) getStats
      setTimeout(async () => {
        group('getStats', () => {
          const { main } = require('../getStats');
          return main({ range: '7d' }, {}).then(r => {
            assert(r.code === 0, 'getStats returns 0');
            assert(r.data.totals.notes >= 1, 'counts notes');
          });
        });

        // 5) 总结
        setTimeout(() => {
          console.log(`\n----------------------------------------`);
          console.log(`Integration test: ${passed} passed, ${failed} failed`);
          console.log(`----------------------------------------`);
          process.exit(failed > 0 ? 1 : 0);
        }, 100);
      }, 100);
    }, 100);
  }, 100);
})();
