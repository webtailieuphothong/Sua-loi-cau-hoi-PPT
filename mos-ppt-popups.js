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

/* ============================================================
   CLICK PHẢI TRỰC TIẾP TRÊN SLIDE Ở VÙNG 2 (#pptThumbs)
   Dùng cho mọi bước popupType:'ppt-clickright-slide'
============================================================ */
(function(){
  function curStep(){
    try{ return PROJECTS[currentProject][currentQuestion].steps[currentStep]; }catch(e){ return null; }
  }
  function closeMenu(){ var m = document.getElementById('p2cr_menu'); if(m) m.remove(); }
  function hint(html){
    var h = document.getElementById('p2cr_hint');
    if(h) h.innerHTML = html;
  }

  /* Vùng 1: chỉ hiện hướng dẫn, không mở popup danh sách slide nữa */
  PPT2_POP['ppt-clickright-slide'] = function(step){
    closeMenu();
    var sim = document.getElementById('simulator0'); if(!sim) return;
    sim.innerHTML = '<div id="p2cr_hint" style="padding:10px 14px;background:#fff7ed;border:1px solid #fdba74;border-radius:6px;font-size:14px;">'
      + '👉 <b>Click phải chuột</b> trực tiếp lên Slide ở khung bên trái (vùng 2).</div>'
      + (step.img ? '<img src="'+step.img+'" style="width:'+(step.width||'100%')+';height:auto;display:block;">' : '');
  };

  document.addEventListener('contextmenu', function(e){
    var th = e.target.closest ? e.target.closest('#pptThumbs .pp-th') : null;
    var step = curStep();
    if(!th || !step || step.popupType !== 'ppt-clickright-slide') return;
    e.preventDefault(); closeMenu();

    var a = step.popupAnswer || {};
    var want = a.command || (a.stopAtMenu ? 'Duplicate Slide' : '');
    var slide = XLWB.getState().slides[+th.dataset.i].name;

    var m = document.createElement('div'); m.id = 'p2cr_menu';
    m.style.cssText = 'position:fixed;background:#fff;border:1px solid #999;box-shadow:2px 2px 6px rgba(0,0,0,.3);z-index:100000;font:14px Arial;min-width:190px;';
    (a.menuItems || P2_SLIDE_MENU).forEach(function(it){
      var d = document.createElement('div'); d.textContent = it;
      d.style.cssText = 'padding:5px 14px;cursor:pointer;';
      d.onmouseenter = function(){ d.style.background = '#e8f1fb'; };
      d.onmouseleave = function(){ d.style.background = ''; };
      d.onclick = function(ev){
        ev.stopPropagation(); closeMenu();
        if(curStep() !== step) return;
        var err = (a.targetSlide && slide !== a.targetSlide) ? 'Sai Slide! Hãy click phải vào: ' + a.targetSlide
                : (want && it !== want) ? 'Sai lệnh! Hãy chọn: ' + want : '';
        if(err){ checkWrong(); hint('❌ ' + (testMode ? 'Chưa đúng, hãy thử lại.' : err)); return; }
        closeMosPopup(); checkCorrect();   /* closeMosPopup để engine cho chuyển bước */
      };
      m.appendChild(d);
    });
    document.body.appendChild(m);
    /* giữ menu nằm trong màn hình */
    m.style.left = Math.min(e.clientX, window.innerWidth  - m.offsetWidth  - 4) + 'px';
    m.style.top  = Math.max(0, Math.min(e.clientY, window.innerHeight - m.offsetHeight - 4)) + 'px';
  });
  document.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeMenu(); });
})();

/* ============================================================
   HANDOUT MASTER — nhập Footer trái        [P5-Q1 bước 4]
   popupAnswer:{ footer:'BT Sport' }
============================================================ */
function p5HandoutMaster(step){
  var want = (step.popupAnswer || {}).footer;
  var box = 'position:absolute;width:42%;height:26px;border:1px dashed #888;font-size:13px;box-sizing:border-box;padding:3px 6px;color:#555;';
  var sim = document.getElementById('simulator0'); if(!sim) return;
  /* nút mở lại nếu lỡ đóng popup (tạo trước để không xóa mất popup) */
  sim.innerHTML = '<div style="min-height:540px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Handout Master</button></div>';
  sim.querySelector('button').onclick = function(){ p5HandoutMaster(step); };
  var slots = '';
  for(var i=0;i<6;i++) slots += '<div style="border:1px solid #bbb;aspect-ratio:16/9;"></div>';
  var b = p2Shell('Handout Master',
     '<div>👉 Nhập văn bản vào ô <b>Footer bên trái</b>, sau đó <b>nháy vào chỗ trống</b> trên trang (hoặc nhấn Enter).</div>'
    +'<div style="background:#d9d9d9;padding:10px;">'
    +'<div id="p5hm_page" style="position:relative;width:300px;max-width:100%;height:340px;margin:auto;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.4);">'
    +'<div style="'+box+'left:4%;top:8px;">Header</div><div style="'+box+'right:4%;top:8px;text-align:right;">Date</div>'
    +'<div style="position:absolute;left:16%;right:16%;top:48px;display:grid;grid-template-columns:1fr 1fr;gap:12px;pointer-events:none;">'+slots+'</div>'
    +'<input type="text" id="p5hm_footer" placeholder="Footer" autocomplete="off" style="'+box+'left:4%;bottom:8px;color:#000;border-color:#b7472a;">'
    +'<div style="'+box+'right:4%;bottom:8px;text-align:right;">‹#›</div></div></div>'
    +'<div class="pp-error" id="p5hm_err"></div>', 420);
  var inp = document.getElementById('p5hm_footer'), done = false;
  function confirmText(){
    var v = inp.value.trim();
    if(done || v === '') return;
    _hidePopupError('p5hm_err');
    if(want !== undefined && v !== want){
      checkWrong();
      _showPopupError('p5hm_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ Chưa đúng! Footer trái → "'+want+'"');
      return;
    }
    done = true; closeMosPopup(); checkCorrect();
  }
  inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); confirmText(); } });
  document.getElementById('p5hm_page').addEventListener('click', function(e){ if(e.target !== inp) confirmText(); });
  setTimeout(function(){ inp.focus(); }, 50);

}
PPT2_POP['ppt-handout-master'] = p5HandoutMaster;

