/* ============================================================
   mos-ppt-workbook.js — Lõi "Presentation" mô phỏng PowerPoint
   - Thay cho mos-excel-workbook.js, GIỮ TÊN window.XLWB để mos-excel-bridge.js
     và các popup (mos-excel-popups*.js) dùng lại không cần sửa.
   - Vùng 2 gồm 2 ô:  #pptThumbs (ô nhỏ, trái)  = ngăn hình thu nhỏ các Slide
                      #xlHost    (ô lớn, phải)  = khung chỉnh sửa Slide đang chọn
     Dòng "Name box" của Excel được gộp vào thanh nhỏ trên cùng của ô lớn
     (hiện tên đối tượng đang chọn).
   Khai báo dữ liệu (giống Excel, dùng khóa "sheets" cho danh sách Slide):
     popupAnswer:{ sheets:[ {name:'Slide 1', layout:'Title Slide',
                    objects:[ {name:'Title 1', type:'text', x:120,y:150,w:720,h:130,
                               text:'...', style:{size:44,bold:true,align:'center'}} ] } ] }
   Khai báo NHANH theo Layout (không cần objects — tự sinh khung đúng Layout chuẩn PowerPoint):
     {name:'Slide 4', layout:'Two Content', title:'Plans', texts:['trái','phải']}      <- texts: mảng (theo thứ tự khung, không tính Title)
     {name:'Slide 5', layout:'Comparison',  title:'..', texts:{'Text Placeholder 2':'A','Content Placeholder 3':'..'}}  <- hoặc object theo tên khung
   8 Layout: Title Slide, Title and Content, Section Header, Two Content, Comparison, Title Only, Blank, Content with Caption
   Không khai báo sheets -> dùng 8 Slide mặc định (window.XL_DEFAULT_DATA = PPTWB.defaultData()).
   Hệ tọa độ đối tượng: khung Slide 960 x 540.
   Kiểu đối tượng: text | shape (shape:'rect'|'ellipse'|'roundRect'|'triangle') | picture | table | chart
   xlSelect:  {sheet:'Slide 2', range:'2'}          -> chọn Slide 2 ở ngăn thu nhỏ
              {sheet:'Slide 2', obj:'Title 1'}      -> chọn đối tượng trong Slide
   xlVerify:  {sheet:'Slide 2', layout:'Two Content'}
              {sheet:'Slide 1', cell:'Title 1', value:'Welcome', bold:true, size:44}
              {sheet:'Slide 1', obj:{name:'Picture 3', type:'picture'}}  | {sheet:'Slide 1', objAbsent:'Picture 3'}
              {slideOrder:['Slide 1','Slide 3','Slide 2']} | {slideAbsent:'Slide 4'} | {slideCount:3} | {theme:'Facet'}
              {sheet:'Slide 2', transition:'Fade'} | {sheet:'Slide 2', hidden:true} | {sheet:'Slide 2', notes:'text'}
   ============================================================ */
