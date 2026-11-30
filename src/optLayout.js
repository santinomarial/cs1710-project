import { extent, line, scaleLinear } from "d3";

export const optSeries = {
  opt_students: "OPT",
  enrolled_students: "Enrolled",
  total_international_students: "All students",
};

export function optLayout(data, start, width, annual = false) {
  const rows = data.filter(d => d.start_year >= start);
  const first = rows[0];
  const left = width < 500 ? 38 : 48;
  const right = width - (width < 500 ? 72 : 96);
  const x = scaleLinear(extent(rows, d => d.start_year), [left, right]);
  const multiple = (row, key) => row[key] / first[key];
  // The previous year can be outside the displayed window (e.g. 2004/05).
  const byYear = new Map(data.map(row => [row.start_year, row]));
  function annualChange(row, key) {
    const previous = byYear.get(row.start_year - 1)?.[key];
    if (!(previous > 0) || !Number.isFinite(row[key])) return null;
    return 100 * (row[key] - previous) / previous;
  }
  const value = annual ? annualChange : multiple;
  const [low = 0, high = 1] = extent(rows.flatMap(row => Object.keys(optSeries).map(key => value(row, key))));
  const y = scaleLinear([Math.min(0, low), Math.max(0, high)], [245, 24]).nice(4);
  const pathFor = key => line().defined(row => value(row, key) != null)
    .x(row => x(row.start_year)).y(row => y(value(row, key)))(rows);
  const bands = rows.map((row, index) => ({
    row,
    left: index === 0 ? left : (x(rows[index - 1].start_year) + x(row.start_year)) / 2,
    right: index === rows.length - 1 ? right : (x(row.start_year) + x(rows[index + 1].start_year)) / 2,
  }));
  return { rows, x, y, multiple, annualChange, value, bands, paths: Object.fromEntries(Object.keys(optSeries).map(key => [key, pathFor(key)])) };
}