/* ============================================================
   SMARTART TEXT PANE (PowerPoint)          [P5-Q5 bước 5]
   Không có nút OK/Cancel. Xác nhận bằng: nháy chỗ trống, ✕ hoặc ‹
   Chỉ áp dụng cho trang PPT, không sửa popup dùng chung.
============================================================ */
function p5SmartArtText(step){
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:540px;"></div>';
  openSmartArtPopup(step);
  var ov = sim.querySelector('.mos-popup-overlay'), box = ov.querySelector('.mos-popup-box');
  var body = box.querySelector('.mos-popup-body');
  body.querySelector('.pp-btn-row').remove();
  var tip = document.createElement('div');
  tip.style.cssText = 'font-size:13px;color:#374151;';
  tip.innerHTML = '👉 Nhập xong, <b>nháy vào chỗ trống</b> hoặc bấm <b>✕</b> / mũi tên <b>‹</b> để đóng khung nhập.';
  body.insertBefore(tip, body.firstChild);
  var strong = body.querySelector('strong');
  if(strong) strong.parentNode.innerHTML = '<strong style="color:#374151;">Pyramid List</strong><br>Use to show proportional or hierarchical relationships.';

  function confirmText(){
    var list = [].slice.call(body.querySelectorAll('.pp-sa-input'));
    if(!list.some(function(i){ return i.value.trim(); })) return;   /* chưa nhập gì */
    checkSmartArtPopup();
    if(document.body.contains(body)) checkWrong();                  /* còn mở = chưa đúng */
  }
  var x = box.querySelector('.pp-close');
  x.removeAttribute('onclick'); x.onclick = confirmText;
  var arrow = document.createElement('button');
  arrow.type = 'button'; arrow.textContent = '‹'; arrow.title = 'Close Text Pane';
  arrow.style.cssText = 'align-self:flex-start;padding:2px 12px;font-size:20px;cursor:pointer;color:#111;background:#e5e7eb;border:1px solid #94a3b8;border-radius:3px;';
  arrow.onclick = confirmText;
  body.insertBefore(arrow, body.firstChild);
  ov.addEventListener('click', function(e){
    if(e.target.closest('input,button,#pp_sa_editor,.mos-popup-header')) return;
    confirmText();
  });
}
PPT2_POP['smartart-text'] = p5SmartArtText;

