function summarizePort(row, partners, selected, reduction) {
  const ranked = Array.from(partners, ([code, label]) => ({code, label, tonnes: row[code] ?? 0}))
    .filter(partner => partner.tonnes > 0)
    .sort((a, b) => b.tonnes - a.tonnes || a.label.localeCompare(b.label, "en"));
  const total = row.IA;
  const exposed = row[selected] ?? 0;
  const loss = exposed * reduction / 100;
  const share = value => total > 0 ? 100 * value / total : null;
  return {
    total, ranked, exposed, loss, lossShare: share(loss),
    largestShare: ranked.length ? share(ranked[0].tonnes) : null,
    unspecified: row.Z5 ?? 0,
  };
}

function comparePorts(data, year, direction, partner, reduction, sort) {
  const slice = data.data[year][direction];
  const rows = Array.from(data.ports, ([code, label]) => ({
    code, label, ...summarizePort(slice[code], data.partners, partner, reduction),
  })).filter(row => row.total > 0)
    .sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1) || b.total - a.total || a.label.localeCompare(b.label, "en"));
  return {rows, national: summarizePort(slice["00000"], data.partners, partner, reduction)};
}

function exposureCsv(result, year, direction, partner, reduction) {
  const rows = [
    ["year", "direction", "partner", "reduction_pct", "port_code", "port", "total_thousand_tonnes", "partner_thousand_tonnes",
      "scenario_loss_thousand_tonnes", "scenario_loss_pct_of_port", "top_partner", "top_partner_pct_of_port", "unspecified_thousand_tonnes"],
    ...[{code: "00000", label: "Published aggregate", ...result.national}, ...result.rows].map(row => [
      year, direction, partner, reduction, row.code, row.label, row.total, row.exposed,
      row.loss.toFixed(2), row.lossShare?.toFixed(6), row.ranked[0]?.label, row.largestShare?.toFixed(6), row.unspecified,
    ]),
  ];
  return rows.map(row => row.map(v => '"' + String(v ?? "").replaceAll('"', '""') + '"').join(",")).join("\r\n") + "\r\n";
}

if (typeof module !== "undefined") module.exports = {comparePorts, summarizePort, exposureCsv};
