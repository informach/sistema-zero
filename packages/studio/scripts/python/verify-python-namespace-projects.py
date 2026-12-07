"""GitHub-only multi-file declaration projections and isolated LEARNER observations.
No teacher/model programs, answers or expected metadata enter the child interpreter.
"""
import base64
import contextlib
import importlib
import io
import json
import os
import pathlib
import runpy
import subprocess
import sys
import tempfile
import types

assert os.environ.get("GITHUB_ACTIONS") == "true", "Native project proof runs on GitHub only."
assert sys.version_info[:3] == (3,14,2), sys.version


def observe():
    payload=json.load(sys.stdin)
    with tempfile.TemporaryDirectory(prefix="sz-native-namespace-") as temporary:
        root=pathlib.Path(temporary)/"project"
        sdk=pathlib.Path(temporary)/"sdk"
        root.mkdir();sdk.mkdir()
        for folder, sources in [(root,payload["sources"]),(sdk,payload["sdkSources"])]:
            for name, text in sources.items():
                target=folder/name
                target.parent.mkdir(parents=True,exist_ok=True)
                target.write_text(text,encoding="utf-8")
        for directory in payload["directories"]:(root/directory).mkdir(parents=True,exist_ok=True)
        entry=root/payload["entrypoint"]
        sys.path[:0]=[str(entry.parent),str(sdk)]
        os.chdir(root)
        main=types.ModuleType("__main__")
        main.__file__=str(entry);main.__package__=None;main.__spec__=None
        sys.modules["__main__"]=main
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                for name in payload["preloaded"]:importlib.import_module(name)
                for alias in payload["cacheAliases"]:sys.modules[alias["name"]]=sys.modules[alias["module"]]
                for item in payload["mainGlobals"]:
                    module=importlib.import_module(item["target"]["module"])
                    main.__dict__[item["name"]]=module if item["target"]["member"] is None else getattr(module,item["target"]["member"])
                exec(compile(entry.read_bytes(),str(entry),"exec",dont_inherit=True,optimize=0),main.__dict__)
                def value(query):
                    owner=sys.modules[query["module"]]
                    for name in query["path"][:-1]:owner=getattr(owner,name)
                    return owner,getattr(owner,query["path"][-1])
                for action in payload["actions"]:
                    _owner, function=value(action)
                    function(*action["args"])
                results=[]
                for query in payload["probes"]:
                    try:
                        owner, item=value(query)
                        owner_file=getattr(owner,"__file__",None)
                        own_file=str(pathlib.Path(owner_file).relative_to(root)) if owner_file and pathlib.Path(owner_file).is_relative_to(root) else None
                        result={"found":True,"storage":{"module":owner.__name__,"file":own_file,"name":query["path"][-1]},"identity":None}
                        if isinstance(item,types.ModuleType):
                            result["identity"]={"kind":"module","module":item.__name__}
                        elif callable(item) and hasattr(item,"__module__"):
                            source=getattr(getattr(item,"__code__",None),"co_filename",None)
                            original=str(pathlib.Path(source).relative_to(root)) if source and pathlib.Path(source).is_relative_to(root) else None
                            result["identity"]={"kind":"declaration" if original else "external","module":item.__module__,"name":item.__name__}
                            if original:result["identity"]["file"]=original
                        if "args" in query:item=item(*query["args"])
                        if item is None or type(item) in (bool,int,float,str,list,tuple,dict):result["value"]=item
                        results.append(result)
                    except BaseException as error:results.append({"found":False,"error":str(error)[:1000]})
        except BaseException as error:
            print(json.dumps({"startupError":str(error)[:1000],"results":[]}));return
        print(json.dumps({"results":results},ensure_ascii=True,allow_nan=False))

if "--observe" in sys.argv:
    observe();raise SystemExit(0)

support=runpy.run_path(str(pathlib.Path(__file__).with_name("verify-python-namespace.py")))
SERVICE=support["NAMESPACE"]["PythonLanguageService"](json.dumps(support["LIMITS"]))
PIN="a"*64
CASES=[]

def sdk_module(name,members=(),kind="module",preloaded=False,star="public"):
    return {"name":name,"kind":kind,"preloaded":preloaded,"members":[{"name":item,"module":None} if isinstance(item,str) else item for item in members] if members is not None else None,"starExports":star}

