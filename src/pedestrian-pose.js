import { MathUtils, Vector3 } from "three";
import { strideLength } from "./simulation.js";

export const thigh = 0.406;
export const shin = 0.394;
const upperArm = 0.248;
const forearm = 0.235;
const stance = 0.62;
const cycle = Math.PI * 2;

export function footPose(step, gait, side, foot) {
  const phase = (((step / cycle) % 1) + 1) % 1;
  const swing = Math.max(0, (phase - stance) / (1 - stance));
  const span = strideLength * stance;
  const travel =
    phase < stance
      ? (stance / 2 - phase) * strideLength
      : (MathUtils.smoothstep(swing, 0, 1) - 0.5) * span;
  foot.set(
    side * 0.104,
    0.071 + Math.sin(swing * Math.PI) * gait * 0.052,
    travel * gait,
  );
  return Math.sin(swing * cycle) * 0.11 * gait;
}

export function hipHeight(left, right) {
  const reach = thigh + shin - 0.008;
  const leftReach = Math.sqrt(reach ** 2 - (left.z + 0.024) ** 2);
  const rightReach = Math.sqrt(reach ** 2 - (right.z + 0.024) ** 2);
  return Math.min(0.856, left.y + leftReach, right.y + rightReach);
}

// Shoulder pitch and elbow flexion are independent. The relaxed forearm
// rotates only forward relative to the upper arm, even when the hand is
// behind the hips during the backswing.
export function walkingArm(shoulder, elbow, hand, swing, side, bag) {
  const shoulderPitch = -0.048 + swing * (bag ? 0.1 : 0.155);
  const flex = bag ? 0.09 : 0.105 + 0.052 * Math.max(0, swing);
  const spread = side * 0.028;
  const upper = Math.sqrt(upperArm ** 2 - spread ** 2);
  elbow.set(
    shoulder.x + spread,
    shoulder.y - upper * Math.cos(shoulderPitch),
    shoulder.z + upper * Math.sin(shoulderPitch),
  );
  hand.set(
    elbow.x,
    elbow.y - forearm * Math.cos(shoulderPitch + flex),
    elbow.z + forearm * Math.sin(shoulderPitch + flex),
  );
}

// Solves a hinge at fixed bone lengths.
export function limbSolver() {
  const axis = new Vector3(),
    bias = new Vector3();
  return function solve(start, end, upper, lower, pole, joint) {
    axis.subVectors(end, start);
    const length = axis.length();
    if (length < 1e-6) axis.set(0, -1, 0);
    else axis.multiplyScalar(1 / length);
    const travel = MathUtils.clamp(
      length,
      Math.abs(upper - lower) + 0.001,
      upper + lower - 0.001,
    );
    end.copy(start).addScaledVector(axis, travel);
    const along = (upper ** 2 - lower ** 2 + travel ** 2) / (2 * travel);
    bias.copy(pole).addScaledVector(axis, -axis.dot(pole));
    if (bias.lengthSq() < 1e-6) {
      bias.set(1, 0, 0).addScaledVector(axis, -axis.x);
      if (bias.lengthSq() < 1e-6)
        bias.set(0, 1, 0).addScaledVector(axis, -axis.y);
    }
    joint
      .copy(start)
      .addScaledVector(axis, along)
      .addScaledVector(
        bias.normalize(),
        Math.sqrt(Math.max(0, upper ** 2 - along ** 2)),
      );
  };
}

export function reachingArm(solve, shoulder, elbow, hand, side, pole) {
  // The flexion plane follows the wrist. A fixed rear pole can put the
  // elbow on the wrong side of the hinge when the wrist rises.
  const up = hand.y - shoulder.y;
  const forward = hand.z - shoulder.z;
  const span = Math.max(0.001, Math.hypot(up, forward));
  pole.set(side * 0.35, -forward / span, up / span);
  solve(shoulder, hand, upperArm, forearm, pole, elbow);
}

export function gestureAmount(person) {
  const time = person.actionTime ?? 0;
  const fadeIn = MathUtils.smoothstep(time, 0, 0.62);
  const fadeOut = person.actionDuration
    ? MathUtils.smoothstep(person.actionDuration - time, 0, 0.48)
    : 1;
  return fadeIn * fadeOut;
}

export function streetHands(p, side, grip, pickup, bob, seatBack) {
  const time = p.actionTime ?? 0;
  const pulse = Math.sin(time * 3.1);
  const ease = MathUtils.smoothstep;
  const lift = gestureAmount(p);
  const pose = p.action;
  if (pose === "fitBracelet") {
    const wrist = side === -1;
    grip.lerp(
      pickup.set(wrist ? -0.071 : -0.018, 1.14 + bob + 0.018 * pulse, wrist ? 0.32 : 0.29),
      lift,
    );
    return true;
  }
  if (pose === "read" || pose === "fold") {
    grip.set(
      side * 0.13,
      1.13 + bob + (side === 1 ? pulse * 0.025 : 0),
      0.305 + seatBack,
    );
    if (pose === "fold") grip.y -= Math.min(0.13, time * 0.05);
    return true;
  }
  if (pose === "photo" || pose === "check") {
    grip.lerp(
      pickup.set(
        side * (p.prop === "camera" ? 0.064 : 0.043),
        (pose === "photo" ? 1.405 : 1.15) + bob,
        (pose === "photo" ? 0.31 : 0.287) + seatBack,
      ),
      lift,
    );
    return true;
  }
  if (pose === "greet" && side === 1) {
    grip.lerp(
      pickup.set(0.237 + pulse * 0.026, 1.38 + bob, 0.251 + seatBack),
      lift,
    );
    return true;
  }
  if ((pose === "point" || pose === "talk") && side === 1) {
    grip.lerp(
      pickup.set(
        0.26 + pulse * 0.032,
        (pose === "point" ? 1.22 : 1.05) + bob,
        (pose === "point" ? 0.39 : 0.24) + seatBack,
      ),
      lift,
    );
    return true;
  }
  if (pose === "offerFlowers" && side === -1) {
    grip.lerp(
      pickup.set(-0.171, 1.11 + bob + 0.016 * pulse, 0.338),
      lift * (1 - ease(time, 6.7, 8)),
    );
    return true;
  }
  if (pose === "sweep" || p.prop === "broom") {
    const arc = pose === "sweep" ? 0.072 * pulse : 0;
    grip.set(
      0.09 + arc,
      (side === 1 ? 0.94 : 1.08) + bob,
      (side === 1 ? 0.27 : 0.24) + seatBack,
    );
    return true;
  }
  if (pose === "water" && side === -1) {
    grip.set(-0.212, 0.912 + bob + 0.032 * pulse, 0.31 + seatBack);
    return true;
  }
  if (p.prop === "parcel") {
    grip.set(
      side * 0.116,
      (pose === "deliver" ? 1.13 : 0.995) + bob,
      (pose === "deliver" ? 0.41 : 0.27) + seatBack,
    );
    return true;
  }
  if (p.prop === "groceryCart") {
    grip.set(side * 0.105, 0.748, 0.361);
    return true;
  }
  if (pose === "show" && side === 1) {
    grip.set(0.194 - pulse * 0.007, 1.115 + bob, 0.353 + seatBack);
    return true;
  }
  if (pose === "shine" && side === 1) {
    grip.set(
      0.042 + pulse * 0.044,
      0.254 + pulse * 0.008,
      0.407 + Math.sin(time * 3.1 + 0.8) * 0.047,
    );
    return true;
  }
  return false;
}
