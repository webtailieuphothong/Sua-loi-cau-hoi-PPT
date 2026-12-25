/* ============================================================
   mos-excel-charts-mini.js — biểu đồ cột / thanh 2-D cỡ nhỏ (280x170, chữ 12-14)
   Nạp SAU mos-excel-charts.js (dùng lại chRange, chSwap)
============================================================ */
(function(){
var W=280, H=170, F=12, ROW=16, CW=7;
var COL=['#4472C4','#ED7D31','#A5A5A5','#FFC000','#5B9BD5','#70AD47'];
/* Bảng Quick Layout: đổi một dòng khi có ảnh thật */
var LAYOUTS={ 'Layout 1':{}, 'Layout 5':{ legend:null, dataTable:'legendKeys', axisTitleV:'Axis Title', gridMajorH:true } };

function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function nm(v){ v=Number(v); return isFinite(v)?String(Math.round(v*100)/100):''; }
function cut(s,n){ s=String(s); return s.length>n ? s.substr(0,Math.max(1,n-1))+'…' : s; }
function stepOf(max){ var x=max/4; if(x<=0) return 1; var p=Math.pow(10,Math.floor(Math.log(x)/Math.LN10)), f=x/p; return (f<=1?1:f<=2?2:f<=5?5:10)*p; }
function ln(x1,y1,x2,y2,c){ return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(c||'#bbb')+'" stroke-width="1"/>'; }
function tx(x,y,t,a,c,sz){ return '<text x="'+x+'" y="'+y+'" font-size="'+(sz||F)+'" fill="'+(c||'#444')+'" text-anchor="'+(a||'middle')+'">'+esc(t)+'</text>'; }

function draw(S,d,bar){
  var m=d.series.length, n=d.cats.length, o='', i, j;
  var items=d.series.map(function(s,k){ return {n:s.name,c:COL[k%COL.length]}; });
  var legW=0, hW=0; items.forEach(function(it){ var w=it.n.length*CW+22; legW=Math.max(legW,w); hW+=w; });
  var xl=6, xr=W-6, yt=6, yb=H-6, titleY=0, hY=0, vX=0, lg=null, table=(!bar && S.dataTable);

  if(S.title!==null){ titleY=yt+14; yt+=22; }
  if(S.legend && m){
    if(S.legend==='top'){ lg={x:Math.max(6,(W-hW)/2),y:yt,h:true}; yt+=18; }
    else if(S.legend==='bottom'){ lg={x:Math.max(6,(W-hW)/2),y:yb-12,h:true}; yb-=18; }
    else if(S.legend==='left'){ lg={x:xl,y:0,h:false}; xl+=legW+4; }
    else { lg={x:xr-legW,y:0,h:false}; xr-=legW+4; }
  }
  if(S.axisTitleH!==null){ hY=yb-2; yb-=18; }
  if(table) yb-=ROW*(m+1); else if(S.axesH) yb-=18;
  if(S.axisTitleV!==null){ vX=xl+9; xl+=18; }
  if(bar){ var ml=0; d.cats.forEach(function(c){ ml=Math.max(ml,String(c).length); }); if(S.axesV) xl+=Math.min(60,ml*CW+6); }
  else if(table){ var mn=0; items.forEach(function(it){ mn=Math.max(mn,it.n.length); }); xl+=Math.max(34,mn*CW+16); }
  else if(S.axesV) xl+=34;

  var pl={x:xl,y:yt,w:Math.max(50,xr-xl),h:Math.max(40,yb-yt)}, base=pl.y+pl.h;
  if(lg && !lg.h) lg.y=pl.y+pl.h/2-m*9;
  var maxV=0; d.series.forEach(function(s){ s.vals.forEach(function(v){ if(v>maxV) maxV=v; }); });
  var st=stepOf(maxV), max=Math.ceil(maxV/st)*st||st, tk=Math.round(max/st);

  o+='<rect x=".5" y=".5" width="'+(W-1)+'" height="'+(H-1)+'" fill="#fff" stroke="#d9d9d9"/>';

  if(!bar){
    var gw=pl.w/n, bw=gw*0.7/m, bx=gw*0.15, yv=function(v){ return base-Math.max(0,v)/max*pl.h; };
    if(S.gridMajorH) for(i=0;i<=tk;i++){ var yy=base-i*st/max*pl.h; o+=ln(pl.x,yy,pl.x+pl.w,yy,'#d9d9d9'); }
    if(S.gridMajorV) for(j=0;j<=n;j++){ var xx=pl.x+j*gw; o+=ln(xx,pl.y,xx,base,'#d9d9d9'); }
    d.series.forEach(function(s,si){
      s.vals.forEach(function(v,j){
        var x=pl.x+j*gw+bx+si*bw, y=yv(v);
        o+='<rect x="'+x+'" y="'+y+'" width="'+Math.max(1,bw-1)+'" height="'+Math.max(0,base-y)+'" fill="'+COL[si%COL.length]+'"/>';
        if(S.dataLabels){
          var p=S.dataLabels, ty=(p==='insideEnd')?y+13:(p==='center')?(y+base)/2+4:y-3, cc=(p==='outsideEnd'||!p)?'#333':'#fff';
          o+=tx(x+bw/2,ty,nm(v),'middle',cc);
        }
      });
    });
    if(S.axesV){ o+=ln(pl.x,pl.y,pl.x,base); for(i=0;i<=tk;i++) o+=tx(pl.x-4,base-i*st/max*pl.h+4,nm(i*st),'end'); }
    if(S.axesH){ o+=ln(pl.x,base,pl.x+pl.w,base); if(!table) d.cats.forEach(function(c,j){ o+=tx(pl.x+(j+.5)*gw,base+14,cut(c,Math.floor(gw/6.5))); }); }
    if(table){
      var t0=base;
      o+='<rect x="'+pl.x+'" y="'+t0+'" width="'+pl.w+'" height="'+(ROW*(m+1))+'" fill="none" stroke="#bbb"/>';
      for(i=1;i<=m;i++) o+=ln(pl.x,t0+ROW*i,pl.x+pl.w,t0+ROW*i);
      for(j=1;j<n;j++) o+=ln(pl.x+j*gw,t0,pl.x+j*gw,t0+ROW*(m+1));
      d.cats.forEach(function(c,j){ o+=tx(pl.x+(j+.5)*gw,t0+12,cut(c,Math.floor(gw/6.5))); });
      d.series.forEach(function(s,si){
        var ty=t0+ROW*(si+1);
        o+=tx(pl.x-4,ty+12,s.name,'end');
        if(S.dataTable==='legendKeys') o+='<rect x="'+(pl.x-4-s.name.length*CW-12)+'" y="'+(ty+4)+'" width="8" height="8" fill="'+COL[si%COL.length]+'"/>';
        s.vals.forEach(function(v,j){ o+=tx(pl.x+(j+.5)*gw,ty+12,nm(v)); });
      });
    }
  } else {
    var gh=pl.h/n, bh=gh*0.7/m, by=gh*0.15, xv=function(v){ return Math.max(0,v)/max*pl.w; };
    if(S.gridMajorV) for(i=0;i<=tk;i++){ var gx=pl.x+i*st/max*pl.w; o+=ln(gx,pl.y,gx,base,'#d9d9d9'); }
    if(S.gridMajorH) for(j=0;j<=n;j++){ var gy=pl.y+j*gh; o+=ln(pl.x,gy,pl.x+pl.w,gy,'#d9d9d9'); }
    d.series.forEach(function(s,si){
      s.vals.forEach(function(v,j){
        var y=pl.y+j*gh+by+si*bh, w=xv(v);
        o+='<rect x="'+pl.x+'" y="'+y+'" width="'+w+'" height="'+Math.max(1,bh-1)+'" fill="'+COL[si%COL.length]+'"/>';
        if(S.dataLabels){
          var p=S.dataLabels, inside=(p==='insideEnd'||p==='center');
          o+=tx(inside?pl.x+w-3:pl.x+w+3,y+bh/2+4,nm(v),inside?'end':'start',inside?'#fff':'#333');
        }
      });
    });
    if(S.axesV){ o+=ln(pl.x,pl.y,pl.x,base); d.cats.forEach(function(c,j){ o+=tx(pl.x-4,pl.y+(j+.5)*gh+4,cut(c,8),'end'); }); }
    if(S.axesH){ o+=ln(pl.x,base,pl.x+pl.w,base); for(i=0;i<=tk;i++) o+=tx(pl.x+i*st/max*pl.w,base+14,nm(i*st)); }
  }

  if(lg){
    var x=0, g='<g transform="translate('+lg.x+','+lg.y+')">';
    items.forEach(function(it,k){
      var tx0=lg.h?x:0, ty0=lg.h?0:k*18;
      g+='<rect x="'+tx0+'" y="'+(ty0+1)+'" width="10" height="10" fill="'+it.c+'"/>'+tx(tx0+14,ty0+11,it.n,'start');
      x+=it.n.length*CW+22;
    });
    o+=g+'</g>';
  }
  if(S.title!==null) o+=tx(W/2,titleY,S.title,'middle','#595959',14);
  if(S.axisTitleH!==null) o+=tx(pl.x+pl.w/2,hY,S.axisTitleH,'middle','#595959');
  if(S.axisTitleV!==null) o+='<text transform="translate('+vX+','+(pl.y+pl.h/2)+') rotate(-90)" font-size="'+F+'" fill="#595959" text-anchor="middle">'+esc(S.axisTitleV)+'</text>';

  return '<svg viewBox="0 0 '+W+' '+H+'" style="width:'+W+'px;max-width:100%;height:auto;display:block;font-family:Arial,sans-serif;">'+o+'</svg>';
}

var _prev=window.chartRenderObj;
window.chartRenderObj=function(o){
  try{
    var cfg=o&&o.chart; if(!cfg) return _prev?_prev(o):'';
    var ct=String(o.chartType||cfg.type||'').toLowerCase();
    if(/pie|pareto|histogram|combo/.test(ct)) return _prev?_prev(o):'';
    var bar=/bar/.test(ct)&&!/column/.test(ct), d, sh=cfg.sheet;

    if(cfg.data) d={cats:cfg.data.categories.map(String), series:cfg.data.series.map(function(s){ return {name:String(s.name),vals:s.values.map(Number)}; })};
    else{
      var cats=chRange(sh,cfg.categories).map(String), pool=cfg.pool||{}, src=cfg.series||[];
      var names=(Array.isArray(o.series)&&o.series.length)?o.series:src.map(function(s,i){ return s.name||('Series'+(i+1)); });
      var series=[];
      names.forEach(function(nameI,i){
        var rg=pool[nameI]||(src[i]&&src[i].values); if(!rg) return;
        series.push({name:String(nameI),vals:(Array.isArray(rg)?rg:chRange(sh,rg)).map(Number)});
      });
      d={cats:cats,series:series};
    }
    if(o.switched) d=chSwap(d);

    var S=Object.assign({title:'Chart Title',legend:'right',axesH:true,axesV:true,axisTitleH:null,axisTitleV:null,
                         gridMajorH:!bar,gridMajorV:bar,dataTable:null,dataLabels:null}, cfg.state||{});
    if(o.layout && LAYOUTS[o.layout]) Object.assign(S,LAYOUTS[o.layout]);
    if(o.title!==undefined) S.title=o.title;
    if(o.legend===false) S.legend=null;
    if(o.axisTitleH) S.axisTitleH=o.axisTitleH;
    if(o.axisTitleV) S.axisTitleV=o.axisTitleV;
    if(o.dataLabels!==undefined) S.dataLabels=o.dataLabels;
    return draw(S,d,bar);
  }catch(e){ console.warn('Vẽ biểu đồ mini lỗi',e); return _prev?_prev(o):''; }
};
})();