(function(){
function makeSel(slides){
  var o = {focus:'slide', objs:[], slides:slides};
  Object.defineProperty(o,'obj',{enumerable:true, get:function(){ return this.objs.length ? this.objs[this.objs.length-1] : null; }, set:function(v){ this.objs = v ? [v] : []; }});
  return o;
}
var P = {}, wb = null, sel = null, host = null, thumbs = null, opts = {}, editing = false, drag = null;
var W = 960, H = 540;

/* ---------- 8 Bố cục (Layout) chuẩn PowerPoint, đánh số 1-8 ---------- */
function ph(name,x,y,w,h,st,extra){ var o={name:name,type:'text',x:x,y:y,w:w,h:h,style:st||{}};
  o.kind = /^Title/.test(name)?'title':/^Subtitle/.test(name)?'subtitle':/^Content/.test(name)?'content':'text';
  if(extra) for(var k in extra) o[k]=extra[k]; return o; }
/* Hình vẽ bằng SVG (viewBox 100x100): dùng cho type:'shape' + shape:'heart'|'cloud'|'arrow'|'star' */
var SVGSHAPES = {
  heart:'M50 90 C10 60 2 40 2 26 C2 12 14 4 26 4 C36 4 46 10 50 20 C54 10 64 4 74 4 C86 4 98 12 98 26 C98 40 90 60 50 90 Z',
  wave:'M2 30 C22 8 38 8 50 30 C62 52 78 52 98 30 L98 72 C78 94 62 94 50 72 C38 50 22 50 2 72 Z',
  cloud:'M25 82 C6 82 0 62 14 54 C6 40 24 24 38 34 C44 18 68 18 74 34 C90 28 102 44 92 58 C102 70 94 82 78 82 Z',
  arrow:'M2 34 H58 V10 L98 50 L58 90 V66 H2 Z',
  star:'M50 3 L62 36 L97 38 L69 59 L79 94 L50 74 L21 94 L31 59 L3 38 L38 36 Z'
};
/* 4 khung mặc định của Layout tự tạo (Insert Layout) */
var DEF_PH = [
  {name:'Title 1',                 kind:'title',       x:66, y:29, w:828,h:104,style:{size:44,valign:'middle'}},
  {name:'Date Placeholder 2',      kind:'date',        x:66, y:500,w:216,h:29, style:{size:12,color:'#898989'}},
  {name:'Footer Placeholder 3',    kind:'footer',      x:318,y:500,w:324,h:29, style:{size:12,color:'#898989',align:'center'}},
  {name:'Slide Number Placeholder 4',kind:'slideNumber',x:678,y:500,w:216,h:29, style:{size:12,color:'#898989',align:'right'}}
];
var LAYOUT_ORDER = ['Title Slide','Title and Content','Section Header','Two Content','Comparison','Title Only','Blank','Content with Caption'];
var LAYOUTS = {
  /* 1 */ 'Title Slide': [
    ph('Title 1',   120, 88,720,188,{size:60,align:'center',valign:'bottom'}),
    ph('Subtitle 2',120,283,720,130,{size:24,align:'center',valign:'top'}) ],
  /* 2 */ 'Title and Content': [
    ph('Title 1',               66, 29,828,104,{size:44,valign:'middle'}),
    ph('Content Placeholder 2', 66,144,828,343,{size:28,valign:'top'},{bullets:true}) ],
  /* 3 */ 'Section Header': [
    ph('Title 1',            68,135,818,224,{size:60,valign:'bottom'}),
    ph('Text Placeholder 2', 68,362,818,118,{size:24,valign:'top',color:'#7f7f7f'}) ],
  /* 4 */ 'Two Content': [
    ph('Title 1',               66, 29,828,104,{size:44,valign:'middle'}),
    ph('Content Placeholder 2', 66,144,406,343,{size:28,valign:'top'},{bullets:true}),
    ph('Content Placeholder 3',488,144,406,343,{size:28,valign:'top'},{bullets:true}) ],
  /* 5 */ 'Comparison': [
    ph('Title 1',               66, 29,828,104,{size:44,valign:'middle'}),
    ph('Text Placeholder 2',    66,137,406, 60,{size:24,bold:true,valign:'bottom'}),
    ph('Content Placeholder 3', 66,197,406,290,{size:24,valign:'top'},{bullets:true}),
    ph('Text Placeholder 4',   488,137,406, 60,{size:24,bold:true,valign:'bottom'}),
    ph('Content Placeholder 5',488,197,406,290,{size:24,valign:'top'},{bullets:true}) ],
  /* 6 */ 'Title Only': [
    ph('Title 1',66,29,828,104,{size:44,valign:'middle'}) ],
  /* 7 */ 'Blank': [],
  /* 8 */ 'Content with Caption': [
    ph('Title 1',               66, 36,320,156,{size:32,bold:true,valign:'bottom'}),
    ph('Content Placeholder 2',421, 78,473,382,{size:32,valign:'top'},{bullets:true}),
    ph('Text Placeholder 3',    66,192,320,268,{size:16,valign:'top'}) ]
};
var THEMES = {
  'Office Theme': {bg:'#ffffff', fg:'#222222'},
  'Facet':        {bg:'#f1f8ec', fg:'#2f4f2f'},
  'Ion':          {bg:'#1f3347', fg:'#ffffff'},
  'Retrospect':   {bg:'#fdf6ec', fg:'#4a3b2a'},
  'Gallery':      {bg:'#f4eef0', fg:'#5a2a3a'}
};

/* ---------- Tiện ích ---------- */
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function clone(x){ return JSON.parse(JSON.stringify(x)); }
function cur(){ return wb.slides[wb.active]; }
function byName(n){ if(n==null) return null; n=String(n).toLowerCase(); for(var i=0;i<wb.slides.length;i++) if(wb.slides[i].name.toLowerCase()===n) return wb.slides[i]; return null; }
function slideOf(n){ return (n==null||n==='') ? cur() : byName(n); }
function objOf(s,n){ if(!s||n==null) return null; n=String(n).toLowerCase(); for(var i=0;i<s.objects.length;i++) if(s.objects[i].name.toLowerCase()===n) return s.objects[i]; return null; }
function selObj(){ return (sel.focus==='slide'&&sel.obj) ? objOf(cur(),sel.obj) : null; }
function changed(info){ if(opts.onChange) opts.onChange(info); }
function themeOf(){ return THEMES[wb.theme] || THEMES['Office Theme']; }
function numSort(a,b){ return a-b; }

function mkObj(o, i){
  o = o || {};
  o.name = o.name || ('Object '+i); o.type = o.type || 'text';
  o.x = +o.x||0; o.y = +o.y||0; o.w = (o.w==null?200:+o.w); o.h = (o.h==null?80:+o.h);
  o.style = o.style || {}; if(o.text==null) o.text = '';
  return o;
}
function isTitle(o){ return o.name.indexOf('Title ')===0; }
function mkSlide(s, i){
  s = s || {};
  s.name = s.name || ('Slide '+(i+1));
  s.layout = LAYOUTS[s.layout] ? s.layout : 'Title and Content';
  var src = Array.isArray(s.objects) ? s.objects : phObjects(s.layout);   /* không khai objects -> tự sinh khung theo Layout */
  s.objects = src.map(function(o,k){ return mkObj(o,k+1); });
  if(s.title!=null){ var t = s.objects.filter(isTitle)[0]; if(t) t.text = String(s.title); }
  if(s.texts){
    if(Array.isArray(s.texts)){
      var rest = s.objects.filter(function(o){ return o.ph && !isTitle(o); });
      s.texts.forEach(function(v,k){ if(rest[k] && v!=null) rest[k].text = String(v); });
    } else for(var n in s.texts){ var o = objOf(s,n); if(o) o.text = String(s.texts[n]); }
  }
  if(Array.isArray(s.extra)) s.extra.forEach(function(o){ s.objects.push(mkObj(o,s.objects.length+1)); });   /* hình/ảnh thêm ngoài khung Layout */
  delete s.title; delete s.texts; delete s.extra; s.section = s.section || null;
  s.notes = s.notes || ''; s.hidden = !!s.hidden; s.transition = s.transition || null;
  s.background = s.background || null; s.zoom = s.zoom || 100;
  return s;
}
function prep(data){
  var d = clone((data && (data.slides||data.sheets)) ? data : P.defaultData());
  d.slides = (d.slides || d.sheets || []).map(mkSlide);
  if(!d.slides.length) d.slides = [mkSlide({name:'Slide 1',layout:'Title Slide'},0)];
  delete d.sheets;
  d.active = Math.min(d.active||0, d.slides.length-1);
  d.theme = d.theme || 'Office Theme'; d.props = d.props || {}; d.customLayouts = d.customLayouts || {}; d.master = !!d.master;
  return d;
}
function phObjects(layout){
  var src = LAYOUTS[layout];
  if(!src && wb && wb.customLayouts && wb.customLayouts[layout])
    src = wb.customLayouts[layout].objects.filter(function(p){ return p.kind==='title'||p.kind==='picture'||p.kind==='text'||p.kind==='content'; });
  return (src||[]).map(function(p){ var o = clone(p); o.type='text'; o.text=''; o.ph=true; return o; });
}

/* ---------- Vẽ ---------- */
function css(){
  if(document.getElementById('pptwbCss')) return;
  var st = document.createElement('style'); st.id = 'pptwbCss';
  st.textContent =
   '.xl{font:13px Arial;border:1px solid #bbb;background:#fff;outline:none}'
  +'.pp-top{display:flex;gap:8px;align-items:center;padding:4px 8px;background:#f3f3f3;border-bottom:1px solid #ccc}'
  +'.pp-top b{color:#b7472a}.pp-nb{width:150px;padding:3px 6px;border:1px solid #bbb;font:inherit;background:#fafafa;color:#444}'
  +'.pp-sl{margin-left:auto;color:#666;font-size:12px}'
  +'.pp-stage{background:#d9d9d9;padding:10px;max-height:470px;overflow:auto}'
  +'.pp-slide{position:relative;margin:0 auto;aspect-ratio:16/9;container-type:inline-size;box-shadow:0 1px 5px rgba(0,0,0,.4);overflow:hidden}'
  +'.pp-o{position:absolute;box-sizing:border-box;display:flex;overflow:visible;user-select:none;cursor:default;border:1px solid transparent}'
  +'.pp-text,.pp-shape{align-items:flex-start}.pp-shape{align-items:center}'
  +'.pp-text:hover{border:1px dashed #9aa}.pp-o.on{border:1px solid #b7472a}'
  +'.pp-t{width:100%;white-space:pre-wrap;word-break:break-word;line-height:1.2;outline:none}'
  +'.pp-t.ed{background:rgba(255,255,255,.85);color:#000;user-select:text;cursor:text}'
  +'.pp-ph:empty:before,.pp-t[data-empty="1"]:before{content:attr(data-ph);color:#999;font-style:italic}'
  +'.pp-h{display:none;position:absolute;width:8px;height:8px;background:#fff;border:1px solid #b7472a;z-index:5}'
  +'.pp-o.on .pp-h{display:block}'
  +'.pp-h[data-h="nw"]{left:-5px;top:-5px;cursor:nwse-resize}.pp-h[data-h="ne"]{right:-5px;top:-5px;cursor:nesw-resize}'
  +'.pp-h[data-h="sw"]{left:-5px;bottom:-5px;cursor:nesw-resize}.pp-h[data-h="se"]{right:-5px;bottom:-5px;cursor:nwse-resize}'
  +'.pp-o table{border-collapse:collapse;width:100%;height:100%;font-size:inherit}.pp-o table{table-layout:fixed}.pp-o td.pp-tsel{background:#9dc3f7}.pp-cs,.pp-rs{position:absolute;display:flex}.pp-cs{left:0;right:0;bottom:100%;height:16px}.pp-rs{top:0;bottom:0;right:100%;width:16px;flex-direction:column}.pp-cs i,.pp-rs i{flex:1;display:flex;align-items:center;justify-content:center;font:normal 11px Arial;color:#333;background:#e5e7eb;border:1px solid #fff;cursor:pointer}.pp-cs i:hover,.pp-rs i:hover{background:#9dc3f7}.pp-o td{border:1px solid #888;padding:2px 6px;background:rgba(255,255,255,.7);color:#222}'
  +'.pp-notes{padding:4px 8px;border-top:1px solid #ccc;background:#fafafa;font-size:12px;color:#666}'
  +'#pptThumbs{border:1px solid #bbb;background:#e6e6e6;height:520px;overflow-y:scroll;overflow-x:hidden;padding:8px 4px 8px 8px;outline:none;box-sizing:border-box;scrollbar-width:auto;scrollbar-color:#b7472a #d4d4d4}'
  +'#pptThumbs::-webkit-scrollbar{width:16px}#pptThumbs::-webkit-scrollbar-track{background:#d4d4d4;border-left:1px solid #bbb}'
  +'#pptThumbs::-webkit-scrollbar-thumb{background:#b7472a;border-radius:8px;border:3px solid #d4d4d4}'
  +'#pptArea.pp-sorter-view{grid-template-columns:1fr}#pptArea.pp-sorter-view #pptThumbs{display:none}'
  +'.pp-sorter{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;align-content:start;padding:12px;background:#e6e6e6}'
  +'.pp-sc{border:3px solid transparent;padding:3px;cursor:pointer}.pp-sc.s{border-color:#b7472a;background:#f6dcd2}.pp-sc .pp-ts{background-color:#fff}.pp-sc .pp-n{display:block;margin-top:3px;text-align:left;color:#333}'
  +'#xlHost.xl{display:flex;flex-direction:column;height:520px;box-sizing:border-box}'
  +'#xlHost .pp-stage{flex:1;max-height:none;min-height:0}'
  +'.pp-thc{flex:1;min-width:0}.pp-lc{font-size:11px;color:#555;text-align:center;margin-top:2px}'
  +'.pp-th{display:flex;gap:6px;align-items:flex-start;margin-bottom:8px;padding:3px;border:2px solid transparent;cursor:pointer}'
  +'.pp-th.s{background:#f6dcd2}.pp-th.a{border-color:#b7472a}.pp-n{font-size:12px;color:#555;min-width:14px;text-align:right}'
  +'.pp-ts{position:relative;width:100%;aspect-ratio:16/9;container-type:inline-size;box-shadow:0 1px 3px rgba(0,0,0,.4);overflow:hidden;pointer-events:none}'
  +'.pp-th[data-hid="1"] .pp-ts{opacity:.4}.pp-th .pp-tr{position:absolute;right:2px;bottom:1px;font-size:10px;color:#b7472a;z-index:3}'
  +'.pp-th.over{border-top:4px solid #2563eb}.pp-th.over-end{border-bottom:4px solid #2563eb}'
  +'.pp-sec{font-size:12px;font-weight:bold;color:#7a2f1a;background:#f3d9cf;padding:2px 6px;margin:4px 0 6px;border-left:3px solid #b7472a}'
  +'.pp-an{position:absolute;left:-22px;top:0;background:#fff;border:1px solid #b7472a;color:#b7472a;font:bold 11px Arial;padding:0 5px;z-index:6}'
  +'.pp-ms{background:#b7472a;color:#fff;padding:1px 8px;border-radius:3px;font-size:12px}';
  document.head.appendChild(st);
}
function objCss(o){
  var s = o.style||{}, c = 'left:'+(o.x/W*100)+'%;top:'+(o.y/H*100)+'%;width:'+(o.w/W*100)+'%;height:'+(o.h/H*100)+'%;';
  c += 'font-size:'+((s.size||24)/9.6)+'cqw;';
  if(s.font)  c += 'font-family:'+s.font+',Arial,sans-serif;';
  if(s.color) c += 'color:'+s.color+';';
  var sv = (o.type==='shape' && SVGSHAPES[o.shape]);
  if(s.fill && !sv)  c += 'background:'+s.fill+';';
  if(s.line && !sv)  c += 'border-color:'+s.line+';';
  if(s.valign) c += 'align-items:'+(s.valign==='bottom'?'flex-end':s.valign==='middle'?'center':'flex-start')+';';
  if(s.bold)  c += 'font-weight:bold;';
  if(s.italic) c += 'font-style:italic;';
  if(s.underline) c += 'text-decoration:underline;';
  if(o.type==='shape' && !sv){
    if(o.shape==='ellipse') c += 'border-radius:50%;';
    else if(o.shape==='roundRect') c += 'border-radius:12%;';
    else if(o.shape==='triangle') c += 'clip-path:polygon(50% 0,0 100%,100% 100%);';
    if(!s.fill) c += 'background:#4472C4;'; if(!s.color) c += 'color:#fff;';
  }
  return c;
}
/* Văn bản có liên kết: chữ xanh gạch chân, rê chuột hiện địa chỉ */
function linkWrap(o,text){
  if(!o.link || !text) return esc(text);
  return '<span title="'+esc(o.link)+'" style="color:#0563C1;text-decoration:underline;cursor:pointer">'+esc(text)+'</span>';
}
function objInner(o){
  var s = o.style||{};
  if(o.type==='shape' && SVGSHAPES[o.shape]){
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible"><path d="'+SVGSHAPES[o.shape]+'" fill="'+(s.fill||'#4472C4')+'" stroke="'+(s.line||'#2F528F')+'" stroke-width="'+(s.lineW||2)+'" vector-effect="non-scaling-stroke"/></svg>'
      +(o.text?'<div class="pp-t" style="position:relative;text-align:center;color:'+(s.color||'#fff')+'">'+esc(o.text)+'</div>':'');
  }
  if(o.type==='picture'){
    if(o.src) return '<img src="'+esc(o.src)+'" style="width:100%;height:100%;object-fit:cover;display:block">';
    return '<svg viewBox="0 0 160 110" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><rect width="160" height="110" fill="#cfe8fc"/><circle cx="125" cy="26" r="13" fill="#ffd54f"/><polygon points="0,110 45,48 85,110" fill="#6aa84f"/><polygon points="50,110 100,40 160,110" fill="#38761d"/></svg>';
  }
  if(o.type==='chart'){
    return '<svg viewBox="0 0 200 120" preserveAspectRatio="none" style="width:100%;height:100%;display:block;background:#fff"><rect x="20" y="60" width="26" height="50" fill="#4472C4"/><rect x="60" y="30" width="26" height="80" fill="#ED7D31"/><rect x="100" y="45" width="26" height="65" fill="#A5A5A5"/><rect x="140" y="20" width="26" height="90" fill="#FFC000"/></svg>';
  }
  if(o.type==='table'){
    return '<table>'+(o.data||[['','',''],['','','']]).map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+esc(c)+'</td>'; }).join('')+'</tr>'; }).join('')+'</table>';
  }
  var txt = String(o.text||''), empty = (txt==='');
  var shown = o.bullets ? txt.split('\n').map(function(l){ return l===''?l:'• '+l; }).join('\n') : txt;
  var cols = o.columns>1 ? ';column-count:'+o.columns+';column-gap:6%' : '';
  return '<div class="pp-t" style="text-align:'+(s.align||'left')+cols+'"'+(empty&&o.ph?' data-empty="1" data-ph="'+(o.name.indexOf('Title')===0?'Click to add title':'Click to add text')+'"':'')+'>'+linkWrap(o,shown)+'</div>';
}
/* ---------- Chọn ô / dòng / cột trong bảng ---------- */
function tableStrips(o){
  var d = o.data||[['','',''],['','','']], c = '', r = '';
  (d[0]||[]).forEach(function(x,i){ c += '<i data-col="'+i+'" title="Chọn cột">▼</i>'; });
  d.forEach(function(x,i){ r += '<i data-row="'+i+'" title="Chọn dòng">▶</i>'; });
  return '<div class="pp-cs">'+c+'</div><div class="pp-rs">'+r+'</div>';
}
function paintTable(){
  host.querySelectorAll('.pp-o td').forEach(function(td){
    var t = sel.tc, r = td.parentNode.rowIndex, c = td.cellIndex;
    var on = !!t && sel.focus==='slide' && t.s===cur().name && td.closest('.pp-o').dataset.o===t.o
      && (t.r===null || t.r===r) && (t.c===null || t.c===c);
    td.classList.toggle('pp-tsel', on);
  });
}
function objHtml(o, thumb){
  var on = !thumb && sel && sel.focus==='slide' && sel.objs.indexOf(o.name)>=0;
  return '<div class="pp-o pp-'+o.type+(on?' on':'')+'" data-o="'+esc(o.name)+'" style="'+objCss(o)+'">'+objInner(o)
    +(!thumb&&o.type==='table'?tableStrips(o):'')+(!thumb&&o.anim?'<span class="pp-an">'+(o.anim.order||1)+'</span>':'')+(thumb?'':'<i class="pp-h" data-h="nw"></i><i class="pp-h" data-h="ne"></i><i class="pp-h" data-h="sw"></i><i class="pp-h" data-h="se"></i>')+'</div>';
}
function slideStyle(s){
  var th = themeOf();
  return 'background:'+(s.background||th.bg)+';color:'+th.fg+';';
}
function renderThumbs(){
  if(!thumbs) return;
  var h = '';
  wb.slides.forEach(function(s,i){
    if(s.section && (i===0 || wb.slides[i-1].section!==s.section)){
      h += '<div class="pp-sec">▾ '+esc(s.section)+' ('+wb.slides.filter(function(x){ return x.section===s.section; }).length+')</div>';
    }
    h += '<div class="pp-th'+(i===wb.active?' a':'')+(sel.slides.indexOf(i)>=0?' s':'')+'" data-i="'+i+'" data-hid="'+(s.hidden?1:0)+'">'
      +'<span class="pp-n">'+(i+1)+'</span><div class="pp-thc"><div class="pp-ts" style="'+slideStyle(s)+'">'
      +s.objects.map(function(o){ return objHtml(o,true); }).join('')+(s.transition?'<span class="pp-tr">★</span>':'')+'</div>'
      +'<div class="pp-lc">'+esc(s.layout)+'</div></div></div>';
  });
  thumbs.innerHTML = h;
}
/* ---------- Chế độ Slide Sorter: tất cả slide ở khung lớn, ẩn cột trái ---------- */
function renderSorter(){
  var old = host.querySelector('.pp-sorter'), top = old ? old.scrollTop : 0;
  var h = '<div class="pp-top"><b>Slide Sorter</b><span class="pp-sl">'+wb.slides.length+' slide</span></div><div class="pp-sorter">';
  wb.slides.forEach(function(s,i){
    h += '<div class="pp-sc'+(sel.slides.indexOf(i)>=0?' s':'')+'" data-i="'+i+'">'
      +'<div class="pp-ts" style="'+slideStyle(s)+'">'+s.objects.map(function(o){ return objHtml(o,true); }).join('')+'</div>'
      +'<span class="pp-n">'+(i+1)+'</span></div>';
  });
  host.innerHTML = h+'</div>';
  host.querySelector('.pp-sorter').scrollTop = top;
}
function render(){
  if(!wb) return;
  var s = cur();
  var area = document.getElementById('pptArea');
  if(area) area.classList.toggle('pp-sorter-view', wb.view==='sorter');
  if(wb.view==='sorter'){ renderSorter(); renderThumbs(); return; }
  var h = '<div class="pp-top"><b>Tên đối tượng</b><input class="pp-nb" id="pptNb" readonly value="'+esc(sel.focus==='slide'?sel.objs.join(', '):'')+'">'
    +(wb.master?'<b class="pp-ms">SLIDE MASTER</b>':'')+'<span class="pp-sl">Slide '+(wb.active+1)+' / '+wb.slides.length+' · '+esc(s.layout)+' · '+esc(wb.theme)+'</span></div>'
    +'<div class="pp-stage"><div class="pp-slide" style="width:'+(s.zoom||100)+'%;'+slideStyle(s)+'">'
    +s.objects.map(function(o){ return objHtml(o,false); }).join('')+'</div></div>'
    +'<div class="pp-notes">Notes: '+esc(s.notes||'(trống)')+'</div>';
  host.innerHTML = h;
  paintTable();
  paintComments();
  renderThumbs();
}
/* Biểu tượng ghi chú 💬 trên đối tượng của slide đang xem */
function paintComments(){
  var props = wb.props || {};
  host.querySelectorAll('.pp-slide .pp-o').forEach(function(el){
    var text = props['Comment:'+cur().name+'!'+el.dataset.o];
    if(!text) return;
    var i = document.createElement('span'); i.textContent = '💬'; i.title = text; i.className = 'pp-cm';
    i.style.cssText = 'position:absolute;right:-6px;top:-34px;font-size:20px;cursor:pointer;';
    el.appendChild(i);
  });
}
function findEl(name){
  var l = host.querySelectorAll('.pp-o'); for(var i=0;i<l.length;i++) if(l[i].dataset.o===name) return l[i]; return null;
}
function paintSel(){
  paintTable();
  host.querySelectorAll('.pp-o').forEach(function(el){ el.classList.toggle('on', sel.focus==='slide' && sel.objs.indexOf(el.dataset.o)>=0); });
  var nb = host.querySelector('#pptNb'); if(nb) nb.value = (sel.focus==='slide' ? sel.objs.join(', ') : '');
  if(thumbs) thumbs.querySelectorAll('.pp-th').forEach(function(el){ var i=+el.dataset.i; el.classList.toggle('a',i===wb.active); el.classList.toggle('s',sel.slides.indexOf(i)>=0); });
}

