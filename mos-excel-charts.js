/* ============================================================
   mos-excel-charts.js — popup 'excel-chart' (biểu đồ SVG + Add Chart Element)
   Nạp SAU mos-excel-popups.js và mos-excel-popups-cf.js
{ text:'Bước 5 Task8C4. Trên biểu đồ, dùng Add Chart Element để thiết lập theo yêu cầu & nhấn OK.',
  popupType:'excel-chart',
  imgResult:'images/Echartdesign_mrAxisTitle_buoc8_da.png',
  imgFinal:'images/Echartdesign_mrAxisTitle_buoc8_da.png',
  hotspot:{x:0,y:0,w:10,h:10},
  popupAnswer:{
    objName:'Chart 1',
    chart:{ type:'column', sheet:'Sales data',
            categories:'B8:B11',
            series:[ {name:'Jul',values:'I8:I11'}, {name:'Aug',values:'J8:J11'}, {name:'Sep',values:'K8:K11'} ] },
    expect:{ title:null, axisTitleV:'Soups' } } },
//Task7C4
popupAnswer:{
  objName:'Chart 1',
  chart:{ type:'pareto', sheet:'Misc', categories:'A3:A7',
          series:[ {name:'Quarter 3',values:'D3:D7'} ] },
  expect:{ title:'Complaint Status' } }
//Pie
popupAnswer:{
  chart:{ type:'pie',
          data:{ categories:['An','Bình','Châu'], series:[ {name:'Toán',values:[8,6.5,9]} ] },
          initial:{ legend:'bottom' } },
  expect:{ dataLabels:'outsideEnd', legend:null, title:'Điểm Toán' } }
============================================================ */
(function(){
  var _oldCH = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-chart'){ openExcelChartPopup(step); return; }
    return _oldCH.apply(this, arguments);
  };
})();

var CH_W = 560, CH_H = 340;
var CH_COLORS = ['#4472C4','#ED7D31','#A5A5A5','#FFC000','#5B9BD5','#70AD47','#264478','#9E480E'];
var CH_TYPES = {column:'Clustered Column', pie:'Pie', pareto:'Pareto', histogram:'Histogram'};
var CH_NAMES = {title:'Chart Title', legend:'Legend', axisH:'Axis Title ngang', axisV:'Axis Title dọc'};

/* [khóa, tên hiển thị khi báo lỗi] */
var CH_KEYS = [
  ['title','Chart Title'], ['titlePos','Chart Title / vị trí'], ['legend','Legend'],
  ['axesH','Axes / Primary Horizontal'], ['axesV','Axes / Primary Vertical'],
  ['axisTitleH','Axis Titles / Primary Horizontal'], ['axisTitleV','Axis Titles / Primary Vertical'],
  ['gridMajorH','Gridlines / Primary Major Horizontal'], ['gridMinorH','Gridlines / Primary Minor Horizontal'],
  ['gridMajorV','Gridlines / Primary Major Vertical'], ['gridMinorV','Gridlines / Primary Minor Vertical'],
  ['dataLabels','Data Labels'], ['dataTable','Data Table'], ['errorBars','Error Bars'],
  ['trendline','Trendline'], ['switched','Switch Row/Column']
];

var CH_CE = [
  {k:'axes', l:'Axes', o:[['H','Primary Horizontal'],['V','Primary Vertical']]},
  {k:'axisTitles', l:'Axis Titles', o:[['H','Primary Horizontal'],['V','Primary Vertical']]},
  {k:'title', l:'Chart Title', o:[['none','None'],['above','Above Chart'],['overlay','Centered Overlay']]},
  {k:'dataLabels', l:'Data Labels', o:[['none','None'],['center','Center'],['insideEnd','Inside End'],['insideBase','Inside Base'],['outsideEnd','Outside End'],['bestFit','Best Fit']]},
  {k:'dataTable', l:'Data Table', o:[['none','None'],['legendKeys','With Legend Keys'],['noKeys','No Legend Keys']]},
  {k:'errorBars', l:'Error Bars', o:[['none','None'],['stdError','Standard Error'],['percentage','Percentage'],['stdDev','Standard Deviation']]},
  {k:'gridlines', l:'Gridlines', o:[['MajorH','Primary Major Horizontal'],['MinorH','Primary Minor Horizontal'],['MajorV','Primary Major Vertical'],['MinorV','Primary Minor Vertical']]},
  {k:'legend', l:'Legend', o:[['none','None'],['right','Right'],['top','Top'],['left','Left'],['bottom','Bottom']]},
  {k:'trendline', l:'Trendline', o:[['none','None'],['linear','Linear'],['exponential','Exponential'],['forecast','Linear Forecast'],['movingAvg','Two Period Moving Average']]}
];

