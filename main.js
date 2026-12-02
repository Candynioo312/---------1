const campusMusic = document.querySelector('#campus-music');
const campusBell = document.querySelector('#campus-bell');
const soundToggle = document.querySelector('#sound-toggle');
const soundLabel = document.querySelector('#sound-label');
const audioPreference = 'shunda-portfolio.audio-muted';
const musicLevel = .34;
const voiceMusicLevel = .055;
let soundMuted = false;
let musicNeedsGesture = true;
let voiceActive = false;
let musicRequest = 0;

try {
  soundMuted = localStorage.getItem(audioPreference) === 'yes';
} catch {
  // Some browsers restrict storage in local HTML previews.
}

campusMusic.volume = musicLevel;
campusBell.volume = .42;

function renderSound() {
  const enabled = !soundMuted && !musicNeedsGesture;
  soundToggle.setAttribute('aria-pressed', String(enabled));
  soundLabel.textContent = enabled ? '关闭声音' : '开启声音';
}

async function startMusic() {
  if (soundMuted) return;
  const request = ++musicRequest;
  try {
    await campusMusic.play();
    if (soundMuted) campusMusic.pause();
    if (request === musicRequest && !soundMuted) musicNeedsGesture = false;
  } catch {
    if (request === musicRequest) musicNeedsGesture = true;
  }
  renderSound();
}

function setVoiceMusicDucking(active) {
  voiceActive = active;
  campusMusic.volume = active ? voiceMusicLevel : musicLevel;
}

function playCampusBell() {
  if (soundMuted || voiceActive) return;
  campusBell.currentTime = 0;
  campusBell.play().catch(() => {});
}

soundToggle.addEventListener('click', () => {
  soundMuted = !soundMuted && !musicNeedsGesture;
  try {
    localStorage.setItem(audioPreference, soundMuted ? 'yes' : 'no');
  } catch {
    // The current page can still keep the preference in memory.
  }
  if (soundMuted) {
    musicRequest++;
    campusMusic.pause();
    campusBell.pause();
    musicNeedsGesture = true;
    renderSound();
  } else {
    startMusic();
  }
});

document.addEventListener('click', event => {
  if (event.isTrusted && !soundMuted && musicNeedsGesture && !soundToggle.contains(event.target)) {
    startMusic();
  }
}, { capture: true });

renderSound();
startMusic();

const origins = {
  gui: { name: '桂苑', travel: 15 },
  west: { name: '西门', travel: 8 },
};

const orders = [
  { id: 'parcel', name: '快递代取', delay: { gui: 6, west: 13 } },
  { id: 'meal', name: '餐食代拿', delay: { gui: 12, west: 4 } },
];

const controls = document.querySelector('#route-controls');
const originText = document.querySelector('#trip-origin');
const tripTime = document.querySelector('#trip-time');
const result = document.querySelector('#route-result');
const recommendation = document.querySelector('#route-recommendation');
const summary = document.querySelector('#route-summary');
const cards = new Map(orders.map(order => [
  order.id, document.querySelector('[data-order="' + order.id + '"]'),
]));

function updateRecommendation() {
  const inputs = new FormData(controls);
  const originId = inputs.get('origin');
  const time = Number(inputs.get('minutes'));
  const origin = origins[originId];

  const candidates = orders.map(order => {
    const delay = order.delay[originId];
    const total = origin.travel + delay;
    return { ...order, delay, total, remaining: time - total };
  });
  const best = candidates.filter(order => order.remaining >= 0)
    .sort((a, b) => a.delay - b.delay)[0];

  originText.textContent = origin.name;
  tripTime.textContent = '原行程 ' + origin.travel + ' 分钟';
  result.classList.toggle('no-fit', !best);
  recommendation.textContent = best ? '推荐' + best.name : '建议按原行程出发';
  summary.textContent = best
    ? '预计总耗时 ' + best.total + ' 分钟，剩余 ' + best.remaining + ' 分钟。'
    : '两笔订单都会超时。直接前往教学楼，预计 ' + origin.travel + ' 分钟。';

  for (const order of candidates) {
    const card = cards.get(order.id);
    const status = card.querySelector('.candidate-state');
    const reason = card.querySelector('.candidate-reason');
    card.querySelector('.candidate-delay').textContent = '+' + order.delay + ' 分钟';
    if (order.remaining < 0) {
      card.dataset.result = 'late';
      status.textContent = '超时';
      reason.textContent = '预计共 ' + order.total + ' 分钟，比可用时间多 ' + Math.abs(order.remaining) + ' 分钟。';
    } else if (order === best) {
      card.dataset.result = 'recommended';
      status.textContent = '推荐';
      const context = candidates.every(candidate => candidate.remaining >= 0)
        ? '绕路比另一单少' : '这笔能在可用时间内完成';
      reason.textContent = context + '，完成后还剩 ' + order.remaining + ' 分钟。';
    } else {
      card.dataset.result = 'available';
      status.textContent = '可接';
      reason.textContent = '时间够用，但比推荐订单多绕 ' + (order.delay - best.delay) + ' 分钟。';
    }
  }
}