/* ---------- Soạn thảo trực tiếp trong đối tượng ---------- */
function startEdit(name){
  var o = objOf(cur(),name), box = findEl(name); if(!o||!box) return;
  if(o.type!=='text' && o.type!=='shape') return;
  var el = box.querySelector('.pp-t'); if(!el) return;
  editing = true; el.removeAttribute('data-empty'); el.classList.add('ed'); el.textContent = o.text||''; el.contentEditable = 'true'; el.focus();
  var r = document.createRange(); r.selectNodeContents(el); var sx = window.getSelection(); sx.removeAllRanges(); sx.addRange(r);
  var cancel = false;
  el.addEventListener('keydown',function(ev){ ev.stopPropagation(); if(ev.key==='Escape'){ cancel = true; el.blur(); } });
  el.addEventListener('blur',function(){
    editing = false;
    if(!cancel){ var v = el.innerText.replace(/\u00a0/g,' ').replace(/\n+$/,''); if(v!==o.text){ o.text = v; changed({sheet:cur().name,cell:o.name,raw:v}); } }
    render(); host.focus({preventScroll:true});
  },{once:true});
}

/* ---------- Sự kiện ---------- */
function scaleNow(){ var sl = host.querySelector('.pp-slide'); return sl ? sl.getBoundingClientRect().width / W : 1; }
function bind(){
  host.tabIndex = 0; host.classList.add('xl');
  host.addEventListener('mousedown',function(e){
    if(editing) return;
    if(wb.view==='sorter'){
      var sc = e.target.closest && e.target.closest('.pp-sc'); if(!sc) return;
      e.preventDefault();
      wb.active = +sc.dataset.i; sel.slides = [wb.active]; sel.focus = 'thumbs'; sel.obj = null; sel.tc = null;
      render(); host.focus({preventScroll:true}); return;
    }
    var hd = e.target.closest && e.target.closest('.pp-h'), ob = e.target.closest && e.target.closest('.pp-o');
    sel.focus = 'slide';
    var strip = e.target.closest && e.target.closest('.pp-cs i, .pp-rs i'), td = e.target.closest && e.target.closest('td');
    sel.tc = null;
    if(ob && strip){
      sel.slides = [wb.active]; sel.objs = [ob.dataset.o];
      sel.tc = {s:cur().name, o:ob.dataset.o, r:strip.dataset.row===undefined?null:+strip.dataset.row, c:strip.dataset.col===undefined?null:+strip.dataset.col};
      paintSel(); host.focus({preventScroll:true}); e.preventDefault(); return;
    }
    if(ob && td) sel.tc = {s:cur().name, o:ob.dataset.o, r:td.parentNode.rowIndex, c:td.cellIndex};
    if(ob){
      var nm = ob.dataset.o, mod = e.ctrlKey||e.metaKey||e.shiftKey;
      sel.slides = [wb.active];
      if(mod){ var ix = sel.objs.indexOf(nm); if(ix>=0) sel.objs.splice(ix,1); else sel.objs.push(nm); }   /* Ctrl/Shift + nháy = chọn nhiều đối tượng */
      else if(sel.objs.indexOf(nm)<0) sel.objs = [nm];
      paintSel(); host.focus({preventScroll:true}); e.preventDefault();
      if(sel.objs.indexOf(nm)<0) return;
      var o = objOf(cur(),nm), grp = hd ? [] : sel.objs.map(function(n){ return objOf(cur(),n); }).filter(Boolean).map(function(q){ return {o:q,ox:q.x,oy:q.y}; });
      drag = {o:o, el:ob, mode:hd?hd.dataset.h:'move', sx:e.clientX, sy:e.clientY, ox:o.x, oy:o.y, ow:o.w, oh:o.h, moved:false, grp:grp};
    } else if(e.target.closest && e.target.closest('.pp-slide')){
      sel.obj = null; paintSel(); host.focus({preventScroll:true});
    }
  });
  document.addEventListener('mousemove',function(e){
    if(!drag) return;
    var k = scaleNow(), dx = (e.clientX-drag.sx)/k, dy = (e.clientY-drag.sy)/k, o = drag.o, m = drag.mode;
    if(Math.abs(dx)+Math.abs(dy) < 2 && !drag.moved) return; drag.moved = true;
    if(m==='move'){
      drag.grp.forEach(function(g){ g.o.x = g.ox+dx; g.o.y = g.oy+dy; var el = findEl(g.o.name); if(el){ el.style.left = (g.o.x/W*100)+'%'; el.style.top = (g.o.y/H*100)+'%'; } });
    } else {
      if(m.indexOf('e')>=0) o.w = Math.max(20,drag.ow+dx);
      if(m.indexOf('s')>=0) o.h = Math.max(20,drag.oh+dy);
      if(m.indexOf('w')>=0){ o.w = Math.max(20,drag.ow-dx); o.x = drag.ox+drag.ow-o.w; }
      if(m.indexOf('n')>=0){ o.h = Math.max(20,drag.oh-dy); o.y = drag.oy+drag.oh-o.h; }
    }
    drag.el.style.left = (o.x/W*100)+'%'; drag.el.style.top = (o.y/H*100)+'%';
    drag.el.style.width = (o.w/W*100)+'%'; drag.el.style.height = (o.h/H*100)+'%';
  });
  document.addEventListener('mouseup',function(){
    if(!drag) return; var d = drag; drag = null;
    if(d.moved){ renderThumbs(); changed({sheet:cur().name,cell:d.o.name,move:true}); }
  });
  host.addEventListener('dblclick',function(e){
    var ob = e.target.closest && e.target.closest('.pp-o'); if(ob && !editing) startEdit(ob.dataset.o);
  });
  host.addEventListener('keydown',function(e){
    if(editing) return;
    var o = selObj(), k = e.key; if(!o) return;
    if(wb.view==='sorter'){
      if(k==='Delete'||k==='Backspace'){
        e.preventDefault();
        sel.slides.map(function(i){ return wb.slides[i].name; }).forEach(function(n){ P.deleteSlide(n); });
      }
      return;
    }
    if((k==='Delete'||k==='Backspace') && sel.tc){ e.preventDefault(); return; }   /* đang chọn ô/dòng/cột: không xóa cả bảng */
    if(k==='Delete'||k==='Backspace'){ sel.objs.slice().forEach(function(n){ P.deleteObject(cur().name,n); }); e.preventDefault(); }
    else if(k==='Enter'||k==='F2'){ startEdit(o.name); e.preventDefault(); }
    else if(k.indexOf('Arrow')===0){
      var st = e.shiftKey?1:10; if(k==='ArrowLeft') o.x-=st; if(k==='ArrowRight') o.x+=st; if(k==='ArrowUp') o.y-=st; if(k==='ArrowDown') o.y+=st;
      render(); changed({sheet:cur().name,cell:o.name,move:true}); e.preventDefault();
    }
  });

  /* Ngăn hình thu nhỏ (ô nhỏ) */
  if(thumbs && !thumbs._bound){
    thumbs._bound = true; thumbs.tabIndex = 0;
    thumbs.addEventListener('mousedown',function(e){
      var t = e.target.closest && e.target.closest('.pp-th'); if(!t) return;
      var i = +t.dataset.i;
      if(e.ctrlKey||e.metaKey){ var p = sel.slides.indexOf(i); if(p>=0&&sel.slides.length>1) sel.slides.splice(p,1); else if(p<0) sel.slides.push(i); }
      else if(e.shiftKey){ var a = wb.active, lo = Math.min(a,i), hi = Math.max(a,i); sel.slides = []; for(var q=lo;q<=hi;q++) sel.slides.push(q); }
      else sel.slides = [i];
      sel.focus = 'thumbs'; sel.obj = null; wb.active = i;
      render(); thumbs.focus({preventScroll:true});
    });
    thumbs.addEventListener('keydown',function(e){
      if(e.key==='Delete'||e.key==='Backspace'){
        var names = sel.slides.slice().sort(numSort).map(function(i){ return wb.slides[i].name; });
        names.forEach(function(n){ P.deleteSlide(n); }); e.preventDefault();
      } else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        var n = Math.max(0,Math.min(wb.slides.length-1,wb.active+(e.key==='ArrowDown'?1:-1)));
        wb.active = n; sel.slides = [n]; sel.focus = 'thumbs'; render(); e.preventDefault();
      }
    });
    /* Kéo thả slide bằng chuột: bấm giữ bất kỳ vị trí nào trên slide */
    thumbs.addEventListener('mousedown',function(e){
      if(e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var r = thumbs.getBoundingClientRect();
      if(e.clientX > r.left + thumbs.clientLeft + thumbs.clientWidth) return;   /* đang bấm thanh cuộn */
      var t = e.target.closest && e.target.closest('.pp-th');
      if(!t) return;
      var from = +t.dataset.i;
      e.preventDefault();
      var x0 = e.clientX, y0 = e.clientY, y = y0, on = false, pos = -1, timer = null;
      function clear(){ thumbs.querySelectorAll('.over,.over-end').forEach(function(x){ x.classList.remove('over','over-end'); }); }
      function mark(){
        var l = thumbs.querySelectorAll('.pp-th'); clear(); pos = 0;
        for(var k=0;k<l.length;k++){ var b = l[k].getBoundingClientRect(); if(y > b.top+b.height/2) pos = k+1; }
        if(pos<l.length) l[pos].classList.add('over'); else l[l.length-1].classList.add('over-end');
      }
      function autoScroll(){
        var b = thumbs.getBoundingClientRect(), top = Math.max(b.top,0), bot = Math.min(b.bottom,window.innerHeight), d = 0;
        if(y < top+60) d = -Math.min(40, Math.ceil((top+60-y)/2));
        else if(y > bot-60) d = Math.min(40, Math.ceil((y-bot+60)/2));
        if(d){ thumbs.scrollTop += d; mark(); }
      }
      function move(ev){
        y = ev.clientY;
        if(!on){ if(Math.abs(ev.clientX-x0)+Math.abs(y-y0) < 5) return; on = true; timer = setInterval(autoScroll,30); document.body.style.cursor = 'grabbing'; }
        mark();
      }
      function up(){
        document.removeEventListener('mousemove',move); document.removeEventListener('mouseup',up);
        clearInterval(timer); document.body.style.cursor = ''; clear();
        if(!on) return;
        var to = pos>from ? pos-1 : pos;
        if(to!==from && pos>=0) P.moveSlide(wb.slides[from].name,to);
      }
      document.addEventListener('mousemove',move); document.addEventListener('mouseup',up);
    });
  }
}