def probe(path,observed=...,module="__main__",storage=None,origin=None,args=None,status="candidate",answer=...,passed=True):
    value={"module":module,"path":path.split('.'),"status":status}
    if storage is not None:value["storage"]=storage
    if origin is not None:value["origin"]=origin
    if args is not None:value["args"]=args
    if observed is not ...:value["observed"]=observed
    if answer is not ...:value["answer"]=answer
    if not passed:value["passed"]=False
    return value

def slot(module,file,name):return {"module":module,"file":file,"name":name}
def origin(module,file,name,event=None):
    result={"kind":"declaration","module":module,"file":file,"name":name}
    if event is not None:result["event"]=event
    return result

def case(identity,sources,probes,entrypoint="main.py",sdk_sources=None,modules=None,main_globals=None,builtins=None,directories=None,actions=None,error=False,drop_namespace=(),run=True,cache_aliases=None):
    facts=[]
    for name,source in sources.items():
        row={"path":name}
        if name.endswith((".py",".pyi")):
            result=json.loads(SERVICE.request(json.dumps({"operation":"structure","path":name,"bytesBase64":base64.b64encode(source.encode("utf-8")).decode("ascii")})))
            assert result["ok"] and not result["diagnostics"],(identity,name,result)
            row["bindings"]=result["structure"]["bindings"]
            if name in drop_namespace:row["bindings"].pop("namespace")
        facts.append(row)
    contract={"runtimeManifestSha256":PIN,"projectRevision":"b"*64,"modules":modules or [],"mainGlobals":main_globals or [],"builtins":builtins or []}
    if cache_aliases is not None:contract["cacheAliases"]=cache_aliases
    value={"id":identity,"input":{"revision":"b"*64,"runtimeManifestSha256":PIN,"compilerFeatures":["python-public-namespace-v1"],"entrypoint":entrypoint,"files":facts,"directories":directories or [],"sdk":contract},"probes":probes,"analysisError":error}
    if run:
        # Host expected answers/metadata and native facts are deliberately absent.
        payload={"entrypoint":entrypoint,"sources":sources,"sdkSources":sdk_sources or {},"directories":directories or [],"preloaded":[item["name"] for item in contract["modules"] if item["preloaded"]],"mainGlobals":contract["mainGlobals"],"cacheAliases":contract.get("cacheAliases",[]),"actions":actions or [],"probes":[{key:item[key] for key in ("module","path","args") if key in item} for item in probes]}
        completed=subprocess.run([sys.executable,"-I","-B",str(pathlib.Path(__file__).resolve()),"--observe"],input=json.dumps(payload),text=True,capture_output=True,timeout=8,check=True)
        value["observations"]=json.loads(completed.stdout)
    CASES.append(value)

