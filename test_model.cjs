const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {test} = require("node:test");
const {comparePorts, summarizePort, exposureCsv} = require("./model.js");
const data = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "data/ports.js"), "utf8") + "\nPORT_DATA");

test("reproduces the 2025 baseline and Germany scenario", () => {
  const report = comparePorts(data, "2025", "1184", "DE", 25, "loss");
  assert.equal(report.national.total, 69304);
  assert.equal(report.national.exposed, 14975);
  assert.equal(report.national.loss, 3743.75);
  assert.equal(report.rows.length, 33);
  assert.equal(report.rows[0].code, "00255");
  assert.equal(report.rows[0].loss, 2073.5);
  const aarhus = report.rows.find(row => row.code === "00665");
  assert.equal(aarhus.total, 10250);
  assert.equal(aarhus.ranked[0].code, "F2");
  assert.equal(aarhus.ranked[0].tonnes, 2345);
  assert.equal(report.rows[0].largestShare, 100);
  assert.equal(report.rows[0].lossShare, 25);
});

test("scenario scales from zero to full reported partner volume", () => {
  for (const year of data.years) {
    for (const [direction] of data.directions) {
      for (const [code] of data.partners) {
        const full = comparePorts(data, year, direction, code, 100, "lossShare");
        const zero = comparePorts(data, year, direction, code, 0, "lossShare");
        assert.equal(full.national.loss, full.national.exposed);
        assert.equal(zero.national.loss, 0);
        assert.equal(full.rows.length, zero.rows.length);
        for (const [index, row] of full.rows.entries()) {
          assert.ok(row.total > 0);
          assert.equal(row.loss, row.exposed);
          assert.ok(!index || full.rows[index - 1].lossShare >= row.lossShare);
        }
        assert.ok(zero.rows.every(row => row.loss === 0 && row.lossShare === 0));
      }
    }
  }
});

test("unspecified cargo remains in the denominator but outside the ranking", () => {
  const result = summarizePort({IA: 10, Z5: 6, DE: 4}, data.partners, "DE", 50);
  assert.equal(result.ranked.length, 1);
  assert.equal(result.largestShare, 40);
  assert.equal(result.loss, 2);
  assert.equal(result.lossShare, 20);
  const noVolume = summarizePort({IA: 0}, data.partners, "DE", 50);
  assert.equal(noVolume.lossShare, null);
});

test("exports the source total separately from port rows", () => {
  const report = comparePorts(data, "2025", "1184", "DE", 25, "loss");
  const csv = exposureCsv(report, "2025", "Both directions", "Germany", 25);
  assert.match(csv, /"00000","Published aggregate","69304","14975","3743.75"/);
  assert.match(csv, /"00255","Rødby Færgehavn","8294","8294","2073.50"/);
  assert.equal(csv.trimEnd().split("\r\n").length, 35);
});
