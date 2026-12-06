"""Native semantic evidence contracts; fixture programs are never executed."""
import base64
import json
import pathlib
import sys
import symtable
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
NAMESPACE = {}
exec(compile((ROOT / "src/python/language/analyzer.py").read_text(encoding="utf-8"), "analyzer.py", "exec"), NAMESPACE)
LIMITS = json.loads((ROOT / "src/python/language/limits.json").read_text())
LIMITS["structure"] = {"nodes": 100000, "depth": 512, "namesPerCategory": 2048, "names": 4096, "nameChars": 256, "callTargetChars": 1024, "evidenceBytes": 65536}

class BindingEvidence(unittest.TestCase):
    def evidence(self, source):
        encoded = source if isinstance(source, bytes) else source.encode("utf-8")
        result = json.loads(NAMESPACE["PythonLanguageService"](json.dumps(LIMITS)).request(json.dumps({"operation":"structure","path":"main.py","bytesBase64":base64.b64encode(encoded).decode("ascii")})))
        self.assertTrue(result["ok"], result)
        self.assertEqual(result["diagnostics"], [])
        self.assertIn("bindings", result["structure"])
        return result["structure"]["bindings"]

    def test_module_and_local_memories_are_distinct(self):
        facts = self.evidence("memoria=False\ndef testar(memoria):\n    return memoria\n")
        self.assertEqual(facts["status"], "complete")
        module = next(s for s in facts["scopes"] if s["kind"] == "module")
        memories = [b for b in facts["symbols"] if b["name"] == "memoria"]
        self.assertEqual(len(memories), 2)
        self.assertEqual(len({b["id"] for b in memories}), 2)
        self.assertEqual(next(b for b in memories if b["scope"] == module["id"])["reads"], 0)
        self.assertEqual(next(b for b in memories if b["scope"] != module["id"])["reads"], 1)

    def test_global_and_nonlocal_references_use_the_defining_binding(self):
        facts = self.evidence("memoria=False\ndef mudar():\n    global memoria\n    memoria=True\ndef criar():\n    valor=1\n    def ler():\n        nonlocal valor\n        return valor\n    return ler\n")
        self.assertEqual(facts["status"], "complete")
        self.assertEqual(len([b for b in facts["symbols"] if b["name"] == "memoria"]), 1)
        self.assertEqual(next(b for b in facts["symbols"] if b["name"] == "memoria")["writes"], 2)
        self.assertEqual(len([b for b in facts["symbols"] if b["name"] == "valor"]), 1)
        self.assertEqual(next(b for b in facts["symbols"] if b["name"] == "valor")["reads"], 1)

    def test_import_alias_and_calls_retain_public_property_contracts(self):
        facts = self.evidence("import turtle as desenho\ndesenho.forward(10)\ndef local(desenho):\n    desenho.forward(20)\n")
        self.assertEqual(facts["status"], "complete")
        imported = next(b for b in facts["symbols"] if b["name"] == "desenho" and "import" in b["kinds"])
        calls = [c for c in facts["calls"] if c["binding"] == imported["id"]]
        self.assertEqual([c["path"] for c in calls], [["forward"]])

    def test_no_import_or_learner_code_executes(self):
        facts=self.evidence("import absent_student_package\nraise RuntimeError('never execute')\nwhile True: pass\n")
        self.assertEqual(facts["status"], "complete")

    def test_native_byte_decoding_is_preserved(self):
        for source in ["\ufeffação=False\n".encode("utf-8"),"# coding: latin-1\nação=False\n".encode("latin-1")]:
            with self.subTest(source=source):
                facts=self.evidence(source)
                self.assertEqual(facts["status"], "complete")
                self.assertIn("ação", [b["name"] for b in facts["symbols"]])

if __name__ == "__main__":
    assert sys.version_info[:3] == (3,14,2), sys.version
    # Compiler-owned scope layouts clarify comprehension/annotation behavior.
    def describe(table):
        return {"kind":table.get_type().value,"name":table.get_name(),"line":table.get_lineno(),"symbols":[{"name":s.get_name(),"local":s.is_local(),"global":s.is_global(),"free":s.is_free(),"parameter":s.is_parameter(),"comp_iter":s.is_comp_iter(),"comp_cell":s.is_comp_cell()} for s in table.get_symbols()],"children":[describe(c) for c in table.get_children()]}
    fixtures={"comprehension":"x=9\nitems=[x for x in range(3)]\n", "annotations":"x=1\ndef f(y:int)->int: return y+x\n", "class":"def outer():\n    x=1\n    class C:\n        x=2\n        def method(self): return x\n    return C\n", "lambda":"a=lambda x:x; b=lambda y:y+1\n", "generic":"def f[T](x:T)->T: return x\n"}
    pathlib.Path("python-scope-layouts.json").write_text(json.dumps({k:describe(symtable.symtable(v,"main.py","exec")) for k,v in fixtures.items()},ensure_ascii=False,indent=2),encoding="utf-8")
    unittest.main()