controls.addEventListener('change', updateRecommendation);
updateRecommendation();


const voice = document.querySelector('#voice-example');
const voiceButton = document.querySelector('#play-voice');
const voiceOutput = document.querySelector('#voice-output');
const voiceFields = document.querySelector('#voice-fields');

function showVoiceFields(status) {
  setVoiceMusicDucking(false);
  voiceOutput.textContent = status;
  voiceFields.hidden = false;
  voiceButton.textContent = '重播示例语音';
  voiceButton.disabled = false;
}

voiceButton.addEventListener('click', async () => {
  setVoiceMusicDucking(true);
  voiceButton.disabled = true;
  voiceOutput.textContent = '正在播放示例语音…';
  try {
    await voice.play();
  } catch {
    showVoiceFields('音频暂时无法播放，已显示示例识别结果。');
  }
});
voice.addEventListener('ended', () => showVoiceFields('已填入示例路线。'));
voice.addEventListener('error', () => showVoiceFields('音频暂时无法播放，已显示示例识别结果。'));

const importSource = document.querySelector('#import-source');
const sampleChat = document.querySelector('#sample-chat');
const sampleText = document.querySelector('#sample-text');
const importStatus = document.querySelector('#import-status');
const orderFields = document.querySelector('#order-fields');
const identifyOrder = document.querySelector('#identify-order');
const generateOrder = document.querySelector('#generate-order');
const generatedOrder = document.querySelector('#generated-order');

importSource.addEventListener('change', event => {
  const showImage = event.target.value === 'image';
  sampleChat.hidden = !showImage;
  sampleText.hidden = showImage;
  importStatus.textContent = '等待识别。';
  orderFields.hidden = true;
  identifyOrder.hidden = false;
  generateOrder.hidden = true;
  generatedOrder.hidden = true;
});
identifyOrder.addEventListener('click', () => {
  importStatus.textContent = '已提取示例订单信息，请核对。';
  orderFields.hidden = false;
  generateOrder.hidden = false;
  generatedOrder.hidden = true;
});
generateOrder.addEventListener('click', () => {
  playCampusBell();
  importStatus.textContent = '已生成模拟订单。';
  generatedOrder.hidden = false;
  generateOrder.hidden = true;
  identifyOrder.hidden = true;
  importStatus.tabIndex = -1;
  importStatus.focus();
});

const trackingControls = document.querySelector('#tracking-controls');
const trackingMap = document.querySelector('.tracking-map');
const trackingState = document.querySelector('#tracking-state');
const trackingEta = document.querySelector('#tracking-eta');
const trackingSteps = {
  pickup: ['待取件', '位于快递驿站，预计 16:06 送达。'],
  enroute: ['配送中', '正经过校园步道，预计 16:01 送达。'],
  delivered: ['已送达', '16:01 已送达教学楼附近。'],
};

trackingControls.addEventListener('change', event => {
  const step = event.target.value;
  if (step === 'delivered') playCampusBell();
  const [state, eta] = trackingSteps[step];
  trackingMap.dataset.step = step;
  trackingState.textContent = state;
  trackingEta.textContent = eta;
});

const caseState = document.querySelector('#case-state');
const caseDetail = document.querySelector('#case-detail');
const caseNext = document.querySelector('#case-next');
const caseAppeal = document.querySelector('#case-appeal');
const caseReset = document.querySelector('#case-reset');
const caseSteps = [
  { state: '等待提交', detail: '核对订单与凭证后，可提交模拟售后。', next: '提交示例凭证' },
  { state: '已提交，等待受理', detail: '学生提交了交付照片和订单地点，已生成售后记录。', next: '查看受理进度' },
  { state: '已受理，正在复核', detail: '售后审核人员核对约定地点和交付照片，并请服务者补充说明。', next: '查看复核结果' },
  { state: '复核完成 · 已扣信用', detail: '确认服务者送错地点且仍未妥善处理。下一次接单的推荐优先级降低。', next: '' },
  { state: '服务者已申请复核', detail: '申请已记录，等待进一步核对。学生仍可查看原处理结果。', next: '' },
];
let caseIndex = 0;

