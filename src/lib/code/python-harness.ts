/**
 * Python side of the sandbox. Loaded once into each Pyodide instance; the
 * engine calls the _c_* functions with JSON strings and gets JSON back.
 * Learner code is compiled under the filename "<main>" so tracebacks and the
 * tracer can tell it apart from harness code.
 */
export const PYTHON_HARNESS = String.raw`
import sys, io, os, ast, json, time, math, types, builtins, traceback, linecache
from collections import deque

_MAIN = "<main>"
_OUT_CAP = 65536


class _Writer(io.TextIOBase):
    def __init__(self):
        self.parts = []
        self.size = 0
        self.truncated = False

    def writable(self):
        return True

    def write(self, s):
        s = str(s)
        room = _OUT_CAP - self.size
        if room > 0:
            self.parts.append(s[:room])
            self.size += min(len(s), room)
        if len(s) > room:
            self.truncated = True
        return len(s)

    def getvalue(self):
        text = "".join(self.parts)
        if self.truncated:
            text += "\n[output truncated at 64 KB]\n"
        return text


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        vals, node, k = [], self, 0
        while node is not None and k < 12:
            vals.append(repr(node.val))
            node, k = node.next, k + 1
        return "ListNode(" + " -> ".join(vals) + (" -> ..." if node is not None else "") + ")"


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return "TreeNode(" + repr(self.val) + ")"


def _build_list(arr):
    dummy = ListNode()
    cur = dummy
    for v in arr:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def _list_values(node):
    out = []
    while node is not None:
        out.append(_jsonable(node.val))
        node = node.next
        if len(out) > 200000:
            raise ValueError("The returned linked list never ends (is there a cycle?)")
    return out


def _build_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        node = q.popleft()
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root


def _tree_values(root):
    if root is None:
        return []
    out, q = [], deque([root])
    while q:
        n = q.popleft()
        if n is None:
            out.append(None)
            continue
        out.append(_jsonable(n.val))
        if len(out) > 400000:
            raise ValueError("The returned tree is too large (is there a cycle?)")
        q.append(n.left)
        q.append(n.right)
    while out and out[-1] is None:
        out.pop()
    return out


def _in(v, t):
    if t == "ListNode":
        return _build_list(v)
    if t == "TreeNode":
        return _build_tree(v)
    if t == "ListNode[]":
        return [_build_list(x) for x in v]
    return v


def _jsonable(v):
    if v is None or isinstance(v, (bool, int, str)):
        return v
    if isinstance(v, float):
        return v if math.isfinite(v) else repr(v)
    if isinstance(v, (list, tuple)):
        return [_jsonable(x) for x in v]
    if isinstance(v, dict):
        return {str(k): _jsonable(x) for k, x in v.items()}
    if isinstance(v, (set, frozenset)):
        return sorted((_jsonable(x) for x in v), key=lambda x: json.dumps(x))
    if isinstance(v, ListNode):
        return _list_values(v)
    if isinstance(v, TreeNode):
        return _tree_values(v)
    top = type(v).__module__.split(".")[0]
    if top == "numpy" and hasattr(v, "tolist"):
        # NumPy arrays and scalars cross the sandbox boundary as plain lists and numbers.
        return _jsonable(v.tolist())
    if top == "pandas":
        # A Series crosses as a {label: value} dictionary (a DataFrame as
        # {column: {label: value}}), an Index as a list, a Timestamp as ISO text.
        if hasattr(v, "to_dict"):
            return _jsonable(v.to_dict())
        if hasattr(v, "tolist"):
            return _jsonable(v.tolist())
        if hasattr(v, "isoformat"):
            return v.isoformat()
    return {"__repr__": repr(v)[:200]}


def _out(v, t):
    if t == "ListNode":
        if v is not None and not isinstance(v, ListNode):
            return _jsonable(v)
        return _list_values(v)
    if t == "TreeNode":
        if v is not None and not isinstance(v, TreeNode):
            return _jsonable(v)
        return _tree_values(v)
    return _jsonable(v)


def _register(code):
    linecache.cache[_MAIN] = (len(code), None, code.splitlines(True), _MAIN)


def _error(e):
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == _MAIN]
    line = frames[-1].lineno if frames else None
    if isinstance(e, SyntaxError) and getattr(e, "filename", None) == _MAIN:
        line = e.lineno
    shown = frames
    hidden = 0
    if len(frames) > 8:
        hidden = len(frames) - 6
        shown = frames[:3] + frames[-3:]
    parts = []
    if shown:
        parts.append("Traceback (most recent call last):")
        for i, f in enumerate(shown):
            if hidden and i == 3:
                parts.append("  [... " + str(hidden) + " more calls ...]")
            where = "" if f.name == "<module>" else ", in " + f.name
            parts.append("  Line " + str(f.lineno) + where)
            if f.line:
                parts.append("    " + f.line.strip())
    only = "".join(traceback.format_exception_only(type(e), e))
    only = only.replace('File "' + _MAIN + '", ', "")
    parts.append(only.rstrip())
    return {"type": type(e).__name__, "message": str(e), "line": line, "text": "\n".join(parts)}


class _Echo:
    """input() that reads the provided stdin and, optionally, echoes it like a terminal."""

    def __init__(self, echo):
        self.echo = echo

    def __call__(self, prompt=""):
        sys.stdout.write(str(prompt))
        line = sys.stdin.readline()
        if not line:
            raise EOFError("input() was called but there is no more input")
        if self.echo:
            sys.stdout.write(line if line.endswith("\n") else line + "\n")
        return line.rstrip("\n")


def _globals(echo=False):
    return {
        "__name__": "__main__",
        "__builtins__": builtins,
        "ListNode": ListNode,
        "TreeNode": TreeNode,
        "input": _Echo(echo),
    }


class _Swap:
    def __init__(self, stdin=""):
        self.out = _Writer()
        self.stdin = stdin or ""

    def __enter__(self):
        self.saved = (sys.stdout, sys.stderr, sys.stdin)
        sys.stdout = self.out
        sys.stderr = self.out
        sys.stdin = io.StringIO(self.stdin)
        return self

    def __exit__(self, *exc):
        sys.stdout, sys.stderr, sys.stdin = self.saved
        return False


class _SetupError(Exception):
    pass


sys.setrecursionlimit(3000)


# ── Scientific packages ─────────────────────────────────────────────────────
# Figures are drawn with Agg by a tiny backend whose show() captures every open
# figure as a PNG; whatever is still open when the code finishes is captured
# too. Images go back to the page as base64 strings.

_FIGS = []
_FIG_CAP = 6
_MPL_DIR = "/tmp/_continuum"
_MPL_BACKEND = """
from matplotlib.backend_bases import _Backend, FigureManagerBase
from matplotlib.backends.backend_agg import FigureCanvasAgg


@_Backend.export
class _BackendContinuum(_Backend):
    FigureCanvas = FigureCanvasAgg
    FigureManager = FigureManagerBase

    @classmethod
    def show(cls, *args, **kwargs):
        import _continuum
        _continuum.capture()
"""


def _mpl_capture():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return
    import warnings, base64
    for num in plt.get_fignums():
        fig = plt.figure(num)
        try:
            if len(_FIGS) < _FIG_CAP:
                buf = io.BytesIO()
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    fig.savefig(buf, format="png", dpi=96)
                _FIGS.append(base64.b64encode(buf.getvalue()).decode("ascii"))
            elif len(_FIGS) == _FIG_CAP:
                sys.stdout.write("[only the first " + str(_FIG_CAP) + " figures are shown]\n")
                _FIGS.append(None)
        finally:
            plt.close(fig)


def _mpl_discard():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is not None:
        plt.close("all")


os.makedirs(_MPL_DIR, exist_ok=True)
with open(_MPL_DIR + "/_continuum_mpl.py", "w") as _f:
    _f.write(_MPL_BACKEND)
if _MPL_DIR not in sys.path:
    sys.path.append(_MPL_DIR)
os.environ["MPLBACKEND"] = "module://_continuum_mpl"
_cm = types.ModuleType("_continuum")
_cm.capture = _mpl_capture
sys.modules["_continuum"] = _cm


def _c_imports(code):
    """Top-level names the code imports (so the page can load packages first)."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return "[]"
    names = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for a in node.names:
                names.add(a.name.split(".")[0])
        elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
            names.add(node.module.split(".")[0])
    return json.dumps(sorted(names))


# Submodules imported ahead of time, so that the first run of code using them
# isn't spent importing (scikit-learn's top level imports almost nothing).
_WARM_EXTRA = {
    "sklearn": ["sklearn.linear_model", "sklearn.model_selection", "sklearn.metrics", "sklearn.cluster", "sklearn.preprocessing", "sklearn.neighbors", "sklearn.tree", "sklearn.pipeline"],
}

# threadpoolctl, which scikit-learn uses, calls a Pyodide API that warns it is
# deprecated. The warning is about the runtime, not the learner's code.
import warnings as _warnings
_warnings.filterwarnings("ignore", message=r"JsProxy\.as_object_map\(\) is deprecated", category=RuntimeWarning)


def _c_warm(modules_json):
    """Import freshly loaded packages once, outside any time limit (Matplotlib builds its font cache)."""
    import warnings, importlib
    failed = []
    for name in json.loads(modules_json):
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                importlib.import_module(name)
                for sub in _WARM_EXTRA.get(name, []):
                    importlib.import_module(sub)
                if name == "matplotlib":
                    import matplotlib.pyplot as plt
                    fig = plt.figure(figsize=(1, 1))
                    fig.text(0.5, 0.5, "warm")
                    fig.canvas.draw()
                    plt.close("all")
        except BaseException as e:
            failed.append(name + ": " + type(e).__name__ + ": " + str(e))
    return json.dumps(failed)


def _c_run(code, stdin, echo):
    _register(code)
    err = None
    _mpl_discard()
    del _FIGS[:]
    t0 = time.perf_counter()
    with _Swap(stdin) as s:
        try:
            exec(compile(code, _MAIN, "exec"), _globals(bool(echo)))
        except SystemExit:
            pass
        except BaseException as e:
            err = _error(e)
        ms = (time.perf_counter() - t0) * 1000
        try:
            _mpl_capture()
        except BaseException as e:
            sys.stdout.write("[a figure could not be drawn: " + type(e).__name__ + ": " + str(e) + "]\n")
    images = [f for f in _FIGS if f]
    out = {"stdout": s.out.getvalue(), "error": err, "ms": ms}
    if images:
        out["images"] = images
    return json.dumps(out)


def _resolve(g, name, kind):
    f = g.get(name)
    if f is None and kind == "function" and isinstance(g.get("Solution"), type):
        # LeetCode style: class Solution with the method.
        f = getattr(g["Solution"](), name, None)
    if f is None:
        what = "class" if kind == "class" else "function"
        raise _SetupError("Define a " + what + " named " + name + " (check the spelling).")
    if not callable(f):
        raise _SetupError(name + " should be a " + ("class" if kind == "class" else "function") + ".")
    return f


def _c_call(code, entry_json, args_json):
    entry = json.loads(entry_json)
    args = json.loads(args_json)
    _register(code)
    with _Swap() as s:
        try:
            g = _globals()
            exec(compile(code, _MAIN, "exec"), g)
            f = _resolve(g, entry["name"], entry["kind"])
            if entry["kind"] == "class":
                ops, op_args = args
                obj, results = None, []
                t0 = time.perf_counter()
                for op, a in zip(ops, op_args):
                    if obj is None:
                        obj = f(*a)
                        results.append(None)
                    else:
                        method = getattr(obj, op, None)
                        if method is None:
                            raise _SetupError(entry["name"] + " has no method " + op + "().")
                        results.append(_jsonable(method(*a)))
                ms = (time.perf_counter() - t0) * 1000
                value = results
            else:
                types = entry["params"]
                conv = [_in(a, t) for a, t in zip(args, types)]
                t0 = time.perf_counter()
                result = f(*conv)
                ms = (time.perf_counter() - t0) * 1000
                m = entry.get("mutates")
                value = _out(conv[m], types[m]) if m is not None else _out(result, entry["returns"])
            _mpl_discard()
            return json.dumps({"ok": True, "value": value, "stdout": s.out.getvalue(), "ms": ms})
        except _SetupError as e:
            return json.dumps({"ok": False, "error": {"type": "SetupError", "message": str(e), "line": None, "text": str(e)}, "stdout": s.out.getvalue()})
        except BaseException as e:
            return json.dumps({"ok": False, "error": _error(e), "stdout": s.out.getvalue()})


def _c_perf(code, entry_json, inputs_json, limit_ms):
    entry = json.loads(entry_json)
    inputs = json.loads(inputs_json)
    _register(code)
    times = []
    with _Swap() as s:
        try:
            g = _globals()
            exec(compile(code, _MAIN, "exec"), g)
            f = _resolve(g, entry["name"], entry["kind"])
            for raw in inputs:
                best, total, reps = float("inf"), 0.0, 0
                while reps < 3:
                    args = json.loads(raw)
                    if entry["kind"] == "class":
                        ops, op_args = args
                        t0 = time.perf_counter()
                        obj = f(*op_args[0])
                        for op, a in zip(ops[1:], op_args[1:]):
                            getattr(obj, op)(*a)
                        dt = time.perf_counter() - t0
                    else:
                        conv = [_in(a, t) for a, t in zip(args, entry["params"])]
                        t0 = time.perf_counter()
                        f(*conv)
                        dt = time.perf_counter() - t0
                    best = min(best, dt)
                    total += dt
                    reps += 1
                    if total > 0.25:
                        break
                times.append(best * 1000)
                if best * 1000 > limit_ms:
                    break
            return json.dumps({"ok": True, "times": times})
        except _SetupError as e:
            return json.dumps({"ok": False, "times": times, "error": {"type": "SetupError", "message": str(e), "line": None, "text": str(e)}})
        except BaseException as e:
            return json.dumps({"ok": False, "times": times, "error": _error(e)})


# ── Step-through tracing ────────────────────────────────────────────────────

_HIDE = {"ListNode", "TreeNode", "input"}


def _short(v, depth=0):
    try:
        if isinstance(v, str):
            r = repr(v)
            return r if len(r) <= 60 else r[:57] + "...'"
        if isinstance(v, (bool, int, float)) or v is None:
            r = repr(v)
            return r if len(r) <= 40 else r[:37] + "..."
        if isinstance(v, (list, tuple, set, frozenset)):
            if depth > 2:
                return "[...]" if isinstance(v, list) else "(...)"
            items = list(v)
            inner = ", ".join(_short(x, depth + 1) for x in items[:10])
            if len(items) > 10:
                inner += ", ... (" + str(len(items)) + " items)"
            if isinstance(v, list):
                return "[" + inner + "]"
            if isinstance(v, tuple):
                return "(" + inner + ("," if len(items) == 1 else "") + ")"
            return "{" + inner + "}" if items else "set()"
        if isinstance(v, dict):
            if depth > 2:
                return "{...}"
            items = list(v.items())
            inner = ", ".join(_short(k, depth + 1) + ": " + _short(x, depth + 1) for k, x in items[:8])
            if len(items) > 8:
                inner += ", ... (" + str(len(items)) + " keys)"
            return "{" + inner + "}"
        if isinstance(v, (ListNode, TreeNode)):
            return repr(v)
        if callable(v) and hasattr(v, "__name__"):
            kind = "class" if isinstance(v, type) else "function"
            return kind + " " + v.__name__
        if hasattr(v, "__dict__") and depth < 2:
            attrs = ", ".join(k + "=" + _short(x, depth + 1) for k, x in list(vars(v).items())[:6])
            return type(v).__name__ + "(" + attrs + ")"
        r = repr(v)
        return r if len(r) <= 60 else r[:57] + "..."
    except Exception:
        return "<" + type(v).__name__ + ">"


def _frame_vars(fr):
    module = fr.f_code.co_name == "<module>"
    src = fr.f_globals if module else fr.f_locals
    out = []
    for k, v in list(src.items()):
        if k.startswith("__") or (module and k in _HIDE):
            continue
        if type(v).__name__ == "module":
            continue
        out.append([k, _short(v), type(v).__name__])
    return out


class _TraceLimit(Exception):
    pass


def _c_trace(code, stdin, max_steps):
    _register(code)
    steps = []
    err = None
    limited = False
    with _Swap(stdin) as s:
        def tracer(fr, ev, arg):
            if fr.f_code.co_filename != _MAIN:
                return None
            if ev in ("line", "return", "exception"):
                stack, f = [], fr
                while f is not None and f.f_code.co_filename == _MAIN:
                    stack.append({"name": "global" if f.f_code.co_name == "<module>" else f.f_code.co_name, "vars": _frame_vars(f)})
                    f = f.f_back
                stack.reverse()
                step = {"line": fr.f_lineno, "event": ev, "stack": stack, "out": s.out.size}
                if ev == "return":
                    step["ret"] = _short(arg)
                steps.append(step)
                if len(steps) >= max_steps:
                    raise _TraceLimit()
            return tracer

        sys.settrace(tracer)
        try:
            exec(compile(code, _MAIN, "exec"), _globals(True))
        except _TraceLimit:
            limited = True
        except SystemExit:
            pass
        except BaseException as e:
            err = _error(e)
        finally:
            sys.settrace(None)
    return json.dumps({"steps": steps, "stdout": s.out.getvalue(), "error": err, "limited": limited})
`;