/* ============================================================
   API CÔNG KHAI (tương thích XLWB)
   ============================================================ */
P.mount = function(el,data,o){
  host = el; opts = o||{}; thumbs = document.getElementById('pptThumbs'); css();
  if(opts.fontSize) host.style.fontSize = opts.fontSize;
  if(!wb || opts.reset){ wb = prep(data); sel = makeSel([wb.active]); editing = false; }
  if(!host._ppBound){ bind(); host._ppBound = true; } else if(thumbs && !thumbs._bound){ bind(); }
  render();
};
P.ready = function(){ return !!wb; };
P.buildData = function(list){ return {active:0, slides:clone(list||[])}; };
P.setOptions = function(o){ if(!host) return; for(var k in o) opts[k] = o[k]; host.style.fontSize = opts.fontSize||''; render(); };
P.setFillHandle = function(){};
P.setView = function(v){ wb.view = v; if(v==='sorter') sel.focus = 'thumbs'; render(); };
P.getState = function(){ var c = clone(wb); c.sheets = c.slides; return c; };
P.setState = function(st){ if(!st) return; wb = clone(st); delete wb.sheets; sel.obj = null; sel.slides = [Math.min(wb.active,wb.slides.length-1)]; render(); };
P.getSelection = function(){
  var s = cur();
  var t = sel.tc, tb = (t && sel.focus==='slide' && t.s===s.name && sel.obj===t.o) ? objOf(s,t.o) : null;
  if(tb && tb.data) return {sheet:s.name, range:t.o, active:t.o, obj:t.o,
    tmode: t.r===null?'col':(t.c===null?'row':'cell'),
    tcol: t.c===null?undefined:tb.data[0][t.c], trow: t.r===null?undefined:tb.data[t.r]};
  if(sel.focus==='thumbs') return {sheet:s.name, range:sel.slides.slice().sort(numSort).map(function(i){ return i+1; }).join(','), active:String(wb.active+1), obj:undefined};
  if(sel.objs.length>1) return {sheet:s.name, range:sel.objs.join(','), active:sel.obj, obj:undefined};
  return {sheet:s.name, range:sel.obj||'', active:sel.obj||'', obj:sel.obj||undefined};
};
P.getCell = function(sn,a){ var o = objOf(slideOf(sn),a); return o ? {raw:o.text, value:o.text} : null; };   /* "ô" = đối tượng văn bản */
P.setCell = function(sn,a,raw){ var s = slideOf(sn), o = objOf(s,a); if(!o) return; o.text = (raw==null?'':String(raw)); changed({sheet:s.name,cell:o.name,raw:o.text}); render(); };
P.goto = function(sn,on){ var s = byName(sn); if(!s) return false; wb.active = wb.slides.indexOf(s); sel.slides = [wb.active]; sel.focus = 'slide'; sel.obj = on||null; render(); return true; };