function showCaseStep(index) {
  caseIndex = index;
  const step = caseSteps[index];
  caseState.textContent = step.state;
  caseDetail.textContent = step.detail;
  caseNext.textContent = step.next;
  caseNext.hidden = !step.next;
  caseAppeal.hidden = index !== 3;
  caseReset.hidden = index < 3;
}

caseNext.addEventListener('click', () => {
  showCaseStep(caseIndex + 1);
  if (caseNext.hidden) caseAppeal.focus();
});
caseAppeal.addEventListener('click', () => {
  showCaseStep(4);
  caseReset.focus();
});
caseReset.addEventListener('click', () => {
  showCaseStep(0);
  caseNext.focus();
});


const gallery = document.querySelector('#app-gallery');
const galleryTrack = gallery.querySelector('.gallery-track');
const gallerySlides = [...galleryTrack.querySelectorAll('.app-slide')];
const galleryChoices = [...gallery.querySelectorAll('.gallery-links a')];
const galleryPrevious = gallery.querySelector('[data-gallery-step="-1"]');
const galleryNext = gallery.querySelector('[data-gallery-step="1"]');
const galleryCurrent = gallery.querySelector('#gallery-current');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let galleryIndex = 0;
let touchStart;
let galleryAnimation;

function markGallery(index) {
  galleryIndex = index;
  galleryChoices.forEach((choice, i) => {
    if (i === index) choice.setAttribute('aria-current', 'true');
    else choice.removeAttribute('aria-current');
  });
  gallerySlides.forEach((slide, i) => { slide.hidden = i !== index; });
  galleryPrevious.disabled = index === 0;
  galleryNext.disabled = index === gallerySlides.length - 1;
  galleryCurrent.textContent = '第 ' + (index + 1) + ' 个界面，共 ' + gallerySlides.length + ' 个。' + galleryChoices[index].textContent + '。';
}

function showAppScreen(index, animate = true) {
  if (index < 0 || index >= gallerySlides.length || index === galleryIndex) return;
  const direction = index > galleryIndex ? 1 : -1;
  galleryAnimation?.cancel();
  markGallery(index);
  if (animate) playCampusBell();
  if (!animate || motionPreference.matches) return;
  const phone = gallerySlides[index].querySelector('.gallery-phone');
  galleryAnimation = phone.animate([
    { transform: 'translateX(' + direction * 9 + 'px)', opacity: .74 },
    { transform: 'translateX(0)', opacity: 1 },
  ], { duration: 200, easing: 'ease-out' });
}

function openLinkedScreen(id, movePage) {
  const index = gallerySlides.findIndex(slide => '#' + slide.id === id);
  if (index < 0) return false;
  showAppScreen(index, !movePage);
  if (movePage) gallery.scrollIntoView({ block: 'start' });
  return true;
}

document.querySelectorAll('[data-gallery-link]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const insideTrack = galleryTrack.contains(link);
    const movePage = !gallery.contains(link);
    if (!openLinkedScreen(link.hash, movePage)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (insideTrack || movePage) galleryTrack.focus({ preventScroll: true });
  });
});

galleryPrevious.addEventListener('click', () => showAppScreen(galleryIndex - 1));
galleryNext.addEventListener('click', () => showAppScreen(galleryIndex + 1));
galleryTrack.addEventListener('keydown', event => {
  if (event.target !== galleryTrack || !['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
  event.preventDefault();
  showAppScreen(galleryIndex + (event.key === 'ArrowRight' ? 1 : -1));
});
galleryTrack.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
}, { passive: true });
galleryTrack.addEventListener('touchend', event => {
  if (!touchStart || event.touches.length) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = undefined;
  if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    showAppScreen(galleryIndex + (dx < 0 ? 1 : -1));
  }
}, { passive: true });
galleryTrack.addEventListener('touchcancel', () => { touchStart = undefined; });

markGallery(0);
window.addEventListener('load', () => openLinkedScreen(location.hash, true));
window.addEventListener('hashchange', () => openLinkedScreen(location.hash, true));

motionPreference.addEventListener('change', () => {
  if (motionPreference.matches) galleryAnimation?.cancel();
});

const storyMarkers = document.querySelectorAll('.story-route, .project-story article, .timeline li');
if ('IntersectionObserver' in window) {
  const storyObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-lit');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '-80px 0px -10% 0px', threshold: .65 });
  storyMarkers.forEach(marker => storyObserver.observe(marker));
} else {
  storyMarkers.forEach(marker => marker.classList.add('is-lit'));
}
