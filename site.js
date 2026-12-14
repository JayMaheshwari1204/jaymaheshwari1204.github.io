'use strict';

const get = (selector, root = document) => root.querySelector(selector);
const nav = get('#primary');
const menu = get('.menu');
function setMenu(show) {
  nav.classList.toggle('shown', show);
  menu.setAttribute('aria-expanded', String(show));
  menu.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => {
  setMenu(!nav.classList.contains('shown'));
  if (nav.classList.contains('shown')) get('a',nav).focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('shown')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (nav.classList.contains('shown') && !get('header').contains(event.target)) setMenu(false);
});
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => get(link.hash));
function highlight() {
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  get('.progress').style.transform = 'scaleX('+ Math.min(1, Math.max(0,scrollY/Math.max(maxScroll,1)))+')';
  const top = get('header').offsetHeight + 85;
  let index = 0;
  sections.forEach((section,i) => { if (section.getBoundingClientRect().top <= top) index=i; });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) index = links.length - 1;
  links.forEach((link, i) => {
    if (i === Math.max(0,index)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
highlight();
window.addEventListener('scroll', highlight, {passive:true});
window.addEventListener('resize', () => {setMenu(false);highlight()});
window.addEventListener('load', highlight);

let messageTimer;
const copy = get('#copy-email');
copy.addEventListener('click', async () => {
  const feedback = get('#feedback');
  const email = get('.email a');
  clearTimeout(messageTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    feedback.textContent = 'Email copied';
    get('use',copy).setAttribute('href','#check');
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(email);
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'Email selected. Use Copy to save it.';
  }
  messageTimer = setTimeout(() => {
    feedback.textContent = '';
    get('use',copy).setAttribute('href','#copy');
  }, 3000);
});

const projects = {
  stock: {
    description:'I built an Express API that handles products, order placement, and order history. A MySQL transaction keeps the order record and the stock count in sync.',
    outcome:'<strong>SELECT … FOR UPDATE</strong> locks the product row while the API checks stock. If the order fails, the transaction rolls back. The next order sees the latest committed quantity.',
    demo:`<div class="demo-title"><h3>Simulate two checkouts</h3><button class="reset">Reset</button></div>
      <p>Five items are in stock. Two customers want three each. Choose who checks out first.</p>
      <div class="stock-count" aria-label="Units still in stock"></div>
      <div class="demo-controls"><button data-buyer="A">Customer A</button><button data-buyer="B">Customer B</button></div>
      <p class="result" role="status"></p>`,
    setup(area) {
      const buyers = [...area.querySelectorAll('[data-buyer]')];
      let count;
      function display(text) {
        get('.stock-count',area).innerHTML = Array.from({length:5},(_,i) => i<count ? '<span class="remaining"></span>' : '<span></span>').join('');
        get('.result',area).textContent = text;
      }
      function reset() {
        count=5;
        buyers.forEach(b=>b.disabled=false);
        display('5 available · No orders placed');
      }
      buyers.forEach(b=>b.onclick=()=>{
        b.disabled=true;
        if(count>=3){
          count-=3;
          display('Order '+b.dataset.buyer+' committed. Only 2 items remain. Try the other checkout.');
        } else {
          display('Order '+b.dataset.buyer+' rolled back. The first customer gets 3 items and 2 remain in stock.');
        }
      });
      get('.reset',area).onclick=reset;
      reset();
    }
  },
  etl: {
    description:'I wrote a Python pipeline to combine CSV exports from regional warehouses. It standardizes dates and status labels, checks for invalid deliveries, and separates bad records for review.',
    outcome:'The cleaned data goes into MySQL. <strong>Shipment IDs prevent duplicate rows</strong> when a file runs twice. SQL queries then measure delays and delivery times.',
    demo:`<div class="demo-title"><h3>Clean sample records</h3><button class="reset">Reset</button></div>
      <div class="batch">
        <div><strong>ID</strong><strong>Status</strong><strong>Weight</strong></div>
        <div><span>S11</span><span>in-transit</span><span>2 kg</span></div>
        <div><span>S12</span><span>DELIVERED</span><span>4 kg</span></div>
        <div><span>S12</span><span>DELIVERED</span><span>4 kg</span></div>
        <div><span>S13</span><span>pending</span><span>−1 kg</span></div>
      </div>
      <div class="demo-controls"><button data-run>Run pipeline</button></div>
      <p class="result" role="status">Four rows from a sample export.</p>`,
    setup(area) {
      const run = get('[data-run]',area);
      const batch = get('.batch',area);
      const raw=batch.innerHTML;
      const result = get('.result',area);
      const startText = result.textContent;
      let count=0;
      get('.reset',area).onclick=()=>{
        count=0;
        batch.innerHTML=raw;
        run.textContent='Run pipeline';
        result.textContent=startText;
      };
      run.onclick=()=>{
        count++;
        const rows=batch.children;
        rows[1].children[1].textContent='In Transit';
        rows[2].children[1].textContent='Delivered';
        rows[3].children[1].textContent='Duplicate ID';
        rows[4].children[1].textContent='Invalid weight';
        rows[3].className=rows[4].className='invalid';
        run.textContent='Run same file again';
        result.textContent=count===1 ? '2 rows loaded. One duplicate and one invalid record were excluded.' : 'Run '+count+' · 0 new rows. The database still contains 2 shipments.';
      };
    }
  },
  ai: {
    description:'I connected a React chat interface to Gemini through an Express API. The server checks for empty prompts, saves the question, and returns the model’s reply.',
    outcome:'MongoDB stores each message with a <strong>user ID and role</strong> so the app can tell questions from answers and keep conversations separate.',
    demo:`<div class="demo-title"><h3>Follow a prompt</h3><button class="reset">Reset</button></div>
      <p>Step through a sample exchange. The reply is prewritten for this demo.</p>
      <ol class="prompt-path"><li>React</li><li>Express</li><li>Gemini</li><li>MongoDB</li></ol>
      <p class="example" aria-live="polite"></p>
      <div class="demo-controls"><button data-step>Next step</button></div>`,
    setup(area) {
      const messages=[
        'The user asks “What is a cache?” in the React chat window.',
        'Express validates the question, stores it with the user’s ID, and sends the text to Gemini.',
        'Sample reply from the model — “A cache keeps frequently used data nearby so the next request can read it faster.”',
        'The server saves the reply as an assistant message in MongoDB and returns it to the chat window.'
      ];
      const steps = [...area.querySelectorAll('li')];
      let index=0;
      const next=get('[data-step]',area);
      function show(){
        steps.forEach((item,i)=>item.classList.toggle('highlight',i===index));
        get('.example',area).textContent=messages[index];
        next.textContent=index===3?'Start again':'Next step';
      }
      get('.reset',area).onclick=()=>{index=0;show()};
      next.onclick=()=>{index=(index+1)%messages.length;show()};
      show();
    }
  },
  cache: {
    description:'I connected a native C++ cache to Node.js over raw TCP sockets. The React dashboard shows hits, misses, and evictions as you switch between LRU, LFU, and FIFO. Each key can expire after a set time.',
    outcome:'In a simulated workload, I measured an <strong>82% cache hit ratio</strong> and roughly <strong>376 µs per cached read</strong> against a simulated 500 ms database delay.',
    demo:`<div class="demo-title"><h3>Try LRU eviction</h3><button class="reset">Reset</button></div>
      <p>This example holds three keys. Read a key to move it to the front. A new key replaces the least recently used one.</p>
      <div class="cache-slots" aria-label="Keys from most to least recent"><span>A</span><span>B</span><span>C</span></div>
      <div class="demo-controls"><button data-key="A">A</button><button data-key="B">B</button><button data-key="C">C</button><button data-key="D">D</button></div>
      <p class="result" aria-live="polite">Read B, then D. Which key leaves the cache?</p>`,
    setup:setupCache
  },
  rate: {
    description:'I built a Node.js middleware that checks each user’s identity with JWT and applies one of three limits. The React dashboard compares fixed windows, sliding window logs, and token buckets, including which requests get HTTP 429 responses.',
    outcome:'In a concurrent load test, the token bucket averaged <strong>about 117 ms per request</strong>. The server recorded no failures during that test.',
    demo:`<div class="demo-title"><h3>Try a fixed window</h3><button class="reset">Reset</button></div>
      <p>This example allows five requests per 10-second window. Send a burst to see what happens when the quota runs out.</p>
      <div class="demo-output"><span>Allowed <strong id="allowed">0</strong></span><span>Blocked <strong id="blocked">0</strong></span></div>
      <div class="demo-controls"><button data-count="1">Send one</button><button data-count="7">Send seven</button></div>
      <p class="result" role="status">5 requests available</p>`,
    setup:setupRate
  },
  chat: {
    description:'I used Socket.IO to deliver messages to the right workspace or channel as soon as they arrive. Redux keeps each conversation’s messages separate in the React client.',
    outcome:'The app uses <strong>16 REST APIs</strong> for authentication, workspaces, channels, direct messages, and message management. JWTs identify signed-in users.',
    demo:`<div class="demo-title"><h3>Try channel switching</h3><button class="reset">Reset</button></div>
      <p>Post a sample message and switch channels. This local demo keeps messages in this window only.</p>
      <div class="channels"><button aria-pressed="true" data-channel="general"># general</button><button aria-pressed="false" data-channel="dev"># dev</button></div>
      <div class="chat-example" role="log" aria-label="Sample messages"></div>
      <form class="demo-controls"><input required maxlength="300" autocomplete="off" placeholder="Message #general" aria-label="Sample message"><button type="submit">Post</button></form>`,
    setup:setupChat
  }
};

function setupCache(area) {
  let order;
  const slots = area.querySelectorAll('.cache-slots span');
  const render = () => slots.forEach((slot,i) => slot.textContent = order[i]);
  const result = get('.result',area);
  const hint = result.textContent;
  function reset() {
    order = ['A','B','C'];
    result.textContent = hint;
    render();
  }
  reset();
  get('.reset',area).onclick = reset;
  area.querySelectorAll('[data-key]').forEach(button => button.onclick = () => {
    const key = button.dataset.key;
    const found = order.includes(key);
    if (found) order.splice(order.indexOf(key),1);
    const evicted = found ? null : order.pop();
    order.unshift(key);
    result.textContent = found ? 'Hit. '+key+' is now the most recently used key.' : 'Miss. '+key+' replaced '+evicted+', the least recently used key.';
    render();
  });
}
function setupRate(area) {
  let used, blocked, deadline, recent;
  const render = () => {
    const now = Date.now();
    if (deadline && now >= deadline) reset();
    get('#allowed',area).textContent = used;
    get('#blocked',area).textContent = blocked;
    const remaining = 5 - used;
    const timer = deadline ? ' · Resets in '+Math.ceil((deadline-now)/1000)+'s' : '';
    const text = recent + remaining + (remaining===1 ? ' request' : ' requests') + ' available' + timer;
    const result = get('.result',area);
    if (result.textContent !== text) result.textContent = text;
  };
  function reset() {
    used = blocked = deadline = 0;
    recent = '';
  }
  reset();
  get('.reset',area).onclick = () => {reset();render()};
  area.querySelectorAll('[data-count]').forEach(button => button.onclick = () => {
    render();
    if (!deadline) deadline = Date.now() + 10000;
    const count = Number(button.dataset.count);
    const success = Math.min(5-used,count);
    used += success;
    blocked += count-success;
    recent = success<count ? 'HTTP 429 · ' : 'HTTP 200 · ';
    render();
  });
  const interval = setInterval(render,250);
  return () => clearInterval(interval);
}
function setupChat(area) {
  let messages, channel;
  const input = get('input',area);
  const feed = get('[role=log]',area);
  const choices = area.querySelectorAll('[data-channel]');
  function render() {
    choices.forEach(choice => choice.setAttribute('aria-pressed',String(choice.dataset.channel===channel)));
    input.placeholder = 'Message #'+channel;
    feed.replaceChildren();
    for (const [name,body] of messages[channel]) {
      const row = document.createElement('p');
      const by = document.createElement('strong');
      by.textContent = name;
      row.append(by,document.createTextNode(' '+body));
      feed.append(row);
    }
    feed.scrollTop = feed.scrollHeight;
  }
  function reset() {
    messages = {general:[['Jay','Welcome to the workspace!']],dev:[['Jay','Which feature should we build next?']]};
    channel = 'general';
    input.value = '';
    render();
  }
  reset();
  get('.reset',area).onclick = reset;
  choices.forEach(button => button.onclick = () => {
    channel = button.dataset.channel;
    input.value = '';
    render();
  });
  get('form',area).onsubmit = event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return input.focus();
    messages[channel].push(['You',text]);
    input.value = '';
    render();
    input.focus();
  };
}

const modal = get('#project-modal');
const content = get('.modal-copy',modal);
let cleanup;
function showProject(id) {
    const article = get('.detail[data-id="'+id+'"]').closest('article');
    const project = projects[id];
    modal.style.setProperty('--angle',getComputedStyle(article).getPropertyValue('--angle'));
    get('.detail-art img').src=get('.art img',article).src;
    get('#project-name').textContent = get('h3',article).textContent;
    content.innerHTML = `<p>${project.description}</p><p>${project.outcome}</p>
      <div class="demo">${project.demo}</div>
      <a class="button dark" target="_blank" rel="noopener" href="${get('.card-actions a',article).href}"><svg class="icon"><use href="#github"/></svg>View on GitHub</a>`;
    cleanup = project.setup(get('.demo',modal));
    modal.showModal();
    modal.scrollTop = 0;
}
document.querySelectorAll('.detail,[data-open]').forEach(button => {
  button.addEventListener('click', () => showProject(button.dataset.id || button.dataset.open));
});
get('.close',modal).onclick = () => modal.close();
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const bounds = modal.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) modal.close();
});
modal.addEventListener('close', () => {
  if (cleanup) cleanup();
  content.replaceChildren();
});

