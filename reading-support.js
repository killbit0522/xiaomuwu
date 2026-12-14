(function () {
  'use strict';
  if (window.cabinReadingSupportLoaded) return;
  window.cabinReadingSupportLoaded = true;
  function text(tag, value) { var el = document.createElement(tag); el.textContent = value; return el; }
  // 管理后台已有自己的体检和反馈面板；这里必须退出，避免重复插入
  // 两套按钮而造成空白按钮、错位或重复请求。
  if (location.pathname.endsWith('/admin.html')) return;
  var content = document.getElementById('content'), paper = document.getElementById('paper');
  if (!content || !paper) return;
  var userInteracted=false;
  document.addEventListener('pointerdown',function(){userInteracted=true;},{passive:true});
  document.addEventListener('keydown',function(){userInteracted=true;},{passive:true});
  var query = new URLSearchParams(location.search), path = query.get('p') || query.get('onlineId') || '', title = query.get('title') || path;
  var key = 'xiaomuwu-anchor:' + path, ready = false, restoring = false, saved, pending, last;
  try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) {}
  function paged() { return document.body.dataset.mode !== 'scroll'; }
  function capture() {
    if (!ready || restoring || content.hidden) return;
    var frame=paper.getBoundingClientRect(), start=paged()?paper.scrollLeft:window.scrollY;
    if(start<1){last=null;try{localStorage.removeItem(key)}catch(_){}return;}
    var selected, offset=0, left=0, right=paragraphs.length;
    while(left<right){
      var index=(left+right)>>>1, rect=paragraphs[index].getBoundingClientRect();
      if(paged()?rect.right<=frame.left:rect.bottom<=90)left=index+1;
      else right=index;
    }
    selected=paragraphs[left];
    if (!selected || !selected.firstChild) return;
    var node = selected.firstChild, length = node.length, range = document.createRange();
    // Find the first visible character; this survives font-size and viewport changes.
    var low = 0, high = Math.max(0, length - 1);
    while (low < high) {
      var mid = Math.floor((low + high) / 2); range.setStart(node, mid); range.setEnd(node, Math.min(length, mid + 1));
      var r = range.getBoundingClientRect();
      if (paged() ? r.right < frame.left : r.bottom <= 90) low = mid + 1; else high = mid;
    }
    offset = low;
    range.setStart(node,offset);range.setEnd(node,Math.min(length,offset+1));
    last = {top:paged()?90:Math.min(innerHeight/2,range.getBoundingClientRect().top),chapter:selected.parentElement.id, offset:offset, sample:node.textContent.slice(offset, offset + 32)};
    try { localStorage.setItem(key, JSON.stringify(last)); } catch (_) {}
    return last;
  }
  function restore(anchor) {
    if (!anchor) return;
    var section = document.getElementById(anchor.chapter), paragraph = section && section.querySelector('.chapter-text');
    if (!paragraph || !paragraph.firstChild) return;
    restoring = true;
    var node = paragraph.firstChild, offset = Math.min(anchor.offset || 0, Math.max(0,node.length-1));
    if (anchor.sample && node.textContent.slice(offset,offset+32) !== anchor.sample) { var match = node.textContent.indexOf(anchor.sample); if (match < 0) { restoring=false; return; } offset=match; }
    var range=document.createRange(); range.setStart(node,offset); range.setEnd(node,Math.min(node.length,offset+1));
    var rect=range.getBoundingClientRect();
    if (paged()) paper.scrollLeft = Math.floor((paper.scrollLeft + rect.left - paper.getBoundingClientRect().left)/paper.clientWidth)*paper.clientWidth;
    else window.scrollTo(0,window.scrollY+rect.top-(Number.isFinite(anchor.top)?anchor.top:90));
    restoring=false;last=anchor;return true;
  }
  function schedule() { clearTimeout(pending); pending=setTimeout(capture,250); }
  var paragraphs;
  function start(){
    paragraphs=content.querySelectorAll('.chapter-text');
    ready=true;
    if(!window.cabinResume){saved=null;if(resume)resume.hidden=true;}
    if(saved&&!userInteracted)restore(saved);
    capture();
  }
  window.cabinAnchor={start:start,capture:capture,restore:restore};
  if(window.cabinResume!==undefined)start();
  window.addEventListener('scroll',schedule,{passive:true}); paper.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('pagehide',capture); document.addEventListener('visibilitychange',function(){if(document.hidden)capture();});
  var resizeTimer, viewportWidth=innerWidth, resizeAnchor;
  window.addEventListener('resize',function(){
    if(!ready || innerWidth===viewportWidth)return;
    viewportWidth=innerWidth;
    if(!resizeTimer)resizeAnchor=last;
    restoring=true;clearTimeout(pending);clearTimeout(resizeTimer);
    resizeTimer=setTimeout(function(){resizeTimer=null;restoring=false;if(window.cabinMeasurePage)window.cabinMeasurePage();restore(resizeAnchor);capture();},160);
  });
  var controls=document.getElementById('controls');
  if(saved){
    var resume=text('button','回到打开时的位置');resume.type='button';
    resume.onclick=function(){if(restore(saved))controls.classList.remove('open');};
    controls.appendChild(resume);
  }
  var sent=false;
  function reportIssue(type, detail) {
    return fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:type,visitor:'reader',detail:JSON.stringify({title:title,path:path,message:detail})}),keepalive:true}).then(function(r){if(!r.ok)throw new Error('发送失败');});
  }
  document.addEventListener('reader-load-error',function(event){if(!sent){sent=true;reportIssue('reading_error',event.detail.message+' (HTTP '+event.detail.code+')').catch(function(){sent=false;});}});
})();
