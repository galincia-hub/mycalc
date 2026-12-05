// 블로그 방문 기록을 공용 카운터 설정으로 전송한다.
(function(){
  var B=/bot|crawler|spider|crawling|googlebot|bingbot|yandexbot|baiduspider|slurp|duckduckbot|facebookexternalhit|ia_archiver|msnbot|scrapy|applebot|semrushbot|ahrefsbot|petalbot|bytespider/i;
  if(B.test(navigator.userAgent))return;
  var p=location.pathname;
  var s=(p.replace(/^\//,'')||'').split('/')[0]||'main';
  var r=document.referrer,t='direct';
  if(r){try{var h=new URL(r).hostname;
    if(h===location.hostname)t='internal';
    else if(/google\.(com|co\.kr)$/.test(h))t='google';
    else if(/search\.naver\.com/.test(h))t='naver';
    else if(/search\.daum\.net/.test(h))t='daum';
    else if(/bing\.com/.test(h))t='bing';
    else if(/(^|\.)t\.co$|twitter\.com|x\.com/.test(h))t='twitter';
    else if(/facebook\.com/.test(h))t='facebook';
    else if(/instagram\.com/.test(h))t='instagram';
    else if(/youtube\.com/.test(h))t='youtube';
    else if(/perplexity\.ai/.test(h))t='perplexity';
    else if(/chatgpt\.com|chat\.openai\.com/.test(h))t='chatgpt';
    else t='other';
  }catch(e){t='other';}}
  fetch('/counter.html',{credentials:'omit'}).then(function(res){
    return res.ok?res.text():'';
  }).then(function(text){
    var S=(text.match(/var S='(https:\/\/[a-z0-9.-]+\.supabase\.co)'/)||[])[1];
    var K=(text.match(/var K='([\w.-]+)'/)||[])[1];
    if(!S||!K)return;
    return fetch(S+'/rest/v1/mycalc_page_views',{
      method:'POST',
      headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Prefer':'return=minimal'},
      body:JSON.stringify({page_path:p,page_title:document.title,subdomain:s,referrer:r,ref_type:t,user_agent:navigator.userAgent})
    });
  }).catch(function(){});
})();
