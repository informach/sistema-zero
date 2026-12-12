"""Run only in GitHub: real disposable repositories, no production application."""
import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location("preflight", Path(__file__).with_name("objectives-integration-preflight.py"))
preflight = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(preflight)


class RealMergeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.git("init", "-q", "-b", "base")
        self.write("source.ts", "base\n")
        self.base = self.commit("base")

    def git(self, *args):
        result = subprocess.run(["git", "-c", "user.name=Objectives QA", "-c", "user.email=qa@example.invalid", *args], cwd=self.root, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
        return result.stdout.decode("utf-8").strip()

    def write(self, path, value):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(value, encoding="utf-8")

    def commit(self, message):
        self.git("add", "--all")
        self.git("commit", "-qm", message)
        return self.git("rev-parse", "HEAD")

    def branch(self, name):
        self.git("checkout", "-q", "-b", name, self.base)

    def test_clean_merge_preserves_both_changes_and_index(self):
        self.branch("candidate")
        self.write("own.ts", "own\n")
        own = self.commit("own")
        self.branch("staging")
        self.write("incoming.ts", "incoming\n")
        staging = self.commit("incoming")
        before = self.git("status", "--porcelain")
        report = preflight.diagnose(self.root, own, staging)
        self.assertTrue(report["clean"])
        self.assertFalse(report["qualification"])
        self.assertTrue(report["indexAndTrackedFilesUnchanged"])
        self.assertEqual(report["overlap"], [])
        self.assertEqual(self.git("show", report["tree"] + ":own.ts"), "own")
        self.assertEqual(self.git("show", report["tree"] + ":incoming.ts"), "incoming")
        self.assertEqual(self.git("status", "--porcelain"), before)
        preflight.export_delta(self.root, report, self.root / "review")
        self.assertEqual(report["delta"], [{"path": "own.ts", "mode": "100644", "type": "blob", "sha": self.git("rev-parse", own + ":own.ts")}])
        self.assertEqual(report["newBlobs"], [])

    def test_content_conflict_preserves_git_markers_and_three_versions(self):
        self.branch("candidate")
        self.write("source.ts", "own\n")
        own = self.commit("own")
        self.branch("staging")
        self.write("source.ts", "incoming\n")
        staging = self.commit("incoming")
        report = preflight.diagnose(self.root, own, staging)
        self.assertFalse(report["clean"])
        self.assertEqual(report["conflicts"], ["source.ts"])
        self.assertEqual(report["overlap"], ["source.ts"])
        self.assertTrue(any(message["kind"].startswith("CONFLICT") for message in report["messages"]))
        target = self.root / "review/merged.txt"
        exported = preflight.snapshot(self.root, report["tree"], "source.ts", target)
        self.assertTrue(exported["exported"])
        text = target.read_text(encoding="utf-8")
        self.assertIn("<<<<<<<", text)
        self.assertIn("own", text)
        self.assertIn("incoming", text)
        preflight.export_delta(self.root, report, self.root / "review")
        self.assertEqual(len(report["newBlobs"]), 1)
        blob = report["newBlobs"][0]
        self.assertTrue(blob["exported"])
        self.assertEqual(blob["sha"], exported["blob"])
        self.assertEqual((self.root / "review" / blob["file"]).read_bytes(), target.read_bytes())

    def test_modify_delete_is_a_conflict_even_without_marker_text(self):
        self.branch("candidate")
        self.write("source.ts", "own\n")
        own = self.commit("own")
        self.branch("staging")
        self.git("rm", "source.ts")
        staging = self.commit("delete")
        report = preflight.diagnose(self.root, own, staging)
        self.assertFalse(report["clean"])
        self.assertIn("source.ts", report["conflicts"])
        self.assertEqual(preflight.snapshot(self.root, staging, "source.ts", self.root / "absent.txt")["reason"], "absent")

    def test_nul_delimited_paths_do_not_split_tabs_or_newlines(self):
        path = "odd\tname\n.ts"
        self.write(path, "base\n")
        self.base = self.commit("odd base")
        self.branch("candidate")
        self.write(path, "own\n")
        own = self.commit("own")
        self.branch("staging")
        self.write(path, "incoming\n")
        staging = self.commit("incoming")
        report = preflight.diagnose(self.root, own, staging)
        self.assertEqual(report["conflicts"], [path])
        self.assertTrue(preflight.snapshot(self.root, report["tree"], path, self.root / "review/odd.txt")["exported"])

    def test_status_is_authoritative_without_conflicted_file_names(self):
        report = preflight.parse_merge(b"a" * 40 + b"\0\0", 1)
        self.assertFalse(report["clean"])
        self.assertEqual(report["conflicts"], [])
        with self.assertRaises(ValueError):
            preflight.parse_merge(b"a" * 40 + b"\0\0", 128)

    def test_unpinned_refs_and_oversized_or_nontext_snapshots_are_refused(self):
        with self.assertRaises(ValueError):
            preflight.diagnose(self.root, "base", self.base)
        self.write("big.json", "x" * (preflight.SNAPSHOT_BYTES + 1))
        self.write("binary.ts", "a\0b")
        head = self.commit("bounded exports")
        self.assertEqual(preflight.snapshot(self.root, head, "big.json", self.root / "review/big.txt")["reason"], "over-review-size")
        self.assertEqual(preflight.snapshot(self.root, head, "binary.ts", self.root / "review/binary.txt")["reason"], "not-text")
        self.assertFalse((self.root / "review").exists())


if __name__ == "__main__":
    unittest.main()
