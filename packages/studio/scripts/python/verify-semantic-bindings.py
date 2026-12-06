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
LIMITS["structure"] = {"nodes": 100000, "depth": 512, "namesPerCategory": 2048, "names": 4096, "nameChars": 256, "callTargetChars": 1024, "evidenceBytes": 524288, "bindingScopes":512,"bindings":4096,"bindingCalls":4096,"bindingTokens":20000,"bindingDefinitions":4096,"bindingDepth":128}

OUTCOMES = []

class BindingEvidence(unittest.TestCase):
    def evidence(self, source):
        encoded = source if isinstance(source, bytes) else source.encode("utf-8")
        result = json.loads(NAMESPACE["PythonLanguageService"](json.dumps(LIMITS)).request(json.dumps({"operation":"structure","path":"main.py","bytesBase64":base64.b64encode(encoded).decode("ascii")})))
        self.assertTrue(result["ok"], result)
        self.assertEqual(result["diagnostics"], [])
        self.assertIn("bindings", result["structure"])
        OUTCOMES.append(result)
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

    def test_comprehensions_keep_virtual_bindings_and_outer_iterator_scope(self):
        facts=self.evidence("x=[1,2]\nvalues=[x for x in x]\nafter=x\n")
        self.assertEqual(facts["status"],"complete")
        symbols=[b for b in facts["symbols"] if b["name"]=="x"]
        self.assertEqual(len(symbols),2)
        self.assertEqual(next(b for b in symbols if b["scope"]=="s0")["reads"],2)
        self.assertEqual(next(b for b in symbols if b["scope"]!="s0")["reads"],1)

    def test_method_free_variable_skips_same_named_class_attribute(self):
        facts=self.evidence("def outer():\n    x=1\n    class C:\n        x=2\n        def method(self): return x\n    return C\n")
        self.assertEqual(facts["status"],"complete")
        values=[b for b in facts["symbols"] if b["name"]=="x"]
        self.assertEqual(len(values),2)
        class_ids={scope["id"] for scope in facts["scopes"] if scope["kind"]=="class"}
        self.assertEqual(next(b for b in values if b["scope"] in class_ids)["reads"],0)
        self.assertEqual(next(b for b in values if b["scope"] not in class_ids)["reads"],1)

    def test_annotation_metadata_is_not_counted_as_game_calls(self):
        facts=self.evidence("def chamada(): return int\ndef f(x:chamada())->int: return x\n")
        self.assertEqual(facts["status"],"complete")
        target=next(b for b in facts["symbols"] if b["name"]=="chamada")
        self.assertEqual([c for c in facts["calls"] if c["binding"]==target["id"]],[])

    def test_unsupported_dynamic_namespace_is_explicit(self):
        facts=self.evidence("from another import *\ndef f[T](x:T)->T: return x\n")
        self.assertEqual(facts["status"],"unsupported")

    def test_same_line_lambdas_keep_distinct_parameter_identities(self):
        facts=self.evidence("a=lambda n:n*2; b=lambda n:n*3\n")
        self.assertEqual(facts["status"],"complete")
        values=[b for b in facts["symbols"] if b["name"]=="n"]
        self.assertEqual(len(values),2)
        self.assertNotEqual(values[0]["id"],values[1]["id"])
        self.assertEqual([b["reads"] for b in values],[1,1])

    def test_dynamic_namespace_is_not_a_proof_of_absence(self):
        for source in ["ns=globals()\nns['memoria']=False\n", "run=exec\nrun('memoria=False')\n"]:
            self.assertEqual(self.evidence(source)["status"],"unsupported")
        self.assertEqual(self.evidence("def globals(): return 1\nvalue=globals()\n")["status"],"complete")

    def test_signatures_bind_private_names_but_preserve_literal_contracts(self):
        one=self.evidence("memoria=False\n")
        two=self.evidence("possoAbrir=False\n")
        wrong=self.evidence("possoAbrir=True\n")
        self.assertEqual(one["symbols"][0]["definitions"],two["symbols"][0]["definitions"])
        self.assertNotEqual(one["symbols"][0]["definitions"],wrong["symbols"][0]["definitions"])
        large=self.evidence("texto="+repr("private-source-body"*10000)+"\n")
        self.assertNotIn("private-source-body",json.dumps(large))
        self.assertLess(len(json.dumps(large)),2000)

    def test_generator_and_walrus_bindings_use_native_storage(self):
        facts=self.evidence("x=[1,2]\nvalues=(x for x in x)\nafter=x\n")
        self.assertEqual(facts["status"],"complete")
        memories=[b for b in facts["symbols"] if b["name"]=="x"]
        self.assertEqual(len(memories),2)
        self.assertEqual(next(b for b in memories if b["scope"]=="s0")["reads"],2)
        facts=self.evidence("def run():\n    values=[(seen:=x) for x in range(3)]\n    return seen\n")
        self.assertEqual(facts["status"],"complete")
        seen=next(b for b in facts["symbols"] if b["name"]=="seen")
        self.assertEqual(next(scope for scope in facts["scopes"] if scope["id"]==seen["scope"])["kind"],"function")
        self.assertEqual(seen["reads"],1)

    def test_function_and_parameter_alpha_names_preserve_compact_syntax(self):
        one=self.evidence("def calcular(valor): return valor*2\n")
        two=self.evidence("def dobrar(numero): return numero*2\n")
        left=next(b for b in one["symbols"] if b["name"]=="calcular")
        right=next(b for b in two["symbols"] if b["name"]=="dobrar")
        self.assertEqual(left["definitions"],right["definitions"])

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
    try:
        unittest.main()
    finally:
        pathlib.Path("python-bindings-fixtures.json").write_text(json.dumps(OUTCOMES,ensure_ascii=True,separators=(",",":")),encoding="utf-8")
