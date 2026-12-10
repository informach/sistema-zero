"""Remote Git-only preflight. Never commits, checks out, applies, pushes or deploys."""
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess

OID = re.compile(r"[a-f0-9]{40}")
TEXT_SUFFIXES = {".ts", ".tsx", ".mjs", ".json", ".md", ".yml", ".yaml", ".py"}
SNAPSHOT_BYTES = 512 * 1024


def git(root, *args, accepted=(0,)):
    result = subprocess.run(
        ["git", "-c", "core.fsmonitor=false", "-c", "gc.auto=0", *args],
        cwd=root, env={**os.environ, "GIT_LITERAL_PATHSPECS": "1"},
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False,
    )
    if result.returncode not in accepted:
        raise RuntimeError(f"Git {args[0]} failed ({result.returncode}): "
                           + result.stderr.decode("utf-8", "replace")[:2000])
    return result


def decode(value):
    return value.decode("utf-8", "surrogateescape")


def parse_merge(data, status):
    if status not in (0, 1):
        raise ValueError("A failed Git command is not a merge result")
    fields = data.split(b"\0")
    tree = decode(fields[0])
    if not OID.fullmatch(tree):
        raise ValueError("Missing merge tree")
    index, conflicts, messages = 1, [], []
    while index < len(fields) and fields[index]:
        conflicts.append(decode(fields[index]))
        index += 1
    if index >= len(fields):
        raise ValueError("Missing conflict section terminator")
    index += 1
    while index < len(fields) and fields[index]:
        count = int(fields[index])
        index += 1
        if count < 0 or count > 10000 or index + count + 2 > len(fields):
            raise ValueError("Invalid merge message")
        paths = [decode(value) for value in fields[index:index + count]]
        index += count
        kind, message = decode(fields[index]), decode(fields[index + 1])
        index += 2
        messages.append({"paths": paths, "kind": kind, "message": message})
    if any(fields[index:]):
        raise ValueError("Trailing merge data")
    if status == 0 and conflicts:
        raise ValueError("A clean merge cannot have conflicted files")
    return {"tree": tree, "clean": status == 0,
            "conflicts": sorted(set(conflicts)), "messages": messages}


def changed(root, base, head):
    return {decode(path) for path in git(root, "diff", "--name-only", "-z", base, head).stdout.split(b"\0") if path}


def diagnose(root, candidate, staging):
    for oid in (candidate, staging):
        if not OID.fullmatch(oid):
            raise ValueError("Full SHA-1 commit IDs are required")
        if decode(git(root, "rev-parse", oid + "^{commit}").stdout).strip() != oid:
            raise ValueError("Unexpected commit")
    bases = decode(git(root, "merge-base", "--all", candidate, staging).stdout).splitlines()
    if len(bases) != 1:
        raise ValueError("Review multiple/unrelated merge bases explicitly")
    before_index = git(root, "ls-files", "--stage", "-z").stdout
    before_status = git(root, "status", "--porcelain", "-z", "--untracked-files=no").stdout
    merged = git(root, "merge-tree", "--write-tree", "--name-only", "-z", "--messages",
                 candidate, staging, accepted=(0, 1))
    report = parse_merge(merged.stdout, merged.returncode)
    if before_index != git(root, "ls-files", "--stage", "-z").stdout or before_status != git(root, "status", "--porcelain", "-z", "--untracked-files=no").stdout:
        raise RuntimeError("Preflight changed the Git index or tracked working tree")
    own, incoming = changed(root, bases[0], candidate), changed(root, bases[0], staging)
    report.update({"candidate": candidate, "staging": staging, "mergeBase": bases[0],
                   "candidateChanged": len(own), "stagingChanged": len(incoming),
                   "overlap": sorted(own & incoming), "indexAndTrackedFilesUnchanged": True,
                   "qualification": False})
    return report


