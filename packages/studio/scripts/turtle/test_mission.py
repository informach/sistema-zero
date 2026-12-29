"""Real generated Turtle annotations consumed by renderer-backed mission probes."""
import importlib.util
import json
from pathlib import Path
import sys
import types
import unittest

DIRECTORY = Path(__file__).resolve().parents[2] / "src/runtime/python/turtle"


class MissionAnnotations(unittest.TestCase):
    def setUp(self):
        self.requests = []
        self.screen = None
        def transport(raw):
            request = json.loads(raw)
            self.requests.append(request)
            query = request.get("query") or {}
            return json.dumps({"events": [], "value": [320, 240]
                               if query.get("type") == "viewport" else None})
        self.transport = transport
        # Each case has a fresh real runtime, as an isolated learner execution does.
        package = types.ModuleType("_sz_turtle_runtime")
        package.__path__ = [str(DIRECTORY)]
        sys.modules[package.__name__] = package
        name = package.__name__ + "._sz_turtle_backend"
        spec = importlib.util.spec_from_file_location(name, DIRECTORY / "_sz_turtle_backend.py")
        backend = importlib.util.module_from_spec(spec)
        sys.modules[name] = backend
        spec.loader.exec_module(backend)
        backend.configure(transport, str(DIRECTORY),
                          mission="solo" not in self._testMethodName)
        spec = importlib.util.spec_from_file_location("_mission_turtle", DIRECTORY / "turtle.py")
        self.turtle = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.turtle)
        self.screen = self.turtle.Screen()

    def tearDown(self):
        if self.screen is not None and not self.screen._closed:
            self.screen.bye()

    def annotations(self):
        return [op for request in self.requests for op in request.get("operations", [])
                if op["op"] == "actor"]

    def test_visible_actor_identity_and_current_pose_reach_the_transport(self):
        actor = self.turtle.Turtle()
        actor.speed(0)
        actor.penup()
        actor.goto(12, 27)
        self.screen.update()
        self.assertEqual(self.annotations()[-1], {
            "op": "actor", "id": id(actor), "x": 12, "y": 27,
            "items": [actor.turtle._item], "visible": True})

    def test_hidden_and_shown_transitions_keep_actual_compound_item_ids(self):
        shape = self.turtle.Shape("compound")
        shape.addcomponent(((0, 0), (4, 0), (0, 5)), "red")
        shape.addcomponent(((0, 0), (-4, 0), (0, -5)), "blue")
        self.screen.register_shape("dupla", shape)
        actor = self.turtle.Turtle("dupla")
        actor.hideturtle()
        self.screen.update()
        self.assertEqual(self.annotations()[-1]["items"], actor.turtle._item)
        self.assertFalse(self.annotations()[-1]["visible"])
        actor.showturtle()
        self.screen.update()
        self.assertTrue(self.annotations()[-1]["visible"])
        self.assertEqual(self.annotations()[-1]["id"], id(actor))

    def test_solo_execution_never_emits_mission_actor_metadata(self):
        self.turtle.Turtle().forward(10)
        self.screen.update()
        self.assertEqual(self.annotations(), [])


if __name__ == "__main__":
    unittest.main()
