window.topicScenes = (() => {
  const assetRoot = 'assets/topic-backgrounds/';
  const sources = {
    mechanics: 'tiangong.png',
    electromagnetism: 'china-maglev.png',
    thermal: 'dunhuang-solar-thermal.png',
    modern: 'lop-nur-1964-illustration.png',
  };
  const imageSize = { width: 1536, height: 1024 };

  // Silhouettes keep the photographed station separate from its original background.
  const stationShapes = [
    [[313,88],[362,99],[317,346],[266,338]],
    [[370,100],[417,111],[371,355],[322,346]],
    [[258,361],[310,372],[261,618],[209,606]],
    [[317,373],[367,382],[315,624],[264,614]],
    [[1289,180],[1347,190],[1308,471],[1244,458]],
    [[1353,194],[1419,202],[1369,479],[1311,467]],
    [[1237,476],[1300,485],[1276,761],[1211,753]],
    [[1307,487],[1376,498],[1336,774],[1277,764]],
    [[263,330],[392,350],[415,389],[258,365]],
    [[1228,446],[1381,464],[1373,494],[1223,474]],
    [[301,332],[342,335],[354,324],[391,340],[419,330],[473,329],[473,305],[495,305],
      [495,324],[519,324],[532,332],[579,331],[620,337],[658,345],[693,372],[723,372],
      [730,357],[751,343],[743,331],[737,319],[756,316],[770,325],[761,341],[784,346],
      [803,330],[835,333],[855,346],[852,366],[890,374],[918,364],[962,366],[985,357],
      [1017,365],[1043,377],[1095,380],[1145,399],[1164,414],[1200,412],[1228,428],
      [1235,444],[1282,447],[1284,486],[1231,481],[1212,499],[1172,504],[1131,508],
      [1091,499],[1054,500],[1013,494],[975,491],[945,484],[918,475],[887,466],[875,450],
      [847,446],[824,464],[788,468],[752,452],[728,437],[686,455],[636,454],[575,442],
      [515,431],[458,419],[407,405],[374,394],[351,371],[300,364]],
    [[756,425],[810,438],[813,474],[796,499],[783,505],[777,531],[753,556],[744,581],
      [721,602],[718,621],[702,641],[695,675],[674,690],[667,732],[636,760],[614,779],
      [592,777],[576,758],[573,734],[563,718],[577,685],[577,663],[603,628],[608,604],
      [624,587],[636,555],[647,533],[661,522],[645,507],[651,491],[683,490],[696,470],[720,445]],
    [[402,553],[619,583],[589,640],[362,615]],
    [[700,591],[1044,636],[1021,698],[678,652]],
  ];
  const trainShape = [
    [0,499],[48,484],[144,457],[221,440],[327,424],[392,408],[495,389],
    [599,365],[679,353],[770,348],[833,347],[904,353],[974,367],[1045,393],
    [1112,423],[1174,459],[1244,503],[1322,561],[1383,604],[1403,623],[1407,634],
    [1402,642],[1394,648],[1372,653],[1328,656],[1266,658],[1174,653],
    [1080,650],[997,647],[886,638],[758,626],[660,615],[531,602],[409,587],
    [321,580],[223,565],[113,552],[27,538],[0,531],
  ];
  const mirrorPositions = [
    [10,62,-17], [15,60,-15], [21,57,-19], [23,73,-28], [26,74,-21],
    [34,82,-38], [39,45,-12], [46,47,-15], [49,42,-9], [52,41,-8],
    [55,44,-7], [58,39,3], [62,40,2], [71,41,7], [79,43,11], [85,47,15],
  ];
  const focusingMirrors = [[26,66],[37,52],[46,47],[53,55],[61,65],[79,49],[88,59]];
  const receiver = { x: 70.65, y: 17.5 };
  const plumeParts = [
    { name: 'cloud-base', rect: [655,655,624,135], fade: [.02,.36,.83,1], sides: .15 },
    { name: 'cloud-stem', rect: [790,330,378,443], fade: [0,.23,.87,1], sides: .23 },
    { name: 'cloud-cap', rect: [600,73,770,420], fade: [.01,.09,.81,.99], sides: .11 },
  ];
  const risingEddies = [
    { crop:[887,603,154,151], place:[854,652,163,159], drift:[-27,-351], speed:29, delay:-.9, strength:.61 },
    { crop:[945,478,130,150], place:[929,646,165,169], drift:[31,-330], speed:27, delay:.1, strength:.52 },
    { crop:[877,519,162,178], place:[905,655,181,177], drift:[-42,-360], speed:30, delay:1.3, strength:.65 },
    { crop:[904,566,174,172], place:[982,661,166,170], drift:[-24,-320], speed:26, delay:1.7, strength:.56 },
    { crop:[921,558,154,174], place:[885,674,153,166], drift:[38,-347], speed:28, delay:2.65, strength:.61 },
    { crop:[875,547,152,173], place:[823,659,181,175], drift:[40,-328], speed:27, delay:3.1, strength:.47 },
    { crop:[945,420,133,165], place:[946,664,149,168], drift:[-17,-322], speed:26, delay:4.0, strength:.53 },
    { crop:[871,517,166,174], place:[907,659,170,178], drift:[-68,-300], speed:25, delay:5.5, strength:.46 },
    { crop:[931,580,144,147], place:[911,676,168,157], drift:[35,-263], speed:24, delay:7.4, strength:.34 },
  ];

  function element(tag, className) {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  }

  function photo(file, className = '') {
    const image = element('img', className);
    image.src = assetRoot + file;
    image.alt = '';
    return image;
  }

  function polygon(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
  }

  function fillShape(ctx, points, fill) {
    polygon(ctx, points);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function station(file) {
    const sprite = element('canvas', 'orbit-station');
    sprite.width = imageSize.width;
    sprite.height = imageSize.height;
    const source = photo(file);
    source.addEventListener('load', () => {
      const ctx = sprite.getContext('2d');
      for (const shape of stationShapes) {
        ctx.save();
        polygon(ctx, shape);
        ctx.clip();
        ctx.drawImage(source, 0, 0, imageSize.width, imageSize.height);
        ctx.restore();
      }
    }, { once: true });
    return sprite;
  }

  function maglevScene() {
    const {width, height} = imageSize;
    const canvas = element('canvas', 'maglev-scene');
    const backdrop = element('canvas', '');
    const train = element('canvas', '');
    for (const layer of [canvas, backdrop, train]) {
      layer.width = width;
      layer.height = height;
    }
    const ctx = canvas.getContext('2d', {alpha: false});
    const sky = backdrop.getContext('2d');
    const body = train.getContext('2d');
    const project = distance => -620 + 92000 / (distance + 40);
    const scaleAt = x => (x + 620) / 2156;
    const flange = x => 548 + .099 * x;
    // The guideway cap overhangs the narrow web, with guidance faces on its sides
    // and long-stator packs and their laminations under the flange.
    const point = (x, across, down) => {
      const scale = scaleAt(x);
      return [x + across * scale, flange(x) + down * scale];
    };
    function surface(left, right, a, b, fill) {
      fillShape(ctx, [point(left, ...a), point(right, ...a), point(right, ...b), point(left, ...b)], fill);
    }
    const webPaint = ctx.createLinearGradient(800, 635, 792, 713);
    webPaint.addColorStop(0, '#465a68');
    webPaint.addColorStop(.24, '#3c505d');
    webPaint.addColorStop(.85, '#536675');
    webPaint.addColorStop(1, '#374955');
    const pierPaint = ctx.createLinearGradient(0, 735, 0, 1024);
    pierPaint.addColorStop(0, '#465861');
    pierPaint.addColorStop(.53, '#33444c');
    pierPaint.addColorStop(1, '#203139');

    function drawPier(x) {
      const s = scaleAt(x);
      const [cx, top] = point(x, -17, 72);
      const bottom = top + 286 * s;
      fillShape(ctx, [[cx-70*s,top],[cx+53*s,top],[cx+42*s,top+27*s],
        [cx+28*s,top+49*s],[cx+23*s,bottom],[cx-29*s,bottom],
        [cx-38*s,top+49*s],[cx-62*s,top+24*s]], pierPaint);
      fillShape(ctx, [[cx-70*s,top],[cx-26*s,top],[cx-12*s,top+50*s],[cx-8*s,bottom],
        [cx-29*s,bottom],[cx-38*s,top+49*s],[cx-62*s,top+24*s]], '#6b7b805c');
      fillShape(ctx, [[cx-67*s,top],[cx+53*s,top],[cx+45*s,top+13*s],[cx-63*s,top+13*s]], '#16252d');
    }

    const span = 28;
    const moduleLength = 7;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let travel = 0;
    let previousTime = 0;
    let timer = 0;
    let playing = false;

    function paint() {
      ctx.drawImage(backdrop, 0, 0);
      const phase = travel % span;
      for (let index = 5; index >= -1; index--) {
        const x = project(phase + index * span);
        if (x > -90 && x < width + 110) drawPier(x);
      }
      for (let index = 5; index >= -1; index--) {
        const z = phase + index * span;
        const left = project(z + span - .13);
        const right = project(z + .13);
        if (right < -90 || left > width + 110) continue;
        // Draw each span as one piece so its web, flange and expansion joints move together.
        surface(left, right, [-30,15], [-19,71], webPaint);
        surface(left, right, [-19,65], [-39,77], '#23323c');
        surface(left, right, [-39,77], [-55,71], '#19262e');
        surface(left, right, [-22,9], [0,24], '#1b2a35');
        surface(left, right, [-63,-35], [-63,-52], '#586d7c');
        surface(left, right, [-63,-52], [0,0], '#394e60');
        surface(left, right, [-63,-52], [-54,-44], '#879ead');
        surface(left, right, [-5,-4], [0,0], '#8da5b5');
        surface(left, right, [0,0], [0,13], '#526b80');
        surface(left, right, [0,11], [0,15], '#91a5b2');
        surface(left, project(z + span - .41), [-23,32], [-19,69], '#82919a64');

        for (let offset = 0; offset < span; offset += moduleLength) {
          const near = z + offset;
          const moduleLeft = project(near + moduleLength - .34);
          const moduleRight = project(near + .34);
          if (moduleRight < -90 || moduleLeft > width + 100) continue;
          surface(moduleLeft, moduleRight, [-1,15], [-3,31], '#1b2a34');
          surface(moduleLeft, moduleRight, [-1,17], [-3,28], '#6d8495');
          surface(moduleLeft, moduleRight, [-3,28], [-10,35], '#344957');
          for (let rib = .8; rib < moduleLength - .45; rib += .45) {
            surface(project(near + rib + .15), project(near + rib), [-1,18], [-3,29], '#263847');
          }
          for (const bolt of [1.05, moduleLength - 1.05]) {
            const x = project(near + bolt);
            const [bx, by] = point(x, 0, 7);
            const size = 3.7 * scaleAt(x);
            ctx.fillStyle = '#213644';
            ctx.fillRect(bx - size / 2, by, size, size);
            ctx.fillStyle = '#a3b5c0';
            ctx.fillRect(bx - size / 2, by, size * .75, size * .53);
          }
        }
      }
      ctx.drawImage(train, 0, 0);
    }

    function tick(now) {
      timer = 0;
      if (!canvas.isConnected || !playing) {
        previousTime = 0;
        return;
      }
      if (reduced.matches) {
        previousTime = 0;
      } else {
        // Increasing distance sends spans from the nose toward the vanishing point behind the train.
        if (previousTime) travel += Math.min(now - previousTime, 50) * .024;
        previousTime = now;
        paint();
      }
      timer = requestAnimationFrame(tick);
    }

    function setPlaying(active) {
      if (playing === active) return;
      playing = active;
      if (timer) cancelAnimationFrame(timer);
      timer = 0;
      previousTime = 0;
      if (playing) timer = requestAnimationFrame(tick);
    }
    const landscape = photo('maglev-guideway.png');
    const source = photo(sources.electromagnetism);
    sky.fillStyle = '#132630';
    sky.fillRect(0, 0, width, height);
    landscape.addEventListener('load', () => {
      // Sample the treetops under the old viaduct for the foreground.
      sky.drawImage(landscape, 685, 891, 346, 133, 0, 488, width, 536);
      sky.save();
      polygon(sky, [[0,0],[width,0],[width,648],[0,515]]);
      sky.clip();
      sky.drawImage(landscape, 0, 0, width, height);
      sky.restore();
      paint();
    }, {once: true});
    source.addEventListener('load', () => {
      polygon(body, trainShape);
      body.clip();
      body.drawImage(source, 0, 0);
      paint();
    }, {once: true});
    paint();
    return {canvas, setPlaying};
  }

  function paintEllipse(ctx, x, y, radiusX, radiusY, opaqueTo) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radiusX, radiusY);
    const edge = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    edge.addColorStop(opaqueTo, '#000');
    edge.addColorStop(1, '#0000');
    ctx.fillStyle = edge;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function plumeArtwork(source) {
    const artwork = document.createElement('canvas');
    artwork.width = imageSize.width;
    artwork.height = imageSize.height;
    const mask = document.createElement('canvas');
    mask.width = artwork.width;
    mask.height = artwork.height;
    const matte = mask.getContext('2d');
    paintEllipse(matte, 983, 266, 369, 246, .61);
    paintEllipse(matte, 974, 522, 246, 287, .36);
    paintEllipse(matte, 952, 686, 384, 143, .28);
    const ctx = artwork.getContext('2d');
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    return artwork;
  }

  function cloudSprite(name, rect, place = rect) {
    const sprite = element('canvas', name);
    sprite.width = rect[2];
    sprite.height = rect[3];
    const [x, y, width, height] = place;
    sprite.style.inset = `${y / imageSize.height * 100}% auto auto ${x / imageSize.width * 100}%`;
    sprite.style.width = width / imageSize.width * 100 + '%';
    sprite.style.height = height / imageSize.height * 100 + '%';
    return sprite;
  }

  function cloud(file) {
    const plume = element('div', 'test-cloud');
    const parts = plumeParts.map(part => ({ ...part, sprite: cloudSprite(part.name, part.rect) }));
    const eddies = risingEddies.map(eddy => {
      const sprite = cloudSprite('cloud-eddy', eddy.crop, eddy.place);
      const [left, up] = eddy.drift;
      sprite.style.setProperty('--eddy-x', left / eddy.place[2] * 100 + '%');
      sprite.style.setProperty('--eddy-y', up / eddy.place[3] * 100 + '%');
      sprite.style.setProperty('--eddy-duration', Math.abs(up) / eddy.speed + 's');
      sprite.style.setProperty('--eddy-delay', eddy.delay + 's');
      sprite.style.setProperty('--eddy-strength', eddy.strength);
      return { ...eddy, sprite };
    });
    const [base, stem, cap] = parts.map(({ sprite }) => sprite);
    plume.append(base, stem, ...eddies.map(({ sprite }) => sprite), cap);

    const source = photo(file);
    source.addEventListener('load', () => {
      // Prepare the textured pieces once. Only their transforms and opacity change while playing.
      const artwork = plumeArtwork(source);
      for (const { sprite, rect, fade, sides } of parts) {
        const ctx = sprite.getContext('2d');
        const { width, height } = sprite;
        ctx.drawImage(artwork, ...rect, 0, 0, width, height);
        ctx.globalCompositeOperation = 'destination-in';
        const edge = ctx.createLinearGradient(0, 0, 0, height);
        fade.forEach((stop, i) => edge.addColorStop(stop, i === 0 || i === 3 ? '#0000' : '#000'));
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, width, height);
        const sideFade = ctx.createLinearGradient(0, 0, width, 0);
        sideFade.addColorStop(0, '#0000');
        sideFade.addColorStop(sides, '#000');
        sideFade.addColorStop(1 - sides, '#000');
        sideFade.addColorStop(1, '#0000');
        ctx.fillStyle = sideFade;
        ctx.fillRect(0, 0, width, height);
      }
      for (const { sprite, crop } of eddies) {
        const ctx = sprite.getContext('2d');
        const { width, height } = sprite;
        ctx.drawImage(artwork, ...crop, 0, 0, width, height);
        ctx.globalCompositeOperation = 'destination-in';
        paintEllipse(ctx, width * .5, height * .5, width * .5, height * .5, .21);
      }
      plume.classList.add('is-expanding');
    }, { once: true });
    cap.addEventListener('animationend', () => plume.classList.remove('is-expanding'), { once: true });
    return plume;
  }

  function thermalDetails(frame) {
    for (const [index, [x, y, angle]] of mirrorPositions.entries()) {
      const glint = element('span', 'mirror-glint');
      glint.style.setProperty('--mirror-x', x + '%');
      glint.style.setProperty('--mirror-y', y + '%');
      glint.style.setProperty('--mirror-angle', angle + 'deg');
      glint.style.setProperty('--mirror-delay', -((index * .42 + 1.2) % 6.5) + 's');
      frame.append(glint);
    }
    focusingMirrors.forEach(([x, y], index) => {
      const ray = element('span', 'concentration-ray');
      // Width and angle are measured in the same 3:2 image space as the mirrors and receiver.
      const dx = receiver.x - x;
      const dy = (receiver.y - y) * imageSize.height / imageSize.width;
      ray.style.left = x + '%';
      ray.style.top = y + '%';
      ray.style.width = Math.hypot(dx, dy) + '%';
      ray.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      ray.style.setProperty('--ray-delay', (-.52 - index * .66) + 's');
      ray.append(element('i', 'concentration-pulse'));
      frame.append(ray);
    });
    frame.append(element('span', 'tower-heat'), element('span', 'tower-receiver'));
  }

  function pendulumScene() {
    const plate = element('div', 'plate others');
    const artwork = element('div', 'chalk-art');
    const background = element('canvas', 'chalk-board');
    const swing = element('canvas', 'chalk-pendulum');
    background.width = swing.width = 1000;
    background.height = swing.height = 660;
    artwork.append(background, swing);
    plate.append(artwork);

    const x = 698;
    const y = 162;
    const length = 273;
    const vertical = Math.PI / 2;
    const amplitude = .76;
    const period = 5600;
    const chalk = '#e2ecce86';
    const faint = '#c3d3bf38';
    const ochre = '#f1cd83bd';
    const board = background.getContext('2d');
    for (let i = 0; i < 1020; i++) {
      const dustX = 110 + i * 353 % 890;
      const dustY = i * i * 137 % 649;
      board.fillStyle = i % 5 ? '#d3ebd313' : '#d3ebd325';
      board.beginPath();
      board.arc(dustX, dustY, .3 + i % 4 * .27, 0, Math.PI * 2);
      board.fill();
    }

    board.strokeStyle = chalk;
    board.lineWidth = 2.2;
    board.beginPath();
    board.moveTo(553, y);
    board.lineTo(851, y);
    board.stroke();
    board.strokeStyle = faint;
    board.lineWidth = 1.5;
    board.beginPath();
    for (let i = 0; i < 17; i++) {
      board.moveTo(557 + i * 17, y - 1);
      board.lineTo(573 + i * 17, y - 19);
    }
    board.stroke();
    board.setLineDash([7, 9]);
    board.beginPath();
    board.moveTo(x, y);
    board.lineTo(x, y + length + 52);
    board.stroke();
    board.beginPath();
    board.arc(x, y, length, vertical - amplitude, vertical + amplitude);
    board.stroke();

    const ctx = swing.getContext('2d');
    ctx.lineCap = 'round';
    ctx.font = 'italic 24px Georgia';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let start;
    let lastAngle;
    function animate(now) {
      if (!swing.isConnected) return;
      start ??= now;
      const angle = reduced.matches ? amplitude : amplitude * Math.cos((now - start) * Math.PI * 2 / period);
      if (angle !== lastAngle) {
        lastAngle = angle;
        const direction = vertical - angle;
        const bobX = x + length * Math.cos(direction);
        const bobY = y + length * Math.sin(direction);
        ctx.clearRect(x - length - 24, y - 6, (length + 24) * 2, length + 34);
        ctx.strokeStyle = chalk;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();
        ctx.strokeStyle = ochre;
        ctx.fillStyle = ochre;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bobX, bobY, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();

        // The arc and its label share the same angle as the pendulum rod.
        ctx.globalAlpha = Math.min(1, Math.abs(angle) / .18);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 79, Math.min(direction, vertical), Math.max(direction, vertical));
        ctx.stroke();
        const label = vertical - angle / 2;
        ctx.fillText('θ', x + 104 * Math.cos(label), y + 104 * Math.sin(label));
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
    return plate;
  }

  function create(theme) {
    if (theme === 'others') return pendulumScene();
    const source = sources[theme];
    if (!source) return null;
    const plate = element('div', 'plate topic-motion ' + theme);
    const scenery = element('div', 'motion-scenery');
    plate.append(scenery);

    if (theme === 'mechanics') {
      // NASA Johnson Space Center, ISS Crew Earth Observations: ISS066-E-117996.
      const earth = photo('earth-orbital-horizon.webp', 'orbit-earth');
      scenery.append(element('canvas', 'orbit-stars'), twinklingStars(), earth, station(source));
      return plate;
    }

    const frame = element('div', 'motion-frame');
    if (theme === 'modern') {
      const distantLand = element('div', 'test-atmosphere');
      const land = element('div', 'test-landscape');
      distantLand.append(photo(source));
      land.append(photo(source));
      scenery.append(distantLand);
      frame.append(land, cloud(source));
    } else if (theme === 'electromagnetism') {
      const landscape = 'maglev-guideway.png';
      scenery.append(photo(landscape, 'motion-atmosphere'));
      const maglev = maglevScene();
      frame.append(maglev.canvas);
      maglev.setPlaying(true);
    } else {
      scenery.append(photo(source, 'motion-atmosphere'));
      frame.append(photo(source));
      thermalDetails(frame);
    }
    scenery.append(frame);
    return plate;
  }

  function twinklingStars() {
    const field = element('div', 'orbit-twinkles');
    for (let i = 1; i <= 25; i++) {
      const star = element('span', 'orbit-star');
      star.style.left = (i * 761 % 2089) / 2089 * 100 + '%';
      star.style.top = (i * i * 421 % 3167) / 3167 * 100 + '%';
      star.style.setProperty('--star-size', i % 6 === 0 ? '3px' : '2px');
      star.style.setProperty('--star-color', i % 7 === 0 ? '#fff1d7' : '#d4eaff');
      star.style.setProperty('--star-period', 3.6 + (i * 37 % 42) / 10 + 's');
      star.style.setProperty('--star-delay', -(i * 13 % 63) / 10 + 's');
      field.append(star);
    }
    return field;
  }

  function drawStars(canvas, width, height) {
    const scale = Math.min(devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * scale);
    const pixelsHigh = Math.round(height * scale);
    if (canvas.width === pixelsWide && canvas.height === pixelsHigh) return;
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    for (let i = 26; i < 255; i++) {
      const x = ((i * 761 % 2089) / 2089) * width;
      const y = ((i * i * 421 % 3167) / 3167) * height;
      const brightness = .19 + (i * 41 % 17) / 51;
      ctx.fillStyle = 'rgba(175,214,255,' + brightness + ')';
      const size = i % 9 === 0 ? 1.55 : .8;
      ctx.fillRect(x, y, size, size);
    }
  }

  function frame(plate, width, height, leadBottom) {
    const compact = width <= 560;
    if (plate.classList.contains('mechanics')) {
      const stationWidth = compact ? width * .88 : Math.min(width * .54, (leadBottom + 20) * 2.36);
      plate.style.setProperty('--station-width', stationWidth + 'px');
      plate.style.setProperty('--station-top', leadBottom * .14 - stationWidth * .094 + 'px');
      plate.style.setProperty('--earth-top', leadBottom * (compact ? .94 : .98) + 'px');
      drawStars(plate.querySelector('.orbit-stars'), width, height);
      return;
    }
    const artWidth = compact ? width * 1.04 : Math.min(width * .88, (leadBottom + 45) * 2.46);
    const railClearance = !compact && plate.classList.contains('electromagnetism') ? leadBottom * .12 : 0;
    plate.style.setProperty('--art-width', artWidth + 'px');
    plate.style.setProperty('--art-top', artWidth * (compact ? -.055 : -.043) - railClearance + 'px');
  }

  return { create, frame, maglevScene, thermalDetails };
})();
