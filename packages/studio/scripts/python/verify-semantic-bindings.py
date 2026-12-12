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
ROLE_CASES = []

class BindingEvidence(unittest.TestCase):
    def evidence(self, source, path="main.py"):
        encoded = source if isinstance(source, bytes) else source.encode("utf-8")
        result = json.loads(NAMESPACE["PythonLanguageService"](json.dumps(LIMITS)).request(json.dumps({"operation":"structure","path":path,"bytesBase64":base64.b64encode(encoded).decode("ascii")})))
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

    def test_import_origins_and_definition_occurrence_scopes_are_explicit(self):
        facts=self.evidence("import package.child, turtle as art\nfrom turtle import forward as walk\nfrom . import owned\nfrom turtle import *\ndef run(value):\n    global memory\n    memory=value\n")
        self.assertEqual(facts["version"],2)
        self.assertEqual(facts["issues"],["star-import"])
        self.assertEqual([item["kind"] for item in facts["imports"]],["module","module","member","member","star"])
        self.assertEqual(facts["imports"][0]["bound"],"root")
        self.assertEqual(facts["imports"][1]["bound"],"module")
        self.assertEqual(facts["imports"][2]["imported"],"forward")
        self.assertIsNone(facts["imports"][3]["module"])
        self.assertEqual(facts["imports"][3]["level"],1)
        memory=next(item for item in facts["symbols"] if item["name"]=="memory")
        self.assertEqual(memory["scope"],"s0")
        self.assertNotEqual(memory["definitions"][0]["scope"],"s0")

    def test_bound_member_paths_are_separate_native_tokens_not_literal_hashes(self):
        one=self.evidence("import helper as box\ndef run(x): return box.left(x)\n")
        two=self.evidence("import helper as box\ndef run(x): return box.right(x)\n")
        self.assertIn("accesses",one)
        self.assertEqual(one["accesses"]["version"],1)
        self.assertEqual([a["path"] for a in one["accesses"]["items"]],[["left"]])
        self.assertEqual([a["path"] for a in two["accesses"]["items"]],[["right"]])
        first=next(b for b in one["symbols"] if b["name"]=="run")
        second=next(b for b in two["symbols"] if b["name"]=="run")
        self.assertEqual(first["definitions"],second["definitions"])
        self.assertTrue(any(kind=="access" for kind,_ in first["definitions"][0]["tokens"]))

    def test_member_accesses_keep_shadowed_roots_and_native_read_write_modes(self):
        facts=self.evidence("import helper as box\ndef run(box): return box.value\nbox.value=1\nbox.value+=1\ndel box.value\n")
        accesses=facts["accesses"]["items"]
        # Assignment/deletion without a declared binding is not a role definition;
        # the module access inventory still retains these native operations.
        self.assertEqual({item["mode"] for item in accesses},{"read","write","update","delete"})
        symbols={s["id"]:s for s in facts["symbols"]}
        roots=[symbols[item["binding"]] for item in accesses]
        self.assertEqual({s["scope"]=="s0" for s in roots},{True,False})
        self.assertTrue(all(item["scope"] in {s["id"] for s in facts["scopes"]} for item in accesses))

    def test_role_resolver_native_fixtures(self):
        def case(identity, models, source, name, kind="variable", target=None, status="mapped", observed=None, args=None, path="main.py", extra=None, model_extra=None):
            current=[{"path":path,"bindings":self.evidence(source,path)}]
            if extra:
                current.extend({"path":p,"bindings":self.evidence(code,p)} for p,code in extra.items())
            ROLE_CASES.append({"id":identity,"current":current,"references":[[{"path":path,"bindings":self.evidence(model,path)}, *[{"path":p,"bindings":self.evidence(code,p)} for p,code in (model_extra or {}).items()]] for model in models],"source":source,"request":{"file":path,"name":name,"kind":kind},"expected":{"status":status,"name":target,"observed":observed,"args":args}})
        case("renamed-memory",["hasKey=False\n"],"canOpen=False\n","hasKey",target="canOpen",observed=False)
        case("incorrect-value-is-still-only-a-target",["hasKey=False\n"],"canOpen=True\n","hasKey",target="canOpen",observed=True)
        case("different-correct-algorithm",["def double(n): return n*2\n"],"def twice(x): return x+x\n","double","function","twice",observed=8,args=[4])
        case("different-wrong-algorithm",["def double(n): return n*2\n"],"def twice(x): return x*3\n","double","function","twice",observed=12,args=[4])
        case("distinct-function-literals",["def double(n): return n*2\ndef triple(n): return n*3\n"],"def three(x): return x*3\ndef two(x): return x*2\n","double","function","two",observed=8,args=[4])
        case("local-shadow-is-not-module-storage",["hasKey=False\n"],"def run(hasKey): return hasKey\n","hasKey",status="absent")
        case("ambiguous-memories",["hasKey=False\n"],"one=False\ntwo=False\n","hasKey",status="unresolved")
        case("original-name-is-not-a-tiebreaker",["hasKey=False\n"],"hasKey=False\nother=False\n","hasKey",status="unresolved")
        case("literal-anchor",["hasKey=False\n"],"score=1\nready=False\n","hasKey",target="ready",observed=False)
        case("alpha-parameter",["def calculate(value): return value*2\n"],"def compute(number): return number*2\n","calculate","function","compute",observed=6,args=[3])
        case("captured-definition-is-not-a-local-alpha-signature",["def setup(x):\n    global memory\n    memory=x\n"],"def setup(x):\n    global left,right\n    left=x\n    right=x\n","memory",status="unresolved")
        case("author-rename-between-snapshots",["hasKey=False\n","canOpen=False\n"],"ready=False\n","hasKey",target="ready",observed=False)
        case("coexisting-author-roles-never-collapse",["hasKey=False\nflower=False\n","hasKey=False\nflower=False\n"],"ready=False\n","hasKey",status="unresolved")
        case("public-module-alias",["import turtle as drawing\n"],"import turtle as art\n","drawing","import","art")
        case("public-member-alias",["from turtle import forward as move\n"],"from turtle import forward as walk\n","move","import","walk")
        case("multi-import-alias",["import turtle as drawing, math as numbers\n"],"import math as maths, turtle as art\n","drawing","import","art")
        case("nfkc-identifiers",["K=False\n"],"ready=False\n","K",target="ready",observed=False)
        case("dependency-binds-two-identical-memories",["key=False\nflower=False\ndef read(): return key\n"],"b=False\na=False\ndef look(): return a\n","key",target="a",observed=False)
        case("missing-author-role-is-inconclusive",["other=False\n"],"ready=False\n","hasKey",status="unresolved")
        case("dynamic-namespace-is-inconclusive",["hasKey=False\n"],"globals()['ready']=False\n","hasKey",status="unresolved")
        case("unknown-star-is-inconclusive",["hasKey=False\n"],"from unknown import *\nready=False\n","hasKey",status="unresolved")
        case("stub-does-not-impersonate-runtime-module",["hasKey=False\n"],"pass\n","hasKey",status="absent",extra={"main.pyi":"hasKey: bool=False\n"})
        case("unused-generic-stub-does-not-veto-runtime-role",["hasKey=False\n"],"ready=False\n","hasKey",target="ready",observed=False,extra={"typing.pyi":"def hint[T](value:T)->T: ...\n"})
        case("empty-program-has-no-memory",["hasKey=False\n"],"","hasKey",status="absent")
        private="".join("a"+str(i)+"=False\n" for i in range(700))
        child="".join("b"+str(i)+"=False\n" for i in range(700))
        case("ambiguous-unrelated-memories-stay-linear",[private+"def calculate(n): return n*2\n"],child+"def twice(x): return x*2\n","calculate","function","twice",observed=8,args=[4])
        case("recursive-private-function",["def count(n): return 0 if n==0 else count(n-1)+1\n"],"def steps(value): return 0 if value==0 else steps(value-1)+1\n","count","function","steps",observed=4,args=[4])
        case("renamed-member-in-function-body",["import helper as tools\ndef first(x): return tools.double(x)\ndef other(x): return tools.triple(x)\n"],"import helper as box\ndef three(x): return box.triplo(x)\ndef two(x): return box.dobrar(x)\n","first","function","two",extra={"helper.py":"def triplo(x): return x*3\ndef dobrar(x): return x*2\n"},model_extra={"helper.py":"def double(n): return n*2\ndef triple(n): return n*3\n"})


        # Local attribute paths preserve their literal API/property contract, but
        # the lexical root is alpha-bound to the native parameter/local binding.
        # Multiple functions force structural disambiguation, not sole-target fallback.
        case("local-attribute-root-renamed",["def horizontal(actor): return actor.real\ndef vertical(actor): return actor.imag\n"],"def second(sprite): return sprite.imag\ndef first(sprite): return sprite.real\n","horizontal","function","first",observed=9,args=[9])
        case("local-method-root-renamed",["def trim(text): return text.strip()\ndef fold(text): return text.lower()\n"],"def small(words): return words.lower()\ndef clean(words): return words.strip()\n","trim","function","clean",observed="AbC",args=[" AbC "])
        case("local-two-parameters-coherent",["def gap(left,right): return left.real-right.real\ndef total(left,right): return left.real+right.real\n"],"def add(one,two): return one.real+two.real\ndef distance(one,two): return one.real-two.real\n","gap","function","distance",observed=5,args=[9,4])
        case("local-two-parameters-incoherent",["def gap(left,right): return left.real-right.real\ndef total(left,right): return left.real+right.real\n"],"def gap(one,two): return one.real-one.real\ndef total(one,two): return one.real+one.real\n","gap","function",status="unresolved")
        case("local-property-contract-not-renamed",["def horizontal(actor): return actor.real\ndef vertical(actor): return actor.imag\n"],"def horizontal(sprite): return sprite.numerator\ndef vertical(sprite): return sprite.denominator\n","horizontal","function",status="unresolved")
        case("local-shadowed-root-distinct",["def outer(first,second):\n    def read(first): return first.real\n    return read(second)+first.imag\ndef other(first,second):\n    def read(first): return first.imag\n    return read(second)+first.real\n"],"def decoy(one,two):\n    def inner(one): return one.imag\n    return inner(two)+one.real\ndef correct(one,two):\n    def inner(one): return one.real\n    return inner(two)+one.imag\n","outer","function","correct",observed=4,args=[9,4])
        case("local-mutation-mode-preserved",["def replace(actor): actor.value=1\ndef increment(actor): actor.value+=1\n"],"def grow(sprite): sprite.value+=1\ndef reset(sprite): sprite.value=1\n","replace","function","reset")
        case("local-duplicate-access-remains-ambiguous",["def horizontal(actor): return actor.real\ndef vertical(actor): return actor.imag\n"],"def horizontal(sprite): return sprite.real\ndef duplicate(sprite): return sprite.real\n","horizontal","function",status="unresolved")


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
        pathlib.Path("python-role-fixtures.json").write_text(json.dumps(ROLE_CASES,ensure_ascii=True,separators=(",",":")),encoding="utf-8")