def snapshot(root, revision, path, target):
    pure = PurePosixPath(path)
    if pure.is_absolute() or ".." in pure.parts or pure.suffix not in TEXT_SUFFIXES:
        return {"exported": False, "reason": "not-a-reviewable-text-path"}
    entry = git(root, "ls-tree", "-z", revision, "--", path).stdout
    if not entry:
        return {"exported": False, "reason": "absent"}
    header, actual = entry.rstrip(b"\0").split(b"\t", 1)
    mode, kind, oid = header.split(b" ")
    if decode(actual) != path or kind != b"blob" or mode not in (b"100644", b"100755"):
        return {"exported": False, "reason": "not-a-regular-blob"}
    blob = decode(oid)
    size = int(git(root, "cat-file", "-s", blob).stdout)
    if size > SNAPSHOT_BYTES:
        return {"exported": False, "reason": "over-review-size", "blob": blob, "bytes": size}
    data = git(root, "cat-file", "blob", blob).stdout
    if len(data) != size or b"\0" in data:
        return {"exported": False, "reason": "not-text", "blob": blob}
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return {"exported": True, "blob": blob, "bytes": size}



def export_delta(root, report, output):
    """Git tree entries relative to staging; only newly merged blobs need export."""
    known = set()
    for revision in (report["candidate"], report["staging"]):
        for row in git(root, "ls-tree", "-r", "-z", revision).stdout.split(b"\0"):
            if row:
                header, _ = row.split(b"\t", 1)
                _, kind, oid = header.split(b" ")
                if kind == b"blob":
                    known.add(decode(oid))
    raw = git(root, "diff-tree", "--raw", "--no-renames", "--no-commit-id", "-r", "-z",
              "--abbrev=40", report["staging"], report["tree"]).stdout.split(b"\0")
    entries, new_blobs, index = [], {}, 0
    while index < len(raw) and raw[index]:
        old_mode, new_mode, old_oid, new_oid, status = raw[index].split(b" ")
        path = decode(raw[index + 1])
        index += 2
        if status not in (b"A", b"M", b"D", b"T"):
            raise ValueError("Unexpected tree delta operation")
        mode = decode(new_mode if status != b"D" else old_mode[1:])
        oid = None if status == b"D" else decode(new_oid)
        kind = "commit" if mode == "160000" else "blob"
        entries.append({"path": path, "mode": mode, "type": kind, "sha": oid})
        if oid is not None and kind == "blob" and oid not in known and oid not in new_blobs:
            destination = f"objects/{oid}.txt"
            exported = snapshot(root, report["tree"], path, output / destination)
            new_blobs[oid] = {**exported, "sha": oid, "file": destination, "sourcePath": path}
    if any(raw[index:]):
        raise ValueError("Trailing tree delta data")
    report.update({"deltaBase": report["staging"], "delta": entries,
                   "newBlobs": list(new_blobs.values())})


def main():
    root = Path.cwd()
    report = diagnose(root, os.environ["CANDIDATE_SHA"], os.environ["STAGING_SHA"])
    output = root / "output/objectives-integration-preflight"
    output.mkdir(parents=True, exist_ok=True)
    exports = []
    for number, path in enumerate(report["conflicts"]):
        entry = {"path": path, "directory": f"conflicts/{number:04d}", "versions": {}}
        for kind, revision in (("base", report["mergeBase"]), ("candidate", report["candidate"]),
                               ("staging", report["staging"]), ("merged", report["tree"])):
            entry["versions"][kind] = snapshot(root, revision, path, output / entry["directory"] / (kind + ".txt"))
        exports.append(entry)
    report["snapshots"] = exports
    export_delta(root, report, output)
    (output / "report.json").write_text(json.dumps(report, ensure_ascii=True, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: report[key] for key in ("candidate", "staging", "clean", "candidateChanged", "stagingChanged", "conflicts", "overlap", "qualification")}))
    raise SystemExit(0 if report["clean"] else 1)


if __name__ == "__main__":
    main()