/* ============================================================
   TRIM VIDEO                    [P5-Q7]
   popupAnswer:{ start:'00:01.200', end:'00:05.800', duration:'00:08.000' }
============================================================ */
function p5Sec(t){
  var m = /^\s*(?:(\d{1,2}):)?(\d{1,2}(?:[.,]\d+)?)\s*$/.exec(String(t));
  return m ? (+(m[1]||0))*60 + parseFloat(m[2].replace(',','.')) : NaN;
}
function p5Time(s){
  var ms = Math.round(s*1000), m = Math.floor(ms/60000);
  return ('0'+m).slice(-2)+':'+('00'+((ms%60000)/1000).toFixed(3)).slice(-6);
}
function p5TrimVideo(step){
  var a = step.popupAnswer || {}, dur = p5Sec(a.duration || '00:08.000');
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:520px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Trim Video</button></div>';
  sim.querySelector('button').onclick = function(){ p5TrimVideo(step); };
  function field(id, label, color, v){
    return '<label style="display:flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;background:'+color+';"></span>'+label
      +' <input type="text" id="'+id+'" value="'+v+'" autocomplete="off" style="width:100px;'+P2_INP+'"></label>';
  }
  var range = 'type="range" min="0" max="'+dur+'" step="0.1" style="width:100%;margin:0;"';
  p2Shell('Trim Video',
     '<div style="display:flex;justify-content:space-between;"><span>Video 6</span><span>Duration '+p5Time(dur)+'</span></div>'
    +'<div style="background:#222;color:#fff;height:170px;display:flex;align-items:center;justify-content:center;font-size:30px;">▶</div>'
    +'<div style="background:#e5e7eb;padding:6px 8px;">'
    +'<input id="p5tv_rs" '+range+' value="0" aria-label="Start" title="Kéo để chọn điểm bắt đầu">'
    +'<input id="p5tv_re" '+range+' value="'+dur+'" aria-label="End" title="Kéo để chọn điểm kết thúc"></div>'
    +'<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">'
    +field('p5tv_s','Start Time:','#16a34a',p5Time(0)) + field('p5tv_e','End Time:','#dc2626',p5Time(dur))+'</div>'
    +'<div class="pp-error" id="p5tv_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" id="p5tv_ok">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 460);

  var s = document.getElementById('p5tv_s'), e = document.getElementById('p5tv_e');
  var rs = document.getElementById('p5tv_rs'), re = document.getElementById('p5tv_re');
  rs.oninput = function(){ s.value = p5Time(+rs.value); };
  re.oninput = function(){ e.value = p5Time(+re.value); };
  s.oninput = function(){ var v = p5Sec(s.value); if(!isNaN(v)) rs.value = v; };
  e.oninput = function(){ var v = p5Sec(e.value); if(!isNaN(v)) re.value = v; };
  function ok(){
    _hidePopupError('p5tv_err');
    var err = [];
    function same(x, y){ return Math.abs(p5Sec(x)-p5Sec(y)) < 0.0005; }
    if(a.start !== undefined && !same(s.value, a.start)) err.push('Start Time → '+a.start);
    if(a.end   !== undefined && !same(e.value, a.end))   err.push('End Time → '+a.end);
    if(err.length){
      checkWrong();
      _showPopupError('p5tv_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ Chưa đúng! '+err.join(' | '));
      return;
    }
    closeMosPopup(); checkCorrect();
  }
  document.getElementById('p5tv_ok').onclick = ok;
  [s,e].forEach(function(i){ i.addEventListener('keydown', function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); ok(); } }); });
}
PPT2_POP['ppt-trim-video'] = p5TrimVideo;

/* ============================================================
   FORMAT VIDEO (Size / Position / Crop)   [P6-Q1, P7-Q7, P9-Q6]
   popupAnswer:{ slide, objName, + một trong các nhóm:
     cropWidth, cropOffsetX | posH, posV, posFrom | scale }
============================================================ */
function p6FormatVideo(step){
  var a = step.popupAnswer || {};
  var o = XLWB.getObject(a.slide, a.objName) || {x:100,y:150,w:460,h:290};
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:560px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Format Video</button></div>';
  sim.querySelector('button').onclick = function(){ p6FormatVideo(step); };
  var IN = 72, inch = function(v){ return (+v).toFixed(2).replace(/\.?0+$/,'')+'"'; };
  function row(id,label,v){
    return '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;">'+label
      +'<input type="text" id="'+id+'" value=\''+v+'\' autocomplete="off" style="width:110px;'+P2_INP+'"></label>';
  }
  function from(id){
    return '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;">From'
      +'<select id="'+id+'" style="width:160px;'+P2_INP+'"><option>Top Left Corner</option><option>Center</option></select></label>';
  }
  function group(title,body){
    return '<details name="p6fv" style="border:1px solid #d1d5db;border-radius:4px;padding:6px 10px;"><summary style="cursor:pointer;font-weight:bold;">'+title+'</summary>'
      +'<div style="display:flex;flex-direction:column;gap:5px;padding-top:6px;">'+body+'</div></details>';
  }
  var vals = { w:inch(o.w/IN), h:inch(o.h/IN), sh:'100%', sw:'100%', ph:inch(o.x/IN), pv:inch(o.y/IN),
               cw:inch(o.w/IN), ch:inch(o.h/IN), cl:inch(o.x/IN), ct:inch(o.y/IN) };
  p2Shell('Format Video',
     group('Size', row('p6fv_h','Height',vals.h)+row('p6fv_w','Width',vals.w)+row('p6fv_sh','Scale Height',vals.sh)+row('p6fv_sw','Scale Width',vals.sw)
        +'<label><input type="checkbox" id="p6fv_lock" checked> Lock aspect ratio</label>')
    +group('Position', row('p6fv_ph','Horizontal position',vals.ph)+from('p6fv_phf')+row('p6fv_pv','Vertical position',vals.pv)+from('p6fv_pvf'))
    +group('Crop position', row('p6fv_cw','Width',vals.cw)+row('p6fv_ch','Height',vals.ch)+row('p6fv_cl','Left',vals.cl)+row('p6fv_ct','Top',vals.ct))
    +'<div class="pp-error" id="p6fv_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" id="p6fv_ok">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 380);

  function el(id){ return document.getElementById('p6fv_'+id); }
  /* đổi sang inch; chấp nhận cả cm */
  function num(id){
    var t = el(id).value.trim().replace(',','.'), m = /^(\d+(?:\.\d+)?)\s*("|”|in|cm|%)?$/i.exec(t);
    return m ? (String(m[2]).toLowerCase()==='cm' ? +m[1]/2.54 : +m[1]) : NaN;
  }
  /* khóa tỉ lệ: đổi một chiều thì chiều kia đổi theo */
  [['sh','sw'],['sw','sh']].forEach(function(p){
    el(p[0]).addEventListener('input', function(){ if(el('lock').checked) el(p[1]).value = el(p[0]).value; });
  });
  function ok(){
    _hidePopupError('p6fv_err');
    var err = [], patch = {};
    function need(key, id, label, unit){
      if(a[key] === undefined) return;
      if(Math.abs(num(id) - a[key]) <= (unit==='%' ? 0.001 : 0.006)) patch[key] = a[key];
      else err.push(label+' → '+a[key]+unit);
    }
    need('cropWidth','cw','Crop position › Width','"');
    need('cropOffsetX','cl','Crop position › Left','"');
    need('posH','ph','Horizontal position','"');
    need('posV','pv','Vertical position','"');
    if(a.posFrom && (el('phf').value!==a.posFrom || el('pvf').value!==a.posFrom)) err.push('From → '+a.posFrom);
    if(a.scale !== undefined){
      if(num('sh')===a.scale || num('sw')===a.scale) patch.scale = a.scale;
      else err.push('Scale Height/Width → '+a.scale+'%');
    }
    if(err.length){
      checkWrong();
      _showPopupError('p6fv_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ Chưa đúng! '+err.join(' | '));
      return;
    }
    XLWB.setObject(a.slide, a.objName, patch);
    closeMosPopup(); checkCorrect();
  }
  el('ok').onclick = ok;
  sim.querySelectorAll('input[type=text]').forEach(function(i){
    i.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); ok(); } });
  });
}
PPT2_POP['ppt-format-video'] = p6FormatVideo;

