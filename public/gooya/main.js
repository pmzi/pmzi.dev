(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const video = $('video'), play = $('.play'), toggle = $('.toggle');

  // Video: narration toggle and a large play button over the poster.
  toggle.hidden = play.hidden = false;
  video.controls = false;
  const start = () => video.play().catch(() => {});
  play.addEventListener('click', start);
  video.addEventListener('play', () => { video.controls = true; play.hidden = true; });
  toggle.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    for (const b of toggle.children) b.setAttribute('aria-pressed', String(b === button));
    const wasPlaying = !video.paused;
    video.src = button.dataset.src;
    video.load();
    video.controls = false;
    play.hidden = false;
    if (wasPlaying) start();
  });

  // Six copies of each language row, so half a row is wider than any screen and the loop has no gap.
  const wall = $('.wall');
  wall.querySelectorAll('p').forEach(p => { for (let i = 0; i < 5; i++) p.parentNode.append(p.cloneNode(true)); });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('motion');

  const reveal = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => reveal.observe(el));

  new IntersectionObserver(([e]) => wall.classList.toggle('paused', !e.isIntersecting)).observe(wall);

  // Hero loop: press the key, type English, release; then the same in Persian.
  const demo = $('#demo'), live = $('[data-live]'), lang = $('[data-lang]');
  const takes = [
    { id: 'en', name: 'English', dir: 'ltr', words: ['The', ' meeting', ' is', ' tomorrow', ' at', ' ten.'] },
    { id: 'fa', name: 'Persian', dir: 'rtl', words: ['سلام،', ' فردا', ' ساعت', ' ده', ' می‌بینمت!'] },
  ];
  let visible = false, wake = () => {};
  const running = () => visible && !document.hidden;
  const update = () => {
    demo.classList.toggle('paused', !running());
    if (running()) wake();
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(demo);
  document.addEventListener('visibilitychange', update);

  const wait = async ms => {
    await new Promise(done => setTimeout(done, ms));
    while (!running()) await new Promise(done => { wake = done; });
  };
  const state = name => { demo.classList.remove('idle', 'talking', 'waiting'); demo.classList.add(name); };
  const caret = id => demo.querySelectorAll('[data-caret]').forEach(c => c.classList.toggle('on', c.dataset.caret === id));

  (async () => {
    for (;;) {
      demo.querySelectorAll('[data-en], [data-fa]').forEach(el => { el.textContent = ''; });
      for (const take of takes) {
        const out = $(`[data-${take.id}]`, demo);
        caret(take.id);
        state('idle'); demo.classList.add('waiting');
        await wait(900);
        lang.textContent = take.name;
        live.dir = take.dir; live.lang = take.id; live.textContent = '';
        state('talking');
        await wait(500);
        for (const word of take.words) {
          out.textContent += word;
          live.textContent += word;
          await wait(330);
        }
        await wait(700);
        state('waiting');
        await wait(900);
      }
      state('idle'); demo.classList.add('waiting');
      await wait(2200);
    }
  })();
})();
