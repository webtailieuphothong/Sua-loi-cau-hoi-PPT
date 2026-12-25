/* ============================================================
   mos-ppt-popups.js — POPUP RIÊNG CỦA POWERPOINT
   Nạp SAU mos-excel-popups.js (và -cf, charts), TRƯỚC mos-ppt-workbook.js.
   Dùng lại: _createPopupShell / _showPopupError / _hidePopupError / closeMosPopup / checkCorrect

   DANH SÁCH popupType:
     'ppt-rename-layout'     Hộp thoại Rename Layout (Slide Master)
     'ppt-draw-placeholder'  Vẽ Picture/Text placeholder lên Slide Layout
     'ppt-saveas'            Hộp thoại Save As (tên file + kiểu định dạng + Save/Cancel)
     'ppt-print'             Trang Print đầy đủ (range, section, layout, collated, color...)

   ---- popupAnswer mẫu ----
   popupType:'ppt-rename-layout',
   popupAnswer:{ oldName:'Custom Layout', newName:'School' }

   popupType:'ppt-draw-placeholder',
   popupAnswer:{ layoutName:'School', kind:'picture' | 'text', side:'left' | 'right', minW:60, minH:60 }

   popupType:'ppt-saveas',
   popupAnswer:{ fileName:'Finalversion', fileType:'PDF (*.pdf)', folder:'De Thi 4',
                 defaultName:'Test4',                 // tên mặc định hiện trong ô File name
                 files:['Test4.pptx','Brochure.pdf'], // file mẫu hiện trong thư mục (lọc theo kiểu)
                 optimize:'Standard' }                // tuỳ chọn, chỉ chấm khi khai báo (kiểu PDF)

   popupType:'ppt-print',
   popupAnswer:{ printRange:'Detail',                 // 'Print All Slides'|'Print Selected Slides'|'Print Current Slide'|'Custom Range'| TÊN SECTION
                 customRange:'1-3,5',                 // chỉ chấm khi printRange:'Custom Range'
                 copies:1, printerName:'Microsoft Print to PDF',
                 layout:'Full Page Slides',           // + 'Notes Pages'|'Outline'|'3 Slides'|'6 Slides Horizontal'...
                 collated:true, color:'Color',        // 'Color'|'Grayscale'|'Pure Black and White'
                 frameSlides:false, scaleToFit:false, highQuality:false, printComments:false }
   Chỉ khai báo mục cần chấm — mục không khai báo sẽ bỏ qua.
   ============================================================ */
(function(){
  var _old = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType){
      switch(step.popupType){
        case 'ppt-rename-layout':    openPptRenameLayout(step);    return;
        case 'ppt-draw-placeholder': openPptDrawPlaceholder(step); return;
        case 'ppt-saveas':           openPptSaveAs(step);          return;
        case 'ppt-print':            openPptPrint(step);           return;
      }
    }
    return _old.apply(this, arguments);
  };
})();

function _pxEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function _pxTop(box){
  var ov = box.closest('.mos-popup-overlay');
  if(ov){ ov.style.alignItems = 'flex-start'; ov.style.overflowY = 'auto'; ov.style.paddingTop = '10px'; }
}
function _pxV(id){ var e = document.getElementById(id); return e ? e.value : ''; }
function _pxC(id){ var e = document.getElementById(id); return e ? e.checked : false; }

