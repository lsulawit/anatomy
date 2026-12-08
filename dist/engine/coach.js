// An original sports outfit sculpted on the licensed Open Anatomy male surface.
// Coordinates are fractions of standing height in rest space.
export function dressCoach(mesh) {
  const {positions, normals} = mesh;
  const colors = new Uint8Array(positions.length);
  const skin = [203, 148, 115], jersey = [29, 109, 119];
  const trim = [168, 226, 194], shorts = [38, 46, 70], shoes = [239, 226, 203];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    const width = Math.abs(x), arm = width > .112 && y > .41;
    let tint = skin, thickness = 0;
    const hairline = .941 + .019 * Math.tanh(z * 40) + .005 * Math.sin(x * 68);
    if (y > hairline) {
      const sweep = .5 + .5 * Math.sin(210*x + 145*y - 44*z);
      tint = [47 + 11*sweep, 34 + 8*sweep, 31 + 6*sweep];
      thickness = .003 + .005 * Math.max(0, 1 - Math.abs(x + .013)*17);
      positions[i+1] += thickness * .58;
    } else if (y < .045) {
      tint = y < .014 ? shorts : shoes;
      thickness = .003;
    } else if ((!arm || y > .735) && y > .529 && y < .843 && (width > .043 || y < .814 + 1.1*width)) {
      tint = Math.abs(y - (.705 + .27*x)) < .006 || (arm && y < .744) ? trim : jersey;
      thickness = .0028;
    } else if (!arm && y > .347 && y <= .534) {
      tint = y > .521 || width > .087 && width < .093 ? jersey : shorts;
      thickness = .005;
      if (y > .417 && y < .505 && width < .072 && z > .015) {
        const front = .058 * Math.sqrt(Math.max(0, 1 - (x/.095)**2));
        if (z < front + .008) {
          positions[i+2] = front;
          normals[i] = Math.round(127 * x * 6);
          normals[i+1] = 0;
          normals[i+2] = Math.round(Math.sqrt(127**2 - normals[i]**2));
        }
      }
    }
    for (let axis=0; axis<3; axis++) {
      positions[i+axis] += thickness * normals[i+axis]/127;
      colors[i+axis] = Math.round(255 * ((tint[axis]/255 + .055)/1.055)**2.4);
    }
  }
  mesh.colors = colors;
}
