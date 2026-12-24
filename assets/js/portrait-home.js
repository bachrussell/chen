const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const background = window.createHomeBackground(
  document.querySelector('#hero-art'), document.querySelector('.hero'), reduced
);
const motionControl = document.querySelector('#motion-control');
const motionLabel = document.querySelector('#motion-label');

function showMotionStatus(playing) {
  motionControl.toggleAttribute('data-paused', !playing);
  motionLabel.textContent = playing ? '暂停动态' : '播放动态';
}
showMotionStatus(background.playing);
motionControl.addEventListener('click', () => background.toggle());

const libraryLink = document.querySelector('.primary');
libraryLink.addEventListener('pointerenter', event => {
  const rect = libraryLink.getBoundingClientRect();
  libraryLink.style.setProperty('--light-x', (event.clientX - rect.left) + 'px');
  libraryLink.style.setProperty('--light-y', (event.clientY - rect.top) + 'px');
});

const contact = document.querySelector('#contact');
const contactButton = document.querySelector('#contact-button');
const contactPanel = document.querySelector('#contact-panel');
let contactHover = false;
let contactPinned = false;
let suppressHover = false;

function updateContact() {
  const open = contactPinned || (contactHover && !suppressHover);
  contactPanel.hidden = !open;
  contactButton.setAttribute('aria-expanded', String(open));
}

contact.addEventListener('pointerenter', event => {
  if (event.pointerType === 'touch') return;
  contactHover = true;
  updateContact();
});
contact.addEventListener('pointerleave', () => {
  contactHover = false;
  suppressHover = false;
  updateContact();
});
contactButton.addEventListener('click', () => {
  contactPinned = !contactPinned;
  suppressHover = !contactPinned;
  updateContact();
});
document.addEventListener('pointerdown', event => {
  if (contact.contains(event.target) || contactPanel.hidden) return;
  contactPinned = false;
  contactHover = false;
  suppressHover = false;
  updateContact();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || contactPanel.hidden) return;
  contactPinned = false;
  suppressHover = true;
  updateContact();
  if (contact.contains(document.activeElement)) contactButton.focus();
});

const frames = new Map();
const portraitResize = new ResizeObserver(entries => {
  for (const entry of entries) frames.get(entry.target)();
});

function preparePrism(art) {
  const prism = window.createTopicPrism();
  prism.className = 'portrait-prism';
  const svg = prism.firstElementChild;
  art.append(prism);
  svg.pauseAnimations();
  svg.setCurrentTime(0);
  frames.set(art, () => {
    if (!art.clientWidth) return;
    const span = 665;
    const height = art.clientHeight * span / art.clientWidth;
    svg.setAttribute('viewBox', [805 - span * .5, 245 - height * .59, span, height].join(' '));
  });
  return svg;
}

function addEffectLayer(film, name) {
  const layer = document.createElement('div');
  layer.className = name;
  film.append(layer);
}

function prepareMaglev(art) {
  const poster = art.querySelector('.portrait-poster');
  let scene;
  let ready = false;
  let playing = false;

  function playWhenReady() {
    if (!ready || !playing) return;
    scene.canvas.hidden = false;
    poster.hidden = true;
    scene.setPlaying(true);
  }

  function preload() {
    if (scene) return;
    scene = window.topicScenes.maglevScene();
    scene.canvas.hidden = true;
    art.append(scene.canvas);
    scene.ready.then(loaded => {
      if (!loaded) {
        scene.canvas.remove();
        scene = undefined;
        return;
      }
      ready = true;
      playWhenReady();
    });
  }

  return {
    preload,
    setPlaying(active) {
      playing = active;
      if (playing) {
        preload();
        playWhenReady();
      } else {
        scene?.setPlaying(false);
      }
    }
  };
}

