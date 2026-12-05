"""Validador estrutural fechado. Regras semânticas e autorização são camadas adicionais."""
from __future__ import annotations
import json
import math
import re


class ShapeError(ValueError):
    def __init__(self, path: str, reason: str):
        super().__init__("Contrato multiplayer inválido.")
        self.path = path
        self.reason = reason


def copy_json(value: object, max_bytes: int, max_nodes: int, max_depth: int) -> object:
    nodes = 0
    size = 0
    ancestors: set[int] = set()

    def visit(item: object, depth: int) -> object:
        nonlocal nodes, size
        nodes += 1
        if nodes > max_nodes or depth > max_depth:
            raise ShapeError("$", "budget")
        if item is None or type(item) is bool:
            size += 4 if item is None or item else 5
            return item
        if type(item) in (int, float):
            try:
                finite = math.isfinite(item)
            except OverflowError:
                finite = False
            if not finite:
                raise ShapeError("$", "json")
            size += 24
            return int(item) if type(item) is float and item.is_integer() and abs(item) <= 4294967295 else item
        if type(item) is str:
            try:
                size += len(json.dumps(item, ensure_ascii=False).encode("utf-8"))
            except UnicodeEncodeError:
                raise ShapeError("$", "json") from None
            return item
        if type(item) not in (dict, list) or id(item) in ancestors:
            raise ShapeError("$", "json")
        ancestors.add(id(item))
        size += 2 + max(0, len(item) - 1)
        if type(item) is list:
            result = [visit(child, depth + 1) for child in item]
        else:
            result = {}
            for key, child in item.items():
                if type(key) is not str:
                    raise ShapeError("$", "json")
                try:
                    size += len(json.dumps(key, ensure_ascii=False).encode("utf-8")) + 1
                except UnicodeEncodeError:
                    raise ShapeError("$", "json") from None
                result[key] = visit(child, depth + 1)
        ancestors.remove(id(item))
        return result

    result = visit(value, 0)
    if size > max_bytes:
        raise ShapeError("$", "budget")
    return result


def validate_shape(definitions: dict, name: str, value: object) -> str | None:
    def scalar_equal(a: object, b: object) -> bool:
        if type(a) is bool or type(b) is bool:
            return type(a) is type(b) and a == b
        return a == b

    def check(schema: dict, item: object, path: str) -> str | None:
        if "$ref" in schema:
            return check(definitions[schema["$ref"][8:]], item, path)
        if "const" in schema:
            return None if scalar_equal(item, schema["const"]) else path
        if "enum" in schema:
            return None if any(scalar_equal(item, entry) for entry in schema["enum"]) else path
        if "anyOf" in schema:
            best = path
            for branch in schema["anyOf"]:
                issue = check(branch, item, path)
                if issue is None:
                    return None
                if len(issue) > len(best):
                    best = issue
            return best
        kind = schema["type"]
        if kind == "null":
            valid = item is None
        elif kind == "boolean":
            valid = type(item) is bool
        elif kind in ("number", "integer"):
            valid = type(item) in (int, float) and math.isfinite(item)
            if valid:
                valid = (kind != "integer" or item % 1 == 0) and item >= schema.get("minimum", -math.inf) and item <= schema.get("maximum", math.inf)
        elif kind == "string":
            valid = type(item) is str
            if valid:
                valid = not any(0xD800 <= ord(c) <= 0xDFFF for c in item) and len(item) >= schema.get("minLength", 0) and len(item) <= schema.get("maxLength", math.inf)
                if valid and "pattern" in schema:
                    valid = re.fullmatch(schema["pattern"], item, flags=re.ASCII) is not None
        elif kind == "array":
            valid = type(item) is list and len(item) >= schema["minItems"] and len(item) <= schema["maxItems"]
            if valid:
                for index, child in enumerate(item):
                    issue = check(schema["items"], child, f"{path}[{index}]")
                    if issue:
                        return issue
        elif kind == "object":
            valid = type(item) is dict
            if valid:
                properties = schema["properties"]
                for key, child_schema in properties.items():
                    if "const" in child_schema and (key not in item or not scalar_equal(item[key], child_schema["const"])):
                        return f"{path}.{key}"
                valid = len(item) == len(properties)
                if valid:
                    for key, child_schema in properties.items():
                        if key not in item:
                            return f"{path}.{key}"
                        issue = check(child_schema, item[key], f"{path}.{key}")
                        if issue:
                            return issue
        else:
            raise RuntimeError("Schema gerado inválido.")
        return None if valid else path

    return check(definitions[name], value, "$")