/* ============================================================
   1. RENAME LAYOUT
============================================================ */
function openPptRenameLayout(step){
  var a = step.popupAnswer || {};
  window._ppAns = { oldName: a.oldName || 'Custom Layout', newName: ('newName' in a) ? String(a.newName) : undefined };
  var box = _createPopupShell('Rename Layout');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:360px;gap:8px;padding:14px 16px;';
  body.innerHTML =
     '<label style="font-size:14px;">Layout name:</label>'
    +'<input type="text" id="pp_rl_name" value="'+_pxEsc(window._ppAns.oldName)+'" style="width:100%;padding:6px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;">'
    +'<div class="pp-error" id="pp_err_rl"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkPptRenameLayout()">Rename</button>'
    +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body); _pxTop(box);
  setTimeout(function(){ var e = document.getElementById('pp_rl_name'); if(e){ e.focus(); e.select(); } }, 30);
  var inp = document.getElementById('pp_rl_name');
  if(inp) inp.addEventListener('keydown', function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); checkPptRenameLayout(); } });
}
function checkPptRenameLayout(){
  _hidePopupError('pp_err_rl');
  var a = window._ppAns || {}, v = _pxV('pp_rl_name').trim();
  if(v === ''){ _showPopupError('pp_err_rl','⚠️ Hãy nhập tên Layout.'); return; }
  if(a.newName !== undefined && v !== a.newName){ _showPopupError('pp_err_rl','❌ Chưa đúng! Layout name → "'+a.newName+'"'); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   2. VẼ PLACEHOLDER LÊN SLIDE LAYOUT
============================================================ */
function openPptDrawPlaceholder(step){
  var a = step.popupAnswer || {};
  var cfg = { layoutName:a.layoutName || 'Custom Layout', kind:(a.kind==='text'?'text':'picture'), side:(a.side==='right'?'right':'left'),
              minW:a.minW || 60, minH:a.minH || 60 };
  window._ppAns = cfg; window._ppDrawDone = false;
  var kindTxt = cfg.kind==='picture' ? 'Picture Placeholder' : 'Text Placeholder';
  var sideTxt = cfg.side==='left' ? 'bên TRÁI' : 'bên PHẢI';
  var box = _createPopupShell('Slide Master — Layout "'+cfg.layoutName+'"');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:560px;gap:6px;padding:10px 14px;';
  body.innerHTML =
     '<div style="font-size:14px;color:#374151;background:#f3f4f6;border:1px solid #d1d5db;padding:6px 10px;border-radius:4px;">'
    +'👉 Nhấn giữ chuột trái và <b>kéo trên Slide</b> để vẽ <b>'+kindTxt+'</b> '+sideTxt+' của Slide (kích thước, vị trí chi tiết không quan trọng).</div>'
    +'<div id="pp_dp_cv" style="position:relative;width:100%;aspect-ratio:16/9;background:#fff;border:1px solid #94a3b8;overflow:hidden;cursor:crosshair;touch-action:none;user-select:none;"></div>'
    +'<div class="pp-error" id="pp_err_dp"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body); _pxTop(box);

  var cv = document.getElementById('pp_dp_cv'), W = 960, H = 540;
  function pct(o){ return 'left:'+(o.x/W*100)+'%;top:'+(o.y/H*100)+'%;width:'+(o.w/W*100)+'%;height:'+(o.h/H*100)+'%;'; }
  function ghost(o){
    var lab = o.kind==='picture' ? '🖼 Picture' : (o.kind==='date'?'Date':o.kind==='footer'?'Footer':o.kind==='slideNumber'?'#':o.kind==='title'?'Click to edit Master title style':'Text');
    return '<div style="position:absolute;'+pct(o)+'box-sizing:border-box;border:1px dashed #9aa;color:#9aa;font-size:11px;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:none;">'+_pxEsc(lab)+'</div>';
  }
  var lay = null; try{ lay = XLWB.getLayout(cfg.layoutName); }catch(e){}
  cv.innerHTML = ((lay && lay.objects) || []).map(ghost).join('');

  var st = null, prev = null;
  function pt(e){
    var r = cv.getBoundingClientRect();
    return { x:Math.max(0,Math.min(W,(e.clientX-r.left)/r.width*W)), y:Math.max(0,Math.min(H,(e.clientY-r.top)/r.height*H)) };
  }
  function rectOf(p){ return { x:Math.min(st.x,p.x), y:Math.min(st.y,p.y), w:Math.abs(p.x-st.x), h:Math.abs(p.y-st.y) }; }
  cv.addEventListener('pointerdown', function(e){
    if(window._ppDrawDone) return;
    _hidePopupError('pp_err_dp'); st = pt(e);
    try{ cv.setPointerCapture(e.pointerId); }catch(x){}
    if(prev){ prev.remove(); prev = null; }
    prev = document.createElement('div');
    prev.style.cssText = 'position:absolute;box-sizing:border-box;border:2px solid #2563eb;background:rgba(37,99,235,.12);pointer-events:none;';
    cv.appendChild(prev); e.preventDefault();
  });
  cv.addEventListener('pointermove', function(e){
    if(!st || !prev) return; var r = rectOf(pt(e)); prev.style.cssText += pct(r);
  });
  cv.addEventListener('pointerup', function(e){
    if(!st) return; var r = rectOf(pt(e)); st = null;
    if(r.w < cfg.minW || r.h < cfg.minH){
      if(prev){ prev.remove(); prev = null; }
      _showPopupError('pp_err_dp','❌ Hình vẽ quá nhỏ — hãy kéo chuột rộng hơn.'); return;
    }
    var cx = r.x + r.w/2;
    if((cfg.side==='left' && cx >= W/2) || (cfg.side==='right' && cx <= W/2)){
      if(prev){ prev.remove(); prev = null; }
      _showPopupError('pp_err_dp','❌ Sai vị trí! Cần vẽ '+kindTxt+' '+sideTxt+' của Slide.'); return;
    }
    window._ppDrawDone = true;
    try{ XLWB.addLayoutPlaceholder(cfg.layoutName, { kind:cfg.kind, x:r.x, y:r.y, w:r.w, h:r.h }); }catch(x){ console.warn('addLayoutPlaceholder lỗi', x); }
    prev.style.border = '2px solid #16a34a'; prev.style.background = 'rgba(22,163,74,.15)';
    prev.innerHTML = '<div style="display:flex;height:100%;align-items:center;justify-content:center;color:#166534;font-size:13px;font-weight:bold;">'+(cfg.kind==='picture'?'🖼 ':'')+kindTxt+'</div>';
    setTimeout(function(){ closeMosPopup(); checkCorrect(); }, 500);
  });
}

/* ============================================================
   3. SAVE AS
============================================================ */
var PPT_SAVE_TYPES = [
  'PowerPoint Presentation (*.pptx)','PowerPoint Macro-Enabled Presentation (*.pptm)','PowerPoint 97-2003 Presentation (*.ppt)',
  'PDF (*.pdf)','PowerPoint Template (*.potx)','PowerPoint Show (*.ppsx)','OpenDocument Presentation (*.odp)',
  'JPEG File Interchange Format (*.jpg)','PNG Portable Network Graphics Format (*.png)','Outline/RTF (*.rtf)'
];
function _pxExt(t){ var m = /\*\.(\w+)\)/.exec(t||''); return m ? m[1].toLowerCase() : ''; }

function openPptSaveAs(step){
  var a = step.popupAnswer || {};
  window._ppAns = { fileName:('fileName' in a)?String(a.fileName):undefined, fileType:a.fileType, optimize:a.optimize };
  var folder = a.folder || 'Documents';
  window._ppSaFiles = a.files || ['Test4.pptx','Test4 (backup).pptx','Brochure.pdf','Notes.docx'];
  var box = _createPopupShell('Save As');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:600px;max-width:96%;gap:6px;padding:10px 12px;';
  body.innerHTML =
     '<div style="padding:5px 10px;border:1px solid #94a3b8;border-radius:3px;background:#fff;font-size:14px;color:#374151;">◀ ▶ ▲ &nbsp; 📂 This PC › Documents › <b>'+_pxEsc(folder)+'</b></div>'
    +'<div style="display:grid;grid-template-columns:150px 1fr;border:1px solid #94a3b8;background:#fff;min-height:170px;">'
    +  '<div style="border-right:1px solid #e2e8f0;background:#f8fafc;padding:6px 0;font-size:14px;color:#374151;">'
    +    ['⭐ Quick access','🖥 Desktop','⬇ Downloads','📁 Documents','🖼 Pictures','💽 This PC'].map(function(x){ return '<div style="padding:5px 12px;">'+x+'</div>'; }).join('')+'</div>'
    +  '<div><div style="display:grid;grid-template-columns:1fr 130px 70px;padding:5px 10px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:bold;color:#64748b;"><span>Name</span><span>Date modified</span><span>Size</span></div>'
    +  '<div id="pp_sa_list"></div></div>'
    +'</div>'
    +'<div style="display:grid;grid-template-columns:100px 1fr;gap:6px 8px;align-items:center;">'
    +  '<label style="font-size:14px;">File name:</label>'
    +  '<input type="text" id="pp_sa_name" value="'+_pxEsc(a.defaultName||'Presentation1')+'" style="padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;width:100%;">'
    +  '<label style="font-size:14px;">Save as type:</label>'
    +  '<select id="pp_sa_type" onchange="pp_saTypeChange()" style="padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;width:100%;">'
    +    PPT_SAVE_TYPES.map(function(t){ return '<option>'+_pxEsc(t)+'</option>'; }).join('')+'</select>'
    +'</div>'
    +'<div id="pp_sa_opt" style="display:none;font-size:14px;gap:14px;align-items:center;padding:2px 0;">Optimize for:'
    +  ' <label style="margin-left:10px;"><input type="radio" name="pp_sa_optim" value="Standard" checked> Standard (publishing online and printing)</label>'
    +  ' <label style="margin-left:10px;"><input type="radio" name="pp_sa_optim" value="Minimum size"> Minimum size (publishing online)</label></div>'
    +'<div class="pp-error" id="pp_err_sa"></div>'
    +'<div class="pp-btn-row" style="justify-content:space-between;"><span style="font-size:14px;color:#64748b;">▲ Hide Folders &nbsp; Tools ▾</span>'
    +  '<span style="display:flex;gap:8px;"><button class="pp-btn pp-btn-ok" onclick="checkPptSaveAs()">Save</button>'
    +  '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></span></div>';
  box.appendChild(body); _pxTop(box);
  body.querySelectorAll('label,input,select,button').forEach(function(el){ el.style.fontSize = '14px'; });
  pp_saTypeChange();
}
function pp_saTypeChange(){
  var t = _pxV('pp_sa_type'), ext = _pxExt(t), list = document.getElementById('pp_sa_list');
  var files = (window._ppSaFiles||[]).filter(function(f){ return f.toLowerCase().slice(-(ext.length+1)) === '.'+ext; });
  list.innerHTML = files.length
    ? files.map(function(f){ return '<div style="display:grid;grid-template-columns:1fr 130px 70px;padding:5px 10px;font-size:14px;color:#374151;"><span>📄 '+_pxEsc(f)+'</span><span style="color:#64748b;">02/05/2026 9:10</span><span style="color:#64748b;">128 KB</span></div>'; }).join('')
    : '<div style="padding:20px;text-align:center;color:#94a3b8;font-size:14px;">No items match your search.</div>';
  var opt = document.getElementById('pp_sa_opt'); if(opt) opt.style.display = (ext==='pdf') ? 'flex' : 'none';
}
function checkPptSaveAs(){
  _hidePopupError('pp_err_sa');
  var a = window._ppAns || {}, type = _pxV('pp_sa_type'), ext = _pxExt(type), nm = _pxV('pp_sa_name').trim();
  if(nm === ''){ _showPopupError('pp_err_sa','⚠️ Hãy nhập File name.'); return; }
  if(ext && nm.toLowerCase().slice(-(ext.length+1)) === '.'+ext) nm = nm.slice(0, nm.length-ext.length-1);
  var errors = [];
  if(a.fileName !== undefined && nm.toLowerCase() !== a.fileName.trim().toLowerCase()) errors.push('File name → "'+a.fileName+'"');
  if(a.fileType && type !== a.fileType) errors.push('Save as type → '+a.fileType);
  if(a.optimize !== undefined && ext==='pdf'){
    var r = document.querySelector('input[name="pp_sa_optim"]:checked');
    if(!r || r.value !== a.optimize) errors.push('Optimize for → '+a.optimize);
  }
  if(errors.length){ _showPopupError('pp_err_sa','❌ Chưa đúng! '+errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   4. PRINT
============================================================ */
var PPT_PRINT_LAYOUTS = ['Full Page Slides','Notes Pages','Outline','1 Slide','2 Slides','3 Slides','4 Slides Horizontal','4 Slides Vertical','6 Slides Horizontal','6 Slides Vertical','9 Slides Horizontal','9 Slides Vertical'];
var PPT_PRINT_BASE = ['Print All Slides','Print Selected Slides','Print Current Slide','Custom Range'];

function openPptPrint(step){
  var a = step.popupAnswer || {};
  window._ppAns = {
    printRange:a.printRange, customRange:a.customRange, copies:a.copies, printerName:a.printerName, layout:a.layout,
    collated:a.collated, color:a.color, frameSlides:a.frameSlides, scaleToFit:a.scaleToFit, highQuality:a.highQuality, printComments:a.printComments
  };
  var secs = []; try{ secs = XLWB.getSections(); }catch(e){}
  var box = _createPopupShell('Print');
  var sel = 'width:100%;font-size:14px;padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;box-sizing:border-box;background:#fff;';
  function chk(id,t){ return '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="'+id+'"> '+t+'</label>'; }
  var rangeOpts = PPT_PRINT_BASE.map(function(t){ return '<option value="'+_pxEsc(t)+'">'+_pxEsc(t)+'</option>'; }).join('')
    + (secs.length ? '<optgroup label="Sections">'+secs.map(function(n){ return '<option value="'+_pxEsc(n)+'">'+_pxEsc(n)+'</option>'; }).join('')+'</optgroup>' : '');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:600px;max-width:96%;gap:0;padding:12px 14px;font-size:14px;';
  body.innerHTML =
    '<div style="display:grid;grid-template-columns:1fr 200px;gap:16px;align-items:start;">'
   +  '<div style="display:flex;flex-direction:column;gap:8px;">'
   +    '<button class="pp-btn pp-btn-ok" style="align-self:flex-start;padding:8px 26px;font-size:16px;" onclick="checkPptPrint()">🖨 Print</button>'
   +    '<div style="display:flex;align-items:center;gap:8px;"><label>Copies:</label><input type="number" id="pp_pt_copies" min="1" value="1" style="width:60px;padding:4px 6px;border:1px solid #94a3b8;border-radius:3px;"></div>'
   +    '<div class="pp-group-title">Printer</div>'
   +    '<select id="pp_pt_printer" style="'+sel+'"><option>Microsoft Print to PDF</option><option>Send To OneNote 2016</option><option>Fax</option><option>HP LaserJet (offline)</option></select>'
   +    '<div class="pp-group-title">Settings</div>'
   +    '<select id="pp_pt_range" onchange="pp_ptToggleRange()" style="'+sel+'">'+rangeOpts+'</select>'
   +    '<input type="text" id="pp_pt_custom" placeholder="Slides: ví dụ 1-3,5" disabled class="pp-disabled" style="width:100%;padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;box-sizing:border-box;">'
   +    '<select id="pp_pt_layout" style="'+sel+'">'+PPT_PRINT_LAYOUTS.map(function(t){ return '<option>'+t+'</option>'; }).join('')+'</select>'
   +    '<select id="pp_pt_collated" style="'+sel+'"><option value="true">Collated  1,2,3  1,2,3  1,2,3</option><option value="false">Uncollated  1,1,1  2,2,2  3,3,3</option></select>'
   +    '<select id="pp_pt_color" style="'+sel+'"><option>Color</option><option>Grayscale</option><option>Pure Black and White</option></select>'
   +    '<div style="display:flex;flex-direction:column;gap:3px;border-top:1px solid #e2e8f0;padding-top:6px;">'
   +      '<div style="color:#2563eb;cursor:pointer;">Edit Header &amp; Footer</div>'
   +      chk('pp_pt_frame','Frame Slides')+chk('pp_pt_scale','Scale to Fit Paper')+chk('pp_pt_hq','High Quality')+chk('pp_pt_cmt','Print Comments and Ink Markup')
   +    '</div>'
   +  '</div>'
   +  '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;">'
   +    '<div id="pp_pt_prev" style="width:190px;height:107px;border:1px solid #94a3b8;background:#fff;box-shadow:1px 1px 6px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:13px;text-align:center;"></div>'
   +    '<div id="pp_pt_count" style="font-size:14px;color:#374151;"></div>'
   +  '</div>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_pt" style="margin-top:8px;"></div>'
   +'<div class="pp-btn-row" style="margin-top:8px;"><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body); _pxTop(box);
  pp_ptToggleRange();
}
/* Số Slide sẽ in (xem trước) */
function _ptCount(rangeVal, custom){
  var st = null; try{ st = XLWB.getState(); }catch(e){}
  var n = st ? st.slides.length : 0;
  if(rangeVal === 'Print All Slides') return n;
  if(rangeVal === 'Print Selected Slides') return 1;
  if(rangeVal === 'Print Current Slide') return 1;
  if(rangeVal === 'Custom Range'){
    var c = 0; String(custom||'').split(',').forEach(function(p){
      var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if(m){ var lo = +m[1], hi = m[2] ? +m[2] : lo; if(hi>=lo) c += hi-lo+1; }
    }); return Math.min(c, n);
  }
  return st ? st.slides.filter(function(s){ return s.section === rangeVal; }).length : 0;   /* tên Section */
}
function pp_ptToggleRange(){
  var v = _pxV('pp_pt_range'), inp = document.getElementById('pp_pt_custom'), on = (v === 'Custom Range');
  inp.disabled = !on; inp.className = on ? '' : 'pp-disabled'; if(!on) inp.value = '';
  var n = _ptCount(v, ''), prev = document.getElementById('pp_pt_prev'), cnt = document.getElementById('pp_pt_count');
  prev.textContent = on ? 'Nhập các Slide cần in' : (n + ' Slide sẽ được in');
  cnt.textContent = on ? '' : ('1 of ' + n);
  if(!inp._b){ inp._b = true; inp.addEventListener('input', function(){ var k = _ptCount('Custom Range', inp.value); prev.textContent = k + ' Slide sẽ được in'; cnt.textContent = '1 of ' + k; }); }
}
function checkPptPrint(){
  _hidePopupError('pp_err_pt');
  var a = window._ppAns || {}, errors = [];
  var range = _pxV('pp_pt_range'), copies = parseInt(_pxV('pp_pt_copies'));
  if(a.printRange !== undefined && range !== a.printRange) errors.push('Slides range → '+a.printRange);
  if(a.printRange === 'Custom Range' && a.customRange !== undefined && _pxV('pp_pt_custom').replace(/\s/g,'') !== String(a.customRange).replace(/\s/g,'')) errors.push('Slides → "'+a.customRange+'"');
  if(a.copies !== undefined && (isNaN(copies) || copies !== a.copies)) errors.push('Copies → '+a.copies);
  if(a.printerName && _pxV('pp_pt_printer') !== a.printerName) errors.push('Printer → '+a.printerName);
  if(a.layout && _pxV('pp_pt_layout') !== a.layout) errors.push('Print Layout → '+a.layout);
  if(a.collated !== undefined && (_pxV('pp_pt_collated') === 'true') !== a.collated) errors.push('Collated → '+(a.collated?'Collated':'Uncollated'));
  if(a.color && _pxV('pp_pt_color') !== a.color) errors.push('Color → '+a.color);
  [['frameSlides','pp_pt_frame','Frame Slides'],['scaleToFit','pp_pt_scale','Scale to Fit Paper'],['highQuality','pp_pt_hq','High Quality'],['printComments','pp_pt_cmt','Print Comments and Ink Markup']].forEach(function(r){
    if(a[r[0]] !== undefined && _pxC(r[1]) !== a[r[0]]) errors.push(r[2]+' → '+(a[r[0]]?'tick':'bỏ tick'));
  });
  if(errors.length){ _showPopupError('pp_err_pt','❌ Chưa đúng! '+errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   mos-ppt-popups-p2.js — POPUP MỚI cho Project 2, 3, 4 (PowerPoint)
   NẠP SAU mos-ppt-popups.js (dùng lại _pxEsc / _pxTop / _pxV / _pxC của file đó).
   popupType:
     'ppt-slidesize'          Slide Size (Width/Height + Maximize/Ensure Fit)     [P2-Q1]
     'ppt-customshow'         Custom Shows -> Define Custom Show                   [P2-Q2]
     'ppt-option-save'        PowerPoint Options > Save (Embed fonts)              [P2-Q3]
     'ppt-clickright-slide'   Click phải Slide ở ngăn trái -> menu đầy đủ          [P2-Q7]
     'ppt-rename-section'     Rename Section                                       [P2-Q7]
     'ppt-check-issues'       Document Inspector (PowerPoint)                      [P2-Q8]
     'ppt-audio-option'       Playback > Audio Options                             [P2-Q5]
     'ppt-timing'             Transitions > Timing (Sound, Duration, Apply To All) [P3-Q6]
     'ppt-hyperlink'          Insert Hyperlink (4 mục)                             [P4-Q2]
     'ppt-table-style-options' Table Style Options                                 [P4-Q4]
   Chỉ khai báo mục cần chấm trong popupAnswer — mục không khai báo sẽ bỏ qua.
   ============================================================ */
(function(){
  var _old = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType && PPT2_POP[step.popupType]){ PPT2_POP[step.popupType](step); return; }
    return _old.apply(this, arguments);
  };
})();

var PPT2_POP = {
  'ppt-slidesize':p2SlideSize, 'ppt-customshow':p2CustomShow, 'ppt-option-save':p2OptionSave,
  'ppt-clickright-slide':p2ClickRight, 'ppt-rename-section':p2RenameSection, 'ppt-check-issues':p2CheckIssues,
  'ppt-audio-option':p2AudioOption, 'ppt-timing':p2Timing, 'ppt-hyperlink':p2Hyperlink, 'ppt-table-style-options':p2TableStyle
};

/* ---------- tiện ích ---------- */
function p2Shell(title, html, minW){
  var box = _createPopupShell(title), b = document.createElement('div');
  b.className = 'mos-popup-body'; b.style.cssText = 'min-width:'+(minW||420)+'px;max-width:96%;gap:8px;padding:12px 14px;font-size:14px;';
  b.innerHTML = html; box.appendChild(b); _pxTop(box);
  b.querySelectorAll('label,input,select,button,textarea').forEach(function(e){ e.style.fontSize = '14px'; });
  return b;
}
function p2Slides(){ try{ return XLWB.getState().slides; }catch(e){ return []; } }
function p2SlideLabel(s){
  var t = (s.objects||[]).filter(function(o){ return o.name.indexOf('Title')===0 && o.text; })[0];
  return s.name + (t ? ' — '+t.text : '');
}
function p2Err(id, errors){ _showPopupError(id, '❌ Chưa đúng! '+errors.join(' | ')); }
var P2_INP = 'padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;box-sizing:border-box;';
function p2Chk(id, t){ return '<label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="'+id+'"> '+t+'</label>'; }

/* ============================================================
   1. SLIDE SIZE
   popupAnswer:{ width:8, height:11, fit:'Ensure Fit', sizedFor:'Custom' }   (đơn vị inch)
============================================================ */
function p2SlideSize(step){
  var a = step.popupAnswer || {}; window._ppAns = { width:a.width, height:a.height, fit:a.fit, sizedFor:a.sizedFor };
  var b = p2Shell('Slide Size',
     '<div style="display:grid;grid-template-columns:140px 1fr;gap:8px;align-items:center;">'
    +'<label>Slides sized for:</label><select id="p2ss_for" style="'+P2_INP+'"><option>Widescreen</option><option>On-screen Show (4:3)</option><option>Letter Paper (8.5x11 in)</option><option>A4 Paper (210x297 mm)</option><option>Custom</option></select>'
    +'<label>Width:</label><div><input type="number" step="0.01" id="p2ss_w" value="13.33" style="'+P2_INP+'width:90px;"> in</div>'
    +'<label>Height:</label><div><input type="number" step="0.01" id="p2ss_h" value="7.5" style="'+P2_INP+'width:90px;"> in</div>'
    +'<label>Orientation:</label><span><label><input type="radio" name="p2ss_or" checked> Portrait</label> &nbsp;<label><input type="radio" name="p2ss_or"> Landscape</label></span></div>'
    +'<div id="p2ss_fit" style="display:none;border:1px solid #cbd5e1;background:#f8fafc;border-radius:4px;padding:10px;">'
    +'<div style="margin-bottom:8px;">Bạn đang đổi kích thước Slide. Chọn cách điều chỉnh nội dung:</div>'
    +'<button class="pp-btn" onclick="p2ssFit(\'Maximize\')">Maximize</button> <button class="pp-btn" onclick="p2ssFit(\'Ensure Fit\')">Ensure Fit</button></div>'
    +'<div class="pp-error" id="p2ss_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" id="p2ss_ok" onclick="p2ssOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>');
}
function p2ssOk(){
  _hidePopupError('p2ss_err'); var a = window._ppAns||{}, e = [];
  var w = parseFloat(_pxV('p2ss_w')), h = parseFloat(_pxV('p2ss_h'));
  if(a.sizedFor && _pxV('p2ss_for') !== a.sizedFor) e.push('Slides sized for → '+a.sizedFor);
  if(a.width !== undefined && (isNaN(w) || Math.abs(w-a.width) > 0.01)) e.push('Width → '+a.width+'"');
  if(a.height !== undefined && (isNaN(h) || Math.abs(h-a.height) > 0.01)) e.push('Height → '+a.height+'"');
  if(e.length){ p2Err('p2ss_err', e); return; }
  document.getElementById('p2ss_fit').style.display = 'block'; document.getElementById('p2ss_ok').disabled = true;
}
function p2ssFit(v){
  var a = window._ppAns||{};
  if(a.fit && v !== a.fit){ p2Err('p2ss_err', ['Chọn → '+a.fit]); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   2. CUSTOM SHOWS
   popupAnswer:{ name:'OnlyShow', slides:[2,3,5] }   (số thứ tự Slide, đúng thứ tự thêm vào)
============================================================ */
function p2CustomShow(step){
  var a = step.popupAnswer || {}; window._ppAns = { name:a.name, slides:a.slides };
  window._p2cs = { right:[], made:null };
  var left = p2Slides().map(function(s,i){
    return '<label style="display:flex;gap:6px;padding:2px 4px;"><input type="checkbox" class="p2cs_l" value="'+(i+1)+'"> '+(i+1)+'. '+_pxEsc(p2SlideLabel(s))+'</label>'; }).join('');
  p2Shell('Custom Shows',
     '<div id="p2cs_main"><div style="margin-bottom:4px;">Custom shows:</div>'
    +'<div id="p2cs_list" style="border:1px solid #94a3b8;background:#fff;min-height:90px;padding:4px;color:#94a3b8;">(chưa có)</div>'
    +'<div style="display:flex;gap:6px;margin-top:8px;"><button class="pp-btn" onclick="p2csNew()">New...</button><button class="pp-btn" disabled>Edit...</button><button class="pp-btn" disabled>Remove</button><button class="pp-btn" disabled>Copy</button>'
    +'<span style="margin-left:auto;display:flex;gap:6px;"><button class="pp-btn pp-btn-ok" onclick="p2csClose()">Close</button></span></div></div>'
    +'<div id="p2cs_def" style="display:none;"><div style="font-weight:bold;margin-bottom:6px;">Define Custom Show</div>'
    +'<div style="display:grid;grid-template-columns:130px 1fr;gap:6px;align-items:center;margin-bottom:8px;"><label>Slide show name:</label><input type="text" id="p2cs_name" value="Custom Show 1" style="'+P2_INP+'"></div>'
    +'<div style="display:grid;grid-template-columns:1fr 90px 1fr;gap:8px;align-items:start;">'
    +'<div><div>Slides in presentation:</div><div style="border:1px solid #94a3b8;background:#fff;height:150px;overflow:auto;">'+left+'</div></div>'
    +'<div style="display:flex;flex-direction:column;gap:6px;padding-top:24px;"><button class="pp-btn" onclick="p2csAdd()">Add &gt;&gt;</button><button class="pp-btn" onclick="p2csRemove()">&lt;&lt; Remove</button></div>'
    +'<div><div>Slides in custom show:</div><div id="p2cs_right" style="border:1px solid #94a3b8;background:#fff;height:150px;overflow:auto;"></div></div></div>'
    +'<div class="pp-btn-row" style="margin-top:8px;"><button class="pp-btn pp-btn-ok" onclick="p2csDefOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="p2csDefCancel()">Cancel</button></div></div>'
    +'<div class="pp-error" id="p2cs_err"></div>', 560);
}
function p2csNew(){ _hidePopupError('p2cs_err'); document.getElementById('p2cs_main').style.display='none'; document.getElementById('p2cs_def').style.display='block'; }
function p2csDefCancel(){ document.getElementById('p2cs_def').style.display='none'; document.getElementById('p2cs_main').style.display='block'; }
function p2csAdd(){
  var s = window._p2cs, picked = [];
  document.querySelectorAll('.p2cs_l:checked').forEach(function(c){ picked.push(+c.value); c.checked = false; });
  picked.forEach(function(n){ if(s.right.indexOf(n) < 0) s.right.push(n); }); p2csDraw();
}
function p2csRemove(){ var s = window._p2cs; s.right = s.right.filter(function(n){ return !s.sel || s.sel !== n; }); s.sel = null; p2csDraw(); }
function p2csDraw(){
  var s = window._p2cs, sl = p2Slides();
  document.getElementById('p2cs_right').innerHTML = s.right.map(function(n,i){
    return '<div onclick="window._p2cs.sel='+n+';p2csDraw()" style="padding:2px 6px;cursor:pointer;'+(s.sel===n?'background:#dbeafe;':'')+'">'+(i+1)+'. '+_pxEsc(sl[n-1] ? p2SlideLabel(sl[n-1]) : n)+'</div>'; }).join('');
}
function p2csDefOk(){
  _hidePopupError('p2cs_err'); var a = window._ppAns||{}, s = window._p2cs, nm = _pxV('p2cs_name').trim(), e = [];
  if(nm === ''){ _showPopupError('p2cs_err','⚠️ Hãy nhập tên Slide show.'); return; }
  if(a.name !== undefined && nm.toLowerCase() !== a.name.toLowerCase()) e.push('Slide show name → "'+a.name+'"');
  if(a.slides && JSON.stringify(s.right) !== JSON.stringify(a.slides)) e.push('Slides in custom show → '+a.slides.join(', '));
  if(e.length){ p2Err('p2cs_err', e); return; }
  s.made = nm; p2csDefCancel();
  var l = document.getElementById('p2cs_list'); l.style.color = '#222'; l.textContent = nm;
}
function p2csClose(){
  if(!window._p2cs.made){ _showPopupError('p2cs_err','⚠️ Chưa tạo Custom Show — bấm New... để tạo.'); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   3. OPTIONS > SAVE  (Embed fonts)
   popupAnswer:{ embedFonts:true, embedMode:'only' }   // embedMode: 'only' | 'all'
============================================================ */
function p2OptionSave(step){
  var a = step.popupAnswer || {}; window._ppAns = { embedFonts:a.embedFonts, embedMode:a.embedMode, autoRecover:a.autoRecover };
  p2Shell('PowerPoint Options — Save',
     '<div style="display:grid;grid-template-columns:130px 1fr;gap:10px;min-height:260px;"><div style="border-right:1px solid #e2e8f0;background:#f8fafc;font-size:14px;color:#374151;">'
    +['General','Proofing','<b style="background:#dbeafe;display:block;color:#1d4ed8;">Save</b>','Language','Ease of Access','Advanced','Customize Ribbon'].map(function(x){ return '<div style="padding:6px 10px;">'+x+'</div>'; }).join('')+'</div>'
    +'<div style="display:flex;flex-direction:column;gap:6px;">'
    +'<div class="pp-group-title" style="margin-top:0;">Save presentations</div>'
    +'<div style="display:grid;grid-template-columns:190px 1fr;gap:6px;align-items:center;"><label>Save files in this format:</label><select style="'+P2_INP+'"><option>PowerPoint Presentation (*.pptx)</option></select></div>'
    +p2Chk('p2os_ar','Save AutoRecover information every 10 minutes')
    +'<div class="pp-group-title">Preserve fidelity when sharing this presentation</div>'
    +p2Chk('p2os_emb','Embed fonts in the file')
    +'<div id="p2os_modes" style="margin-left:22px;opacity:.45;pointer-events:none;display:flex;flex-direction:column;gap:4px;">'
    +'<label><input type="radio" name="p2os_m" value="only"> Embed only the characters used in the presentation (best for reducing file size)</label>'
    +'<label><input type="radio" name="p2os_m" value="all"> Embed all characters (best for editing by other people)</label></div></div></div>'
    +'<div class="pp-error" id="p2os_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="p2osOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 620);
  document.getElementById('p2os_ar').checked = true;
  document.getElementById('p2os_emb').addEventListener('change', function(){
    var m = document.getElementById('p2os_modes'), on = this.checked; m.style.opacity = on ? '1' : '.45'; m.style.pointerEvents = on ? 'auto' : 'none'; });
}
function p2osOk(){
  _hidePopupError('p2os_err'); var a = window._ppAns||{}, e = [];
  var emb = _pxC('p2os_emb'), m = document.querySelector('input[name="p2os_m"]:checked'); m = m ? m.value : '';
  if(a.embedFonts !== undefined && emb !== a.embedFonts) e.push('Embed fonts in the file → '+(a.embedFonts?'tick':'bỏ tick'));
  if(a.embedMode && m !== a.embedMode) e.push(a.embedMode==='only' ? 'Embed only the characters used in the presentation' : 'Embed all characters');
  if(a.autoRecover !== undefined && _pxC('p2os_ar') !== a.autoRecover) e.push('AutoRecover → '+(a.autoRecover?'tick':'bỏ tick'));
  if(e.length){ p2Err('p2os_err', e); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   4. CLICK PHẢI SLIDE (ngăn trái)
   popupAnswer:{ targetSlide:'Slide 4', command:'Add Section', menuItems:[...tùy chọn] }
============================================================ */
var P2_SLIDE_MENU = ['Cut','Copy','Paste Options:','New Slide','Duplicate Slide','Delete Slide','Add Section','Layout','Reset Slide','Format Background...','Photo Album...','Hide Slide'];
function p2ClickRight(step){
  var a = step.popupAnswer || {}; window._ppAns = { targetSlide:a.targetSlide, command:a.command, items:a.menuItems || P2_SLIDE_MENU };
  window._p2crDone = false;
  var rows = p2Slides().map(function(s,i){
    return '<div class="p2cr_row" data-n="'+_pxEsc(s.name)+'" style="display:flex;gap:6px;padding:4px 6px;margin-bottom:4px;border:2px solid transparent;cursor:pointer;">'
      +'<span style="min-width:16px;text-align:right;color:#555;">'+(i+1)+'</span><div style="flex:1;border:1px solid #94a3b8;background:#fff;padding:6px 8px;font-size:13px;">'+_pxEsc(p2SlideLabel(s))+'</div></div>'; }).join('');
  var b = p2Shell('Microsoft PowerPoint — Slide',
     '<div style="font-size:14px;background:#f3f4f6;border:1px solid #d1d5db;border-radius:4px;padding:6px 10px;">👉 <b>Click phải chuột</b> vào Slide trong ngăn bên trái, chọn đúng lệnh theo yêu cầu.</div>'
    +'<div style="background:#e6e6e6;border:1px solid #bbb;max-height:260px;overflow-y:auto;padding:8px;">'+rows+'</div><div class="pp-error" id="p2cr_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="p2crClose()">Cancel</button></div>', 460);
  b.querySelectorAll('.p2cr_row').forEach(function(r){
    r.addEventListener('click', function(){ b.querySelectorAll('.p2cr_row').forEach(function(x){ x.style.borderColor='transparent'; }); r.style.borderColor = '#b7472a'; });
    r.addEventListener('contextmenu', function(e){ e.preventDefault(); if(window._p2crDone) return; r.style.borderColor = '#b7472a'; _hidePopupError('p2cr_err'); p2crMenu(e.clientX, e.clientY, r.dataset.n); });
  });
  document.addEventListener('click', p2crClose);
}
function p2crClose(){ var m = document.getElementById('p2cr_menu'); if(m) m.remove(); }
function p2crMenu(x, y, slide){
  p2crClose(); var a = window._ppAns||{}, m = document.createElement('div'); m.id = 'p2cr_menu';
  m.style.cssText = 'position:fixed;left:'+x+'px;top:'+y+'px;background:#fff;border:1px solid #999;box-shadow:2px 2px 6px rgba(0,0,0,.3);z-index:100000;font:14px Arial;min-width:190px;';
  a.items.forEach(function(it){
    var d = document.createElement('div'); d.textContent = it; d.style.cssText = 'padding:5px 14px;cursor:pointer;';
    d.onmouseenter = function(){ d.style.background = '#e8f1fb'; }; d.onmouseleave = function(){ d.style.background = ''; };
    d.addEventListener('click', function(ev){
      ev.stopPropagation(); p2crClose();
      if(a.command && it !== a.command){ _showPopupError('p2cr_err','❌ Sai! Lệnh "'+it+'" không phải lệnh cần chọn. Hãy chọn: '+a.command); return; }
      if(a.targetSlide && slide !== a.targetSlide){ _showPopupError('p2cr_err','❌ Sai Slide! Hãy click phải vào: '+a.targetSlide); return; }
      window._p2crDone = true; document.removeEventListener('click', p2crClose); closeMosPopup(); checkCorrect();
    });
    m.appendChild(d);
  });
  document.body.appendChild(m);
}

/* ============================================================
   5. RENAME SECTION
   popupAnswer:{ oldName:'Untitled Section', newName:'Focus' }
============================================================ */
function p2RenameSection(step){
  var a = step.popupAnswer || {}; window._ppAns = { newName:a.newName };
  p2Shell('Rename Section',
     '<label>Section name:</label><input type="text" id="p2rs_name" value="'+_pxEsc(a.oldName || 'Untitled Section')+'" style="width:100%;'+P2_INP+'">'
    +'<div class="pp-error" id="p2rs_err"></div><div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="p2rsOk()">Rename</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 340);
  var i = document.getElementById('p2rs_name'); setTimeout(function(){ i.focus(); i.select(); }, 30);
  i.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); p2rsOk(); } });
}
function p2rsOk(){
  _hidePopupError('p2rs_err'); var a = window._ppAns||{}, v = _pxV('p2rs_name').trim();
  if(v === ''){ _showPopupError('p2rs_err','⚠️ Hãy nhập tên Section.'); return; }
  if(a.newName !== undefined && v !== a.newName){ _showPopupError('p2rs_err','❌ Chưa đúng! Section name → "'+a.newName+'"'); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   6. DOCUMENT INSPECTOR (PowerPoint)
   popupAnswer:{ found:['comments','docProps'], mustCheck:[], mustRemove:['comments','docProps'] }
============================================================ */
var P2_DI = [
  ['comments','Comments and Annotations','Inspects the presentation for comments and ink annotations.'],
  ['docProps','Document Properties and Personal Information','Inspects for hidden metadata or personal information saved with the presentation.'],
  ['customXml','Custom XML Data','Inspects for custom XML data stored with this presentation.'],
  ['addins','Content Add-ins','Inspects for Content add-ins saved in the presentation.'],
  ['taskpane','Task Pane Add-ins','Inspects for Task Pane add-ins saved in the presentation.'],
  ['embedded','Embedded Documents','Inspects for embedded documents, which may include information not visible.'],
  ['macros','Macros, Forms, and ActiveX Controls','Inspects for macros, forms, and ActiveX controls.'],
  ['invisible','Invisible On-slide Content','Inspects for objects that are not visible because they have been formatted as invisible.'],
  ['offslide','Off-slide Content','Inspects for objects that are placed off the slide.'],
  ['notes','Presentation Notes','Inspects for notes in the presentation.']
];
var P2_DI_TXT = { comments:'The following items were found: comments.', docProps:'The following document information was found: Author, Last modified by.' };
function p2CheckIssues(step){
  var a = step.popupAnswer || {}, f = {}; (a.found || ['comments','docProps']).forEach(function(k){ f[k] = 1; });
  window._ppAns = { mustCheck:a.mustCheck || [], mustRemove:a.mustRemove || [] };
  window._p2di = { found:f, removed:{}, inspected:false, res:{} };
  try{ if(f.docProps){ XLWB.setProp('Author', a.author || 'Dell 15.6'); XLWB.setProp('LastModifiedBy', a.lastModifiedBy || 'Dell 15.6'); } }catch(e){}
  p2Shell('Document Inspector',
     '<div style="color:#374151;">To check the presentation for the selected content, click Inspect.</div>'
    +'<div id="p2di_list" style="max-height:300px;overflow-y:auto;border:1px solid #e2e8f0;"></div><div class="pp-error" id="p2di_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" id="p2di_btn" onclick="p2diInspect()">Inspect</button><button class="pp-btn pp-btn-cancel" onclick="p2diClose()">Close</button></div>', 540);
  p2diDraw(true);
}
function p2diChecked(){ var o = {}; P2_DI.forEach(function(it){ var e = document.getElementById('p2di_'+it[0]); o[it[0]] = e ? e.checked : true; }); return o; }
function p2diDraw(first){
  var s = window._p2di, chk = first ? {} : p2diChecked(), h = '';
  P2_DI.forEach(function(it){
    var k = it[0], on = first ? true : chk[k], r = s.res[k];
    h += '<div style="padding:5px 12px;border-bottom:1px solid #f1f5f9;"><label style="display:flex;gap:8px;"><input type="checkbox" id="p2di_'+k+'"'+(on?' checked':'')+'><div><b style="color:#1e3a5f;">'+it[1]+'</b><div style="font-size:13px;color:#64748b;">'+it[2]+'</div></div></label>';
    if(r === 'found') h += '<div style="margin:6px 0 2px 22px;padding:5px 8px;background:#fef3c7;border:1px solid #fde68a;border-radius:4px;display:flex;justify-content:space-between;gap:8px;"><span style="font-size:13px;color:#92400e;">⚠ '+_pxEsc(P2_DI_TXT[k]||'Items were found.')+'</span><button class="pp-btn pp-btn-ok" onclick="p2diRemove(\''+k+'\')">Remove All</button></div>';
    else if(r === 'clean') h += '<div style="margin:6px 0 2px 22px;font-size:13px;color:#16a34a;">✔ No items were found.</div>';
    else if(r === 'removed') h += '<div style="margin:6px 0 2px 22px;font-size:13px;color:#16a34a;">✔ Removed.</div>';
    h += '</div>';
  });
  document.getElementById('p2di_list').innerHTML = h; document.getElementById('p2di_btn').textContent = s.inspected ? 'Reinspect' : 'Inspect';
}
function p2diInspect(){
  _hidePopupError('p2di_err'); var s = window._p2di, a = window._ppAns, c = p2diChecked(), e = [];
  a.mustCheck.forEach(function(k){ if(!c[k]) e.push('Tick chọn: '+k); });
  if(!Object.keys(c).some(function(k){ return c[k]; })) e.push('Chọn ít nhất một mục để kiểm tra');
  if(e.length){ p2Err('p2di_err', e); return; }
  s.inspected = true; s.res = {};
  Object.keys(c).forEach(function(k){ if(c[k]) s.res[k] = (s.found[k] && !s.removed[k]) ? 'found' : (s.removed[k] ? 'removed' : 'clean'); });
  p2diDraw(false);
}
function p2diRemove(k){
  var s = window._p2di;
  try{ if(k === 'docProps'){ XLWB.setProp('Author',''); XLWB.setProp('LastModifiedBy',''); } if(k === 'comments') XLWB.setProp('CommentsRemoved','1'); }catch(e){}
  s.removed[k] = true; s.res[k] = 'removed'; p2diDraw(false);
}
function p2diClose(){
  _hidePopupError('p2di_err'); var s = window._p2di, a = window._ppAns, e = [];
  if(!s.inspected) e.push('Chưa nhấn Inspect');
  a.mustRemove.forEach(function(k){ if(!s.removed[k]) e.push('Chưa Remove All: '+k); });
  if(e.length){ p2Err('p2di_err', e); return; }
  closeMosPopup(); setTimeout(function(){ checkCorrect(); }, 0);
}

/* ============================================================
   7. AUDIO OPTIONS (Playback)
   popupAnswer:{ start:'Automatically', hideDuringShow:true, playAcross:false, loop:false, rewind:false, volume:'Medium' }
============================================================ */
function p2AudioOption(step){
  var a = step.popupAnswer || {};
  window._ppAns = { start:a.start, hideDuringShow:a.hideDuringShow, playAcross:a.playAcross, loop:a.loop, rewind:a.rewind, volume:a.volume };
  p2Shell('Playback — Audio Options',
     '<div style="display:grid;grid-template-columns:110px 1fr;gap:8px;align-items:center;">'
    +'<label>Volume:</label><select id="p2au_vol" style="'+P2_INP+'"><option>Low</option><option selected>Medium</option><option>High</option><option>Mute</option></select>'
    +'<label>Start:</label><select id="p2au_start" style="'+P2_INP+'"><option>In Click Sequence</option><option>Automatically</option><option>When Clicked On</option></select></div>'
    +'<div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;">'+p2Chk('p2au_across','Play Across Slides')+p2Chk('p2au_loop','Loop until Stopped')+p2Chk('p2au_hide','Hide During Show')+p2Chk('p2au_rew','Rewind after Playing')+'</div>'
    +'<div class="pp-error" id="p2au_err"></div><div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="p2auOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 380);
}
function p2auOk(){
  _hidePopupError('p2au_err'); var a = window._ppAns||{}, e = [];
  if(a.start && _pxV('p2au_start') !== a.start) e.push('Start → '+a.start);
  if(a.volume && _pxV('p2au_vol') !== a.volume) e.push('Volume → '+a.volume);
  [['hideDuringShow','p2au_hide','Hide During Show'],['playAcross','p2au_across','Play Across Slides'],['loop','p2au_loop','Loop until Stopped'],['rewind','p2au_rew','Rewind after Playing']].forEach(function(r){
    if(a[r[0]] !== undefined && _pxC(r[1]) !== a[r[0]]) e.push(r[2]+' → '+(a[r[0]]?'tick':'bỏ tick')); });
  if(e.length){ p2Err('p2au_err', e); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   8. TIMING (Transitions)
   popupAnswer:{ applyAll:true, sound:'[No Sound]', duration:3, advanceClick:true, advanceAfter:null }
============================================================ */
function p2Timing(step){
  var a = step.popupAnswer || {};
  window._ppAns = { applyAll:a.applyAll, sound:a.sound, duration:a.duration, advanceClick:a.advanceClick, advanceAfter:a.advanceAfter };
  p2Shell('Transitions — Timing',
     '<div style="display:grid;grid-template-columns:130px 1fr;gap:8px;align-items:center;">'
    +'<label>Sound:</label><select id="p2tm_sound" style="'+P2_INP+'"><option>[No Sound]</option><option>[Stop Previous Sound]</option><option>Applause</option><option>Camera</option><option>Chime</option><option>Drum Roll</option><option>Wind</option></select>'
    +'<label>Duration:</label><input type="text" id="p2tm_dur" value="01.00" style="'+P2_INP+'width:90px;">'
    +'<label>Advance Slide:</label><div style="display:flex;flex-direction:column;gap:4px;">'+p2Chk('p2tm_click','On Mouse Click')
    +'<label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="p2tm_afterchk"> After: <input type="text" id="p2tm_after" value="00:00.00" style="'+P2_INP+'width:90px;"></label></div></div>'
    +'<div class="pp-error" id="p2tm_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="p2tmApply()">Apply To All</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 420);
  document.getElementById('p2tm_click').checked = true;
}
function p2tmApply(){
  _hidePopupError('p2tm_err'); var a = window._ppAns||{}, e = [], d = parseFloat(_pxV('p2tm_dur'));
  if(a.sound && _pxV('p2tm_sound') !== a.sound) e.push('Sound → '+a.sound);
  if(a.duration !== undefined && (isNaN(d) || Math.abs(d-a.duration) > 0.001)) e.push('Duration → '+a.duration);
  if(a.advanceClick !== undefined && _pxC('p2tm_click') !== a.advanceClick) e.push('On Mouse Click → '+(a.advanceClick?'tick':'bỏ tick'));
  if(a.advanceAfter !== undefined && a.advanceAfter !== null){
    if(!_pxC('p2tm_afterchk') || _pxV('p2tm_after').trim() !== a.advanceAfter) e.push('After → '+a.advanceAfter);
  } else if(a.advanceAfter === null && _pxC('p2tm_afterchk')) e.push('Advance After → bỏ tick');
  if(e.length){ p2Err('p2tm_err', e); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   9. INSERT HYPERLINK (PowerPoint)
   popupAnswer:{ tab:'existing'|'place'|'create'|'email', textToDisplay:'More information',
                 address:'https://www.pepsico.com', place:'Slide 3', newName:'Notes.pptx', editNow:false,
                 email:'a@b.com', subject:'Hello', screenTip:'' }
============================================================ */
var P2_HL_TABS = [['existing','📄 Existing File<br>or Web Page'],['place','📌 Place in This<br>Document'],['create','📝 Create New<br>Document'],['email','✉️ E-mail<br>Address']];
function p2Hyperlink(step){
  var a = step.popupAnswer || {}, sel = {sheet:'', obj:undefined}; try{ sel = XLWB.getSelection(); }catch(e){}
  var o = null; try{ o = XLWB.getObject(sel.sheet, sel.obj); }catch(e){}
  window._ppAns = a; window._p2hl = { tab:'existing', sheet:sel.sheet, obj:sel.obj, text:o ? (o.text||'') : '', pick:'' };
  var btns = P2_HL_TABS.map(function(t){ return '<button id="p2hl_t_'+t[0]+'" onclick="p2hlTab(\''+t[0]+'\')" style="text-align:left;padding:6px 8px;border:1px solid #e2e8f0;border-radius:4px;font-size:13px;cursor:pointer;background:#f8fafc;margin-bottom:4px;">'+t[1]+'</button>'; }).join('');
  p2Shell('Insert Hyperlink',
     '<div style="display:grid;grid-template-columns:130px 1fr;gap:10px;align-items:start;"><div style="display:flex;flex-direction:column;"><div style="font-weight:bold;border-bottom:1px solid #cbd5e1;margin-bottom:4px;">Link to:</div>'+btns+'</div>'
    +'<div id="p2hl_c" style="display:flex;flex-direction:column;gap:8px;"></div></div><div class="pp-error" id="p2hl_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn">ScreenTip...</button><button class="pp-btn pp-btn-ok" onclick="p2hlOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 620);
  p2hlTab('existing');
}
function p2hlTab(t){
  var s = window._p2hl; s.tab = t; _hidePopupError('p2hl_err');
  P2_HL_TABS.forEach(function(x){ var b = document.getElementById('p2hl_t_'+x[0]), on = x[0] === t; b.style.background = on ? '#dbeafe' : '#f8fafc'; b.style.borderColor = on ? '#2563eb' : '#e2e8f0'; b.style.fontWeight = on ? 'bold' : 'normal'; });
  function lab(x){ return '<label style="display:block;margin-bottom:3px;">'+x+'</label>'; }
  var disp = '<div>'+lab('Text to display:')+'<input type="text" id="p2hl_text" value="'+_pxEsc(s.text)+'" style="width:100%;'+P2_INP+'"></div>', h = '';
  if(t === 'existing') h = disp+'<div style="display:grid;grid-template-columns:110px 1fr;gap:8px;"><div style="border:1px solid #94a3b8;background:#fff;min-height:90px;">'
    +['Current Folder','Browsed Pages','Recent Files'].map(function(x){ return '<div style="padding:5px 8px;font-size:13px;">'+x+'</div>'; }).join('')+'</div><div style="border:1px solid #94a3b8;background:#fff;min-height:90px;"></div></div>'
    +'<div>'+lab('Address:')+'<input type="text" id="p2hl_addr" placeholder="https:// hoặc đường dẫn file..." style="width:100%;'+P2_INP+'"></div>';
  else if(t === 'place') h = disp+'<div>'+lab('Select a place in this document:')+'<div style="border:1px solid #94a3b8;background:#fff;max-height:160px;overflow:auto;padding:4px 0;">'
    +['First Slide','Last Slide','Next Slide','Previous Slide'].map(function(x){ return '<div class="p2hl_pl" data-n="'+x+'" style="padding:3px 22px;cursor:pointer;">'+x+'</div>'; }).join('')
    +'<div style="padding:3px 10px;">📂 Slide Titles</div>'+p2Slides().map(function(sl){ return '<div class="p2hl_pl" data-n="'+_pxEsc(sl.name)+'" style="padding:3px 30px;cursor:pointer;">'+_pxEsc(p2SlideLabel(sl))+'</div>'; }).join('')+'</div></div>';
  else if(t === 'create') h = disp+'<div>'+lab('Name of new document:')+'<input type="text" id="p2hl_new" style="width:100%;'+P2_INP+'"></div>'
    +'<div>'+lab('When to edit:')+'<label style="display:block;"><input type="radio" name="p2hl_ed" value="later"> Edit the new document later</label><label style="display:block;"><input type="radio" name="p2hl_ed" value="now"> Edit the new document now</label></div>';
  else h = disp+'<div>'+lab('E-mail address:')+'<input type="text" id="p2hl_mail" style="width:100%;'+P2_INP+'"></div><div>'+lab('Subject:')+'<input type="text" id="p2hl_subj" style="width:100%;'+P2_INP+'"></div>';
  var c = document.getElementById('p2hl_c'); c.innerHTML = h;
  c.querySelectorAll('.p2hl_pl').forEach(function(d){ d.onclick = function(){ s.pick = d.dataset.n; c.querySelectorAll('.p2hl_pl').forEach(function(x){ x.style.background=''; }); d.style.background = '#dbeafe'; }; });
}
function p2hlOk(){
  _hidePopupError('p2hl_err'); var a = window._ppAns||{}, s = window._p2hl, t = s.tab, e = [], link = '';
  function same(x,y){ return String(x).trim().toLowerCase() === String(y).trim().toLowerCase(); }
  if(a.tab && t !== a.tab){ var nm = {existing:'Existing File or Web Page',place:'Place in This Document',create:'Create New Document',email:'E-mail Address'}; _showPopupError('p2hl_err','❌ Chưa đúng! Link to → '+nm[a.tab]); return; }
  if(a.textToDisplay !== undefined && !same(_pxV('p2hl_text'), a.textToDisplay)) e.push('Text to display → "'+a.textToDisplay+'"');
  if(t === 'existing'){ link = _pxV('p2hl_addr').trim(); if(a.address !== undefined && !same(link, a.address)) e.push('Address → '+a.address); }
  else if(t === 'place'){ link = s.pick; if(a.place !== undefined && !same(s.pick, a.place)) e.push('Place in This Document → '+a.place); }
  else if(t === 'create'){ var ed = document.querySelector('input[name="p2hl_ed"]:checked'); ed = ed ? ed.value : ''; link = 'new:'+_pxV('p2hl_new').trim();
    if(a.newName !== undefined && !same(_pxV('p2hl_new'), a.newName)) e.push('Name of new document → "'+a.newName+'"');
    if(a.editNow !== undefined && ed !== (a.editNow ? 'now' : 'later')) e.push('When to edit → '+(a.editNow?'now':'later')); }
  else { link = 'mailto:'+_pxV('p2hl_mail').trim().replace(/^mailto:/i,''); if(a.email !== undefined && !same(_pxV('p2hl_mail').replace(/^mailto:/i,''), String(a.email).replace(/^mailto:/i,''))) e.push('E-mail address → '+a.email);
    if(a.subject !== undefined && !same(_pxV('p2hl_subj'), a.subject)) e.push('Subject → "'+a.subject+'"'); }
  if(e.length){ p2Err('p2hl_err', e); return; }
  try{ if(s.obj) XLWB.setObject(s.sheet, s.obj, { link:link }); }catch(x){ console.warn('setObject lỗi', x); }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   10. TABLE STYLE OPTIONS
   popupAnswer:{ slide:'Slide 4', tableName:'Table 4', headerRow:true, totalRow:false, bandedRows:false,
                 firstColumn:false, lastColumn:false, bandedColumns:true }
============================================================ */
var P2_TS = [['headerRow','Header Row'],['firstColumn','First Column'],['totalRow','Total Row'],['lastColumn','Last Column'],['bandedRows','Banded Rows'],['bandedColumns','Banded Columns']];
function p2TableStyle(step){
  var a = step.popupAnswer || {}; window._ppAns = a;
  var o = null; try{ o = XLWB.getObject(a.slide, a.tableName); }catch(e){}
  var init = { headerRow:true, firstColumn:false, totalRow:false, lastColumn:false, bandedRows:true, bandedColumns:false };
  if(o) P2_TS.forEach(function(r){ if(o[r[0]] !== undefined) init[r[0]] = !!o[r[0]]; });
  p2Shell('Table Design — Table Style Options',
     '<div style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:4px;padding:10px 12px;"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;">'
    +P2_TS.map(function(r){ return '<label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="p2ts_'+r[0]+'"'+(init[r[0]]?' checked':'')+'> '+r[1]+'</label>'; }).join('')
    +'</div><div style="text-align:center;font-size:13px;color:#64748b;margin-top:10px;border-top:1px solid #e2e8f0;padding-top:6px;">Table Style Options</div></div>'
    +'<div class="pp-error" id="p2ts_err"></div><div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="p2tsOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 340);
}
function p2tsOk(){
  _hidePopupError('p2ts_err'); var a = window._ppAns||{}, e = [], got = {};
  P2_TS.forEach(function(r){ got[r[0]] = _pxC('p2ts_'+r[0]); if(a[r[0]] !== undefined && got[r[0]] !== a[r[0]]) e.push(r[1]+' → '+(a[r[0]]?'tick':'bỏ tick')); });
  if(e.length){ p2Err('p2ts_err', e); return; }
  try{ if(a.tableName) XLWB.setObject(a.slide, a.tableName, got); }catch(x){ console.warn('setObject lỗi', x); }
  closeMosPopup(); checkCorrect();
}