/* ============================================================
   VẼ MEDIA PLACEHOLDER trên layout          [P6-Q3 bước 6]
   popupAnswer:{ layoutName:'Media', align:'both' }
   Đúng khi: nằm dưới Title, lề trái và lề phải trùng Title
============================================================ */
function p6DrawMedia(step){
  var name = (step.popupAnswer || {}).layoutName || 'Media';
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:500px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại khung vẽ</button></div>';
  sim.querySelector('button').onclick = function(){ p6DrawMedia(step); };
  XLWB.addLayout(name);                       /* bỏ qua nếu layout đã có */
  var objs = XLWB.getLayout(name).objects;
  var title = objs.filter(function(o){ return o.kind==='title'; })[0] || objs[0];
  var W = 960, H = 540, SNAP = 12;
  var pc = function(v,t){ return (v/t*100)+'%'; };
  var pos = function(o){ return 'position:absolute;box-sizing:border-box;left:'+pc(o.x,W)+';top:'+pc(o.y,H)+';width:'+pc(o.w,W)+';height:'+pc(o.h,H)+';'; };
  p2Shell('Slide Master: '+name+' Layout',
     '<div>👉 <b>Giữ chuột và kéo</b> để vẽ Media Placeholder bên dưới Title, hai lề thẳng với Title.</div>'
    +'<div id="p6dm_cv" style="position:relative;width:100%;aspect-ratio:16/9;background:#fff;border:1px solid #888;cursor:crosshair;touch-action:none;user-select:none;overflow:hidden;">'
    +'<div style="'+pos(title)+'border:1px dashed #666;display:flex;align-items:center;justify-content:center;font-size:20px;color:#555;pointer-events:none;">Click to edit Master title style</div>'
    +'<div id="p6dm_gl" style="position:absolute;top:0;bottom:0;left:'+pc(title.x,W)+';border-left:1px dashed #e11d48;display:none;"></div>'
    +'<div id="p6dm_gr" style="position:absolute;top:0;bottom:0;left:'+pc(title.x+title.w,W)+';border-left:1px dashed #e11d48;display:none;"></div>'
    +'<div id="p6dm_box" style="position:absolute;box-sizing:border-box;border:2px dashed #b7472a;background:rgba(183,71,42,.08);display:none;align-items:center;justify-content:center;pointer-events:none;">▶ Media</div>'
    +'</div><div class="pp-error" id="p6dm_err"></div>', 560);

  var cv = document.getElementById('p6dm_cv'), box = document.getElementById('p6dm_box');
  var gl = document.getElementById('p6dm_gl'), gr = document.getElementById('p6dm_gr');
  var start = null, rect = null;
  function point(e){
    var b = cv.getBoundingClientRect();
    var x = Math.max(0, Math.min(W, (e.clientX-b.left)/b.width*W)), y = Math.max(0, Math.min(H, (e.clientY-b.top)/b.height*H));
    /* hít vào lề Title giống Smart Guides */
    if(Math.abs(x-title.x) <= SNAP) x = title.x;
    if(Math.abs(x-title.x-title.w) <= SNAP) x = title.x+title.w;
    return {x:Math.round(x), y:Math.round(y)};
  }
  function draw(e){
    var p = point(e);
    rect = {x:Math.min(start.x,p.x), y:Math.min(start.y,p.y), w:Math.abs(p.x-start.x), h:Math.abs(p.y-start.y)};
    box.style.cssText += ';display:flex;left:'+pc(rect.x,W)+';top:'+pc(rect.y,H)+';width:'+pc(rect.w,W)+';height:'+pc(rect.h,H);
    gl.style.display = rect.x===title.x ? 'block' : 'none';
    gr.style.display = rect.x+rect.w===title.x+title.w ? 'block' : 'none';
  }
  cv.onpointerdown = function(e){
    if(e.button!==0) return;
    _hidePopupError('p6dm_err'); start = point(e); rect = null; cv.setPointerCapture(e.pointerId); e.preventDefault();
  };
  cv.onpointermove = function(e){ if(start) draw(e); };
  cv.onpointerup = function(e){
    if(!start) return;
    draw(e); start = null;
    if(rect.w < 40 || rect.h < 40){ box.style.display = 'none'; return; }   /* chỉ nháy, chưa vẽ */
    var err = [];
    if(rect.y < title.y+title.h) err.push('khung phải nằm bên dưới Title');
    if(rect.x !== title.x) err.push('lề trái chưa thẳng với Title');
    if(rect.x+rect.w !== title.x+title.w) err.push('lề phải chưa thẳng với Title');
    if(err.length){
      checkWrong();
      _showPopupError('p6dm_err', testMode ? '❌ Chưa đúng, hãy vẽ lại.' : '❌ Chưa đúng! '+err.join(', ')+'. Hãy vẽ lại.');
      return;
    }
    XLWB.addLayoutPlaceholder(name, {kind:'media', x:rect.x, y:rect.y, w:rect.w, h:rect.h});
    closeMosPopup(); checkCorrect();
  };
}
PPT2_POP['ppt-draw-media'] = p6DrawMedia;

