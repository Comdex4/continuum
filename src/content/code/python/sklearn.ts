import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";

/**
 * Machine Learning with scikit-learn: train/test splits, regression and
 * residuals, classification metrics, overfitting and cross-validation, and
 * k-means clustering.
 *
 * scikit-learn (with SciPy) loads in the browser sandbox the first time code
 * imports it (src/lib/code/packages.ts). Every dataset is simulated with
 * NumPy inside the exercise and says so; nothing is downloaded. Fixed seeds
 * and random_state values make every expected value reproducible, and every
 * exercise, reference solution and lesson example runs in CI
 * (tests/unit/code-content.test.ts).
 */

const SENSOR_DATA = md`
def make_data(seed):
    """Simulated: 40 readings of a sensor whose output rises linearly with temperature, plus noise."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(0, 10, 40)
    y = 3 * x + 2 + rng.normal(0, 1.0, 40)
    return x.reshape(-1, 1), y`;

const BEARING_DATA = md`
def make_data(seed):
    """Simulated: two vibration features for 200 bearings; the last 40 are faulty (label 1)."""
    rng = np.random.default_rng(seed)
    healthy = rng.normal([1.0, 1.0], 0.6, (160, 2))
    faulty = rng.normal([2.2, 2.0], 0.6, (40, 2))
    return np.vstack([healthy, faulty]), np.array([0] * 160 + [1] * 40)`;

const WAVE_DATA = md`
def make_data(seed):
    """Simulated: 40 noisy samples of sin(2x) for x between 0 and 3."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(0, 3, 40)
    y = np.sin(2 * x) + rng.normal(0, 0.2, 40)
    return x.reshape(-1, 1), y`;

const BLOB_DATA = md`
def make_data(seed):
    """Simulated: 150 points in three groups of 50 around (0, 0), (5, 1) and (2, 6)."""
    rng = np.random.default_rng(seed)
    centres = np.array([[0.0, 0.0], [5.0, 1.0], [2.0, 6.0]])
    return np.vstack([c + rng.normal(0, 0.8, (50, 2)) for c in centres])`;

/** An exercise program: its imports, the simulated-data function, then its own code. */
const withData = (imports: string, data: string, code: string) => `${imports}\n\n\n${data}\n\n\n${code}`;

