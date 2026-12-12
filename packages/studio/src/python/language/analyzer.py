"""CPython syntax service. Source is data; no learner imports or code are executed."""
import ast
import base64
import binascii
import io
import json
import hashlib
import symtable
import sys
import re
import tokenize
import types
import typing
import unicodedata
import warnings
from array import array


class AnalysisLimitError(ValueError):
    pass


class PythonLanguageService:
    def __init__(self, limits_json):
        self.limits = json.loads(limits_json)
        self.classes = {
            name: value for name, value in vars(ast).items()
            if isinstance(value, type) and issubclass(value, ast.AST)
            and hasattr(value, "_field_types")
        }

    def request(self, request_json):
        if len(request_json.encode("utf-8")) > self.limits["requestBytes"]:
            raise AnalysisLimitError("A solicitação de análise excede o limite.")
        request = json.loads(request_json)
        try:
            if request["operation"] == "parse":
                result = self.parse(request["source"], request["path"], request.get("compilable", False))
            elif request["operation"] == "compile":
                result = self.compile_bytes(request["bytesBase64"], request["path"])
            elif request["operation"] == "structure":
                result = self.compile_bytes(request["bytesBase64"], request["path"], structure=True)
            elif request["operation"] == "render":
                result = self.render(request["node"])
            else:
                raise ValueError("Operação de análise desconhecida.")
        except (ValueError, TypeError, SyntaxError, RecursionError, OverflowError, MemoryError) as error:
            result = {"ok": False, "message": str(error)[:2000]}
        encoded = json.dumps(result, ensure_ascii=True, allow_nan=False, separators=(",", ":"))
        if len(encoded) > self.limits["responseBytes"]:
            return json.dumps({"ok": False, "message": "O resultado da análise excede o limite."})
        return encoded

    def compile_bytes(self, encoded, path, structure=False):
        if not isinstance(path, str) or len(path) > 512:
            raise ValueError("Caminho inválido.")
        if not isinstance(encoded, str) or len(encoded) > ((self.limits["sourceBytes"] + 2) // 3) * 4:
            raise AnalysisLimitError("O arquivo excede o limite de compilação.")
        try:
            source = base64.b64decode(encoded, validate=True)
        except (ValueError, binascii.Error):
            raise ValueError("Bytes Python inválidos.") from None
        if len(source) > self.limits["sourceBytes"]:
            raise AnalysisLimitError("O arquivo excede o limite de compilação.")
        diagnostics = []
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", SyntaxWarning)
                # Use the exact bytes passed to the executor, including BOM and PEP 263.
                # The code object is discarded; learner imports/code are never executed.
                compile(source, path, "exec", dont_inherit=True, optimize=0)
        except (SyntaxError, ValueError) as error:
            diagnostics = [{"kind": "syntax", "message": str(error)[:2000]}]
        result = {"ok": True, "compiledBytes": True, "diagnostics": diagnostics}
        if structure and not diagnostics:
            # This second compile produces an AST from the SAME bytes, after
            # symbol-table validation. Neither pass imports or executes learner code.
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", SyntaxWarning)
                tree = compile(source, path, "exec", flags=ast.PyCF_ONLY_AST,
                               dont_inherit=True, optimize=0)
            result["structure"] = self.structure_facts(tree, source, path)
        return result

    def structure_facts(self, tree, source, path):
        limits = self.limits.get("structure")
        if not isinstance(limits, dict):
            raise ValueError("Esta distribuição não oferece fatos estruturais Python.")
        assigned, functions, calls = set(), set(), set()
        names_count = 0

        def add(target, value, maximum):
            nonlocal names_count
            if value in target:
                return
            if not isinstance(value, str) or not value or len(value.encode("utf-16-le")) // 2 > maximum:
                raise AnalysisLimitError("Um nome excede o limite estrutural Python.")
            if len(target) >= limits["namesPerCategory"] or names_count >= limits["names"]:
                raise AnalysisLimitError("Há nomes demais na estrutura Python.")
            target.add(value)
            names_count += 1

        def target_name(value):
            parts = []
            while isinstance(value, ast.Attribute):
                parts.append(value.attr)
                if len(parts) > limits["depth"]:
                    raise AnalysisLimitError("Uma chamada excede a profundidade estrutural Python.")
                value = value.value
            if not isinstance(value, ast.Name):
                return None
            parts.append(value.id)
            return ".".join(reversed(parts))

        count, uses_loop, uses_conditional = 0, False, False
        # Iterator stack bounds memory by depth; no recursive visitor or full AST encoding.
        stack = [iter((tree,))]
        while stack:
            try:
                node = next(stack[-1])
            except StopIteration:
                stack.pop()
                continue
            count += 1
            if count > limits["nodes"]:
                raise AnalysisLimitError("Há nós demais na estrutura Python.")
            if isinstance(node, (ast.For, ast.AsyncFor, ast.While, ast.comprehension)):
                uses_loop = True
            if isinstance(node, (ast.If, ast.IfExp, ast.Match)) or (
                isinstance(node, ast.comprehension) and node.ifs
            ):
                uses_conditional = True
            binding = None
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store):
                binding = node.id
            elif isinstance(node, ast.arg):
                binding = node.arg
            elif isinstance(node, (ast.TypeVar, ast.ParamSpec, ast.TypeVarTuple)):
                binding = node.name
            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                binding = node.name
                if not isinstance(node, ast.ClassDef):
                    add(functions, node.name, limits["nameChars"])
            elif isinstance(node, (ast.ExceptHandler, ast.MatchAs, ast.MatchStar)):
                binding = node.name
            elif isinstance(node, ast.MatchMapping):
                binding = node.rest
            if binding:
                add(assigned, binding, limits["nameChars"])
            if isinstance(node, (ast.Import, ast.ImportFrom)):
                for alias in node.names:
                    if alias.name != "*":
                        add(assigned, alias.asname or (
                            alias.name.split(".")[0] if isinstance(node, ast.Import) else alias.name
                        ), limits["nameChars"])
            if isinstance(node, ast.Call):
                name = target_name(node.func)
                if name:
                    add(calls, name, limits["callTargetChars"])
            if len(stack) >= limits["depth"]:
                raise AnalysisLimitError("A estrutura Python excede a profundidade permitida.")
            stack.append(ast.iter_child_nodes(node))
        result = {
            "version": 2, "nodesVisited": count,
            "usesLoop": uses_loop, "usesConditional": uses_conditional,
            "assignedNames": sorted(assigned), "definedFunctions": sorted(functions),
            "callTargets": sorted(calls),
            "bindings": PythonBindingEvidence(source, path, tree, limits).extract(),
        }
        if len(json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode("utf-8")) > limits["evidenceBytes"]:
            raise AnalysisLimitError("A evidência estrutural Python excede o limite.")
        return result

    def parse(self, source, path, compilable=False):
        if not isinstance(compilable, bool):
            raise ValueError("Modo de validação inválido.")
        if not isinstance(source, str) or len(source.encode("utf-8")) > self.limits["sourceBytes"]:
            raise AnalysisLimitError("O arquivo excede o limite de análise visual.")
        if not isinstance(path, str) or len(path) > 512:
            raise ValueError("Caminho inválido.")
        # Do not normalize the source: CRLF, comments and all opaque syntax survive.
        lines = re.findall(r"[^\r\n]*(?:\r\n|\r|\n|$)", source)
        if not lines:
            lines = [""]
        offsets = [0]
        for line in lines:
            offsets.append(offsets[-1] + len(line.encode("utf-16-le")) // 2)
        utf16_source = source.encode("utf-16-le")
        column_maps = {}

        def columns(line):
            if line not in column_maps:
                codepoints = array('I', [0])
                utf8 = array('I', [0])
                units = 0
                for character in lines[line - 1]:
                    code = ord(character)
                    width = 1 if code <= 0x7f else 2 if code <= 0x7ff else 3 if code <= 0xffff else 4
                    units += 1 if code <= 0xffff else 2
                    codepoints.append(units)
                    for _ in range(width - 1):
                        utf8.append(0xffffffff)  # Not a valid UTF-8 boundary.
                    utf8.append(units)
                column_maps[line] = (codepoints, utf8)
            return column_maps[line]

        def position(line, column, byte_column=False):
            if line < 1:
                return 0
            if line > len(lines):
                return offsets[-1]
            text = lines[line - 1]
            # tokenize and SyntaxError use the universal-newline view. A column
            # after its single LF must advance over both original CRLF units.
            if not byte_column and text.endswith("\r\n") and column > len(text) - 2:
                column += 1
            codepoints, utf8 = columns(line)
            mapping = utf8 if byte_column else codepoints
            result = mapping[min(column, len(mapping) - 1)]
            if result == 0xffffffff:
                raise ValueError("O parser devolveu uma posição UTF-8 inválida.")
            return offsets[line - 1] + result

        def span(start_line, start_column, end_line, end_column, byte_column=False):
            start = position(start_line, start_column, byte_column)
            return {"start": start, "end": max(start, position(end_line, end_column, byte_column))}

        tokens = []
        try:
            normalized = source.replace("\r\n", "\n").replace("\r", "\n")
            for token in tokenize.generate_tokens(io.StringIO(normalized).readline):
                if len(tokens) >= self.limits["tokens"]:
                    raise AnalysisLimitError("O arquivo excede o limite de tokens.")
                token_range = span(*token.start, *token.end)
                token_text = utf16_source[token_range["start"] * 2:token_range["end"] * 2].decode("utf-16-le")
                tokens.append({"kind": tokenize.tok_name[token.type],
                               "text": token_text, "range": token_range})
        except (tokenize.TokenError, IndentationError, SyntaxError):
            # ast.parse below supplies the canonical syntax diagnostic. Partial
            # tokens are useful for highlighting but never replace a valid tree.
            pass
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", SyntaxWarning)
                tree = ast.parse(source, filename=path, type_comments=True, optimize=0)
                if compilable:
                    # Compilation checks symbol tables (duplicate parameters/global/nonlocal).
                    # The code object is discarded. No imports, annotations or learner code run.
                    compile(tree, path, "exec", dont_inherit=True, optimize=0)
        except (SyntaxError, ValueError) as error:
            line = getattr(error, "lineno", None) or 1
            column = max(0, (getattr(error, "offset", None) or 1) - 1)
            end_line = getattr(error, "end_lineno", None) or line
            end_column = max(column, (getattr(error, "end_offset", None) or column + 1) - 1)
            return {"ok": True, "tree": None, "tokens": tokens, "diagnostics": [{
                "kind": "syntax", "message": getattr(error, "msg", str(error))[:2000],
                "range": span(line, column, end_line, end_column),
            }]}

        count = 0

        def encode(value, depth=0):
            nonlocal count
            if depth > self.limits["depth"]:
                raise AnalysisLimitError("A estrutura Python excede a profundidade visual.")
            if isinstance(value, ast.AST):
                count += 1
                if count > self.limits["nodes"]:
                    raise AnalysisLimitError("O arquivo excede o limite de nós visuais.")
                node = {"kind": type(value).__name__, "id": str(count), "fields": {}}
                if getattr(value, "end_lineno", None) is not None:
                    node["range"] = span(value.lineno, value.col_offset,
                                         value.end_lineno, value.end_col_offset, True)
                node["fields"] = {key: encode(item, depth + 1) for key, item in ast.iter_fields(value)}
                return node
            if isinstance(value, list):
                return [encode(item, depth + 1) for item in value]
            if value is Ellipsis:
                return {"literal": "ellipsis", "value": ""}
            if isinstance(value, bytes):
                return {"literal": "bytes", "value": value.hex()}
            if isinstance(value, bool) or value is None or isinstance(value, str):
                return value
            if isinstance(value, int):
                return {"literal": "int", "value": str(value)}
            if isinstance(value, float):
                return {"literal": "float", "value": value.hex()}
            if isinstance(value, complex):
                return {"literal": "complex", "value": [value.real.hex(), value.imag.hex()]}
            raise TypeError("Valor AST não suportado.")

        result = {"ok": True, "tree": encode(tree), "tokens": tokens, "diagnostics": []}
        if compilable:
            result["compilable"] = True
        return result

    def render(self, encoded_node):
        count = 0

        def matches(value, expected):
            origin = typing.get_origin(expected)
            if origin in (types.UnionType, typing.Union):
                return any(matches(value, item) for item in typing.get_args(expected))
            if origin is list:
                return isinstance(value, list) and all(matches(item, typing.get_args(expected)[0]) for item in value)
            if expected is int:
                return type(value) is int
            return isinstance(value, expected)

        def decode(value, depth=0):
            nonlocal count
            if depth > self.limits["depth"]:
                raise AnalysisLimitError("A estrutura Python excede a profundidade visual.")
            if isinstance(value, list):
                if len(value) > self.limits["nodes"]:
                    raise AnalysisLimitError("Há itens demais na estrutura Python.")
                return [decode(item, depth + 1) for item in value]
            if isinstance(value, dict):
                if "literal" in value:
                    tag, raw = value["literal"], value["value"]
                    if tag == "int" and isinstance(raw, str):
                        return int(raw)
                    if tag == "float" and isinstance(raw, str):
                        return float.fromhex(raw)
                    if tag == "complex" and isinstance(raw, list) and len(raw) == 2:
                        return complex(float.fromhex(raw[0]), float.fromhex(raw[1]))
                    if tag == "bytes" and isinstance(raw, str):
                        return bytes.fromhex(raw)
                    if tag == "ellipsis" and raw == "":
                        return Ellipsis
                    raise ValueError("Literal Python inválido.")
                count += 1
                if count > self.limits["nodes"]:
                    raise AnalysisLimitError("Há nós demais na estrutura Python.")
                cls = self.classes.get(value.get("kind"))
                fields = value.get("fields")
                if cls is None or not isinstance(fields, dict) or set(fields) != set(cls._fields):
                    raise ValueError("Nó Python inválido.")
                decoded = {key: decode(item, depth + 1) for key, item in fields.items()}
                for key, item in decoded.items():
                    if not matches(item, cls._field_types[key]):
                        raise ValueError("Campo Python inválido: " + key)
                return cls(**decoded)
            if value is None or isinstance(value, (str, bool)):
                return value
            raise ValueError("Valor Python inválido.")

        tree = decode(encoded_node)
        if not isinstance(tree, (ast.mod, ast.stmt, ast.expr)):
            raise ValueError("A geração precisa de módulo, comando ou expressão.")
        source = ast.unparse(ast.fix_missing_locations(tree))
        if len(source.encode("utf-8")) > self.limits["sourceBytes"]:
            raise AnalysisLimitError("A fonte gerada excede o limite.")
        # Rendering malformed identifiers must not inject extra statements. Compare
        # normalized syntax after parsing; this never evaluates or imports it.
        mode = "eval" if isinstance(tree, ast.expr) else "exec"
        reparsed = ast.parse(source, mode=mode, type_comments=True, optimize=0)
        original = tree
        if isinstance(tree, ast.expr):
            original = ast.Expression(body=tree)
        elif isinstance(tree, ast.stmt):
            original = ast.Module(body=[tree], type_ignores=[])
        if ast.dump(original, include_attributes=False) != ast.dump(reparsed, include_attributes=False):
            raise ValueError("A estrutura não pode ser gerada sem alterar seu significado.")
        return {"ok": True, "source": source}


class PythonBindingEvidence:
    """Native compiler scopes + AST identities. Never import/execute learner code.

    CPython 3.14 inlines list/set/dict comprehensions in the public symbol table.
    Their AST-owned scopes remain distinct here, while generator expressions use
    their compiler scope. The first iterator always belongs to the outer scope.
    """
    def __init__(self, source, path, tree, limits):
        self.tree = tree
        self.limits = limits
        encoding, _ = tokenize.detect_encoding(io.BytesIO(source).readline)
        self.table = symtable.symtable(source.decode(encoding), path, "exec")
        self.scopes, self.symbols, self.calls, self.imports = [], [], [], []
        self.scope_tables, self.parents, self.locals = {}, {}, {}
        self.used_tables, self.node_bindings, self.definitions = set(), {}, []
        self.name_references = {}
        self.node_scopes, self.member_nodes, self.access_modes = {}, [], {}
        self.accesses, self.access_ids = [], {}
        self.call_nodes = {}
        self.deletions = []
        self.import_nodes = {}
        self.issues = set()
        self.visits, self.tokens = 0, 0
        self.scope_limit = limits.get("bindingScopes", 512)
        self.binding_limit = limits.get("bindings", 4096)
        self.call_limit = limits.get("bindingCalls", 4096)
        self.token_limit = limits.get("bindingTokens", 20000)
        self.definition_limit = limits.get("bindingDefinitions", 4096)
        self.depth_limit = limits.get("bindingDepth", 128)
        self.root = self.new_scope(None, "module", "top", 0, self.table)
        # A global written only inside a function still defines module storage.
        pending = [self.table]
        while pending:
            table = pending.pop()
            for item in table.get_symbols():
                self.spend()
                if item.is_global() and (item.is_assigned() or item.is_imported() or item.is_namespace()):
                    self.ensure(self.root, item.get_name())
            pending.extend(table.get_children())

    def spend(self, depth=0):
        self.visits += 1
        if self.visits > self.limits["nodes"] * 8 or depth > self.depth_limit:
            raise AnalysisLimitError("A análise de vínculos Python excede o limite.")

    def new_scope(self, parent, kind, name, line, table=None):
        if len(self.scopes) >= self.scope_limit:
            raise AnalysisLimitError("Há escopos demais na evidência Python.")
        identity = "s" + str(len(self.scopes))
        self.scopes.append({"id": identity, "parent": parent, "kind": kind,
                            "name": name, "line": line})
        self.parents[identity], self.locals[identity] = parent, {}
        if table is not None:
            self.scope_tables[identity] = table
            self.used_tables.add(table.get_id())
            for item in table.get_symbols():
                self.spend()
                name = item.get_name()
                if name.startswith(".") or name in ("__classdict__", "__class__"):
                    continue  # Compiler cells, not source declarations.
                if item.is_local() and not item.is_comp_iter():
                    self.ensure(identity, name)
        return identity

    def ensure(self, scope, name):
        existing = self.locals[scope].get(name)
        if existing is not None:
            return existing
        if len(self.symbols) >= self.binding_limit or len(name.encode("utf-16-le")) // 2 > self.limits["nameChars"]:
            raise AnalysisLimitError("Há vínculos demais na evidência Python.")
        value = {"id": "b" + str(len(self.symbols)), "scope": scope, "name": name,
                 "kinds": [], "reads": 0, "writes": 0, "definitions": []}
        self.symbols.append(value)
        self.locals[scope][name] = value
        return value

    def descriptor(self, scope):
        return self.scopes[int(scope[1:])]

    def resolve(self, scope, name, write=False, walrus=False):
        self.spend()
        if walrus:
            while self.descriptor(scope)["kind"] == "comprehension":
                scope = self.parents[scope]
        if self.descriptor(scope)["kind"] == "comprehension" and scope not in self.scope_tables:
            own = self.locals[scope].get(name)
            if own is not None:
                return own
            parent = self.parents[scope]
            while parent and self.descriptor(parent)["kind"] == "class":
                parent = self.parents[parent]
            return self.resolve(parent, name, write) if parent else None
        table = self.scope_tables.get(scope)
        if table is None:
            self.issues.add("binding-scope")
            return None
        try:
            symbol = table.lookup(name)
        except KeyError:
            # A PEP709 inlined comprehension may reference its virtual local.
            parent = self.parents[scope]
            while parent:
                if self.descriptor(parent)["kind"] == "comprehension" and name in self.locals[parent]:
                    return self.locals[parent][name]
                parent = self.parents[parent]
            if write:
                self.issues.add("binding-scope")
            return None
        if scope == self.root or symbol.is_global():
            return self.ensure(self.root, name) if write else self.locals[self.root].get(name)
        if symbol.is_local():
            return self.ensure(scope, name)
        if symbol.is_free() or symbol.is_nonlocal():
            parent = self.parents[scope]
            while parent:
                # Class attributes never capture an identically named method free variable.
                if self.descriptor(parent)["kind"] != "class":
                    candidate = self.locals[parent].get(name)
                    if candidate is not None:
                        return candidate
                parent = self.parents[parent]
            if name == "__class__":
                self.issues.add("class-cell")
                return None
            self.issues.add("binding-scope")
        return None

    def bind(self, node, scope, name, kind, write=True):
        item = self.resolve(scope, name, write=write)
        if item is None:
            self.issues.add("binding-scope")
            return None
        self.node_bindings[id(node)] = item["id"]
        if kind not in item["kinds"]:
            item["kinds"].append(kind)
        if write:
            item["writes"] += 1
        return item

    def child(self, scope, kind, name, line):
        table_scope = scope
        while table_scope not in self.scope_tables and self.parents[table_scope]:
            table_scope = self.parents[table_scope]
        table = self.scope_tables.get(table_scope)
        candidates = [] if table is None else [child for child in table.get_children()
            if child.get_id() not in self.used_tables and child.get_type().value == kind
            and child.get_name() == name and child.get_lineno() == line]
        if not candidates:
            self.issues.add("compiler-scope")
            return self.new_scope(scope, kind, name, line)
        # Multiple lambdas on one line follow AST/compiler source order.
        return self.new_scope(scope, kind, name, line, candidates[0])

    def definition(self, item, kind, node, category, scope):
        if item is None:
            return
        if len(self.definitions) >= self.definition_limit:
            raise AnalysisLimitError("Há definições demais na evidência Python.")
        self.definitions.append((item, kind, node, category, scope))

    def category(self, node):
        if isinstance(node, ast.Constant):
            value = node.value
            if value is None: return "none"
            if isinstance(value, bool): return "boolean"
            if isinstance(value, (int, float, complex)): return "number"
            if isinstance(value, str): return "string"
            if isinstance(value, bytes): return "bytes"
        if isinstance(node, (ast.Lambda, ast.FunctionDef, ast.AsyncFunctionDef)): return "function"
        if isinstance(node, ast.ClassDef): return "class"
        if isinstance(node, (ast.List, ast.Tuple, ast.Set)): return "collection"
        if isinstance(node, ast.Dict): return "mapping"
        return "expression" if node is not None else "unknown"

    def targets(self, node):
        if isinstance(node, ast.Name):
            yield node
        elif isinstance(node, (ast.Tuple, ast.List)):
            for item in node.elts:
                yield from self.targets(item)
        elif isinstance(node, ast.Starred):
            yield from self.targets(node.value)

    def annotations(self, node, scope, depth):
        # 3.14 emits __annotate__ even for an unannotated function. Defaults and
        # decorators are NOT evaluated in this deferred annotation namespace.
        current = self.child(scope, "annotation", "__annotate__", node.lineno)
        # Type expressions are deferred metadata, not game calls/variable uses.
        # Their compiler namespace is retained without treating them as body code.
        return current

    def visit(self, node, scope, depth=0):
        self.spend(depth)
        if node is None:
            return
        if isinstance(node, list):
            for child in node:
                self.visit(child, scope, depth + 1)
            return
        if isinstance(node, ast.AST): self.node_scopes[id(node)] = scope
        if isinstance(node, ast.Attribute): self.member_nodes.append(node)
        if isinstance(node, ast.AugAssign) and isinstance(node.target, ast.Attribute):
            self.access_modes[id(node.target)] = "update"
        if isinstance(node, ast.Name):
            item = self.resolve(scope, node.id, write=isinstance(node.ctx, ast.Store))
            if item is None and isinstance(node.ctx, ast.Load) and node.id in ("exec", "eval", "globals", "locals", "vars", "__import__", "compile"):
                self.issues.add("dynamic-namespace")
            if item is not None:
                self.node_bindings[id(node)] = item["id"]
                if isinstance(node.ctx, ast.Store):
                    item["writes"] += 1
                    if "variable" not in item["kinds"]: item["kinds"].append("variable")
                elif isinstance(node.ctx, ast.Load):
                    item["reads"] += 1
                    if self.descriptor(scope)["kind"] == "class" and item["scope"] == scope:
                        self.issues.add("class-lookup")  # LOAD_NAME can fall back to globals.
                elif isinstance(node.ctx, ast.Del):
                    if len(self.deletions) >= self.call_limit:
                        raise AnalysisLimitError("Há exclusões de vínculo demais na evidência Python.")
                    self.deletions.append({"binding": item["id"], "scope": scope})
            return
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            kind = "class" if isinstance(node, ast.ClassDef) else "function"
            item = self.bind(node, scope, node.name, kind)
            self.definition(item, kind, node, kind, scope)
            for decorator in node.decorator_list: self.visit(decorator, scope, depth + 1)
            if node.type_params:
                self.issues.add("generic-scope")  # Do not guess annotation/type-parameter scopes.
                return
            if kind == "class":
                self.visit(node.bases, scope, depth + 1)
                self.visit(node.keywords, scope, depth + 1)
                body_scope = self.child(scope, "class", node.name, node.lineno)
            else:
                self.visit(node.args.defaults, scope, depth + 1)
                self.visit(node.args.kw_defaults, scope, depth + 1)
                self.annotations(node, scope, depth)
                body_scope = self.child(scope, "function", node.name, node.lineno)
                self.parameters(node.args, body_scope, depth)
            self.visit(node.body, body_scope, depth + 1)
            return
        if isinstance(node, ast.Lambda):
            self.visit(node.args.defaults, scope, depth + 1)
            self.visit(node.args.kw_defaults, scope, depth + 1)
            body_scope = self.child(scope, "function", "lambda", node.lineno)
            self.parameters(node.args, body_scope, depth)
            self.visit(node.body, body_scope, depth + 1)
            return
        if isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            self.visit(node.generators[0].iter, scope, depth + 1)
            if isinstance(node, ast.GeneratorExp):
                body_scope = self.child(scope, "function", "genexpr", node.lineno)
            else:
                body_scope = self.new_scope(scope, "comprehension", type(node).__name__, node.lineno)
            for generator in node.generators:
                for target in self.targets(generator.target): self.ensure(body_scope, target.id)
            for index, generator in enumerate(node.generators):
                if index: self.visit(generator.iter, body_scope, depth + 1)
                self.visit(generator.target, body_scope, depth + 1)
                self.visit(generator.ifs, body_scope, depth + 1)
            if isinstance(node, ast.DictComp):
                self.visit(node.key, body_scope, depth + 1)
                self.visit(node.value, body_scope, depth + 1)
            else:
                self.visit(node.elt, body_scope, depth + 1)
            return
        if isinstance(node, ast.NamedExpr):
            item = self.resolve(scope, node.target.id, write=True, walrus=True)
            if item:
                self.node_bindings[id(node.target)] = item["id"]
                item["writes"] += 1
                if "variable" not in item["kinds"]: item["kinds"].append("variable")
                self.definition(item, "variable", node, self.category(node.value), scope)
            self.visit(node.value, scope, depth + 1)
            return
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            for alias in node.names:
                self.import_nodes.setdefault(id(node), []).append(len(self.imports))
                if len(self.imports) >= self.binding_limit:
                    raise AnalysisLimitError("Há importações demais na evidência Python.")
                if alias.name == "*":
                    self.issues.add("star-import")
                    self.imports.append({"kind": "star", "scope": scope,
                                         "module": node.module, "level": node.level})
                    continue
                name = alias.asname or (alias.name.split('.')[0] if isinstance(node, ast.Import) else alias.name)
                item = self.bind(alias, scope, name, "import")
                self.definition(item, "import", node, "import", scope)
                if item:
                    record = {"scope": scope, "binding": item["id"]}
                    if isinstance(node, ast.Import):
                        record.update({"kind": "module", "module": alias.name,
                                       "bound": "module" if alias.asname else "root"})
                    else:
                        record.update({"kind": "member", "module": node.module,
                                       "level": node.level, "imported": alias.name})
                    self.imports.append(record)
            return
        if isinstance(node, (ast.Global, ast.Nonlocal)):
            self.name_references[id(node)] = [self.resolve(scope, name) for name in node.names]
            return
        if isinstance(node, ast.Call):
            target, parts = node.func, []
            while isinstance(target, ast.Attribute):
                parts.append(target.attr)
                target = target.value
            if isinstance(target, ast.Name):
                item = self.resolve(scope, target.id)
                if len(self.calls) >= self.call_limit:
                    raise AnalysisLimitError("Há chamadas demais na evidência Python.")
                self.call_nodes[id(node)] = len(self.calls)
                self.calls.append({"scope": scope, "binding": item["id"] if item else None,
                                   "name": target.id, "path": list(reversed(parts))})
        if isinstance(node, (ast.Assign, ast.AnnAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            self.visit(targets, scope, depth + 1)
            self.visit(node.value, scope, depth + 1)
            for target in targets:
                for name in self.targets(target):
                    item = self.resolve(scope, name.id)
                    self.definition(item, "variable", node, self.category(node.value), scope)
                    if isinstance(node.value, ast.Lambda) and item and "function" not in item["kinds"]:
                        item["kinds"].append("function")
            return
        if isinstance(node, ast.AugAssign) and isinstance(node.target, ast.Name):
            item = self.resolve(scope, node.target.id)
            if item: item["reads"] += 1
        if isinstance(node, ast.ExceptHandler) and node.name:
            self.bind(node, scope, node.name, "variable")
        if isinstance(node, (ast.MatchAs, ast.MatchStar)) and node.name:
            self.bind(node, scope, node.name, "variable")
        if isinstance(node, ast.MatchMapping) and node.rest:
            self.bind(node, scope, node.rest, "variable")
        if isinstance(node, ast.TypeAlias):
            self.issues.add("type-alias")
            return
        for child in ast.iter_child_nodes(node):
            self.visit(child, scope, depth + 1)

    def parameters(self, args, scope, depth):
        for parameter in [*args.posonlyargs, *args.args, *args.kwonlyargs,
                          *([args.vararg] if args.vararg else []),
                          *([args.kwarg] if args.kwarg else [])]:
            item = self.bind(parameter, scope, parameter.arg, "parameter")
            self.definition(item, "parameter", parameter, "parameter", scope)

    def member_access(self, node):
        identity = self.access_ids.get(id(node))
        if identity is not None: return identity
        root, parts = node, []
        while isinstance(root, ast.Attribute):
            self.spend(len(parts))
            parts.append(root.attr)
            if len(parts) > self.depth_limit:
                raise AnalysisLimitError("O caminho de membro Python excede o limite.")
            root = root.value
        if not isinstance(root, ast.Name): return None
        binding = self.node_bindings.get(id(root))
        if binding is None: return None
        path = list(reversed(parts))
        if len(".".join(path)) > self.limits["callTargetChars"]:
            raise AnalysisLimitError("O caminho de membro Python excede o limite.")
        if len(self.accesses) >= self.call_limit:
            raise AnalysisLimitError("Há acessos de membro demais na evidência Python.")
        identity = "a" + str(len(self.accesses))
        mode = self.access_modes.get(id(node)) or ("write" if isinstance(node.ctx, ast.Store) else "delete" if isinstance(node.ctx, ast.Del) else "read")
        self.accesses.append({"id":identity,"scope":self.node_scopes[id(node)],"binding":binding,"path":path,"mode":mode})
        self.access_ids[id(node)] = identity
        return identity

    def syntax(self, node, depth=0):
        self.spend(depth)
        def token(kind, value):
            if kind in ("binding", "access"): return [kind, value]
            text = json.dumps(value, ensure_ascii=True, separators=(",", ":"))
            if len(text) > 128:
                return ["hash", hashlib.sha256(text.encode("utf-8")).hexdigest()]
            return [kind, text]
        if isinstance(node, list):
            yield token("syntax", ["list", len(node)])
            for child in node: yield from self.syntax(child, depth + 1)
            return
        if isinstance(node, ast.AST):
            yield token("syntax", type(node).__name__)
            binding = self.node_bindings.get(id(node))
            if isinstance(node, ast.Attribute):
                access = self.member_access(node)
                if access is not None:
                    root = node
                    while isinstance(root, ast.Attribute): root = root.value
                    yield token("binding", self.node_bindings[id(root)])
                    yield token("access", access)
                    return
            if isinstance(node, ast.Name):
                yield token("binding", binding) if binding else token("external", node.id)
                return
            for field, value in ast.iter_fields(node):
                if field in ("ctx", "type_comment", "type_ignores", "annotation", "returns"):
                    continue
                yield token("field", field)
                if field == "names" and isinstance(node, (ast.Global, ast.Nonlocal)):
                    yield token("syntax", ["list", len(node.names)])
                    for name, item in zip(node.names, self.name_references.get(id(node), [None] * len(node.names))):
                        yield token("binding", item["id"]) if item else token("external", name)
                elif binding and ((field == "name" and isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.ExceptHandler, ast.MatchAs, ast.MatchStar))) or (field == "arg" and isinstance(node, ast.arg)) or (field == "asname" and isinstance(node, ast.alias)) or (field == "rest" and isinstance(node, ast.MatchMapping))):
                    yield token("binding", binding)
                else:
                    yield from self.syntax(value, depth + 1)
            return
        if isinstance(node, bytes): value = ["bytes", node.hex()]
        elif node is Ellipsis: value = ["ellipsis"]
        elif isinstance(node, bool) or node is None or isinstance(node, str): value = [type(node).__name__, node]
        elif isinstance(node, int): value = ["int", str(node)]
        elif isinstance(node, float): value = ["float", node.hex()]
        elif isinstance(node, complex): value = ["complex", node.real.hex(), node.imag.hex()]
        else: raise ValueError("Valor de assinatura Python desconhecido.")
        yield token("literal", value)

    def signature(self, node):
        # Stream static syntax into hashes between exact binding references. The
        # receiver can alpha-bind identities without copying literal/source bodies.
        # Do not build a full serialized AST per declaration (quadratic nesting).
        result, digest = [], None
        def append(value):
            self.tokens += 1
            if self.tokens > self.token_limit:
                raise AnalysisLimitError("A assinatura Python excede o limite de tokens.")
            result.append(value)
        for kind, value in self.syntax(node):
            if kind in ("binding", "access"):
                if digest is not None:
                    append(["shape", digest.hexdigest()])
                    digest = None
                append([kind, value])
            else:
                if digest is None: digest = hashlib.sha256()
                digest.update(json.dumps([kind, value], ensure_ascii=True, separators=(",", ":")).encode("ascii"))
                digest.update(b"\0")
        if digest is not None: append(["shape", digest.hexdigest()])
        return result

    def namespace_facts(self):
        # Ordered declaration candidates only. No student imports, annotations,
        # decorators or callbacks run. Values/initialization require observation.
        issues, events, mutations = set(), [], set()
        symbols = {item["id"]: item for item in self.symbols}
        root = self.locals[self.root]
        reserved = set(getattr(sys, "stdlib_module_names", ())) | {"js", "pyodide", "pyodide_js", "_pyodide"}
        reserved_imports, origins = [], {}
        for index, item in enumerate(self.imports):
            self.spend()
            if item.get("level", 0) == 0 and (item.get("module") or "").split(".")[0] in reserved:
                reserved_imports.append(index)
            if item.get("binding"):
                origins.setdefault(item["binding"], []).append(item)
        # Linear in definitions, not roots x definitions (large student modules).
        unstable = set()
        for item, _kind, _node, _category, scope in self.definitions:
            self.spend()
            if item["scope"] == self.root and scope != self.root:
                unstable.add(item["id"])
        all_nodes, all_value = [], None
        def public_name(value):
            if len(value.encode("utf-16-le")) // 2 > self.limits["nameChars"]:
                raise AnalysisLimitError("Um nome público Python excede o limite.")
            return value
        def access(node, root_only=True):
            parts = []
            while isinstance(node, ast.Attribute):
                self.spend(len(parts))
                parts.append(node.attr)
                node = node.value
            if not isinstance(node, ast.Name): return None
            binding = self.node_bindings.get(id(node))
            if root_only and binding is not None and symbols[binding]["scope"] != self.root: return None
            # A star-imported name may have no symtable binding. Preserve that
            # lookup, never turn it into a declaration with an invented origin.
            result = [node.id, *reversed(parts)]
            if len(result) > self.limits["bindingDepth"]:
                raise AnalysisLimitError("O caminho público Python excede o limite.")
            for part in result: public_name(part)
            return result
        def public_ids(node):
            values = set()
            for child in ast.walk(node):
                self.spend()
                binding = self.node_bindings.get(id(child))
                if binding and symbols[binding]["scope"] == self.root and (
                    isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.alias, ast.ExceptHandler, ast.MatchAs, ast.MatchStar, ast.MatchMapping)) or
                    isinstance(child, ast.Name) and isinstance(child.ctx, (ast.Store, ast.Del))):
                    values.add(binding)
                if isinstance(child, ast.ImportFrom) and any(alias.name == "*" for alias in child.names):
                    issues.add("conditional-star")
            return sorted(values)
        def unknown(ids):
            if ids: events.append({"kind": "unknown", "bindings": ids})
        for node in self.tree.body:
            self.spend()
            if isinstance(node, (ast.Import, ast.ImportFrom)):
                events.extend({"kind": "import", "index": index} for index in self.import_nodes.get(id(node), ()))
            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                binding = self.node_bindings.get(id(node))
                # Headers are evaluated before binding the completed definition.
                # A default can even overwrite the old value of this same name.
                for expression in [*node.decorator_list, *([*node.bases, *[item.value for item in node.keywords]] if isinstance(node, ast.ClassDef) else [*node.args.defaults, *[item for item in node.args.kw_defaults if item is not None]])]:
                    unknown(public_ids(expression))
                if binding:
                    if node.decorator_list:
                        unknown([binding])
                    else:
                        events.append({"kind": "binding", "binding": binding})
            elif isinstance(node, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
                targets = node.targets if isinstance(node, ast.Assign) else [node.target]
                source = access(node.value) if not isinstance(node, ast.AugAssign) and node.value else None
                if node.value is not None: unknown(public_ids(node.value))
                for target in targets:
                    path = access(target)
                    if isinstance(target, ast.Name):
                        binding = self.node_bindings.get(id(target))
                        if binding:
                            if isinstance(node, ast.AnnAssign) and node.value is None or source and len(targets) != 1:
                                # Chained targets can overwrite their own RHS name.
                                unknown([binding])
                            else:
                                events.append({"kind": "alias", "binding": binding, "source": source} if source else {"kind": "binding", "binding": binding})
                    elif isinstance(target, (ast.Tuple, ast.List, ast.Starred)):
                        unknown(public_ids(target))
                    elif path:
                        events.append({"kind": "mutation", "path": path})
                    else:
                        issues.add("dynamic-namespace")
            else:
                unknown(public_ids(node))
        def import_state(node, write=False):
            # State belongs to sys/importlib/builtins even when the import alias
            # is local to a function. A same-named parameter is a different ID.
            path = access(node, root_only=False)
            if not path: return
            while isinstance(node, ast.Attribute):
                self.spend()
                node = node.value
            binding = self.node_bindings.get(id(node))
            for origin in origins.get(binding, ()):
                self.spend()
                if origin.get("level", 0) != 0: continue
                module = origin.get("module")
                member = origin.get("imported")
                public_call = member if origin["kind"] == "member" else (path[1] if len(path) > 1 else None)
                if (module or "").split(".")[0] == "importlib" or module == "builtins" and (
                    write or public_call in ("__import__", "exec", "eval", "globals", "locals", "vars", "setattr", "delattr", "compile")) or module == "sys" and (
                    origin["kind"] == "module" and len(path) > 1 and path[1] in ("path", "modules", "meta_path", "path_hooks", "path_importer_cache") or
                    member in ("path", "modules", "meta_path", "path_hooks", "path_importer_cache")):
                    issues.add("import-state")
        for node in ast.walk(self.tree):
            self.spend()
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Del):
                binding = self.node_bindings.get(id(node))
                if binding and symbols[binding]["scope"] == self.root: unstable.add(binding)
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name == "__getattr__" and self.node_bindings.get(id(node)) == (root.get("__getattr__") or {}).get("id"):
                issues.add("dynamic-namespace")
            if isinstance(node, ast.Name) and node.id == "__all__" and root.get("__all__") and self.node_bindings.get(id(node)) == root["__all__"]["id"]:
                all_nodes.append(node)
            if isinstance(node, (ast.Attribute, ast.Subscript)) and isinstance(node.ctx, (ast.Store, ast.Del)):
                target = node.value if isinstance(node, ast.Subscript) else node
                path = access(target)
                if path:
                    mutations.add(tuple(path))
                    if path[0] == "__all__": issues.add("dynamic-exports")
                import_state(target, write=True)
            if isinstance(node, ast.Attribute) and node.attr in ("__dict__", "__getattribute__"):
                issues.add("dynamic-namespace")
            if isinstance(node, ast.Call):
                path = access(node.func)
                if isinstance(node.func, ast.Name) and self.node_bindings.get(id(node.func)) is None and node.func.id in ("getattr", "setattr", "delattr"):
                    issues.add("dynamic-namespace")
                if path and path[0] == "__all__": issues.add("dynamic-exports")
                import_state(node.func)
        all_binding = root.get("__all__")
        if all_binding:
            declarations = [node for node in self.tree.body if isinstance(node, (ast.Assign, ast.AnnAssign)) and
                            any(isinstance(target, ast.Name) and target.id == "__all__" for target in (node.targets if isinstance(node, ast.Assign) else [node.target]))]
            if len(declarations) == 1 and len(all_nodes) == 1 and isinstance(declarations[0].value, (ast.List, ast.Tuple)) and all(isinstance(item, ast.Constant) and isinstance(item.value, str) and item.value.isidentifier() and item.value == unicodedata.normalize("NFKC", item.value) for item in declarations[0].value.elts):
                all_value = list(dict.fromkeys(public_name(item.value) for item in declarations[0].value.elts))
                if len(all_value) > self.binding_limit:
                    raise AnalysisLimitError("Há exportações públicas demais no módulo Python.")
            else: issues.add("dynamic-exports")
        if "dynamic-namespace" in self.issues: issues.add("dynamic-namespace")
        if len(events) > self.definition_limit * 2 or len(mutations) > self.binding_limit:
            raise AnalysisLimitError("O namespace Python excede o limite.")
        return {"version": 1, "all": all_value, "issues": sorted(issues), "events": events,
                "reservedImports": reserved_imports, "mutations": [list(path) for path in sorted(mutations)], "unstable": sorted(unstable)}

    def value_origin(self, binding, node):
        # Bind to the exact AST RHS/call node. No annotation, import, descriptor
        # or learner code runs; a call is not a claim about its returned type.
        unknown = {"kind": "unknown"}
        targets = node.targets if isinstance(node, ast.Assign) else [node.target] if isinstance(node, (ast.AnnAssign, ast.NamedExpr)) else []
        if (not targets or any(not isinstance(target, ast.Name) for target in targets) or
                not any(self.node_bindings.get(id(target)) == binding for target in targets)):
            return unknown
        value = node.value
        if isinstance(value, ast.Call):
            index = self.call_nodes.get(id(value))
            return {"kind": "call", "index": index} if index is not None else unknown
        parts = []
        while isinstance(value, ast.Attribute):
            self.spend(len(parts))
            parts.append(value.attr)
            value = value.value
        if not isinstance(value, ast.Name): return unknown
        path = list(reversed(parts))
        names = [value.id, *path]
        if any(len(part.encode("utf-16-le")) // 2 > self.limits["nameChars"] for part in names):
            raise AnalysisLimitError("Um nome público Python excede o limite.")
        if (len(path) > self.depth_limit or
                len(".".join(names).encode("utf-16-le")) // 2 > self.limits["callTargetChars"]):
            raise AnalysisLimitError("O caminho de origem Python excede o limite.")
        return {"kind": "path", "binding": self.node_bindings.get(id(value)), "name": value.id, "path": path}

    def extract(self):
        self.visit(self.tree, self.root)
        # Inventory all bound accesses, including attribute writes/deletes that
        # do not themselves declare a new lexical binding. No code executes.
        for node in self.member_nodes: self.member_access(node)
        origins = []
        for item, kind, node, category, scope in self.definitions:
            if kind == "variable":
                origins.append({"binding": item["id"], "definition": len(item["definitions"]),
                                "value": self.value_origin(item["id"], node)})
            item["definitions"].append({"kind": kind, "category": category, "scope": scope, "tokens": self.signature(node)})
        for item in self.symbols: item["kinds"].sort()
        return {"version": 2, "status": "unsupported" if self.issues else "complete",
                "issues": sorted(self.issues), "scopes": self.scopes,
                "symbols": self.symbols, "calls": self.calls, "imports": self.imports,
                "namespace": self.namespace_facts(), "accesses": {"version":1,"items":self.accesses},
                "origins": {"version":1,"items":origins,"deletes":self.deletions}}


PythonLanguageService
