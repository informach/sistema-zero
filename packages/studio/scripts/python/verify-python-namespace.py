"""GitHub-only CPython 3.14.2 namespace producer proof. No fixture imports/code run."""
import base64
import json
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
NAMESPACE = {}
exec(compile((ROOT / "src/python/language/analyzer.py").read_text(encoding="utf-8"), "analyzer.py", "exec"), NAMESPACE)
LIMITS = json.loads((ROOT / "src/python/language/limits.json").read_text())
LIMITS["structure"] = {"nodes":100000,"depth":512,"namesPerCategory":2048,"names":4096,"nameChars":256,"callTargetChars":1024,"evidenceBytes":524288,"bindingScopes":512,"bindings":4096,"bindingCalls":4096,"bindingTokens":20000,"bindingDefinitions":4096,"bindingDepth":128}
REPORTS = []

class NamespaceEvidence(unittest.TestCase):
    def facts(self, source):
        encoded = source if isinstance(source, bytes) else source.encode("utf-8")
        result = json.loads(NAMESPACE["PythonLanguageService"](json.dumps(LIMITS)).request(json.dumps({"operation":"structure","path":"main.py","bytesBase64":base64.b64encode(encoded).decode("ascii")})))
        self.assertTrue(result["ok"], result)
        self.assertEqual(result["diagnostics"], [])
        REPORTS.append(result)
        graph = result["structure"]["bindings"]
        self.assertEqual(graph["namespace"]["version"], 1)
        self.assertFalse(any(key in graph["namespace"] for key in ("passed", "value", "executed", "authorized")))
        return graph, graph["namespace"]

    def events(self, graph, facts):
        names = {item["id"]:item["name"] for item in graph["symbols"]}
        return [(event["kind"], names.get(event.get("binding"), event.get("index", event.get("bindings", event.get("path"))))) for event in facts["events"]]

    def test_declaration_and_alias_order(self):
        graph, facts = self.facts("x=1\ndef f(): return x\ng=f\nx=2\n")
        self.assertEqual(self.events(graph, facts), [("binding","x"),("binding","f"),("alias","g"),("binding","x")])
        self.assertEqual(facts["events"][2]["source"], ["f"])

    def test_own_module_import_metadata_is_not_executed(self):
        graph, facts = self.facts("import absent_module as model\nfrom .helper import work as act\nfrom . import nested\nraise RuntimeError('must not execute')\nwhile True: pass\n")
        self.assertEqual(self.events(graph, facts), [("import",0),("import",1),("import",2)])
        self.assertEqual(graph["imports"][0]["bound"], "module")
        self.assertEqual(graph["imports"][1]["level"], 1)
        self.assertIsNone(graph["imports"][2]["module"])
        self.assertEqual(facts["issues"], [])

    def test_root_vs_dotted_module_alias(self):
        graph, facts = self.facts("import package.child\nimport package.child as child\n")
        self.assertEqual([item["bound"] for item in graph["imports"]], ["root","module"])
        self.assertEqual(len(facts["events"]), 2)

    def test_star_preserves_unbound_name_lookup(self):
        graph, facts = self.facts("from helpers import *\ncopy=work\n")
        self.assertEqual(facts["events"][1]["source"], ["work"])
        self.assertNotIn("conditional-star", facts["issues"])
        self.assertIn("star-import", graph["issues"])

    def test_conditional_bindings_are_not_unconditional_exports(self):
        graph, facts = self.facts("if enabled:\n    from helpers import *\n    x=1\nelse:\n    x=2\n")
        self.assertIn("conditional-star", facts["issues"])
        self.assertEqual(facts["events"][0]["kind"], "unknown")
        self.assertEqual([s["name"] for s in graph["symbols"] if s["id"] in facts["events"][0]["bindings"]], ["x"])

    def test_literal_export_list_empty_private_and_duplicate(self):
        for value, expected in [("[]", []),("['_private','public','public']", ["_private","public"]),("('ação',)", ["ação"])]:
            with self.subTest(value=value):
                _graph, facts = self.facts("__all__="+value+"\n")
                self.assertEqual(facts["all"], expected)
                self.assertNotIn("dynamic-exports", facts["issues"])

    def test_local_same_named_export_list_does_not_change_module_exports(self):
        _graph, facts = self.facts("__all__=['work']\ndef work():\n    __all__=['other']\n    __all__.append('local')\n    return __all__\n")
        self.assertEqual(facts["all"], ["work"])
        self.assertNotIn("dynamic-exports", facts["issues"])

    def test_nested_import_occurrences_are_not_public_import_events(self):
        graph, facts = self.facts("def work():\n    import math as local\nimport helpers as model\n")
        self.assertEqual([event["index"] for event in facts["events"] if event["kind"] == "import"], [1])
        self.assertNotEqual(graph["imports"][0]["scope"], "s0")
        self.assertEqual(graph["imports"][1]["scope"], "s0")

    def test_computed_and_mutable_exports_are_inconclusive(self):
        for source in ["__all__=build()", "__all__=['x']; __all__.append('y')", "__all__=['x']; alias=__all__", "__all__=['x']; __all__[0]='y'", "__all__=['K']", "__all__=['not.an.identifier']"]:
            with self.subTest(source=source):
                _graph, facts = self.facts(source+"\n")
                self.assertIn("dynamic-exports", facts["issues"])

    def test_stdlib_root_is_compiler_owned_and_relative_is_not_reserved(self):
        graph, facts = self.facts("import sys as state\nfrom json import dumps as render\nfrom .sys import local\nimport pyodide as runtime\nimport helpers\n")
        self.assertEqual(facts["reservedImports"], [0,1,3])
        self.assertEqual(graph["imports"][2]["level"], 1)

    def test_dynamic_import_state_calls_and_writes(self):
        for source in ["import sys as s; s.path.append('x')", "from sys import modules as cache; cache.clear()", "import sys; sys.modules['x']=object()", "import importlib; importlib.import_module('x')"]:
            with self.subTest(source=source):
                _graph, facts = self.facts(source+"\n")
                self.assertIn("import-state", facts["issues"])
        _graph, facts = self.facts("import sys; text=sys.stdin.read()\n")
        self.assertNotIn("import-state", facts["issues"])

    def test_import_state_tracks_local_import_ids_without_parameter_name_confusion(self):
        for source in ["def setup():\n    import sys as local\n    local.path.append('x')\n", "def setup():\n    from sys import modules as local\n    local['x']=None\n", "def setup():\n    from builtins import exec as local\n    local('x=1')\n"]:
            with self.subTest(source=source):
                _graph, facts = self.facts(source)
                self.assertIn("import-state", facts["issues"])
        _graph, facts = self.facts("import sys\ndef setup(sys):\n    sys.path.append('x')\n")
        self.assertNotIn("import-state", facts["issues"])

    def test_builtin_value_calls_do_not_change_import_state(self):
        _graph, facts = self.facts("import builtins as b\nfrom builtins import len as size\nx=b.sum([1,2]); y=size([3])\n")
        self.assertNotIn("import-state", facts["issues"])
        for source in ["import builtins as b; b.__import__('x')", "from builtins import exec as run; run('x=1')", "import builtins; builtins.__import__=None"]:
            with self.subTest(source=source):
                _graph, facts = self.facts(source+"\n")
                self.assertIn("import-state", facts["issues"])

    def test_reflection_and_module_getattr_are_inconclusive(self):
        for source in ["def __getattr__(name): return 1", "setattr(object(), 'x', 1)", "x=globals()", "x=thing.__dict__"]:
            with self.subTest(source=source):
                _graph, facts = self.facts(source+"\n")
                self.assertIn("dynamic-namespace", facts["issues"])

    def test_same_named_local_does_not_mutate_module_slot(self):
        graph, facts = self.facts("value=1\ndef change(value):\n    value=2\n")
        self.assertEqual(facts["unstable"], [])
        self.assertEqual(len([s for s in graph["symbols"] if s["name"]=="value"]), 2)

    def test_global_write_and_delete_mark_unstable_slot(self):
        graph, facts = self.facts("value=1\ndef change():\n    global value\n    value=2\ndel value\n")
        self.assertEqual(facts["unstable"], [next(s["id"] for s in graph["symbols"] if s["name"]=="value")])

    def test_module_attribute_mutations_keep_path_and_deduplicate(self):
        _graph, facts = self.facts("import model as m\nm.ready=True\ndef change():\n    m.ready=False\n")
        self.assertEqual(facts["mutations"], [["m","ready"]])
        self.assertIn({"kind":"mutation","path":["m","ready"]}, facts["events"])

    def test_decorated_definition_is_unknown(self):
        graph, facts = self.facts("@replace\ndef work(): return 1\n")
        self.assertEqual(self.events(graph, facts), [("unknown",[next(s["id"] for s in graph["symbols"] if s["name"]=="work")])])

    def test_destructuring_annotations_and_chained_aliases_are_not_invented(self):
        graph, facts = self.facts("a,b=items\nonly_annotation:int\na=b=a\n")
        self.assertTrue(all(event["kind"] == "unknown" for event in facts["events"]))
        self.assertEqual(len(facts["events"]), 4)

    def test_walrus_in_value_and_default_remains_unknown(self):
        graph, facts = self.facts("x=(y:=1)\ndef f(arg=(z:=2)): return arg\n")
        unknown = {binding for event in facts["events"] if event["kind"] == "unknown" for binding in event["bindings"]}
        self.assertEqual({s["name"] for s in graph["symbols"] if s["id"] in unknown}, {"y","z"})

    def test_header_write_precedes_completed_definition_binding(self):
        graph, facts = self.facts("f=None\ndef f(arg=(f:=None)): return arg\n")
        identity = next(item["id"] for item in graph["symbols"] if item["name"] == "f" and item["scope"] == "s0")
        self.assertEqual(facts["events"], [{"kind":"binding","binding":identity},{"kind":"unknown","bindings":[identity]},{"kind":"binding","binding":identity}])

    def test_large_namespace_stays_within_existing_work_budget(self):
        graph, facts = self.facts("".join("memory_"+str(index)+"=False\n" for index in range(700)))
        self.assertEqual(len(facts["events"]), 700)
        self.assertEqual(len(graph["symbols"]), 700)

    def test_public_name_limits_fail_at_native_boundary(self):
        for source in ["__all__=["+repr("a"*257)+"]\n", "alias=module."+"a"*257+"\n"]:
            with self.subTest(source=source):
                result = json.loads(NAMESPACE["PythonLanguageService"](json.dumps(LIMITS)).request(json.dumps({"operation":"structure","path":"main.py","bytesBase64":base64.b64encode(source.encode("utf-8")).decode("ascii")})))
                self.assertFalse(result["ok"], result)
                self.assertIn("nome público", result["message"])

    def test_original_byte_decoding_and_nfkc(self):
        graph, facts = self.facts("# coding: latin-1\nação=False\ncópia=ação\n".encode("latin-1"))
        self.assertEqual(facts["events"][1]["source"], ["ação"])
        graph, facts = self.facts("K=False\ncopy=K\n")
        self.assertEqual(facts["events"][1]["source"], ["K"])

if __name__ == "__main__":
    assert sys.version_info[:3] == (3,14,2), sys.version
    try:
        unittest.main()
    finally:
        pathlib.Path("python-namespace-fixtures.json").write_text(json.dumps(REPORTS,ensure_ascii=True,separators=(",",":")),encoding="utf-8")