// Give every category its own responsive layout while keeping the original order.
const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.project')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = matchMedia('(hover:hover) and (pointer:fine)');
const group = get('#works');
function revealSelection(){
  const section=get('#projects');
  const top=section.getBoundingClientRect().top;
  const bar=get('header').offsetHeight;
  if(top>bar+36 || top<bar-36) section.scrollIntoView({block:'start'});
}
function filterProjects(category,animate=true) {
  const visible=cards.filter(card => category==='all' || card.dataset.groups.split(' ').includes(category));
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter===category)));
  cards.forEach(card => {
    card.hidden=!visible.includes(card);

    if (card.hidden) card.getAnimations().forEach(a => a.cancel());
  });
  group.classList.toggle('one', visible.length===1);
  group.classList.toggle('two', visible.length===2);
  highlight();
  if (animate) {
    get('#matches').textContent=visible.length+(visible.length===1?' project shown':' projects shown');
    if (!reduced.matches) visible.forEach((card,i) => {
      card.animate([{opacity:.3,translate:'0 12px'}, {opacity:1,translate:'0 0'}],
      {duration:330,delay:Math.min(5,i)*38,easing:'cubic-bezier(.16,.75,.3,1)',fill:'backwards'});
    });
  }
}
filters.forEach(button=>button.addEventListener('click',()=> {
  if(button.getAttribute('aria-pressed')!=='true')filterProjects(button.dataset.filter);
  revealSelection();
}));
filterProjects('all',false);

