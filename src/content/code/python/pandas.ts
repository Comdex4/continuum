import type { CodeExercise, CodeLesson, Forbid } from "../types";
import { md } from "../md";

/**
 * Data Analysis with pandas: labelled tables from Series and DataFrames to
 * selection, cleaning, grouping, merging, time series and plots.
 *
 * pandas loads in the browser sandbox the first time code imports it
 * (src/lib/code/packages.ts); the site runs pandas 3, so text columns have
 * the "str" dtype and Copy-on-Write is always on. Every dataset is generated
 * in code or written out in the exercise, and every exercise, reference
 * solution and lesson example runs in CI (tests/unit/code-content.test.ts).
 *
 * pandas draws plots with Matplotlib, which only loads when code imports it,
 * so plotting code here always imports matplotlib.pyplot. As in the
 * Scientific Python course, plotting exercises ship a small `check` function
 * that reports what the figure contains.
 */

const NO_LOOPS: Forbid = { pattern: "\\b(for|while)\\b", message: "Use whole-table pandas operations here: no for or while (comprehensions included)." };

/** The example table of wind-tunnel runs used in the selection exercises. */
const RUNS = md`
import pandas as pd

RUNS = pd.DataFrame({
    "run": ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"],
    "speed": [10, 15, 20, 20, 25, 30, 30, 35],                  # m/s
    "aoa": [0, 4, 8, 12, 4, 8, 14, 10],                         # angle of attack, degrees
    "lift": [0.5, 9.8, 33.0, 40.1, 26.9, 73.5, 72.0, 120.4],    # N
}).set_index("run")
`;

const withRuns = (code: string) => `${RUNS}\n\n\n${code}`;

const MATERIALS = "material,density,E\nsteel,7850,200\naluminium,2700,69\ncopper,8960,117\ntitanium,4510,116";

