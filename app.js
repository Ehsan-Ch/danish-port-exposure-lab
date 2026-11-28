const data = PORT_DATA;
const el = id => document.getElementById(id);
const tonnes = new Intl.NumberFormat("en", {maximumFractionDigits: 3, minimumFractionDigits: 3});
const pct = new Intl.NumberFormat("en", {maximumFractionDigits: 1, minimumFractionDigits: 1});
const mt = value => tonnes.format(value / 1000) + " Mt";
const share = value => value === null ? "—" : pct.format(value) + "%";
const sorted = pairs => Array.from(pairs).sort((a, b) => a[1].localeCompare(b[1], "en"));
const options = (id, pairs) => el(id).replaceChildren(...Array.from(pairs, ([key, label]) => new Option(label, key)));

options("year", data.years.slice().reverse().map(year => [year, year]));
options("direction", data.directions);
options("partner", sorted(data.partners));
el("partner").value = "DE";

function inputs() {
  return ["year", "direction", "partner", "reduction", "sort"].map(id => el(id).value);
}

function current() {
  const [year, direction, partner, reduction, sort] = inputs();
  return comparePorts(data, year, direction, partner, Number(reduction), sort);
}

function portRow(row) {
  const tr = document.createElement("tr");
  const label = document.createElement("th");
  label.scope = "row";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "text-button";
  button.textContent = row.label;
  button.addEventListener("click", () => {
    el("port").value = row.code;
    renderDetails(current());
    el("port").focus();
  });
  label.append(button);
  tr.append(label);
  const largest = row.ranked[0]?.label;
  tr.insertCell().textContent = mt(row.total);
  tr.insertCell().textContent = largest ? largest + " · " + share(row.largestShare) : "—";
  tr.insertCell().textContent = mt(row.loss);
  tr.insertCell().textContent = share(row.lossShare);
  return tr;
}

function render() {
  const [year, direction, partner, reduction] = inputs();
  const result = current();
  const label = new Map(data.partners).get(partner);
  el("percent").textContent = reduction + "%";
  el("baseline").textContent = mt(result.national.total);
  el("baseline-label").textContent = year + " · " + new Map(data.directions).get(direction);
  el("affected").textContent = mt(result.national.loss);
  el("affected-share").textContent = share(result.national.lossShare) + " of published total";
  const most = result.rows.reduce((best, row) => row.loss > (best?.loss ?? 0) ? row : best, null);
  el("most").textContent = mt(most?.loss ?? 0);
  el("most-name").textContent = most?.label ?? "No port volume affected";
  el("coverage").textContent = result.rows.length + " ports with positive freight volumes · " + label + " scenario";
  el("ports").replaceChildren(...result.rows.map(portRow));
  const previous = el("port").value || "00665";
  options("port", sorted(result.rows.map(row => [row.code, row.label])));
  if (result.rows.some(row => row.code === previous)) el("port").value = previous;
  renderDetails(result);
}

function renderDetails(result) {
  const row = result.rows.find(port => port.code === el("port").value);
  if (!row) {
    el("port-note").textContent = "No port volume for the selected filters.";
    el("mix-note").textContent = "";
    el("mix").replaceChildren();
    return;
  }
  el("port-note").textContent = row.label + " · " + mt(row.total) + " published";
  const leaderRows = row.ranked.slice(0, 8);
  el("mix").replaceChildren(...leaderRows.map(partner => {
    const item = document.createElement("div");
    item.className = "mix-row";
    const label = document.createElement("span");
    label.textContent = partner.label;
    const track = document.createElement("span");
    track.className = "track";
    track.setAttribute("aria-hidden", "true");
    const bar = document.createElement("span");
    bar.style.width = Math.min(100, 100 * partner.tonnes / row.total) + "%";
    track.append(bar);
    const value = document.createElement("strong");
    value.textContent = mt(partner.tonnes) + " · " + share(100 * partner.tonnes / row.total);
    item.append(label, track, value);
    return item;
  }));
  el("mix-note").textContent = "Showing " + leaderRows.length + " of " + row.ranked.length +
    " named partners with positive volume. Unspecified partner: " + mt(row.unspecified) + ".";
}

for (const id of ["year", "direction", "partner", "sort"]) el(id).addEventListener("change", render);
el("reduction").addEventListener("input", render);
el("port").addEventListener("change", () => renderDetails(current()));
el("download").addEventListener("click", () => {
  const [year, direction, partner, reduction] = inputs();
  const csv = exposureCsv(current(), year, new Map(data.directions).get(direction), new Map(data.partners).get(partner), reduction);
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "skib44-exposure-" + year + "-" + direction + "-" + partner + "-" + reduction + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

render();