function reactiveTilt(el,amount) {
  let frame=0, rect, px, py;
  const render=()=>{
    frame=0;
    const x=Math.max(-1,Math.min(1,(px-rect.left)/rect.width*2-1));
    const y=Math.max(-1,Math.min(1,(py-rect.top)/rect.height*2-1));
    el.style.setProperty('--rx',(-y*amount).toFixed(2)+'deg');
    el.style.setProperty('--ry',(x*amount).toFixed(2)+'deg');
    el.style.setProperty('--mx',(x*50+50).toFixed(1)+'%');
    el.style.setProperty('--my',(y*50+50).toFixed(1)+'%');
  };
  const reset=()=>{
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    rect=null;
    el.classList.remove('pointing');
    for(const name of ['--rx','--ry','--mx','--my']) el.style.removeProperty(name);
    window.removeEventListener('scroll',reset);
    window.removeEventListener('blur',reset);
  };
  el.addEventListener('pointermove',e=>{
    if(reduced.matches || !pointer.matches || e.pointerType==='touch') return;
    if (!rect) {
      rect=el.getBoundingClientRect();
      el.classList.add('pointing');
      window.addEventListener('scroll',reset,{passive:true});
      window.addEventListener('blur',reset);
    }
    px=e.clientX;py=e.clientY;
    if(!frame) frame=requestAnimationFrame(render);
  });
  el.addEventListener('pointerleave',reset);
  el.addEventListener('pointercancel',reset);
}
cards.forEach(card=>reactiveTilt(card,3.9));

