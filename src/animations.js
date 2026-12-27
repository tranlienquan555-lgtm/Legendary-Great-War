const ANIMATION_STATES = new Set([
  "idle",
  "attack",
  "skill1",
  "skill2",
  "skill3",
  "skill4",
  "hurt",
  "guard",
  "death",
  "victory"
]);

const TERMINAL_STATES = new Set(["death", "victory"]);
const ACTION_EVENTS = new Map([
  ["basicAttack", "attack"],
  ["skill1", "skill1"],
  ["skill2", "skill2"],
  ["skill3", "skill3"],
  ["skill4", "skill4"],
  ["hurt", "hurt"],
  ["guard", "guard"],
  ["death", "death"],
  ["victory", "victory"]
]);

export function createAnimationState() {
  return "idle";
}

export function isTerminalAnimationState(state) {
  return TERMINAL_STATES.has(state);
}

export function transitionAnimationState(currentState, event) {
  if (!ANIMATION_STATES.has(currentState)) return currentState;
  if (isTerminalAnimationState(currentState)) return currentState;

  const nextState = ACTION_EVENTS.get(event);
  if (!nextState) return currentState;

  if (currentState === "hurt" && nextState !== "death" && nextState !== "victory") {
    return currentState;
  }

  return nextState;
}

export function finishAnimation(state, queuedEvent = null) {
  if (!ANIMATION_STATES.has(state)) return state;
  if (isTerminalAnimationState(state)) return state;
  if (queuedEvent) {
    const sourceState = state === "hurt" ? "idle" : state;
    const nextState = transitionAnimationState(sourceState, queuedEvent);
    if (nextState !== sourceState) return nextState;
  }
  return "idle";
}

export function resetAnimationState() {
  return "idle";
}

const QUEUED_ACTION_EVENTS = new Set(["basicAttack", "skill1", "skill2", "skill3", "skill4", "guard"]);
const HURT_QUEUE_STATES = new Set(["attack", "skill1", "skill2", "skill3", "skill4", "guard"]);

export function shouldQueueAnimationEvent(currentState, event) {
  if (event === "hurt" && HURT_QUEUE_STATES.has(currentState)) return true;
  return currentState === "hurt" && QUEUED_ACTION_EVENTS.has(event);
}