case("from-alias",{"main.py":"from helpers import work as act\n","helpers.py":"def work(x): return x*2\n"},[probe("act",6,storage=slot("__main__","main.py","act"),origin=origin("helpers","helpers.py","work"),args=[3])])
case("module-alias",{"main.py":"import helpers as model\n","helpers.py":"def work(x): return x+1\n"},[probe("model.work",4,storage=slot("helpers","helpers.py","work"),origin=origin("helpers","helpers.py","work"),args=[3])])
case("wrong-result-is-not-a-namespace-verdict",{"main.py":"from helpers import work as act\n","helpers.py":"def work(x): return x+1\n"},[probe("act",4,args=[3],answer=6,passed=False)])
case("reexport",{"main.py":"from facade import act\n","facade.py":"from helpers import work as act\n","helpers.py":"def work(x): return x*2\n"},[probe("act",8,storage=slot("__main__","main.py","act"),origin=origin("helpers","helpers.py","work"),args=[4])])
case("relative-packages",{"main.py":"from package.child import act\n","package/__init__.py":"","package/child.py":"from .helpers import work as act\n","package/helpers.py":"def work(x): return x*2\n"},[probe("act",6,origin=origin("package.helpers","package/helpers.py","work"),args=[3])])
case("from-dot-import-child-during-package-init",{"main.py":"from package import helpers as model\n","package/__init__.py":"from . import helpers\n","package/helpers.py":"value=5\n"},[probe("model.value",5,storage=slot("package.helpers","package/helpers.py","value"))])
case("namespace-package",{"main.py":"import package.helpers as model\n","package/helpers.py":"value=7\n"},[probe("model.value",7,storage=slot("package.helpers","package/helpers.py","value"))])
case("star-private-and-default",{"main.py":"from helpers import *\n","helpers.py":"public=3\n_private=4\n"},[probe("public",3,storage=slot("__main__","main.py","public")),probe("_private",status="missing-declaration")])
case("star-literal-all-includes-private",{"main.py":"from helpers import *\n","helpers.py":"__all__=['_private']\npublic=3\n_private=4\n"},[probe("_private",4),probe("public",status="missing-declaration")])
case("star-empty-all",{"main.py":"from helpers import *\n","helpers.py":"__all__=[]\npublic=3\n"},[probe("public",status="missing-declaration")])
case("star-local-override-after",{"main.py":"from helpers import *\nvalue=8\n","helpers.py":"value=3\n"},[probe("value",8,origin=origin("__main__","main.py","value"))])
case("star-overrides-local-before",{"main.py":"value=8\nfrom helpers import *\n","helpers.py":"value=3\n"},[probe("value",3,origin=origin("helpers","helpers.py","value"))])
case("star-reexport",{"main.py":"from facade import act\n","facade.py":"from helpers import *\n","helpers.py":"def act(x): return x*2\n"},[probe("act",6,origin=origin("helpers","helpers.py","act"),args=[3])])
case("star-package-all-imports-child",{"main.py":"from package import *\n","package/__init__.py":"__all__=['helpers']\n","package/helpers.py":"value=9\n"},[probe("helpers.value",9,storage=slot("package.helpers","package/helpers.py","value"))])
case("from-value-copy-is-not-live-module-memory",{"main.py":"import helpers as h\nfrom helpers import value as copied\nh.value=True\n","helpers.py":"value=False\n"},[probe("copied",False,storage=slot("__main__","main.py","copied"),origin=origin("helpers","helpers.py","value"),answer=True,passed=False),probe("h.value",True,storage=slot("helpers","helpers.py","value"),origin={"kind":"unknown"})])
case("global-writes-retain-storage",{"main.py":"import helpers as h\nfrom helpers import value as copied\nh.change()\n","helpers.py":"value=False\ndef change():\n    global value\n    value=True\n"},[probe("copied",False,storage=slot("__main__","main.py","copied"),origin={"kind":"unknown"}),probe("h.value",True,storage=slot("helpers","helpers.py","value"),origin={"kind":"unknown"})])
case("function-occurrences-do-not-collapse",{"main.py":"def f(): return 1\nold=f\ndef f(): return 2\nnew=f\n"},[probe("old",1,origin=origin("__main__","main.py","f",0),args=[]),probe("new",2,origin=origin("__main__","main.py","f",2),args=[])])
case("function-copy-before-module-rebind",{"main.py":"import helpers as h\nold=h.work\ndef replacement(): return 2\nh.work=replacement\n","helpers.py":"def work(): return 1\n"},[probe("old",1,origin=origin("helpers","helpers.py","work"),args=[]),probe("h.work",2,origin={"kind":"unknown"},args=[])])
case("package-before-same-named-file",{"main.py":"import package as p\n","package/__init__.py":"value=1\n","package.py":"value=2\n"},[probe("p.value",1,storage=slot("package","package/__init__.py","value"))])
case("file-before-namespace-directory",{"main.py":"import package as p\n","package.py":"value=2\n","package/other.py":"value=1\n"},[probe("p.value",2,storage=slot("package","package.py","value"))])
case("subdirectory-entry-search-root",{"src/main.py":"import helpers as h\n","src/helpers.py":"value=1\n","helpers.py":"value=2\n"},[probe("h.value",1,storage=slot("helpers","src/helpers.py","value"))],entrypoint="src/main.py")
case("root-file-not-implicitly-on-search-path",{"src/main.py":"import helpers as h\n","helpers.py":"value=2\n"},[],entrypoint="src/main.py",error=True)
case("stubs-not-runtime",{"main.py":"import helpers as h\n","helpers.pyi":"value:int\n"},[],error=True)
case("asset-only-directory-is-namespace",{"main.py":"import gallery as g\n","gallery/image.png":"not-an-importable-source"},[probe("g",origin={"kind":"module","module":"gallery"})])
case("explicit-empty-directory-is-namespace",{"main.py":"import empty as e\n"},[probe("e",origin={"kind":"module","module":"empty"})],directories=["empty"])
case("same-file-main-and-imported-instance",{"main.py":"import main as normal\nvalue=0\ndef change():\n    global value\n    value+=1\n"},[probe("value",0,storage=slot("__main__","main.py","value")),probe("normal.value",1,storage=slot("main","main.py","value"))],actions=[{"module":"__main__","path":["normal","change"],"args":[]}])
case("plain-cycle-module-aliases",{"main.py":"import first as one\n","first.py":"import second\nvalue=1\n","second.py":"import first\nvalue=2\n"},[probe("one.second.value",2,storage=slot("second","second.py","value")),probe("one.second.first.value",1,storage=slot("first","first.py","value"))])
case("cycle-captures-earlier-value",{"main.py":"import first as one\n","first.py":"value=1\nimport second\nvalue=2\n","second.py":"from first import value as copied\n"},[probe("one.value",2),probe("one.second.copied",1,storage=slot("second","second.py","copied"),origin=origin("first","first.py","value",0))])
case("partial-cycle-missing-member-is-inconclusive",{"main.py":"import first\n","first.py":"from second import value\n","second.py":"from first import value\nvalue=1\n"},[],error=True)
case("parent-initializer-does-not-load-child-twice",{"main.py":"import package.child\n","package/__init__.py":"from . import child\nchild.value=9\n","package/child.py":"value=1\n"},[probe("package.child.value",9,origin={"kind":"unknown"})])
case("shadowed-package-child-alias-is-inconclusive",{"main.py":"import package.child as c\n","package/__init__.py":"from . import child\nchild=5\n","package/child.py":"value=1\n"},[],error=True)
case("public-child-binding-prevents-extra-import",{"main.py":"from package import child\n","package/__init__.py":"child=5\n","package/child.py":"raise RuntimeError('unused-child-must-not-run')\n"},[probe("child",5,origin=origin("package","package/__init__.py","child"))])
case("unused-old-evidence-does-not-veto",{"main.py":"value=1\n","unused.py":"value=2\n","types.pyi":"value:int\n"},[probe("value",1)],drop_namespace=["unused.py","types.pyi"])
case("reached-old-evidence-is-inconclusive",{"main.py":"import helper\n","helper.py":"value=2\n"},[],drop_namespace=["helper.py"],error=True)
case("dynamic-all-direct-member-still-known",{"main.py":"from helpers import value\n","helpers.py":"__all__=['value']; __all__.append('other')\nvalue=1\nother=2\n"},[probe("value",1)])
case("dynamic-all-star-is-inconclusive",{"main.py":"from helpers import *\n","helpers.py":"__all__=['value']; __all__.append('other')\nvalue=1\nother=2\n"},[],error=True)
case("package-metadata-rebinding-is-inconclusive",{"main.py":"__package__='elsewhere'\nvalue=1\n"},[],error=True)
case("unicode-imported-symbols",{"main.py":"from helper import ação as escolha\n","helper.py":"def ação(número): return número*2\n"},[probe("escolha",6,origin=origin("helper","helper.py","ação"),args=[3])])
case("sdk-path-module-loses-to-own-module",{"main.py":"import atlas as a\n","atlas.py":"value=1\n"},[probe("a.value",1,storage=slot("atlas","atlas.py","value"))],sdk_sources={"atlas.py":"value=2\n"},modules=[sdk_module("atlas",["value"])])
case("preloaded-sdk-wins-own-file",{"main.py":"import sys as state\n","sys.py":"raise RuntimeError('shadow-file-must-not-execute')\n"},[probe("state",origin={"kind":"module","module":"sys"})],modules=[sdk_module("sys",None,preloaded=True,star=None)])
case("later-sdk-regular-package-wins-own-namespace-portion",{"main.py":"import atlas as a\n","atlas/local.py":"value=1\n"},[probe("a.value",2,storage=slot("atlas",None,"value"),origin={"kind":"external","module":"atlas","name":"value"})],sdk_sources={"atlas/__init__.py":"value=2\n"},modules=[sdk_module("atlas",["value"],kind="package")])
case("namespace-portions-merge",{"main.py":"from atlas import local, remote\n" ,"atlas/local.py":"value=1\n"},[probe("local.value",1,storage=slot("atlas.local","atlas/local.py","value")),probe("remote.value",2,storage=slot("atlas.remote",None,"value"))],sdk_sources={"atlas/remote.py":"value=2\n"},modules=[sdk_module("atlas",[],kind="namespace"),sdk_module("atlas.remote",["value"])])
case("sdk-child-not-visible-under-own-regular-package",{"main.py":"from atlas import remote\n","atlas/__init__.py":"value=1\n"},[],sdk_sources={"atlas/__init__.py":"","atlas/remote.py":"value=2\n"},modules=[sdk_module("atlas",[],kind="package"),sdk_module("atlas.remote",["value"])],error=True)
case("sdk-star-explicit-contract",{"main.py":"from atlas import *\n"},[probe("act",6,args=[3],origin={"kind":"external","module":"atlas","name":"act"})],sdk_sources={"atlas.py":"__all__=['act']\ndef act(x): return x*2\n"},modules=[sdk_module("atlas",["act"],star=["act"])])
case("sdk-star-unknown-is-inconclusive",{"main.py":"from atlas import *\n"},[],sdk_sources={"atlas.py":"value=1\n"},modules=[sdk_module("atlas",["value"],star=None)],error=True)
case("sdk-explicit-empty-all-with-opaque-members",{"main.py":"from atlas import *\nvalue=1\n"},[probe("value",1)],sdk_sources={"atlas.py":"__all__=[]\nother=2\n"},modules=[sdk_module("atlas",None,star=[])])
case("sdk-main-injection-before-author-override",{"main.py":"saved=Actor\nActor=7\n"},[probe("saved","hero",args=["hero"],origin={"kind":"external","module":"actors","name":"Actor"}),probe("Actor",7,origin=origin("__main__","main.py","Actor"))],sdk_sources={"actors.py":"def Actor(name): return name\n"},modules=[sdk_module("actors",["Actor"])],main_globals=[{"name":"Actor","target":{"module":"actors","member":"Actor"}}])
case("builtin-alias-before-module-shadow",{"main.py":"size=len\nlen=7\n"},[probe("size",2,args=[[1,2]],origin={"kind":"external","module":"builtins","name":"len"}),probe("len",7)],modules=[sdk_module("builtins",["len"],preloaded=True,star=None)],builtins=[{"name":"len","target":{"module":"builtins","member":"len"}}])

