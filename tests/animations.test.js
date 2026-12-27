import test from "node:test";
import assert from "node:assert/strict";
import {
  createAnimationState,
  transitionAnimationState,
  finishAnimation,
  resetAnimationState,
  isTerminalAnimationState,
  shouldQueueAnimationEvent
} from "../src/animations.js";

test("new animation state starts idle", () => {
  assert.equal(createAnimationState(), "idle");
});

test("accepted basic attack and four skills map to distinct animation states", () => {
  const events = [
    ["basicAttack", "attack"],
    ["skill1", "skill1"],
    ["skill2", "skill2"],
    ["skill3", "skill3"],
    ["skill4", "skill4"]
  ];
  for (const [event, expected] of events) {
    assert.equal(transitionAnimationState("idle", event), expected);
  }
  assert.equal(new Set(events.map(([, state]) => state)).size, 5);
});

test("hurt, guard, death and victory map to their matching states", () => {
  for (const state of ["hurt", "guard", "death", "victory"]) {
    assert.equal(transitionAnimationState("idle", state), state);
  }
});

test("a new accepted action replaces an ordinary action state", () => {
  assert.equal(transitionAnimationState("attack", "skill2"), "skill2");
  assert.equal(transitionAnimationState("skill1", "basicAttack"), "attack");
  assert.equal(transitionAnimationState("guard", "skill3"), "skill3");
});

test("hurt interrupts an ordinary nonterminal animation", () => {
  for (const state of ["idle", "attack", "skill1", "skill2", "skill3", "skill4", "guard"]) {
    assert.equal(transitionAnimationState(state, "hurt"), "hurt");
  }
});

test("ordinary actions cannot interrupt hurt feedback before it completes", () => {
  assert.equal(transitionAnimationState("hurt", "basicAttack"), "hurt");
  assert.equal(transitionAnimationState("hurt", "skill4"), "hurt");
  assert.equal(transitionAnimationState("hurt", "guard"), "hurt");
});

test("death and victory supersede every nonterminal animation", () => {
  const nonterminal = ["idle", "attack", "skill1", "skill2", "skill3", "skill4", "hurt", "guard"];
  for (const state of nonterminal) {
    assert.equal(transitionAnimationState(state, "death"), "death");
    assert.equal(transitionAnimationState(state, "victory"), "victory");
  }
});

test("death and victory are terminal and cannot replace one another", () => {
  assert.equal(isTerminalAnimationState("death"), true);
  assert.equal(isTerminalAnimationState("victory"), true);
  assert.equal(transitionAnimationState("death", "victory"), "death");
  assert.equal(transitionAnimationState("victory", "death"), "victory");
});

test("finishing a nonterminal animation returns to idle", () => {
  for (const state of ["attack", "skill1", "skill2", "skill3", "skill4", "hurt", "guard"]) {
    assert.equal(finishAnimation(state), "idle");
  }
  assert.equal(finishAnimation("idle"), "idle");
});

test("late animation completion cannot clear a terminal state", () => {
  assert.equal(finishAnimation("death"), "death");
  assert.equal(finishAnimation("victory"), "victory");
});

test("unknown events and invalid states do not corrupt animation state", () => {
  assert.equal(transitionAnimationState("attack", "teleport"), "attack");
  assert.equal(transitionAnimationState("not-a-state", "skill1"), "not-a-state");
  assert.equal(finishAnimation("not-a-state"), "not-a-state");
  assert.equal(isTerminalAnimationState("not-a-state"), false);
});

test("reset explicitly returns any animation state to idle for a new battle", () => {
  for (const state of ["idle", "attack", "skill4", "hurt", "guard", "death", "victory"]) {
    assert.equal(resetAnimationState(state), "idle");
  }
});

test("repeated identical action events are deterministic", () => {
  assert.equal(transitionAnimationState(transitionAnimationState("idle", "skill4"), "skill4"), "skill4");
});

test("a queued hurt reaction plays after the current attack animation finishes", () => {
  assert.equal(finishAnimation("attack", "hurt"), "hurt");
  assert.equal(finishAnimation("skill4", "hurt"), "hurt");
});

test("a queued event cannot clear an already terminal animation", () => {
  assert.equal(finishAnimation("death", "victory"), "death");
  assert.equal(finishAnimation("victory", "hurt"), "victory");
});

test("an action accepted during hurt feedback is shown after the hurt animation", () => {
  assert.equal(finishAnimation("hurt", "basicAttack"), "attack");
  assert.equal(finishAnimation("hurt", "skill4"), "skill4");
});

test("hurt feedback queues behind active attack, skill, or guard animations", () => {
  for (const state of ["attack", "skill1", "skill2", "skill3", "skill4", "guard"]) {
    assert.equal(shouldQueueAnimationEvent(state, "hurt"), true);
  }
});

test("accepted actions queue behind hurt feedback until it finishes", () => {
  for (const event of ["basicAttack", "skill1", "skill2", "skill3", "skill4", "guard"]) {
    assert.equal(shouldQueueAnimationEvent("hurt", event), true);
  }
});

test("unrelated and terminal transitions are not queued", () => {
  assert.equal(shouldQueueAnimationEvent("idle", "hurt"), false);
  assert.equal(shouldQueueAnimationEvent("attack", "skill2"), false);
  assert.equal(shouldQueueAnimationEvent("death", "victory"), false);
  assert.equal(shouldQueueAnimationEvent("victory", "hurt"), false);
});
