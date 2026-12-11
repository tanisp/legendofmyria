// The first hit that crosses zero owns the death, even if another status ticks afterward.
export function enemyDeathStyle(events, anchor) {
  const change = events.findLast(event => event.from === anchor && event.mode === 'hp' &&
    event.art[0]?.previous > 0 && event.art[0].hp <= 0)?.art[0];
  const status = change?.damageParts?.find((part) => part.type === 'bleed' || part.type === 'poison');
  const cause = change?.hit ? 'attack' : (status?.type ?? 'ability');
  const amount =
    change?.lethalDamage ?? change?.amount ?? status?.amount ?? (change ? change.previous - change.hp : 0);
  const tier = cause === 'attack' && amount >= 50 ? 3 : amount >= 30 ? 2 : amount >= 10 ? 1 : 0;
  return { cause, tier };
}
function create(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
// Capture the active art (including mod variants) without reading pixel data.
function capture(sprite) {
  const tray = sprite.classList.contains('enemy-uses-tray');
  const face = sprite.querySelector(sprite.classList.contains('board-location')
    ? ':scope > button:first-child > img' : tray ? '.enemy-tray-art' : '.enemy-card-art');
  if (!face?.naturalWidth) return;
  const box = sprite.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const sheet = create(240, 336),
    ctx = sheet.getContext('2d');
  if (!ctx) return;
  ctx.scale(240 / box.width, 336 / box.height);
  function paint(img) {
    const rect = img.getBoundingClientRect();
    if (!img.naturalWidth || !rect.width || !rect.height) return;
    const scale = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
    const w = img === face && tray ? rect.width : img.naturalWidth * scale,
      h = img === face && tray ? rect.height : img.naturalHeight * scale;
    ctx.drawImage(
      img,
      rect.left - box.left + (rect.width - w) / 2,
      rect.top - box.top + (rect.height - h) / 2,
      w,
      h,
    );
  }
  ctx.save();
  if (tray && sprite.classList.contains('tray-has-intentions')) {
    ctx.fillStyle = '#28191d';
    ctx.fillRect(0, 0, box.width, box.height);
    ctx.beginPath();
    ctx.rect(0, 0, box.width, box.height * 0.74);
    ctx.clip();
  }
  paint(face);
  ctx.restore();
  sprite.querySelectorAll('.intention-card img,.mat-tokens img').forEach(paint);
  const hp = sprite.querySelector('.tray-hp');
  if (hp?.offsetWidth) {
    const rect = hp.getBoundingClientRect();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 3;
    ctx.font = 'bold ' + rect.height + 'px Georgia';
    ctx.fillText(hp.textContent, rect.left - box.left + rect.width / 2, rect.top - box.top + rect.height / 2);
  }
  return sheet;
}
// Follow the existing Web Animation clock, including fast mode, cancellation and finale timing.
// The sprite stays fully visible until the canvas takes over or the scene is removed.
export function animateEnemyDeath(sprite, animation, delay, duration, style) {
  let frame,
    timer,
    draw,
    canvas,
    finished = false;
  const cleanup = () => {
    finished = true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    canvas?.remove();
  };
  animation.finished.then(cleanup, cleanup);
  function tick() {
    if (finished || !sprite.isConnected || animation.playState === 'idle') return;
    const progress = ((animation.currentTime ?? 0) - delay) / duration;
    if (progress >= 1) return;
    if (progress >= 0) {
      if (!draw) {
        const sheet = capture(sprite);
        if (!sheet) return;
        canvas = create(600, 756);
        if (!canvas.getContext('2d')) return;
        canvas.dataset.enemyDeath = style.cause;
        canvas.dataset.tier = style.tier;
        Object.assign(canvas.style, {
          position: 'absolute',
          width: '250%',
          height: '225%',
          left: '-75%',
          top: '-62.5%',
          maxWidth: 'none',
          maxHeight: 'none',
          pointerEvents: 'none',
        });
        draw = renderer(canvas, sheet, style, sprite.offsetWidth / sprite.offsetHeight,
          sprite.classList.contains('board-location'));
        for (const child of sprite.children) child.style.visibility = 'hidden';
        sprite.style.overflow = 'visible';
        sprite.append(canvas);
      }
      draw(progress);
    }
    frame = requestAnimationFrame(tick);
  }
  timer = setTimeout(
    () => {
      frame = requestAnimationFrame(tick);
    },
    Math.max(0, delay - 35),
  );
}

function renderer(c, sheet, { cause, tier }, aspect, location) {
  // Cut fragments from the occupied half-hex so the glowing edges never outline empty corners.
  const outline = location
    ? [[-120,-168],[120,-168],[120,0],[0,168],[-120,0]]
    : [[-120,-168],[120,-168],[120,168],[-120,168]];
  // Keep the shockwave and sigil round on both single and double trays.
  const circleScale = Math.sqrt(aspect * 336 / 240);
  const roundEffect = () => x.scale(1 / circleScale, circleScale);
  const x = c.getContext('2d'),
    pi = Math.PI,
    T = pi * 2;
  const i = ['attack', 'ability', 'bleed', 'poison'].indexOf(cause),
    k = Math.min(1, tier / 2);
  const m = i >= 2 ? create(240, 336).getContext('2d') : null;
  const layer = m?.canvas;
  const clamp = (a) => Math.min(1, Math.max(0, a)),
    ease = (a) => 1 - (1 - clamp(a)) ** 3;
  function glow(a, b, r, col, opacity) {
    if (r <= 0) return;
    x.save();
    x.globalAlpha *= clamp(opacity);
    let g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    x.fillStyle = g;
    x.fillRect(a - r, b - r, 2 * r, 2 * r);
    x.restore();
  }
  function line(a, b, d, e, col, w) {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(d, e);
    x.stroke();
  }
  function ring(a, b, r, col, w) {
    x.beginPath();
    x.arc(a, b, r, 0, T);
    x.strokeStyle = col;
    x.lineWidth = w;
    x.stroke();
  }
  function split(poly, ang, off, sign) {
    let out = [],
      d = (p) => sign * (p[0] * Math.cos(ang) + p[1] * Math.sin(ang) - off);
    poly.forEach((p, i) => {
      let q = poly[(i + 1) % poly.length],
        a = d(p),
        b = d(q);
      if (a >= 0) out.push(p);
      if (a * b < 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b)));
    });
    return out;
  }
  let shards;
  function explode(t, r) {
    if (!shards) {
      let seed = 519;
      const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      const pts = Array.from({ length: 62 }, () => [rnd() * 240 - 120, rnd() * 336 - 168]);
      shards = pts.map(([a, b], i) => {
        let p = outline;
        pts.forEach(([u, v], j) => {
          if (i !== j) {
            let angle = Math.atan2(v - b, u - a);
            p = split(p, angle, ((a + u) * Math.cos(angle) + (b + v) * Math.sin(angle)) / 2, -1);
          }
        });
        return {
          p,
          a,
          b,
          angle: Math.atan2(b, a) + (rnd() - 0.5) * 0.55,
          spin: (rnd() - 0.5) * 11,
          speed: 95 + rnd() * 205,
        };
      });
    }
    let u = clamp((t - 0.13) / 0.83),
      f = 1 - (1 - u) ** 2.1;
    if (t < 0.13) {
      x.save();
      let q = t / 0.13;
      x.scale(1 - 0.07 * q, 1 - 0.07 * q);
      x.drawImage(sheet, -120, -168);
      glow(0, 0, 15 + 105 * q, '#ff8080', q);
      x.restore();
      return;
    }
    x.save();
    roundEffect();
    for (let j = 0; j < 18; j++) {
      let h = (T * j) / 18 + r() * 0.4,
        d = (55 + r() * 96) * ease(u),
        size = (44 + r() * 46) * ease(u * 3);
      glow(d * Math.cos(h), d * Math.sin(h) - 65 * u, size, '#322630', 0.84 * (1 - u));
    }
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 26; j++) {
      let h = (T * j) / 26 + r() * 0.25,
        d = (32 + r() * 102) * ease(u * 1.9),
        size = (32 + r() * 60) * (1 - u);
      glow(d * Math.cos(h), d * Math.sin(h) - 42 * u, size, '#ff0703', 0.85 * (1 - u));
    }
    glow(0, 0, 205 * (1 - u), '#ff1010', 1 - u);
    glow(0, 0, 122 * (1 - u), '#ffcaca', 1 - u);
    x.globalAlpha = clamp(1 - u * 2.6);
    ring(0, 0, 12 + ease(u * 1.8) * 222, '#ff4545', 6 * (1 - u));
    x.restore();
    x.restore();
    for (let { p, a, b, angle, spin, speed } of shards) {
      let dist = speed * f;
      x.save();
      x.globalAlpha = 1 - clamp((u - 0.34) / 0.66);
      x.translate(0.93 * a + Math.cos(angle) * dist, 0.93 * b + Math.sin(angle) * dist + 116 * u * u);
      x.rotate(spin * u);
      x.scale(0.93 * (1 - u * 0.62), 0.93 * Math.cos(spin * u) * (1 - u * 0.62));
      x.translate(-a, -b);
      x.beginPath();
      p.forEach((v) => x.lineTo(...v));
      x.closePath();
      x.clip();
      x.drawImage(sheet, -120, -168);
      x.strokeStyle = '#ff2727';
      x.lineWidth = 3 * (1 - u);
      x.stroke();
      x.restore();
    }
    glow(0, 0, 228, '#ffbaba', clamp(1 - u * 6));
    for (let j = 0; j < 115; j++) {
      let h = r() * T,
        d = (80 + 220 * r()) * f,
        w = r(),
        a = Math.cos(h),
        b = Math.sin(h),
        l = (5 + 32 * w) * (1 - u);
      x.save();
      x.globalAlpha = (1 - u) ** 1.4;
      line(
        a * d,
        b * d + 70 * u * u,
        a * (d + l),
        b * (d + l) + 70 * u * u,
        j % 3 ? '#ff1e16' : '#ff8880',
        1 + 2 * w,
      );
      x.restore();
    }
  }
  function attack(t, k, r) {
    let cuts = [
        [0.85, 0],
        [-0.85, 0],
        [0.3, 52],
        [1.5, -55],
        [-0.55, 49],
        [1.1, 90],
        [-1.2, 93],
      ].slice(0, 1 + Math.round(k * 6)),
      pieces = [outline];
    for (let [a, b] of cuts)
      pieces = pieces.flatMap((p) => [split(p, a, b, 1), split(p, a, b, -1)]).filter((p) => p.length >= 3);
    let u = clamp((t - 0.13) / 0.74);
    for (let p of pieces) {
      let [a, b] = [0, 1].map((j) => p.reduce((sum, v) => sum + v[j], 0) / p.length),
        h = Math.atan2(b, a),
        f = (0.54 + r() * 0.6) * (74 + k * 89) * u,
        rot = (r() - 0.5) * u * (1.6 + k * 4);
      x.save();
      x.globalAlpha *= 1 - clamp((u - 0.36) / 0.64);
      x.translate(a + Math.cos(h) * f, b + Math.sin(h) * f + u * u * 170);
      x.rotate(rot);
      x.translate(-a, -b);
      x.beginPath();
      p.forEach((v) => x.lineTo(...v));
      x.closePath();
      x.clip();
      x.drawImage(sheet, -120, -168);
      if (u > 0) {
        x.strokeStyle = '#ff3030';
        x.lineWidth = 4 * (1 - u);
        x.stroke();
      }
      x.restore();
    }
    x.save();
    x.globalCompositeOperation = 'lighter';
    cuts.forEach(([a, b], i) => {
      let v = clamp((t - i * 0.018) / 0.32);
      if (!v || v === 1) return;
      x.save();
      x.rotate(a);
      x.globalAlpha *= Math.sin(pi * v);
      x.shadowColor = '#ff0000';
      x.shadowBlur = 18;
      line(b, -220 + 440 * clamp((v - 0.42) * 1.8), b, -220 + 440 * clamp(v * 2.4), '#ff0a06', 10 + 7 * k);
      line(b, -220 + 440 * clamp((v - 0.42) * 1.8), b, -220 + 440 * clamp(v * 2.4), '#ffc7c7', 4);
      x.restore();
    });
    x.restore();
    glow(0, 0, 170 + 80 * k, '#ff0c08', 1.3 * Math.max(0, 1 - Math.abs(t - 0.15) * 8));
  }
  function arcane(t, k) {
    let q = clamp((t - 0.07) / 0.44),
      u = q * q,
      burst = clamp((t - 0.48) / 0.54);
    x.save();
    x.rotate(u * (0.26 + k * 0.5));
    x.scale(1 - u, 1 - u * u);
    x.drawImage(sheet, -120, -168);
    x.restore();
    x.save();
    x.globalCompositeOperation = 'lighter';
    roundEffect();
    let radius = 135 * (1 - u) + burst * (155 + 65 * k),
      al = clamp(t * 9) * (1 - burst);
    x.globalAlpha *= al;
    glow(0, 0, 180 + 70 * k, '#9861ff', 0.85);
    x.rotate(t * 2);
    for (let j = 0; j < 2 + Math.round(k * 2); j++) {
      ring(0, 0, radius * (1 - j * 0.085), '#d5adff', j ? 1 : 2.5);
    }
    for (let j = 0; j < 24; j++) {
      x.rotate(T / 24);
      line(0, radius, 0, radius + (j % 3 ? 5 : 16), '#eddfff', 2);
      if (j % 4 === 0) line(0, radius, -0.866 * radius, -0.5 * radius, '#ad7bff', 1);
    }
    x.restore();
    let z = clamp(1 - Math.abs(t - 0.5) * 5);
    glow(0, 0, 30 + z * 155, '#e0baff', z);
    x.save();
    x.globalAlpha *= z;
    for (let i = 0; i < 4; i++) {
      x.rotate(pi / 2);
      x.fillStyle = '#fffaff';
      x.beginPath();
      x.moveTo(-9, 0);
      x.lineTo(0, (i % 2 ? 192 : 145) * z);
      x.lineTo(9, 0);
      x.fill();
    }
    x.restore();
  }
  function erode(t, k, poison, r) {
    m.clearRect(0, 0, 240, 336);
    m.drawImage(sheet, 0, 0);
    let p = clamp((t - 0.09) / 0.83),
      edge = [];
    for (let i = 0; i <= 240; i++) {
      let y = poison
        ? 390 -
          455 * p +
          14 * Math.sin(i * 0.08 + t * 9) +
          10 * Math.sin(i * 0.24 + t * 6) +
          6 * Math.sin(i * 0.44)
        : -94 +
          465 * p +
          75 * Math.pow(0.5 + 0.5 * Math.sin(i * 0.153 + Math.sin(i * 0.053) * 3), 5) +
          15 * Math.sin(i * 0.079);
      edge.push(y);
    }
    m.save();
    m.globalCompositeOperation = 'source-atop';
    m.fillStyle = poison ? '#87cf27' : '#b00021';
    m.globalAlpha = clamp(t * 7) * (0.35 + 0.24 * k + 0.13 * Math.sin(t * 20));
    m.fillRect(0, 0, 240, 336);
    m.restore();
    m.beginPath();
    m.moveTo(0, poison ? 337 : -1);
    edge.forEach((y, i) => m.lineTo(i, y));
    m.lineTo(240, poison ? 337 : -1);
    m.closePath();
    m.globalCompositeOperation = 'destination-out';
    m.fill();
    m.globalCompositeOperation = 'source-atop';
    m.lineWidth = poison ? 7 : 10;
    m.strokeStyle = poison ? '#ceff6a' : '#ff243c';
    m.shadowColor = m.strokeStyle;
    m.shadowBlur = 14;
    m.stroke();
    m.shadowBlur = 0;
    if (poison) {
      for (let i = 0; i < 55 + 80 * k; i++) {
        let a = r() * 240,
          b = r() * 336,
          h = clamp((p - (1 - b / 336) * 0.76 - r() * 0.36 + 0.1) * 5);
        if (!h) continue;
        m.beginPath();
        m.arc(a, b, h * (3 + 11 * r()), 0, T);
        m.strokeStyle = '#b5ee42';
        m.lineWidth = 2;
        m.stroke();
        m.globalCompositeOperation = 'destination-out';
        m.fill();
        m.globalCompositeOperation = 'source-atop';
      }
    }
    m.globalCompositeOperation = 'source-over';
    x.drawImage(layer, -120, -168);
    for (let i = 0; i < 32 + 30 * k; i++) {
      let j = Math.floor(r() * 239),
        a = j - 120,
        b = edge[j] - 168,
        v = r(),
        w = r();
      if (b < -168 || b > 168) continue;
      if (poison) {
        glow(a, b - 35 * v, 22 + w * 35, '#8fef28', 0.065 + 0.055 * k);
      } else {
        let len = -(12 + 80 * v) * (0.8 + k * 0.6);
        x.save();
        x.globalAlpha *= 0.8;
        x.fillStyle = i % 2 ? '#9e0019' : '#ef1539';
        x.beginPath();
        x.moveTo(a - 4, b);
        x.quadraticCurveTo(a, b + len * 0.3, a + 2, b + len);
        x.lineTo(a + 4, b);
        x.fill();
        x.restore();
      }
    }
  }
  function particles(t, k, i, r) {
    x.save();
    x.globalCompositeOperation = i === 2 ? 'source-over' : 'lighter';
    for (let j = 0; j < 45 + 110 * k; j++) {
      let a = r() * T,
        v = r(),
        w = r(),
        h = r(),
        f = r(),
        u = (t - [0.11, 0.45, 0.08, 0.08][i] - h * (i < 2 ? 0.14 : 0.68)) / (0.32 + 0.38 * v);
      if (u <= 0 || u >= 1) continue;
      let d = ease(u) * (55 + 175 * w) * (0.85 + 0.4 * k),
        X = d * Math.cos(a),
        Y = d * Math.sin(a),
        size = (1 + f * 3) * (1 - u * 0.75);
      x.save();
      x.globalAlpha *= Math.sin(pi * u) ** 0.55;
      if (i === 0) {
        X += 75 * (v - 0.5);
        Y -= X * 0.42;
        line(
          X,
          Y,
          X + Math.cos(a) * size * 5,
          Y + Math.sin(a) * size * 5,
          j % 3 ? '#ff1e18' : '#ff938d',
          size * 0.68,
        );
      }
      if (i === 1) {
        x.translate(X, Y);
        x.rotate(a + u * 3);
        x.fillStyle = j % 3 ? '#b388ff' : '#f5ecff';
        x.fillRect(-size, -size, size * 2, size * 2);
        if (j % 4 === 0) glow(0, 0, size * 6, '#925aff', 0.7);
      }
      if (i === 2) {
        X = (w - 0.5) * 230 + Math.cos(a) * u * (35 + k * 76);
        Y = -152 + h * 275 + u * u * 300 - u * 53;
        x.fillStyle = j % 3 ? '#e21635' : '#8f001e';
        x.beginPath();
        x.ellipse(X, Y, size, size * (1 + u * 3), 0, 0, T);
        x.fill();
      }
      if (i === 3) {
        X = (w - 0.5) * 252 + Math.sin(a + u * 6) * 18;
        Y = 175 - h * 295 - u * (110 + 80 * k);
        glow(X, Y, 20 + v * 40, '#72cb27', 0.13);
        if (j % 3 === 0) ring(X, Y, size * 2.5, '#beff54', 1.5);
        else {
          x.fillStyle = '#b6ed49';
          x.fillRect(X, Y, size, size);
        }
      }
      x.restore();
    }
    x.restore();
  }
  return (progress) => {
    const t = progress * 1.25;
    let seed = 1234 + i * 321;
    // Stable particles from frame to frame, independent of gameplay randomness.
    const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    x.clearRect(0, 0, c.width, c.height);
    x.save();
    x.translate(c.width / 2, c.height / 2);
    x.globalAlpha = clamp((1 - progress) * 6);
    if (tier === 3) explode(t, r);
    else {
      if (i === 0) attack(t, k, r);
      else if (i === 1) arcane(t, k);
      else erode(t, k, i === 3, r);
      particles(t, k, i, r);
    }
    x.restore();
  };
}
