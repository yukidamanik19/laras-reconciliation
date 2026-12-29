const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {demoData, reconcile} = vm.runInNewContext(
  fs.readFileSync('engine.js', 'utf8') + '\n;({demoData, reconcile})'
);
const data = demoData();
const rows = reconcile(data);
test('one decision per transfer, no missing transactions', () => {
  assert.equal(new Set(rows.map(t=>t.id)).size, data.bank.length);
  for (const kind of ['match','wrong','double','diff','unclear'])
    assert.ok(rows.some(t=>t.kind===kind));
});
test('reference outranks account mismatch', () => {
  const t = rows.find(t=>t.payer==='ECHO');
  assert.equal(t.inv.id,'INV-11');
  assert.equal(t.kind,'wrong');
});
test('near match without ID still requires human review', () => {
  const t = rows.find(t=>t.payer==='MATRIX NOV');
  assert.equal(t.inv.id,'INV-33');
  assert.equal(t.kind,'wrong');
  assert.equal(t.refs.length,0);
});
test('ambiguous proposals do not settle invoices', () => {
  assert.equal(rows.find(t=>t.payer==='UNKNOWN').kind,'unclear');
});
test('two competing proposals are held for review', () => {
  const t = data.bank.find(t=>t.payer==='MATRIX NOV');
  const result = reconcile({bank:[t,{...t,id:'COPY'}],invoices:data.invoices});
  assert.ok(result.every(r=>r.kind==='unclear'));
});
