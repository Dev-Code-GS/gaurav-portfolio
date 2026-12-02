(() => {
  'use strict';
  const root = document.documentElement;
  const theme = document.querySelector('#theme');
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#navigation');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let saved;
  try { saved = localStorage.getItem('gs-theme'); } catch (_) {}
  function setTheme(value) {
    root.dataset.theme = value;
    theme.querySelector('span').textContent = value === 'dark' ? '☼' : '☾';
    theme.setAttribute('aria-label', `Switch to ${value === 'dark' ? 'light' : 'dark'} theme`);
    document.querySelector('meta[name="theme-color"]').content = value === 'dark' ? '#101012' : '#f7f5f3';
    try { localStorage.setItem('gs-theme', value); } catch (_) {}
  }
  setTheme(saved === 'light' ? 'light' : 'dark');
  theme.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open menu'); }
  menu.addEventListener('click', () => {
    if (nav.classList.contains('open')) closeMenu();
    else { nav.classList.add('open'); menu.setAttribute('aria-expanded', 'true'); menu.setAttribute('aria-label', 'Close menu'); }
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  // Reveal on first entry, with capped stagger delays and a visible fallback.
  const revealGroups = ['.about-grid', '.project-grid', '.skills-grid', '.background-grid'];
  revealGroups.forEach(group => document.querySelectorAll(group + ' > .reveal').forEach((el,i) => {
    el.style.setProperty('--reveal-delay', `${Math.min(i,3)*95}ms`);
    el.classList.add(i % 2 ? 'reveal-right' : 'reveal-left');
  }));
  document.querySelectorAll('.tags').forEach(group => [...group.children].forEach((el,i) => el.style.setProperty('--tag-delay', `${220+Math.min(i,7)*65}ms`)));
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    }), { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    const revealItems = [...document.querySelectorAll('.reveal')];
    revealItems.forEach(el => observer.observe(el));
    root.classList.add('js');
    document.addEventListener('focusin', e => { const el=e.target.closest('.reveal'); if(el){el.classList.add('visible');observer.unobserve(el);} });
    reduced.addEventListener?.('change', () => { if(reduced.matches){observer.disconnect();revealItems.forEach(el=>el.classList.add('visible'));} });
  }
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => document.querySelector(a.hash)).filter(Boolean);
  const progress = document.querySelector('#scroll-progress');
  const backTop = document.querySelector('#back-top');
  let scrollFrame = 0;
  function updateScroll() {
    scrollFrame = 0;
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    backTop.hidden = y < 550;
    let current = sections[0];
    for (const section of sections) if (section.getBoundingClientRect().top <= Math.min(200, innerHeight * .3)) current = section;
    if (max > 0 && y >= max - 5) current = sections.at(-1);
    links.forEach(a => { const active = a.hash === '#' + current.id; a.classList.toggle('active', active); if (active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }
  function requestScrollUpdate(){ if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }
  window.addEventListener('scroll', requestScrollUpdate, {passive:true});
  window.addEventListener('resize', () => { requestScrollUpdate(); if (innerWidth > 850) closeMenu(); });
  window.addEventListener('load', requestScrollUpdate);
  backTop.addEventListener('click', () => window.scrollTo({top:0, behavior:reduced.matches ? 'instant' : 'smooth'}));
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.header')) closeMenu(); });
  updateScroll();
  const role = document.querySelector('#role-text');
  const roles = ['Software Engineer', 'Generative AI Developer', 'Full-Stack Developer'];
  let roleIndex = 0, timer, charIndex = roles[0].length, deleting = true;
  function typeRole() {
    if (reduced.matches) { role.textContent=roles[0]; return; }
    if (document.hidden) return;
    const phrase = roles[roleIndex];
    charIndex += deleting ? -1 : 1;
    role.textContent = phrase.slice(0, charIndex);
    let delay = deleting ? 32 : 65;
    if (deleting && charIndex === 0) {
      deleting = false; roleIndex = (roleIndex + 1) % roles.length; delay = 230;
    } else if (!deleting && charIndex === phrase.length) {
      deleting = true; delay = 1900;
    }
    timer = setTimeout(typeRole, delay);
  }
  function startRoles() {
    clearTimeout(timer); roleIndex=0; charIndex=roles[0].length; deleting=true;
    role.textContent=roles[0];
    if (!reduced.matches && !document.hidden) timer=setTimeout(typeRole,1900);
  }
  // Defer typing until the opening animation has exposed the hero.
  if (!root.classList.contains('booting')) startRoles();
  else document.addEventListener('portfolio:opened', startRoles, {once:true});
  reduced.addEventListener?.('change', startRoles);
  document.addEventListener('visibilitychange', startRoles);
  // The intro has a bounded wait and can always be skipped.
  const loader = document.querySelector('#site-loader');
  if (root.classList.contains('booting')) {
    loader.hidden = false;
    const skip = document.querySelector('#loader-skip');
    const blocked = [...document.querySelectorAll('body > header, body > main, body > footer, body > .skip, body > #back-top')];
    blocked.forEach(el => el.inert = true);
    let finished = false, minTimer, maxTimer, cleanupTimer;
    const started = performance.now();
    const onEscape = e => { if(e.key === 'Escape') finish(true); };
    function cleanup() {
      root.classList.remove('opening', 'booting');
      loader.hidden = true;
      blocked.forEach(el => el.inert = false);
      document.removeEventListener('keydown', onEscape);
      document.dispatchEvent(new Event('portfolio:opened'));
    }
    function finish(immediate = false) {
      if (finished) { if(immediate && root.classList.contains('opening')) { clearTimeout(cleanupTimer); cleanup(); } return; }
      finished = true; clearTimeout(minTimer); clearTimeout(maxTimer);
      if (immediate || reduced.matches) { root.classList.remove('boot-enabled'); cleanup(); return; }
      root.classList.add('opening'); root.classList.remove('booting');
      cleanupTimer = setTimeout(cleanup, 760);
    }
    function loaded() { minTimer = setTimeout(() => finish(), Math.max(0, 900 - (performance.now() - started))); }
    skip.addEventListener('click', () => finish(true));
    document.addEventListener('keydown', onEscape);
    reduced.addEventListener?.('change', () => { if(reduced.matches) finish(true); });
    if (document.readyState === 'complete') loaded();
    else window.addEventListener('load', loaded, {once:true});
    maxTimer = setTimeout(() => finish(), 2300);
  }
  const copy = document.querySelector('#copy');
  const status = document.querySelector('#copy-status');
  const email = 'gauravblsharma2007@gmail.com';
  let reset;
  copy.addEventListener('click', async () => {
    let success = false;
    try { await navigator.clipboard.writeText(email); success = true; } catch (_) {
      const area = document.createElement('textarea'); area.value = email; area.style.position = 'fixed'; area.style.opacity = '0'; document.body.append(area); area.select();
      try { success = document.execCommand('copy'); } catch (_) {} area.remove(); copy.focus();
    }
    clearTimeout(reset);
    copy.textContent = success ? 'Copied!' : 'Select email to copy';
    status.textContent = success ? 'Email copied to clipboard.' : 'Could not copy automatically. Select the email address to copy it.';
    reset = setTimeout(() => { copy.textContent = 'Copy email'; }, 2500);
  });
  // Lightweight motion layer: native cursor remains visible, and motion is optional via OS settings.
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const halo = document.querySelector('#pointer-halo');
  const effects = document.querySelector('#effects');
  const canvas = document.querySelector('#particles');
  const ctx = canvas.getContext('2d');
  let width=0, height=0, particles=[], bursts=0, animation=0, last=0;
  let mouse={x:-1000,y:-1000,active:false}, hx=0, hy=0;
  function sizeCanvas(){
    width=innerWidth; height=innerHeight;
    const dpr=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    if(ctx)ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(72,Math.max(18,Math.round(width*height/23000)));
    particles=Array.from({length:count},()=>({x:Math.random()*width,y:Math.random()*height,vx:(Math.random()-.5)*.28,vy:(Math.random()-.5)*.28,r:.7+Math.random()*1.4}));
  }
  function draw(now){
    animation=0;
    if(reduced.matches||document.hidden)return;
    const step=Math.min(2,(now-last)/16.67||1);last=now;
    if(mouse.active&&fine.matches){hx+=(mouse.x-hx)*.19;hy+=(mouse.y-hy)*.19;halo.style.transform=`translate3d(${hx}px,${hy}px,0)`;}
    if(ctx){
      ctx.clearRect(0,0,width,height);
      const color=root.dataset.theme==='light'?'177,39,59':'255,103,111';
      for(let i=0;i<particles.length;i++){
        const p=particles[i];p.x+=p.vx*step;p.y+=p.vy*step;
        if(p.x<-10)p.x=width+10;if(p.x>width+10)p.x=-10;if(p.y<-10)p.y=height+10;if(p.y>height+10)p.y=-10;
        if(mouse.active&&fine.matches){const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy);if(d>1&&d<115){p.x+=dx/d*(1-d/115)*1.1*step;p.y+=dy/d*(1-d/115)*1.1*step;}}
        ctx.fillStyle=`rgba(${color},.48)`;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
        for(let j=i+1;j<particles.length;j++){const q=particles[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<115){ctx.strokeStyle=`rgba(${color},${.15*(1-d/115)})`;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}}
      }
    }
    animation=requestAnimationFrame(draw);
  }
  function startMotion(){cancelAnimationFrame(animation);animation=0;last=0;if(!reduced.matches&&!document.hidden)animation=requestAnimationFrame(draw);else{halo.classList.remove('show');if(ctx)ctx.clearRect(0,0,width,height);}}
  sizeCanvas();startMotion();window.addEventListener('resize',sizeCanvas,{passive:true});document.addEventListener('visibilitychange',startMotion);reduced.addEventListener?.('change',startMotion);
  document.addEventListener('pointermove',e=>{
    if(root.classList.contains('booting')||root.classList.contains('opening')||reduced.matches||!fine.matches||e.pointerType!=='mouse')return;
    if(!mouse.active){hx=e.clientX;hy=e.clientY;}
    mouse={x:e.clientX,y:e.clientY,active:true};halo.classList.add('show');halo.classList.toggle('hover',!!e.target.closest('a,button'));
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{mouse.active=false;halo.classList.remove('show');});
  function transient(el,parent){parent.append(el);el.addEventListener('animationend',()=>el.remove(),{once:true});setTimeout(()=>el.remove(),850);}
  document.addEventListener('pointerdown',e=>{
    if(root.classList.contains('booting')||root.classList.contains('opening')||reduced.matches||e.button!==0||bursts>=8)return;
    bursts++;setTimeout(()=>bursts--,650);
    const ring=document.createElement('i');ring.className='click-ring';ring.style.left=e.clientX+'px';ring.style.top=e.clientY+'px';transient(ring,effects);
    for(let i=0;i<8;i++){const spark=document.createElement('i'),angle=i*Math.PI/4,dist=22+Math.random()*26;spark.className='click-spark';spark.style.left=e.clientX+'px';spark.style.top=e.clientY+'px';spark.style.setProperty('--dx',Math.cos(angle)*dist+'px');spark.style.setProperty('--dy',Math.sin(angle)*dist+'px');transient(spark,effects);}
    const button=e.target.closest('.btn,.icon-btn,.nav-cta');if(button){const r=button.getBoundingClientRect(),ripple=document.createElement('i');ripple.className='button-ripple';ripple.style.left=e.clientX-r.left-6+'px';ripple.style.top=e.clientY-r.top-6+'px';transient(ripple,button);}
  },{passive:true});
  document.querySelectorAll('.card').forEach(card=>card.addEventListener('pointermove',e=>{if(reduced.matches||!fine.matches)return;const r=card.getBoundingClientRect();card.style.setProperty('--mx',e.clientX-r.left+'px');card.style.setProperty('--my',e.clientY-r.top+'px');},{passive:true}));
  const portrait=document.querySelector('.portrait-frame');
  portrait.addEventListener('pointermove',e=>{if(reduced.matches||!fine.matches)return;const r=portrait.getBoundingClientRect();portrait.style.setProperty('--rx',((.5-(e.clientY-r.top)/r.height)*9)+'deg');portrait.style.setProperty('--ry',(((e.clientX-r.left)/r.width-.5)*9)+'deg');});
  portrait.addEventListener('pointerleave',()=>{portrait.style.setProperty('--rx','0deg');portrait.style.setProperty('--ry','0deg');});
  document.querySelector('#year').textContent = new Date().getFullYear();
})();
