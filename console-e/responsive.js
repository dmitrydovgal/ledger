/* Ledger console — responsive helpers (burger drawer, scroll wrappers).
   The app re-renders #root on every route change, so everything here is re-applied by a MutationObserver. */
(function(){
  'use strict';
  var root=document.getElementById('root');
  if(!root)return;
  var body=document.body;

  var bd=document.createElement('div');
  bd.className='rsp-bd';
  bd.setAttribute('aria-hidden','true');
  body.appendChild(bd);

  function isOpen(){return body.classList.contains('nav-open')}
  function setOpen(v){
    body.classList.toggle('nav-open',v);
    var b=root.querySelector('.rsp-burger');
    if(b){b.setAttribute('aria-expanded',v?'true':'false');b.setAttribute('aria-label',v?'Close menu':'Open menu')}
  }
  bd.addEventListener('click',function(){setOpen(false)});
  window.addEventListener('hashchange',function(){setOpen(false)});
  window.addEventListener('resize',function(){if(innerWidth>1024&&isOpen())setOpen(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&isOpen()){setOpen(false);var b=root.querySelector('.rsp-burger');if(b)b.focus()}});
  /* choosing an item inside the drawer closes it */
  root.addEventListener('click',function(e){
    if(!isOpen())return;
    if(e.target.closest&&e.target.closest('.app > aside a'))setOpen(false);
  });

  var ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

  function mountBurger(){
    var app=root.querySelector('.app');
    if(!app)return;
    var aside=app.querySelector(':scope > aside'),main=app.querySelector(':scope > main');
    if(!aside||!main||main.querySelector('.rsp-burger'))return;
    var host=main.firstElementChild;
    if(!host)return;
    var b=document.createElement('button');
    b.type='button';b.className='rsp-burger';
    b.setAttribute('aria-label','Open menu');b.setAttribute('aria-expanded','false');
    b.innerHTML=ICON;
    b.addEventListener('click',function(){setOpen(!isOpen())});
    host.insertBefore(b,host.firstChild);
    host.classList.add('rsp-top');
  }

  /* Tables → cards on phones: copy each column header onto its cells as data-label (CSS shows it). */
  function labelTables(){
    root.querySelectorAll('table.t').forEach(function(t){
      /* a table whose parent doesn't scroll would poke out of its card: give it a scroll wrapper */
      var par=t.parentElement;
      if(par&&!par.classList.contains('rsp-scroll')&&!/(auto|scroll)/.test(getComputedStyle(par).overflowX)){
        var w=document.createElement('div');w.className='rsp-scroll';par.insertBefore(w,t);w.appendChild(t);
      }
      var heads=[].map.call(t.querySelectorAll('thead th'),function(h){return h.textContent.replace(/\s+/g,' ').trim()});
      if(!heads.length)return;
      t.querySelectorAll('tbody tr').forEach(function(tr){
        if(tr.hasAttribute('data-rl'))return;
        tr.setAttribute('data-rl','1');
        var i=0;
        [].forEach.call(tr.children,function(td){
          var span=td.colSpan||1;
          if(span===1&&heads[i])td.setAttribute('data-label',heads[i]);
          i+=span;
        });
      });
    });
  }
  var lt=0;
  function schedule(){clearTimeout(lt);lt=setTimeout(labelTables,30)}

  /* the sign-in page has no theme switch: honour the stored theme by giving it the same hidden radio the cabinets use */
  function authTheme(){
    var pg=root.querySelector('.app.au-page');
    if(!pg||pg.querySelector('input[name=theme]'))return;
    var t='light';try{t=localStorage.getItem('ledger-theme')||'light'}catch(e){}
    if(t==='system')t=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
    if(t!=='dark')return;
    var r=document.createElement('input');r.type='radio';r.name='theme';r.id='th-dark';r.checked=true;r.hidden=true;r.setAttribute('aria-hidden','true');
    pg.insertBefore(r,pg.firstChild);
  }
  /* phone: shorter tab captions, active tab kept in view */
  var SHORT={'Waiting for me':'Waiting','My requests':'Mine','Awaiting second approval':'2nd approval','Pending approval':'Pending','Awaiting bank':'Bank','Needs attention':'Attention','Bank users & API clients':'Bank users','Operator staff':'Operators','Acknowledged':'Acked'};
  var mq=matchMedia('(max-width:480px)');
  function tabs(){
    [].forEach.call(root.querySelectorAll('[role=tablist]'),function(h){
      var moved=false;
      [].forEach.call(h.querySelectorAll('[role=tab]'),function(t){
        var n=t.firstChild;if(!n||n.nodeType!==3)return;
        var full=t.getAttribute('data-full')||n.nodeValue.trim();
        var want=mq.matches&&SHORT[full]?SHORT[full]:full;
        if(n.nodeValue.trim()!==want){if(!t.getAttribute('data-full'))t.setAttribute('data-full',full);n.nodeValue=want+(/\s$/.test(n.nodeValue)?' ':'');moved=true}
      });
      var act=h.querySelector('[role=tab][aria-selected=true]'),pill=h.querySelector('.tg-pill');
      if(act&&pill&&moved)pill.style.cssText='left:'+act.offsetLeft+'px;top:'+act.offsetTop+'px;width:'+act.offsetWidth+'px;height:'+act.offsetHeight+'px';
      if(act&&mq.matches&&h.scrollWidth>h.clientWidth)h.scrollLeft=Math.max(0,act.offsetLeft-12);
    });
  }
  mq.addListener&&mq.addListener(tabs);
  function run(){mountBurger();authTheme();tabs();schedule()}
  new MutationObserver(run).observe(root,{childList:true,subtree:true});
  run();
})();
