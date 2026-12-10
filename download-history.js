(function(){
  var panel=document.querySelector('.download-history');
  if(!panel)return;
  async function refresh(){
    try{
      var response=await fetch('/api/download-history',{cache:'no-store'});
      if(response.status===403){panel.hidden=true;return}
      if(!response.ok)throw Error();
      var history=await response.json(),list=panel.querySelector('ol');
      panel.hidden=false;
      panel.querySelector('p').textContent='剩余 '+history.remaining+' 次，最近完成 '+history.items.length+' 条下载';
      list.replaceChildren();
      history.items.forEach(function(entry){
        var row=document.createElement('li');
        row.textContent=entry.title+' · '+new Date(entry.time).toLocaleString();
        list.appendChild(row);
      });
    }catch(error){panel.querySelector('p').textContent='下载记录暂时无法刷新'}
  }
  panel.ontoggle=function(){if(panel.open)refresh()};
  panel.querySelector('button').onclick=refresh;
  refresh();
})();