const modes = document.querySelectorAll('[data-view]');
const changeLayout = layout => {
  modes.forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.view===layout)));
  group.classList.toggle('compact', layout==='list');
  highlight();
};
modes.forEach(button=>button.addEventListener('click',()=>{
  changeLayout(button.dataset.view);
  revealSelection();
  try{ localStorage.setItem('jm-layout',button.dataset.view); }catch{}
}));
try{ changeLayout(localStorage.getItem('jm-layout')==='list'?'list':'grid'); }catch{}

// Keep the illustrated stack in sync with the selected skill.
const stack = get('.stack-art');
const details=[...document.querySelectorAll('.toolkit details')];
function focusLayer(){
  const current=details.find(d=>d.open);
  stack.dataset.current=current ? current.dataset.layer : '';
}
details.forEach(item=>item.addEventListener('toggle',()=>{
  if(item.open) details.forEach(other=>{if(other!==item) other.open=false});
  focusLayer();
  highlight();
}));
focusLayer();

const machine = get('#computer');
const face = get('.expression');
function resetGaze(){
  face.style.transform='';
  machine.style.removeProperty('--shift-x');
  machine.style.removeProperty('--shift-y');
}
machine.addEventListener('pointermove',e=>{
  if (!pointer.matches || reduced.matches || e.pointerType==='touch') return;
  const b=machine.getBoundingClientRect();
  const dx=(e.clientX-b.left)/b.width-.475,dy=(e.clientY-b.top)/b.height-.407;
  face.style.transform='translate('+(dx*62)+'px,'+(dy*49)+'px)';
  machine.style.setProperty('--shift-x',dx*10+'px');
  machine.style.setProperty('--shift-y',dy*8+'px');
});
machine.addEventListener('pointerleave',resetGaze);
machine.addEventListener('pointercancel',resetGaze);