function preparePoster(art, topic) {
  const poster = art.querySelector('.portrait-poster');
  const film = document.createElement('div');
  film.className = 'poster-effect ' + topic;
  film.setAttribute('aria-hidden', 'true');
  film.style.setProperty('--poster', 'url(' + JSON.stringify(poster.src) + ')');
  if (topic === 'thermal') {
    window.topicScenes.thermalDetails(film);
  } else {
    addEffectLayer(film, 'poster-texture');
    if (topic === 'modern') addEffectLayer(film, 'poster-texture');
  }
  art.append(film);

  // Match the poster's object-fit and crop so the overlay starts on the same pixels.
  function frame() {
    const width = art.clientWidth;
    const height = art.clientHeight;
    if (!poster.naturalWidth || !width || !height) return;
    const scale = Math.max(width / poster.naturalWidth, height / poster.naturalHeight);
    const filmWidth = poster.naturalWidth * scale;
    const filmHeight = poster.naturalHeight * scale;
    const [x, y] = getComputedStyle(poster).objectPosition.split(' ').map(value => parseFloat(value) / 100);
    film.style.width = filmWidth + 'px';
    film.style.height = filmHeight + 'px';
    film.style.left = (width - filmWidth) * x + 'px';
    film.style.top = (height - filmHeight) * y + 'px';
  }
  frames.set(art, frame);
  if (!poster.complete) poster.addEventListener('load', frame, {once: true});
}

const track = document.querySelector('.portrait-track');
const cards = Array.from(track.querySelectorAll('.portrait'));
const maglevCard = track.querySelector('[data-topic="electromagnetism"]');
const maglev = prepareMaglev(maglevCard.querySelector('.portrait-art'));
const playback = cards.map(card => {
  const art = card.querySelector('.portrait-art');
  const topic = card.dataset.topic;
  const svg = topic === 'optics' ? preparePrism(art) : null;
  if (card !== maglevCard) {
    if (!svg) preparePoster(art, topic);
    frames.get(art)();
    portraitResize.observe(art);
  }

  return playing => {
    card.classList.toggle('is-playing', playing);
    if (card === maglevCard) maglev.setPlaying(playing);
    if (svg) {
      if (playing) svg.unpauseAnimations();
      else svg.pauseAnimations();
    }
  };
});

const rotationDelay = 3000;
const maglevPreloadLead = 1500;
let currentIndex = 0;
let rotationTimer;
let maglevPreloadTimer;
let hoveredCard;
let rowVisible = false;
let touching = false;

function revealPortrait(card) {
  const cardBounds = card.getBoundingClientRect();
  const trackBounds = track.getBoundingClientRect();
  if (cardBounds.left < trackBounds.left - 1 || cardBounds.right > trackBounds.right + 1) {
    // Scroll the card row horizontally without moving the page.
    track.scrollTo({left: track.scrollLeft + cardBounds.left - trackBounds.left, behavior: 'smooth'});
  }
}

function updatePortraits(reveal = false) {
  clearTimeout(rotationTimer);
  clearTimeout(maglevPreloadTimer);
  const canPlay = background.playing && !reduced.matches && rowVisible && !document.hidden;
  const manual = track.querySelector('.portrait:focus-visible') || hoveredCard;
  const active = manual || (canPlay && cards[currentIndex]);

  cards.forEach((card, index) => {
    card.classList.toggle('is-current', card === active);
    playback[index](canPlay && card === active);
  });

  if (!canPlay || manual || touching) return;
  if (reveal) revealPortrait(active);
  const nextIndex = (currentIndex + 1) % cards.length;
  if (cards[nextIndex] === maglevCard) {
    maglevPreloadTimer = setTimeout(maglev.preload, rotationDelay - maglevPreloadLead);
  }
  rotationTimer = setTimeout(() => {
    currentIndex = nextIndex;
    updatePortraits(true);
  }, rotationDelay);
}

for (const card of cards) {
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hoveredCard = card;
    updatePortraits();
  });
  card.addEventListener('pointerleave', () => {
    if (hoveredCard !== card) return;
    hoveredCard = null;
    updatePortraits();
  });
}
track.addEventListener('focusin', () => updatePortraits());
track.addEventListener('focusout', () => requestAnimationFrame(() => updatePortraits()));
track.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch') return;
  touching = true;
  updatePortraits();
});
function endTouch() {
  if (!touching) return;
  touching = false;
  updatePortraits();
}
track.addEventListener('pointerup', endTouch);
track.addEventListener('pointercancel', endTouch);
document.addEventListener('visibilitychange', () => updatePortraits());

new IntersectionObserver(([entry]) => {
  rowVisible = entry.isIntersecting;
  updatePortraits();
}).observe(track);

background.onChange = playing => {
  showMotionStatus(playing);
  updatePortraits();
};
