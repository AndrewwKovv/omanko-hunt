const radians = Math.PI / 180;

export function angleRay(bearing, pitch) {
  const heading = bearing * radians;
  const elevation = pitch * radians;
  return [
    Math.sin(heading) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(heading) * Math.cos(elevation)
  ];
}

function dot(first, second) {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

export function cameraFrame({ bearing, pitch, horizontal, vertical }, width, height) {
  const forward = angleRay(bearing, pitch);
  const right = angleRay(bearing + 90, 0);
  const up = angleRay(bearing, pitch + 90);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const scaleX = halfWidth / Math.tan(horizontal * radians / 2);
  const scaleY = halfHeight / Math.tan(vertical * radians / 2);

  return {
    project(ray) {
      const depth = dot(ray, forward);
      if (depth <= 0.02) return null;

      return [
        halfWidth + scaleX * dot(ray, right) / depth,
        halfHeight - scaleY * dot(ray, up) / depth
      ];
    },
    rayAt(x, y) {
      const offsetX = (x - halfWidth) / scaleX;
      const offsetY = (halfHeight - y) / scaleY;
      return forward.map((axis, index) => axis + offsetX * right[index] + offsetY * up[index]);
    }
  };
}

export function orderedQuad(points) {
  return points.every(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    const [lastX, lastY] = points[(index + 2) % points.length];
    return (nextX - x) * (lastY - nextY) - (nextY - y) * (lastX - nextX) > 20;
  });
}

export function paperMatrix([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], width, height) {
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(determinant) < 0.01) return null;

  const tiltX = (dx3 * dy2 - dx2 * dy3) / determinant;
  const tiltY = (dx1 * dy3 - dx3 * dy1) / determinant;

  return [
    (x1 - x0 + tiltX * x1) / width, (y1 - y0 + tiltX * y1) / width, 0, tiltX / width,
    (x3 - x0 + tiltY * x3) / height, (y3 - y0 + tiltY * y3) / height, 0, tiltY / height,
    0, 0, 1, 0,
    x0, y0, 0, 1
  ];
}