/* ============================================================
   CHỌN TRANG SLIDE MASTER + DÒNG CẤP 1      [P6-Q6 bước 4]
   popupAnswer:{ leftSelect:'Slide Master', rightAccept:['level1','all'] }
============================================================ */
function p6MasterSelect(step){
  var a = step.popupAnswer || {}, accept = a.rightAccept || ['level1','all'];
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:500px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Slide Master</button></div>';
  sim.querySelector('button').onclick = function(){ p6MasterSelect(step); };
  var pages = ['Slide Master','Title Slide','Title and Content','Section Header','Two Content','Comparison'];
  var thumbs = pages.map(function(n,i){
    return '<div class="p6ms-th" data-n="'+n+'" title="'+n+'" tabindex="0" style="flex:none;cursor:pointer;background:#fff;border:2px solid #ccc;text-align:center;font-size:11px;'
      +(i ? 'margin-left:18px;padding:9px 2px;' : 'padding:14px 2px;font-weight:bold;')+'">'+(i ? n+' Layout' : '1&nbsp; Slide Master')+'</div>';
  }).join('');
  var levels = ['Click to edit Master text styles','Second level','Third level','Fourth level','Fifth level'].map(function(t,i){
    return '<div class="p6ms-lv" data-l="'+(i+1)+'" style="cursor:text;padding:3px 4px;margin-left:'+(i*18)+'px;font-size:'+(17-i)+'px;">• '+t+'</div>';
  }).join('');
  p2Shell('Slide Master',
     '<div>👉 Chọn trang cần sửa ở <b>ngăn trái</b>, rồi nháy <b>dòng cấp 1</b> (hoặc nháy viền khung để chọn tất cả) ở bên phải.</div>'
    +'<div style="display:flex;gap:8px;">'
    +'<div style="width:150px;flex:none;display:flex;flex-direction:column;gap:5px;background:#e5e7eb;padding:6px;">'+thumbs+'</div>'
    +'<div style="flex:1;background:#fff;border:1px solid #888;padding:12px;min-width:0;">'
    +'<div style="border:1px dashed #999;text-align:center;font-size:20px;padding:12px;margin-bottom:12px;">Click to edit Master title style</div>'
    +'<div id="p6ms_body" tabindex="0" style="border:6px dashed #cbd5e1;padding:8px;min-height:200px;cursor:move;">'+levels+'</div></div></div>'
    +'<div class="pp-error" id="p6ms_err"></div>', 620);

  var body = document.getElementById('p6ms_body'), page = '', done = false;
  var ths = [].slice.call(sim.querySelectorAll('.p6ms-th'));
  function mark(name){
    page = name;
    ths.forEach(function(t){ t.style.borderColor = t.dataset.n===name ? '#b7472a' : '#ccc'; });
    body.querySelectorAll('.p6ms-lv').forEach(function(l){ l.style.background = ''; });
    _hidePopupError('p6ms_err');
  }
  function fail(msg){
    checkWrong();
    _showPopupError('p6ms_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ '+msg);
  }
  mark(pages[1]);   /* giống PowerPoint: ban đầu đang đứng ở layout, chưa phải Slide Master */
  ths.forEach(function(t){ t.onclick = function(){ if(!done) mark(t.dataset.n); }; });
  function choose(what){
    if(done) return;
    _hidePopupError('p6ms_err');
    body.querySelectorAll('.p6ms-lv').forEach(function(l){ l.style.background = (what==='all' || what==='level'+l.dataset.l) ? '#9dc3f7' : ''; });
    if(page !== (a.leftSelect || 'Slide Master')) return fail('Chưa đúng trang! Hãy chọn trang đầu tiên "Slide Master" ở ngăn trái.');
    if(accept.indexOf(what) < 0) return fail('Chưa đúng dòng! Hãy chọn dòng cấp 1 hoặc tất cả.');
    done = true;
    setTimeout(function(){ if(!document.body.contains(body)) return; closeMosPopup(); checkCorrect(); }, 500);
  }
  body.onclick = function(e){
    var lv = e.target.closest('.p6ms-lv');
    choose(lv ? 'level'+lv.dataset.l : 'all');
  };
  body.onkeydown = function(e){ if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='a'){ e.preventDefault(); choose('all'); } };
}
PPT2_POP['ppt-master-select'] = p6MasterSelect;

