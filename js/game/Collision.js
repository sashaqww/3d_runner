export function aabbOverlap(aCenter, aHalf, bCenter, bHalf) {
  return (
    Math.abs(aCenter.x - bCenter.x) <= aHalf.x + bHalf.x &&
    Math.abs(aCenter.y - bCenter.y) <= aHalf.y + bHalf.y &&
    Math.abs(aCenter.z - bCenter.z) <= aHalf.z + bHalf.z
  );
}
