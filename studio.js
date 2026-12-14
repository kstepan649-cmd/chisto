import * as T from './three.module.js'
const V = T.Vector3,
  clamp = T.MathUtils.clamp
const fabrics = ['#3a5c96', '#968069', '#608377', '#ac603a']
function textile() {
  const size = 512,
    data = new Uint8Array(size * size * 4)
  let seed = 3412
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const yarn = Array.from({ length: size }, () => rand() - 0.5)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        a = x % 4,
        b = y % 4,
        warp = ((x >> 2) + (y >> 2)) % 2
      data[i] = clamp(
        128 +
          85 * (rand() - 0.5) +
          38 * yarn[x] +
          28 * yarn[y] +
          (warp ? Math.sin(a * 1.57) : Math.sin(b * 1.57)) * 45,
        0,
        255,
      )
      data[i + 1] = rand() * 255
      data[i + 2] = rand() * 255
      data[i + 3] = 255
    }
  const tex = new T.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
const vertex = `
attribute float occlusion;
varying vec3 p,n,local;
varying float ao;
void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;
 n=mat3(modelMatrix)*normal;
 local=position;ao=occlusion;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment = `
uniform vec3 tint;
uniform sampler2D cloth;
uniform float highlight, wipe, dirt,kind,trim,surface;
varying vec3 p,n,local;
varying float ao;
float spot(vec3 center,vec3 scale,float ragged){
 float r=length((p-center)*scale)+ragged;
 return (1.-smoothstep(.72,1.08,r))*(.62+.38*smoothstep(.57,.84,r));
}
void main(){
 vec3 N=normalize(n),eye=normalize(cameraPosition-p);
 vec3 light=normalize(vec3(-.72,1.,.51));
 vec3 blend=pow(abs(N),vec3(5.));blend/=dot(blend,vec3(1));
 vec3 q=local*5.;
 vec3 grain=texture2D(cloth,q.xy).rgb*blend.z+texture2D(cloth,q.zy).rgb*blend.x+texture2D(cloth,q.xz).rgb*blend.y;
 vec3 fleck=texture2D(cloth,gl_FragCoord.xy/512.).rgb-.5;
 float noise=(grain.r-.5)*1.6+fleck.g*.202;
 float cloud=texture2D(cloth,(p.xy+p.zy)*.036).g-.5;
 float fuzz=kind==3.?.05:kind==1.?.22:.106;
 float satin=pow(1.-max(0.,dot(eye,N)),3.);
 float diffuse=max(0.,dot(N,light));
 float lum=.33+.36*N.y+.05*N.z+1.12*diffuse+.15*max(0.,N.x)+.08*max(0.,-N.y);
 float spec=pow(max(0.,dot(N,normalize(light+eye))),kind==3.?24.:7.);
 vec3 col=tint*lum+vec3(fuzz*(satin+.25*spec)+spec*(kind==3.?.31:.013));
 col*=ao*trim*max(.15,1.+noise*(kind==0.?1.48:kind==2.?1.95:.56)+cloud*(kind==1.?.15:.06));
 vec2 uv=vec2(p.x+.42*p.y,p.z+.71*p.y);
 float rough=texture2D(cloth,uv*.14).g*.35+texture2D(cloth,uv*.042).b*.31-.33+noise*.2;
 float stain=spot(vec3(.08,.47,.23),vec3(5.,5.,8.),rough)+spot(vec3(-.15,.47,.28),vec3(18.,7.,19.),rough);
 if(dirt>0.)stain+=spot(vec3(-.55,.69,-.21),vec3(6.,7.,6.),rough)+spot(vec3(.79,.43,.42),vec3(7.,8.,5.),rough);
 if(dirt>1.)stain+=spot(vec3(.54,.65,-.23),vec3(4.,4.,6.),rough)+spot(vec3(-.8,.47,.1),vec3(3.,6.,4.),rough);
 if(surface>0.){
   stain=spot(vec3(.07,surface,.2),vec3(4.,3.,5.),rough);
   if(dirt>0.)stain+=spot(vec3(-.44,surface,-.32),vec3(5.,3.,5.),rough);
   if(dirt>1.)stain+=spot(vec3(.69,surface,-.16),vec3(4.,3.,3.),rough);
 }else if(surface<0.){
   if(dirt>0.)stain+=spot(vec3(-.09,.7,-.14),vec3(7.,6.,5.),rough);
   if(dirt>1.)stain+=spot(vec3(-.21,.46,.05),vec3(6.,4.,5.),rough);
 }
 float edge=p.x+.13*p.z+.08*p.y-wipe;
 float mask=smoothstep(-.05,.05,edge+.035*rough);
 col=mix(col,col*vec3(.29,.144,.082)+vec3(.033,.009,.002),mask*min(1.,stain));
 col+=vec3(.08,.14,.21)*exp(-abs(edge)*38.)*ao;
 if(surface<0. && highlight>0.){
   float part=abs(p.x)>.355?3.:(p.y>.51 || p.z<-.24?2.:1.);
   col=part==highlight ? col*1.25+vec3(.025,.11,.21) : col*.38;
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
// Round the panels and gather excess cloth near the stitched edges.
function panel(size, r, puff, seed, loose, weak) {
  const half = size.clone().multiplyScalar(0.5),
    core = half.clone().addScalar(-r)
  const count = weak ? (loose ? 34 : puff > 0.025 ? 28 : 18) : loose ? 56 : puff > 0.025 ? 42 : 25
  const geo = new T.BoxGeometry(...size, count, Math.min(count, Math.ceil(size.y * 64) + 14), count)
  const pos = geo.attributes.position,
    edges = []
  function shape(v) {
    const u = v.clone().divide(half),
      a = Math.abs(u.x),
      b = Math.abs(u.y),
      c = Math.abs(u.z)
    const base = v.clone().clamp(core.clone().negate(), core),
      normal = v.clone().sub(base).normalize()
    const t = u.x * 1.4 + u.z * 0.75 + seed,
      h = u.y * 1.1 + u.z * 0.44
    const waves = (s, k) =>
      Math.sin(s * 22 + k * 3 + Math.sin(11 * s)) * Math.pow(Math.abs(Math.cos(s * 9 + k)), 6)
    let d =
      puff *
      ((1 - b * b) * (1 - c * c) * Math.abs(normal.x) +
        (1 - a * a) * (1 - c * c) * Math.abs(normal.y) +
        (1 - a * a) * (1 - b * b) * Math.abs(normal.z))
    d += puff * (0.047 * Math.sin(6 * t + 3 * h) + 0.019 * Math.cos(11 * h - 4 * t))
    d +=
      puff *
      (loose ? 0.083 : 0.048) *
      (waves(t, h) * b ** 4 * (loose || puff > 0.04 ? 1 : 0.55) +
        waves(h + seed, t) * a ** 4 +
        waves(u.x + seed, u.z) * c ** 4 * (loose || puff > 0.04 ? b ** 6 : 1))
    if (loose) {
      base.x *= 1 + 0.135 * b ** 4
      base.y *= 1 + 0.12 * a ** 4
      d -= 0.016 * Math.exp(-((u.x + 0.16) ** 2 + u.y ** 2) * 11)
    }
    return base.addScaledVector(normal, r + d)
  }
  for (let i = 0; i < pos.count; i++) {
    const v = new V().fromBufferAttribute(pos, i)
    if (
      +(Math.abs(v.x) > half.x - 0.00001) +
        +(Math.abs(v.y) > half.y - 0.00001) +
        +(Math.abs(v.z) > half.z - 0.00001) >
      1
    )
      edges.push(i)
    const shaped = shape(v)
    pos.setXYZ(i, shaped.x, shaped.y, shaped.z)
  }
  geo.computeVertexNormals()
  // Reconcile duplicate normals at UV boundaries.
  const normals = geo.attributes.normal,
    map = new Map()
  for (const i of edges) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((n) => n.toFixed(5)).join()
    const arr = map.get(key) || []
    arr.push(i)
    map.set(key, arr)
  }
  for (const ids of map.values())
    if (ids.length > 1) {
      const avg = new V()
      for (const i of ids) avg.add(new V().fromBufferAttribute(normals, i))
      avg.normalize()
      for (const i of ids) normals.setXYZ(i, ...avg)
    }
  function piping(axis, slice) {
    const points = [],
      axes = ['x', 'y', 'z'].filter((k) => k !== axis)
    for (let i = 0; i < 160; i++) {
      const angle = (i * Math.PI) / 80,
        x = Math.cos(angle),
        y = Math.sin(angle),
        v = new V()
      v[axis] = slice
      v[axes[0]] = x / Math.max(Math.abs(x), Math.abs(y))
      v[axes[1]] = y / Math.max(Math.abs(x), Math.abs(y))
      points.push(shape(v.multiply(half)))
    }
    return new T.TubeGeometry(
      new T.CatmullRomCurve3(points, true),
      200,
      loose ? 0.003 : 0.0024,
      5,
      true,
    )
  }
  return { geo, piping, core, r }
}
export function studio(host) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.01, 60)
  const weak = navigator.hardwareConcurrency <= 4 || innerWidth < 600
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false })
  const canvas = renderer.domElement
  host.replaceChildren(canvas)
  const uniforms = {
    cloth: { value: textile() },
    tint: { value: new T.Color() },
    highlight: { value: 0 },
    wipe: { value: 4 },
    kind: { value: 0 },
    dirt: { value: 0 },
    surface: { value: 0 },
  }
  const mats = [1, 0.72].map(
    (trim) =>
      new T.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { ...uniforms, trim: { value: trim } },
      }),
  )
  const leg = new T.MeshStandardMaterial({ color: 0x241d19 })
  scene.add(new T.HemisphereLight(0xfffaff, 0x44332a, 2))
  const group = new T.Group()
  scene.add(group)
  let width,
    depth,
    last = '',
    yaw = -0.415,
    pitch = 0.278,
    zoom = 1,
    aim = yaw,
    tilt = pitch,
    spin = 0,
    frame,
    drag,
    target = 4,
    shown = 4,
    back = null
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function build(seats, form, type) {
    group.traverse((o) => {
      o.geometry?.dispose()
      if (o.material?.map) {
        o.material.map.dispose()
        o.material.dispose()
      }
    })
    group.clear()
    const chair = type === 'chair',
      flat = ['mat', 'rug'].includes(type),
      unit = chair ? 0.73 : 0.715
    width = flat ? 2.16 : unit * seats + 0.48
    depth = flat ? 1.5 : form ? 1.68 : 1.04
    const objects = []
    function part(x, y, z, w, h, d, r, puff, axis, slices, rx = 0, ry = 0, rz = 0, loose = false) {
      const geo = panel(new V(w, h, d), r, puff, x + y * 2, loose, weak)
      const obj = new T.Mesh(geo.geo, mats[0])
      obj.position.set(x, y, z)
      obj.rotation.set(rx, ry, rz)
      group.add(obj)
      obj.updateMatrixWorld()
      for (const slice of slices) obj.add(new T.Mesh(geo.piping(axis, slice), mats[1]))
      objects.push({ ...geo, obj, inv: obj.matrixWorld.clone().invert() })
    }
    function shadow(x, z, w, d) {
      const c = document.createElement('canvas')
      c.width = 512
      c.height = 512
      const ctx = c.getContext('2d')
      for (const [blur, alpha, scale] of [
        [30, 0.15, 1.02],
        [16, 0.36, 0.95],
        [9, 0.6, 0.91],
      ]) {
        ctx.filter = 'blur(' + blur + 'px)'
        ctx.fillStyle = 'rgba(26,27,34,' + alpha + ')'
        ctx.beginPath()
        ctx.roundRect(256 - 128 * scale, 256 - 128 * scale, 256 * scale, 256 * scale, 24)
        ctx.fill()
      }
      const o = new T.Mesh(
        new T.PlaneGeometry(w * 2, d * 2),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
      )
      o.rotation.x = -Math.PI / 2
      o.position.set(x, 0, z)
      group.add(o)
    }
    function footAt(x, z) {
      const foot = new T.Mesh(new T.CylinderGeometry(0.054, 0.044, 0.11, 20), leg)
      foot.position.set(x, 0.055, z)
      group.add(foot)
      shadow(x, z, 0.14, 0.14)
    }
    uniforms.surface.value = chair ? -1 : flat ? (type === 'mat' ? 0.26 : 0.046) : 0
    if (flat) {
      let h = type === 'mat' ? 0.25 : 0.036
      part(0, h / 2 + 0.01, 0, width, h, depth, h * 0.32, 0.005, 'y', [-0.7, 0.7])
      shadow(0, 0, width, depth)
    } else {
      shadow(0, 0, width, 1.01)
      part(0, 0.177, 0, width - 0.055, 0.202, 0.994, 0.065, 0.009, 'y', [0.58])
      part(0, 0.503, -0.406, width - 0.28, 0.65, 0.209, 0.081, 0.017, 'z', [-0.35])
      for (const side of [-1, 1]) {
        const x = side * (width / 2 - 0.121)
        part(x, 0.377, 0, 0.248, 0.592, 1.05, 0.099, 0.022, 'x', [-0.52, 0.52])
        for (const z of [-0.395, 0.395]) {
          footAt(x, z)
        }
      }
      for (let i = 0; i < seats; i++) {
        const x = (i - (seats - 1) / 2) * unit,
          ext = (form && i === seats - 1) || (form === 2 && i === 0) ? 0.64 : 0
        if (ext) {
          part(x, 0.17, 0.786, unit, 0.2, 0.72, 0.066, 0.007, 'y', [0.53])
          shadow(x, 0.72, unit, 0.87)
          footAt(x - 0.23, 1.02)
          footAt(x + 0.23, 1.02)
        }
        part(
          x,
          0.374,
          0.112 + ext / 2,
          unit - 0.004,
          0.205,
          0.871 + ext,
          0.078,
          0.024,
          'y',
          [-0.57, 0.57],
        )
        part(
          x,
          0.702,
          -0.246,
          unit - 0.006,
          0.506,
          0.214,
          0.098,
          0.052,
          'z',
          [0.16],
          -0.176,
          0,
          0.009 * Math.cos(i * 3),
        )
      }
      if (!chair)
        for (const side of [-1, 1]) {
          part(
            side * ((unit * seats) / 2 - 0.212),
            0.687,
            0.05,
            0.456,
            0.425,
            0.196,
            0.083,
            0.061,
            'z',
            [0],
            -0.24,
            -side * 0.52,
            -side * 0.29,
            true,
          )
        }
    }
    // Bake contact shading against nearby rounded volumes in model space.
    const v = new V(),
      a = new V()
    for (const self of objects) {
      self.obj.traverse((o) => {
        const pos = o.geometry.attributes.position,
          oc = new Float32Array(pos.count)
        const neighbors = objects.filter(
          (b) =>
            b !== self &&
            Math.abs(b.obj.position.x - self.obj.position.x) < b.core.x + self.core.x + 0.46,
        )
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(self.obj.matrixWorld)
          let light = flat ? 1 : 0.34 + 0.66 * clamp((v.y - 0.07) * 3.2, 0, 1)
          for (const b of neighbors) {
            a.copy(v).applyMatrix4(b.inv)
            const dx = Math.max(0, Math.abs(a.x) - b.core.x),
              dy = Math.max(0, Math.abs(a.y) - b.core.y),
              dz = Math.max(0, Math.abs(a.z) - b.core.z)
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) - b.r
            if (dist < 0.24) light *= 1 - 0.82 * Math.exp(-Math.max(0, dist) * 17)
          }
          oc[i] = Math.max(0.09, light)
        }
        o.geometry.setAttribute('occlusion', new T.BufferAttribute(oc, 1))
      })
    }
  }
  let previousFrame = 0
  function paint(now) {
    const dt = clamp(now - previousFrame, 1, 80)
    previousFrame = now
    frame = 0
    // Integrate an exponentially decaying angular velocity in radians/ms.
    if (!drag && spin) {
      const decay = Math.exp(-dt / 135)
      aim += spin * 135 * (1 - decay)
      spin *= decay
      if (Math.abs(spin) < 0.000008) spin = 0
    }
    const follow = reduced ? 1 : 1 - Math.exp(-dt / (drag ? 34 : 57))
    yaw += (aim - yaw) * follow
    pitch += (tilt - pitch) * follow
    if (spin || Math.abs(aim - yaw) + Math.abs(tilt - pitch) > 0.00015) draw()
    else {
      yaw = aim
      pitch = tilt
    }
    if (Math.abs(target - shown) > 0.001) {
      const step = (dt * (width + 0.96)) / 1450
      shown += clamp(target - shown, -step, step)
      if (reduced) shown = target
      draw()
    }
    uniforms.wipe.value = shown
    const h = host.clientHeight,
      w = host.clientWidth
    if (!w || !h || !width) return
    camera.aspect = w / h
    const distance =
      Math.max(
        (width + 0.65 + (depth > 1.5 ? 0.26 : 0)) / camera.aspect,
        Math.max(depth === 1.5 ? 2.08 : 1.62, Math.min(width * 0.43 + 0.61, 2.34)) + (depth > 1.5 ? 0.36 : 0),
      ) /
      (2 * Math.tan((Math.PI * 13) / 180)) /
      zoom
    const center = depth === 1.5 ? 0.14 : 0.371,
      z = (depth - 1.04) * 0.35
    camera.position.set(
      distance * Math.sin(yaw) * Math.cos(pitch),
      center + distance * Math.sin(pitch),
      z + distance * Math.cos(yaw) * Math.cos(pitch),
    )
    camera.lookAt(0, center, z)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  function draw() {
    if (!frame) {
      previousFrame = performance.now()
      frame = requestAnimationFrame(paint)
    }
  }
  const resize = new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, weak ? 1.1 : 1.7))
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    draw()
  })
  resize.observe(host)
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return
    spin = 0
    aim = yaw
    tilt = pitch
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp,
      scale:clamp(4.6 / host.clientWidth, 0.0045, 0.0085)}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const elapsed = Math.max(1, e.timeStamp - drag.t)
    const delta = (drag.x - e.clientX) * drag.scale
    aim += delta
    const velocity = clamp(delta / elapsed, -0.004, 0.004)
    spin += (velocity - spin) * (1 - Math.exp(-elapsed / 45))
    if (e.pointerType !== 'touch' || host.closest('.full'))
      tilt = clamp(tilt + (e.clientY - drag.y) * 0.0035, 0.06, 1.3)
    Object.assign(drag, {x:e.clientX, y:e.clientY, t:e.timeStamp})
    draw()
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (drag?.id !== e.pointerId) return
    spin = reduced || e.type !== 'pointerup' ? 0 :
      spin * Math.exp(-Math.max(0, e.timeStamp - drag.t) / 38)
    drag = null
    draw()
  }
  return {
    update(s, clean, highlight = 0) {
      uniforms.highlight.value = highlight
      const key = [s.id === 'sofa' ? s.seats : 1, s.form, s.id].join()
      if (key !== last) {
        last = key
        build(s.id === 'chair' ? 1 : s.seats, s.form, s.id)
        zoom = 1
        spin = 0
        tilt = pitch = ['rug', 'mat'].includes(s.id) ? 0.71 : 0.278
      }
      uniforms.tint.value.set(fabrics[s.fabric])
      uniforms.kind.value = s.fabric
      uniforms.dirt.value = s.dirt
      const end = width / 2 + 0.48
      if (clean !== back) {
        shown = clean && back !== null ? -end : end
        back = clean
      } else if (clean && shown === target) shown = end
      target = clean ? end : -end
      if (!clean || reduced) shown = target
      draw()
    },
    control(op) {
      if (op === 'reset') {
        zoom = 1
        aim = -0.415 + Math.round((yaw + 0.415) / (2 * Math.PI)) * 2 * Math.PI
        tilt = depth === 1.5 ? 0.71 : 0.278
        spin = 0
      }
      if (op === 'left' || op === 'right') {
        spin = 0
        aim += op === 'left' ? -0.32 : 0.32
      }
      if (op === 'plus' || op === 'minus') zoom = clamp(zoom + (op === 'plus' ? 0.15 : -0.15), 0.7, 1.9)
      draw()
    },
  }
}