/* ============================================================
   ADVANCED PROPERTIES — thẻ Summary         [P6-Q7 bước 3]
   popupAnswer:{ category:'Online' }
============================================================ */
function p6Properties(step){
  var want = (step.popupAnswer || {}).category;
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:540px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Properties</button></div>';
  sim.querySelector('button').onclick = function(){ p6Properties(step); };
  var btn = 'type="button" style="padding:6px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:3px;text-align:left;min-width:200px;"';
  var fields = ['Title','Subject','Author','Manager','Company','Category','Keywords','Comments','Hyperlink base'];
  var rows = fields.map(function(f){
    return '<label style="display:flex;align-items:center;gap:8px;"><span style="width:110px;">'+f+':</span>'
      +'<input type="text" data-f="'+f+'" autocomplete="off" style="flex:1;min-width:0;'+P2_INP+'"></label>';
  }).join('');
  var tabs = ['General','Summary','Statistics','Contents','Custom'].map(function(t){
    return '<button type="button" class="p6pr-tab" data-t="'+t+'" style="padding:4px 10px;cursor:pointer;color:#111;border:1px solid #9ca3af;border-bottom:none;">'+t+'</button>';
  }).join('');
  p2Shell('Info › Properties',
     '<div id="p6pr_step1" style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:120px;">'
    +'<div style="color:#111;">👉 Nháy <b>Properties ▾</b>, rồi chọn <b>Advanced Properties</b>.</div>'
    +'<button id="p6pr_prop" '+btn+'>Properties ▾</button>'
    +'<button id="p6pr_adv" '+btn+' hidden>Advanced Properties</button></div>'
    +'<div id="p6pr_step2" hidden>'
    +'<div style="display:flex;gap:2px;">'+tabs+'</div>'
    +'<div style="border:1px solid #9ca3af;padding:10px;background:#fff;">'
    +'<div id="p6pr_sum" style="display:flex;flex-direction:column;gap:5px;">'+rows+'</div>'
    +'<div id="p6pr_other" style="display:none;min-height:240px;color:#6b7280;">Thẻ này không có ô cần nhập.</div></div>'
    +'<div class="pp-error" id="p6pr_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" id="p6pr_ok">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div></div>', 420);

  function el(id){ return document.getElementById('p6pr_'+id); }
  el('prop').onclick = function(){ el('adv').hidden = false; };
  function tab(name){
    sim.querySelectorAll('.p6pr-tab').forEach(function(t){
      var on = t.dataset.t===name; t.style.background = on ? '#fff' : '#e5e7eb'; t.style.fontWeight = on ? 'bold' : 'normal';
    });
    el('sum').style.display = name==='Summary' ? 'flex' : 'none';
    el('other').style.display = name==='Summary' ? 'none' : 'block';
  }
  sim.querySelectorAll('.p6pr-tab').forEach(function(t){ t.onclick = function(){ tab(t.dataset.t); }; });
  el('adv').onclick = function(){ el('step1').style.display = 'none'; el('step2').hidden = false; tab('Summary'); };

  function ok(){
    _hidePopupError('p6pr_err');
    var v = sim.querySelector('input[data-f="Category"]').value.trim();
    if(want !== undefined && v !== want){
      checkWrong();
      _showPopupError('p6pr_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ Chưa đúng! Summary › Category → "'+want+'"');
      return;
    }
    XLWB.setProp('Categories', v);
    closeMosPopup(); checkCorrect();
  }
  el('ok').onclick = ok;
  el('sum').addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); ok(); } });
}
PPT2_POP['ppt-properties'] = p6Properties;

/* ============================================================
   XÓA SLIDE BẰNG PHÍM DELETE                [P7-Q1 bước 4]
   popupType:'ppt-delete-key', popupAnswer:{ targetSlide:'Slide 10' }
============================================================ */
(function(){
  function curStep(){
    try{ return PROJECTS[currentProject][currentQuestion].steps[currentStep]; }catch(e){ return null; }
  }
  function hint(html){ var h = document.getElementById('p7dk_hint'); if(h) h.innerHTML = html; }

  PPT2_POP['ppt-delete-key'] = function(step){
    XLWB.setView('sorter');   /* đang ở Slide Sorter */
    var sim = document.getElementById('simulator0'); if(!sim) return;
    sim.innerHTML = '<div id="p7dk_hint" style="padding:10px 14px;background:#fff7ed;color:#111;border:1px solid #fdba74;border-radius:6px;font-size:14px;">'
      + '👉 Nháy chọn Slide cần xóa trong khung <b>Slide Sorter</b> bên dưới, rồi nhấn phím <b>Delete</b> trên bàn phím.</div>'
      + (step.img ? '<img src="'+step.img+'" style="width:100%;height:auto;display:block;">' : '');
  };

  /* bắt ở giai đoạn capture: chọn sai slide thì chặn, không cho xóa */
  document.addEventListener('keydown', function(e){
    var step = curStep();
    if(!step || step.popupType !== 'ppt-delete-key') return;
    if(e.key !== 'Delete' && e.key !== 'Backspace') return;
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    e.preventDefault(); e.stopPropagation();
    if(e.repeat) return;

    var want = (step.popupAnswer || {}).targetSlide;
    var st = XLWB.getState(), sl = XLWB.getSelection();
    var picked = sl && sl.obj === undefined && String(sl.range).split(',').length === 1 ? st.slides[+sl.range - 1] : null;
    if(!picked){ hint('❌ Hãy nháy chọn <b>một</b> Slide trong khung Slide Sorter trước, rồi nhấn Delete.'); return; }
    if(picked.name !== want){
      checkWrong();
      hint('❌ ' + (testMode ? 'Chưa đúng, hãy thử lại.' : 'Sai Slide! Hãy chọn: <b>'+want+'</b>'));
      return;
    }
    XLWB.deleteSlide(want);
    closeMosPopup(); checkCorrect();
  }, true);
})();