// The portfolio terminal understands only the local commands below.
const shell=get('#console');
const historyPane=get('.history',shell);
const entry=get('#entry',shell);
const commandMenu=get('.commands',shell);
const recent=[];
let cursor=0;
const projectNames=cards.map(card=>{
  const key=get('.detail',card).dataset.id;
  return [key,get('h3',card).textContent];
});
function addLine(line,css=''){
  const el=document.createElement('p');
  if(css) el.className=css;
  el.textContent=line;
  historyPane.append(el);
  while(historyPane.children.length>48) historyPane.firstElementChild.remove();
  historyPane.scrollTop=historyPane.scrollHeight;
  return el;
}
function shortcutBar(items){
  commandMenu.replaceChildren();
  for (const [cmd,label] of items) {
    const b=document.createElement('button');
    b.type='button';
    b.textContent=label||cmd;
    b.onclick=()=>execute(cmd);
    commandMenu.append(b);
  }
}
function homeOptions(){
  shortcutBar([['projects'],['whoami'],['skills'],['contact'],['resume'],['help']]);
}
function greeting(){
  historyPane.replaceChildren();
  addLine('Hi, I’m Jay. Welcome to my portfolio.','greet');
  addLine('Try a command below or type “open cache” to run a demo.');
  homeOptions();
}
function terminalOpen(){
  if(document.querySelector('dialog[open]'))return;
  setMenu(false);
  resetGaze();
  greeting();
  cursor=recent.length;
  entry.value='';
  shell.showModal();
  if (pointer.matches) entry.focus({preventScroll:true});
}
function outputLink(label,url,external=false) {
  const a=document.createElement('a');a.href=url;a.textContent=label;
  if(external){a.target='_blank';a.rel='noopener'}
  const line=addLine('');
  line.append(a);
  historyPane.scrollTop=historyPane.scrollHeight;
}
function execute(raw){
  const input=raw.trim();
  if(!input)return;
  entry.value='';
  recent.push(input);
  if(recent.length>25) recent.shift();
  cursor=recent.length;
  const cmd=input.toLowerCase().replace(/^\/+/, '').replace(/\s+/g,' ');
  const target=cmd.replace(/^(open|demo|cd|run) /,'');
  const match=projectNames.find(([id,label])=> target===id || label.toLowerCase()===target || label.toLowerCase().replace(/[^a-z]/g,'')===target || label.split(' ')[0].toLowerCase()===target);
  if (match) {
    shell.close();
    showProject(match[0]);
    return;
  }
  homeOptions();
  addLine('$ '+input,'prompt');
  switch(cmd) {
    case 'help':
      addLine('projects   Browse all six demos\nopen <name>   Open a project, e.g. open rate\nwhoami   Read my introduction\nskills   See my toolkit\ncontact   Email and profiles\nresume   Open the PDF link\ntheme   Switch colors\nclear   Clear output\nexit   Close the terminal');
      break;
    case 'projects':case 'ls':case 'demos':
      addLine('Pick a demo below or type “open” followed by a short name.');
      addLine(projectNames.map(([id,n])=>id.padEnd(8)+n).join('\n'),'listing');
      shortcutBar([...projectNames.map(([id])=>['open '+id,id]),['help']]);
      break;
    case 'me':case 'about':case 'whoami':
      addLine('Jay Maheshwari, software developer in Bhopal. I study Electrical Engineering at MANIT and graduate in 2027. I like building systems I can benchmark, from caching to API traffic control.');
      break;
    case 'skills':case 'stack':
      addLine(details.map(d=>get('summary',d).textContent.trim()+' · '+get('.names',d).textContent).join('\n'));
      break;
    case 'resume':case 'cv':
      outputLink('View Jay’s resume (PDF)',get('.resume').href,true);
      break;
    case 'contact':case 'email':
      outputLink(get('.email a').textContent,get('.email a').href);
      for(const a of document.querySelectorAll('.contact-links a')) outputLink(a.textContent,a.href,true);
      break;
    case 'github': outputLink('Jay on GitHub',get('.profiles a').href,true);break;
    case 'theme':get('#mode').click();addLine('Switching theme.');break;
    case 'home':case 'clear':greeting();break;
    case 'exit':case 'quit':shell.close();return;
    default:addLine('Unknown command. Type “help” or choose one below.');
  }
  if (pointer.matches)entry.focus();
}
machine.addEventListener('click',terminalOpen);
get('[data-console]').addEventListener('click',terminalOpen);
get('.close',shell).onclick=()=>shell.close();
shell.addEventListener('click',e=>{
  if(e.target!==shell)return;
  const b=shell.getBoundingClientRect();
  if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) shell.close();
});
get('form',shell).onsubmit=e=>{e.preventDefault();execute(entry.value)};
document.addEventListener('keydown',event=>{
  if((event.key==='/' || (event.key.toLowerCase()==='k' && (event.ctrlKey || event.metaKey))) && !document.querySelector('dialog[open]') && !event.target.matches('input,textarea,[contenteditable]')){
    event.preventDefault();terminalOpen();
  }
});
entry.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  cursor=Math.max(0,Math.min(recent.length,cursor+(e.key==='ArrowUp'?-1:1)));
  entry.value=recent[cursor]||'';
});
const timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false});
function clock(){get('.localtime time').textContent=timeFormat.format(new Date())+' IST'}
clock();
setInterval(clock,15000);

if('IntersectionObserver' in window && !reduced.matches){
  const observer=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(!item.isIntersecting)continue;
      observer.unobserve(item.target);
      if (item.target.getBoundingClientRect().top < 0) continue;
      item.target.animate([{opacity:.28,translate:'0 15px'},{opacity:1,translate:'0 0'}],{duration:520,easing:'cubic-bezier(.2,.72,.2,1)'});
    }
  },{threshold:.04});
  document.querySelectorAll('.stack-grid,.bio,.education,.metrics,.section-head,#contact .wrap').forEach(el=>observer.observe(el));
}