/* Dữ liệu mặc định: 8 Slide, mỗi Slide 1 Layout (dùng khi câu hỏi KHÔNG khai báo sheets) */
P.layouts = LAYOUT_ORDER.slice();
P.defaultData = function(){ return {theme:'Office Theme', slides:[
  {name:'Slide 1', layout:'Title Slide',          title:'Annual Report',    texts:['Fiscal Year 2026']},
  {name:'Slide 2', layout:'Title and Content',    title:'Highlights',       texts:['Revenue grew 12%\nCosts fell 5%\nNew markets opened']},
  {name:'Slide 3', layout:'Section Header',       title:'Part 1: Overview', texts:['Where we stand today']},
  {name:'Slide 4', layout:'Two Content',          title:'Plans',            texts:['Short term\nHire staff','Long term\nExpand abroad']},
  {name:'Slide 5', layout:'Comparison',           title:'Compare Options',  texts:['Option A','Low cost\nSlow','Option B','High cost\nFast']},
  {name:'Slide 6', layout:'Title Only',           title:'Questions?'},
  {name:'Slide 7', layout:'Blank'},
  {name:'Slide 8', layout:'Content with Caption', title:'Product Photo',    texts:['Best seller\nNew colors','Our best-selling product this year']}
]}; };

/* --- Slide --- */
P.addSlide = function(name,layout,before){
  var n = name || ('Slide '+(wb.slides.length+1)); layout = layout||'Title and Content';
  if(byName(n)) return false;
  var s = mkSlide({name:n,layout:layout,objects:phObjects(layout)},wb.slides.length), bi = before ? wb.slides.indexOf(byName(before)) : -1;
  if(bi<0) wb.slides.push(s); else wb.slides.splice(bi,0,s);
  wb.active = wb.slides.indexOf(s); sel.slides = [wb.active]; sel.obj = null; render(); changed({sheet:n,cell:'',slide:true}); return true;
};
P.deleteSlide = function(name){
  if(wb.slides.length<=1) return false; var i = wb.slides.indexOf(byName(name)); if(i<0) return false;
  wb.slides.splice(i,1); wb.active = Math.min(wb.active>i?wb.active-1:wb.active, wb.slides.length-1);
  sel.slides = [wb.active]; sel.obj = null; render(); changed({sheet:name,cell:'',slide:true}); return true;
};
P.duplicateSlide = function(name,newName){
  var s = byName(name); if(!s) return false; var c = clone(s), k = 2;
  if(!newName){ do{ newName = name+' ('+k+')'; k++; }while(byName(newName)); }
  c.name = newName; wb.slides.splice(wb.slides.indexOf(s)+1,0,c); wb.active = wb.slides.indexOf(c); sel.slides = [wb.active]; render(); changed({sheet:newName,cell:'',slide:true}); return newName;
};
P.moveSlide = function(name,to){
  var s = byName(name); if(!s) return false; wb.slides.splice(wb.slides.indexOf(s),1); to = Math.max(0,Math.min(wb.slides.length,to)); wb.slides.splice(to,0,s);
  wb.active = to; sel.slides = [to]; sel.focus = 'thumbs'; render(); changed({sheet:name,cell:'',slide:true}); return true;
};
P.renameSlide = function(name,n){ var s = byName(name); if(!s||byName(n)) return false; s.name = n; render(); return true; };
P.setLayout = function(name,layout){
  var s = byName(name); if(!s||(!LAYOUTS[layout]&&!(wb.customLayouts&&wb.customLayouts[layout]))) return false; s.layout = layout; var want = phObjects(layout), keepNames = {};
  want.forEach(function(p){
    keepNames[p.name] = 1; var o = objOf(s,p.name);
    if(o){ o.x = p.x; o.y = p.y; o.w = p.w; o.h = p.h; o.bullets = p.bullets; o.style = Object.assign({}, o.style, p.style); } else s.objects.push(mkObj(p,s.objects.length+1));
  });
  s.objects = s.objects.filter(function(o){ return !(o.ph && !keepNames[o.name] && o.text===''); });
  render(); changed({sheet:s.name,cell:'',layout:true}); return true;
};
P.setTheme = function(t){ wb.theme = t; render(); changed({sheet:cur().name,cell:'',theme:true}); };
P.setTransition = function(name,t){ var s = byName(name); if(s){ s.transition = t||null; render(); changed({sheet:s.name,cell:'',transition:true}); } };
P.setBackground = function(name,c){ var s = byName(name); if(s){ s.background = c||null; render(); changed({sheet:s.name,cell:''}); } };
P.setNotes = function(name,t){ var s = byName(name); if(s){ s.notes = t||''; render(); changed({sheet:s.name,cell:''}); } };
P.setHidden = function(name,b){ var s = byName(name); if(s){ s.hidden = (b!==false); render(); changed({sheet:s.name,cell:''}); } };
P.setZoom = function(name,z){ var s = slideOf(name); if(s){ s.zoom = z; render(); } };
P.setProp = function(k,v){ wb.props = wb.props||{}; wb.props[k] = v; if(k.indexOf('Comment:')===0) render(); };