export const exercises: CodeExercise[] = [
  // ── Series and DataFrames ─────────────────────────────────────────────
  {
    id: "pd-df-predict",
    conceptId: "pd-series-dataframes",
    type: "predict",
    title: "Labels line up",
    difficulty: 1,
    prompt: md`´df.shape´ is (rows, columns). Arithmetic between two Series matches values by index label, not by position, and a label that only one side has gives NaN ("not a number", pandas' marker for a missing value). Predict the output.`,
    code: md`
import pandas as pd

df = pd.DataFrame({"x": [1, 2, 3], "y": [10.0, 20.0, 30.0]}, index=["a", "b", "c"])
print(df.shape)
print(df["y"].sum(), df["x"].max())
s = pd.Series({"c": 1, "a": 2})
print((df["x"] + s).tolist())`,
    output: md`
(3, 2)
60.0 3
[3.0, nan, 4.0]`,
    hints: ["Three rows, two columns.", "x is a: 1, b: 2, c: 3 and s is c: 1, a: 2, so a gives 1 + 2 and c gives 3 + 1.", "b has no partner in s, so b's result is NaN; any NaN turns the whole column into floats."],
  },
  {
    id: "pd-df-density",
    conceptId: "pd-series-dataframes",
    type: "function",
    title: "A density column",
    difficulty: 1,
    prompt: md`´densities(names, masses, volumes)´ gets three lists of the same length. Build a DataFrame with the columns ´name´, ´mass´ (kg) and ´volume´ (m³), add a column ´density´ equal to mass divided by volume, and return the density column as a Series indexed by name. A returned Series reaches the tests as a dictionary, {label: value}.`,
    signature: { name: "densities", params: [{ name: "names", type: "str[]" }, { name: "masses", type: "float[]" }, { name: "volumes", type: "float[]" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def densities(names, masses, volumes):
    df = pd.DataFrame({"name": names, "mass": masses, "volume": volumes})
    # Add the density column, then index it by name
    pass` },
    tests: [
      { args: [["steel", "oak"], [78.5, 0.75], [0.01, 0.001]], expected: { steel: 7850, oak: 750 } },
      { args: [["water"], [1000], [1]], expected: { water: 1000 } },
      { args: [["a", "b", "c"], [1, 2, 3], [2, 2, 2]], expected: { a: 0.5, b: 1, c: 1.5 }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def densities(names, masses, volumes):
    df = pd.DataFrame({"name": names, "mass": masses, "volume": volumes})
    df["density"] = df["mass"] / df["volume"]
    return df.set_index("name")["density"]` },
    hints: ["df[\"density\"] = df[\"mass\"] / df[\"volume\"] divides whole columns at once.", "df.set_index(\"name\") makes the names the row labels; then pick the density column."],
  },
  {
    id: "pd-df-rank",
    conceptId: "pd-series-dataframes",
    type: "function",
    title: "Specific stiffness",
    difficulty: 2,
    prompt: md`Stiff, light materials have a high specific stiffness E/ρ. ´rank_by_specific_stiffness(csv_text)´ gets CSV text with the columns ´material´, ´density´ (kg/m³) and ´E´ (Young's modulus, GPa). Read it with ´pd.read_csv(io.StringIO(csv_text))´, add a column with E divided by density, and return the material names as a list, highest specific stiffness first.`,
    signature: { name: "rank_by_specific_stiffness", params: [{ name: "csv_text", type: "str" }], returns: "str[]" },
    starter: { python: md`
import io
import pandas as pd


def rank_by_specific_stiffness(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    pass` },
    tests: [
      { args: [MATERIALS], expected: ["titanium", "aluminium", "steel", "copper"] },
      { args: ["material,density,E\nglass,2500,70\nnylon,1150,3\ncfrp,1600,150"], expected: ["cfrp", "glass", "nylon"] },
      { args: ["material,density,E\noak,700,11"], expected: ["oak"], hidden: true, note: "one material" },
    ],
    solutions: { python: md`
import io
import pandas as pd


def rank_by_specific_stiffness(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    df["specific"] = df["E"] / df["density"]
    return df.sort_values("specific", ascending=False)["material"].tolist()` },
    hints: ["df[\"specific\"] = df[\"E\"] / df[\"density\"]", "df.sort_values(\"specific\", ascending=False) puts the largest first.", "Take the material column of the sorted table and call .tolist()."],
    explanation: md`Steel, aluminium and titanium come out within 1% of each other, at about 25 GPa per tonne per cubic metre, so a rod or tie of a given mass, loaded along its length, is about equally stiff in any of them. (In bending the lighter metals do better, because the same mass makes a thicker section.) Fibre composites such as the CFRP in the second test are what break away from that line.`,
  },
  {
    id: "pd-df-fix-align",
    conceptId: "pd-series-dataframes",
    type: "function",
    fix: true,
    title: "Fix: parts in a different order",
    difficulty: 2,
    prompt: md`´remaining(stock, used)´ gets two dictionaries of part counts, {part: count}, and should return a Series of how many of each stocked part are left. Parts that weren't used keep their whole stock. The starter gives wrong numbers when the two dictionaries list the parts in different orders, and fails when they have different lengths. Run it, work out why, and fix it.`,
    signature: { name: "remaining", params: [{ name: "stock", type: "dict" }, { name: "used", type: "dict" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def remaining(stock, used):
    stock = pd.Series(stock)
    used = pd.Series(used)
    return stock - used.to_numpy()` },
    tests: [
      { args: [{ bolt: 120, nut: 300 }, { nut: 45, bolt: 20 }], expected: { bolt: 100, nut: 255 } },
      { args: [{ bolt: 120, nut: 300, washer: 80 }, { nut: 45, bolt: 20 }], expected: { bolt: 100, nut: 255, washer: 80 }, note: "washers weren't used" },
      { args: [{ x: 1, y: 2, z: 3 }, { z: 3, y: 1, x: 1 }], expected: { x: 0, y: 1, z: 0 }, hidden: true },
      { args: [{ a: 5 }, {}], expected: { a: 5 }, hidden: true, note: "nothing used" },
    ],
    solutions: { python: md`
import pandas as pd


def remaining(stock, used):
    stock = pd.Series(stock)
    used = pd.Series(used)
    return stock.sub(used, fill_value=0)` },
    hints: ["´.to_numpy()´ throws the labels away, so the subtraction pairs values by position.", "´stock - used´ pairs values by label, but a part missing from used still gives NaN.", "´stock.sub(used, fill_value=0)´ treats a missing label as 0."],
    explanation: md`Two Series line up by label before any arithmetic, which is what you want almost every time. Converting one side to a NumPy array drops its labels, so values pair up by position instead, silently wrong when the orders differ. The method forms (´add´, ´sub´, ´mul´, ´div´) take ´fill_value´ for labels that only one side has.`,
  },
  {
    id: "pd-df-summary",
    conceptId: "pd-series-dataframes",
    type: "function",
    title: "Five numbers",
    difficulty: 2,
    prompt: md`´summary(values)´: put the numbers in a Series and return a Series indexed by ´count´, ´mean´, ´std´, ´min´ and ´max´ (in any order). ´Series.agg´ with a list of function names does it in one call. Note that pandas' ´std´ divides by n − 1, the sample standard deviation.`,
    signature: { name: "summary", params: [{ name: "values", type: "float[]" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def summary(values):
    s = pd.Series(values, dtype=float)
    pass` },
    tests: [
      { args: [[2, 4, 4, 4, 5, 5, 7, 9]], expected: { count: 8, mean: 5, std: 2.138089935299395, min: 2, max: 9 } },
      { args: [[1, 2, 3, 4]], expected: { count: 4, mean: 2.5, std: 1.2909944487358056, min: 1, max: 4 } },
      { args: [[3, 3, 3]], expected: { count: 3, mean: 3, std: 0, min: 3, max: 3 }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def summary(values):
    s = pd.Series(values, dtype=float)
    return s.agg(["count", "mean", "std", "min", "max"])` },
    hints: ["s.agg([...]) takes a list of names such as \"mean\" and returns one value per name.", "s.agg([\"count\", \"mean\", \"std\", \"min\", \"max\"])"],
  },
  {
    id: "pd-df-normalise",
    conceptId: "pd-series-dataframes",
    type: "function",
    title: "Rescale every column",
    difficulty: 3,
    prompt: md`´normalise(columns)´ gets a dictionary of equal-length lists, one per column. Build a DataFrame and rescale every column to run from 0 to 1: subtract the column's minimum and divide by its range (maximum minus minimum). ´df.min()´ and ´df.max()´ give one value per column, and arithmetic between a DataFrame and such a Series lines up by column name, so no loop is needed. Return the DataFrame; it reaches the tests as {column: {row: value}}.`,
    signature: { name: "normalise", params: [{ name: "columns", type: "dict" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def normalise(columns):
    df = pd.DataFrame(columns)
    pass` },
    tests: [
      { args: [{ a: [1, 2, 3], b: [10, 30, 20] }], expected: { a: { 0: 0, 1: 0.5, 2: 1 }, b: { 0: 0, 1: 1, 2: 0.5 } } },
      { args: [{ T: [250, 300, 275, 350] }], expected: { T: { 0: 0, 1: 0.5, 2: 0.25, 3: 1 } } },
      { args: [{ x: [-1, 1], y: [0, 4] }], expected: { x: { 0: 0, 1: 1 }, y: { 0: 0, 1: 1 } }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import pandas as pd


def normalise(columns):
    df = pd.DataFrame(columns)
    return (df - df.min()) / (df.max() - df.min())` },
    hints: ["df.min() is a Series with one minimum per column.", "df - df.min() subtracts each column's own minimum.", "(df - df.min()) / (df.max() - df.min())"],
  },

  // ── Selecting and filtering ───────────────────────────────────────────
  {
    id: "pd-sel-predict",
    conceptId: "pd-selection",
    type: "predict",
    title: "loc, iloc and masks",
    difficulty: 2,
    prompt: md`´loc´ selects by label, and its slices include the end label; ´iloc´ selects by position, and its slices stop before the end, like Python's. A boolean Series inside ´[]´ keeps the rows where it is True. Predict the output.`,
    code: md`
import pandas as pd

df = pd.DataFrame({"v": [5, 8, 2, 9, 4]}, index=[10, 20, 30, 40, 50])
print(df.loc[20:40, "v"].tolist())
print(df.iloc[1:3, 0].tolist())
print(df[df["v"] > 4].index.tolist())
print(df["v"].nlargest(2).index.tolist())`,
    output: md`
[8, 2, 9]
[8, 2]
[10, 20, 40]
[40, 20]`,
    hints: ["The labels are 10 to 50; loc[20:40] means labels 20, 30 and 40.", "iloc[1:3] means positions 1 and 2.", "nlargest(2) keeps the two largest values, largest first; .index gives their labels."],
  },
  {
    id: "pd-sel-loc",
    conceptId: "pd-selection",
    type: "function",
    title: "A block by label",
    difficulty: 1,
    prompt: md`´RUNS´ is an example table of wind-tunnel runs indexed by run name. Write ´rows_between(first, last, columns)´ that returns the runs from ´first´ to ´last´ (both included, in table order) and only the given columns, with a single ´.loc´. The DataFrame reaches the tests as {column: {run: value}}.`,
    signature: { name: "rows_between", params: [{ name: "first", type: "str" }, { name: "last", type: "str" }, { name: "columns", type: "str[]" }], returns: "any" },
    starter: { python: withRuns(md`
def rows_between(first, last, columns):
    # One .loc with a row slice and a list of columns
    pass`) },
    tests: [
      { args: ["R2", "R4", ["speed", "lift"]], expected: { speed: { R2: 15, R3: 20, R4: 20 }, lift: { R2: 9.8, R3: 33, R4: 40.1 } } },
      { args: ["R6", "R8", ["aoa"]], expected: { aoa: { R6: 8, R7: 14, R8: 10 } } },
      { args: ["R1", "R1", ["speed", "aoa", "lift"]], expected: { speed: { R1: 10 }, aoa: { R1: 0 }, lift: { R1: 0.5 } }, hidden: true, note: "a single run" },
    ],
    solutions: { python: withRuns(md`
def rows_between(first, last, columns):
    return RUNS.loc[first:last, columns]`) },
    hints: ["RUNS.loc[rows, columns] takes a row selection and a column selection.", "A label slice first:last includes last.", "RUNS.loc[first:last, columns]"],
  },
  {
    id: "pd-sel-mask",
    conceptId: "pd-selection",
    type: "function",
    title: "Fast and steep",
    difficulty: 2,
    prompt: md`Write ´fast_and_steep(min_speed, min_aoa)´ that returns the names of the runs in ´RUNS´ with a speed of at least ´min_speed´ and an angle of attack of at least ´min_aoa´, as a list in table order. Combine two boolean Series with ´&´; each comparison needs its own parentheses.`,
    signature: { name: "fast_and_steep", params: [{ name: "min_speed", type: "float" }, { name: "min_aoa", type: "float" }], returns: "str[]" },
    starter: { python: withRuns(md`
def fast_and_steep(min_speed, min_aoa):
    pass`) },
    tests: [
      { args: [20, 8], expected: ["R3", "R4", "R6", "R7", "R8"] },
      { args: [30, 10], expected: ["R7", "R8"] },
      { args: [0, 0], expected: ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"], note: "every run" },
      { args: [36, 0], expected: [], hidden: true, note: "no run is that fast" },
      { args: [25, 5], expected: ["R6", "R7", "R8"], hidden: true },
    ],
    solutions: { python: withRuns(md`
def fast_and_steep(min_speed, min_aoa):
    mask = (RUNS["speed"] >= min_speed) & (RUNS["aoa"] >= min_aoa)
    return RUNS[mask].index.tolist()`) },
    hints: ["RUNS[\"speed\"] >= min_speed is a boolean Series, one True or False per run.", "(a) & (b) is True where both are.", "RUNS[mask].index.tolist() gives the names of the rows kept."],
  },
  {
    id: "pd-sel-fix-chained",
    conceptId: "pd-selection",
    type: "function",
    fix: true,
    title: "Fix: the cap that didn't stick",
    difficulty: 3,
    prompt: md`´capped_lift(cap)´ should copy ´RUNS´, replace every lift above ´cap´ with ´cap´, and return the lift column as a list. The starter returns the lifts unchanged and pandas prints a ´ChainedAssignmentError´ warning. Read the warning, then fix the assignment.`,
    signature: { name: "capped_lift", params: [{ name: "cap", type: "float" }], returns: "float[]" },
    starter: { python: withRuns(md`
def capped_lift(cap):
    df = RUNS.copy()
    df["lift"][df["lift"] > cap] = cap
    return df["lift"].tolist()`) },
    tests: [
      { args: [50], expected: [0.5, 9.8, 33, 40.1, 26.9, 50, 50, 50] },
      { args: [30], expected: [0.5, 9.8, 30, 30, 26.9, 30, 30, 30] },
      { args: [200], expected: [0.5, 9.8, 33, 40.1, 26.9, 73.5, 72, 120.4], hidden: true, note: "nothing to cap" },
    ],
    solutions: { python: withRuns(md`
def capped_lift(cap):
    df = RUNS.copy()
    df.loc[df["lift"] > cap, "lift"] = cap
    return df["lift"].tolist()`) },
    hints: ["df[\"lift\"] creates a new Series first; the assignment then changes that Series, not df.", "Do the selection and the assignment in one step on df itself.", "df.loc[df[\"lift\"] > cap, \"lift\"] = cap"],
    explanation: md`´df["lift"][mask] = cap´ is two operations: ´df["lift"]´ makes a Series, then ´[mask] = cap´ writes into it. Since pandas 3 every such intermediate result behaves as a copy (Copy-on-Write), so the write never reaches ´df´. ´df.loc[mask, "lift"] = cap´ is a single operation on ´df´ and always works. Older tutorials show the chained form with a SettingWithCopyWarning; in pandas 3 it simply doesn't work.`,
  },
  {
    id: "pd-sel-isin",
    conceptId: "pd-selection",
    type: "function",
    title: "Runs at chosen angles",
    difficulty: 2,
    prompt: md`Write ´runs_at(angles)´ that returns the names of the runs in ´RUNS´ whose angle of attack is one of ´angles´, ordered by lift from highest to lowest. ´Series.isin´ tests membership for every row at once.`,
    signature: { name: "runs_at", params: [{ name: "angles", type: "int[]" }], returns: "str[]" },
    starter: { python: withRuns(md`
def runs_at(angles):
    pass`) },
    tests: [
      { args: [[4, 8]], expected: ["R6", "R3", "R5", "R2"] },
      { args: [[0, 14]], expected: ["R7", "R1"] },
      { args: [[3]], expected: [], hidden: true, note: "no run at 3 degrees" },
    ],
    solutions: { python: withRuns(md`
def runs_at(angles):
    chosen = RUNS[RUNS["aoa"].isin(angles)]
    return chosen.sort_values("lift", ascending=False).index.tolist()`) },
    hints: ["RUNS[\"aoa\"].isin(angles) is True for rows whose angle is in the list.", "sort_values(\"lift\", ascending=False), then .index.tolist()."],
  },
  {
    id: "pd-sel-first",
    conceptId: "pd-selection",
    type: "function",
    title: "First run over a threshold",
    difficulty: 2,
    prompt: md`Write ´first_over(threshold)´ that returns the name of the first run in ´RUNS´ (in table order) whose lift is greater than ´threshold´, or ´None´ if no run's is.`,
    signature: { name: "first_over", params: [{ name: "threshold", type: "float" }], returns: "any" },
    starter: { python: withRuns(md`
def first_over(threshold):
    pass`) },
    tests: [
      { args: [30], expected: "R3" },
      { args: [70], expected: "R6" },
      { args: [100], expected: "R8" },
      { args: [500], expected: null, hidden: true, note: "no run gets there" },
    ],
    solutions: { python: withRuns(md`
def first_over(threshold):
    hits = RUNS.index[RUNS["lift"] > threshold]
    return hits[0] if len(hits) > 0 else None`) },
    hints: ["RUNS.index[mask] keeps the labels where the mask is True, in order.", "Return the first of them, but check that there is one."],
  },

  // ── Cleaning missing data ─────────────────────────────────────────────
  {
    id: "pd-na-predict",
    conceptId: "pd-missing-data",
    type: "predict",
    title: "What NaN does",
    difficulty: 2,
    prompt: md`pandas' statistics skip NaN, and ´count´ counts only the values that are present. ´ffill´ copies the last value forward; ´interpolate´ draws straight lines between neighbours and carries the last value past the end. Predict the output.`,
    code: md`
import numpy as np
import pandas as pd

s = pd.Series([2.0, np.nan, 6.0, np.nan])
print(s.isna().sum(), s.count(), s.mean())
print(s.fillna(0).mean())
print(s.ffill().tolist())
print(s.interpolate().tolist())`,
    output: md`
2 2 4.0
2.0
[2.0, 2.0, 6.0, 6.0]
[2.0, 4.0, 6.0, 6.0]`,
    hints: ["Two values are missing and two are present; the mean of 2 and 6 is 4.", "fillna(0) makes the zeros count: (2 + 0 + 6 + 0) / 4.", "Interpolating halfway between 2 and 6 gives 4."],
  },
  {
    id: "pd-na-count",
    conceptId: "pd-missing-data",
    type: "function",
    title: "Count the gaps",
    difficulty: 1,
    prompt: md`´missing_report(csv_text)´: read the CSV text and return a Series with the number of missing values in each column. Empty fields and "n/a" both become NaN when ´read_csv´ reads them.`,
    signature: { name: "missing_report", params: [{ name: "csv_text", type: "str" }], returns: "any" },
    starter: { python: md`
import io
import pandas as pd


def missing_report(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    pass` },
    tests: [
      { args: ["time,temp,humidity\n0,21.4,40\n1,,41\n2,21.9,\n3,22.3,43\n4,n/a,44"], expected: { time: 0, temp: 2, humidity: 1 } },
      { args: ["a,b\n1,2\n3,4"], expected: { a: 0, b: 0 }, note: "nothing missing" },
      { args: ["x,y,z\n,,\n1,,\n2,3,"], expected: { x: 1, y: 2, z: 3 }, hidden: true },
    ],
    solutions: { python: md`
import io
import pandas as pd


def missing_report(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    return df.isna().sum()` },
    hints: ["df.isna() is a table of True/False, True where a value is missing.", "Summing booleans counts the Trues, one sum per column."],
  },
  {
    id: "pd-na-fill",
    conceptId: "pd-missing-data",
    type: "function",
    title: "Fill the gaps",
    difficulty: 2,
    prompt: md`A logger missed some readings; they arrive as ´None´. Write ´fill_gaps(values)´ that fills gaps between two readings by linear interpolation and gaps at either end with the nearest reading, and returns the result as a list. ´interpolate´ has a ´limit_direction´ argument for the ends.`,
    signature: { name: "fill_gaps", params: [{ name: "values", type: "any" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def fill_gaps(values):
    s = pd.Series(values, dtype=float)
    pass` },
    tests: [
      { args: [[1, null, 3]], expected: [1, 2, 3] },
      { args: [[null, 2, null, null, 8, null]], expected: [2, 2, 4, 6, 8, 8], note: "gaps at both ends" },
      { args: [[0, null, null, null, 4]], expected: [0, 1, 2, 3, 4], hidden: true },
      { args: [[5]], expected: [5], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def fill_gaps(values):
    s = pd.Series(values, dtype=float)
    return s.interpolate(limit_direction="both").tolist()` },
    hints: ["pd.Series(values, dtype=float) turns each None into NaN.", "s.interpolate() fills between readings and carries the last one forward, but leaves leading gaps.", "s.interpolate(limit_direction=\"both\") fills the leading gap too."],
  },
  {
    id: "pd-na-fix-coerce",
    conceptId: "pd-missing-data",
    type: "function",
    fix: true,
    title: "Fix: the sensor that says ERR",
    difficulty: 3,
    prompt: md`´mean_temp(csv_text)´ returns the mean of the ´temp´ column. When the sensor fails it writes text such as "ERR" or "--" instead of a number, and then the starter crashes. Make every entry that isn't a number count as missing, so the mean uses only the real readings.`,
    signature: { name: "mean_temp", params: [{ name: "csv_text", type: "str" }], returns: "float" },
    starter: { python: md`
import io
import pandas as pd


def mean_temp(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    return float(df["temp"].mean())` },
    tests: [
      { args: ["time,temp\n0,21.0\n1,ERR\n2,23.0"], expected: 22 },
      { args: ["time,temp\n0,20.5\n1,21.5\n2,--\n3,22.0\n4,ERR"], expected: 21.333333333333332 },
      { args: ["time,temp\n0,19\n1,20"], expected: 19.5, hidden: true, note: "a clean file" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import io
import pandas as pd


def mean_temp(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    temps = pd.to_numeric(df["temp"], errors="coerce")
    return float(temps.mean())` },
    hints: ["One bad entry makes read_csv keep the whole column as text (dtype str), and text has no mean.", "pd.to_numeric converts text to numbers.", "pd.to_numeric(df[\"temp\"], errors=\"coerce\") turns anything it can't convert into NaN."],
    explanation: md`´read_csv´ gives each column one dtype, so a single "ERR" leaves the whole column as text. ´pd.to_numeric(..., errors="coerce")´ converts what it can and marks the rest NaN, which the mean then skips. If you know the junk markers in advance, ´read_csv(..., na_values=["ERR", "--"])´ does the same while reading. Always check how many values became NaN: ´isna().sum()´ tells you how much data the cleaning threw away.`,
  },
  {
    id: "pd-na-dropna",
    conceptId: "pd-missing-data",
    type: "function",
    title: "Complete rows only",
    difficulty: 2,
    prompt: md`´complete_ids(csv_text, required)´: read the CSV and return the ´id´ of every row that has a value in all of the ´required´ columns, as a list in file order. Missing values in other columns don't matter.`,
    signature: { name: "complete_ids", params: [{ name: "csv_text", type: "str" }, { name: "required", type: "str[]" }], returns: "int[]" },
    starter: { python: md`
import io
import pandas as pd


def complete_ids(csv_text, required):
    df = pd.read_csv(io.StringIO(csv_text))
    pass` },
    tests: [
      { args: ["id,temp,pressure,note\n1,20.1,101.2,\n2,,101.0,ok\n3,20.4,,\n4,20.6,100.9,late", ["temp", "pressure"]], expected: [1, 4] },
      { args: ["id,temp,pressure,note\n1,20.1,101.2,\n2,,101.0,ok\n3,20.4,,\n4,20.6,100.9,late", ["temp"]], expected: [1, 3, 4] },
      { args: ["id,temp,pressure,note\n1,20.1,101.2,\n2,,101.0,ok\n3,20.4,,\n4,20.6,100.9,late", ["note"]], expected: [2, 4], hidden: true },
    ],
    solutions: { python: md`
import io
import pandas as pd


def complete_ids(csv_text, required):
    df = pd.read_csv(io.StringIO(csv_text))
    return df.dropna(subset=required)["id"].tolist()` },
    hints: ["df.dropna() drops a row with a gap in any column, which is too strict here.", "dropna(subset=required) only looks at the listed columns."],
  },
  {
    id: "pd-na-dedupe",
    conceptId: "pd-missing-data",
    type: "function",
    title: "A logger that repeats itself",
    difficulty: 3,
    prompt: md`´records´ is a list of [t, value] readings from a logger that sometimes re-sends a reading (the same t again, possibly with a corrected value) and sometimes sends no value (´None´). Write ´clean_log(records)´: first drop the readings without a value, then keep only the last reading for each t, and return the values sorted by t.`,
    signature: { name: "clean_log", params: [{ name: "records", type: "any" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def clean_log(records):
    df = pd.DataFrame(records, columns=["t", "value"])
    pass` },
    tests: [
      { args: [[[0, 1.0], [1, 2.0], [1, 2.5], [3, null], [2, 3.0]]], expected: [1, 2.5, 3] },
      { args: [[[5, 0.5], [4, 0.4], [5, 0.6], [5, null]]], expected: [0.4, 0.6], note: "the last reading at t = 5 is empty" },
      { args: [[[1, null]]], expected: [], hidden: true, note: "nothing usable" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def clean_log(records):
    df = pd.DataFrame(records, columns=["t", "value"])
    df = df.dropna(subset=["value"])
    df = df.drop_duplicates(subset="t", keep="last")
    return df.sort_values("t")["value"].tolist()` },
    hints: ["dropna(subset=[\"value\"]) removes the empty readings.", "drop_duplicates(subset=\"t\", keep=\"last\") keeps the last row for each t.", "Finish with sort_values(\"t\") and the value column as a list."],
  },

  // ── Grouping and aggregation ──────────────────────────────────────────
  {
    id: "pd-grp-predict",
    conceptId: "pd-groupby",
    type: "predict",
    title: "Split, apply, combine",
    difficulty: 2,
    prompt: md`A grouped column gives one result per group, with the group keys sorted, except ´transform´, which gives each row its group's result. Predict the output.`,
    code: md`
import pandas as pd

df = pd.DataFrame({"k": ["x", "y", "x", "y", "x"], "v": [1, 2, 3, 6, 5]})
g = df.groupby("k")["v"]
print(g.sum().tolist())
print(g.size().to_dict())
print(g.transform("mean").tolist())
print(g.agg(["min", "max"]).loc["y"].tolist())`,
    output: md`
[9, 8]
{'x': 3, 'y': 2}
[3.0, 4.0, 3.0, 4.0, 3.0]
[2, 6]`,
    hints: ["Group x holds 1, 3 and 5; group y holds 2 and 6.", "transform(\"mean\") writes 3.0 on every x row and 4.0 on every y row, in the original order.", "agg([\"min\", \"max\"]) makes one row per group with a min and a max column."],
  },
  {
    id: "pd-grp-mean",
    conceptId: "pd-groupby",
    type: "function",
    title: "Mean strength per alloy",
    difficulty: 2,
    prompt: md`´records´ is a list of [alloy, strength] tensile-test results (strength in MPa). Write ´mean_strength(records)´ that returns the mean strength of each alloy as a Series indexed by alloy, rounded to 1 decimal place.`,
    signature: { name: "mean_strength", params: [{ name: "records", type: "any" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def mean_strength(records):
    df = pd.DataFrame(records, columns=["alloy", "strength"])
    pass` },
    tests: [
      { args: [[["6061", 276], ["7075", 503], ["6061", 290], ["7075", 497], ["2024", 469]]], expected: { "2024": 469, "6061": 283, "7075": 500 } },
      { args: [[["a", 1], ["a", 2], ["b", 4]]], expected: { a: 1.5, b: 4 } },
      { args: [[["x", 1.25], ["x", 1.3]]], expected: { x: 1.3 }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def mean_strength(records):
    df = pd.DataFrame(records, columns=["alloy", "strength"])
    return df.groupby("alloy")["strength"].mean().round(1)` },
    hints: ["df.groupby(\"alloy\")[\"strength\"] groups the strength column by alloy.", "Then .mean() and .round(1)."],
  },
  {
    id: "pd-grp-agg",
    conceptId: "pd-groupby",
    type: "function",
    title: "A table of batch statistics",
    difficulty: 3,
    prompt: md`´records´ is a list of [batch, strength] results. Write ´batch_table(records)´ that returns a DataFrame with one row per batch and three columns: ´n´ (the number of tests), ´mean´ and ´max´ of the strength. Named aggregation, ´agg(n=("strength", "size"), ...)´, builds it in one call. The DataFrame reaches the tests as {column: {batch: value}}.`,
    signature: { name: "batch_table", params: [{ name: "records", type: "any" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def batch_table(records):
    df = pd.DataFrame(records, columns=["batch", "strength"])
    pass` },
    tests: [
      { args: [[["A", 276], ["A", 290], ["B", 503], ["B", 497], ["B", 281], ["C", 510]]], expected: { n: { A: 2, B: 3, C: 1 }, mean: { A: 283, B: 427, C: 510 }, max: { A: 290, B: 503, C: 510 } } },
      { args: [[["x", 1], ["y", 2], ["x", 3]]], expected: { n: { x: 2, y: 1 }, mean: { x: 2, y: 2 }, max: { x: 3, y: 2 } }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def batch_table(records):
    df = pd.DataFrame(records, columns=["batch", "strength"])
    return df.groupby("batch").agg(
        n=("strength", "size"),
        mean=("strength", "mean"),
        max=("strength", "max"),
    )` },
    hints: ["Each keyword of agg names an output column and gives (input column, function).", "df.groupby(\"batch\").agg(n=(\"strength\", \"size\"), mean=(\"strength\", \"mean\"), max=(\"strength\", \"max\"))"],
  },
  {
    id: "pd-grp-fix",
    conceptId: "pd-groupby",
    type: "function",
    fix: true,
    title: "Fix: deviations that are all NaN",
    difficulty: 3,
    prompt: md`´deviations(records)´ should return, for every [alloy, strength] record in order, how far its strength is from the mean of its own alloy. The starter returns a list full of NaN, and too long. Find out why and fix it.`,
    signature: { name: "deviations", params: [{ name: "records", type: "any" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def deviations(records):
    df = pd.DataFrame(records, columns=["alloy", "strength"])
    group_mean = df.groupby("alloy")["strength"].mean()
    return (df["strength"] - group_mean).tolist()` },
    tests: [
      { args: [[["6061", 276], ["7075", 503], ["6061", 290], ["7075", 497]]], expected: [-7, 3, 7, -3] },
      { args: [[["a", 1], ["b", 5], ["a", 3], ["b", 5], ["a", 2]]], expected: [-1, 0, 1, 0, 0], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def deviations(records):
    df = pd.DataFrame(records, columns=["alloy", "strength"])
    group_mean = df.groupby("alloy")["strength"].transform("mean")
    return (df["strength"] - group_mean).tolist()` },
    hints: ["Print group_mean: its index is the alloy names, while df[\"strength\"] is indexed 0, 1, 2, ...", "Subtraction lines up labels, and no label appears in both, so every result is NaN.", "transform(\"mean\") returns the group mean for every row, indexed like df."],
    explanation: md`´groupby(...).mean()´ shrinks the data to one row per group, labelled by group. To compare each row with its group you need the group value repeated on every row, in the original order, which is exactly what ´transform´ returns. The same pattern gives z-scores within groups, ´(x - g.transform("mean")) / g.transform("std")´, or each row's share of its group total.`,
  },
  {
    id: "pd-grp-pivot",
    conceptId: "pd-groupby",
    type: "function",
    title: "Rainfall by site and month",
    difficulty: 3,
    prompt: md`´records´ is a list of [site, month, rain] gauge readings in mm, with several readings per site and month. Write ´rain_table(records)´ that returns a pivot table of total rain with one row per site and one column per month, and 0 where a site has no readings for a month. It reaches the tests as {month: {site: total}}.`,
    signature: { name: "rain_table", params: [{ name: "records", type: "any" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def rain_table(records):
    df = pd.DataFrame(records, columns=["site", "month", "rain"])
    pass` },
    tests: [
      { args: [[["north", "Jan", 30], ["north", "Jan", 12], ["south", "Jan", 5], ["north", "Feb", 20], ["south", "Feb", 8], ["south", "Feb", 1]]], expected: { Feb: { north: 20, south: 9 }, Jan: { north: 42, south: 5 } } },
      { args: [[["a", "Mar", 3], ["b", "Apr", 4]]], expected: { Apr: { a: 0, b: 4 }, Mar: { a: 3, b: 0 } }, hidden: true, note: "missing combinations" },
    ],
    solutions: { python: md`
import pandas as pd


def rain_table(records):
    df = pd.DataFrame(records, columns=["site", "month", "rain"])
    return df.pivot_table(index="site", columns="month", values="rain", aggfunc="sum", fill_value=0)` },
    hints: ["df.pivot_table(index=..., columns=..., values=..., aggfunc=...)", "aggfunc=\"sum\" adds up the readings; fill_value=0 fills the empty cells."],
  },
  {
    id: "pd-grp-share",
    conceptId: "pd-groupby",
    type: "function",
    title: "Who uses the energy?",
    difficulty: 2,
    prompt: md`´records´ is a list of [machine, kWh] meter readings. Write ´energy_share(records)´ that returns each machine's percentage of the total energy as a Series indexed by machine, rounded to 1 decimal place.`,
    signature: { name: "energy_share", params: [{ name: "records", type: "any" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def energy_share(records):
    df = pd.DataFrame(records, columns=["machine", "kwh"])
    pass` },
    tests: [
      { args: [[["press", 30], ["lathe", 10], ["press", 20], ["oven", 40]]], expected: { lathe: 10, oven: 40, press: 50 } },
      { args: [[["a", 1], ["b", 2]]], expected: { a: 33.3, b: 66.7 } },
      { args: [[["x", 5]]], expected: { x: 100 }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def energy_share(records):
    df = pd.DataFrame(records, columns=["machine", "kwh"])
    totals = df.groupby("machine")["kwh"].sum()
    return (100 * totals / totals.sum()).round(1)` },
    hints: ["First the total per machine: groupby, then sum.", "Divide that Series by its own sum and multiply by 100."],
  },

  // ── Merging and joining ───────────────────────────────────────────────
  {
    id: "pd-mrg-predict",
    conceptId: "pd-merging",
    type: "predict",
    title: "How many rows?",
    difficulty: 3,
    prompt: md`A merge pairs every matching row of one table with every matching row of the other. ´how´ decides what happens to rows without a match: "inner" drops them, "left" keeps the left table's, "outer" keeps everyone's. Predict the output.`,
    code: md`
import pandas as pd

left = pd.DataFrame({"id": [1, 2, 3], "a": ["p", "q", "r"]})
right = pd.DataFrame({"id": [2, 3, 3, 4], "b": [20, 30, 31, 40]})
print(len(pd.merge(left, right, on="id")))
print(len(pd.merge(left, right, on="id", how="left")))
print(len(pd.merge(left, right, on="id", how="outer")))
print(pd.merge(left, right, on="id", how="outer", indicator=True)["_merge"].tolist())`,
    output: md`
3
4
5
['left_only', 'both', 'both', 'both', 'right_only']`,
    hints: ["id 2 matches once and id 3 matches twice, so the inner merge has 3 rows.", "The left merge adds id 1 with no partner; the outer merge also adds id 4.", "The outer merge sorts by the key: ids 1, 2, 3, 3, 4."],
  },
  {
    id: "pd-mrg-lookup",
    conceptId: "pd-merging",
    type: "function",
    title: "Readings by location",
    difficulty: 2,
    prompt: md`´readings´ is a list of [sensor, value] and ´sensors´ a list of [sensor, location]. Write ´mean_by_location(readings, sensors)´: merge the two tables on the sensor, then return the mean value for each location as a Series. Readings from sensors that aren't in the sensor table are left out, which is what an inner merge (the default) does.`,
    signature: { name: "mean_by_location", params: [{ name: "readings", type: "any" }, { name: "sensors", type: "any" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def mean_by_location(readings, sensors):
    r = pd.DataFrame(readings, columns=["sensor", "value"])
    s = pd.DataFrame(sensors, columns=["sensor", "location"])
    pass` },
    tests: [
      { args: [[["s1", 20.0], ["s2", 22.0], ["s1", 21.0], ["s3", 30.0]], [["s1", "lab"], ["s2", "lab"], ["s3", "roof"]]], expected: { lab: 21, roof: 30 } },
      { args: [[["a", 1.0], ["b", 3.0], ["x", 100.0]], [["a", "in"], ["b", "out"]]], expected: { in: 1, out: 3 }, note: "sensor x is unknown" },
      { args: [[["k", 2.0], ["k", 4.0]], [["j", "yard"], ["k", "yard"], ["m", "shed"]]], expected: { yard: 3 }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def mean_by_location(readings, sensors):
    r = pd.DataFrame(readings, columns=["sensor", "value"])
    s = pd.DataFrame(sensors, columns=["sensor", "location"])
    merged = pd.merge(r, s, on="sensor")
    return merged.groupby("location")["value"].mean()` },
    hints: ["pd.merge(r, s, on=\"sensor\") adds a location column to every reading.", "Then group the merged table by location."],
  },
  {
    id: "pd-mrg-orphans",
    conceptId: "pd-merging",
    type: "function",
    title: "Readings from unknown sensors",
    difficulty: 2,
    prompt: md`Write ´unknown_sensors(readings, sensors)´ that returns the sorted list of sensor names that appear in ´readings´ but not in ´sensors´, each once. A left merge with ´indicator=True´ adds a ´_merge´ column that says "left_only" for rows without a partner.`,
    signature: { name: "unknown_sensors", params: [{ name: "readings", type: "any" }, { name: "sensors", type: "any" }], returns: "str[]" },
    starter: { python: md`
import pandas as pd


def unknown_sensors(readings, sensors):
    r = pd.DataFrame(readings, columns=["sensor", "value"])
    s = pd.DataFrame(sensors, columns=["sensor", "location"])
    pass` },
    tests: [
      { args: [[["s1", 1], ["s9", 2], ["s2", 3], ["s9", 4], ["s7", 5]], [["s1", "lab"], ["s2", "lab"]]], expected: ["s7", "s9"] },
      { args: [[["a", 1]], [["a", "in"]]], expected: [], note: "all known" },
      { args: [[["q", 1], ["p", 2]], [["z", "roof"]]], expected: ["p", "q"], hidden: true },
    ],
    solutions: { python: md`
import pandas as pd


def unknown_sensors(readings, sensors):
    r = pd.DataFrame(readings, columns=["sensor", "value"])
    s = pd.DataFrame(sensors, columns=["sensor", "location"])
    m = pd.merge(r, s, on="sensor", how="left", indicator=True)
    return sorted(m.loc[m["_merge"] == "left_only", "sensor"].unique().tolist())` },
    hints: ["pd.merge(r, s, on=\"sensor\", how=\"left\", indicator=True)", "Keep the rows where m[\"_merge\"] == \"left_only\" and take their sensor column.", "unique() removes repeats; sorted() orders the names."],
  },
  {
    id: "pd-mrg-fix-dupes",
    conceptId: "pd-merging",
    type: "function",
    fix: true,
    title: "Fix: totals that are too large",
    difficulty: 3,
    prompt: md`´total_by_location(readings, sensors)´ adds up the readings at each location. The sensor list was put together from two spreadsheets, so some sensors appear in it twice (with the same location), and the totals for their locations come out too large. Fix it so that every reading counts once. Passing ´validate="many_to_one"´ to the merge makes pandas check that the sensor names in the second table are unique.`,
    signature: { name: "total_by_location", params: [{ name: "readings", type: "any" }, { name: "sensors", type: "any" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def total_by_location(readings, sensors):
    r = pd.DataFrame(readings, columns=["sensor", "value"])
    s = pd.DataFrame(sensors, columns=["sensor", "location"])
    merged = pd.merge(r, s, on="sensor")
    return merged.groupby("location")["value"].sum()` },
    tests: [
      { args: [[["s1", 10], ["s2", 5], ["s1", 1]], [["s1", "lab"], ["s2", "roof"], ["s1", "lab"]]], expected: { lab: 11, roof: 5 } },
      { args: [[["a", 1], ["b", 2]], [["a", "x"], ["b", "y"]]], expected: { x: 1, y: 2 }, note: "no repeats" },
      { args: [[["a", 1], ["b", 2], ["a", 3]], [["b", "y"], ["a", "x"], ["b", "y"], ["a", "x"], ["a", "x"]]], expected: { x: 4, y: 2 }, hidden: true },
    ],
    solutions: { python: md`
import pandas as pd


def total_by_location(readings, sensors):
    r = pd.DataFrame(readings, columns=["sensor", "value"])
    s = pd.DataFrame(sensors, columns=["sensor", "location"]).drop_duplicates()
    merged = pd.merge(r, s, on="sensor", validate="many_to_one")
    return merged.groupby("location")["value"].sum()` },
    hints: ["Print merged: how many rows does reading s1 produce?", "A merge pairs each reading with every matching sensor row, so a sensor listed twice doubles its readings.", "Remove the repeated rows with s.drop_duplicates() before merging."],
    explanation: md`Merges multiply: a key that appears twice on one side doubles every matching row from the other, and nothing warns you. ´validate="many_to_one"´ (or "one_to_one") turns the assumption "these keys are unique" into a check that raises an error, and comparing ´len()´ before and after a left merge catches the same problem. Here the repeated rows were identical, so ´drop_duplicates´ is the right fix; if the same sensor had two different locations, you would have to decide which one is true.`,
  },
  {
    id: "pd-mrg-concat",
    conceptId: "pd-merging",
    type: "function",
    title: "Two loggers, one log",
    difficulty: 2,
    prompt: md`Two loggers recorded the same quantity at different times. ´log_a´ and ´log_b´ are lists of [t, value]. Write ´combine_logs(log_a, log_b)´ that stacks them into one table with ´pd.concat´ and returns all the values sorted by t.`,
    signature: { name: "combine_logs", params: [{ name: "log_a", type: "any" }, { name: "log_b", type: "any" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def combine_logs(log_a, log_b):
    a = pd.DataFrame(log_a, columns=["t", "value"])
    b = pd.DataFrame(log_b, columns=["t", "value"])
    pass` },
    tests: [
      { args: [[[0, 1.0], [2, 3.0]], [[1, 2.0], [3, 4.0]]], expected: [1, 2, 3, 4] },
      { args: [[[5, 0.5]], [[1, 0.1], [9, 0.9]]], expected: [0.1, 0.5, 0.9] },
      { args: [[[2, 20]], [[1, 10], [3, 30]]], expected: [10, 20, 30], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def combine_logs(log_a, log_b):
    a = pd.DataFrame(log_a, columns=["t", "value"])
    b = pd.DataFrame(log_b, columns=["t", "value"])
    both = pd.concat([a, b], ignore_index=True)
    return both.sort_values("t")["value"].tolist()` },
    hints: ["pd.concat([a, b], ignore_index=True) puts b's rows under a's and renumbers them.", "Then sort by t and take the value column."],
  },
  {
    id: "pd-mrg-left",
    conceptId: "pd-merging",
    type: "function",
    title: "Cost of every order line",
    difficulty: 3,
    prompt: md`´orders´ is a list of [item, quantity] lines and ´prices´ a list of [item, unit price]. Write ´line_costs(orders, prices)´ that returns the cost of every order line (quantity times unit price), in the order of ´orders´, with 0 for items that have no price yet. Every order line must stay, so think about which kind of merge you need.`,
    signature: { name: "line_costs", params: [{ name: "orders", type: "any" }, { name: "prices", type: "any" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def line_costs(orders, prices):
    o = pd.DataFrame(orders, columns=["item", "qty"])
    p = pd.DataFrame(prices, columns=["item", "price"])
    pass` },
    tests: [
      { args: [[["bolt", 100], ["nut", 100], ["gear", 2]], [["gear", 12.5], ["bolt", 0.25], ["nut", 0.1]]], expected: [25, 10, 25] },
      { args: [[["bolt", 4], ["widget", 3], ["bolt", 2]], [["bolt", 0.25]]], expected: [1, 0, 0.5], note: "widgets have no price" },
      { args: [[["x", 1]], [["y", 2]]], expected: [0], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def line_costs(orders, prices):
    o = pd.DataFrame(orders, columns=["item", "qty"])
    p = pd.DataFrame(prices, columns=["item", "price"])
    m = pd.merge(o, p, on="item", how="left")
    return (m["qty"] * m["price"]).fillna(0).tolist()` },
    hints: ["An inner merge would drop the widget line; how=\"left\" keeps every order in order.", "An item without a price gets NaN, and NaN times a quantity is NaN.", "(m[\"qty\"] * m[\"price\"]).fillna(0)"],
  },

  // ── Dates, times and resampling ───────────────────────────────────────
  {
    id: "pd-ts-predict",
    conceptId: "pd-time-series",
    type: "predict",
    title: "Half-hourly to hourly",
    difficulty: 2,
    prompt: md`´date_range´ makes evenly spaced timestamps. ´resample("h")´ puts the readings into one-hour bins, labelled by the start of each hour; ´rolling(2)´ averages each value with the one before it. Predict the output.`,
    code: md`
import pandas as pd

idx = pd.date_range("2024-03-01 00:00", periods=6, freq="30min")
s = pd.Series([1.0, 3.0, 5.0, 7.0, 9.0, 11.0], index=idx)
print(s.resample("h").mean().tolist())
print(s.rolling(2).mean().tolist())
print(idx[-1])
print(s.index.hour.tolist())`,
    output: md`
[2.0, 6.0, 10.0]
[nan, 2.0, 4.0, 6.0, 8.0, 10.0]
2024-03-01 02:30:00
[0, 0, 1, 1, 2, 2]`,
    hints: ["Six readings 30 minutes apart run from 00:00 to 02:30.", "Each hour holds two readings: (1 + 3) / 2, (5 + 7) / 2, (9 + 11) / 2.", "The first rolling window has only one value, so it is NaN."],
  },
  {
    id: "pd-ts-daily",
    conceptId: "pd-time-series",
    type: "function",
    title: "Daily maximum",
    difficulty: 2,
    prompt: md`´times´ is a list of timestamps as text, such as "2024-03-01 15:00", and ´temps´ the temperatures read at those times, not necessarily in order. Write ´daily_max(times, temps)´ that returns the highest temperature of each day, in date order, as a list. Parse the times with ´pd.to_datetime´, use them as the index, and resample by day ("D").`,
    signature: { name: "daily_max", params: [{ name: "times", type: "str[]" }, { name: "temps", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def daily_max(times, temps):
    pass` },
    tests: [
      { args: [["2024-03-01 06:00", "2024-03-01 15:00", "2024-03-02 09:00", "2024-03-02 14:00"], [8.0, 17.5, 10.0, 19.0]], expected: [17.5, 19] },
      { args: [["2024-03-02 01:00", "2024-03-01 23:00", "2024-03-01 12:00"], [3, 4, 9]], expected: [9, 3], note: "out of order" },
      { args: [["2024-06-10 00:00", "2024-06-10 23:59", "2024-06-11 00:00"], [1.5, 2.5, 0.5]], expected: [2.5, 0.5], hidden: true, note: "midnight starts a new day" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def daily_max(times, temps):
    s = pd.Series(temps, index=pd.to_datetime(times))
    return s.resample("D").max().tolist()` },
    hints: ["pd.Series(temps, index=pd.to_datetime(times)) is a time-indexed Series.", "s.resample(\"D\").max() gives one maximum per calendar day."],
  },
  {
    id: "pd-ts-rolling",
    conceptId: "pd-time-series",
    type: "function",
    title: "A centred moving average",
    difficulty: 2,
    prompt: md`Write ´smooth(values, window)´ that returns the centred rolling mean of ´values´ over ´window´ points (´window´ is odd), as a list. Near the ends, where the window sticks out, average whatever values the window does cover instead of giving NaN. ´rolling´ takes ´center´ and ´min_periods´ arguments.`,
    signature: { name: "smooth", params: [{ name: "values", type: "float[]" }, { name: "window", type: "int" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def smooth(values, window):
    s = pd.Series(values, dtype=float)
    pass` },
    tests: [
      { args: [[1, 2, 3, 4, 5], 3], expected: [1.5, 2, 3, 4, 4.5] },
      { args: [[4, 8, 6, 2, 10], 3], expected: [6, 6, 5.333333333333333, 6, 6] },
      { args: [[1, 2, 3, 4, 5, 6, 7], 5], expected: [2, 2.5, 3, 4, 5, 5.5, 6], hidden: true },
      { args: [[7], 3], expected: [7], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def smooth(values, window):
    s = pd.Series(values, dtype=float)
    return s.rolling(window, center=True, min_periods=1).mean().tolist()` },
    hints: ["s.rolling(window).mean() averages each value with the ones before it.", "center=True centres the window on each point.", "min_periods=1 accepts a partial window at the ends."],
  },
  {
    id: "pd-ts-fix-parse",
    conceptId: "pd-time-series",
    type: "function",
    fix: true,
    title: "Fix: times that are only text",
    difficulty: 2,
    prompt: md`´hourly_mean(csv_text)´ reads a power log with the columns ´time´ and ´power´ and should return the mean power of each hour as a list. The starter stops with a TypeError from ´resample´. Find out what the index really contains and fix it.`,
    signature: { name: "hourly_mean", params: [{ name: "csv_text", type: "str" }], returns: "float[]" },
    starter: { python: md`
import io
import pandas as pd


def hourly_mean(csv_text):
    df = pd.read_csv(io.StringIO(csv_text))
    s = df.set_index("time")["power"]
    return s.resample("h").mean().tolist()` },
    tests: [
      { args: ["time,power\n2024-05-01 10:00,1.0\n2024-05-01 10:30,3.0\n2024-05-01 11:00,5.0\n2024-05-01 11:20,6.0\n2024-05-01 11:40,7.0"], expected: [2, 6] },
      { args: ["time,power\n2024-05-01 23:15,2.0\n2024-05-01 23:45,4.0\n2024-05-02 00:10,10.0"], expected: [3, 10], hidden: true, note: "across midnight" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import io
import pandas as pd


def hourly_mean(csv_text):
    df = pd.read_csv(io.StringIO(csv_text), parse_dates=["time"])
    s = df.set_index("time")["power"]
    return s.resample("h").mean().tolist()` },
    hints: ["Print df.dtypes: the time column is text (str), not timestamps.", "resample needs a DatetimeIndex.", "read_csv(..., parse_dates=[\"time\"]) parses the column, or convert it with pd.to_datetime."],
    explanation: md`CSV files hold only text, so ´read_csv´ leaves a date column as strings unless you ask it to parse it (´parse_dates=["time"]´) or you convert it afterwards (´df["time"] = pd.to_datetime(df["time"])´). Checking ´df.dtypes´ right after reading a file catches this and the "numbers stored as text" problem of the previous lesson.`,
  },
  {
    id: "pd-ts-profile",
    conceptId: "pd-time-series",
    type: "function",
    title: "A daily profile",
    difficulty: 3,
    prompt: md`To see how a quantity varies over a typical day, average it by hour of the day across all days. Write ´hourly_profile(times, values)´ that returns a Series indexed by hour (0 to 23, only the hours that have readings) with the mean of the values read during that hour on any day. Group by ´s.index.hour´.`,
    signature: { name: "hourly_profile", params: [{ name: "times", type: "str[]" }, { name: "values", type: "float[]" }], returns: "any" },
    starter: { python: md`
import pandas as pd


def hourly_profile(times, values):
    s = pd.Series(values, index=pd.to_datetime(times))
    pass` },
    tests: [
      { args: [["2024-03-01 08:15", "2024-03-01 17:00", "2024-03-02 08:45", "2024-03-02 17:30"], [10, 30, 14, 26]], expected: { 8: 12, 17: 28 } },
      { args: [["2024-01-01 00:05", "2024-01-01 12:00", "2024-01-02 00:55", "2024-01-03 00:30", "2024-01-03 12:59"], [1, 5, 2, 3, 7]], expected: { 0: 2, 12: 6 }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def hourly_profile(times, values):
    s = pd.Series(values, index=pd.to_datetime(times))
    return s.groupby(s.index.hour).mean()` },
    hints: ["s.index.hour gives the hour of every timestamp.", "groupby accepts an array of keys as well as a column name: s.groupby(s.index.hour)."],
    explanation: md`´resample´ bins by absolute time (this hour on this day); grouping by ´index.hour´ folds all days on top of each other. The same idea with ´index.dayofweek´ or ´index.month´ gives weekly and seasonal profiles.`,
  },
  {
    id: "pd-ts-monthly",
    conceptId: "pd-time-series",
    type: "function",
    title: "Monthly totals",
    difficulty: 2,
    prompt: md`Write ´monthly_totals(dates, values)´ that returns the sum of the values in each calendar month, from the first month to the last, as a list; a month without readings counts as 0. In pandas 3 the month-end frequency is written "ME" (the old "M" is an error).`,
    signature: { name: "monthly_totals", params: [{ name: "dates", type: "str[]" }, { name: "values", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import pandas as pd


def monthly_totals(dates, values):
    s = pd.Series(values, index=pd.to_datetime(dates))
    pass` },
    tests: [
      { args: [["2024-01-05", "2024-01-20", "2024-02-11", "2024-03-02", "2024-03-30"], [10, 5, 7, 1, 2]], expected: [15, 7, 3] },
      { args: [["2024-01-31", "2024-03-01"], [4, 6]], expected: [4, 0, 6], note: "nothing in February" },
      { args: [["2023-12-31", "2024-01-01"], [1, 2]], expected: [1, 2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import pandas as pd


def monthly_totals(dates, values):
    s = pd.Series(values, index=pd.to_datetime(dates))
    return s.resample("ME").sum().tolist()` },
    hints: ["s.resample(\"ME\") makes one bin per calendar month.", "The sum of an empty bin is 0."],
  },

  // ── Plotting DataFrames ───────────────────────────────────────────────
  {
    id: "pd-plot-predict",
    conceptId: "pd-plotting",
    type: "predict",
    title: "What did df.plot draw?",
    difficulty: 2,
    prompt: md`´df.plot´ draws with Matplotlib and returns the axes, which you can inspect: one line per column, labelled with the column name, and the x axis labelled with the x column. A bar chart adds one rectangle (a patch) per bar. Predict the output.`,
    code: md`
import matplotlib.pyplot as plt
import pandas as pd

df = pd.DataFrame({"t": [0, 1, 2, 3], "a": [0, 1, 4, 9], "b": [0, 2, 4, 6]})
ax = df.plot(x="t", y=["a", "b"])
print(len(ax.get_lines()), ax.get_xlabel())
print([line.get_label() for line in ax.get_lines()])
fig, ax2 = plt.subplots()
df.set_index("t")["a"].plot(kind="bar", ax=ax2)
print(len(ax2.patches), [float(p.get_height()) for p in ax2.patches])`,
    output: md`
2 t
['a', 'b']
4 [0.0, 1.0, 4.0, 9.0]`,
    hints: ["Two y columns give two lines on the same axes.", "The bar chart has one bar per row of column a."],
  },
  {
    id: "pd-plot-line",
    conceptId: "pd-plotting",
    type: "function",
    title: "Inside and outside",
    difficulty: 1,
    prompt: md`´plot_temps(df)´ gets a DataFrame indexed by hour with the columns ´inside´ and ´outside´ (temperatures in °C). Plot both columns as lines with a single ´df.plot()´ call, label the y axis "temperature (°C)", and return the axes. pandas names the x axis after the index and each line after its column. The tests call ´check´, which reports what the plot contains; leave it as it is.`,
    signature: { name: "check", params: [{ name: "hours", type: "int[]" }, { name: "inside", type: "float[]" }, { name: "outside", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def plot_temps(df):
    ax = df.plot()
    # Label the y axis
    return ax


def check(hours, inside, outside):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"inside": inside, "outside": outside}, index=pd.Index(hours, name="hour"))
    ax = plot_temps(df)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "x": [float(v) for v in lines[0].get_xdata()],
        "y": [[float(v) for v in line.get_ydata()] for line in lines],
        "xlabel": ax.get_xlabel(),
        "ylabel": ax.get_ylabel(),
    }` },
    tests: [
      { args: [[0, 6, 12, 18], [19.5, 20.0, 22.5, 21.0], [8.0, 11.0, 17.5, 12.0]], expected: { labels: ["inside", "outside"], x: [0, 6, 12, 18], y: [[19.5, 20, 22.5, 21], [8, 11, 17.5, 12]], xlabel: "hour", ylabel: "temperature (°C)" } },
      { args: [[1, 2], [18.0, 18.5], [2.0, -1.5]], expected: { labels: ["inside", "outside"], x: [1, 2], y: [[18, 18.5], [2, -1.5]], xlabel: "hour", ylabel: "temperature (°C)" }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def plot_temps(df):
    ax = df.plot()
    ax.set_ylabel("temperature (°C)")
    return ax


def check(hours, inside, outside):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"inside": inside, "outside": outside}, index=pd.Index(hours, name="hour"))
    ax = plot_temps(df)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "x": [float(v) for v in lines[0].get_xdata()],
        "y": [[float(v) for v in line.get_ydata()] for line in lines],
        "xlabel": ax.get_xlabel(),
        "ylabel": ax.get_ylabel(),
    }` },
    hints: ["df.plot() returns a Matplotlib Axes.", "ax.set_ylabel(\"temperature (°C)\")"],
  },
  {
    id: "pd-plot-bar",
    conceptId: "pd-plotting",
    type: "function",
    title: "A bar per alloy",
    difficulty: 2,
    prompt: md`´plot_means(df)´ gets tensile tests with the columns ´alloy´ and ´strength´. Draw a bar chart of the mean strength of each alloy (group, then plot the result with ´kind="bar"´), label the y axis "mean strength (MPa)", and return the axes. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "alloys", type: "str[]" }, { name: "strengths", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def plot_means(df):
    # Group by alloy, take the mean strength, plot it as bars
    ax = None
    return ax


def check(alloys, strengths):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"alloy": alloys, "strength": strengths})
    ax = plot_means(df)
    return {
        "heights": [float(p.get_height()) for p in ax.patches],
        "labels": [t.get_text() for t in ax.get_xticklabels()],
        "ylabel": ax.get_ylabel(),
    }` },
    tests: [
      { args: [["6061", "7075", "6061", "2024"], [276, 503, 290, 469]], expected: { heights: [469, 283, 503], labels: ["2024", "6061", "7075"], ylabel: "mean strength (MPa)" } },
      { args: [["b", "a", "b"], [1.5, 4.0, 2.5]], expected: { heights: [4, 2], labels: ["a", "b"], ylabel: "mean strength (MPa)" }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def plot_means(df):
    means = df.groupby("alloy")["strength"].mean()
    ax = means.plot(kind="bar")
    ax.set_ylabel("mean strength (MPa)")
    return ax


def check(alloys, strengths):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"alloy": alloys, "strength": strengths})
    ax = plot_means(df)
    return {
        "heights": [float(p.get_height()) for p in ax.patches],
        "labels": [t.get_text() for t in ax.get_xticklabels()],
        "ylabel": ax.get_ylabel(),
    }` },
    hints: ["means = df.groupby(\"alloy\")[\"strength\"].mean()", "means.plot(kind=\"bar\") draws one bar per alloy and returns the axes.", "Then ax.set_ylabel(...)."],
  },
  {
    id: "pd-plot-fix",
    conceptId: "pd-plotting",
    type: "function",
    fix: true,
    title: "Fix: three lines against the row number",
    difficulty: 2,
    prompt: md`´plot_lift(df)´ gets a table with the columns ´speed´, ´lift´ and ´drag´ and should draw a single line of lift against speed. The starter draws three lines against the row number (0, 1, 2, ...). Fix the ´df.plot´ call. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "speeds", type: "float[]" }, { name: "lifts", type: "float[]" }, { name: "drags", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def plot_lift(df):
    ax = df.plot()
    return ax


def check(speeds, lifts, drags):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"speed": speeds, "lift": lifts, "drag": drags})
    ax = plot_lift(df)
    lines = ax.get_lines()
    return {
        "lines": len(lines),
        "x": [float(v) for v in lines[0].get_xdata()],
        "y": [float(v) for v in lines[0].get_ydata()],
        "xlabel": ax.get_xlabel(),
    }` },
    tests: [
      { args: [[10, 20, 30], [4.0, 16.5, 37.0], [1.0, 3.9, 8.8]], expected: { lines: 1, x: [10, 20, 30], y: [4, 16.5, 37], xlabel: "speed" } },
      { args: [[5, 15], [1.0, 9.1], [0.3, 2.2]], expected: { lines: 1, x: [5, 15], y: [1, 9.1], xlabel: "speed" }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def plot_lift(df):
    ax = df.plot(x="speed", y="lift")
    return ax


def check(speeds, lifts, drags):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"speed": speeds, "lift": lifts, "drag": drags})
    ax = plot_lift(df)
    lines = ax.get_lines()
    return {
        "lines": len(lines),
        "x": [float(v) for v in lines[0].get_xdata()],
        "y": [float(v) for v in lines[0].get_ydata()],
        "xlabel": ax.get_xlabel(),
    }` },
    hints: ["With no arguments, df.plot() draws every numeric column against the index.", "x= names the column for the x axis and y= the column (or list of columns) to draw.", "df.plot(x=\"speed\", y=\"lift\")"],
  },
  {
    id: "pd-plot-scatter",
    conceptId: "pd-plotting",
    type: "function",
    title: "Points, not a line",
    difficulty: 2,
    prompt: md`Measurements taken in no particular order belong in a scatter plot. Complete ´scatter_lift(df)´: draw lift against angle of attack (the columns ´aoa´ and ´lift´) as a scatter plot with ´df.plot.scatter´, give it the title "Lift against angle of attack", and return the axes. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "aoas", type: "float[]" }, { name: "lifts", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def scatter_lift(df):
    ax = df.plot(x="aoa", y="lift")
    return ax


def check(aoas, lifts):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"aoa": aoas, "lift": lifts})
    ax = scatter_lift(df)
    return {
        "points": ax.collections[0].get_offsets().tolist(),
        "xlabel": ax.get_xlabel(),
        "ylabel": ax.get_ylabel(),
        "title": ax.get_title(),
    }` },
    tests: [
      { args: [[0, 4, 8, 12], [0.4, 12.1, 38.0, 33.9]], expected: { points: [[0, 0.4], [4, 12.1], [8, 38], [12, 33.9]], xlabel: "aoa", ylabel: "lift", title: "Lift against angle of attack" } },
      { args: [[6, 2], [20.5, 7.0]], expected: { points: [[6, 20.5], [2, 7]], xlabel: "aoa", ylabel: "lift", title: "Lift against angle of attack" }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def scatter_lift(df):
    ax = df.plot.scatter(x="aoa", y="lift")
    ax.set_title("Lift against angle of attack")
    return ax


def check(aoas, lifts):
    """Used by the tests: what the plot contains. Leave it as it is."""
    df = pd.DataFrame({"aoa": aoas, "lift": lifts})
    ax = scatter_lift(df)
    return {
        "points": ax.collections[0].get_offsets().tolist(),
        "xlabel": ax.get_xlabel(),
        "ylabel": ax.get_ylabel(),
        "title": ax.get_title(),
    }` },
    hints: ["df.plot.scatter(x=\"aoa\", y=\"lift\") draws points and labels both axes.", "ax.set_title(\"Lift against angle of attack\")"],
  },
  {
    id: "pd-plot-hist",
    conceptId: "pd-plotting",
    type: "function",
    title: "How are the strengths spread?",
    difficulty: 2,
    prompt: md`Complete ´strength_hist(strengths, bins)´: draw a histogram of the strengths with ´bins´ equal-width bins using ´Series.plot.hist´, label the x axis "strength (MPa)", and return the axes. The tests call ´check´, which reads the bar heights; leave it as it is.`,
    signature: { name: "check", params: [{ name: "strengths", type: "float[]" }, { name: "bins", type: "int" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def strength_hist(strengths, bins):
    ax = None
    return ax


def check(strengths, bins):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = strength_hist(strengths, bins)
    return {
        "counts": [float(p.get_height()) for p in ax.patches],
        "xlabel": ax.get_xlabel(),
        "ylabel": ax.get_ylabel(),
    }` },
    tests: [
      { args: [[276, 281, 290, 290, 295, 301, 310, 318, 330], 3], expected: { counts: [4, 3, 2], xlabel: "strength (MPa)", ylabel: "Frequency" } },
      { args: [[503, 497, 510, 488, 515, 520], 4], expected: { counts: [1, 2, 1, 2], xlabel: "strength (MPa)", ylabel: "Frequency" }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import matplotlib.pyplot as plt
import pandas as pd


def strength_hist(strengths, bins):
    ax = pd.Series(strengths).plot.hist(bins=bins)
    ax.set_xlabel("strength (MPa)")
    return ax


def check(strengths, bins):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = strength_hist(strengths, bins)
    return {
        "counts": [float(p.get_height()) for p in ax.patches],
        "xlabel": ax.get_xlabel(),
        "ylabel": ax.get_ylabel(),
    }` },
    hints: ["pd.Series(strengths).plot.hist(bins=bins) counts the values in each bin and draws the bars.", "pandas labels the y axis Frequency; you add the x label with ax.set_xlabel."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "pd-series-dataframes",
    language: "python",
    minutes: 40,
    objective: "Build Series and DataFrames, read CSV text, inspect shape and dtypes, add columns with whole-column arithmetic, and rely on alignment by label.",
    stages: [
      {
        kind: "read",
        title: "Columns with labels",
        body: md`
NumPy arrays are numbers in a grid; pandas adds **labels**. A ´Series´ is a one-dimensional array with an **index**, a label for every value:

´´´python
import pandas as pd

density = pd.Series([7850, 2700, 8960, 4510], index=["steel", "aluminium", "copper", "titanium"])
print(density)
print(density["copper"], density.max(), density.idxmax())
´´´

A ´DataFrame´ is a table: several Series that share one index, one per column. A dictionary of lists is the easiest way to make one:

´´´python
import pandas as pd

df = pd.DataFrame({
    "material": ["steel", "aluminium", "copper", "titanium"],
    "density": [7850, 2700, 8960, 4510],    # kg/m³
    "E": [200, 69, 117, 116],               # Young's modulus, GPa
})
print(df)
print(df.shape)
print(df.dtypes)
´´´

The rows got the default labels 0 to 3. Every column has one **dtype**: ´int64´ for whole numbers, ´float64´ for decimals and ´str´ for text. (This site runs pandas 3; older versions show text columns as ´object´.) ´df["E"]´ picks out one column as a Series, and ´import pandas as pd´ is the convention everyone uses. The first import downloads pandas once, about 5 MB.`,
      },
      {
        kind: "read",
        title: "Reading data, new columns, sorting",
        body: md`
´pd.read_csv´ reads a CSV file into a DataFrame. The sandbox has no files, so the examples wrap CSV text in ´io.StringIO´, which makes a string behave like an open file; with a real file you write ´pd.read_csv("tests.csv")´.

´´´python
import io
import pandas as pd

text = """material,density,E
steel,7850,200
aluminium,2700,69
copper,8960,117
titanium,4510,116"""
df = pd.read_csv(io.StringIO(text))

df["E_over_rho"] = df["E"] / df["density"]          # one value per row, no loop
print(df.sort_values("E_over_rho", ascending=False))
print(df["density"].mean(), df["density"].std())
print(df.describe())
´´´

Arithmetic on columns works element by element, like NumPy. ´sort_values´ returns a sorted copy, ´describe´ summarises every numeric column, and ´std´ is the **sample** standard deviation (dividing by n − 1), unlike NumPy's ´np.std´, which divides by n unless you pass ´ddof=1´.

When two Series meet, pandas pairs values **by label**, not by position:

´´´python
import pandas as pd

stock = pd.Series({"bolt": 120, "nut": 300, "washer": 80})
used = pd.Series({"nut": 45, "bolt": 20})
print(stock - used)                       # washer has no partner: NaN
print(stock.sub(used, fill_value=0))      # treat a missing label as 0
´´´

NaN ("not a number") is pandas' marker for a missing value, and it makes an integer column float. Alignment means you never have to sort two tables the same way before combining them.`,
        question: { type: "choice", prompt: "What is `pd.Series({'a': 1, 'b': 2}) + pd.Series({'b': 10, 'c': 20})`?", options: ["a: NaN, b: 12, c: NaN", "a: 11, b: 22", "An error, because the labels differ", "a: 1, b: 12, c: 20"], explanation: "Only b is in both, so only b gets a sum; the labels that one side lacks give NaN." },
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-df-predict" },
      { kind: "exercise", title: "A new column", exerciseId: "pd-df-density" },
      { kind: "exercise", title: "Read and sort", exerciseId: "pd-df-rank" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-df-fix-align" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What does pandas add to a NumPy array, and what happens when you add two Series whose labels differ?`,
        keyIdeas: ["A Series is an array with an index of labels; a DataFrame is a table of Series sharing one index", "Every column has one dtype, and column arithmetic works element by element", "Operations between Series align by label; labels on one side only give NaN unless you pass fill_value"],
        modelAnswer: md`pandas attaches labels to data: a Series is a one-dimensional array with an index, and a DataFrame is a table of columns that share an index, each column with a single dtype. Column arithmetic such as ´df["E"] / df["density"]´ works on every row at once. When two Series are combined, pandas matches their values by label, whatever order they are in; a label found on only one side gives NaN, unless a method such as ´sub´ is given a ´fill_value´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-df-summary", "pd-df-normalise"], pass: 1 },
    ],
  },
  {
    conceptId: "pd-selection",
    language: "python",
    minutes: 40,
    objective: "Select columns, rows and blocks with [], loc and iloc, filter rows with boolean masks, isin and sorting, and assign to a selection with a single loc.",
    stages: [
      {
        kind: "read",
        title: "Labels and positions",
        body: md`
This lesson uses an example table of wind-tunnel runs, indexed by run name:

´´´python
import pandas as pd

runs = pd.DataFrame({
    "run": ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"],
    "speed": [10, 15, 20, 20, 25, 30, 30, 35],                  # m/s
    "aoa": [0, 4, 8, 12, 4, 8, 14, 10],                         # angle of attack, degrees
    "lift": [0.5, 9.8, 33.0, 40.1, 26.9, 73.5, 72.0, 120.4],    # N
}).set_index("run")

print(runs["lift"].head(3))           # one column: a Series
print(runs[["speed", "lift"]].tail(2))  # a list of columns: a DataFrame
print(runs.loc["R3"])                 # one row, by label
print(runs.loc["R2":"R4", "lift"])    # a label slice INCLUDES its end
print(runs.iloc[0:2])                 # a position slice stops before its end
print(runs.iloc[-1]["lift"])          # the last row
´´´

´loc´ works with labels and ´iloc´ with positions; both take ´[rows, columns]´. Label slices include the end label because labels needn't be numbers, so "up to but not including R4" would be awkward to write. With the default index 0, 1, 2, ..., ´loc[2:4]´ and ´iloc[2:4]´ therefore select different rows.`,
        question: { type: "choice", prompt: "On a DataFrame with the default index 0, 1, 2, ..., what does `df.loc[2:4]` return?", options: ["The rows labelled 2, 3 and 4", "The rows at positions 2 and 3", "Columns 2 to 4", "An error: loc needs text labels"], explanation: "loc slices by label and includes the end; iloc[2:4] would give positions 2 and 3." },
      },
      {
        kind: "read",
        title: "Boolean masks",
        body: md`
A comparison on a column gives a boolean Series, one True or False per row, and indexing with it keeps the rows that are True:

´´´python
import pandas as pd

runs = pd.DataFrame({
    "run": ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"],
    "speed": [10, 15, 20, 20, 25, 30, 30, 35],
    "aoa": [0, 4, 8, 12, 4, 8, 14, 10],
    "lift": [0.5, 9.8, 33.0, 40.1, 26.9, 73.5, 72.0, 120.4],
}).set_index("run")

fast = runs["speed"] >= 30
print(fast.tolist())
print(runs[fast])
print(runs[(runs["speed"] >= 20) & (runs["aoa"] < 10)])    # both
print(runs[(runs["aoa"] == 0) | (runs["lift"] > 100)])     # either
print(runs[runs["aoa"].isin([4, 12])].index.tolist())
print(runs[runs["speed"].between(15, 25)].index.tolist())  # ends included
print(runs.sort_values(["speed", "lift"], ascending=[True, False]).index.tolist())
print(runs["lift"].nlargest(3))
´´´

Combine masks with ´&´ (and), ´|´ (or) and ´~´ (not), with parentheses around each comparison: Python's ´and´ and ´or´ need a single True or False and raise an error on a Series.

To **change** the selected rows, select and assign in one ´loc´:

´´´python
import pandas as pd

runs = pd.DataFrame({"aoa": [0, 4, 8, 12, 14], "lift": [0.5, 9.8, 33.0, 40.1, 72.0]})
runs["stalled"] = False
runs.loc[runs["aoa"] >= 12, "stalled"] = True
print(runs)
´´´

´runs["stalled"][mask] = True´, a chained assignment, looks equivalent but changes a temporary Series instead of ´runs´; in pandas 3 it never works.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-sel-predict" },
      { kind: "exercise", title: "loc", exerciseId: "pd-sel-loc" },
      { kind: "exercise", title: "Masks", exerciseId: "pd-sel-mask" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-sel-fix-chained" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do ´loc´, ´iloc´ and boolean masks differ, and how do you change the values in selected rows?`,
        keyIdeas: ["loc selects by label and its slices include the end; iloc selects by position and stops before the end", "A comparison gives a boolean Series; df[mask] keeps the True rows; combine with &, | and ~ in parentheses", "Assign with one df.loc[mask, column] = value; chained assignment changes a copy"],
        modelAnswer: md`´loc´ takes row and column labels, and a label slice includes its end; ´iloc´ takes positions, and its slices stop before the end like Python's. A comparison such as ´df["speed"] >= 30´ gives a boolean Series, and ´df[mask]´ keeps the rows where it is True; masks combine with ´&´, ´|´ and ´~´, each comparison in parentheses. To change values, select and assign in one step, ´df.loc[mask, "col"] = value´; a chained ´df["col"][mask] = value´ only changes a temporary copy.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-sel-isin", "pd-sel-first"], pass: 1 },
    ],
  },
  {
    conceptId: "pd-missing-data",
    language: "python",
    minutes: 40,
    objective: "Find missing values, decide whether to drop, fill or interpolate them, turn junk text into NaN with to_numeric, and remove duplicate rows.",
    stages: [
      {
        kind: "read",
        title: "NaN marks a gap",
        body: md`
Real data has holes. ´read_csv´ turns empty fields and common markers such as "NA" and "n/a" into NaN:

´´´python
import io
import pandas as pd

text = """time,temp,humidity
0,21.4,40
1,,41
2,21.9,
3,22.3,43
4,n/a,44
5,23.0,45"""
df = pd.read_csv(io.StringIO(text))
print(df)
print(df.isna().sum())                    # missing values per column
print(df["temp"].mean(), df["temp"].count(), len(df))
print(df[df["temp"].isna()])              # the rows with no temperature
´´´

Statistics such as ´mean´, ´sum´ and ´std´ skip NaN, and ´count´ counts only the values that are present, so the mean above uses 4 temperatures, not 6. That is usually what you want, but always look at how many values are missing before trusting a summary.`,
      },
      {
        kind: "read",
        title: "Drop, fill or interpolate",
        body: md`
There are three ways to deal with a gap, and the right one depends on what the data means:

´´´python
import numpy as np
import pandas as pd

s = pd.Series([20.0, np.nan, 22.0, np.nan, np.nan, 25.0])
print(s.dropna().tolist())                # throw the gaps away
print(s.fillna(0).tolist())               # a fixed value: right for "no rain", wrong for temperature
print(s.ffill().tolist())                 # repeat the last reading
print(s.interpolate().tolist())           # straight lines between readings
´´´

On a DataFrame, ´dropna()´ drops every row with any gap, and ´dropna(subset=["temp"])´ only looks at the columns you name.

A different problem: one non-numeric entry makes the whole column text. ´pd.to_numeric(..., errors="coerce")´ converts what it can and turns the rest into NaN; afterwards ´drop_duplicates´ removes repeated rows:

´´´python
import io
import pandas as pd

text = """t,temp
0,21.5
1,ERR
2,22.0
2,22.0
3,--"""
df = pd.read_csv(io.StringIO(text))
print(df.dtypes)
df["temp"] = pd.to_numeric(df["temp"], errors="coerce")
print(df.dtypes)
print(df.drop_duplicates())
´´´`,
        question: { type: "choice", prompt: "A rain gauge's file has empty cells on days when it didn't rain. Which fill makes sense?", options: ["fillna(0)", "interpolate()", "ffill()", "dropna()"], explanation: "An empty cell here means zero rain, so 0 is the true value; interpolating would invent rain." },
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-na-predict" },
      { kind: "exercise", title: "Counting", exerciseId: "pd-na-count" },
      { kind: "exercise", title: "Filling", exerciseId: "pd-na-fill" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-na-fix-coerce" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do pandas' statistics treat NaN, and how do you choose between dropping, filling and interpolating?`,
        keyIdeas: ["mean, sum and std skip NaN, and count counts only present values; check isna().sum() first", "fillna with a constant when the gap has a known meaning, interpolate or ffill for smooth signals, dropna when a row is useless without the value", "pd.to_numeric(errors='coerce') turns junk text into NaN so a column becomes numeric"],
        modelAnswer: md`Statistics skip NaN and ´count´ counts only the values present, so a summary quietly uses fewer values than the table has rows; ´isna().sum()´ shows how many are missing. Fill with a constant when an empty cell has a known meaning (no rain means 0), interpolate or forward-fill a smoothly varying signal, and drop rows (´dropna(subset=...)´) when they are useless without the value. Junk entries such as "ERR" keep a column as text until ´pd.to_numeric(..., errors="coerce")´ turns them into NaN.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-na-dropna", "pd-na-dedupe"], pass: 1 },
    ],
  },
  {
    conceptId: "pd-groupby",
    language: "python",
    minutes: 45,
    objective: "Summarise groups with groupby and agg, build named aggregations and pivot tables, and compare rows with their group using transform.",
    stages: [
      {
        kind: "read",
        title: "Split, apply, combine",
        body: md`
´groupby´ **splits** a table into groups by the values of a key column, **applies** a function to each group, and **combines** the results into one row per group:

´´´python
import pandas as pd

tests = pd.DataFrame({
    "batch": ["A", "A", "B", "B", "B", "C"],
    "alloy": ["6061", "6061", "7075", "7075", "6061", "7075"],
    "strength": [276, 290, 503, 497, 281, 510],    # MPa, example values
})
print(tests.groupby("alloy")["strength"].mean())
print(tests.groupby("batch").size())                           # rows per group
print(tests.groupby(["alloy", "batch"])["strength"].max())     # two keys
print(tests["alloy"].value_counts())
´´´

The result is indexed by the group keys, sorted. ´size()´ counts rows; ´count()´ counts the values that aren't NaN. Grouping by two keys gives a two-level index, one row for each combination that occurs.`,
      },
      {
        kind: "read",
        title: "Several statistics, and back to the rows",
        body: md`
´agg´ computes several statistics at once. **Named aggregation** chooses the output column names; ´pivot_table´ spreads one key across the columns:

´´´python
import pandas as pd

tests = pd.DataFrame({
    "batch": ["A", "A", "B", "B", "B", "C"],
    "alloy": ["6061", "6061", "7075", "7075", "6061", "7075"],
    "strength": [276, 290, 503, 497, 281, 510],
})
print(tests.groupby("alloy")["strength"].agg(["mean", "std", "count"]))
print(tests.groupby("batch").agg(n=("strength", "size"), best=("strength", "max")))
print(tests.pivot_table(index="alloy", columns="batch", values="strength", aggfunc="mean"))
´´´

The pivot table has NaN where an alloy wasn't tested in a batch; ´fill_value=´ fills those cells.

Sometimes you need the group's result on **every row**, for example to see how far each test is from its alloy's mean. ´transform´ returns a result with the same index as the original table:

´´´python
import pandas as pd

tests = pd.DataFrame({
    "alloy": ["6061", "6061", "7075", "7075", "6061", "7075"],
    "strength": [276, 290, 503, 497, 281, 510],
})
tests["alloy_mean"] = tests.groupby("alloy")["strength"].transform("mean")
tests["deviation"] = tests["strength"] - tests["alloy_mean"]
print(tests)
´´´`,
        question: { type: "choice", prompt: "`df.groupby('site')['temp'].mean()` returns:", options: ["One mean temperature per site, indexed by site", "The overall mean temperature", "A mean on every row, in the original order", "The temperatures sorted by site"], explanation: "Aggregating gives one row per group; transform('mean') would give a value on every row." },
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-grp-predict" },
      { kind: "exercise", title: "One statistic", exerciseId: "pd-grp-mean" },
      { kind: "exercise", title: "Several statistics", exerciseId: "pd-grp-agg" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-grp-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What does ´groupby´ do, and when do you need ´transform´ instead of an aggregation?`,
        keyIdeas: ["groupby splits rows by key, applies a function per group and combines one result per group", "agg computes several statistics; named aggregation sets the column names; pivot_table spreads a key across columns", "transform returns the group result on every row, aligned with the original table"],
        modelAnswer: md`´groupby´ splits the rows by the values of one or more key columns, applies a function such as ´mean´ to each group, and combines the results into one row per group, indexed by the keys. ´agg´ computes several statistics at once, named aggregation chooses the output names, and ´pivot_table´ puts a second key across the columns. When each row needs its group's value, for a deviation from the group mean, say, ´transform´ returns that value on every row, aligned with the original table.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-grp-pivot", "pd-grp-share"], pass: 1 },
    ],
  },
  {
    conceptId: "pd-merging",
    language: "python",
    minutes: 40,
    objective: "Combine tables with merge using inner, left and outer joins, check keys with indicator and validate, and stack tables with concat.",
    stages: [
      {
        kind: "read",
        title: "Merging on a key",
        body: md`
Data often arrives in several tables that share a key: readings that name a sensor, and a sensor table that says where each sensor is. ´pd.merge´ joins them:

´´´python
import pandas as pd

readings = pd.DataFrame({"sensor": ["s1", "s2", "s1", "s4"], "value": [20.5, 22.1, 21.0, 19.8]})
sensors = pd.DataFrame({"sensor": ["s1", "s2", "s3"], "location": ["lab", "roof", "yard"]})

print(pd.merge(readings, sensors, on="sensor"))                  # inner: only matches
print(pd.merge(readings, sensors, on="sensor", how="left"))      # every reading
print(pd.merge(readings, sensors, on="sensor", how="outer", indicator=True))
´´´

´how´ decides what happens to rows without a partner: "inner" (the default) drops them from both sides, "left" keeps all the left table's rows (with NaN for the missing columns), "right" the right's, and "outer" keeps everything. ´indicator=True´ adds a ´_merge´ column saying where each row came from, which is the quickest way to find unmatched keys. When the key columns have different names, use ´left_on=´ and ´right_on=´; to join on the index, ´left_index=True´ or ´DataFrame.join´.`,
      },
      {
        kind: "read",
        title: "Keys that repeat, and stacking",
        body: md`
A merge pairs **every** matching row with **every** matching row on the other side. If a key that should be unique appears twice, rows are silently duplicated:

´´´python
import pandas as pd

readings = pd.DataFrame({"sensor": ["s1", "s1", "s2"], "value": [1.0, 2.0, 3.0]})
sensors = pd.DataFrame({"sensor": ["s1", "s2", "s1"], "location": ["lab", "roof", "lab"]})
merged = pd.merge(readings, sensors, on="sensor")
print(len(readings), len(merged))           # 3 readings became 5 rows
try:
    pd.merge(readings, sensors, on="sensor", validate="many_to_one")
except Exception as e:
    print(type(e).__name__, e)
print(pd.merge(readings, sensors.drop_duplicates(), on="sensor", validate="many_to_one"))
´´´

´validate="many_to_one"´ states that the right-hand keys are unique and raises an error if they aren't. To put tables with the same columns **underneath** each other, use ´pd.concat´:

´´´python
import pandas as pd

monday = pd.DataFrame({"t": [0, 1], "value": [5.0, 6.0]})
tuesday = pd.DataFrame({"t": [0, 1], "value": [7.0, 8.0]})
both = pd.concat([monday, tuesday], keys=["mon", "tue"])
print(both)
print(pd.concat([monday, tuesday], ignore_index=True))
´´´`,
        question: { type: "choice", prompt: "You left-merge 100 orders with a customer table whose customer ids are unique. How many rows does the result have?", options: ["Exactly 100", "Fewer than 100 if some customers are missing", "More than 100", "As many as the customer table"], explanation: "A left merge keeps every left row, and with unique keys on the right no row can be duplicated." },
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-mrg-predict" },
      { kind: "exercise", title: "Look up and group", exerciseId: "pd-mrg-lookup" },
      { kind: "exercise", title: "Unmatched keys", exerciseId: "pd-mrg-orphans" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-mrg-fix-dupes" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What do the different kinds of merge keep, and how can a merge go wrong without an error?`,
        keyIdeas: ["merge pairs rows with equal keys; inner keeps matches only, left keeps every left row, outer keeps all rows", "Each match is a pair, so a repeated key duplicates rows on the other side", "indicator=True shows unmatched rows; validate='many_to_one' checks key uniqueness; concat stacks tables"],
        modelAnswer: md`´pd.merge´ pairs rows whose keys are equal. An inner merge keeps only rows with a partner, a left merge keeps every row of the left table (NaN where there is no partner), and an outer merge keeps all rows from both. Because every match becomes a row, a key repeated on one side duplicates the matching rows on the other, and totals come out too large without any error; ´validate="many_to_one"´ turns the uniqueness assumption into a check, and ´indicator=True´ shows which rows found no partner. ´pd.concat´ stacks tables with the same columns.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-mrg-concat", "pd-mrg-left"], pass: 1 },
    ],
  },
  {
    conceptId: "pd-time-series",
    language: "python",
    minutes: 45,
    objective: "Parse timestamps, index data by time, slice by date, resample to coarser intervals, compute rolling means, and group by hour of day.",
    stages: [
      {
        kind: "read",
        title: "Time as the index",
        body: md`
Measurements over time are easiest to work with when the timestamps are the index. ´pd.to_datetime´ parses text, and ´pd.date_range´ makes evenly spaced times. Here is a day of temperature readings every 20 minutes, from a smooth daily cycle plus seeded random noise:

´´´python
import numpy as np
import pandas as pd

times = pd.date_range("2024-07-01 00:00", "2024-07-01 23:40", freq="20min")
hours = times.hour + times.minute / 60
rng = np.random.default_rng(0)
temp = 18 + 6 * np.sin(2 * np.pi * (hours - 9) / 24) + rng.normal(0, 0.4, len(times))
s = pd.Series(temp, index=times).round(2)

print(len(s), s.index[0], s.index[-1])
print(s["2024-07-01 12:00":"2024-07-01 13:00"])    # slice by time; both ends included
print(s.idxmax(), s.max())
print(pd.to_datetime(["2024-03-01 15:30", "2024-03-02 08:00"]))
´´´

´to_datetime´ works out the format from the first entry and expects the rest to match; pass ´format=´ to state it, or ´format="mixed"´ for text that varies. A ´DatetimeIndex´ knows about calendars: ´s.index.hour´, ´.dayofweek´ and ´.month´ give parts of each timestamp (on a column, use the ´.dt´ accessor: ´df["time"].dt.hour´). Frequencies are written "s", "min", "h", "D", "W" and "ME" (month end); pandas 3 rejects the old "T", "H" and "M".`,
      },
      {
        kind: "read",
        title: "Resampling and rolling windows",
        body: md`
´resample´ is ´groupby´ for time: it bins the readings into regular intervals and aggregates each bin. ´rolling´ slides a window along the data instead:

´´´python
import numpy as np
import pandas as pd

times = pd.date_range("2024-07-01 00:00", "2024-07-01 23:40", freq="20min")
hours = times.hour + times.minute / 60
rng = np.random.default_rng(0)
s = pd.Series(18 + 6 * np.sin(2 * np.pi * (hours - 9) / 24) + rng.normal(0, 0.4, len(times)), index=times)

hourly = s.resample("h").mean()                 # 72 readings become 24 hourly means
print(hourly.head(4).round(2))
print(s.resample("6h").agg(["min", "max"]).round(2))
smooth = s.rolling(5, center=True).mean()       # each point averaged with 2 either side
print(smooth.iloc[:4].round(2).tolist())
print(s.diff().abs().max().round(2))            # largest change between readings
´´´

Each resample bin is labelled by its start, so the 06:00 bin holds 06:00 up to (not including) 12:00. A centred rolling window of 5 has no complete window for the first two and last two points, which is why they are NaN unless you pass ´min_periods´. The lesson on plotting DataFrames draws ´s´ and its rolling mean together, which shows how much of the noise the window removes.`,
        question: { type: "choice", prompt: "Readings arrive every 10 minutes. What does `s.resample('h').mean()` give?", options: ["One mean per hour, labelled by the start of the hour", "Six values per hour", "A 10-minute rolling mean", "The readings shifted by one hour"], explanation: "resample bins by interval and aggregates each bin; rolling is the sliding-window operation." },
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-ts-predict" },
      { kind: "exercise", title: "Resample", exerciseId: "pd-ts-daily" },
      { kind: "exercise", title: "Rolling", exerciseId: "pd-ts-rolling" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-ts-fix-parse" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What is the difference between ´resample´ and ´rolling´, and what has to be true of the index for either to work?`,
        keyIdeas: ["The index must be a DatetimeIndex: parse text with pd.to_datetime or parse_dates", "resample bins readings into fixed intervals (h, D, ME) and aggregates each bin, labelled by its start", "rolling slides a window of n points and gives a value at every reading; the first windows are NaN unless min_periods is set"],
        modelAnswer: md`Both need a DatetimeIndex, so text times must first be parsed with ´pd.to_datetime´ or ´read_csv(..., parse_dates=[...])´. ´resample("h")´ puts the readings into fixed, non-overlapping intervals and aggregates each one, giving one value per interval labelled by its start. ´rolling(n)´ slides a window of n readings along the data and gives a value at every reading, a smoothed version of the series; windows that aren't full are NaN unless ´min_periods´ allows them.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-ts-profile", "pd-ts-monthly"], pass: 1 },
    ],
  },
  {
    conceptId: "pd-plotting",
    language: "python",
    minutes: 35,
    objective: "Plot DataFrames and Series directly with df.plot: lines against an index or a chosen column, bar charts of grouped results, scatter plots and histograms, finished with Matplotlib labels.",
    stages: [
      {
        kind: "read",
        title: "df.plot is Matplotlib underneath",
        body: md`
Every DataFrame and Series has a ´plot´ method. It draws with Matplotlib and returns the Matplotlib ´Axes´, so everything from the plotting lesson of Scientific Python (labels, titles, log scales) still applies. Import ´matplotlib.pyplot´ as well: packages load when your code imports them, and pandas only imports Matplotlib once it plots.

´´´python
import numpy as np
import matplotlib.pyplot as plt
import pandas as pd

times = pd.date_range("2024-07-01", periods=72, freq="20min")
hours = times.hour + times.minute / 60
rng = np.random.default_rng(0)
s = pd.Series(18 + 6 * np.sin(2 * np.pi * (hours - 9) / 24) + rng.normal(0, 0.4, 72), index=times)
df = pd.DataFrame({"reading": s, "rolling mean": s.rolling(5, center=True).mean()})

ax = df.plot(figsize=(7, 3.5), style=[".", "-"])
ax.set_ylabel("temperature (°C)")
ax.set_title("One day, every 20 minutes")
plt.show()
´´´

With no ´x´, each column is drawn against the index, which here is time, so the axis shows times. Each line is named after its column in the legend. To draw one column against another, name them: ´df.plot(x="speed", y="lift")´.`,
      },
      {
        kind: "read",
        title: "Bars, scatter plots and histograms",
        body: md`
The ´kind´ argument (or ´df.plot.bar´, ´df.plot.scatter´, ´df.plot.hist´) picks the type of chart:

´´´python
import matplotlib.pyplot as plt
import pandas as pd

tests = pd.DataFrame({
    "alloy": ["6061", "6061", "7075", "7075", "6061", "7075", "2024", "2024"],
    "strength": [276, 290, 503, 497, 281, 510, 469, 475],      # MPa, example values
    "elongation": [12, 11, 7, 8, 13, 6, 10, 9],                # %
})
fig, axes = plt.subplots(1, 3, figsize=(10, 3))
tests.groupby("alloy")["strength"].mean().plot(kind="bar", ax=axes[0], rot=0)
axes[0].set_ylabel("mean strength (MPa)")
tests.plot.scatter(x="elongation", y="strength", ax=axes[1])
tests["strength"].plot.hist(bins=4, ax=axes[2])
axes[2].set_xlabel("strength (MPa)")
fig.tight_layout()
plt.show()
´´´

Bar charts suit one number per category, such as a grouped mean; scatter plots suit pairs of measurements with no natural order; histograms show how values are spread. ´ax=´ draws into axes you made yourself, which is how several pandas plots share one figure.`,
        question: { type: "choice", prompt: "What does `df.plot(x='t', y=['a', 'b'])` draw?", options: ["Two lines, a and b, against t on one set of axes", "Two separate figures", "A bar chart of a and b", "One line of a against b"], explanation: "y may be a list of columns; each becomes a line against the x column." },
      },
      { kind: "predict", title: "Predict", exerciseId: "pd-plot-predict" },
      { kind: "exercise", title: "Lines", exerciseId: "pd-plot-line" },
      { kind: "exercise", title: "Bars", exerciseId: "pd-plot-bar" },
      { kind: "exercise", title: "Debugging", exerciseId: "pd-plot-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What does ´df.plot´ draw by default, how do you choose the columns and the kind of chart, and how do you finish the figure?`,
        keyIdeas: ["df.plot draws every numeric column against the index; x= and y= choose columns", "kind= (or plot.bar, plot.scatter, plot.hist) picks bars, points or a histogram", "It returns a Matplotlib Axes for labels and titles, and matplotlib.pyplot must be imported"],
        modelAnswer: md`With no arguments ´df.plot´ draws every numeric column as a line against the index, each named after its column. ´x=´ and ´y=´ choose the columns, and ´kind=´ (or ´plot.bar´, ´plot.scatter´, ´plot.hist´) chooses bars for one value per category, points for paired measurements or a histogram for a distribution. It returns a Matplotlib Axes, so labels, titles and scales are set with the usual ´ax.set_...´ methods; Matplotlib has to be imported so that it loads.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["pd-plot-scatter", "pd-plot-hist"], pass: 1 },
    ],
  },
];