/* ---------- tiện ích ---------- */
function chEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function chNum(v){ v = Number(v); return isFinite(v) ? String(Math.round(v * 100) / 100) : ''; }
function chAvg(a){ return a.length ? a.reduce(function(s, x){ return s + x; }, 0) / a.length : 0; }
function chSd(v){ var n = v.length; if(n < 2) return 0; var m = chAvg(v); return Math.sqrt(v.reduce(function(s, x){ return s + (x - m) * (x - m); }, 0) / (n - 1)); }
function chStep(max){ var x = max / 5; if(x <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
function chColIdx(s){ var n = 0; for(var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n; }
function chColName(n){ var s = ''; while(n > 0){ var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function chLn(x1, y1, x2, y2, c, w, dash){
  return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+(w || 1)+'"'+(dash ? ' stroke-dasharray="'+dash+'"' : '')+'/>';
}
function chTx(x, y, t, o){
  o = o || {};
  return '<text x="'+x+'" y="'+y+'" font-size="'+(o.s || 11)+'" fill="'+(o.c || '#444')+'" text-anchor="'+(o.a || 'middle')+'"'+(o.b ? ' font-weight="bold"' : '')+'>'+chEsc(t)+'</text>';
}

/* đọc giá trị của một vùng (1 cột hoặc 1 dòng) từ workbook */
function chRange(sheet, rg){
  var m = /^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i.exec(String(rg).trim()); if(!m) return [];
  var c1 = chColIdx(m[1].toUpperCase()), r1 = +m[2], c2 = m[3] ? chColIdx(m[3].toUpperCase()) : c1, r2 = m[4] ? +m[4] : r1, out = [];
  for(var r = r1; r <= r2; r++) for(var c = c1; c <= c2; c++){
    var x = null; try{ x = XLWB.getCell(sheet, chColName(c) + r); }catch(e){}
    out.push(x ? x.value : '');
  }
  return out;
}
function chBase(cfg){
  if(cfg.data){
    return { cats: cfg.data.categories.map(String),
             series: cfg.data.series.map(function(s){ return { name:String(s.name), vals:s.values.map(Number) }; }) };
  }
  var sh = cfg.sheet;
  return { cats: chRange(sh, cfg.categories).map(String),
           series: (cfg.series || []).map(function(s){
             var nm = s.nameCell ? String((XLWB.getCell(sh, s.nameCell) || {}).value) : String(s.name || '');
             var v = Array.isArray(s.values) ? s.values : chRange(sh, s.values);
             return { name:nm, vals:v.map(Number) };
           }) };
}
function chSwap(d){
  return { cats: d.series.map(function(s){ return s.name; }),
           series: d.cats.map(function(c, i){ return { name:c, vals:d.series.map(function(s){ return s.vals[i]; }) }; }) };
}
function chData(P){
  var S = P.S, t = P.type, d = P.base;
  if(S.switched && (t === 'column' || t === 'pie')) d = chSwap(d);
  if(t === 'pie') return { cats:d.cats, series:[ d.series[0] || {name:'', vals:[]} ] };
  if(t === 'pareto'){
    var s0 = d.series[0], idx = s0.vals.map(function(_, i){ return i; }).sort(function(a, b){ return s0.vals[b] - s0.vals[a]; });
    var vals = idx.map(function(i){ return s0.vals[i]; }), tot = vals.reduce(function(a, b){ return a + b; }, 0) || 1, c = 0;
    return { cats: idx.map(function(i){ return d.cats[i]; }), series:[ {name:s0.name, vals:vals} ], cum: vals.map(function(v){ c += v; return c / tot * 100; }) };
  }
  if(t === 'histogram'){
    var v = d.series[0].vals, k = Math.max(3, Math.ceil(Math.sqrt(v.length))), mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), w = (mx - mn) / k || 1, cnt = [], i;
    for(i = 0; i < k; i++) cnt.push(0);
    v.forEach(function(x){ cnt[Math.min(k - 1, Math.floor((x - mn) / w))]++; });
    return { cats: cnt.map(function(_, i){ return '[' + chNum(mn + i * w) + ', ' + chNum(mn + (i + 1) * w) + ']'; }), series:[ {name:'Frequency', vals:cnt} ] };
  }
  return d;
}

/* đường xu hướng: trả về các điểm [chỉ số cột, giá trị] */
function chTrend(vals, kind){
  var n = vals.length, out = [], j;
  if(kind === 'movingAvg'){ for(j = 1; j < n; j++) out.push([j, (vals[j] + vals[j - 1]) / 2]); return out; }
  var pos = vals.every(function(v){ return v > 0; }), exp = (kind === 'exponential' && pos);
  var xs = vals.map(function(_, i){ return i; }), ys = exp ? vals.map(Math.log) : vals;
  var mx = chAvg(xs), my = chAvg(ys), sxy = 0, sxx = 0;
  xs.forEach(function(x, i){ sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); });
  var b = sxx ? sxy / sxx : 0, a = my - b * mx;
  var f = function(x){ var y = a + b * x; return exp ? Math.exp(y) : y; };
  var end = (kind === 'forecast') ? n - 0.5 : n - 1;
  for(var t = 0; t <= 12; t++){ var x = end * t / 12; out.push([x, f(x)]); }
  return out;
}

/* ---------- vẽ biểu đồ ---------- */
function chSvg(S, d, type){
  var W = CH_W, H = CH_H, m = d.series.length, n = d.cats.length, isPie = (type === 'pie'), o = '';
  var items = [];
  if(isPie) d.cats.forEach(function(c, i){ items.push({n:String(c), c:CH_COLORS[i % CH_COLORS.length], s:'box'}); });
  else {
    d.series.forEach(function(s, i){ items.push({n:s.name, c:CH_COLORS[i % CH_COLORS.length], s:'box'}); });
    if(type === 'pareto') items.push({n:'Cumulative %', c:'#ED7D31', s:'line'});
  }
  var legW = 0, hW = 0;
  items.forEach(function(it){ legW = Math.max(legW, it.n.length * 6.3 + 26); hW += it.n.length * 6.3 + 26; });
  legW = Math.ceil(legW); hW = Math.ceil(hW);

  /* chia khung: trên, dưới, trái, phải */
  var xl = 8, xr = W - 8, yt = 8, yb = H - 8, lg = null, titleY = 0, hTitleY = 0, vTitleX = 0, rowH = 18;
  var showTable = (!isPie && type === 'column' && S.dataTable);
  if(S.title !== null && S.titlePos === 'above'){ titleY = yt + 18; yt += 30; }
  if(S.legend && items.length){
    if(S.legend === 'top'){ lg = {x:Math.max(8, (W - hW) / 2), y:yt, h:true}; yt += 24; }
    else if(S.legend === 'bottom'){ lg = {x:Math.max(8, (W - hW) / 2), y:yb - 14, h:true}; yb -= 24; }
    else if(S.legend === 'left'){ lg = {x:xl, y:0, h:false}; xl += legW + 8; }
    else { lg = {x:xr - legW, y:0, h:false}; xr -= legW + 8; }
  }
  if(!isPie){
    if(S.axisTitleH !== null){ hTitleY = yb - 4; yb -= 20; }
    if(showTable) yb -= rowH * (m + 1); else if(S.axesH) yb -= 22;
    if(S.axisTitleV !== null){ vTitleX = xl + 10; xl += 20; }
    if(S.axesV || showTable) xl += 36;
    if(type === 'pareto' && S.axesV) xr -= 36;
  }
  var plot = {x:xl, y:yt, w:Math.max(60, xr - xl), h:Math.max(60, yb - yt)};
  if(lg && !lg.h) lg.y = plot.y + plot.h / 2 - items.length * 9;

  o += '<rect x="0.5" y="0.5" width="'+(W - 1)+'" height="'+(H - 1)+'" fill="#fff" stroke="#d9d9d9"/>';

  if(isPie){
    var vals = d.series[0].vals.map(function(v){ return Math.max(0, v); }), tot = vals.reduce(function(a, b){ return a + b; }, 0) || 1;
    var cx = plot.x + plot.w / 2, cy = plot.y + plot.h / 2;
    var outside = (S.dataLabels === 'outsideEnd' || S.dataLabels === 'bestFit');
    var r = Math.max(20, Math.min(plot.w, plot.h) / 2 - (outside ? 20 : 6)), a0 = -Math.PI / 2;
    vals.forEach(function(v, i){
      var fr = v / tot, a1 = a0 + fr * 2 * Math.PI, col = CH_COLORS[i % CH_COLORS.length];
      if(fr >= 0.9999) o += '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+col+'" stroke="#fff"/>';
      else if(fr > 0){
        o += '<path d="M'+cx+' '+cy+' L'+(cx + r * Math.cos(a0))+' '+(cy + r * Math.sin(a0))+' A'+r+' '+r+' 0 '+(fr > 0.5 ? 1 : 0)+' 1 '+(cx + r * Math.cos(a1))+' '+(cy + r * Math.sin(a1))+' Z" fill="'+col+'" stroke="#fff"/>';
      }
      if(S.dataLabels && fr > 0){
        var am = (a0 + a1) / 2, pos = S.dataLabels, rr, ins = true;
        if(pos === 'center') rr = r * 0.5;
        else if(pos === 'insideEnd') rr = r * 0.8;
        else if(pos === 'bestFit'){ if(fr > 0.08) rr = r * 0.65; else { rr = r + 12; ins = false; } }
        else { rr = r + 12; ins = false; }
        o += chTx(cx + rr * Math.cos(am), cy + rr * Math.sin(am) + 4, chNum(v), {c: ins ? '#fff' : '#333', b:true});
      }
      a0 = a1;
    });
  } else {
    /* thang đo */
    var maxV = 0; d.series.forEach(function(s){ s.vals.forEach(function(v){ if(v > maxV) maxV = v; }); });
    var step = chStep(maxV), max = Math.ceil(maxV / step) * step || step, ticks = Math.round(max / step), i, j;
    var gw = plot.w / n, gap = (type === 'histogram') ? 0.06 : 0.3, bw = gw * (1 - gap) / m, bx0 = gw * gap / 2;
    var yv = function(v){ return Math.min(plot.y + plot.h, Math.max(plot.y, plot.y + plot.h - Math.max(0, v) / max * plot.h)); };
    var base = plot.y + plot.h;

    /* đường lưới */
    if(S.gridMinorH) for(i = 0; i < ticks; i++){ var ym = base - (i + 0.5) * step / max * plot.h; o += chLn(plot.x, ym, plot.x + plot.w, ym, '#efefef'); }
    if(S.gridMajorH) for(i = 0; i <= ticks; i++){ var yg = base - i * step / max * plot.h; o += chLn(plot.x, yg, plot.x + plot.w, yg, '#d9d9d9'); }
    if(S.gridMinorV) for(j = 0; j < n; j++){ var xm = plot.x + (j + 0.5) * gw; o += chLn(xm, plot.y, xm, base, '#efefef'); }
    if(S.gridMajorV) for(j = 0; j <= n; j++){ var xg = plot.x + j * gw; o += chLn(xg, plot.y, xg, base, '#d9d9d9'); }

    /* cột */
    d.series.forEach(function(s, si){
      s.vals.forEach(function(v, j){
        var x = plot.x + j * gw + bx0 + si * bw, y = yv(v);
        o += '<rect x="'+x+'" y="'+y+'" width="'+Math.max(1, bw - 1)+'" height="'+Math.max(0, base - y)+'" fill="'+CH_COLORS[si % CH_COLORS.length]+'"/>';
      });
    });

    /* trục */
    if(S.axesV){
      o += chLn(plot.x, plot.y, plot.x, base, '#bbb');
      for(i = 0; i <= ticks; i++) o += chTx(plot.x - 5, base - i * step / max * plot.h + 4, chNum(i * step), {a:'end'});
      if(type === 'pareto') for(i = 0; i <= 5; i++) o += chTx(plot.x + plot.w + 5, base - i / 5 * plot.h + 4, (i * 20) + '%', {a:'start'});
    }
    if(S.axesH){
      o += chLn(plot.x, base, plot.x + plot.w, base, '#bbb');
      if(!showTable){
        var maxc = Math.max(3, Math.floor(gw / 6.2));
        d.cats.forEach(function(c, j){ c = String(c); o += chTx(plot.x + (j + 0.5) * gw, base + 15, c.length > maxc ? c.substr(0, maxc - 1) + '…' : c); });
      }
    }

    /* bảng dữ liệu */
    if(showTable){
      var t0 = base;
      o += '<rect x="'+plot.x+'" y="'+t0+'" width="'+plot.w+'" height="'+(rowH * (m + 1))+'" fill="none" stroke="#bbb"/>';
      for(i = 1; i <= m; i++) o += chLn(plot.x, t0 + rowH * i, plot.x + plot.w, t0 + rowH * i, '#bbb');
      for(j = 1; j < n; j++) o += chLn(plot.x + j * gw, t0, plot.x + j * gw, t0 + rowH * (m + 1), '#bbb');
      d.cats.forEach(function(c, j){ var cc = String(c), mc = Math.max(3, Math.floor(gw / 6.2)); o += chTx(plot.x + (j + 0.5) * gw, t0 + 13, cc.length > mc ? cc.substr(0, mc - 1) + '…' : cc); });
      d.series.forEach(function(s, si){
        var ty = t0 + rowH * (si + 1);
        o += chTx(plot.x - 4, ty + 13, s.name, {a:'end'});
        if(S.dataTable === 'legendKeys') o += '<rect x="'+(plot.x - 6 - s.name.length * 5.6 - 12)+'" y="'+(ty + 4)+'" width="8" height="8" fill="'+CH_COLORS[si % CH_COLORS.length]+'"/>';
        s.vals.forEach(function(v, j){ o += chTx(plot.x + (j + 0.5) * gw, ty + 13, chNum(v)); });
      });
    }

    /* Error Bars */
    if(S.errorBars && type === 'column'){
      d.series.forEach(function(s, si){
        var sd = chSd(s.vals), se = sd / Math.sqrt(s.vals.length || 1);
        s.vals.forEach(function(v, j){
          var e = S.errorBars === 'stdError' ? se : S.errorBars === 'stdDev' ? sd : Math.abs(v) * 0.05;
          var cx = plot.x + j * gw + bx0 + si * bw + bw / 2, y1 = yv(v + e), y2 = yv(v - e);
          o += chLn(cx, y1, cx, y2, '#333') + chLn(cx - 4, y1, cx + 4, y1, '#333') + chLn(cx - 4, y2, cx + 4, y2, '#333');
        });
      });
    }

    /* Trendline (áp dụng cho series đầu tiên) */
    if(S.trendline && type === 'column' && d.series[0]){
      var pts = chTrend(d.series[0].vals, S.trendline).map(function(p){ return (plot.x + (p[0] + 0.5) * gw) + ',' + yv(p[1]); }).join(' ');
      o += '<polyline points="'+pts+'" fill="none" stroke="#333" stroke-width="1.5" stroke-dasharray="5,3"/>';
    }

    /* Data Labels */
    if(S.dataLabels){
      d.series.forEach(function(s, si){
        s.vals.forEach(function(v, j){
          var x = plot.x + j * gw + bx0 + si * bw + bw / 2, y0 = yv(v), pos = S.dataLabels, ty, col = '#333';
          if(pos === 'outsideEnd' || pos === 'bestFit') ty = y0 - 4;
          else if(pos === 'insideEnd'){ ty = y0 + 12; col = '#fff'; }
          else if(pos === 'center'){ ty = (y0 + base) / 2 + 4; col = '#fff'; }
          else { ty = base - 4; col = '#fff'; }
          o += chTx(x, ty, chNum(v), {c:col, s:10});
        });
      });
    }

    /* đường % tích lũy của Pareto */
    if(type === 'pareto' && d.cum){
      var pp = d.cum.map(function(c, j){ return (plot.x + (j + 0.5) * gw) + ',' + (base - c / 100 * plot.h); });
      o += '<polyline points="'+pp.join(' ')+'" fill="none" stroke="#ED7D31" stroke-width="2"/>';
      pp.forEach(function(p){ var q = p.split(','); o += '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="3" fill="#ED7D31"/>'; });
    }
  }

  /* Legend (kéo được) */
  if(lg){
    var x = 0, g = '<g data-el="legend" style="cursor:move" transform="translate('+(lg.x + S.off.legend.x)+','+(lg.y + S.off.legend.y)+')">';
    items.forEach(function(it, i){
      var tx = lg.h ? x : 0, ty = lg.h ? 0 : i * 18;
      g += it.s === 'line'
        ? chLn(tx, ty + 5, tx + 12, ty + 5, it.c, 2) + '<circle cx="'+(tx + 6)+'" cy="'+(ty + 5)+'" r="3" fill="'+it.c+'"/>'
        : '<rect x="'+tx+'" y="'+ty+'" width="10" height="10" fill="'+it.c+'"/>';
      g += chTx(tx + 16, ty + 9, it.n, {a:'start'});
      x += it.n.length * 6.3 + 26;
    });
    o += g + '<rect x="-4" y="-4" width="'+((lg.h ? x : legW) + 4)+'" height="'+((lg.h ? 18 : items.length * 18) + 4)+'" fill="transparent"/></g>';
  }
  /* Chart Title (kéo được, nhấp đúp để sửa) */
  if(S.title !== null){
    var ty2 = (S.titlePos === 'overlay') ? plot.y + 18 : titleY;
    o += '<g data-el="title" style="cursor:move" transform="translate('+S.off.title.x+','+S.off.title.y+')">'
       + '<text x="'+(W / 2)+'" y="'+ty2+'" font-size="16" fill="#595959" text-anchor="middle">'+chEsc(S.title)+'</text></g>';
  }
  /* Axis Titles */
  if(!isPie && S.axisTitleH !== null)
    o += '<g data-el="axisH" style="cursor:move" transform="translate('+S.off.axisH.x+','+S.off.axisH.y+')">'
       + '<text x="'+(plot.x + plot.w / 2)+'" y="'+hTitleY+'" font-size="12" fill="#595959" text-anchor="middle">'+chEsc(S.axisTitleH)+'</text></g>';
  if(!isPie && S.axisTitleV !== null)
    o += '<g data-el="axisV" style="cursor:move" transform="translate('+S.off.axisV.x+','+S.off.axisV.y+')">'
       + '<text transform="translate('+vTitleX+','+(plot.y + plot.h / 2)+') rotate(-90)" font-size="12" fill="#595959" text-anchor="middle">'+chEsc(S.axisTitleV)+'</text></g>';

  return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block;user-select:none;">' + o + '</svg>';
}

/* ---------- trạng thái và menu ---------- */
function chDefaults(type){
  return { title:'Chart Title', titlePos:'above', legend:(type === 'pareto' ? 'bottom' : type === 'histogram' ? null : 'right'),
           axesH:true, axesV:true, axisTitleH:null, axisTitleV:null,
           gridMajorH:true, gridMinorH:false, gridMajorV:false, gridMinorV:false,
           dataLabels:null, dataTable:null, errorBars:null, trendline:null, switched:false };
}
function chGroup(k){
  if(k === 'titlePos') return 'title';
  if(/^axes/.test(k)) return 'axes';
  if(/^axisTitle/.test(k)) return 'axisTitles';
  if(/^grid/.test(k)) return 'gridlines';
  return k;
}
function chEnabled(type, g){
  if(type === 'pie') return ['title','dataLabels','legend'].indexOf(g) >= 0;
  if(type === 'pareto' || type === 'histogram') return ['axes','axisTitles','title','dataLabels','gridlines','legend'].indexOf(g) >= 0;
  return true;
}
function chApplies(type, k){
  var g = chGroup(k);
  if(g === 'switched') return type === 'column' || type === 'pie';
  return chEnabled(type, g);
}
function chOn(S, k, o){
  if(k === 'axes') return !!S['axes' + o];
  if(k === 'axisTitles') return S['axisTitle' + o] !== null;
  if(k === 'title') return o === 'none' ? S.title === null : (S.title !== null && S.titlePos === o);
  if(k === 'gridlines') return !!S['grid' + o];
  return (S[k] === null ? 'none' : S[k]) === o;
}
function chOpts(type, it){
  return it.o.filter(function(x){
    if(it.k !== 'dataLabels') return true;
    if(type === 'pie') return x[0] !== 'insideBase';
    return x[0] !== 'bestFit';
  });
}

function chMenuHtml(){
  var P = window._ppCh, S = P.S;
  return CH_CE.map(function(it){
    var en = chEnabled(P.type, it.k);
    var subs = chOpts(P.type, it).map(function(x){
      return '<div class="ch-opt" onclick="event.stopPropagation();pp_chApply(\''+it.k+'\',\''+x[0]+'\')">'
           + '<span style="display:inline-block;width:16px;">'+(chOn(S, it.k, x[0]) ? '✓' : '')+'</span>'+x[1]+'</div>';
    }).join('');
    return '<div class="ch-mi'+(en ? '' : ' ch-off')+'">'+it.l+'<span style="float:right;">▶</span>'
         + (en ? '<div class="ch-sub">'+subs+'</div>' : '') + '</div>';
  }).join('');
}

function openExcelChartPopup(step){
  var box = _createPopupShell('Chart Design');
  var ans = step.popupAnswer || {}, cfg = ans.chart || {}, type = cfg.type || 'column';
  var INIT = Object.assign(chDefaults(type), cfg.initial || {});
  var S = Object.assign({}, INIT, { off:{ title:{x:0,y:0}, legend:{x:0,y:0}, axisH:{x:0,y:0}, axisV:{x:0,y:0} } });
  var base = {cats:[], series:[]};
  try{ base = chBase(cfg); }catch(e){ console.warn('Dữ liệu biểu đồ lỗi', e); }
  window._ppCh = { ans:ans, cfg:cfg, type:type, S:S, INIT:INIT, base:base };

  if(!document.getElementById('chCss')){
    var st = document.createElement('style'); st.id = 'chCss';
    st.textContent = '.ch-mi{position:relative;padding:6px 14px;font-size:14px;cursor:pointer;white-space:nowrap}'
      + '.ch-mi:hover{background:#e8f1fb}.ch-off{color:#aaa;cursor:default}.ch-off:hover{background:#fff}'
      + '.ch-sub{display:none;position:absolute;left:100%;top:0;background:#fff;border:1px solid #999;box-shadow:2px 2px 6px rgba(0,0,0,.3);min-width:230px;z-index:60}'
      + '.ch-mi:hover>.ch-sub{display:block}.ch-opt{padding:6px 12px;font-size:14px;cursor:pointer}.ch-opt:hover{background:#e8f1fb}';
    document.head.appendChild(st);
  }

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:620px;max-width:96%;gap:8px;padding:10px 12px;';
  body.innerHTML =
    '<div style="display:flex;gap:8px;align-items:center;position:relative;">'
   +  '<button class="pp-btn" onclick="pp_chMenu(event)" style="font-size:14px;">➕ Add Chart Element ▾</button>'
   +  '<button class="pp-btn" id="pp_ch_sw" onclick="pp_chSwitch()" style="font-size:14px;"'+(chApplies(type,'switched') ? '' : ' disabled')+'>⇄ Switch Row/Column</button>'
   +  '<span style="font-size:13px;color:#64748b;margin-left:auto;">'+CH_TYPES[type]+'</span>'
   +  '<div id="pp_ch_menu" style="display:none;position:absolute;left:0;top:34px;background:#fff;border:1px solid #999;box-shadow:2px 2px 6px rgba(0,0,0,.3);min-width:200px;z-index:50;"></div>'
   +'</div>'
   +'<div style="font-size:12px;color:#64748b;">Kéo để di chuyển Chart Title, Legend, Axis Title. Nhấp đúp để sửa chữ.</div>'
   +'<div id="pp_ch_wrap" style="position:relative;"></div>'
   +'<div class="pp-error" id="pp_err_ch"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="pp_chOk()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';

  var wrap = document.getElementById('pp_ch_wrap');
  wrap.addEventListener('mousedown', pp_chDown);
  wrap.addEventListener('dblclick', pp_chEdit);
  body.addEventListener('click', function(e){ if(!e.target.closest || !e.target.closest('#pp_ch_menu')) document.getElementById('pp_ch_menu').style.display = 'none'; });
  pp_chRedraw();
}

function pp_chRedraw(){
  var P = window._ppCh, w = document.getElementById('pp_ch_wrap'); if(!w) return;
  var held = w.querySelector('input'); if(held) return;          /* đang sửa chữ thì chưa vẽ lại */
  w.innerHTML = chSvg(P.S, chData(P), P.type);
}
function pp_chMenu(e){
  e.stopPropagation();
  var m = document.getElementById('pp_ch_menu');
  if(m.style.display === 'block'){ m.style.display = 'none'; return; }
  m.innerHTML = chMenuHtml(); m.style.display = 'block';
}
function pp_chSwitch(){ var S = window._ppCh.S; S.switched = !S.switched; pp_chRedraw(); }

function pp_chApply(k, o){
  var S = window._ppCh.S;
  if(k === 'axes') S['axes' + o] = !S['axes' + o];
  else if(k === 'axisTitles') S['axisTitle' + o] = (S['axisTitle' + o] === null) ? 'Axis Title' : null;
  else if(k === 'title'){ if(o === 'none') S.title = null; else { if(S.title === null) S.title = 'Chart Title'; S.titlePos = o; } S.off.title = {x:0, y:0}; }
  else if(k === 'gridlines') S['grid' + o] = !S['grid' + o];
  else if(k === 'legend'){ S.legend = (o === 'none') ? null : o; S.off.legend = {x:0, y:0}; }
  else S[k] = (o === 'none') ? null : o;
  document.getElementById('pp_ch_menu').style.display = 'none';
  pp_chRedraw();
}

/* kéo di chuyển */
function pp_chDown(e){
  var g = e.target.closest ? e.target.closest('[data-el]') : null; if(!g) return;
  var P = window._ppCh, k = g.getAttribute('data-el'), wrap = document.getElementById('pp_ch_wrap');
  function pt(ev){
    var svg = wrap.querySelector('svg'), p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  var st = pt(e), o0 = {x:P.S.off[k].x, y:P.S.off[k].y};
  e.preventDefault();
  function mv(ev){ var p = pt(ev); P.S.off[k] = {x:o0.x + p.x - st.x, y:o0.y + p.y - st.y}; pp_chRedraw(); }
  function up(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); }
  document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
}

/* nhấp đúp để sửa chữ */
function pp_chEdit(e){
  var g = e.target.closest ? e.target.closest('[data-el]') : null; if(!g) return;
  var k = g.getAttribute('data-el'); if(k === 'legend') return;
  var P = window._ppCh, S = P.S, wrap = document.getElementById('pp_ch_wrap');
  var cur = (k === 'title') ? S.title : (k === 'axisH') ? S.axisTitleH : S.axisTitleV;
  var r = g.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  var inp = document.createElement('input'), done = false;
  inp.value = cur;
  inp.style.cssText = 'position:absolute;left:'+(r.left - wr.left - 6)+'px;top:'+(r.top - wr.top - 4)+'px;min-width:'+Math.max(120, r.width + 24)+'px;font-size:14px;padding:2px 6px;border:2px solid #217346;z-index:6;box-sizing:border-box;';
  wrap.appendChild(inp); inp.focus(); inp.select();
  function finish(save){
    if(done) return; done = true;
    var v = inp.value.trim(); inp.remove();
    if(save && v !== ''){ if(k === 'title') S.title = v; else if(k === 'axisH') S.axisTitleH = v; else S.axisTitleV = v; }
    pp_chRedraw();
  }
  inp.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') finish(true); else if(ev.key === 'Escape') finish(false); });
  inp.addEventListener('blur', function(){ finish(true); });
}

/* ---------- chấm điểm ---------- */
function pp_chOk(){
  _hidePopupError('pp_err_ch');
  var P = window._ppCh, a = P.ans, ex = a.expect || {}, S = P.S, I = P.INIT, errors = [];
  function free(k){ return a.allowExtra === true || (a.allow && a.allow.indexOf(k) >= 0); }
  function none(v){ return v === null || v === undefined; }
  function same(x, y){
    if(none(x) || none(y)) return none(x) && none(y);
    if(typeof x === 'boolean' || typeof y === 'boolean') return x === y;
    return String(x).trim().toLowerCase() === String(y).trim().toLowerCase();
  }
  function show(v){ return none(v) ? '(không có)' : v === true ? 'bật' : v === false ? 'tắt' : String(v); }

  CH_KEYS.forEach(function(it){
    var k = it[0]; if(!chApplies(P.type, k)) return;
    if(k === 'titlePos' && S.title === null) return;                 /* không có tiêu đề thì bỏ qua vị trí */
    if(ex[k] !== undefined){ if(!same(S[k], ex[k])) errors.push(it[1] + ' → ' + show(ex[k])); }
    else if(!free(k) && !same(S[k], I[k])) errors.push(it[1] + ' → giữ nguyên (' + show(I[k]) + ')');
  });
  (ex.moved || []).forEach(function(k){
    var o = S.off[k]; if(!o || Math.abs(o.x) + Math.abs(o.y) < 12) errors.push('Kéo di chuyển: ' + (CH_NAMES[k] || k));
  });
  if(errors.length){ _showPopupError('pp_err_ch', '❌ Chưa đúng! ' + errors.join(' | ')); return; }

  /* ghi kết quả vào đối tượng biểu đồ của lưới (nếu có) */
  try{
    if(a.objName && P.cfg.sheet && XLWB.setObject){
      var d = chData(P);
      XLWB.setObject(P.cfg.sheet, a.objName, { title:S.title, legend:S.legend !== null, axisTitleH:S.axisTitleH, axisTitleV:S.axisTitleV,
                                               series:d.series.map(function(s){ return s.name; }) });
    }
  }catch(e){ console.warn('setObject lỗi', e); }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   COMBO + hiển thị biểu đồ thật trong lưới (dán cuối mos-excel-charts.js)
============================================================ */
CH_TYPES.combo = 'Combo';

/* giữ thêm kind / axis / fmt của từng series */
var _chBaseOld = chBase;
chBase = function(cfg){
  var b = _chBaseOld(cfg), src = (cfg.data ? cfg.data.series : cfg.series) || [];
  b.series.forEach(function(s, i){ var x = src[i] || {}; s.kind = x.kind || 'column'; s.axis = x.axis || 'primary'; s.fmt = x.fmt || ''; });
  return b;
};
var _chEnabledOld = chEnabled;
chEnabled = function(type, g){
  if(type === 'combo') return ['axes','axisTitles','title','dataLabels','gridlines','legend'].indexOf(g) >= 0;
  return _chEnabledOld(type, g);
};
var _chSvgOld = chSvg;
chSvg = function(S, d, type){ return type === 'combo' ? chSvgCombo(S, d) : _chSvgOld(S, d, type); };

function chSvgCombo(S, d){
  var W = CH_W, H = CH_H, n = d.cats.length, o = '', i, j;
  var items = d.series.map(function(s, k){ return {n:s.name, c:CH_COLORS[k % CH_COLORS.length], ln:s.kind === 'line'}; });
  var legW = 0, hW = 0;
  items.forEach(function(it){ legW = Math.max(legW, it.n.length * 6.3 + 26); hW += it.n.length * 6.3 + 26; });
  legW = Math.ceil(legW); hW = Math.ceil(hW);
  var isSec = function(s){ return s.kind === 'line' && s.axis === 'secondary'; };
  var sec = d.series.some(isSec);
  var fv = function(s, v){ return s.fmt === 'pct' ? chNum(v * 100) + '%' : chNum(v); };

  var xl = 8, xr = W - 8, yt = 8, yb = H - 8, lg = null, titleY = 0, hTitleY = 0, vTitleX = 0;
  if(S.title !== null && S.titlePos === 'above'){ titleY = yt + 18; yt += 30; }
  if(S.legend){
    if(S.legend === 'top'){ lg = {x:Math.max(8, (W - hW) / 2), y:yt, h:true}; yt += 24; }
    else if(S.legend === 'bottom'){ lg = {x:Math.max(8, (W - hW) / 2), y:yb - 14, h:true}; yb -= 24; }
    else if(S.legend === 'left'){ lg = {x:xl, y:0, h:false}; xl += legW + 8; }
    else { lg = {x:xr - legW, y:0, h:false}; xr -= legW + 8; }
  }
  if(S.axisTitleH !== null){ hTitleY = yb - 4; yb -= 20; }
  if(S.axesH) yb -= 22;
  if(S.axisTitleV !== null){ vTitleX = xl + 10; xl += 20; }
  if(S.axesV){ xl += 36; if(sec) xr -= 40; }
  var plot = {x:xl, y:yt, w:Math.max(60, xr - xl), h:Math.max(60, yb - yt)}, base = plot.y + plot.h;
  if(lg && !lg.h) lg.y = plot.y + plot.h / 2 - items.length * 9;

  var m1 = 0, m2 = 0, f2 = '';
  d.series.forEach(function(s){
    s.vals.forEach(function(v){ if(isSec(s)){ if(v > m2) m2 = v; } else if(v > m1) m1 = v; });
    if(isSec(s) && !f2) f2 = s.fmt;
  });
  var st1 = chStep(m1), mx1 = Math.ceil(m1 / st1) * st1 || st1, tk1 = Math.round(mx1 / st1);
  var st2 = chStep(m2), mx2 = Math.ceil(m2 / st2) * st2 || st2, tk2 = Math.round(mx2 / st2);
  var y1 = function(v){ return base - Math.max(0, v) / mx1 * plot.h; };
  var y2 = function(v){ return base - Math.max(0, v) / mx2 * plot.h; };
  var gw = plot.w / n, ncol = Math.max(1, d.series.filter(function(s){ return s.kind !== 'line'; }).length), bw = gw * 0.7 / ncol, bx0 = gw * 0.15;

  o += '<rect x="0.5" y="0.5" width="'+(W - 1)+'" height="'+(H - 1)+'" fill="#fff" stroke="#d9d9d9"/>';
  if(S.gridMinorH) for(i = 0; i < tk1; i++){ var ym = base - (i + 0.5) * st1 / mx1 * plot.h; o += chLn(plot.x, ym, plot.x + plot.w, ym, '#efefef'); }
  if(S.gridMajorH) for(i = 0; i <= tk1; i++){ var yg = base - i * st1 / mx1 * plot.h; o += chLn(plot.x, yg, plot.x + plot.w, yg, '#d9d9d9'); }
  if(S.gridMinorV) for(j = 0; j < n; j++){ var xm = plot.x + (j + 0.5) * gw; o += chLn(xm, plot.y, xm, base, '#efefef'); }
  if(S.gridMajorV) for(j = 0; j <= n; j++){ var xg = plot.x + j * gw; o += chLn(xg, plot.y, xg, base, '#d9d9d9'); }

  var ci = 0;
  d.series.forEach(function(s, si){
    if(s.kind === 'line') return;
    s.vals.forEach(function(v, j){
      var x = plot.x + j * gw + bx0 + ci * bw, y = y1(v);
      o += '<rect x="'+x+'" y="'+y+'" width="'+Math.max(1, bw - 1)+'" height="'+Math.max(0, base - y)+'" fill="'+CH_COLORS[si % CH_COLORS.length]+'"/>';
    });
    ci++;
  });
  d.series.forEach(function(s, si){
    if(s.kind !== 'line') return;
    var col = CH_COLORS[si % CH_COLORS.length], yy = isSec(s) ? y2 : y1;
    var pts = s.vals.map(function(v, j){ return [plot.x + (j + 0.5) * gw, yy(v)]; });
    o += '<polyline points="'+pts.map(function(p){ return p[0] + ',' + p[1]; }).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="2"/>';
    pts.forEach(function(p){ o += '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" fill="'+col+'"/>'; });
  });

  if(S.axesV){
    o += chLn(plot.x, plot.y, plot.x, base, '#bbb');
    for(i = 0; i <= tk1; i++) o += chTx(plot.x - 5, base - i * st1 / mx1 * plot.h + 4, chNum(i * st1), {a:'end'});
    if(sec){
      o += chLn(plot.x + plot.w, plot.y, plot.x + plot.w, base, '#bbb');
      for(i = 0; i <= tk2; i++) o += chTx(plot.x + plot.w + 5, base - i * st2 / mx2 * plot.h + 4, f2 === 'pct' ? chNum(i * st2 * 100) + '%' : chNum(i * st2), {a:'start'});
    }
  }
  if(S.axesH){
    o += chLn(plot.x, base, plot.x + plot.w, base, '#bbb');
    var maxc = Math.max(3, Math.floor(gw / 6.2));
    d.cats.forEach(function(c, j){ c = String(c); o += chTx(plot.x + (j + 0.5) * gw, base + 15, c.length > maxc ? c.substr(0, maxc - 1) + '…' : c); });
  }
  if(S.dataLabels){
    var cj = 0;
    d.series.forEach(function(s){
      if(s.kind === 'line'){ var yy = isSec(s) ? y2 : y1; s.vals.forEach(function(v, j){ o += chTx(plot.x + (j + 0.5) * gw, yy(v) - 7, fv(s, v), {s:10}); }); return; }
      s.vals.forEach(function(v, j){
        var x = plot.x + j * gw + bx0 + cj * bw + bw / 2, y0 = y1(v), p = S.dataLabels, ty, col = '#333';
        if(p === 'outsideEnd' || p === 'bestFit') ty = y0 - 4;
        else if(p === 'insideEnd'){ ty = y0 + 12; col = '#fff'; }
        else if(p === 'center'){ ty = (y0 + base) / 2 + 4; col = '#fff'; }
        else { ty = base - 4; col = '#fff'; }
        o += chTx(x, ty, fv(s, v), {c:col, s:10});
      });
      cj++;
    });
  }

  if(lg){
    var x = 0, g = '<g data-el="legend" style="cursor:move" transform="translate('+(lg.x + S.off.legend.x)+','+(lg.y + S.off.legend.y)+')">';
    items.forEach(function(it, k){
      var tx = lg.h ? x : 0, ty = lg.h ? 0 : k * 18;
      g += it.ln ? chLn(tx, ty + 5, tx + 12, ty + 5, it.c, 2) + '<circle cx="'+(tx + 6)+'" cy="'+(ty + 5)+'" r="3" fill="'+it.c+'"/>'
                 : '<rect x="'+tx+'" y="'+ty+'" width="10" height="10" fill="'+it.c+'"/>';
      g += chTx(tx + 16, ty + 9, it.n, {a:'start'});
      x += it.n.length * 6.3 + 26;
    });
    o += g + '<rect x="-4" y="-4" width="'+((lg.h ? x : legW) + 4)+'" height="'+((lg.h ? 18 : items.length * 18) + 4)+'" fill="transparent"/></g>';
  }
  if(S.title !== null){
    var ty2 = (S.titlePos === 'overlay') ? plot.y + 18 : titleY;
    o += '<g data-el="title" style="cursor:move" transform="translate('+S.off.title.x+','+S.off.title.y+')">'
       + '<text x="'+(W / 2)+'" y="'+ty2+'" font-size="16" fill="#595959" text-anchor="middle">'+chEsc(S.title)+'</text></g>';
  }
  if(S.axisTitleH !== null)
    o += '<g data-el="axisH" style="cursor:move" transform="translate('+S.off.axisH.x+','+S.off.axisH.y+')"><text x="'+(plot.x + plot.w / 2)+'" y="'+hTitleY+'" font-size="12" fill="#595959" text-anchor="middle">'+chEsc(S.axisTitleH)+'</text></g>';
  if(S.axisTitleV !== null)
    o += '<g data-el="axisV" style="cursor:move" transform="translate('+S.off.axisV.x+','+S.off.axisV.y+')"><text transform="translate('+vTitleX+','+(plot.y + plot.h / 2)+') rotate(-90)" font-size="12" fill="#595959" text-anchor="middle">'+chEsc(S.axisTitleV)+'</text></g>';
  return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block;user-select:none;">' + o + '</svg>';
}

/* Lưới gọi hàm này để vẽ đối tượng biểu đồ có khối chart:{...} */
window.chartRenderObj = function(o){
  try{
    var cfg = o.chart; if(!cfg) return '';
    var type = cfg.type || 'column';
    if(Array.isArray(o.series) && cfg.series && o.series.every(function(x){ return typeof x === 'string'; })){
      cfg = Object.assign({}, cfg, { series: cfg.series.map(function(s, i){ return Object.assign({}, s, { name: o.series[i] || s.name }); }) });
    }
    var S = Object.assign(chDefaults(type), cfg.state || {}, { off:{ title:{x:0,y:0}, legend:{x:0,y:0}, axisH:{x:0,y:0}, axisV:{x:0,y:0} } });
    if(o.title !== undefined) S.title = o.title;
    if(o.legend === false) S.legend = null;
    if(o.axisTitleH) S.axisTitleH = o.axisTitleH;
    if(o.axisTitleV) S.axisTitleV = o.axisTitleV;
    return chSvg(S, chData({S:S, type:type, base:chBase(cfg)}), type);
  }catch(e){ console.warn('Vẽ biểu đồ lỗi', e); return ''; }
};