export function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

export function rotationForIndex(currentRotation, index, itemCount, fullSpins = 6) {
  if (!Number.isFinite(currentRotation) || !Number.isInteger(index) || itemCount < 2) {
    throw new TypeError("Invalid wheel rotation arguments");
  }

  if (index < 0 || index >= itemCount) {
    throw new RangeError("Target index is outside the wheel");
  }

  const slice = 360 / itemCount;
  const desiredRotation = normalizeAngle(-index * slice);
  const currentNormalized = normalizeAngle(currentRotation);
  const alignmentDelta = normalizeAngle(desiredRotation - currentNormalized);

  return currentRotation + Math.max(0, fullSpins) * 360 + alignmentDelta;
}

export function selectedIndexForRotation(rotation, itemCount) {
  if (!Number.isFinite(rotation) || itemCount < 2) {
    throw new TypeError("Invalid wheel selection arguments");
  }

  const slice = 360 / itemCount;
  const index = Math.round(normalizeAngle(-rotation) / slice) % itemCount;
  return index;
}