/* --- Đối tượng --- */
P.addObject = function(sn,o){
  var s = slideOf(sn); if(!s) return false; o = mkObj(Object.assign({},o), s.objects.length+1);
  var base = o.name, k = 1; while(objOf(s,o.name)){ k++; o.name = base+' '+k; }
  s.objects.push(o); sel.focus = 'slide'; sel.obj = o.name; render(); changed({sheet:s.name,cell:o.name,add:true}); return o.name;
};
P.setObject = function(sn,name,patch){
  var s = slideOf(sn), o = objOf(s,name); if(!o) return false;
  if(patch.style){ o.style = Object.assign({},o.style,patch.style); patch = Object.assign({},patch); delete patch.style; }
  if(patch.data) sel.tc = null;
  Object.assign(o,patch); render(); changed({sheet:s.name,cell:o.name}); return true;
};
P.getObject = function(sn,name){ return objOf(slideOf(sn),name) || null; };
P.deleteObject = function(sn,name){
  var s = slideOf(sn), o = objOf(s,name); if(!o) return false; s.objects.splice(s.objects.indexOf(o),1);
  var ix2 = sel.objs.indexOf(o.name); if(ix2>=0) sel.objs.splice(ix2,1); render(); changed({sheet:s.name,cell:o.name,del:true}); return true;
};
P.setFormat = function(sn,name,f){ return P.setObject(sn,name,{style:f}); };
P.setText = function(sn,name,t){ P.setCell(sn,name,t); };