/* ============================================================
   COMMENT — ghi chú trên đối tượng          [P7-Q5 bước 4]
   popupAnswer:{ text:'Update', slide:'Slide 6', objName:'Table 6' }
   Đăng bằng phím Enter hoặc nút ➤
============================================================ */
function p7Comment(step){
  var a = step.popupAnswer || {}, want = a.text, slide = a.slide || 'Slide 6', obj = a.objName || 'Table 6';
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:400px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Comments</button></div>';
  sim.querySelector('button').onclick = function(){ p7Comment(step); };
  p2Shell('Comments',
     '<div style="color:#111;">👉 Nhập ghi chú rồi nhấn <b>Enter</b> (hoặc nút <b>➤</b>).</div>'
    +'<div style="background:#fff;border:1px solid #d1d5db;border-radius:6px;padding:10px;color:#111;">'
    +'<div style="font-weight:bold;margin-bottom:6px;">👤 New comment · '+obj+'</div>'
    +'<div style="display:flex;gap:6px;">'
    +'<input type="text" id="p7cm_in" placeholder="Start a conversation" autocomplete="off" style="flex:1;min-width:0;'+P2_INP+'">'
    +'<button type="button" id="p7cm_post" title="Post comment" style="padding:4px 12px;cursor:pointer;color:#fff;background:#b7472a;border:none;border-radius:4px;">➤</button>'
    +'</div></div><div class="pp-error" id="p7cm_err"></div>', 340);

  var inp = document.getElementById('p7cm_in');
  function post(){
    var v = inp.value.trim();
    _hidePopupError('p7cm_err');
    if(v === '') return;
    if(want !== undefined && v !== want){
      checkWrong();
      _showPopupError('p7cm_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ Chưa đúng! Nội dung ghi chú → "'+want+'"');
      return;
    }
    XLWB.setProp('Comment:'+slide+'!'+obj, v);
    closeMosPopup(); checkCorrect();
  }
  document.getElementById('p7cm_post').onclick = post;
  inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); post(); } });
  setTimeout(function(){ inp.focus(); }, 50);
}
PPT2_POP['ppt-comment'] = p7Comment;

