(function (root) {
  const gravity = 820;
  const materials = {
    wood: { density: 0.0015, strength: 155 },
    stone: { density: 0.0038, strength: 265 },
    seal: { density: 0.0022, strength: 82 }
  };
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const dead = body => body.hp <= 0;

  function create(block) {
    const mass = block.w * block.h * materials[block.kind].density;
    return {
      ...block, x: block.x + block.w / 2, y: block.y + block.h / 2,
      vx: 0, vy: 0, angle: 0, spin: 0, sleeping: true, quiet: 0,
      invMass: 1 / mass, invInertia: 12 / (mass * (block.w ** 2 + block.h ** 2)),
      hp: block.kind === 'stone' ? 2 : 1
    };
  }

  function axes(body) {
    const x = Math.cos(body.angle);
    const y = Math.sin(body.angle);
    return [{ x, y }, { x: -y, y: x }];
  }

  function vertices(body) {
    const [u, v] = axes(body);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({
      x: body.x + u.x * a * body.w / 2 + v.x * b * body.h / 2,
      y: body.y + u.y * a * body.w / 2 + v.y * b * body.h / 2
    }));
  }

  function interval(points, axis) {
    const values = points.map(point => dot(point, axis));
    return [Math.min(...values), Math.max(...values)];
  }

  function manifold(a, b) {
    const av = vertices(a);
    const bv = vertices(b);
    let depth = Infinity;
    let normal;
    for (const axis of [...axes(a), ...axes(b)]) {
      const [amin, amax] = interval(av, axis);
      const [bmin, bmax] = interval(bv, axis);
      const overlap = Math.min(amax - bmin, bmax - amin);
      if (overlap <= 0) return undefined;
      if (overlap < depth) {
        depth = overlap;
        normal = amax - bmin <= bmax - amin ? axis : { x: -axis.x, y: -axis.y };
      }
    }
    const [, aFace] = interval(av, normal);
    const [bFace] = interval(bv, normal);
    const tangent = { x: -normal.y, y: normal.x };
    // A face supplies both ends of its contact patch. A corner supplies one.
    const aEdges = interval(av.filter(p => aFace - dot(p, normal) <= depth + 1), tangent);
    const bEdges = interval(bv.filter(p => dot(p, normal) - bFace <= depth + 1), tangent);
    const lo = Math.max(aEdges[0], bEdges[0]);
    const hi = Math.min(aEdges[1], bEdges[1]);
    const plane = (aFace + bFace) / 2;
    const points = (hi - lo > 3 ? [lo, hi] : [(lo + hi) / 2]).map(t => ({
      x: normal.x * plane + tangent.x * t, y: normal.y * plane + tangent.y * t
    }));
    return { normal, depth, points };
  }

  function arm(body, point) {
    return { x: point.x - body.x, y: point.y - body.y };
  }

  function velocity(body, r) {
    return { x: body.vx - body.spin * r.y, y: body.vy + body.spin * r.x };
  }

  const invMass = body => body.sleeping ? 0 : body.invMass;
  const invInertia = body => body.sleeping ? 0 : body.invInertia;

  function impulse(body, r, x, y) {
    body.vx += x * invMass(body);
    body.vy += y * invMass(body);
    body.spin += cross(r, { x, y }) * invInertia(body);
  }

  function impact(body, speed, onChip) {
    if (!body.kind || speed < materials[body.kind].strength || dead(body)) return;
    body.hp--;
    onChip(body);
  }

  function wake(body) {
    body.sleeping = false;
    body.quiet = 0;
  }

  function resolve(a, b, contact, onChip) {
    const { normal, points, depth } = contact;
    const approach = dot({ x: a.vx - b.vx, y: a.vy - b.vy }, normal);
    if (approach > 34 || depth > 1.25) {
      if (a.sleeping) wake(a);
      if (b.sleeping) wake(b);
    }
    const correction = Math.max(0, depth - 0.10) * 0.65 / (invMass(a) + invMass(b));
    a.x -= normal.x * correction * invMass(a);
    a.y -= normal.y * correction * invMass(a);
    b.x += normal.x * correction * invMass(b);
    b.y += normal.y * correction * invMass(b);
    const tangent = { x: -normal.y, y: normal.x };
    for (const point of points) {
      const ra = arm(a, point);
      const rb = arm(b, point);
      const va = velocity(a, ra);
      const vb = velocity(b, rb);
      const relative = { x: va.x - vb.x, y: va.y - vb.y };
      const closing = dot(relative, normal);
      if (closing <= 0) continue;
      const massOn = axis => invMass(a) + invMass(b) +
        cross(ra, axis) ** 2 * invInertia(a) + cross(rb, axis) ** 2 * invInertia(b);
      const push = closing * (closing > 75 ? 1.13 : 1) / massOn(normal);
      const slide = clamp(dot(relative, tangent) / massOn(tangent), -push * 0.62, push * 0.62);
      const x = push * normal.x + slide * tangent.x;
      const y = push * normal.y + slide * tangent.y;
      impulse(a, ra, -x, -y);
      impulse(b, rb, x, y);
      if (b.kind) {
        impact(a, push * a.invMass, onChip);
        impact(b, push * b.invMass, onChip);
      }
      if (dead(a) || dead(b)) break;
    }
  }

  function step(blocks, width, floor, dt, onChip) {
    const live = blocks.filter(block => !dead(block));
    const boundary = (x, y, w, h) => ({ x, y, w, h, angle: 0, vx: 0, vy: 0, spin: 0, invMass: 0, invInertia: 0 });
    const walls = [boundary(width / 2, floor + 100, width + 200, 200),
      boundary(-50, floor / 2, 100, floor + 400), boundary(width + 50, floor / 2, 100, floor + 400)];
    if (live.every(body => body.sleeping)) return;
    for (const body of live) {
      if (!body.sleeping) continue;
      const probe = { ...body, y: body.y + 1.8 };
      const supported = [walls[0], ...live].some(other => other !== body && other.y > body.y &&
        (!other.kind || other.sleeping) && Math.abs(other.x - body.x) <= (other.w + other.h + body.w + body.h) / 2 &&
        manifold(probe, other)?.normal.y > 0.3);
      if (!supported) wake(body);
    }
    for (const body of live) {
      if (body.sleeping) continue;
      body.vy += gravity * dt;
      body.vx *= 1 - dt * 0.65;
      body.vy *= 1 - dt * 0.23;
      body.spin *= 1 - dt * 0.85;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.angle += body.spin * dt;
    }
    for (let pass = 0; pass < 5; pass++) {
      for (let i = 0; i < live.length; i++) {
        const a = live[i];
        if (dead(a)) continue;
        for (const b of [...walls, ...live.slice(i + 1)]) {
          if (dead(b) || a.sleeping && (b.sleeping || !b.kind)) continue;
          if (Math.abs(a.x - b.x) > (a.w + a.h + b.w + b.h) / 2 ||
              Math.abs(a.y - b.y) > (a.w + a.h + b.w + b.h) / 2) continue;
          const contact = manifold(a, b);
          if (contact) resolve(a, b, contact, onChip);
          if (dead(a)) break;
        }
      }
    }
    for (const body of live) {
      if (body.sleeping) continue;
      body.quiet = Math.hypot(body.vx, body.vy) < 8 && Math.abs(body.spin) < 0.16 ? body.quiet + dt : 0;
      if (body.quiet > 0.65) {
        Object.assign(body, { vx: 0, vy: 0, spin: 0, sleeping: true });
      }
    }
  }

  function wakeAbove(blocks, support) {
    // Removing a support must wake any blocks whose weight it carried.
    const top = Math.min(...vertices(support).map(point => point.y));
    for (const body of blocks) {
      if (dead(body) || !body.sleeping || body.y >= support.y) continue;
      const corners = vertices(body);
      const [left, right] = interval(corners, { x: 1, y: 0 });
      const bottom = Math.max(...corners.map(point => point.y));
      if (right > support.x - support.w / 2 && left < support.x + support.w / 2 &&
          Math.abs(top - bottom) < 11) wake(body);
    }
  }

  function seedContact(blocks, x, y, radius) {
    for (const body of blocks) {
      if (dead(body)) continue;
      const [u, v] = axes(body);
      const offset = arm(body, { x, y });
      const px = dot(offset, u);
      const py = dot(offset, v);
      const qx = clamp(px, -body.w / 2, body.w / 2);
      const qy = clamp(py, -body.h / 2, body.h / 2);
      const gap = Math.hypot(px - qx, py - qy);
      if (gap > radius) continue;
      const point = { x: body.x + u.x * qx + v.x * qy, y: body.y + u.y * qx + v.y * qy };
      const normal = gap > 0.001 ? { x: (x - point.x) / gap, y: (y - point.y) / gap }
        : body.w / 2 - Math.abs(px) < body.h / 2 - Math.abs(py)
          ? { x: u.x * (Math.sign(px) || 1), y: u.y * (Math.sign(px) || 1) }
          : { x: v.x * (Math.sign(py) || 1), y: v.y * (Math.sign(py) || 1) };
      return { body, point, normal, gap };
    }
    return undefined;
  }

  function hitSeed(contact, seedVelocity, onChip) {
    const { body, point, normal } = contact;
    const r = arm(body, point);
    const surface = velocity(body, r);
    const closing = dot({ x: surface.x - seedVelocity.x, y: surface.y - seedVelocity.y }, normal);
    if (closing <= 0) return seedVelocity;
    wake(body);
    const seedInvMass = 1 / 2.3;
    const push = closing * 1.38 / (seedInvMass + body.invMass + cross(r, normal) ** 2 * body.invInertia);
    impulse(body, r, -push * normal.x, -push * normal.y);
    impact(body, closing * 0.72, onChip);
    return { x: seedVelocity.x + push * seedInvMass * normal.x,
      y: seedVelocity.y + push * seedInvMass * normal.y };
  }

  root.RampartPhysics = { gravity, create, step, seedContact, hitSeed, wakeAbove };
})(typeof module === 'object' ? module.exports : globalThis);