export const exercises: CodeExercise[] = [
  // ── Training and test sets ────────────────────────────────────────────
  {
    id: "ml-tt-predict",
    conceptId: "ml-train-test",
    type: "predict",
    title: "Splitting rows",
    difficulty: 1,
    prompt: md`´train_test_split´ shuffles the rows and divides them into a training part and a test part, keeping each row of X with its value of y. With ´test_size=0.3´, 30% of the rows go to the test part. Predict the output.`,
    code: md`
import numpy as np
from sklearn.model_selection import train_test_split

X = np.arange(20).reshape(10, 2)
y = np.arange(10)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0)
print(X.shape, X_train.shape, X_test.shape)
print(len(y_train), len(y_test))
print(sorted(y_train.tolist() + y_test.tolist()) == list(range(10)))
print((X_train[:, 0] // 2 == y_train).all())`,
    output: md`
(10, 2) (7, 2) (3, 2)
7 3
True
True`,
    hints: ["X has 10 rows of 2 columns; 30% of 10 rows is 3.", "Every row ends up in exactly one of the two parts.", "Row i of X is [2i, 2i + 1] and y[i] = i, and the split keeps rows and labels together."],
  },
  {
    id: "ml-tt-sizes",
    conceptId: "ml-train-test",
    type: "function",
    title: "How big is the test set?",
    difficulty: 1,
    prompt: md`Write ´split_sizes(n, test_fraction)´ that splits ´np.arange(n)´ with ´train_test_split´ (´test_size=test_fraction´, ´random_state=0´) and returns [number of training items, number of test items]. Watch what happens when n × test_fraction isn't a whole number.`,
    signature: { name: "split_sizes", params: [{ name: "n", type: "int" }, { name: "test_fraction", type: "float" }], returns: "int[]" },
    starter: { python: md`
import numpy as np
from sklearn.model_selection import train_test_split


def split_sizes(n, test_fraction):
    pass` },
    tests: [
      { args: [100, 0.2], expected: [80, 20] },
      { args: [10, 0.25], expected: [7, 3], note: "10 × 0.25 = 2.5" },
      { args: [7, 0.5], expected: [3, 4] },
      { args: [5, 0.1], expected: [4, 1], hidden: true },
      { args: [3, 0.5], expected: [1, 2], hidden: true },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.model_selection import train_test_split


def split_sizes(n, test_fraction):
    train, test = train_test_split(np.arange(n), test_size=test_fraction, random_state=0)
    return [len(train), len(test)]` },
    hints: ["train_test_split(np.arange(n), test_size=test_fraction, random_state=0) returns two arrays.", "Return their lengths."],
    explanation: md`The test part gets n × test_fraction items rounded **up**, and the training part the rest: 10 × 0.25 = 2.5 becomes 3 test items. With a small dataset that rounding matters, and a test set of one or two items gives a score you can't trust.`,
  },
  {
    id: "ml-tt-score",
    conceptId: "ml-train-test",
    type: "function",
    title: "Score on unseen data",
    difficulty: 2,
    prompt: md`´make_data(seed)´ simulates 40 readings from a sensor whose output rises linearly with temperature, plus noise. Write ´test_r2(seed)´: split the data with ´train_test_split(X, y, test_size=0.25, random_state=0)´, fit a ´LinearRegression´ to the training part, and return its R² (´model.score´) on the test part.`,
    signature: { name: "test_r2", params: [{ name: "seed", type: "int" }], returns: "float" },
    starter: { python: withData(md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split`, SENSOR_DATA, md`
def test_r2(seed):
    X, y = make_data(seed)
    pass`) },
    tests: [
      { args: [0], expected: 0.9821962726061059 },
      { args: [1], expected: 0.9884825058682322 },
      { args: [2], expected: 0.9886863188869262, hidden: true },
      { args: [3], expected: 0.9674682921633048, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split`, SENSOR_DATA, md`
def test_r2(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
    model = LinearRegression().fit(X_train, y_train)
    return model.score(X_test, y_test)`) },
    hints: ["X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)", "model = LinearRegression().fit(X_train, y_train)", "model.score(X_test, y_test) is R² on the test part."],
  },
  {
    id: "ml-tt-fix-score",
    conceptId: "ml-train-test",
    type: "function",
    fix: true,
    title: "Fix: a perfect score",
    difficulty: 2,
    prompt: md`´holdout_r2(seed)´ should report how well a decision tree predicts readings it has not seen, as R² on the 25% of the data held back. The starter reports 1.0 every time, which looks perfect. Find the mistake and fix it.`,
    signature: { name: "holdout_r2", params: [{ name: "seed", type: "int" }], returns: "float" },
    starter: { python: md`
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor


def make_data(seed):
    """Simulated: 40 noisy readings of a linear sensor."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(0, 10, 40)
    y = 3 * x + 2 + rng.normal(0, 4.0, 40)
    return x.reshape(-1, 1), y


def holdout_r2(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
    model = DecisionTreeRegressor(random_state=0).fit(X_train, y_train)
    return model.score(X_train, y_train)` },
    tests: [
      { args: [0], expected: 0.8434117206638807 },
      { args: [1], expected: 0.48108871790216834 },
      { args: [2], expected: 0.6481943231451602, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor


def make_data(seed):
    """Simulated: 40 noisy readings of a linear sensor."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(0, 10, 40)
    y = 3 * x + 2 + rng.normal(0, 4.0, 40)
    return x.reshape(-1, 1), y


def holdout_r2(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
    model = DecisionTreeRegressor(random_state=0).fit(X_train, y_train)
    return model.score(X_test, y_test)` },
    hints: ["Which data does the score come from?", "The model was fitted to X_train and y_train, so of course it knows them.", "Score it on X_test and y_test."],
    explanation: md`A decision tree with no depth limit keeps splitting until every training point has its own leaf, so it reproduces its training data exactly: R² = 1.0 measures memory, not prediction. On the held-back data it scores 0.84, 0.48 and 0.65 for seeds 0 to 2, while a straight line fitted to the same training data scores between 0.80 and 0.83 on each: the tree's score swings with the noise it memorised.`,
  },
  {
    id: "ml-tt-stratify",
    conceptId: "ml-train-test",
    type: "function",
    title: "A rare class in a small test set",
    difficulty: 2,
    prompt: md`Of 100 parts, 10 are faulty (label 1). Write ´fault_counts(stratify, seed)´ that splits the data with ´train_test_split(X, y, test_size=0.2, random_state=seed)´, passing ´stratify=y´ only when ´stratify´ is True, and returns [faulty parts in the training set, faulty parts in the test set].`,
    signature: { name: "fault_counts", params: [{ name: "stratify", type: "bool" }, { name: "seed", type: "int" }], returns: "int[]" },
    starter: { python: md`
import numpy as np
from sklearn.model_selection import train_test_split

y = np.array([0] * 90 + [1] * 10)
X = np.arange(100).reshape(-1, 1)


def fault_counts(stratify, seed):
    pass` },
    tests: [
      { args: [false, 5], expected: [9, 1] },
      { args: [true, 5], expected: [8, 2] },
      { args: [false, 0], expected: [7, 3] },
      { args: [true, 0], expected: [8, 2], hidden: true },
      { args: [false, 9], expected: [9, 1], hidden: true },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.model_selection import train_test_split

y = np.array([0] * 90 + [1] * 10)
X = np.arange(100).reshape(-1, 1)


def fault_counts(stratify, seed):
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=seed, stratify=y if stratify else None
    )
    return [int(y_train.sum()), int(y_test.sum())]` },
    hints: ["stratify=y if stratify else None passes y only when asked.", "The labels are 0 and 1, so summing a label array counts the faulty parts."],
    explanation: md`With only 10 faulty parts, a random 20-part test set can easily hold 1 or 3 of them instead of 2, and any precision or recall measured on it then rests on one or three examples. ´stratify=y´ keeps the class proportions the same in both parts, which matters most when a class is rare.`,
  },
  {
    id: "ml-tt-reshape",
    conceptId: "ml-train-test",
    type: "function",
    title: "Features are columns",
    difficulty: 1,
    prompt: md`Write ´predict_at(xs_train, ys_train, xs_new)´: fit a ´LinearRegression´ to the points (xs_train, ys_train) and return its predictions at ´xs_new´. The x values arrive as plain lists, and scikit-learn wants features as a 2-D array with one row per sample.`,
    signature: { name: "predict_at", params: [{ name: "xs_train", type: "float[]" }, { name: "ys_train", type: "float[]" }, { name: "xs_new", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression


def predict_at(xs_train, ys_train, xs_new):
    pass` },
    tests: [
      { args: [[0, 1, 2, 3], [1, 3, 5, 7], [4, 10]], expected: [9, 21] },
      { args: [[1, 2, 4], [10, 8, 4], [0, 3]], expected: [12, 6] },
      { args: [[0, 10, 20], [0.5, 1.5, 2.5], [5]], expected: [1], hidden: true },
      { args: [[0, 1, 2, 3], [1, 2, 2, 3], [4]], expected: [3.5], hidden: true, note: "points not on one line" },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression


def predict_at(xs_train, ys_train, xs_new):
    X = np.asarray(xs_train, dtype=float).reshape(-1, 1)
    model = LinearRegression().fit(X, ys_train)
    return model.predict(np.asarray(xs_new, dtype=float).reshape(-1, 1))` },
    hints: ["np.asarray(xs).reshape(-1, 1) turns a list of n numbers into an n × 1 column.", "The new x values need the same shape for predict."],
  },

  // ── Regression ────────────────────────────────────────────────────────
  {
    id: "ml-reg-predict",
    conceptId: "ml-linear-regression",
    type: "predict",
    title: "A line through four points",
    difficulty: 1,
    prompt: md`These four points lie exactly on a line. ´LinearRegression´ stores the slopes in ´coef_´ (one per feature) and the intercept in ´intercept_´, and ´score´ returns R². Predict the output.`,
    code: md`
import numpy as np
from sklearn.linear_model import LinearRegression

X = np.array([[0.0], [1.0], [2.0], [3.0]])
y = np.array([1.0, 3.0, 5.0, 7.0])
model = LinearRegression().fit(X, y)
print(round(model.coef_[0], 6), round(model.intercept_, 6))
print(model.predict([[10.0]]))
print(model.score(X, y))`,
    output: md`
2.0 1.0
[21.]
1.0`,
    hints: ["y goes up by 2 for each step in x and is 1 at x = 0.", "At x = 10 the line gives 2 × 10 + 1; predict returns an array.", "A perfect fit explains all the variation: R² = 1."],
  },
  {
    id: "ml-reg-plane",
    conceptId: "ml-linear-regression",
    type: "function",
    title: "Two features",
    difficulty: 2,
    prompt: md`´make_data(seed)´ simulates 50 measurements of a quantity that depends on two inputs, y = 2·x1 − 3·x2 + 5, plus noise. Write ´fit_plane(seed)´ that fits a ´LinearRegression´ to all 50 and returns [coefficient of x1, coefficient of x2, intercept]. They should come out close to 2, −3 and 5, but not exactly.`,
    signature: { name: "fit_plane", params: [{ name: "seed", type: "int" }], returns: "float[]" },
    starter: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression


def make_data(seed):
    """Simulated: y = 2*x1 - 3*x2 + 5 plus noise, at 50 random points."""
    rng = np.random.default_rng(seed)
    X = rng.uniform(0, 1, (50, 2))
    y = 2 * X[:, 0] - 3 * X[:, 1] + 5 + rng.normal(0, 0.1, 50)
    return X, y


def fit_plane(seed):
    X, y = make_data(seed)
    pass` },
    tests: [
      { args: [0], expected: [2.0481337438665603, -2.90600727388718, 4.917891629122483] },
      { args: [1], expected: [2.017625236118835, -2.9889155552552347, 4.978540555092199] },
      { args: [2], expected: [2.0382939596540792, -2.9949206045297534, 4.981761499630677], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression


def make_data(seed):
    """Simulated: y = 2*x1 - 3*x2 + 5 plus noise, at 50 random points."""
    rng = np.random.default_rng(seed)
    X = rng.uniform(0, 1, (50, 2))
    y = 2 * X[:, 0] - 3 * X[:, 1] + 5 + rng.normal(0, 0.1, 50)
    return X, y


def fit_plane(seed):
    X, y = make_data(seed)
    model = LinearRegression().fit(X, y)
    return [model.coef_[0], model.coef_[1], model.intercept_]` },
    hints: ["X already has two columns, so it can go straight into fit.", "model.coef_ holds one coefficient per column; model.intercept_ is the constant."],
  },
  {
    id: "ml-reg-rmse",
    conceptId: "ml-linear-regression",
    type: "function",
    title: "Error in the units of y",
    difficulty: 2,
    prompt: md`Write ´test_rmse(seed)´: split ´make_data(seed)´ with ´train_test_split(X, y, test_size=0.25, random_state=0)´, fit a ´LinearRegression´ to the training part and return the root-mean-square error of its predictions on the test part. The data were simulated with noise of standard deviation 0.5, so expect something near that.`,
    signature: { name: "test_rmse", params: [{ name: "seed", type: "int" }], returns: "float" },
    starter: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split


def make_data(seed):
    """Simulated: y = 1.5x - 4 plus noise with standard deviation 0.5."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(0, 10, 60)
    y = 1.5 * x - 4 + rng.normal(0, 0.5, 60)
    return x.reshape(-1, 1), y


def test_rmse(seed):
    X, y = make_data(seed)
    pass` },
    tests: [
      { args: [0], expected: 0.45727587451337226 },
      { args: [1], expected: 0.3437394716325057 },
      { args: [2], expected: 0.4562974406273352, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split


def make_data(seed):
    """Simulated: y = 1.5x - 4 plus noise with standard deviation 0.5."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(0, 10, 60)
    y = 1.5 * x - 4 + rng.normal(0, 0.5, 60)
    return x.reshape(-1, 1), y


def test_rmse(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
    model = LinearRegression().fit(X_train, y_train)
    return root_mean_squared_error(y_test, model.predict(X_test))` },
    hints: ["Split, fit on the training part, predict the test part.", "root_mean_squared_error(y_test, predictions) is the RMSE; np.sqrt(np.mean((y_test - predictions)**2)) is the same thing."],
    explanation: md`A good model's test RMSE comes out close to the noise in the data, because the noise is the part no model can predict. With only 15 test points it varies from split to split: 0.34 to 0.46 here for noise of 0.5.`,
  },
  {
    id: "ml-reg-fix-curve",
    conceptId: "ml-linear-regression",
    type: "function",
    fix: true,
    title: "Fix: a straight line through a curve",
    difficulty: 2,
    prompt: md`The data from ´make_data´ follow a parabola, and ´curve_r2(seed)´ should return the test R² of a model that can follow it, about 0.98. The starter fits a straight line and gets much less. Fix the model without changing the split.`,
    signature: { name: "curve_r2", params: [{ name: "seed", type: "int" }], returns: "float" },
    starter: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures


def make_data(seed):
    """Simulated: y = 0.5x² - x + 2 plus noise."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(-3, 3, 60)
    y = 0.5 * x**2 - x + 2 + rng.normal(0, 0.3, 60)
    return x.reshape(-1, 1), y


def curve_r2(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
    model = LinearRegression()
    model.fit(X_train, y_train)
    return model.score(X_test, y_test)` },
    tests: [
      { args: [0], expected: 0.9846940358779763 },
      { args: [1], expected: 0.9777525183895123 },
      { args: [2], expected: 0.979972677401021, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures


def make_data(seed):
    """Simulated: y = 0.5x² - x + 2 plus noise."""
    rng = np.random.default_rng(seed)
    x = rng.uniform(-3, 3, 60)
    y = 0.5 * x**2 - x + 2 + rng.normal(0, 0.3, 60)
    return x.reshape(-1, 1), y


def curve_r2(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
    model = make_pipeline(PolynomialFeatures(degree=2), LinearRegression())
    model.fit(X_train, y_train)
    return model.score(X_test, y_test)` },
    hints: ["A straight line can't bend: its residuals would form a U.", "PolynomialFeatures(degree=2) turns the column x into the columns 1, x and x².", "make_pipeline(PolynomialFeatures(degree=2), LinearRegression()) fits and predicts with both steps."],
    explanation: md`The straight line gets a test R² of only 0.39 to 0.69 for these seeds. With the columns 1, x and x², the same least-squares fit can follow the parabola: the model is still "linear", in its coefficients, not in x. Adding an x² column by hand with ´np.hstack([X, X**2])´ gives the same fit.`,
  },
  {
    id: "ml-reg-outlier",
    conceptId: "ml-linear-regression",
    type: "function",
    title: "Find the suspicious reading",
    difficulty: 2,
    prompt: md`A single bad reading can hide in a table but stands out in the residuals. Write ´worst_point(xs, ys)´ that fits a straight line with ´LinearRegression´ and returns the index of the point with the largest absolute residual.`,
    signature: { name: "worst_point", params: [{ name: "xs", type: "float[]" }, { name: "ys", type: "float[]" }], returns: "int" },
    starter: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression


def worst_point(xs, ys):
    pass` },
    tests: [
      { args: [[0, 1, 2, 3, 4, 5], [1, 3, 5, 20, 9, 11]], expected: 3 },
      { args: [[0, 1, 2, 3, 4, 5], [0, 2, 4, 6, 8, 0]], expected: 5 },
      { args: [[1, 2, 3, 4, 5], [2.1, 3.9, 6.2, 8.0, 9.9]], expected: 2, hidden: true, note: "no real outlier: the largest residual is still one point" },
      { args: [[0, 2, 4, 6, 8], [5, 4, -6, 2, 1]], expected: 2, hidden: true },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression


def worst_point(xs, ys):
    X = np.asarray(xs, dtype=float).reshape(-1, 1)
    model = LinearRegression().fit(X, ys)
    residuals = np.asarray(ys, dtype=float) - model.predict(X)
    return int(np.argmax(np.abs(residuals)))` },
    hints: ["Residuals are ys minus the model's predictions at xs.", "np.argmax(np.abs(residuals)) is the index of the largest one."],
    explanation: md`The outlier pulls the line towards itself, which is why every other residual in the first test is negative, but it still has the largest residual. Least squares is sensitive to outliers because it squares the errors; plotting the residuals is the quickest way to spot one.`,
  },
  {
    id: "ml-reg-poly",
    conceptId: "ml-linear-regression",
    type: "function",
    title: "Polynomial predictions",
    difficulty: 2,
    prompt: md`Write ´poly_predict(xs, ys, degree, x_new)´ that fits a polynomial of the given degree to the points with ´make_pipeline(PolynomialFeatures(degree), LinearRegression())´ and returns its prediction at ´x_new´ as a float.`,
    signature: { name: "poly_predict", params: [{ name: "xs", type: "float[]" }, { name: "ys", type: "float[]" }, { name: "degree", type: "int" }, { name: "x_new", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures


def poly_predict(xs, ys, degree, x_new):
    pass` },
    tests: [
      { args: [[0, 1, 2, 3], [0, 1, 4, 9], 2, 4], expected: 16 },
      { args: [[0, 1, 2, 3, 4], [1, 2, 9, 28, 65], 3, 5], expected: 126, note: "y = x³ + 1" },
      { args: [[0, 1, 2], [1, 3, 5], 1, 10], expected: 21 },
      { args: [[-2, -1, 0, 1, 2], [4, 1, 0, 1, 4], 1, 3], expected: 2, hidden: true, note: "a straight line through a parabola is flat" },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures


def poly_predict(xs, ys, degree, x_new):
    model = make_pipeline(PolynomialFeatures(degree), LinearRegression())
    model.fit(np.asarray(xs, dtype=float).reshape(-1, 1), ys)
    return float(model.predict([[x_new]])[0])` },
    hints: ["Reshape xs into a column before fitting.", "predict takes a 2-D input too: [[x_new]].", "predict returns an array; take element 0 and convert it with float."],
  },

  // ── Classification ────────────────────────────────────────────────────
  {
    id: "ml-cls-predict",
    conceptId: "ml-classification",
    type: "predict",
    title: "Reading a confusion matrix",
    difficulty: 2,
    prompt: md`´confusion_matrix´ puts the true classes in rows and the predicted classes in columns, class 0 first. With 1 as the positive class, precision is TP / (TP + FP) and recall is TP / (TP + FN). Predict the output.`,
    code: md`
from sklearn.metrics import accuracy_score, confusion_matrix, precision_score, recall_score

y_true = [0, 0, 0, 0, 1, 1, 1, 0]
y_pred = [0, 0, 1, 0, 1, 0, 1, 0]
print(confusion_matrix(y_true, y_pred))
print(accuracy_score(y_true, y_pred))
print(precision_score(y_true, y_pred), recall_score(y_true, y_pred))`,
    output: md`
[[4 1]
 [1 2]]
0.75
0.6666666666666666 0.6666666666666666`,
    hints: ["Compare the lists position by position: one false positive (true 0, predicted 1) and one false negative.", "6 of the 8 predictions are right.", "TP = 2, FP = 1 and FN = 1, so precision and recall are both 2/3."],
  },
  {
    id: "ml-cls-metrics",
    conceptId: "ml-classification",
    type: "function",
    title: "Four numbers for a classifier",
    difficulty: 1,
    prompt: md`Write ´metrics(y_true, y_pred)´ that returns [accuracy, precision, recall, F1] for binary labels (1 is the positive class), using the functions in ´sklearn.metrics´.`,
    signature: { name: "metrics", params: [{ name: "y_true", type: "int[]" }, { name: "y_pred", type: "int[]" }], returns: "float[]" },
    starter: { python: md`
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score


def metrics(y_true, y_pred):
    pass` },
    tests: [
      { args: [[0, 0, 0, 0, 1, 1, 1, 0], [0, 0, 1, 0, 1, 0, 1, 0]], expected: [0.75, 0.6666666666666666, 0.6666666666666666, 0.6666666666666666] },
      { args: [[1, 1, 1, 1, 0, 0], [1, 1, 0, 0, 0, 1]], expected: [0.5, 0.6666666666666666, 0.5, 0.5714285714285714] },
      { args: [[0, 1, 0, 1, 0, 1], [0, 1, 0, 1, 0, 1]], expected: [1, 1, 1, 1], hidden: true },
      { args: [[1, 0, 1, 0, 0, 0, 0, 0, 0, 1], [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]], expected: [0.7, 0.5, 0.6666666666666666, 0.5714285714285714], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score


def metrics(y_true, y_pred):
    return [
        accuracy_score(y_true, y_pred),
        precision_score(y_true, y_pred),
        recall_score(y_true, y_pred),
        f1_score(y_true, y_pred),
    ]` },
    hints: ["Each function takes (y_true, y_pred) in that order.", "F1 is the harmonic mean of precision and recall: f1_score computes it."],
  },
  {
    id: "ml-cls-threshold",
    conceptId: "ml-classification",
    type: "function",
    title: "Moving the threshold",
    difficulty: 3,
    prompt: md`´make_data(seed)´ simulates two vibration features for 200 bearings, 40 of them faulty (label 1). A ´LogisticRegression´ gives each bearing a probability of being faulty, and ´predict´ flags it when that probability is at least 0.5. Write ´precision_recall_at(threshold)´: split ´make_data(0)´ with ´train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)´, fit the model, flag the test bearings whose probability is at least ´threshold´, and return [precision, recall].`,
    signature: { name: "precision_recall_at", params: [{ name: "threshold", type: "float" }], returns: "float[]" },
    starter: { python: withData(md`
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import train_test_split`, BEARING_DATA, md`
def precision_recall_at(threshold):
    X, y = make_data(0)
    pass`) },
    tests: [
      { args: [0.5], expected: [1, 0.7], note: "the same as predict" },
      { args: [0.3], expected: [0.75, 0.9] },
      { args: [0.2], expected: [0.6666666666666666, 1] },
      { args: [0.7], expected: [1, 0.4], hidden: true },
      { args: [0.9], expected: [1, 0.2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import train_test_split`, BEARING_DATA, md`
def precision_recall_at(threshold):
    X, y = make_data(0)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)
    model = LogisticRegression().fit(X_train, y_train)
    flagged = (model.predict_proba(X_test)[:, 1] >= threshold).astype(int)
    return [precision_score(y_test, flagged), recall_score(y_test, flagged)]`) },
    hints: ["model.predict_proba(X_test) has one column per class; column 1 is the probability of a fault.", "(probabilities >= threshold).astype(int) turns them into 0/1 flags.", "Compare the flags with y_test using precision_score and recall_score."],
    explanation: md`Lowering the threshold catches more faults (recall rises from 0.7 at 0.5 to 1.0 at 0.2) at the price of false alarms (precision falls from 1.0 to 0.67). Which threshold is right depends on what a missed fault costs compared with an unnecessary inspection: a decision about the application, not about the model.`,
  },
  {
    id: "ml-cls-fix-matrix",
    conceptId: "ml-classification",
    type: "function",
    fix: true,
    title: "Fix: the wrong cell",
    difficulty: 2,
    prompt: md`´missed_faults(y_true, y_pred)´ should count the faulty parts (label 1) that a detector passed as healthy (predicted 0). It unpacks the confusion matrix but returns the wrong count. Find out why and fix it.`,
    signature: { name: "missed_faults", params: [{ name: "y_true", type: "int[]" }, { name: "y_pred", type: "int[]" }], returns: "int" },
    starter: { python: md`
from sklearn.metrics import confusion_matrix


def missed_faults(y_true, y_pred):
    tn, fn, fp, tp = confusion_matrix(y_true, y_pred).ravel()
    return int(fn)` },
    tests: [
      { args: [[0, 0, 1, 1, 1], [0, 1, 0, 0, 1]], expected: 2 },
      { args: [[1, 1, 0, 0], [1, 0, 0, 0]], expected: 1 },
      { args: [[0, 1, 0, 1], [1, 1, 1, 1]], expected: 0, hidden: true, note: "no misses, two false alarms" },
      { args: [[1, 0, 1, 1, 0, 1], [0, 0, 0, 1, 1, 1]], expected: 2, hidden: true },
    ],
    solutions: { python: md`
from sklearn.metrics import confusion_matrix


def missed_faults(y_true, y_pred):
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    return int(fn)` },
    hints: ["Print the confusion matrix for the first test and count the misses by hand.", "Rows are the true class and columns the predicted class.", "ravel() reads the matrix row by row."],
    explanation: md`For labels 0 and 1 the confusion matrix is [[TN, FP], [FN, TP]]: true class by row, predicted class by column. ´ravel()´ reads it row by row, so the names must be ´tn, fp, fn, tp´ in that order. The starter's variable called ´fn´ held the false positives.`,
  },
  {
    id: "ml-cls-baseline",
    conceptId: "ml-classification",
    type: "function",
    title: "Beat the lazy baseline",
    difficulty: 2,
    prompt: md`In the bearing data, 80% of parts are healthy, so a "detector" that always answers healthy is 80% accurate. Write ´accuracies(seed)´: split ´make_data(seed)´ with ´train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)´ and return [test accuracy of a ´DummyClassifier(strategy="most_frequent")´, test accuracy of a ´LogisticRegression´], both fitted to the training part.`,
    signature: { name: "accuracies", params: [{ name: "seed", type: "int" }], returns: "float[]" },
    starter: { python: withData(md`
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split`, BEARING_DATA, md`
def accuracies(seed):
    X, y = make_data(seed)
    pass`) },
    tests: [
      { args: [0], expected: [0.8, 0.94] },
      { args: [1], expected: [0.8, 1] },
      { args: [2], expected: [0.8, 0.94], hidden: true },
      { args: [3], expected: [0.8, 0.96], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split`, BEARING_DATA, md`
def accuracies(seed):
    X, y = make_data(seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)
    dummy = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
    model = LogisticRegression().fit(X_train, y_train)
    return [dummy.score(X_test, y_test), model.score(X_test, y_test)]`) },
    hints: ["Both models have the same fit and score methods.", "The dummy ignores the features and always predicts the commonest training label."],
    explanation: md`The dummy's 0.8 is the bar any real model has to clear; its recall on faulty parts is 0. Reporting accuracy without that baseline makes 80% sound good when it means "never finds a fault".`,
  },
  {
    id: "ml-cls-knn",
    conceptId: "ml-classification",
    type: "function",
    title: "Nearest neighbours vote",
    difficulty: 2,
    prompt: md`Write ´knn_predict(k, points)´ that fits a ´KNeighborsClassifier(n_neighbors=k)´ to the eight labelled points in the starter and returns its predicted labels for ´points´. Each prediction is a majority vote of the k nearest training points, so the same point can change class as k grows.`,
    signature: { name: "knn_predict", params: [{ name: "k", type: "int" }, { name: "points", type: "any" }], returns: "int[]" },
    starter: { python: md`
from sklearn.neighbors import KNeighborsClassifier

TRAIN_X = [[1, 1], [1, 2], [2, 1], [2, 3], [6, 5], [7, 7], [6, 6], [5, 6]]
TRAIN_Y = [0, 0, 0, 0, 1, 1, 1, 1]


def knn_predict(k, points):
    pass` },
    tests: [
      { args: [1, [[3.4, 4.4], [1.5, 1.5], [6.5, 6]]], expected: [0, 0, 1] },
      { args: [3, [[3.4, 4.4], [1.5, 1.5], [6.5, 6]]], expected: [1, 0, 1], note: "(3.4, 4.4) changes class" },
      { args: [7, [[3.4, 4.4]]], expected: [0], hidden: true },
      { args: [5, [[3.4, 4.4]]], expected: [1], hidden: true },
    ],
    solutions: { python: md`
from sklearn.neighbors import KNeighborsClassifier

TRAIN_X = [[1, 1], [1, 2], [2, 1], [2, 3], [6, 5], [7, 7], [6, 6], [5, 6]]
TRAIN_Y = [0, 0, 0, 0, 1, 1, 1, 1]


def knn_predict(k, points):
    model = KNeighborsClassifier(n_neighbors=k).fit(TRAIN_X, TRAIN_Y)
    return model.predict(points)` },
    hints: ["fit takes lists as well as arrays.", "model.predict(points) returns one label per point."],
    explanation: md`The point (3.4, 4.4) is nearest to (2, 3), a class-0 point, but its next three neighbours are all class 1, and with k = 7 the four class-0 points outvote the three class-1 ones. Small k follows individual points (and their noise); large k smooths the boundary. Choosing k is the subject of the next lesson.`,
  },

  // ── Overfitting and cross-validation ──────────────────────────────────
  {
    id: "ml-cv-predict",
    conceptId: "ml-cross-validation",
    type: "predict",
    title: "K folds",
    difficulty: 2,
    prompt: md`´KFold´ divides the rows into ´n_splits´ consecutive folds (without shuffling, unless asked) and uses each fold once as the test part, training on the rest. When the rows don't divide evenly, the first folds get one extra row. Predict the output.`,
    code: md`
import numpy as np
from sklearn.model_selection import KFold

X = np.arange(10).reshape(-1, 1)
for train, test in KFold(n_splits=3).split(X):
    print(len(train), test.tolist())`,
    output: md`
6 [0, 1, 2, 3]
7 [4, 5, 6]
7 [7, 8, 9]`,
    hints: ["10 rows in 3 folds: sizes 4, 3 and 3.", "Without shuffling the folds are consecutive rows.", "Each training part is everything outside its test fold."],
  },
  {
    id: "ml-cv-folds",
    conceptId: "ml-cross-validation",
    type: "function",
    title: "Fold sizes",
    difficulty: 1,
    prompt: md`Write ´fold_sizes(n, k)´ that splits n samples with ´KFold(n_splits=k)´ and returns the size of each test fold, in order.`,
    signature: { name: "fold_sizes", params: [{ name: "n", type: "int" }, { name: "k", type: "int" }], returns: "int[]" },
    starter: { python: md`
import numpy as np
from sklearn.model_selection import KFold


def fold_sizes(n, k):
    pass` },
    tests: [
      { args: [10, 3], expected: [4, 3, 3] },
      { args: [12, 4], expected: [3, 3, 3, 3] },
      { args: [7, 2], expected: [4, 3] },
      { args: [11, 4], expected: [3, 3, 3, 2], hidden: true },
      { args: [5, 5], expected: [1, 1, 1, 1, 1], hidden: true, note: "leave-one-out" },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.model_selection import KFold


def fold_sizes(n, k):
    return [len(test) for _, test in KFold(n_splits=k).split(np.zeros((n, 1)))]` },
    hints: ["split needs an array with n rows; np.zeros((n, 1)) will do.", "It yields (train_indices, test_indices) pairs."],
  },
  {
    id: "ml-cv-rmse",
    conceptId: "ml-cross-validation",
    type: "function",
    title: "Cross-validated error",
    difficulty: 2,
    prompt: md`´make_data(seed)´ simulates 40 noisy samples of sin(2x). Write ´cv_rmse(degree)´ that scores a polynomial model of the given degree, ´make_pipeline(PolynomialFeatures(degree), LinearRegression())´, on ´make_data(0)´ by 5-fold cross-validation with ´KFold(5, shuffle=True, random_state=0)´ and ´scoring="neg_root_mean_squared_error"´, and returns the mean RMSE across the folds as a positive number.`,
    signature: { name: "cv_rmse", params: [{ name: "degree", type: "int" }], returns: "float" },
    starter: { python: withData(md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures`, WAVE_DATA, md`
def cv_rmse(degree):
    X, y = make_data(0)
    pass`) },
    tests: [
      { args: [1], expected: 0.522488264483876 },
      { args: [3], expected: 0.2255153841613587 },
      { args: [6], expected: 0.25869476775032274 },
      { args: [10], expected: 0.25156233062071187, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures`, WAVE_DATA, md`
def cv_rmse(degree):
    X, y = make_data(0)
    model = make_pipeline(PolynomialFeatures(degree), LinearRegression())
    cv = KFold(5, shuffle=True, random_state=0)
    scores = cross_val_score(model, X, y, cv=cv, scoring="neg_root_mean_squared_error")
    return -scores.mean()`) },
    hints: ["cross_val_score(model, X, y, cv=cv, scoring=...) returns one score per fold.", "The scores are negative RMSEs; negate their mean."],
  },
  {
    id: "ml-cv-fix-k",
    conceptId: "ml-cross-validation",
    type: "function",
    fix: true,
    title: "Fix: k = 1 every time",
    difficulty: 3,
    prompt: md`´choose_k(seed)´ should pick the number of neighbours for a k-nearest-neighbour classifier from ´KS´ by its mean 5-fold cross-validated accuracy, using ´StratifiedKFold(5, shuffle=True, random_state=0)´. The starter returns 1 for every dataset. Find out why and fix it.`,
    signature: { name: "choose_k", params: [{ name: "seed", type: "int" }], returns: "int" },
    starter: { python: md`
import numpy as np
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.neighbors import KNeighborsClassifier

KS = [1, 3, 5, 7, 9, 11, 15, 21]


def make_data(seed):
    """Simulated: two overlapping classes of 60 points each."""
    rng = np.random.default_rng(seed)
    a = rng.normal([0.0, 0.0], 1.0, (60, 2))
    b = rng.normal([1.5, 1.0], 1.0, (60, 2))
    return np.vstack([a, b]), np.array([0] * 60 + [1] * 60)


def choose_k(seed):
    X, y = make_data(seed)
    scores = []
    for k in KS:
        model = KNeighborsClassifier(n_neighbors=k).fit(X, y)
        scores.append(model.score(X, y))
    return KS[int(np.argmax(scores))]` },
    tests: [
      { args: [1], expected: 15 },
      { args: [2], expected: 15 },
      { args: [3], expected: 5 },
      { args: [4], expected: 11, hidden: true },
      { args: [5], expected: 5, hidden: true },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.neighbors import KNeighborsClassifier

KS = [1, 3, 5, 7, 9, 11, 15, 21]


def make_data(seed):
    """Simulated: two overlapping classes of 60 points each."""
    rng = np.random.default_rng(seed)
    a = rng.normal([0.0, 0.0], 1.0, (60, 2))
    b = rng.normal([1.5, 1.0], 1.0, (60, 2))
    return np.vstack([a, b]), np.array([0] * 60 + [1] * 60)


def choose_k(seed):
    X, y = make_data(seed)
    cv = StratifiedKFold(5, shuffle=True, random_state=0)
    scores = []
    for k in KS:
        model = KNeighborsClassifier(n_neighbors=k)
        scores.append(cross_val_score(model, X, y, cv=cv).mean())
    return KS[int(np.argmax(scores))]` },
    hints: ["What is the training accuracy of a 1-nearest-neighbour classifier?", "Each training point is its own nearest neighbour, so k = 1 is always 100% right on the training data.", "Score each k with cross_val_score(model, X, y, cv=cv).mean() instead."],
    explanation: md`Scored on its own training data, a 1-nearest-neighbour classifier finds every point as its own neighbour and is always 100% right, so choosing by training accuracy always picks k = 1, the model most prone to overfitting. Cross-validation scores each k on folds it was not fitted to; for these overlapping classes the best k is between 5 and 15, depending on the data.`,
  },
  {
    id: "ml-cv-gap",
    conceptId: "ml-cross-validation",
    type: "function",
    title: "The overfitting gap",
    difficulty: 2,
    prompt: md`Write ´overfit_gap(depth)´: fit a ´DecisionTreeRegressor(max_depth=depth, random_state=0)´ to the training part of ´make_data(0)´, split with ´train_test_split(X, y, test_size=0.3, random_state=0)´, and return [R² on the training part, R² on the test part]. ´depth´ may be None, meaning no limit.`,
    signature: { name: "overfit_gap", params: [{ name: "depth", type: "any" }], returns: "float[]" },
    starter: { python: withData(md`
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor`, WAVE_DATA, md`
def overfit_gap(depth):
    X, y = make_data(0)
    pass`) },
    tests: [
      { args: [1], expected: [0.7429257355819843, 0.7078391513451512] },
      { args: [4], expected: [0.9694242813294702, 0.8167033619326383] },
      { args: [null], expected: [1, 0.7771723674876432], note: "no depth limit" },
      { args: [2], expected: [0.8416007601608357, 0.7137811291803647], hidden: true },
      { args: [8], expected: [0.9999067294779221, 0.7842999233325489], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor`, WAVE_DATA, md`
def overfit_gap(depth):
    X, y = make_data(0)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0)
    model = DecisionTreeRegressor(max_depth=depth, random_state=0).fit(X_train, y_train)
    return [model.score(X_train, y_train), model.score(X_test, y_test)]`) },
    hints: ["Split, fit with max_depth=depth, then score on both parts.", "Return [model.score(X_train, y_train), model.score(X_test, y_test)]."],
    explanation: md`The training R² climbs to 1 as the tree deepens, but the test R² peaks at depth 4 (0.82) and falls back to 0.78 with no limit: beyond that depth the tree is fitting noise. A growing gap between training and test scores is the signature of overfitting.`,
  },
  {
    id: "ml-cv-degree",
    conceptId: "ml-cross-validation",
    type: "function",
    title: "Choose a degree by cross-validation",
    difficulty: 3,
    prompt: md`Write ´best_degree(seed)´ that returns the polynomial degree from 1 to 10 with the lowest mean cross-validated RMSE on ´make_data(seed)´, using ´KFold(5, shuffle=True, random_state=0)´ and ´scoring="neg_root_mean_squared_error"´. Mind the sign: scikit-learn scores are "higher is better", so errors come back negative.`,
    signature: { name: "best_degree", params: [{ name: "seed", type: "int" }], returns: "int" },
    starter: { python: withData(md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures`, WAVE_DATA, md`
def best_degree(seed):
    X, y = make_data(seed)
    pass`) },
    tests: [
      { args: [0], expected: 3 },
      { args: [2], expected: 4 },
      { args: [3], expected: 5, hidden: true },
      { args: [1], expected: 5, hidden: true },
    ],
    solutions: { python: withData(md`
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures`, WAVE_DATA, md`
def best_degree(seed):
    X, y = make_data(seed)
    cv = KFold(5, shuffle=True, random_state=0)
    errors = {}
    for degree in range(1, 11):
        model = make_pipeline(PolynomialFeatures(degree), LinearRegression())
        scores = cross_val_score(model, X, y, cv=cv, scoring="neg_root_mean_squared_error")
        errors[degree] = -scores.mean()
    return min(errors, key=errors.get)`) },
    hints: ["Loop over range(1, 11) and compute the mean cross-validated score for each degree.", "The best degree has the highest (least negative) score, or the lowest RMSE after negating."],
  },

  // ── Clustering ────────────────────────────────────────────────────────
  {
    id: "ml-km-predict",
    conceptId: "ml-clustering",
    type: "predict",
    title: "Two obvious groups",
    difficulty: 2,
    prompt: md`´KMeans´ with two clusters, on two obvious groups of three points. ´labels_´ holds each point's cluster number (which group gets 0 is arbitrary), ´cluster_centers_´ the centres, and ´inertia_´ the sum of squared distances from each point to its centre. Predict the output.`,
    code: md`
import numpy as np
from sklearn.cluster import KMeans

X = np.array([[0, 0], [0, 1], [1, 0], [10, 10], [10, 11], [11, 10]], dtype=float)
km = KMeans(n_clusters=2, n_init=10, random_state=0).fit(X)
print(km.labels_[0] == km.labels_[1] == km.labels_[2], km.labels_[0] != km.labels_[3])
print(sorted(km.cluster_centers_.round(2).tolist()))
print(round(km.inertia_, 2))`,
    output: md`
True True
[[0.33, 0.33], [10.33, 10.33]]
2.67`,
    hints: ["The first three points form one cluster and the last three the other.", "Each centre is the mean of its three points: (1/3, 1/3) and (31/3, 31/3).", "In each cluster the squared distances to the centre are 2/9, 5/9 and 5/9, which sum to 4/3."],
  },
  {
    id: "ml-km-centres",
    conceptId: "ml-clustering",
    type: "function",
    title: "Find the centres",
    difficulty: 1,
    prompt: md`´make_data(seed)´ simulates 150 points in three groups. Write ´centres(seed)´ that runs ´KMeans(n_clusters=3, n_init=10, random_state=0)´ on them and returns the three cluster centres as [x, y] lists, sorted by x (´sorted´ on a list of [x, y] lists does that).`,
    signature: { name: "centres", params: [{ name: "seed", type: "int" }], returns: "any" },
    starter: { python: withData(md`
import numpy as np
from sklearn.cluster import KMeans`, BLOB_DATA, md`
def centres(seed):
    X = make_data(seed)
    pass`) },
    tests: [
      { args: [0], expected: [[-0.010670282532576625, 0.14042499211772164], [1.7192184492912155, 6.060018280857722], [4.897400058180009, 1.021687279146656]] },
      { args: [1], expected: [[-0.013551488150422841, -0.10422790588629294], [1.7549944325909232, 5.987427761822953], [4.895013579349069, 0.9870459222247989]] },
      { args: [2], expected: [[0.09729125358454915, -0.1107622929401435], [1.8963887379591438, 5.871660061604855], [5.013773902799857, 0.9748188373649616]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.cluster import KMeans`, BLOB_DATA, md`
def centres(seed):
    X = make_data(seed)
    km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)
    return sorted(km.cluster_centers_.tolist())`) },
    hints: ["km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)", "km.cluster_centers_ is a 3 × 2 array; .tolist() makes it a list of lists you can sort."],
  },
  {
    id: "ml-km-elbow",
    conceptId: "ml-clustering",
    type: "function",
    title: "Inertia against k",
    difficulty: 2,
    prompt: md`Write ´inertias(seed)´ that returns the inertia of ´KMeans(n_clusters=k, n_init=10, random_state=0)´ on ´make_data(seed)´ for k = 1 to 6, as a list. Inertia always falls as k grows; look for the k after which it stops falling steeply.`,
    signature: { name: "inertias", params: [{ name: "seed", type: "int" }], returns: "float[]" },
    starter: { python: withData(md`
import numpy as np
from sklearn.cluster import KMeans`, BLOB_DATA, md`
def inertias(seed):
    X = make_data(seed)
    pass`) },
    tests: [
      { args: [0], expected: [1833.2447209362977, 815.1309124945083, 193.4864702964579, 164.7578404140688, 140.62746194275041, 118.9869408653403] },
      { args: [1], expected: [1834.0637608201446, 793.1118035435185, 160.98956379860536, 133.33516817837753, 113.81789169326987, 97.80585005428763], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: withData(md`
import numpy as np
from sklearn.cluster import KMeans`, BLOB_DATA, md`
def inertias(seed):
    X = make_data(seed)
    return [KMeans(n_clusters=k, n_init=10, random_state=0).fit(X).inertia_ for k in range(1, 7)]`) },
    hints: ["Loop k over range(1, 7).", "After fit, km.inertia_ is the total squared distance to the nearest centre."],
    explanation: md`For seed 0 the inertia drops from 1833 to 815 to 193 over k = 1 to 3, then only to 165, 141 and 119: the "elbow" at k = 3 matches the three groups the data were simulated with. With more clusters every point is nearer a centre, so inertia alone can never choose k; the bend is the signal.`,
  },
  {
    id: "ml-km-fix-scale",
    conceptId: "ml-clustering",
    type: "function",
    fix: true,
    title: "Fix: grams against metres",
    difficulty: 2,
    prompt: md`´make_data(seed)´ simulates 100 machined parts: their mass in grams (anywhere from 1000 to 5000) and their length in metres (30 parts of about 0.10 m and 70 of about 0.20 m). ´cluster_sizes(seed)´ should find the two length groups and return the sizes of its two clusters, smallest first, but the starter's clusters come out close to half and half. Find out why and fix it.`,
    signature: { name: "cluster_sizes", params: [{ name: "seed", type: "int" }], returns: "int[]" },
    starter: { python: md`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler


def make_data(seed):
    """Simulated: mass in grams (uniform) and length in metres (two groups)."""
    rng = np.random.default_rng(seed)
    mass = rng.uniform(1000, 5000, 100)
    length = np.where(np.arange(100) < 30, 0.10, 0.20) + rng.normal(0, 0.01, 100)
    return np.column_stack([mass, length])


def cluster_sizes(seed):
    X = make_data(seed)
    labels = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)
    return sorted(np.bincount(labels).tolist())` },
    tests: [
      { args: [0], expected: [30, 70] },
      { args: [1], expected: [30, 70] },
      { args: [2], expected: [30, 70], hidden: true },
      { args: [3], expected: [30, 70], hidden: true },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler


def make_data(seed):
    """Simulated: mass in grams (uniform) and length in metres (two groups)."""
    rng = np.random.default_rng(seed)
    mass = rng.uniform(1000, 5000, 100)
    length = np.where(np.arange(100) < 30, 0.10, 0.20) + rng.normal(0, 0.01, 100)
    return np.column_stack([mass, length])


def cluster_sizes(seed):
    X = StandardScaler().fit_transform(make_data(seed))
    labels = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)
    return sorted(np.bincount(labels).tolist())` },
    hints: ["k-means measures straight-line distance. How big is a typical difference in mass compared with one in length?", "Masses differ by thousands, lengths by a tenth, so the clusters are decided by mass alone.", "StandardScaler().fit_transform(X) gives every column mean 0 and standard deviation 1."],
    explanation: md`k-means uses plain Euclidean distance, so a feature measured in thousands swamps one measured in tenths: the starter split the parts by mass, which has nothing to do with the groups. After ´StandardScaler´ both features have standard deviation 1, and the gap between the two lengths becomes the clearest structure in the data. Scale features before any distance-based method, k-nearest neighbours included.`,
  },
  {
    id: "ml-km-silhouette",
    conceptId: "ml-clustering",
    type: "function",
    title: "Choose k by silhouette",
    difficulty: 3,
    prompt: md`The silhouette score, from −1 to 1, measures how much closer points are to their own cluster than to the next one; higher is better. Write ´best_k(n_groups, seed)´ that clusters ´make_data(n_groups, seed)´ with ´KMeans(n_clusters=k, n_init=10, random_state=0)´ for k = 2 to 7 and returns the k with the highest ´silhouette_score´.`,
    signature: { name: "best_k", params: [{ name: "n_groups", type: "int" }, { name: "seed", type: "int" }], returns: "int" },
    starter: { python: md`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score


def make_data(n_groups, seed):
    """Simulated: n_groups groups of 40 points, spaced around a circle of radius 6."""
    rng = np.random.default_rng(seed)
    angles = 2 * np.pi * np.arange(n_groups) / n_groups
    centres = 6 * np.column_stack([np.cos(angles), np.sin(angles)])
    return np.vstack([c + rng.normal(0, 0.8, (40, 2)) for c in centres])


def best_k(n_groups, seed):
    X = make_data(n_groups, seed)
    pass` },
    tests: [
      { args: [3, 0], expected: 3 },
      { args: [4, 1], expected: 4 },
      { args: [5, 2], expected: 5 },
      { args: [2, 3], expected: 2, hidden: true },
      { args: [6, 4], expected: 6, hidden: true },
    ],
    solutions: { python: md`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score


def make_data(n_groups, seed):
    """Simulated: n_groups groups of 40 points, spaced around a circle of radius 6."""
    rng = np.random.default_rng(seed)
    angles = 2 * np.pi * np.arange(n_groups) / n_groups
    centres = 6 * np.column_stack([np.cos(angles), np.sin(angles)])
    return np.vstack([c + rng.normal(0, 0.8, (40, 2)) for c in centres])


def best_k(n_groups, seed):
    X = make_data(n_groups, seed)
    scores = {}
    for k in range(2, 8):
        labels = KMeans(n_clusters=k, n_init=10, random_state=0).fit_predict(X)
        scores[k] = silhouette_score(X, labels)
    return max(scores, key=scores.get)` },
    hints: ["fit_predict(X) fits and returns the labels in one call.", "silhouette_score(X, labels) gives one number per clustering.", "Keep the k with the highest score."],
  },
  {
    id: "ml-km-assign",
    conceptId: "ml-clustering",
    type: "function",
    title: "Nearest centre, by hand",
    difficulty: 2,
    prompt: md`After fitting, k-means labels each point with its nearest centre. Write ´assign(centres, points)´ using NumPy alone that returns, for each point, the index of the nearest centre. Broadcasting the differences into an array of shape (points, centres, 2) is one way.`,
    signature: { name: "assign", params: [{ name: "centres", type: "any" }, { name: "points", type: "any" }], returns: "int[]" },
    starter: { python: md`
import numpy as np


def assign(centres, points):
    c = np.asarray(centres, dtype=float)
    p = np.asarray(points, dtype=float)
    pass` },
    tests: [
      { args: [[[0, 0], [10, 0]], [[1, 1], [9, 2], [4, 0], [6, -3]]], expected: [0, 1, 0, 1] },
      { args: [[[0, 0], [5, 5], [0, 5]], [[1, 4], [4, 4], [1, 1], [2, 6]]], expected: [2, 1, 0, 2] },
      { args: [[[2, 2]], [[0, 0], [5, 5]]], expected: [0, 0], hidden: true, note: "a single centre" },
    ],
    solutions: { python: md`
import numpy as np


def assign(centres, points):
    c = np.asarray(centres, dtype=float)
    p = np.asarray(points, dtype=float)
    d2 = ((p[:, None, :] - c[None, :, :]) ** 2).sum(axis=2)
    return d2.argmin(axis=1)` },
    hints: ["p[:, None, :] - c[None, :, :] has shape (points, centres, 2).", "Square, sum over the last axis to get squared distances, then argmin over the centres (axis=1)."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "ml-train-test",
    language: "python",
    minutes: 40,
    objective: "Arrange data as a feature matrix and a target vector, fit and predict with a scikit-learn model, and judge it on a held-out test set made with train_test_split, stratified when a class is rare.",
    stages: [
      {
        kind: "read",
        title: "Features, targets, fit and predict",
        body: md`
Every scikit-learn model is used the same way: create it with its settings, ´fit(X, y)´ to learn from examples, then ´predict(X_new)´. ´X´ is a 2-D array with one row per sample and one column per **feature** (input); ´y´ is a 1-D array of **targets**, the values to predict.

´´´python
import numpy as np
from sklearn.linear_model import LinearRegression

# Simulated calibration: sensor output (mV) against temperature (°C), with noise
rng = np.random.default_rng(1)
x = rng.uniform(0, 10, 30)
y = 0.8 * x + 4 + rng.normal(0, 0.5, 30)
X = x.reshape(-1, 1)                    # 30 samples × 1 feature
print(X.shape, y.shape)

model = LinearRegression()
model.fit(X, y)
print(model.coef_, model.intercept_)
print(model.predict([[2.0], [7.5]]))    # new inputs, also 2-D
print(model.score(X, y))                # R² on the data it was fitted to
´´´

A single feature still has to be a column, which is what ´reshape(-1, 1)´ does. ´score´ returns R² for regression models and accuracy for classifiers. The first import downloads scikit-learn once, together with SciPy, which it needs: about 20 MB.`,
        question: { type: "choice", prompt: "What shape must X have for 30 samples of one feature?", options: ["(30, 1)", "(30,)", "(1, 30)", "Any shape: scikit-learn reshapes it"], explanation: "One row per sample and one column per feature; x.reshape(-1, 1) turns 30 values into a 30 × 1 column." },
      },
      {
        kind: "read",
        title: "Hold data back",
        body: md`
A model's score on the data it was fitted to says little about how it will do on new data. ´train_test_split´ holds part of the data back for testing:

´´´python
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

rng = np.random.default_rng(1)
x = rng.uniform(0, 10, 40)
y = 0.8 * x + 4 + rng.normal(0, 1.5, 40)
X_train, X_test, y_train, y_test = train_test_split(x.reshape(-1, 1), y, test_size=0.25, random_state=0)
print(len(X_train), len(X_test))

for model in [LinearRegression(), DecisionTreeRegressor(random_state=0)]:
    model.fit(X_train, y_train)
    train_r2, test_r2 = model.score(X_train, y_train), model.score(X_test, y_test)
    print(f"{type(model).__name__:22} train R² {train_r2:.3f}   test R² {test_r2:.3f}")
´´´

The decision tree memorises its training data and scores a perfect 1 on it, yet on the test data it does worse than the straight line. Only the test score measures prediction. ´random_state´ fixes the shuffle so that the split, and every number after it, can be repeated.

For classification with a rare class, a random split can leave the test set with too few examples of it. ´stratify=y´ keeps the class proportions the same in both parts:

´´´python
import numpy as np
from sklearn.model_selection import train_test_split

y = np.array([0] * 90 + [1] * 10)       # 10 faulty parts in 100
X = np.arange(100).reshape(-1, 1)
for strat in [None, y]:
    _, _, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=3, stratify=strat)
    print("stratified" if strat is not None else "random    ", y_train.sum(), y_test.sum())
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "ml-tt-predict" },
      { kind: "exercise", title: "Split sizes", exerciseId: "ml-tt-sizes" },
      { kind: "exercise", title: "Test score", exerciseId: "ml-tt-score" },
      { kind: "exercise", title: "Debugging", exerciseId: "ml-tt-fix-score" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you fit and use a scikit-learn model, and why must it be judged on data it wasn't fitted to?`,
        keyIdeas: ["X is 2-D (samples × features) and y is 1-D; fit(X, y), then predict(X_new)", "A training score rewards memorising: an unlimited decision tree scores R² = 1 on its own data", "train_test_split holds data back (test size rounded up); random_state makes it repeatable; stratify=y keeps class proportions"],
        modelAnswer: md`You create a model, call ´fit(X, y)´ with X as a 2-D array of samples by features and y as the targets, then ´predict´ on new rows. A flexible model can memorise its training data (an unlimited decision tree scores R² = 1 on it), so the training score says nothing about prediction. ´train_test_split´ holds part of the data back for testing; ´random_state´ makes the split repeatable, and ´stratify=y´ keeps a rare class equally represented in both parts.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["ml-tt-stratify", "ml-tt-reshape"], pass: 1 },
    ],
  },
  {
    conceptId: "ml-linear-regression",
    language: "python",
    minutes: 40,
    objective: "Fit linear models with one or more features, read their coefficients, measure errors with MAE, RMSE and R², look for patterns in the residuals, and fit curves with PolynomialFeatures.",
    stages: [
      {
        kind: "read",
        title: "Coefficients, residuals and error measures",
        body: md`
´LinearRegression´ fits y ≈ b + a1·x1 + a2·x2 + ... by least squares, with any number of feature columns:

´´´python
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error

# Simulated tensile test in the elastic range: stress (MPa) = E × strain, E = 200 GPa, plus noise
rng = np.random.default_rng(3)
strain = np.linspace(0, 0.002, 15)
stress = 200e3 * strain + rng.normal(0, 8, 15)
model = LinearRegression().fit(strain.reshape(-1, 1), stress)
print(f"E = {model.coef_[0] / 1e3:.0f} GPa, intercept {model.intercept_:.1f} MPa")

pred = model.predict(strain.reshape(-1, 1))
residuals = stress - pred
print(np.round(residuals, 1))
print(f"MAE {mean_absolute_error(stress, pred):.1f} MPa, RMSE {root_mean_squared_error(stress, pred):.1f} MPa, R² {r2_score(stress, pred):.4f}")
´´´

The slope recovers the modulus used to simulate the data, to within the noise. **Residuals**, the measured values minus the predictions, are what the model misses: they should look like noise around zero. MAE and RMSE are in the units of y, so they say how far off a typical prediction is; RMSE weights large errors more. R² is the fraction of the variation in y that the model explains, 1 for a perfect fit. As with any score, compute them on test data when the question is how well the model predicts.`,
        question: { type: "choice", prompt: "A stress model's RMSE on test data is 8 MPa. What does that tell you?", options: ["A typical prediction is off by about 8 MPa", "8% of the predictions are wrong", "The slope is 8 MPa", "R² is 0.8"], explanation: "RMSE is the root of the mean squared error, in the units of the target." },
      },
      {
        kind: "read",
        title: "When a straight line isn't enough",
        body: md`
A pattern in the residuals means the model is missing something. Here a straight line is fitted to data that curve:

´´´python
import numpy as np
import matplotlib.pyplot as plt
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures

rng = np.random.default_rng(4)
x = np.sort(rng.uniform(-3, 3, 50))
y = 0.5 * x**2 - x + 2 + rng.normal(0, 0.3, 50)     # simulated
X = x.reshape(-1, 1)
line = LinearRegression().fit(X, y)
quad = make_pipeline(PolynomialFeatures(degree=2), LinearRegression()).fit(X, y)
print(PolynomialFeatures(degree=2).fit_transform([[3.0]]))
print(quad[-1].coef_.round(3), quad[-1].intercept_.round(3))

fig, axes = plt.subplots(1, 2, figsize=(8, 3), sharey=True)
for ax, model, name in [(axes[0], line, "straight line"), (axes[1], quad, "degree 2")]:
    ax.scatter(x, y - model.predict(X), s=12)
    ax.axhline(0, color="gray", lw=0.8)
    ax.set_title(f"Residuals: {name}")
    ax.set_xlabel("x")
axes[0].set_ylabel("y − prediction")
plt.tight_layout()
plt.show()
´´´

The straight line's residuals form a U; the quadratic's scatter evenly about zero. ´PolynomialFeatures(degree=2)´ turns the column x into the columns 1, x and x², and an ordinary linear regression on those columns fits a parabola: "linear" refers to the coefficients, not to the shape of the curve. ´make_pipeline´ chains the steps, so ´fit´ and ´predict´ apply both, and ´quad[-1]´ is the regression at the end of the chain.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "ml-reg-predict" },
      { kind: "exercise", title: "Two features", exerciseId: "ml-reg-plane" },
      { kind: "exercise", title: "Test error", exerciseId: "ml-reg-rmse" },
      { kind: "exercise", title: "Debugging", exerciseId: "ml-reg-fix-curve" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you fit a regression model in scikit-learn and judge it, and what do residuals tell you?`,
        keyIdeas: ["LinearRegression fits coefficients (coef_) and an intercept (intercept_) by least squares", "MAE and RMSE are in the units of y; R² is the fraction of variation explained; measure them on test data", "Residuals should look like noise; a pattern such as a U means a missing term, which PolynomialFeatures can add"],
        modelAnswer: md`´LinearRegression().fit(X, y)´ finds one coefficient per feature (´coef_´) and an intercept by least squares. Its errors are measured with MAE or RMSE, in the units of y, and R², the fraction of the variation explained, on test data when the question is prediction. Residuals, measured minus predicted, should scatter around zero like noise; a pattern means the model is missing something, and ´PolynomialFeatures´ in a pipeline adds powers of x so that a linear model can fit a curve.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["ml-reg-outlier", "ml-reg-poly"], pass: 1 },
    ],
  },
  {
    conceptId: "ml-classification",
    language: "python",
    minutes: 45,
    objective: "Train classifiers with LogisticRegression and KNeighborsClassifier, read the confusion matrix, compute precision, recall and F1, compare against a baseline, and move the decision threshold.",
    stages: [
      {
        kind: "read",
        title: "Classifiers and probabilities",
        body: md`
A classifier predicts a label instead of a number. ´LogisticRegression´, despite its name, is a classifier: it models the probability of class 1 and predicts 1 when that probability is at least 0.5.

´´´python
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

# Simulated vibration features (RMS level, peak ratio) for 200 bearings, the last 40 faulty
rng = np.random.default_rng(7)
healthy = rng.normal([1.0, 1.0], 0.6, (160, 2))
faulty = rng.normal([2.2, 2.0], 0.6, (40, 2))
X = np.vstack([healthy, faulty])
y = np.array([0] * 160 + [1] * 40)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)

clf = LogisticRegression().fit(X_train, y_train)
print(clf.predict(X_test[:6]))
print(y_test[:6])
print(clf.predict_proba(X_test[:6]).round(3))     # columns: P(class 0), P(class 1)
print(clf.score(X_test, y_test))                  # accuracy
´´´

´predict_proba´ gives one column per class. Comparing its second column with a threshold of your choice, instead of calling ´predict´, trades missed faults against false alarms. ´KNeighborsClassifier´ works differently, by a vote among the k nearest training points, but is used in exactly the same way.`,
      },
      {
        kind: "read",
        title: "Accuracy isn't enough",
        body: md`
When one class is rare, accuracy hides what matters. The **confusion matrix** counts each kind of right and wrong answer, with true classes in rows and predictions in columns:

´´´python
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(7)
X = np.vstack([rng.normal([1.0, 1.0], 0.6, (160, 2)), rng.normal([2.2, 2.0], 0.6, (40, 2))])
y = np.array([0] * 160 + [1] * 40)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)

dummy = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
print("always 'healthy':", dummy.score(X_test, y_test))

pred = LogisticRegression().fit(X_train, y_train).predict(X_test)
print(confusion_matrix(y_test, pred))
print(classification_report(y_test, pred, digits=3))
´´´

A detector that always says "healthy" is 80% accurate here and finds no faults at all, so it is the baseline to beat. For the positive class (faulty), **precision** is the share of flagged parts that really are faulty, TP / (TP + FP), and **recall** the share of faulty parts that get flagged, TP / (TP + FN). **F1** combines the two as their harmonic mean. ´classification_report´ lists all three for each class.`,
        question: { type: "choice", prompt: "On data where 95% of parts are healthy, a detector is 95% accurate. What should you check next?", options: ["Its recall on faulty parts, and the accuracy of always answering healthy", "Nothing: 95% is excellent", "Its accuracy on the training data", "How many features it uses"], explanation: "Always answering 'healthy' is also 95% accurate; recall shows whether it finds any faults." },
      },
      { kind: "predict", title: "Predict", exerciseId: "ml-cls-predict" },
      { kind: "exercise", title: "Metrics", exerciseId: "ml-cls-metrics" },
      { kind: "exercise", title: "Threshold", exerciseId: "ml-cls-threshold" },
      { kind: "exercise", title: "Debugging", exerciseId: "ml-cls-fix-matrix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Why is accuracy not enough to judge a classifier, and what do precision, recall and the decision threshold tell you?`,
        keyIdeas: ["With a rare class, always predicting the common class gives high accuracy; DummyClassifier is the baseline to beat", "The confusion matrix has true classes in rows and predictions in columns: [[TN, FP], [FN, TP]]", "Precision = TP/(TP + FP), recall = TP/(TP + FN); lowering the threshold on predict_proba raises recall and lowers precision"],
        modelAnswer: md`When one class is rare, a model that always predicts the common class scores a high accuracy while finding nothing, so compare against a ´DummyClassifier´ and look at the confusion matrix, [[TN, FP], [FN, TP]] for labels 0 and 1. Precision is the share of positive predictions that are right and recall the share of actual positives that are found; F1 combines them. ´predict´ uses a threshold of 0.5 on ´predict_proba´, and choosing a lower threshold catches more positives at the cost of more false alarms.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["ml-cls-baseline", "ml-cls-knn"], pass: 1 },
    ],
  },
  {
    conceptId: "ml-cross-validation",
    language: "python",
    minutes: 45,
    objective: "Recognise overfitting by comparing training and test error, estimate performance with k-fold cross-validation, and choose model settings such as a polynomial degree or the number of neighbours by cross-validated score.",
    stages: [
      {
        kind: "read",
        title: "Training error always improves",
        body: md`
A more flexible model always fits its training data at least as well, so training error can't tell you when to stop. Polynomials of rising degree, fitted to noisy samples of sin(2x):

´´´python
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures

rng = np.random.default_rng(5)
x = rng.uniform(0, 3, 30)
y = np.sin(2 * x) + rng.normal(0, 0.2, 30)       # simulated, noise 0.2
X_train, X_test, y_train, y_test = train_test_split(x.reshape(-1, 1), y, test_size=0.3, random_state=0)
for degree in [1, 3, 6, 12]:
    model = make_pipeline(PolynomialFeatures(degree), LinearRegression()).fit(X_train, y_train)
    train = root_mean_squared_error(y_train, model.predict(X_train))
    test = root_mean_squared_error(y_test, model.predict(X_test))
    print(f"degree {degree:2}: train RMSE {train:.3f}   test RMSE {test:.3f}")
´´´

Training error falls with every extra degree, but the test error is lowest at a moderate degree and grows again after it: the high-degree polynomial bends to fit the noise in its 21 training points. That is **overfitting**; a model too simple to follow the trend, like the straight line, is **underfitting**.`,
      },
      {
        kind: "read",
        title: "Cross-validation",
        body: md`
A single test split of nine points is a noisy judge, and choosing a setting by repeatedly checking the test set quietly fits the test set too. **k-fold cross-validation** splits the data into k folds, fits k times with each fold held out once, and averages the k scores:

´´´python
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import GridSearchCV, KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures

rng = np.random.default_rng(5)
x = rng.uniform(0, 3, 30)
y = np.sin(2 * x) + rng.normal(0, 0.2, 30)
X = x.reshape(-1, 1)
cv = KFold(n_splits=5, shuffle=True, random_state=0)
for degree in [1, 3, 6]:
    model = make_pipeline(PolynomialFeatures(degree), LinearRegression())
    scores = cross_val_score(model, X, y, cv=cv, scoring="neg_root_mean_squared_error")
    print(degree, np.round(-scores, 3), f"mean RMSE {-scores.mean():.3f}")

search = GridSearchCV(make_pipeline(PolynomialFeatures(), LinearRegression()),
                      {"polynomialfeatures__degree": list(range(1, 9))},
                      cv=cv, scoring="neg_root_mean_squared_error")
search.fit(X, y)
print(search.best_params_, round(-search.best_score_, 3))
´´´

scikit-learn's scores are always "higher is better", so error measures come back negated, as ´neg_root_mean_squared_error´ does: negate them before reading. ´GridSearchCV´ runs the same loop over a grid of settings and refits the best model on all the data. For classifiers with a rare class, ´StratifiedKFold´ keeps the class proportions in every fold. When you need an honest final number, keep a test set aside that no choice ever looked at.`,
        question: { type: "choice", prompt: "What does `cross_val_score(model, X, y, cv=5, scoring='neg_root_mean_squared_error')` return?", options: ["Five RMSE values, one per fold, each negated", "One RMSE for the whole dataset", "Five R² values", "The fitted model"], explanation: "One score per fold, negated so that higher is better." },
      },
      { kind: "predict", title: "Predict", exerciseId: "ml-cv-predict" },
      { kind: "exercise", title: "Folds", exerciseId: "ml-cv-folds" },
      { kind: "exercise", title: "Cross-validated error", exerciseId: "ml-cv-rmse" },
      { kind: "exercise", title: "Debugging", exerciseId: "ml-cv-fix-k" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What is overfitting, how do you detect it, and how does cross-validation help you choose a model's settings?`,
        keyIdeas: ["Training error keeps falling as a model gets more flexible; test error falls and then rises when it starts fitting noise", "k-fold cross-validation fits k times, each fold held out once, and averages the scores", "Choose settings by cross-validated score (errors come back negated) and keep a final test set that no choice looked at"],
        modelAnswer: md`Overfitting is a model fitting the noise in its training data: its training error keeps falling as it gets more flexible while its error on new data rises, so a growing gap between training and test scores is the warning sign. k-fold cross-validation splits the data into k folds, fits k times with each fold held out once, and averages the scores, a steadier estimate than one split. Settings such as a polynomial degree or the number of neighbours are chosen by cross-validated score (remembering that error scores are negated), never by training score, and a separate test set gives the final honest number.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["ml-cv-gap", "ml-cv-degree"], pass: 1 },
    ],
  },
  {
    conceptId: "ml-clustering",
    language: "python",
    minutes: 40,
    objective: "Group unlabelled data with k-means, read its labels, centres and inertia, choose the number of clusters with the elbow and the silhouette score, and scale features before clustering.",
    stages: [
      {
        kind: "read",
        title: "k-means",
        body: md`
Clustering looks for groups in data without labels. **k-means** places k centres, assigns every point to its nearest centre, moves each centre to the mean of its points, and repeats until nothing changes:

´´´python
import numpy as np
import matplotlib.pyplot as plt
from sklearn.cluster import KMeans

# Simulated: three groups of 40 points
rng = np.random.default_rng(11)
X = np.vstack([c + rng.normal(0, 0.7, (40, 2)) for c in [(0, 0), (4, 1), (1, 4)]])

km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)
print(np.bincount(km.labels_))                 # points per cluster
print(km.cluster_centers_.round(2))
print(round(km.inertia_, 1))                    # total squared distance to the centres
print(km.predict([[0.5, 0.5], [3.5, 1.5]]))    # nearest centre for new points

fig, ax = plt.subplots(figsize=(4, 4))
ax.scatter(X[:, 0], X[:, 1], c=km.labels_, s=12)
ax.scatter(*km.cluster_centers_.T, marker="x", s=80, color="black")
ax.set_aspect("equal")
plt.show()
´´´

The result depends on where the centres start, so ´n_init=10´ runs ten starts and keeps the one with the lowest inertia, and ´random_state´ makes that repeatable. Cluster numbers are arbitrary labels: run with another seed and the same groups may be numbered differently.`,
      },
      {
        kind: "read",
        title: "How many clusters, in what units?",
        body: md`
k-means will find as many clusters as you ask for. Two common guides to k are the **elbow** in the inertia, where adding clusters stops paying off, and the **silhouette score**, which compares each point's distance to its own cluster with its distance to the next one (1 is best):

´´´python
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(11)
X = np.vstack([c + rng.normal(0, 0.7, (40, 2)) for c in [(0, 0), (4, 1), (1, 4)]])
for k in range(2, 7):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
    print(k, round(km.inertia_, 1), round(silhouette_score(X, km.labels_), 3))

parts = np.array([[1200.0, 0.11], [4800.0, 0.10], [2500.0, 0.21]])   # mass (g), length (m)
print(StandardScaler().fit_transform(parts).round(2))
´´´

Both point to k = 3 for these three simulated groups: the inertia drops from 441 to 99 between k = 2 and 3 and only slowly after that, and the silhouette score peaks at 0.706.

Distances mix all the features, so the units matter: a mass in grams varies by thousands and a length in metres by tenths, and unscaled k-means would group by mass alone. ´StandardScaler´ rescales every column to mean 0 and standard deviation 1 first. Clusters are a description of the data, not a discovery of true categories; check that they mean something in the application.`,
        question: { type: "choice", prompt: "Why should features usually be scaled before k-means?", options: ["It uses distances, so a feature with large numbers would dominate them", "KMeans rejects unscaled data", "Scaling makes it choose k automatically", "Scaling removes outliers"], explanation: "Euclidean distance adds the squared differences of all features, whatever their units." },
      },
      { kind: "predict", title: "Predict", exerciseId: "ml-km-predict" },
      { kind: "exercise", title: "Centres", exerciseId: "ml-km-centres" },
      { kind: "exercise", title: "Elbow", exerciseId: "ml-km-elbow" },
      { kind: "exercise", title: "Debugging", exerciseId: "ml-km-fix-scale" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How does k-means work, how do you choose k, and why scale the features first?`,
        keyIdeas: ["k-means alternates assigning points to the nearest centre and moving centres to their points' means; n_init restarts guard against bad starts", "Inertia always falls with k; look for the elbow, or pick the k with the highest silhouette score", "Distances mix features, so features with large units dominate unless scaled, for example with StandardScaler"],
        modelAnswer: md`k-means places k centres, assigns each point to its nearest centre, moves each centre to the mean of its points and repeats; because the result depends on the start, ´n_init´ runs several starts and keeps the best. Inertia, the total squared distance to the centres, always falls as k grows, so k is chosen at the elbow where it stops falling steeply or by the highest silhouette score. Distances combine all the features, so a feature in large units would dominate; ´StandardScaler´ puts every feature on the same scale first.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["ml-km-silhouette", "ml-km-assign"], pass: 1 },
    ],
  },
];