/* ============================================================
   HEADER AND FOOTER                   [P7-Q6, P8-Q5]
   popupAnswer:{ footerOn:true, footer:'EIM' }  — chỉ bấm Apply
   Slide và tên đối tượng lấy từ xlVerify
============================================================ */
function p7HeaderFooter(step){
  var a = step.popupAnswer || {}, want = a.footer;
  var target = [].concat(a.xlVerify || []).filter(function(v){ return v.sheet && v.obj; })[0] || {};
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:500px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Header and Footer</button></div>';
  sim.querySelector('button').onclick = function(){ p7HeaderFooter(step); };
  function check(id, label){ return '<label style="display:flex;gap:6px;align-items:center;"><input type="checkbox" id="'+id+'"> '+label+'</label>'; }
  var tab = 'type="button" style="padding:4px 10px;cursor:pointer;color:#111;border:1px solid #9ca3af;border-bottom:none;"';
  var btn = 'type="button" style="padding:6px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;"';
  p2Shell('Header and Footer',
     '<div style="display:flex;gap:2px;"><button id="p7hf_t1" '+tab+'>Slide</button><button id="p7hf_t2" '+tab+'>Notes and Handouts</button></div>'
    +'<div style="border:1px solid #9ca3af;background:#fff;color:#111;padding:10px;min-height:150px;">'
    +'<div id="p7hf_slide" style="display:flex;flex-direction:column;gap:7px;">'
    +'<b>Include on slide</b>'+check('p7hf_date','Date and time')+check('p7hf_num','Slide number')+check('p7hf_on','Footer')
    +'<input type="text" id="p7hf_text" disabled autocomplete="off" style="'+P2_INP+';margin-left:22px;width:calc(100% - 22px);box-sizing:border-box;">'
    +check('p7hf_title',"Don't show on title slide")+'</div>'
    +'<div id="p7hf_notes" style="display:none;color:#6b7280;">Thẻ dùng cho trang ghi chú và tài liệu phát tay.</div></div>'
    +'<div class="pp-error" id="p7hf_err"></div>'
    +'<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">'
    +'<button id="p7hf_apply" '+btn+'>Apply</button><button id="p7hf_all" '+btn+'>Apply to All</button>'
    +'<button '+btn+' onclick="closeMosPopup()">Cancel</button></div>', 400);

  function el(id){ return document.getElementById('p7hf_'+id); }
  var current = 'Slide';
  function tabTo(name){
    current = name;
    el('t1').style.background = name==='Slide' ? '#fff' : '#e5e7eb';
    el('t2').style.background = name==='Slide' ? '#e5e7eb' : '#fff';
    el('slide').style.display = name==='Slide' ? 'flex' : 'none';
    el('notes').style.display = name==='Slide' ? 'none' : 'block';
  }
  el('t1').onclick = function(){ tabTo('Slide'); };
  el('t2').onclick = function(){ tabTo('Notes'); };
  tabTo('Slide');
  el('on').onchange = function(){ el('text').disabled = !el('on').checked; if(el('on').checked) el('text').focus(); };

  function apply(all){
    _hidePopupError('p7hf_err');
    var v = el('text').value.trim(), err = '';
    if(current !== 'Slide') err = 'Hãy chọn thẻ Slide.';
    else if(!el('on').checked) err = 'Hãy đánh dấu ô Footer.';
    else if(want !== undefined && v !== want) err = 'Nội dung Footer → "'+want+'"';
    else if(all) err = 'Đề yêu cầu chỉ một slide: hãy chọn Apply.';
    if(err){
      checkWrong();
      _showPopupError('p7hf_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ '+err);
      return;
    }
    if(!step.xlApply && target.sheet){        /* bước chưa có xlApply thì popup tự ghi Footer */
      var name = target.obj.name;
      if(XLWB.getObject(target.sheet, name)) XLWB.setObject(target.sheet, name, {text:v});
      else XLWB.addObject(target.sheet, {name:name, type:'text', x:330, y:490, w:300, h:36, text:v, style:{size:14, align:'center', color:'#7f7f7f'}});
    }
    closeMosPopup(); checkCorrect();
  }
  el('apply').onclick = function(){ apply(false); };
  el('all').onclick = function(){ apply(true); };
  el('text').addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); apply(false); } });
}
PPT2_POP['ppt-header-footer'] = p7HeaderFooter;

/* ============================================================
   SET UP SHOW                              [P8-Q1 bước 4]
   popupAnswer:{ showType:'Browsed by an individual (window)', advance:'Manually' }
============================================================ */
function p8SetupShow(step){
  var a = step.popupAnswer || {};
  var sim = document.getElementById('simulator0'); if(!sim) return;
  sim.innerHTML = '<div style="min-height:520px;"><button type="button" style="padding:8px 14px;cursor:pointer;color:#111;background:#fff;border:1px solid #9ca3af;border-radius:4px;">Mở lại Set Up Show</button></div>';
  sim.querySelector('button').onclick = function(){ p8SetupShow(step); };
  function group(title, body){
    return '<fieldset style="border:1px solid #9ca3af;border-radius:4px;padding:6px 10px;margin:0;color:#111;background:#fff;"><legend style="font-weight:bold;">'+title+'</legend>'
      +'<div style="display:flex;flex-direction:column;gap:5px;">'+body+'</div></fieldset>';
  }
  function radio(name, val, on){ return '<label style="display:flex;gap:6px;"><input type="radio" name="'+name+'" value="'+val+'"'+(on?' checked':'')+'> '+val+'</label>'; }
  function box(label){ return '<label style="display:flex;gap:6px;"><input type="checkbox"> '+label+'</label>'; }
  p2Shell('Set Up Show',
     group('Show type', radio('p8st','Presented by a speaker (full screen)',true)+radio('p8st','Browsed by an individual (window)')+radio('p8st','Browsed at a kiosk (full screen)'))
    +group('Show options', box("Loop continuously until 'Esc'")+box('Show without narration')+box('Show without animation'))
    +group('Show slides', radio('p8sl','All',true)+radio('p8sl','From / To'))
    +group('Advance slides', radio('p8ad','Manually')+radio('p8ad','Using timings, if present',true))
    +'<div class="pp-error" id="p8ss_err"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" id="p8ss_ok">OK</button><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>', 420);
  function val(n){ var c = sim.querySelector('input[name="'+n+'"]:checked'); return c ? c.value : ''; }
  document.getElementById('p8ss_ok').onclick = function(){
    _hidePopupError('p8ss_err');
    var err = [];
    if(a.showType && val('p8st') !== a.showType) err.push('Show type → '+a.showType);
    if(a.advance  && val('p8ad') !== a.advance)  err.push('Advance slides → '+a.advance);
    if(err.length){
      checkWrong();
      _showPopupError('p8ss_err', testMode ? '❌ Chưa đúng, hãy thử lại.' : '❌ Chưa đúng! '+err.join(' | '));
      return;
    }
    XLWB.setProp('ShowType', val('p8st')); XLWB.setProp('AdvanceSlides', val('p8ad'));
    closeMosPopup(); checkCorrect();
  };
}
PPT2_POP['ppt-setup-show'] = p8SetupShow;