case("root-sdk-alias-cannot-hide-import-state-change",{"main.py":"import sys\nhandle=sys\nhandle.path.append('unused-path')\nvalue=1\n"},[],modules=[sdk_module("sys",None,preloaded=True,star=None)],error=True)
case("root-imported-builtin-alias-cannot-hide-exec",{"main.py":"from builtins import exec as run\nexecute=run\nexecute('value=1')\n"},[],modules=[sdk_module("builtins",["exec"],preloaded=True,star=None)],error=True)
case("project-package-path-mutation-is-inconclusive",{"main.py":"import package as p\np.__path__.append('unused-path')\n","package/__init__.py":"value=1\n"},[],error=True)

case("cached-sdk-alias-retains-actual-module-identity",{"main.py":"import os.path as paths\nfrom os.path import join as combine\n"},[probe("paths",origin={"kind":"module","module":"posixpath"}),probe("combine","a/b",args=["a","b"],origin={"kind":"external","module":"posixpath","name":"join"})],modules=[sdk_module("os",[{"name":"path","module":"posixpath"}],preloaded=True,star=None),sdk_module("posixpath",["join"],preloaded=True,star=None)],cache_aliases=[{"name":"os.path","module":"posixpath"}])

case("preloaded-namespace-overlap-is-not-guessed",{"main.py":"from atlas import remote\n","atlas/remote.py":"value=1\n"},[],sdk_sources={"atlas/remote.py":"value=2\n"},modules=[sdk_module("atlas",[],kind="namespace",preloaded=True),sdk_module("atlas.remote",["value"])],error=True)

assert len(CASES)>=45
pathlib.Path("python-namespace-project-fixtures.json").write_text(json.dumps(CASES,ensure_ascii=True,separators=(",",":")),encoding="utf-8")
print(json.dumps({"nativeNamespaceProjects":len(CASES),"actualIsolatedLearnerExecutions":sum("observations" in value for value in CASES),"reports":sum("bindings" in file for value in CASES for file in value["input"]["files"])}))