/* --- Căn chỉnh / Animation / Section / Layout tự tạo / Slide Master --- */
P.selectObjects = function(sn,names){ var s = byName(sn); if(!s) return false; wb.active = wb.slides.indexOf(s); sel.focus = 'slide'; sel.slides = [wb.active]; sel.objs = [].concat(names); render(); return true; };
P.alignObjects = function(sn,names,mode){
  var s = slideOf(sn), L = [].concat(names).map(function(n){ return objOf(s,n); }).filter(Boolean); if(L.length<2) return false;
  var top = Math.min.apply(null,L.map(function(o){ return o.y; })), bot = Math.max.apply(null,L.map(function(o){ return o.y+o.h; }));
  var lef = Math.min.apply(null,L.map(function(o){ return o.x; })), rig = Math.max.apply(null,L.map(function(o){ return o.x+o.w; }));
  L.forEach(function(o){
    if(mode==='middle') o.y = (top+bot)/2 - o.h/2; else if(mode==='top') o.y = top; else if(mode==='bottom') o.y = bot - o.h;
    else if(mode==='center') o.x = (lef+rig)/2 - o.w/2; else if(mode==='left') o.x = lef; else if(mode==='right') o.x = rig - o.w;
  });
  render(); changed({sheet:s.name,cell:L[0].name,align:mode}); return true;
};
P.setAnimation = function(sn,names,anim){
  var s = slideOf(sn); if(!s) return false;
  [].concat(names).forEach(function(n){
    var o = objOf(s,n); if(!o) return;
    var mx = 0; s.objects.forEach(function(q){ if(q.anim && q.anim.order>mx) mx = q.anim.order; });
    o.anim = Object.assign({start:'On Click',direction:null}, anim, {order:(o.anim&&o.anim.order)||mx+1});
  });
  render(); changed({sheet:s.name,cell:'',anim:true}); return true;
};
P.setAnimProp = function(sn,names,patch){
  var s = slideOf(sn); if(!s) return false;
  [].concat(names).forEach(function(n){ var o = objOf(s,n); if(o && o.anim) Object.assign(o.anim,patch); });
  render(); changed({sheet:s.name,cell:'',anim:true}); return true;
};
P.getSections = function(){ var l = []; wb.slides.forEach(function(s){ if(s.section && l.indexOf(s.section)<0) l.push(s.section); }); return l; };
P.setMasterView = function(b){ wb.master = (b!==false); render(); changed({sheet:cur().name,cell:'',master:true}); };
P.addLayout = function(name){
  wb.customLayouts = wb.customLayouts || {};
  if(wb.customLayouts[name] || LAYOUTS[name]) return false;
  wb.customLayouts[name] = {name:name, objects:clone(DEF_PH)}; render(); return true;
};
P.renameLayout = function(oldN,newN){
  var c = wb.customLayouts||{}; if(!c[oldN] || c[newN] || LAYOUTS[newN]) return false;
  c[newN] = c[oldN]; c[newN].name = newN; delete c[oldN]; return true;
};
P.addLayoutPlaceholder = function(layout,phs){
  var L = wb.customLayouts && wb.customLayouts[layout]; if(!L) return false;
  var kind = phs.kind==='picture' ? 'picture' : (phs.kind==='media' ? 'media' : 'text'), n = L.objects.length+2;
  L.objects.push({name:(kind==='picture'?'Picture Placeholder ':kind==='media'?'Media Placeholder ':'Text Placeholder ')+n, kind:kind, type:'text', x:phs.x, y:phs.y, w:phs.w, h:phs.h, style:{size:20}});
  return true;
};
P.getLayout = function(name){
  var c = wb.customLayouts && wb.customLayouts[name]; if(c) return clone(c);
  if(LAYOUTS[name]) return {name:name, objects:clone(LAYOUTS[name]).concat(clone(DEF_PH).slice(1))};
  return null;
};

/* --- Chấm điểm --- */
function nz(x){ return String(x==null?'':x).replace(/\s+/g,' ').trim().toLowerCase(); }
function matchObj(ob,spec){
  for(var k in spec){
    if(k==='name') continue;
    if(k==='text'){ if(nz(ob.text)!==nz(spec.text)) return false; }
    else if(k==='style'){ for(var sk in spec.style) if(JSON.stringify((ob.style||{})[sk])!==JSON.stringify(spec.style[sk])) return false; }
    else if(!pm(ob[k],spec[k])) return false;
  }
  return true;
}
function pm(a,e){   /* so khớp một phần: các khóa có trong e phải khớp */
  if(e===null) return a==null;
  if(typeof e!=='object' || Array.isArray(e)) return JSON.stringify(a)===JSON.stringify(e);
  if(a==null || typeof a!=='object') return false;
  for(var k in e) if(!pm(a[k],e[k])) return false;
  return true;
}
function sideOf(o){ return (o.x+o.w/2) < W/2 ? 'left' : 'right'; }
P.verify = function(spec){
  if(spec.slideOrder && JSON.stringify(wb.slides.map(function(s){ return s.name; }))!==JSON.stringify(spec.slideOrder)) return false;
  if(spec.slideAbsent!==undefined && byName(spec.slideAbsent)) return false;
  if(spec.slideCount!==undefined && wb.slides.length!==spec.slideCount) return false;
  if(spec.theme!==undefined && wb.theme!==spec.theme) return false;
  if(spec.prop){ var pr = wb.props||{}; for(var pk in spec.prop) if(String(pr[pk])!==String(spec.prop[pk])) return false; }
  if(spec.masterView!==undefined && !!wb.master!==spec.masterView) return false;
  if(spec.layoutExists!==undefined && !(wb.customLayouts && wb.customLayouts[spec.layoutExists])) return false;
  if(spec.layoutAbsent!==undefined && wb.customLayouts && wb.customLayouts[spec.layoutAbsent]) return false;
  if(spec.layoutDef){
    var d = spec.layoutDef, L = wb.customLayouts && wb.customLayouts[d.name]; if(!L) return false;
    if(d.keepDefaults && !['title','date','footer','slideNumber'].every(function(k){ return L.objects.some(function(o){ return o.kind===k; }); })) return false;
    if(!(d.has||[]).every(function(h){ return L.objects.some(function(o){ return o.kind===h.kind && (!h.side || sideOf(o)===h.side); }); })) return false;
  }
  if(!spec.sheet) return spec.masterView!==undefined || spec.layoutExists!==undefined || spec.layoutAbsent!==undefined || !!spec.layoutDef || spec.slideOrder!==undefined || spec.slideAbsent!==undefined || spec.slideCount!==undefined || spec.theme!==undefined || !!spec.prop;

  var s = byName(spec.sheet); if(!s) return false;
  if(spec.layout!==undefined && s.layout!==spec.layout) return false;
  if(spec.order && JSON.stringify(s.objects.map(function(o){ return o.name; }))!==JSON.stringify(spec.order)) return false;
  if(spec.hidden!==undefined && !!s.hidden!==spec.hidden) return false;
  if(spec.transition!==undefined && (s.transition||null)!==spec.transition) return false;
  if(spec.background!==undefined && (s.background||null)!==spec.background) return false;
  if(spec.notes!==undefined && nz(s.notes).indexOf(nz(spec.notes))<0) return false;
  if(spec.zoom!==undefined && s.zoom!==spec.zoom) return false;
  if(spec.count!==undefined && s.objects.length!==spec.count) return false;
  if(spec.objAbsent && objOf(s,spec.objAbsent)) return false;
  if(spec.aligned){
    var AL = spec.aligned.names.map(function(n){ return objOf(s,n); }); if(AL.some(function(o){ return !o; })) return false;
    var key = spec.aligned.mode==='middle' ? function(o){ return o.y+o.h/2; } : spec.aligned.mode==='center' ? function(o){ return o.x+o.w/2; }
            : spec.aligned.mode==='top' ? function(o){ return o.y; } : spec.aligned.mode==='bottom' ? function(o){ return o.y+o.h; }
            : spec.aligned.mode==='left' ? function(o){ return o.x; } : function(o){ return o.x+o.w; };
    var v0 = key(AL[0]); if(!AL.every(function(o){ return Math.abs(key(o)-v0)<1; })) return false;
  }
  if(spec.animOrder){   /* thứ tự hiệu ứng: ['Picture 5','Picture 6'] = đối tượng đầu chạy trước */
    var ord = spec.animOrder.map(function(n){ var o = objOf(s,n); return o&&o.anim ? o.anim.order : null; });
    for(var q=0;q<ord.length;q++){ if(ord[q]==null || (q>0 && ord[q]<=ord[q-1])) return false; }
  }
  if(spec.obj){
    var ob = spec.obj.name ? objOf(s,spec.obj.name) : s.objects.filter(function(x){ return !spec.obj.type || x.type===spec.obj.type; })[0];
    if(!ob || !matchObj(ob,spec.obj)) return false;
  }
  if(spec.cell){
    var o = objOf(s,spec.cell); if(!o) return false; var st = o.style||{};
    if(spec.value!==undefined && nz(o.text)!==nz(spec.value)) return false;
    if(spec.textHas!==undefined && nz(o.text).indexOf(nz(spec.textHas))<0) return false;
    if(spec.bold!==undefined && !!st.bold!==spec.bold) return false;
    if(spec.italic!==undefined && !!st.italic!==spec.italic) return false;
    if(spec.underline!==undefined && !!st.underline!==spec.underline) return false;
    if(spec.size!==undefined && (st.size||24)!==spec.size) return false;
    if(spec.align!==undefined && (st.align||'left')!==spec.align) return false;
    if(spec.color!==undefined && (st.color||null)!==spec.color) return false;
    if(spec.fill!==undefined && (st.fill||null)!==spec.fill) return false;
    if(spec.font!==undefined && (st.font||null)!==spec.font) return false;
  }
  return true;
};

if(!window.XL_DEFAULT_DATA) window.XL_DEFAULT_DATA = P.defaultData();
window.PPTWB = P;
window.XLWB = P;   /* tên cũ để bridge + popup dùng lại */
})();
