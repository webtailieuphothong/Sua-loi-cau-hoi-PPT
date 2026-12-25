/* ============================================================
   POPUP 'cf-highlight' — Conditional Formatting > Highlight Cells Rules
   Dùng lại _createPopupShell / _showPopupError / _hidePopupError / closeMosPopup / checkCorrect
============================================================ */
(function(){
  var _old = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'cf-highlight'){ openCfHighlightPopup(step); return; }
    return _old.apply(this, arguments);
  };
})();

var CF_RULES = [
  {k:'Greater',   flag:'ruleGreater',   tab:'Greater Than',       head:'Format cells that are GREATER THAN:'},
  {k:'Less',      flag:'ruleLess',      tab:'Less Than',          head:'Format cells that are LESS THAN:'},
  {k:'Between',   flag:'ruleBetween',   tab:'Between',            head:'Format cells that are BETWEEN:'},
  {k:'Equal',     flag:'ruleEqual',     tab:'Equal To',           head:'Format cells that are EQUAL TO:'},
  {k:'Text',      flag:'ruleText',      tab:'Text that Contains', head:'Format cells that contain the text:'},
  {k:'Date',      flag:'ruleDate',      tab:'A Date Occurring',   head:'Format cells that contain a date occurring:'},
  {k:'Duplicate', flag:'ruleDuplicate', tab:'Duplicate Values',   head:'Format cells that contain:'}
];
var CF_FORMATS = ['Light Red Fill with Dark Red Text','Yellow Fill with Dark Yellow Text','Green Fill with Dark Green Text',
                  'Light Red Fill','Red Text','Red Border','Custom Format...'];
var CF_DATES   = ['Yesterday','Today','Tomorrow','In the last 7 days','Last week','This week','Next week',
                  'Last month','This month','Next month'];

function openCfHighlightPopup(step){
  var box = _createPopupShell('Conditional Formatting');
  var ans = step.popupAnswer || {};
  var rule = 'Greater';
  CF_RULES.forEach(function(r){ if(ans[r.flag]) rule = r.k; });

  window._ppAns = {
    rule:   rule,
    value:  ('value'  in ans) ? String(ans.value)  : undefined,
    value2: ('value2' in ans) ? String(ans.value2) : undefined,
    text:   ('text'   in ans) ? String(ans.text)   : undefined,
    dateOpt:('dateOpt' in ans)? ans.dateOpt        : undefined,
    dupOpt: ('dupOpt' in ans) ? ans.dupOpt         : undefined,
    format: ('format' in ans) ? ans.format         : undefined
  };
  window._ppCfRule = rule;
  window._ppCfFmtDefault = ans.formatDefault || CF_FORMATS[0];

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:520px;gap:0;padding:0;';
  body.innerHTML =
    '<div id="pp_cf_tabs" style="display:flex;flex-wrap:wrap;background:#f1f5f9;border-bottom:1px solid #cbd5e1;padding:0 8px;"></div>'
   +'<div id="pp_cf_panel" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px;"></div>'
   +'<div class="pp-error" id="pp_err_cf" style="margin:0 16px 6px;"></div>'
   +'<div class="pp-btn-row" style="padding:8px 16px;">'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkCfHighlightPopup()">OK</button></div>';
  box.appendChild(body);

  var tabs = body.querySelector('#pp_cf_tabs');
  CF_RULES.forEach(function(r){
    var b = document.createElement('button');
    b.id = 'pp_cf_tab_' + r.k;
    b.textContent = r.tab;
    b.style.cssText = 'padding:6px 10px;font-size:13px;border:none;background:none;cursor:pointer;'
                     +'border-bottom:2px solid transparent;color:#64748b;white-space:nowrap;';
    b.onclick = function(){ pp_cfTab(r.k); };
    tabs.appendChild(b);
  });
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_cfTab(rule);
}

function pp_cfTab(k){
  window._ppCfRule = k;
  _hidePopupError('pp_err_cf');
  CF_RULES.forEach(function(r){
    var b = document.getElementById('pp_cf_tab_' + r.k); if(!b) return;
    var on = (r.k === k);
    b.style.borderBottom = on ? '2px solid #2563eb' : '2px solid transparent';
    b.style.color        = on ? '#2563eb' : '#64748b';
    b.style.fontWeight   = on ? 'bold' : 'normal';
  });
  var r  = CF_RULES.filter(function(x){ return x.k === k; })[0];
  var inp = 'width:100%;padding:5px 8px;border:1px solid #94a3b8;border-radius:4px;font-size:14px;box-sizing:border-box;';
  var h = '<div style="font-size:14px;font-weight:bold;color:#1e3a5f;">' + r.head + '</div>';

  if(k==='Greater' || k==='Less' || k==='Equal'){
    h += '<input type="text" id="pp_cf_v1" placeholder="Nhập giá trị..." style="'+inp+'">';
  } else if(k==='Between'){
    h += '<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;">'
       + '<input type="text" id="pp_cf_v1" placeholder="Giá trị 1" style="'+inp+'">'
       + '<span style="font-size:14px;">and</span>'
       + '<input type="text" id="pp_cf_v2" placeholder="Giá trị 2" style="'+inp+'"></div>';
  } else if(k==='Text'){
    h += '<input type="text" id="pp_cf_text" placeholder="Nhập văn bản..." style="'+inp+'">';
  } else if(k==='Date'){
    h += '<select id="pp_cf_date" style="'+inp+'"><option value="">-- Chọn --</option>'
       + CF_DATES.map(function(d){ return '<option>'+d+'</option>'; }).join('') + '</select>';
  } else if(k==='Duplicate'){
    h += '<select id="pp_cf_dup" style="'+inp+'"><option value="">-- Chọn --</option>'
       + '<option value="duplicate">duplicate</option><option value="unique">unique</option></select>';
  }
  h += '<div style="font-size:14px;font-weight:bold;color:#1e3a5f;margin-top:4px;">with</div>'
     + '<select id="pp_cf_fmt" style="'+inp+'">'
     + CF_FORMATS.map(function(f){ return '<option>'+f+'</option>'; }).join('') + '</select>';
  document.getElementById('pp_cf_panel').innerHTML = h;
  document.getElementById('pp_cf_fmt').value = window._ppCfFmtDefault;
}

function _cfSame(a, b){
  a = String(a).trim(); b = String(b).trim();
  var na = Number(a), nb = Number(b);
  if(a!=='' && b!=='' && !isNaN(na) && !isNaN(nb)) return na === nb;
  return a.toLowerCase() === b.toLowerCase();
}
function _cfVal(id){ var e = document.getElementById(id); return e ? e.value : ''; }

function checkCfHighlightPopup(){
  _hidePopupError('pp_err_cf');
  var a = window._ppAns || {}, k = window._ppCfRule, errors = [];
  var names = {}; CF_RULES.forEach(function(r){ names[r.k] = r.tab; });

  if(a.rule && k !== a.rule) errors.push('Tab → ' + names[a.rule]);

  if(k === a.rule){
    if((k==='Greater'||k==='Less'||k==='Equal'||k==='Between') && a.value!==undefined && !_cfSame(_cfVal('pp_cf_v1'), a.value))
      errors.push('Giá trị' + (k==='Between' ? ' 1' : '') + ' → ' + a.value);
    if(k==='Between' && a.value2!==undefined && !_cfSame(_cfVal('pp_cf_v2'), a.value2))
      errors.push('Giá trị 2 → ' + a.value2);
    if(k==='Text' && a.text!==undefined && _cfVal('pp_cf_text').trim().toLowerCase() !== a.text.trim().toLowerCase())
      errors.push('Text → "' + a.text + '"');
    if(k==='Date' && a.dateOpt && _cfVal('pp_cf_date') !== a.dateOpt)
      errors.push('Date → ' + a.dateOpt);
    if(k==='Duplicate' && a.dupOpt && _cfVal('pp_cf_dup') !== a.dupOpt)
      errors.push('Duplicate/Unique → ' + a.dupOpt);
  }
  if(a.format && _cfVal('pp_cf_fmt') !== a.format) errors.push('with → ' + a.format);

  if(errors.length){ _showPopupError('pp_err_cf', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'cell-delete-insert' — Hộp thoại Delete / Insert (gộp 2 tab)
   Dùng lại _createPopupShell / _showPopupError / _hidePopupError / closeMosPopup / checkCorrect
============================================================ */
(function(){
  var _old2 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'cell-delete-insert'){ openCellDeleteInsertPopup(step); return; }
    return _old2.apply(this, arguments);
  };
})();

var CD_OPTS = {
  Delete: [
    {k:'ShiftLeft',  flag:'deleteShiftLeft',  label:'Shift cells left'},
    {k:'ShiftUp',    flag:'deleteShiftUp',    label:'Shift cells up'},
    {k:'Row',        flag:'deleteRow',        label:'Entire row'},
    {k:'Column',     flag:'deleteColumn',     label:'Entire column'}
  ],
  Insert: [
    {k:'ShiftRight', flag:'insertShiftRight', label:'Shift cells right'},
    {k:'ShiftDown',  flag:'insertShiftDown',  label:'Shift cells down'},
    {k:'Row',        flag:'insertRow',        label:'Entire row'},
    {k:'Column',     flag:'insertColumn',     label:'Entire column'}
  ]
};

function openCellDeleteInsertPopup(step){
  var box = _createPopupShell('Delete / Insert');
  var ans = step.popupAnswer || {};
  var tab = ans.tabInsert ? 'Insert' : 'Delete';
  var opt = '';
  CD_OPTS[tab].forEach(function(o){ if(ans[o.flag]) opt = o.k; });

  window._ppAns   = { tab: tab, option: opt };
  window._ppCdTab = tab;

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:320px;gap:0;padding:0;';
  body.innerHTML =
    '<div style="display:flex;background:#f1f5f9;border-bottom:1px solid #cbd5e1;padding:0 8px;">'
   +'<button id="pp_cd_tab_Delete" onclick="pp_cdTab(\'Delete\')" style="padding:6px 16px;font-size:14px;border:none;background:none;cursor:pointer;border-bottom:2px solid transparent;">Delete</button>'
   +'<button id="pp_cd_tab_Insert" onclick="pp_cdTab(\'Insert\')" style="padding:6px 16px;font-size:14px;border:none;background:none;cursor:pointer;border-bottom:2px solid transparent;">Insert</button></div>'
   +'<div id="pp_cd_panel" style="padding:14px 16px;display:flex;flex-direction:column;gap:8px;"></div>'
   +'<div class="pp-error" id="pp_err_cd" style="margin:0 16px 6px;"></div>'
   +'<div class="pp-btn-row" style="padding:8px 16px;">'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkCellDeleteInsertPopup()">OK</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_cdTab(tab);
}

function pp_cdTab(tab){
  window._ppCdTab = tab;
  _hidePopupError('pp_err_cd');
  ['Delete','Insert'].forEach(function(t){
    var b = document.getElementById('pp_cd_tab_' + t); if(!b) return;
    var on = (t === tab);
    b.style.borderBottom = on ? '2px solid #2563eb' : '2px solid transparent';
    b.style.color        = on ? '#2563eb' : '#64748b';
    b.style.fontWeight   = on ? 'bold' : 'normal';
  });
  var h = '<div style="font-size:14px;font-weight:bold;color:#1e3a5f;">'
        + (tab === 'Delete' ? 'Delete' : 'Insert') + '</div>'
        + '<div class="pp-radio-group" style="gap:6px;">';
  CD_OPTS[tab].forEach(function(o){
    h += '<label style="font-size:14px;"><input type="radio" name="pp_cd_opt" value="' + o.k + '"> ' + o.label + '</label>';
  });
  h += '</div>';
  document.getElementById('pp_cd_panel').innerHTML = h;   // đổi tab thì xóa lựa chọn cũ
}

function checkCellDeleteInsertPopup(){
  _hidePopupError('pp_err_cd');
  var a = window._ppAns || {}, tab = window._ppCdTab, errors = [];
  var el  = document.querySelector('input[name="pp_cd_opt"]:checked');
  var val = el ? el.value : '';

  if(a.tab && tab !== a.tab) errors.push('Tab → ' + a.tab);
  if(a.option){
    if(tab !== a.tab || val !== a.option){
      var lbl = CD_OPTS[a.tab].filter(function(o){ return o.k === a.option; })[0].label;
      errors.push('Tùy chọn → ' + lbl);
    }
  }
  if(errors.length){ _showPopupError('pp_err_cd', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'define-name' — Hộp thoại New Name (Define Name)
   Dùng lại _createPopupShell / _showPopupError / _hidePopupError / closeMosPopup / checkCorrect
============================================================ */
(function(){
  var _old3 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'define-name'){ openDefineNamePopup(step); return; }
    return _old3.apply(this, arguments);
  };
})();

function openDefineNamePopup(step){
  var box = _createPopupShell('New Name');
  var ans = step.popupAnswer || {};

  /* Scope: chỉ kiểm tra khi Answer có khai báo */
  var scope = ans.scopeSheet ? 'Sheet' : (ans.scopeWorkbook ? 'Workbook' : undefined);

  window._ppAns = {
    nameText:  ('nameText'  in ans) ? String(ans.nameText)  : undefined,
    scope:     scope,
    sheetName: ('scopeSheetName' in ans) ? ans.scopeSheetName : undefined,
    comment:   ('commentText' in ans) ? String(ans.commentText) : undefined,
    refersTo:  ('refersTo'  in ans) ? String(ans.refersTo)  : undefined
  };

  /* Danh sách Sheet lấy từ workbook đang chạy */
  var sheets = [];
  try{ sheets = XLWB.getState().sheets.filter(function(s){ return !s.hidden; }).map(function(s){ return s.name; }); }catch(e){}

  var sel = (typeof XLWB !== 'undefined') ? XLWB.getSelection() : {sheet:'',range:''};
  var defRef = '=' + (/^[A-Za-z_]\w*$/.test(sel.sheet) ? sel.sheet : "'" + sel.sheet + "'")
             + '!' + String(sel.range).replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');

  var inp = 'width:100%;padding:5px 8px;border:1px solid #94a3b8;border-radius:4px;font-size:14px;box-sizing:border-box;';
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:420px;gap:8px;padding:14px 16px;';
  body.innerHTML =
    '<div style="display:grid;grid-template-columns:90px 1fr;gap:8px;align-items:center;">'
   +  '<label style="font-size:14px;">Name:</label>'
   +  '<input type="text" id="pp_dn_name" placeholder="Nhập tên..." style="' + inp + '">'
   +  '<label style="font-size:14px;">Scope:</label>'
   +  '<select id="pp_dn_scope" style="' + inp + '"><option value="Workbook">Workbook</option>'
   +    sheets.map(function(n){ return '<option value="' + n + '">' + n + '</option>'; }).join('') + '</select>'
   +  '<label style="font-size:14px;">Comment:</label>'
   +  '<textarea id="pp_dn_comment" rows="2" style="' + inp + 'resize:vertical;font-family:Arial,sans-serif;"></textarea>'
   +  '<label style="font-size:14px;">Refers to:</label>'
   +  '<input type="text" id="pp_dn_refers" value="' + defRef + '" style="' + inp + '">'
   +'</div>'
   +'<div class="pp-error" id="pp_err_dn"></div>'
   +'<div class="pp-btn-row">'
   +  '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button>'
   +  '<button class="pp-btn pp-btn-ok" onclick="checkDefineNamePopup()">OK</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
}

function _dnNorm(s){ return String(s).replace(/\s|\$/g, '').replace(/'/g, '').toUpperCase(); }

function checkDefineNamePopup(){
  _hidePopupError('pp_err_dn');
  var a = window._ppAns || {}, errors = [];
  var name  = document.getElementById('pp_dn_name').value.trim();
  var scope = document.getElementById('pp_dn_scope').value;
  var cmt   = document.getElementById('pp_dn_comment').value.trim();
  var refs  = document.getElementById('pp_dn_refers').value.trim();

  if(a.nameText !== undefined && name.toLowerCase() !== a.nameText.trim().toLowerCase())
    errors.push('Name → "' + a.nameText + '"');

  if(a.scope === 'Workbook' && scope !== 'Workbook') errors.push('Scope → Workbook');
  if(a.scope === 'Sheet'    && scope !== a.sheetName) errors.push('Scope → ' + a.sheetName);

  if(a.comment !== undefined && cmt.toLowerCase() !== a.comment.trim().toLowerCase())
    errors.push('Comment → "' + a.comment + '"');

  if(a.refersTo !== undefined && _dnNorm(refs) !== _dnNorm(a.refersTo))
    errors.push('Refers to → ' + a.refersTo);

  if(errors.length){ _showPopupError('pp_err_dn', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'excel-find-replace' — Find and Replace (Excel) + Format
   Tham khảo popup 11 (Word). Dùng lại _createPopupShell / _showPopupError /
   _hidePopupError / closeMosPopup / checkCorrect
============================================================ */
(function(){
  var _old4 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-find-replace'){ openExcelFindReplacePopup(step); return; }
    return _old4.apply(this, arguments);
  };
})();

var XFR_FONTS  = ['Arial','Calibri','Times New Roman'];
var XFR_STYLES = ['Regular','Italic','Bold','Bold Italic'];
var XFR_COLORS = ['Black','Red','Blue'];
var XFR_FILLS  = ['Yellow','Light Red','Green'];

function openExcelFindReplacePopup(step){
  var box = _createPopupShell('Find and Replace');
  var ans = step.popupAnswer || {};

  var btn = ans.btnReplaceAll ? 'ReplaceAll' : ans.btnReplace ? 'Replace'
          : ans.btnFindAll ? 'FindAll' : ans.btnFindNext ? 'FindNext' : '';
  var within = ans.withinWorkbook ? 'Workbook' : ans.withinSheet ? 'Sheet' : '';
  var search = ans.searchColumns ? 'Columns' : ans.searchRows ? 'Rows' : '';
  var look   = ans.lookValues ? 'Values' : ans.lookNotes ? 'Notes' : ans.lookFormulas ? 'Formulas' : '';
  var tab    = ans.tabFind ? 'Find' : 'Replace';
  function has(k){ return (k in ans) ? ans[k] : undefined; }

  window._ppAns = {
    tab: tab,
    findWhat: has('findWhat') !== undefined ? String(ans.findWhat) : undefined,
    replaceWith: has('replaceWith') !== undefined ? String(ans.replaceWith) : undefined,
    action: btn, within: within, search: search, look: look,
    matchCase: has('matchCase'), matchEntire: has('matchEntire'),
    fmt: {
      find: { font:ans.findFont, style:ans.findStyle, size:ans.findSize, color:ans.findColor, fill:ans.findFill },
      repl: { font:ans.replFont, style:ans.replStyle, size:ans.replSize, color:ans.replColor, fill:ans.replFill }
    }
  };
  window._ppXfrTab = tab;
  window._ppXfrAction = '';
  window._ppXfrFmt = { find:{}, repl:{} };
  window._ppXfrTarget = 'find';

  var inp = 'width:100%;padding:4px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;';
  var sel = 'width:100%;font-size:14px;padding:3px 6px;';
  function opts(list){ return '<option value="">-- Chọn --</option>' + list.map(function(x){ return '<option>'+x+'</option>'; }).join(''); }
  function chk(id,label){ return '<label style="display:flex;align-items:center;gap:5px;font-size:14px;"><input type="checkbox" id="'+id+'"> '+label+'</label>'; }

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
body.style.cssText = 'padding:10px;min-width:560px;max-width:96vw;box-sizing:border-box;';
  body.innerHTML =
  '<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:12px;align-items:start;">'

  /* ===== CỘT TRÁI ===== */
  +'<div style="border:1px solid #94a3b8;border-radius:4px;overflow:hidden;">'
  +  '<div style="display:flex;border-bottom:1px solid #cbd5e1;background:#f1f5f9;">'
  +    '<button id="pp_xf_tab_Find" onclick="pp_xfrTab(\'Find\')" style="padding:5px 14px;font-size:14px;border:none;background:none;cursor:pointer;border-bottom:2px solid transparent;">Find</button>'
  +    '<button id="pp_xf_tab_Replace" onclick="pp_xfrTab(\'Replace\')" style="padding:5px 14px;font-size:14px;border:none;background:none;cursor:pointer;border-bottom:2px solid transparent;">Replace</button>'
  +  '</div>'
  +  '<div style="padding:10px;display:flex;flex-direction:column;gap:8px;">'
  +    '<div style="display:grid;grid-template-columns:auto 1fr;gap:6px;align-items:center;">'
  +      '<label style="font-size:14px;">Find what:</label><input type="text" id="pp_xf_find" placeholder="Nhập từ cần tìm..." style="'+inp+'">'
  +      '<label id="pp_xf_replLbl" style="font-size:14px;white-space:nowrap;">Replace with:</label><input type="text" id="pp_xf_repl" placeholder="Nhập từ thay thế..." style="'+inp+'">'
  +    '</div>'
  +    '<div><button class="pp-btn" id="pp_xf_moreBtn" onclick="pp_xfrMore()" style="font-size:14px;padding:3px 12px;">Options &gt;&gt;</button></div>'
  +    '<div id="pp_xf_more" style="display:none;border:1px solid #e2e8f0;border-radius:4px;padding:8px;">'
  +      '<div style="display:grid;grid-template-columns:auto 1fr;gap:6px;align-items:center;">'
  +        '<label style="font-size:14px;">Within:</label><select id="pp_xf_within" style="'+sel+'"><option value="Sheet">Sheet</option><option value="Workbook">Workbook</option></select>'
  +        '<label style="font-size:14px;">Search:</label><select id="pp_xf_search" style="'+sel+'"><option value="Rows">By Rows</option><option value="Columns">By Columns</option></select>'
  +        '<label style="font-size:14px;">Look in:</label><select id="pp_xf_look" style="'+sel+'"><option value="Formulas">Formulas</option><option value="Values">Values</option><option value="Notes">Notes</option></select>'
  +      '</div>'
  +      '<div style="display:flex;flex-direction:column;gap:3px;margin-top:6px;">'+chk('pp_xf_case','Match case')+chk('pp_xf_entire','Match entire cell contents')+'</div>'
  +    '</div>'
  +    '<div style="display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap;">'
  +      '<button class="pp-btn pp-btn-ok" id="pp_xf_bRA" onclick="pp_xfrDo(\'ReplaceAll\')" style="font-size:14px;">Replace All</button>'
  +      '<button class="pp-btn" id="pp_xf_bR" onclick="pp_xfrDo(\'Replace\')" style="font-size:14px;">Replace</button>'
  +      '<button class="pp-btn" onclick="pp_xfrDo(\'FindAll\')" style="font-size:14px;">Find All</button>'
  +      '<button class="pp-btn" onclick="pp_xfrDo(\'FindNext\')" style="font-size:14px;">Find Next</button>'
  +      '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()" style="font-size:14px;">Close</button>'
  +    '</div>'
  +    '<div class="pp-error" id="pp_err_xfr"></div>'
  +  '</div>'
  +'</div>'

/* ===== CỘT PHẢI: Format ===== */
+'<div style="border:1px solid #94a3b8;border-radius:4px;overflow:hidden;min-width:0;max-width:100%;box-sizing:border-box;">'
+  '<div style="padding:6px 10px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;font-size:14px;font-weight:bold;color:#2563eb;">Format</div>'
+  '<div style="padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0;box-sizing:border-box;">'
+    '<div style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px;align-items:center;min-width:0;">'
+      '<label style="font-size:14px;white-space:nowrap;">Áp dụng cho:</label>'
+      '<select id="pp_xf_target" onchange="pp_xfrTarget()" style="'+sel+'width:165px;max-width:100%;min-width:0;box-sizing:border-box;"><option value="find">Find what</option><option value="repl">Replace with</option></select>'
+      '<label style="font-size:14px;white-space:nowrap;">Font:</label><select id="pp_xf_font" onchange="pp_xfrSave()" style="'+sel+'width:165px;max-width:100%;min-width:0;box-sizing:border-box;">'+opts(XFR_FONTS)+'</select>'
+      '<label style="font-size:14px;white-space:nowrap;">Font style:</label><select id="pp_xf_style" onchange="pp_xfrSave()" style="'+sel+'width:165px;max-width:100%;min-width:0;box-sizing:border-box;">'+opts(XFR_STYLES)+'</select>'
+      '<label style="font-size:14px;white-space:nowrap;">Size:</label><input type="number" id="pp_xf_size" min="1" max="999" oninput="pp_xfrSave()" placeholder="Cỡ chữ" style="'+inp+'width:165px;max-width:100%;min-width:0;box-sizing:border-box;">'
+      '<label style="font-size:14px;white-space:nowrap;">Font color:</label><select id="pp_xf_color" onchange="pp_xfrSave()" style="'+sel+'width:165px;max-width:100%;min-width:0;box-sizing:border-box;">'+opts(XFR_COLORS)+'</select>'
+      '<label style="font-size:14px;white-space:nowrap;">Fill color:</label><select id="pp_xf_fill" onchange="pp_xfrSave()" style="'+sel+'width:165px;max-width:100%;min-width:0;box-sizing:border-box;">'+opts(XFR_FILLS)+'</select>'
+    '</div>'
+    '<div style="font-size:12px;color:#64748b;">Chọn "Áp dụng cho" rồi thiết lập định dạng cho từng ô.</div>'
+  '</div>'
+'</div>'

  +'</div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_xfrTab(tab);
}

function pp_xfrTab(t){
  window._ppXfrTab = t;
  ['Find','Replace'].forEach(function(x){
    var b = document.getElementById('pp_xf_tab_'+x); if(!b) return;
    var on = (x === t);
    b.style.borderBottom = on ? '2px solid #2563eb' : '2px solid transparent';
    b.style.color        = on ? '#2563eb' : '#64748b';
    b.style.fontWeight   = on ? 'bold' : 'normal';
  });
  var isR = (t === 'Replace');
  var lbl = document.getElementById('pp_xf_replLbl'), rep = document.getElementById('pp_xf_repl');
  var bRA = document.getElementById('pp_xf_bRA'), bR = document.getElementById('pp_xf_bR');
  if(lbl) lbl.style.display = isR ? '' : 'none';
  if(rep) rep.style.display = isR ? '' : 'none';
  if(bRA) bRA.style.display = isR ? '' : 'none';
  if(bR)  bR.style.display  = isR ? '' : 'none';
}
function pp_xfrMore(){
  var s = document.getElementById('pp_xf_more'), b = document.getElementById('pp_xf_moreBtn');
  var open = (s.style.display === 'block');
  s.style.display = open ? 'none' : 'block';
  b.textContent = open ? 'Options >>' : '<< Options';
}
/* Lưu / nạp định dạng theo đối tượng đang chọn (Find what / Replace with) */
function pp_xfrSave(){
  var t = window._ppXfrTarget, f = window._ppXfrFmt[t];
  f.font  = document.getElementById('pp_xf_font').value;
  f.style = document.getElementById('pp_xf_style').value;
  f.size  = document.getElementById('pp_xf_size').value;
  f.color = document.getElementById('pp_xf_color').value;
  f.fill  = document.getElementById('pp_xf_fill').value;
}
function pp_xfrTarget(){
  pp_xfrSave();                                   // lưu đối tượng cũ trước khi chuyển
  var t = document.getElementById('pp_xf_target').value, f = window._ppXfrFmt[t];
  window._ppXfrTarget = t;
  document.getElementById('pp_xf_font').value  = f.font  || '';
  document.getElementById('pp_xf_style').value = f.style || '';
  document.getElementById('pp_xf_size').value  = f.size  || '';
  document.getElementById('pp_xf_color').value = f.color || '';
  document.getElementById('pp_xf_fill').value  = f.fill  || '';
}
function pp_xfrDo(action){ window._ppXfrAction = action; checkExcelFindReplacePopup(); }

function checkExcelFindReplacePopup(){
  _hidePopupError('pp_err_xfr');
  pp_xfrSave();
  var a = window._ppAns || {}, errors = [], isR = (window._ppXfrTab === 'Replace');
  function v(id){ var e = document.getElementById(id); return e ? e.value : ''; }
  function c(id){ var e = document.getElementById(id); return e ? e.checked : false; }
  function same(x,y){ return String(x).trim().toLowerCase() === String(y).trim().toLowerCase(); }

  if(a.tab && window._ppXfrTab !== a.tab) errors.push('Tab → ' + a.tab);
  if(a.findWhat !== undefined && !same(v('pp_xf_find'), a.findWhat)) errors.push('Find what → "' + a.findWhat + '"');
  if(a.replaceWith !== undefined && !same(v('pp_xf_repl'), a.replaceWith)) errors.push('Replace with → "' + a.replaceWith + '"');
  if(a.action && window._ppXfrAction !== a.action) errors.push('Nút bấm → ' + a.action);
  if(a.within && v('pp_xf_within') !== a.within) errors.push('Within → ' + a.within);
  if(a.search && v('pp_xf_search') !== a.search) errors.push('Search → By ' + a.search);
  if(a.look   && v('pp_xf_look')   !== a.look)   errors.push('Look in → ' + a.look);
  if(a.matchCase  !== undefined && c('pp_xf_case')   !== a.matchCase)  errors.push('Match case → ' + a.matchCase);
  if(a.matchEntire!== undefined && c('pp_xf_entire') !== a.matchEntire) errors.push('Match entire cell contents → ' + a.matchEntire);

  [['find','Find what'],['repl','Replace with']].forEach(function(p){
    var want = a.fmt[p[0]], got = window._ppXfrFmt[p[0]];
    if(want.font  && got.font  !== want.font)  errors.push('Format ' + p[1] + ' / Font → ' + want.font);
    if(want.style && got.style !== want.style) errors.push('Format ' + p[1] + ' / Style → ' + want.style);
    if(want.size !== undefined && parseInt(got.size) !== want.size) errors.push('Format ' + p[1] + ' / Size → ' + want.size);
    if(want.color && got.color !== want.color) errors.push('Format ' + p[1] + ' / Color → ' + want.color);
    if(want.fill  && got.fill  !== want.fill)  errors.push('Format ' + p[1] + ' / Fill → ' + want.fill);
  });

  if(errors.length){ _showPopupError('pp_err_xfr', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'move-copy-sheet' và 'rename-sheet'
{ text:'Bước 5. Click phải trên tab "Misc (2)" & chọn lệnh Rename, nhập tên mới theo yêu cầu.',
  popupType:'rename-sheet',
  imgResult:'images/EResult_Rename.png', imgFinal:'images/EResult_Rename.png',
  hotspot:{x:0,y:0,w:10,h:10},
  xlApply:function(X){ X.renameSheet('Misc (2)','New Data'); },
  popupAnswer:{ viaContext:true, newName:'New Data',
    xlVerify:[ {sheet:'New Data',cell:'B5',value:'Project 1'}, {sheet:'Misc',cell:'B5',value:'Project 1'}, {sheetAbsent:'Misc (2)'} ] } }
]),

xlPick('Bước 5. Tại sheet vừa sao chép, nháy chọn mở rộng lệnh "Định dạng ô" & chọn lệnh "Đổi tên trang tính".', 'Home',
  	{midImage:'images/ESub_mrFormat.png', stage1Label:'Format', stage2Label:'Rename Sheet', menuWidth:'',
   	hotspots:[ {x:0,y:48,w:179,h:24,label:''}, {x:0,y:97,w:181,h:24,label:''}, {x:0,y:214,w:181,h:26,label:''} ],
   	correctIndex:2 },
  	{img:'images/EHome2_buoc2.png', imgResult:'images/EResult_Rename.png', imgFinal:'images/EResult_Rename.png',
   	hotspot:{x:372,y:35,w:67,h:99} }),
{ text:'Bước 6. Trên hộp thoại mới, thay tên theo yêu cầu & chọn xác nhận.',
  	popupType:'rename-sheet',
  	imgResult:'images/EResult_Rename.png', imgFinal:'images/EResult_Rename.png',
  	hotspot:{x:0,y:0,w:10,h:10},
  	xlApply:function(X){ X.renameSheet('Misc (2)','New Data'); },
  	popupAnswer:{ newName:'New Data',
    	xlVerify:[ {sheet:'New Data',cell:'B5',value:'Project 1'}, {sheet:'Misc',cell:'B5',value:'Project 1'}, {sheetAbsent:'Misc (2)'} ] } }
]),
============================================================ */
(function(){
  var _old5 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'move-copy-sheet'){ openMoveCopySheetPopup(step); return; }
    if(step && step.popupType === 'rename-sheet'){ openRenameSheetPopup(step); return; }
    return _old5.apply(this, arguments);
  };
})();

function _mcEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _mcSheets(){
  try{ return XLWB.getState().sheets.filter(function(s){ return !s.hidden; }).map(function(s){ return s.name; }); }
  catch(e){ return []; }
}

/* ---------- Move or Copy ---------- */
function openMoveCopySheetPopup(step){
  var box = _createPopupShell('Move or Copy');
  var ans = step.popupAnswer || {};
  window._ppAns = {
    before:     ('beforeSheet' in ans) ? String(ans.beforeSheet) : undefined,
    createCopy: ('createCopy'  in ans) ? ans.createCopy : undefined,
    toBookNew:  ('toBookNew'   in ans) ? ans.toBookNew  : undefined
  };
  var names = _mcSheets(), active = '';
  try{ active = XLWB.getSelection().sheet; }catch(e){}
  var idx = names.indexOf(active);
  var def = (idx >= 0 && idx < names.length - 1) ? names[idx + 1] : '(move to end)';   // giống Excel: mặc định là sheet liền sau
  var list = names.concat(['(move to end)']);
  var inp = 'width:100%;padding:5px 8px;border:1px solid #94a3b8;border-radius:4px;font-size:14px;box-sizing:border-box;';

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:340px;gap:8px;padding:14px 16px;';
  body.innerHTML =
    '<div style="font-size:14px;">Move selected sheets</div>'
   +'<div><label style="font-size:14px;">To book:</label>'
   +  '<select id="pp_mc_book" style="'+inp+'"><option value="cur">Mos-Excel-Test.xlsx</option><option value="new">(new book)</option></select></div>'
   +'<div><label style="font-size:14px;">Before sheet:</label>'
   +  '<select id="pp_mc_before" size="5" style="'+inp+'height:110px;">'
   +  list.map(function(n){ return '<option value="'+_mcEsc(n)+'"'+(n===def?' selected':'')+'>'+_mcEsc(n)+'</option>'; }).join('')
   +  '</select></div>'
   +'<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="pp_mc_copy"> Create a copy</label>'
   +'<div class="pp-error" id="pp_err_mc"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkMoveCopySheetPopup()">OK</button></div>';
  box.appendChild(body);

if(window._ppAns.viaContext){
  var hdr = box.querySelector('.mos-popup-header');
  if(hdr) hdr.style.display = 'none';                       // bỏ tiêu đề "Rename Sheet"
  var bar = body.querySelector('.pp-btn-row');
  if(bar) bar.style.display = 'none';                        // bỏ nút Cancel / OK
  box.style.background = 'transparent';
  box.style.border = 'none';
  box.style.boxShadow = 'none';
  body.style.background = 'transparent';
  var ov = box.closest('.mos-popup-overlay');
  ov.style.background = 'rgba(0,0,0,0.12)';
  ov.style.alignItems = 'flex-end';                          // đặt thanh tab ở đáy như Excel thật
  ov.style.paddingTop = '0';
  document.getElementById('pp_rn_hint').style.cssText += ';background:#fff;padding:6px 10px;border-radius:4px;';
}

  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
}
function checkMoveCopySheetPopup(){
  _hidePopupError('pp_err_mc');
  var a = window._ppAns || {}, errors = [];
  var before = document.getElementById('pp_mc_before').value;
  var copy   = document.getElementById('pp_mc_copy').checked;
  var isNew  = document.getElementById('pp_mc_book').value === 'new';
  if(a.toBookNew !== undefined && isNew !== a.toBookNew) errors.push('To book → ' + (a.toBookNew ? '(new book)' : 'workbook hiện tại'));
  if(a.before !== undefined && before !== a.before) errors.push('Before sheet → ' + a.before);
  if(a.createCopy !== undefined && copy !== a.createCopy) errors.push('Create a copy → ' + (a.createCopy ? 'chọn' : 'bỏ chọn'));
  if(errors.length){ _showPopupError('pp_err_mc', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  window._ppMcBefore = before;
  closeMosPopup(); checkCorrect();
}

/* ---------- Rename Sheet: sửa tên trên tab, hỗ trợ click phải (viaContext) ---------- */
var RN_MENU = ['Insert...','Delete','Rename','Move or Copy...','View Code','Protect Sheet...','Tab Color','Hide','Unhide...','Select All Sheets'];

function _rnCloseMenu(){ var m = document.getElementById('pp_rn_menu'); if(m) m.remove(); }

function openRenameSheetPopup(step){
  var box = _createPopupShell('Rename Sheet');
  var ans = step.popupAnswer || {};

  window._ppAns = {
    newName: ('newName' in ans) ? String(ans.newName) : undefined,
    viaContext: ans.viaContext === true
  };
  var names = _mcSheets(), active = ans.targetSheet || '';
  if(!active){ try{ active = XLWB.getSelection().sheet; }catch(e){} }

  window._ppRn = { names:names, target:active, editing: !window._ppAns.viaContext };
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:520px;gap:10px;padding:14px 16px;';
  body.innerHTML =
    '<div id="pp_rn_hint" style="font-size:14px;color:#374151;"></div>'
   +'<div id="pp_rn_tabs" style="display:flex;gap:3px;align-items:center;background:#e6e6e6;padding:6px;border:1px solid #ccc;overflow-x:auto;"></div>'
   +'<div class="pp-error" id="pp_err_rn"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="_rnCloseMenu();closeMosPopup()">Cancel</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkRenameSheetPopup()">OK</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_rnRender();

  /* bấm ra ngoài thì đóng menu chuột phải */
  document.addEventListener('click', _rnCloseMenu);
}

function pp_rnRender(){
  var st = window._ppRn, tabsEl = document.getElementById('pp_rn_tabs');
  var hint = document.getElementById('pp_rn_hint');
  if(!tabsEl) return;
  hint.innerHTML = st.editing
    ? 'Tên tab đang ở chế độ sửa. Nhập tên mới rồi nhấn <b>Enter</b>.'
    : 'Click phải vào tab cần đổi tên, chọn lệnh <b>Rename</b>.';
  tabsEl.innerHTML = '';
  st.names.forEach(function(n){
    if(st.editing && n === st.target){
      var inp = document.createElement('input');
      inp.id = 'pp_rn_input'; inp.type = 'text'; inp.value = n;
      inp.style.cssText = 'width:130px;padding:3px 8px;font-size:14px;border:2px solid #217346;background:#fff;color:#217346;font-weight:bold;outline:none;';
      inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); checkRenameSheetPopup(); } });
      tabsEl.appendChild(inp);
      setTimeout(function(){ inp.focus(); inp.select(); }, 30);
      return;
    }
    var sp = document.createElement('span');
    var on = (n === st.target);
    sp.textContent = n;
    sp.style.cssText = 'padding:3px 12px;font-size:14px;border:1px solid #bbb;cursor:default;user-select:none;'
      + (on ? 'background:#fff;color:#217346;font-weight:bold;' : 'background:#f3f3f3;color:#333;');
    sp.addEventListener('contextmenu', function(e){
      e.preventDefault();
      if(window._ppAns.viaContext) pp_rnMenu(e.clientX, e.clientY, n);
    });
    tabsEl.appendChild(sp);
  });
}

function pp_rnMenu(x, y, sheetName){
  _rnCloseMenu(); _hidePopupError('pp_err_rn');
  var m = document.createElement('div');
  m.id = 'pp_rn_menu';
  m.style.cssText = 'position:fixed;left:'+x+'px;top:'+y+'px;background:#fff;border:1px solid #999;'
                  +'box-shadow:2px 2px 6px rgba(0,0,0,.3);z-index:100000;font:14px Arial;min-width:180px;';
  RN_MENU.forEach(function(it){
    var d = document.createElement('div');
    d.textContent = it;
    d.style.cssText = 'padding:5px 14px;cursor:pointer;';
    d.onmouseenter = function(){ d.style.background = '#e8f1fb'; };
    d.onmouseleave = function(){ d.style.background = ''; };
    d.addEventListener('click', function(e){
      e.stopPropagation(); _rnCloseMenu();
      if(it !== 'Rename'){ _showPopupError('pp_err_rn', '❌ Sai! Lệnh "' + it + '" không phải lệnh cần chọn. Hãy chọn: Rename'); return; }
      if(sheetName !== window._ppRn.target){ _showPopupError('pp_err_rn', '❌ Sai Sheet! Hãy click phải vào tab: ' + window._ppRn.target); return; }
      window._ppRn.editing = true;
      pp_rnRender();
    });
    m.appendChild(d);
  });
  document.body.appendChild(m);
}

function checkRenameSheetPopup(){
  _hidePopupError('pp_err_rn');
  var a = window._ppAns || {}, el = document.getElementById('pp_rn_input');
  if(!el){
    _showPopupError('pp_err_rn', '❌ Chưa đổi tên! Click phải vào tab "' + window._ppRn.target + '", chọn Rename rồi nhập tên mới.');
    return;
  }
  var v = el.value.trim();
  if(a.newName !== undefined && v.toLowerCase() !== a.newName.trim().toLowerCase()){
    _showPopupError('pp_err_rn', '❌ Chưa đúng! Tên Sheet → "' + a.newName + '"'); return;
  }
  _rnCloseMenu();
  closeMosPopup(); checkCorrect();
}
/* ============================================================
   POPUP 'sheet-context' — click phải trên tab Sheet, chọn lệnh trong menu
============================================================ */
(function(){
  var _oldSC = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'sheet-context'){ openSheetContextPopup(step); return; }
    return _oldSC.apply(this, arguments);
  };
})();

function openSheetContextPopup(step){
  var box = _createPopupShell('Sheet tab');
  var a = window._ppAns = step.popupAnswer || {};
  window._ppSc = { sel:'', renaming:false, done:false, pos:0 };
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:520px;gap:10px;padding:14px 16px;';
  body.innerHTML =
    '<div style="font-size:14px;color:#374151;">Click phải vào tab cần thao tác, chọn lệnh trong menu.</div>'
   +'<div id="pp_sc_tabs" style="display:flex;gap:3px;align-items:center;background:#e6e6e6;padding:6px;border:1px solid #ccc;overflow-x:auto;"></div>'
   +'<div id="pp_sc_ov" style="display:none;"></div>'
   +'<div class="pp-error" id="pp_err_sc"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="_rnCloseMenu();closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_scTabs();
  document.addEventListener('click', _rnCloseMenu);
}

function pp_scTabs(){
  var st = window._ppSc, a = window._ppAns || {}, tabs = document.getElementById('pp_sc_tabs');
  if(!tabs) return;
  tabs.innerHTML = '';
  _mcSheets().forEach(function(n, i){
    if(st.renaming && n === a.targetSheet){
      var inp = document.createElement('input');
      inp.type = 'text'; inp.value = n;
      inp.style.cssText = 'width:130px;padding:3px 8px;font-size:14px;border:2px solid #217346;background:#fff;color:#217346;font-weight:bold;outline:none;';
      inp.addEventListener('keydown', function(e){
        if(e.key === 'Enter'){ e.preventDefault(); pp_scRenameOk(inp.value); }
        else if(e.key === 'Escape'){ st.renaming = false; pp_scTabs(); }
      });
      tabs.appendChild(inp);
      setTimeout(function(){ inp.focus(); inp.select(); }, 30);
      return;
    }
    var sp = document.createElement('span');
    var on = (st.sel ? n === st.sel : i === 0);
    sp.textContent = n;
    sp.style.cssText = 'padding:3px 12px;font-size:14px;border:1px solid #bbb;cursor:default;user-select:none;'
      + (on ? 'background:#fff;color:#217346;font-weight:bold;' : 'background:#f3f3f3;color:#333;');
    sp.addEventListener('contextmenu', function(e){
      e.preventDefault();
      if(st.done || st.renaming) return;
      st.sel = n; pp_scTabs(); pp_scMenu(e.clientX, e.clientY, n);
    });
    tabs.appendChild(sp);
  });
}

function pp_scMenu(x, y, sheetName){
  _rnCloseMenu(); _hidePopupError('pp_err_sc');
  var m = document.createElement('div');
  m.id = 'pp_rn_menu';
  m.style.cssText = 'position:fixed;left:'+x+'px;top:'+y+'px;background:#fff;border:1px solid #999;box-shadow:2px 2px 6px rgba(0,0,0,.3);z-index:100000;font:14px Arial;min-width:180px;';
  RN_MENU.forEach(function(it){
    var d = document.createElement('div');
    d.textContent = it;
    d.style.cssText = 'padding:5px 14px;cursor:pointer;';
    d.onmouseenter = function(){ d.style.background = '#e8f1fb'; };
    d.onmouseleave = function(){ d.style.background = ''; };
    d.addEventListener('click', function(e){ e.stopPropagation(); _rnCloseMenu(); pp_scPick(it, sheetName); });
    m.appendChild(d);
  });
  document.body.appendChild(m);
}

function pp_scPick(it, sheetName){
  var a = window._ppAns || {}, st = window._ppSc;
  _hidePopupError('pp_err_sc');
  if(a.command !== undefined && it !== a.command){ _showPopupError('pp_err_sc','❌ Sai! Lệnh "' + it + '" không phải lệnh cần chọn. Hãy chọn: ' + a.command); return; }
  if(a.targetSheet !== undefined && sheetName !== a.targetSheet){ _showPopupError('pp_err_sc','❌ Sai Sheet! Hãy click phải vào tab: ' + a.targetSheet); return; }
  if(a.newName !== undefined && it === 'Rename'){ st.renaming = true; pp_scTabs(); return; }
  if(a.overlay){ pp_scOverlay(a.overlay); return; }
  try{ XLWB.goto((/^[A-Za-z_]\w*$/.test(sheetName) ? sheetName : "'" + sheetName + "'") + '!A1'); }catch(e2){}
  closeMosPopup(); checkCorrect();
}

function pp_scRenameOk(val){
  var a = window._ppAns || {}, st = window._ppSc;
  if(String(val).trim().toLowerCase() !== String(a.newName).trim().toLowerCase()){
    _showPopupError('pp_err_sc','❌ Chưa đúng! Tên Sheet → "' + a.newName + '"'); return;
  }
  st.done = true; closeMosPopup(); checkCorrect();
}

/* Ảnh phủ: o = {img, width?, hotspots:[{x,y,w,h}], correct:[chỉ số hotspot, theo thứ tự cần bấm]} */
function pp_scOverlay(o){
  var st = window._ppSc, wrap = document.getElementById('pp_sc_ov'); if(!wrap) return;
  st.pos = 0; st.done = false;
  wrap.style.cssText = 'display:block;position:relative;border:1px solid #94a3b8;background:#fff;';
  wrap.innerHTML = '';
  var img = document.createElement('img');
  img.src = o.img; img.style.cssText = 'display:block;max-width:100%;' + (o.width ? 'width:' + o.width + ';' : '');
  wrap.appendChild(img);
  var dbg = (typeof debugMode !== 'undefined' && debugMode), els = [];
  function place(){
    var nw = img.naturalWidth, nh = img.naturalHeight; if(!nw || !nh) return;
    els.forEach(function(it){
      it.d.style.left = (it.h.x / nw * 100) + '%'; it.d.style.top = (it.h.y / nh * 100) + '%';
      it.d.style.width = (it.h.w / nw * 100) + '%'; it.d.style.height = (it.h.h / nh * 100) + '%';
    });
  }
  (o.hotspots || []).forEach(function(h, i){
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;cursor:pointer;box-sizing:border-box;' + (dbg ? 'border:2px dashed red;background:rgba(255,0,0,.15);' : '');
    d.addEventListener('click', function(e){ e.stopPropagation(); pp_scOvClick(i, d, o); });
    wrap.appendChild(d); els.push({d:d, h:h});
  });
  img.addEventListener('load', place); if(img.complete) place();
  if(dbg){
    var info=function(i){ var cb=document.getElementById('coordBox'), h=o.hotspots[i]; if(cb){ cb.style.display='block'; cb.innerHTML='Hotspot '+i+' → {x:'+Math.round(h.x)+', y:'+Math.round(h.y)+', w:'+Math.round(h.w)+', h:'+Math.round(h.h)+'}'; } };
    els.forEach(function(it,i){
      var d=it.d, hs=it.h, rh=document.createElement('div');
      rh.style.cssText='position:absolute;right:-5px;bottom:-5px;width:10px;height:10px;background:#f59e0b;border:1px solid #fff;cursor:se-resize;';
      d.appendChild(rh); d.style.cursor='move';
      var mode=null,sx=0,sy=0;
      d.addEventListener('mousedown',function(e){ mode=(e.target===rh)?'r':'m'; sx=e.clientX; sy=e.clientY; e.preventDefault(); e.stopPropagation(); info(i); });
      document.addEventListener('mousemove',function(e){ if(!mode) return;
        var k=img.naturalWidth/img.getBoundingClientRect().width, dx=(e.clientX-sx)*k, dy=(e.clientY-sy)*k;
        if(mode==='m'){ hs.x+=dx; hs.y+=dy; } else { hs.w=Math.max(8,hs.w+dx); hs.h=Math.max(8,hs.h+dy); }
        sx=e.clientX; sy=e.clientY; place(); info(i); });
      document.addEventListener('mouseup',function(){ mode=null; });
    });
  }
  img.addEventListener('click', function(e){
    if(dbg){
      var r = img.getBoundingClientRect(), cb = document.getElementById('coordBox');
      if(cb){ cb.style.display = 'block'; cb.innerHTML = 'Vừa click: x=' + Math.round((e.clientX - r.left) * img.naturalWidth / r.width) + ', y=' + Math.round((e.clientY - r.top) * img.naturalHeight / r.height); }
      return;
    }
    if(!st.done) _showPopupError('pp_err_sc','❌ Sai vị trí! Hãy bấm đúng mục theo yêu cầu.');
  });
}

function pp_scOvClick(i, d, o){
  var st = window._ppSc; if(st.done) return;
  _hidePopupError('pp_err_sc');
  var need = (o.correct || [])[st.pos];
  if(i !== need){ _showPopupError('pp_err_sc','❌ Sai! Hãy bấm đúng mục theo yêu cầu.'); return; }
  d.style.background = 'rgba(22,163,74,.25)'; d.style.border = '2px solid #16a34a';
  st.pos++;
  if(st.pos >= o.correct.length){ st.done = true; setTimeout(function(){ closeMosPopup(); checkCorrect(); }, 350); }
}

/* ============================================================
   POPUP 'file-browse' — Hộp thoại tìm file (Insert Picture / Import Data)
============================================================ */
(function(){
  var _old6 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'file-browse'){ openFileBrowsePopup(step); return; }
    return _old6.apply(this, arguments);
  };
})();

/* ---- CÂY THƯ MỤC: sửa tại đây nếu muốn đổi file ---- */
var FB_FOLDERS = [
  {k:'Desktop',   label:'Desktop',         icon:'🖥', path:'This PC > Desktop'},
  {k:'Downloads', label:'Downloads',       icon:'⬇', path:'This PC > Downloads'},
  {k:'Documents', label:'Documents',       icon:'📁', path:'This PC > Documents'},
  {k:'C:',        label:'Local Disk (C:)', icon:'💽', path:'This PC > Local Disk (C:)'}
];
var FB_FILES = {
  'Desktop':  [ {n:'HuongDan.pdf',  t:'doc', s:'310 KB', d:'05/02/2024'}, {n:'banner.png', t:'img', s:'88 KB',  d:'11/02/2024'} ],
  'Downloads':[ {n:'Bai Tap 5 Import.txt', t:'doc', s:'1 KB', d:'20/03/2024'}, {n:'photo.jpg', t:'img', s:'540 KB', d:'21/03/2024'} ],
  'Documents':[ {n:'DuLieu.xlsx',   t:'doc', s:'46 KB',  d:'02/04/2024'}, {n:'logo.png',  t:'img', s:'12 KB',  d:'03/04/2024'} ],
  'C:':       [ {n:'BaoCao.docx',   t:'doc', s:'24 KB',  d:'15/01/2024'}, {n:'icon.png',  t:'img', s:'6 KB',   d:'16/01/2024'} ]
};
var FB_ICON = {docx:'📘', xlsx:'📗', pdf:'📕', txt:'📄', png:'🖼', jpg:'🖼'};

function _fbEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _fbExt(n){ return (n.split('.').pop() || '').toLowerCase(); }
function _fbFolder(k){ return FB_FOLDERS.filter(function(f){ return f.k === k; })[0]; }

function openFileBrowsePopup(step){
  var ans = step.popupAnswer || {};
  var mode = ans.modeDocument ? 'document' : 'picture';
  var folder = ans.folderDesktop ? 'Desktop' : ans.folderDownloads ? 'Downloads'
             : ans.folderDocuments ? 'Documents' : ans.folderC ? 'C:' : undefined;
  window._ppAns = {
    mode: mode, folder: folder,
    fileName: ('fileName' in ans) ? String(ans.fileName) : undefined
  };
  window._ppFb = { folder:'C:', selected:'', mode:mode, filter: (mode === 'picture' ? 'pic' : 'all'), list:[] };

  var box = _createPopupShell(mode === 'picture' ? 'Insert Picture' : 'Import Data');
  var okLabel = (mode === 'picture') ? 'Insert' : 'Import';
  var inp = 'padding:4px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;';
  var filterOpts = (mode === 'picture')
    ? '<option value="pic">All Pictures</option><option value="all">All Files (*.*)</option>'
    : '<option value="all">All Files (*.*)</option><option value="txt">Text Files (*.txt)</option>';

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:640px;max-width:96%;gap:8px;padding:10px 12px;';
  body.innerHTML =
    '<div id="pp_fb_addr" style="padding:5px 10px;border:1px solid #94a3b8;border-radius:3px;background:#fff;font-size:14px;color:#374151;"></div>'
   +'<div style="display:grid;grid-template-columns:170px 1fr;border:1px solid #94a3b8;border-radius:3px;background:#fff;min-height:200px;">'
   +  '<div id="pp_fb_nav" style="border-right:1px solid #e2e8f0;padding:6px 0;background:#f8fafc;"></div>'
   +  '<div id="pp_fb_list" style="padding:0;"></div>'
   +'</div>'
   +'<div style="display:grid;grid-template-columns:auto 1fr auto;gap:6px 8px;align-items:center;">'
   +  '<label style="font-size:14px;">File name:</label>'
   +  '<input type="text" id="pp_fb_name" placeholder="Chọn file hoặc nhập tên..." style="'+inp+'">'
   +  '<select id="pp_fb_filter" onchange="pp_fbFilter()" style="'+inp+'">'+filterOpts+'</select>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_fb"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="pp_fbOk()">'+okLabel+'</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_fbRender();
}

function pp_fbRender(){
  var st = window._ppFb, f = _fbFolder(st.folder);
  document.getElementById('pp_fb_addr').textContent = '📂 ' + f.path;

  document.getElementById('pp_fb_nav').innerHTML = FB_FOLDERS.map(function(x){
    var on = (x.k === st.folder);
    return '<div onclick="pp_fbOpen(\''+x.k+'\')" style="padding:6px 12px;font-size:14px;cursor:pointer;'
         + (on ? 'background:#dbeafe;font-weight:bold;color:#1d4ed8;' : 'color:#374151;') + '">'
         + x.icon + ' ' + x.label + '</div>';
  }).join('');

  st.list = (FB_FILES[st.folder] || []).filter(function(file){
    if(st.filter === 'pic') return file.t === 'img';
    if(st.filter === 'txt') return _fbExt(file.n) === 'txt';
    return true;
  });
  var h = '<div style="display:grid;grid-template-columns:1fr 100px 70px;padding:5px 10px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:bold;color:#64748b;">'
        + '<span>Name</span><span>Date modified</span><span>Size</span></div>';
  if(!st.list.length) h += '<div style="padding:20px;text-align:center;color:#94a3b8;font-size:14px;">No items match your search.</div>';
  st.list.forEach(function(file, i){
    var on = (file.n === st.selected);
    h += '<div onclick="pp_fbPick('+i+')" ondblclick="pp_fbPick('+i+');pp_fbOk()" '
       + 'style="display:grid;grid-template-columns:1fr 100px 70px;padding:6px 10px;font-size:14px;cursor:pointer;'
       + (on ? 'background:#dbeafe;' : '') + '">'
       + '<span>' + (FB_ICON[_fbExt(file.n)] || '📄') + ' ' + _fbEsc(file.n) + '</span>'
       + '<span style="color:#64748b;">' + file.d + '</span><span style="color:#64748b;">' + file.s + '</span></div>';
  });
  document.getElementById('pp_fb_list').innerHTML = h;
}
function pp_fbOpen(k){
  var st = window._ppFb; st.folder = k; st.selected = '';
  document.getElementById('pp_fb_name').value = '';
  _hidePopupError('pp_err_fb'); pp_fbRender();
}
function pp_fbPick(i){
  var st = window._ppFb, file = st.list[i]; if(!file) return;
  st.selected = file.n;
  document.getElementById('pp_fb_name').value = file.n;
  pp_fbRender();
}
function pp_fbFilter(){
  window._ppFb.filter = document.getElementById('pp_fb_filter').value;
  pp_fbRender();
}
function pp_fbOk(){
  _hidePopupError('pp_err_fb');
  var st = window._ppFb, a = window._ppAns || {}, errors = [];
  var name = document.getElementById('pp_fb_name').value.trim();
  if(!name){ _showPopupError('pp_err_fb', '⚠️ Hãy chọn một file trước.'); return; }
  var exists = (FB_FILES[st.folder] || []).some(function(f){ return f.n.toLowerCase() === name.toLowerCase(); });
  if(!exists){ _showPopupError('pp_err_fb', '❌ Không tìm thấy file "' + name + '" trong thư mục này.'); return; }

  if(a.folder !== undefined && st.folder !== a.folder) errors.push('Thư mục → ' + _fbFolder(a.folder).label);
  if(a.fileName !== undefined && name.toLowerCase() !== a.fileName.trim().toLowerCase()) errors.push('File → "' + a.fileName + '"');
  if(errors.length){ _showPopupError('pp_err_fb', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'excel-sort' — Hộp thoại Sort (Excel), nhiều mức
   Tham khảo popup 30 (Word). Dùng lại _createPopupShell / _showPopupError /
   _hidePopupError / closeMosPopup / checkCorrect
============================================================ */
(function(){
  var _old7 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-sort'){ openExcelSortPopup(step); return; }
    return _old7.apply(this, arguments);
  };
})();

function _xsLetter(i){ var s=''; i++; while(i>0){ var m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; }
function _xsIdx(s){ var n=0; for(var i=0;i<s.length;i++) n=n*26+s.charCodeAt(i)-64; return n-1; }
function _xsEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _xsLabel(col){ return (window._ppXs.hdr && col.header) ? col.header : 'Column ' + col.L; }
function _xsColOf(L){ return window._ppXs.cols.filter(function(c){ return c.L === L; })[0]; }
function _xsOrdName(type, o){
  if(o === 'custom') return 'Custom List';
  if(type === 'num') return o === 'asc' ? 'Smallest to Largest' : 'Largest to Smallest';
  return o === 'asc' ? 'A to Z' : 'Z to A';
}

function openExcelSortPopup(step){
  var box = _createPopupShell('Sort');
  var ans = step.popupAnswer || {};

  var lv = [];
  for(var n = 1; n <= 6; n++){
    if(('sortBy' + n) in ans) lv.push({ by:String(ans['sortBy'+n]), order:ans['order'+n], list:ans['list'+n] });
  }
  window._ppAns = { hasHeader: ('hasHeader' in ans) ? ans.hasHeader : undefined, levels: lv };

  var sheet = ''; try{ sheet = XLWB.getSelection().sheet; }catch(e){}
  var m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(String(ans.range || '')) || /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec('A1:A2');
  var c1 = _xsIdx(m[1]), c2 = _xsIdx(m[3]), r1 = +m[2], cols = [];
  for(var c = c1; c <= c2; c++){
    var L = _xsLetter(c), h = XLWB.getCell(sheet, L + r1), d = XLWB.getCell(sheet, L + (r1 + 1));
    cols.push({ L:L, header: h ? String(h.value) : '', type: (d && typeof d.value === 'number') ? 'num' : 'text' });
  }
  window._ppXs = { cols:cols, hdr:true, sel:0, levels:[ {by:'', on:'Cell Values', order:'', list:''} ] };

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:620px;max-width:96%;gap:8px;padding:10px 12px;';
  body.innerHTML =
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
   +  '<button class="pp-btn" onclick="pp_xsAdd()" style="font-size:14px;">Add Level</button>'
   +  '<button class="pp-btn" onclick="pp_xsDel()" style="font-size:14px;">Delete Level</button>'
   +  '<button class="pp-btn" onclick="pp_xsCopy()" style="font-size:14px;">Copy Level</button>'
   +  '<button class="pp-btn" style="font-size:14px;">Options...</button>'
   +  '<label style="margin-left:auto;display:flex;align-items:center;gap:5px;font-size:14px;"><input type="checkbox" id="pp_xs_hdr" checked onchange="pp_xsHdr(this.checked)"> My data has headers</label>'
   +'</div>'
   +'<div id="pp_xs_table" style="border:1px solid #94a3b8;border-radius:3px;background:#fff;"></div>'
   +'<div class="pp-error" id="pp_err_xs"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkExcelSortPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_xsRender();
}

function pp_xsRender(){
  var st = window._ppXs;
  var sel = 'width:100%;font-size:14px;padding:3px 6px;box-sizing:border-box;';
  var h = '<table style="width:100%;border-collapse:collapse;font-size:14px;">'
        + '<tr style="background:#f1f5f9;"><th style="width:90px;padding:5px;"></th><th style="padding:5px;text-align:left;">Column</th>'
        + '<th style="padding:5px;text-align:left;">Sort On</th><th style="padding:5px;text-align:left;">Order</th></tr>';
  st.levels.forEach(function(lv, i){
    var col = _xsColOf(lv.by);
    var colOpts = '<option value="">-- Chọn --</option>' + st.cols.map(function(c){
      return '<option value="'+c.L+'"'+(c.L===lv.by?' selected':'')+'>'+_xsEsc(_xsLabel(c))+'</option>'; }).join('');
    var ordOpts = '<option value="">-- Chọn --</option>';
    if(col){
      ['asc','desc','custom'].forEach(function(o){
        ordOpts += '<option value="'+o+'"'+(o===lv.order?' selected':'')+'>'+(o==='custom'?'Custom List...':_xsOrdName(col.type,o))+'</option>';
      });
    }
    h += '<tr style="border-top:1px solid #e2e8f0;vertical-align:top;">'
       + '<td style="padding:6px 5px;"><label style="display:flex;align-items:center;gap:4px;"><input type="radio" name="pp_xs_sel"'
       + (i===st.sel?' checked':'') + ' onclick="window._ppXs.sel='+i+'"> ' + (i===0?'Sort by':'Then by') + '</label></td>'
       + '<td style="padding:6px 5px;"><select onchange="pp_xsSet('+i+',\'by\',this.value)" style="'+sel+'">'+colOpts+'</select></td>'
       + '<td style="padding:6px 5px;"><select onchange="pp_xsSet('+i+',\'on\',this.value)" style="'+sel+'">'
       +   ['Cell Values','Cell Color','Font Color','Cell Icon'].map(function(x){ return '<option'+(x===lv.on?' selected':'')+'>'+x+'</option>'; }).join('')+'</select></td>'
       + '<td style="padding:6px 5px;"><select onchange="pp_xsSet('+i+',\'order\',this.value)" style="'+sel+'">'+ordOpts+'</select>'
       + (lv.order==='custom' ? '<input type="text" value="'+_xsEsc(lv.list||'')+'" oninput="pp_xsSet('+i+',\'list\',this.value,true)" placeholder="Nhập danh sách, cách nhau dấu phẩy" style="'+sel+'margin-top:4px;border:1px solid #94a3b8;border-radius:3px;">' : '')
       + '</td></tr>';
  });
  document.getElementById('pp_xs_table').innerHTML = h + '</table>';
}
function pp_xsSet(i, f, v, noRender){
  var lv = window._ppXs.levels[i]; lv[f] = v;
  if(f === 'by'){ lv.order = ''; lv.list = ''; }
  if(f === 'order' && v !== 'custom') lv.list = '';
  if(!noRender) pp_xsRender();
}
function pp_xsHdr(v){ window._ppXs.hdr = v; pp_xsRender(); }
function pp_xsAdd(){
  var st = window._ppXs; if(st.levels.length >= 6) return;
  st.levels.push({by:'', on:'Cell Values', order:'', list:''}); pp_xsRender();
}
function pp_xsDel(){
  var st = window._ppXs; if(st.levels.length <= 1) return;
  st.levels.splice(st.sel, 1); st.sel = 0; pp_xsRender();
}
function pp_xsCopy(){
  var st = window._ppXs; if(st.levels.length >= 6) return;
  st.levels.splice(st.sel + 1, 0, JSON.parse(JSON.stringify(st.levels[st.sel]))); pp_xsRender();
}

function checkExcelSortPopup(){
  _hidePopupError('pp_err_xs');
  var a = window._ppAns || {}, st = window._ppXs, errors = [];
  var norm = function(s){ return String(s).replace(/\s/g,'').toLowerCase(); };

  if(a.hasHeader !== undefined && st.hdr !== a.hasHeader)
    errors.push('My data has headers → ' + (a.hasHeader ? 'tick chọn' : 'bỏ chọn'));

  var used = st.levels.filter(function(l){ return l.by; }).length;
  if(a.levels.length && used !== a.levels.length) errors.push('Số mức sắp xếp → ' + a.levels.length + ' (hiện có ' + used + ')');

  a.levels.forEach(function(want, i){
    var tag = (i === 0 ? 'Sort by' : 'Then by (' + (i + 1) + ')');
    var got = st.levels[i];
    var expCol = st.cols.filter(function(c){ return norm(c.header) === norm(want.by) || norm('Column ' + c.L) === norm(want.by); })[0];
    var gotCol = got ? _xsColOf(got.by) : null;
    if(!got || !gotCol || !expCol || gotCol.L !== expCol.L){ errors.push(tag + ' → cột "' + want.by + '"'); return; }
    if(want.order !== undefined && got.order !== want.order)
      errors.push(tag + ': Order → ' + _xsOrdName(expCol.type, want.order));
    if(want.order === 'custom' && want.list !== undefined && norm(got.list) !== norm(want.list))
      errors.push(tag + ': Custom List → ' + want.list);
  });

  if(errors.length){ _showPopupError('pp_err_xs', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'excel-subtotal' — Hộp thoại Subtotal (Excel)
============================================================ */
(function(){
  var _old8 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-subtotal'){ openExcelSubtotalPopup(step); return; }
    return _old8.apply(this, arguments);
  };
})();

var SB_FUNCS = ['Sum','Count','Average','Max','Min','Product','Count Numbers','StdDev','StdDevp','Var','Varp'];
function _sbLetter(i){ var s=''; i++; while(i>0){ var m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; }
function _sbIdx(s){ var n=0; for(var i=0;i<s.length;i++) n=n*26+s.charCodeAt(i)-64; return n-1; }
function _sbEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _sbNorm(s){ return String(s).replace(/\s/g,'').toLowerCase(); }

function openExcelSubtotalPopup(step){
  var box = _createPopupShell('Subtotal');
  var ans = step.popupAnswer || {};

  var sheet = ''; try{ sheet = XLWB.getSelection().sheet; }catch(e){}
  var m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(String(ans.range || '')) || /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec('A1:A2');
  var c1 = _sbIdx(m[1]), c2 = _sbIdx(m[3]), r1 = +m[2], cols = [];
  for(var c = c1; c <= c2; c++){
    var L = _sbLetter(c), h = XLWB.getCell(sheet, L + r1);
    cols.push({ L:L, header: (h && String(h.value) !== '') ? String(h.value) : 'Column ' + L });
  }
  window._ppAns = {
    cols: cols,
    atChange:    ('atChange'    in ans) ? String(ans.atChange)    : undefined,
    fn:          ('useFunction' in ans) ? String(ans.useFunction) : undefined,
    addTo:       ('addTo'       in ans) ? ans.addTo               : undefined,
    replace:     ('replaceCurrent' in ans) ? ans.replaceCurrent   : undefined,
    pageBreak:   ('pageBreak'   in ans) ? ans.pageBreak           : undefined,
    below:       ('summaryBelow' in ans) ? ans.summaryBelow       : undefined
  };

  var sel = 'width:100%;font-size:14px;padding:4px 6px;border:1px solid #94a3b8;border-radius:3px;box-sizing:border-box;';
  var colOpts = '<option value="">-- Chọn --</option>' + cols.map(function(c){ return '<option value="'+c.L+'">'+_sbEsc(c.header)+'</option>'; }).join('');
  var fnOpts  = '<option value="">-- Chọn --</option>' + SB_FUNCS.map(function(f){ return '<option>'+f+'</option>'; }).join('');
  var checks  = cols.map(function(c){
    return '<label style="display:flex;align-items:center;gap:6px;font-size:14px;padding:1px 0;"><input type="checkbox" class="pp_sb_col" value="'+c.L+'"> '+_sbEsc(c.header)+'</label>';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:360px;gap:8px;padding:14px 16px;';
  body.innerHTML =
    '<div><label style="font-size:14px;display:block;margin-bottom:3px;">At each change in:</label><select id="pp_sb_by" style="'+sel+'">'+colOpts+'</select></div>'
   +'<div><label style="font-size:14px;display:block;margin-bottom:3px;">Use function:</label><select id="pp_sb_fn" style="'+sel+'">'+fnOpts+'</select></div>'
   +'<div><label style="font-size:14px;display:block;margin-bottom:3px;">Add subtotal to:</label>'
   +  '<div style="border:1px solid #94a3b8;border-radius:3px;background:#fff;padding:6px 8px;height:130px;overflow-y:auto;">'+checks+'</div></div>'
   +'<div style="display:flex;flex-direction:column;gap:4px;">'
   +  '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="pp_sb_rep" checked> Replace current subtotals</label>'
   +  '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="pp_sb_pb"> Page break between groups</label>'
   +  '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="pp_sb_below" checked> Summary below data</label>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_sb"></div>'
   +'<div class="pp-btn-row">'
   +  '<button class="pp-btn" onclick="_showPopupError(\'pp_err_sb\',\'ℹ️ Remove All không cần dùng ở câu này.\')">Remove All</button>'
   +  '<button class="pp-btn pp-btn-ok" onclick="checkExcelSubtotalPopup()">OK</button>'
   +  '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
}

function checkExcelSubtotalPopup(){
  _hidePopupError('pp_err_sb');
  var a = window._ppAns || {}, errors = [];
  function colOf(name){ return a.cols.filter(function(c){ return _sbNorm(c.header) === _sbNorm(name) || _sbNorm('Column ' + c.L) === _sbNorm(name); })[0]; }

  var by  = document.getElementById('pp_sb_by').value;
  var fn  = document.getElementById('pp_sb_fn').value;
  var got = Array.prototype.slice.call(document.querySelectorAll('.pp_sb_col:checked')).map(function(e){ return e.value; }).sort();

  if(a.atChange !== undefined){
    var ec = colOf(a.atChange);
    if(!ec || by !== ec.L) errors.push('At each change in → ' + a.atChange);
  }
  if(a.fn !== undefined && fn !== a.fn) errors.push('Use function → ' + a.fn);
  if(a.addTo !== undefined){
    var want = a.addTo.map(function(n){ var c = colOf(n); return c ? c.L : n; }).sort();
    if(JSON.stringify(got) !== JSON.stringify(want)) errors.push('Add subtotal to → ' + a.addTo.join(', ') + ' (tick đúng và đủ)');
  }
  if(a.replace   !== undefined && document.getElementById('pp_sb_rep').checked   !== a.replace)   errors.push('Replace current subtotals → ' + (a.replace ? 'tick' : 'bỏ tick'));
  if(a.pageBreak !== undefined && document.getElementById('pp_sb_pb').checked    !== a.pageBreak) errors.push('Page break between groups → ' + (a.pageBreak ? 'tick' : 'bỏ tick'));
  if(a.below     !== undefined && document.getElementById('pp_sb_below').checked !== a.below)     errors.push('Summary below data → ' + (a.below ? 'tick' : 'bỏ tick'));

  if(errors.length){ _showPopupError('pp_err_sb', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'info-properties' (khung Info > Show All Properties)
   và 'workbook-properties' (hộp thoại Properties 5 tab)
   Khi OK đúng: ghi vào XLWB.setProp rồi checkCorrect()
============================================================ */
(function(){
  var _old9 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'info-properties'){ openInfoPropertiesPopup(step); return; }
    if(step && step.popupType === 'workbook-properties'){ openWorkbookPropertiesPopup(step); return; }
    return _old9.apply(this, arguments);
  };
})();

function _wpEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _wpProps(){ try{ return XLWB.getState().props || {}; }catch(e){ return {}; } }
function _wpSame(a, b){ return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }

/* ---------- 1. Khung Info: Show All Properties ---------- */
var IP_FIELDS = [
  ['title','Title','Title'], ['tags','Tags','Tags'], ['categories','Categories','Categories'],
  ['subject','Subject','Subject'], ['status','Status','Status'], ['comments','Comments','Comments'],
  ['manager','Manager','Manager'], ['company','Company','Company']
];

function openInfoPropertiesPopup(step){
  var box = _createPopupShell('Info — Properties');
  var ans = step.popupAnswer || {}, p = _wpProps();
  window._ppAns = {};
  IP_FIELDS.forEach(function(f){ if(f[0] in ans) window._ppAns[f[0]] = String(ans[f[0]]); });

  var inp = 'width:100%;padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;';
  var rows = IP_FIELDS.map(function(f){
    var v = (f[2] in p) ? p[f[2]] : '';
    return '<label style="font-size:14px;color:#475569;">' + f[1] + '</label>'
         + '<input type="text" id="pp_ip_' + f[0] + '" value="' + _wpEsc(v) + '" placeholder="Add a ' + f[1].toLowerCase() + '" style="' + inp + '">';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:420px;gap:8px;padding:14px 16px;';
  body.innerHTML =
    '<div style="font-size:15px;font-weight:bold;color:#217346;">Properties</div>'
   +'<div style="display:grid;grid-template-columns:100px 1fr;gap:6px 10px;align-items:center;">' + rows + '</div>'
   +'<div class="pp-error" id="pp_err_ip"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkInfoPropertiesPopup()">OK</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
}

function checkInfoPropertiesPopup(){
  _hidePopupError('pp_err_ip');
  var a = window._ppAns || {}, errors = [];
  IP_FIELDS.forEach(function(f){
    if(a[f[0]] !== undefined && !_wpSame(document.getElementById('pp_ip_' + f[0]).value, a[f[0]]))
      errors.push(f[1] + ' → "' + a[f[0]] + '"');
  });
  if(errors.length){ _showPopupError('pp_err_ip', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  IP_FIELDS.forEach(function(f){ XLWB.setProp(f[2], document.getElementById('pp_ip_' + f[0]).value.trim()); });
  closeMosPopup(); checkCorrect();
}

/* ---------- 2. Hộp thoại Properties 5 tab ---------- */
var WP_FIELDS = [
  ['title','Title','Title'], ['subject','Subject','Subject'], ['author','Author','Author'],
  ['manager','Manager','Manager'], ['company','Company','Company'], null,
  ['category','Category','Category'], ['keywords','Keywords','Keywords'],
  ['comments','Comments','Comments'], ['hyperlinkBase','Hyperlink base','HyperlinkBase']
];
var WP_TABS = ['General','Summary','Statistics','Contents','Custom'];

function openWorkbookPropertiesPopup(step){
  var box = _createPopupShell('Book1 Properties');
  var ans = step.popupAnswer || {}, p = _wpProps();
  window._ppAns = { saveThumbnails: ('saveThumbnails' in ans) ? ans.saveThumbnails : undefined };
  WP_FIELDS.forEach(function(f){ if(f && (f[0] in ans)) window._ppAns[f[0]] = String(ans[f[0]]); });
  var authorDef = ('authorDefault' in ans) ? ans.authorDefault : 'Dell 15.6';

  var inp = 'width:100%;padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  var sum = '<div style="display:grid;grid-template-columns:110px 1fr;gap:8px 8px;align-items:start;">';
  WP_FIELDS.forEach(function(f){
    if(!f){ sum += '<div style="grid-column:1/3;border-top:1px solid #e2e8f0;margin:2px 0;"></div>'; return; }
    var v = (f[2] in p) ? p[f[2]] : (f[0] === 'author' ? authorDef : '');
    sum += '<label style="font-size:14px;padding-top:4px;">' + f[1] + ':</label>'
         + (f[0] === 'comments'
             ? '<textarea id="pp_wp_comments" rows="3" style="' + inp + 'resize:vertical;font-family:Arial,sans-serif;">' + _wpEsc(v) + '</textarea>'
             : '<input type="text" id="pp_wp_' + f[0] + '" value="' + _wpEsc(v) + '" style="' + inp + '">');
  });
  sum += '<label style="font-size:14px;color:#94a3b8;">Template:</label><span></span></div>'
       + '<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-top:10px;">'
       + '<input type="checkbox" id="pp_wp_thumb"> Save Thumbnails for All Excel Documents</label>';

  function row(k, v){ return '<div style="display:grid;grid-template-columns:130px 1fr;gap:6px;padding:3px 0;font-size:14px;"><span style="color:#64748b;">' + k + '</span><span>' + v + '</span></div>'; }
  var sheets = []; try{ sheets = XLWB.getState().sheets.filter(function(s){ return !s.hidden; }).map(function(s){ return s.name; }); }catch(e){}

  var panels = {
    General: '<div style="font-size:14px;"><div style="font-size:16px;margin-bottom:6px;">📗 Book1.xlsx</div>'
      + row('Type of file:','Microsoft Excel Worksheet (.xlsx)') + row('Opens with:','Excel') + row('Location:','C:\\Users\\Dell\\Documents')
      + row('Size:','46.2 KB') + row('Created:','Monday, March 4, 2024') + row('Modified:','Friday, May 3, 2024')
      + row('Attributes:','☐ Read-only &nbsp; ☐ Hidden') + '</div>',
    Summary: sum,
    Statistics: row('Created:','Monday, March 4, 2024 9:12 AM') + row('Modified:','Friday, May 3, 2024 3:40 PM')
      + row('Accessed:','Friday, May 3, 2024') + row('Printed:','') + row('Last saved by:','Dell 15.6')
      + row('Revision number:','12') + row('Total editing time:','183 Minutes'),
    Contents: '<div style="font-size:14px;color:#64748b;margin-bottom:4px;">Document contents:</div>'
      + '<div style="border:1px solid #94a3b8;background:#fff;padding:6px 10px;min-height:120px;font-size:14px;">'
      + sheets.map(function(n){ return '<div>' + _wpEsc(n) + '</div>'; }).join('') + '</div>',
    Custom: '<div style="font-size:14px;">Name:<div style="border:1px solid #94a3b8;background:#fff;height:50px;margin:4px 0 8px;"></div>'
      + 'Properties:<div style="border:1px solid #94a3b8;background:#fff;min-height:70px;padding:4px 8px;margin-top:4px;color:#94a3b8;">Name &nbsp;&nbsp;&nbsp; Value &nbsp;&nbsp;&nbsp; Type</div></div>'
  };

  var tabsHtml = WP_TABS.map(function(t){
    return '<button id="pp_wp_tab_' + t + '" onclick="pp_wpTab(\'' + t + '\')" style="padding:5px 12px;font-size:14px;border:1px solid #cbd5e1;border-bottom:none;background:#f1f5f9;cursor:pointer;margin-right:2px;">' + t + '</button>';
  }).join('');
  var panelsHtml = WP_TABS.map(function(t){
    return '<div id="pp_wp_panel_' + t + '" style="display:none;padding:14px;border:1px solid #cbd5e1;background:#fff;min-height:300px;">' + panels[t] + '</div>';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:460px;gap:8px;padding:12px 14px;';
  body.innerHTML = '<div>' + tabsHtml + '</div><div style="margin-top:-9px;">' + panelsHtml + '</div>'
    + '<div class="pp-error" id="pp_err_wp"></div>'
    + '<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkWorkbookPropertiesPopup()">OK</button>'
    + '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_wpTab('General');                       // giống Excel thật: mở ở tab General
}

function pp_wpTab(t){
  WP_TABS.forEach(function(x){
    var on = (x === t);
    document.getElementById('pp_wp_panel_' + x).style.display = on ? 'block' : 'none';
    var b = document.getElementById('pp_wp_tab_' + x);
    b.style.background = on ? '#fff' : '#f1f5f9';
    b.style.fontWeight = on ? 'bold' : 'normal';
    b.style.color      = on ? '#1d4ed8' : '#374151';
  });
}

function checkWorkbookPropertiesPopup(){
  _hidePopupError('pp_err_wp');
  var a = window._ppAns || {}, errors = [];
  WP_FIELDS.forEach(function(f){
    if(f && a[f[0]] !== undefined && !_wpSame(document.getElementById('pp_wp_' + f[0]).value, a[f[0]]))
      errors.push(f[1] + ' → ' + (a[f[0]] === '' ? '(để trống)' : '"' + a[f[0]] + '"'));
  });
  if(a.saveThumbnails !== undefined && document.getElementById('pp_wp_thumb').checked !== a.saveThumbnails)
    errors.push('Save Thumbnails → ' + (a.saveThumbnails ? 'tick' : 'bỏ tick'));
  if(errors.length){ _showPopupError('pp_err_wp', '❌ Chưa đúng! ' + errors.join(' | ') + ' (kiểm tra tab Summary)'); return; }
  WP_FIELDS.forEach(function(f){ if(f) XLWB.setProp(f[2], document.getElementById('pp_wp_' + f[0]).value.trim()); });
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'excel-inspect' — Document Inspector (Excel)
   Tham khảo popup 18 (Word). Ghi kết quả bằng XLWB.setProp
============================================================ */
(function(){
  var _old10 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-inspect'){ openExcelInspectPopup(step); return; }
    return _old10.apply(this, arguments);
  };
})();

var DI_ITEMS = [
  ['comments','Comments and Notes','Inspects the workbook for comments and notes.'],
  ['docProps','Document Properties and Personal Information','Inspects for hidden metadata or personal information saved with the document.'],
  ['dataModel','Data Model','Inspects the workbook for Data Model data.'],
  ['contentAddins','Content Add-ins','Inspects for Content add-ins saved in the workbook.'],
  ['taskPane','Task Pane Add-ins','Inspects for Task Pane add-ins saved in the workbook.'],
  ['pivot','PivotTables, PivotCharts, Cube Formulas, Slicers, and Timelines','Inspects for PivotTables, PivotCharts, cube formulas, slicers and timelines.'],
  ['embedded','Embedded Documents','Inspects for embedded documents, which may include information not visible in the workbook.'],
  ['macros','Macros, Forms, and ActiveX Controls','Inspects for macros, forms, and ActiveX controls.'],
  ['links','Links to External Files and Information','Inspects for links to external files and information.'],
  ['rtd','Real-Time Data Functions','Inspects for real-time data (RTD) functions.'],
  ['hiddenRC','Hidden Rows and Columns','Inspects for rows and columns that are hidden.'],
  ['hiddenSheets','Hidden Worksheets','Inspects for worksheets that are hidden.'],
  ['invisible','Invisible Content','Inspects for objects that are not visible because they have been formatted as invisible.'],
  ['customXml','Custom XML Data','Inspects for custom XML data stored with this workbook.'],
  ['headerFooter','Headers and Footers','Inspects the workbook for information in headers and footers.'],
  ['customProps','Custom Worksheet Properties','Inspects for custom worksheet properties.']
];
var DI_FOUND_TEXT = {
  comments:  'The following items were found: 1 comment (Data!A1).',
  docProps:  'The following document information was found: Document properties (Author, Last modified by).'
};

function _diEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function _diTitle(k){ return DI_ITEMS.filter(function(x){ return x[0] === k; })[0][1]; }

function openExcelInspectPopup(step){
  var box = _createPopupShell('Document Inspector');
  var ans = step.popupAnswer || {};
  var found = {}; (ans.found || ['comments','docProps']).forEach(function(k){ found[k] = true; });
  window._ppAns = { mustCheck: ans.mustCheck || [], mustRemove: ans.mustRemove || [] };
  window._ppIn = { found:found, removed:{}, inspected:false, results:{} };

  /* nạp thông tin cá nhân ban đầu (nếu chưa có) để Remove có tác dụng */
  try{
    var p = XLWB.getState().props || {};
    if(found.docProps){
      if(!('Author' in p)) XLWB.setProp('Author', ans.author || 'Dell 15.6');
      if(!('LastModifiedBy' in p)) XLWB.setProp('LastModifiedBy', ans.lastModifiedBy || 'Dell 15.6');
    }
  }catch(e){}

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:520px;max-width:96%;gap:0;padding:0;';
  body.innerHTML =
    '<div style="font-size:14px;color:#374151;padding:10px 14px 6px;border-bottom:1px solid #e2e8f0;">'
   +'To check the workbook for the selected content, click Inspect.</div>'
   +'<div id="pp_di_list" style="max-height:300px;overflow-y:auto;"></div>'
   +'<div class="pp-error" id="pp_err_di" style="margin:6px 14px;"></div>'
   +'<div style="display:flex;justify-content:flex-end;gap:8px;padding:8px 14px;border-top:1px solid #e2e8f0;">'
   +'<button class="pp-btn pp-btn-ok" id="pp_di_inspect" onclick="pp_diInspect()">Inspect</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="pp_diClose()">Close</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_diRender(true);
}

function pp_diChecked(){
  var o = {};
  DI_ITEMS.forEach(function(it){ var e = document.getElementById('pp_di_c_' + it[0]); o[it[0]] = e ? e.checked : true; });
  return o;
}

function pp_diRender(first){
  var st = window._ppIn, chk = first ? {} : pp_diChecked(), h = '';
  DI_ITEMS.forEach(function(it){
    var k = it[0], on = first ? true : chk[k], res = st.results[k];
    h += '<div style="padding:6px 14px;border-bottom:1px solid #f1f5f9;">'
       + '<label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;">'
       + '<input type="checkbox" id="pp_di_c_' + k + '"' + (on ? ' checked' : '') + ' style="margin-top:3px;width:14px;height:14px;">'
       + '<div><div style="font-size:14px;font-weight:bold;color:#1e3a5f;">' + it[1] + '</div>'
       + '<div style="font-size:13px;color:#64748b;">' + it[2] + '</div></div></label>';
    if(res === 'found'){
      h += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0 2px 22px;padding:5px 8px;background:#fef3c7;border:1px solid #fde68a;border-radius:4px;">'
         + '<span style="font-size:13px;color:#92400e;">⚠ ' + _diEsc(DI_FOUND_TEXT[k] || 'Items were found.') + '</span>'
         + '<button onclick="pp_diRemove(\'' + k + '\')" style="font-size:12px;padding:3px 10px;background:#2563eb;color:#fff;border:none;border-radius:4px;cursor:pointer;white-space:nowrap;">Remove All</button></div>';
    } else if(res === 'clean'){
      h += '<div style="margin:6px 0 2px 22px;font-size:13px;color:#16a34a;">✔ No items were found.</div>';
    } else if(res === 'removed'){
      h += '<div style="margin:6px 0 2px 22px;font-size:13px;color:#16a34a;">✔ Removed.</div>';
    }
    h += '</div>';
  });
  document.getElementById('pp_di_list').innerHTML = h;
  document.getElementById('pp_di_inspect').textContent = st.inspected ? 'Reinspect' : 'Inspect';
}

function pp_diInspect(){
  _hidePopupError('pp_err_di');
  var st = window._ppIn, a = window._ppAns, chk = pp_diChecked(), errors = [];
  a.mustCheck.forEach(function(k){ if(!chk[k]) errors.push('Tick chọn: ' + _diTitle(k)); });
  if(!Object.keys(chk).some(function(k){ return chk[k]; })) errors.push('Chọn ít nhất một mục để kiểm tra');
  if(errors.length){ _showPopupError('pp_err_di', '❌ Chưa đúng! ' + errors.join(' | ')); return; }

  st.inspected = true; st.results = {};
  Object.keys(chk).forEach(function(k){
    if(!chk[k]) return;
    st.results[k] = (st.found[k] && !st.removed[k]) ? 'found' : (st.removed[k] ? 'removed' : 'clean');
  });
  pp_diRender(false);
}

function pp_diRemove(k){
  var st = window._ppIn;
  try{
    if(k === 'docProps'){ XLWB.setProp('Author',''); XLWB.setProp('LastModifiedBy',''); }
    if(k === 'comments'){ XLWB.setProp('CommentsRemoved','1'); }
  }catch(e){}
  st.removed[k] = true; st.results[k] = 'removed';
  pp_diRender(false);
}

function pp_diClose(){
  _hidePopupError('pp_err_di');
  var st = window._ppIn, a = window._ppAns, errors = [];
  if(!st || !a){ closeMosPopup(); return; }
  if(!st.inspected) errors.push('Chưa nhấn Inspect');
  (a.mustRemove || []).forEach(function(k){ if(!st.removed[k]) errors.push('Chưa Remove All: ' + _diTitle(k)); });
  if(errors.length){ _showPopupError('pp_err_di', '❌ Chưa hoàn thành! ' + errors.join(' | ')); return; }

  /* ghi lại kết quả lần nữa cho chắc chắn trước khi chấm */
  try{
    if(st.removed.docProps){ XLWB.setProp('Author',''); XLWB.setProp('LastModifiedBy',''); }
    if(st.removed.comments){ XLWB.setProp('CommentsRemoved','1'); }
  }catch(e){ console.warn('setProp lỗi', e); }

  closeMosPopup();
  setTimeout(function(){ checkCorrect(); }, 0);
}

/* ============================================================
   POPUP 'data-validation' — Hộp thoại Data Validation (3 tab)
============================================================ */
(function(){
  var _old11 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'data-validation'){ openDataValidationPopup(step); return; }
    return _old11.apply(this, arguments);
  };
})();

var DV_ALLOW = ['Any value','Whole number','Decimal','List','Date','Time','Text length','Custom'];
var DV_DATA  = ['between','not between','equal to','not equal to','greater than','less than','greater than or equal to','less than or equal to'];
var DV_TABS  = [['Settings','Settings'],['Input','Input Message'],['Error','Error Alert']];

function _dvNorm(s){ return String(s).replace(/[\s$=]/g,'').toUpperCase(); }
function _dvSame(a,b){ return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }
function _dvV(id){ var e = document.getElementById(id); return e ? e.value : ''; }
function _dvC(id){ var e = document.getElementById(id); return e ? e.checked : false; }

function openDataValidationPopup(step){
  var box = _createPopupShell('Data Validation');
  var ans = step.popupAnswer || {};
  window._ppAns = ans;
  try{ var g0 = XLWB.getSelection(); window._ppDvHome = g0.sheet; window._ppDvRange = g0.range; }catch(e){}
  var inp = 'width:100%;padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  function opts(list, def){ return list.map(function(x){ return '<option'+(x===def?' selected':'')+'>'+x+'</option>'; }).join(''); }
  function lab(t){ return '<label style="font-size:14px;display:block;margin-bottom:3px;">'+t+'</label>'; }

  var settings =
    '<div style="font-size:14px;font-weight:bold;color:#1e3a5f;margin-bottom:6px;">Validation criteria</div>'
   +lab('Allow:')
   +'<div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;">'
   +  '<select id="pp_dv_allow" onchange="pp_dvAllow()" style="'+inp+'">'+opts(DV_ALLOW,'Any value')+'</select>'
   +  '<label style="display:flex;align-items:center;gap:5px;font-size:14px;"><input type="checkbox" id="pp_dv_blank" checked> Ignore blank</label>'
   +'</div>'
   +'<div style="margin-top:8px;">'+lab('Data:')+'<select id="pp_dv_data" onchange="pp_dvAllow()" style="'+inp+'">'+opts(DV_DATA,'between')+'</select></div>'
   +'<div id="pp_dv_f_source" style="margin-top:8px;display:none;">'+lab('Source:')
+  '<div style="display:flex;gap:4px;"><input type="text" id="pp_dv_source" style="'+inp+'">'
+  '<button class="pp-btn" title="Chọn vùng trên lưới" onclick="pp_dvPick(\'pp_dv_source\')" style="padding:2px 10px;">⬆</button></div>'
   +  '<label style="display:flex;align-items:center;gap:5px;font-size:14px;margin-top:6px;"><input type="checkbox" id="pp_dv_drop" checked> In-cell dropdown</label></div>'
   +'<div id="pp_dv_f_v1" style="margin-top:8px;display:none;"><label id="pp_dv_l1" style="font-size:14px;display:block;margin-bottom:3px;">Minimum:</label><input type="text" id="pp_dv_v1" style="'+inp+'"></div>'
   +'<div id="pp_dv_f_v2" style="margin-top:8px;display:none;">'+lab('Maximum:')+'<input type="text" id="pp_dv_v2" style="'+inp+'"></div>'
   +'<div id="pp_dv_f_formula" style="margin-top:8px;display:none;">'+lab('Formula:')+'<input type="text" id="pp_dv_formula" style="'+inp+'"></div>'
   +'<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-top:14px;"><input type="checkbox" id="pp_dv_all"> Apply these changes to all other cells with the same settings</label>';

  var input =
    '<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-bottom:10px;"><input type="checkbox" id="pp_dv_inshow" checked> Show input message when cell is selected</label>'
   +'<div style="font-size:14px;margin-bottom:6px;">When cell is selected, show this input message:</div>'
   +lab('Title:')+'<input type="text" id="pp_dv_intitle" style="'+inp+'">'
   +'<div style="margin-top:8px;">'+lab('Input message:')+'<textarea id="pp_dv_inmsg" rows="5" style="'+inp+'resize:vertical;font-family:Arial,sans-serif;"></textarea></div>';

  var error =
    '<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-bottom:10px;"><input type="checkbox" id="pp_dv_errshow" checked> Show error alert after invalid data is entered</label>'
   +'<div style="font-size:14px;margin-bottom:6px;">When user enters invalid data, show this error alert:</div>'
   +lab('Style:')+'<select id="pp_dv_errstyle" style="'+inp+'">'+opts(['Stop','Warning','Information'],'Stop')+'</select>'
   +'<div style="margin-top:8px;">'+lab('Title:')+'<input type="text" id="pp_dv_errtitle" style="'+inp+'"></div>'
   +'<div style="margin-top:8px;">'+lab('Error message:')+'<textarea id="pp_dv_errmsg" rows="4" style="'+inp+'resize:vertical;font-family:Arial,sans-serif;"></textarea></div>';

  var panels = { Settings:settings, Input:input, Error:error };
  var tabsHtml = DV_TABS.map(function(t){
    return '<button id="pp_dv_tab_'+t[0]+'" onclick="pp_dvTab(\''+t[0]+'\')" style="padding:5px 12px;font-size:14px;border:1px solid #cbd5e1;border-bottom:none;background:#f1f5f9;cursor:pointer;margin-right:2px;">'+t[1]+'</button>';
  }).join('');
  var panelsHtml = DV_TABS.map(function(t){
    return '<div id="pp_dv_panel_'+t[0]+'" style="display:none;padding:14px;border:1px solid #cbd5e1;background:#fff;min-height:250px;">'+panels[t[0]]+'</div>';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:440px;gap:8px;padding:12px 14px;';
  body.innerHTML = '<div>'+tabsHtml+'</div><div style="margin-top:-9px;">'+panelsHtml+'</div>'
    +'<div class="pp-error" id="pp_err_dv"></div>'
    +'<div class="pp-btn-row" style="justify-content:space-between;">'
    +  '<button class="pp-btn" onclick="pp_dvClear()">Clear All</button>'
    +  '<span style="display:flex;gap:8px;"><button class="pp-btn pp-btn-ok" onclick="checkDataValidationPopup()">OK</button>'
    +  '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></span></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_dvTab('Settings');
  pp_dvAllow();
}

function pp_dvTab(t){
  DV_TABS.forEach(function(x){
    var on = (x[0] === t);
    document.getElementById('pp_dv_panel_'+x[0]).style.display = on ? 'block' : 'none';
    var b = document.getElementById('pp_dv_tab_'+x[0]);
    b.style.background = on ? '#fff' : '#f1f5f9';
    b.style.fontWeight = on ? 'bold' : 'normal';
    b.style.color      = on ? '#1d4ed8' : '#374151';
  });
}

/* Hiện/ẩn ô nhập theo Allow và Data (giống Excel thật) */
function pp_dvAllow(){
  var al = _dvV('pp_dv_allow'), da = _dvV('pp_dv_data');
  var noData = (al === 'Any value' || al === 'List' || al === 'Custom');
  var dEl = document.getElementById('pp_dv_data');
  dEl.disabled = noData; dEl.style.background = noData ? '#f1f5f9' : '#fff';
  var between = (da === 'between' || da === 'not between');
  var simple  = !noData;
  function show(id, on){ document.getElementById(id).style.display = on ? 'block' : 'none'; }
  show('pp_dv_f_source',  al === 'List');
  show('pp_dv_f_formula', al === 'Custom');
  show('pp_dv_f_v1', simple);
  show('pp_dv_f_v2', simple && between);
  document.getElementById('pp_dv_l1').textContent = between ? 'Minimum:' : 'Value:';
}

function pp_dvClear(){
  document.getElementById('pp_dv_allow').value = 'Any value';
  document.getElementById('pp_dv_data').value  = 'between';
  ['pp_dv_source','pp_dv_v1','pp_dv_v2','pp_dv_formula','pp_dv_intitle','pp_dv_inmsg','pp_dv_errtitle','pp_dv_errmsg']
    .forEach(function(id){ document.getElementById(id).value = ''; });
  document.getElementById('pp_dv_blank').checked = true;
  document.getElementById('pp_dv_drop').checked = true;
  document.getElementById('pp_dv_all').checked = false;
  document.getElementById('pp_dv_inshow').checked = true;
  document.getElementById('pp_dv_errshow').checked = true;
  document.getElementById('pp_dv_errstyle').value = 'Stop';
  pp_dvAllow();
}

function checkDataValidationPopup(){
  _hidePopupError('pp_err_dv');
  var a = window._ppAns || {}, errors = [];
  function has(k){ return a[k] !== undefined; }

  /* Settings */
  if(has('allow') && _dvV('pp_dv_allow') !== a.allow) errors.push('Settings / Allow → ' + a.allow);
  if(has('data')  && _dvV('pp_dv_data')  !== a.data)  errors.push('Settings / Data → ' + a.data);
  if(has('source') && _dvNorm(_dvV('pp_dv_source')) !== _dvNorm(a.source)) errors.push('Settings / Source → ' + a.source);
  if(has('min')    && _dvNorm(_dvV('pp_dv_v1')) !== _dvNorm(a.min))    errors.push('Settings / Minimum → ' + a.min);
  if(has('value')  && _dvNorm(_dvV('pp_dv_v1')) !== _dvNorm(a.value))  errors.push('Settings / Value → ' + a.value);
  if(has('max')    && _dvNorm(_dvV('pp_dv_v2')) !== _dvNorm(a.max))    errors.push('Settings / Maximum → ' + a.max);
  if(has('formula')&& _dvNorm(_dvV('pp_dv_formula')) !== _dvNorm(a.formula)) errors.push('Settings / Formula → ' + a.formula);
  if(has('inCellDropdown') && _dvC('pp_dv_drop')  !== a.inCellDropdown) errors.push('In-cell dropdown → ' + (a.inCellDropdown ? 'tick' : 'bỏ tick'));
  if(has('ignoreBlank')    && _dvC('pp_dv_blank') !== a.ignoreBlank)    errors.push('Ignore blank → ' + (a.ignoreBlank ? 'tick' : 'bỏ tick'));
  if(has('applyAll')       && _dvC('pp_dv_all')   !== a.applyAll)       errors.push('Apply these changes... → ' + (a.applyAll ? 'tick' : 'bỏ tick'));

  /* Input Message */
  if(has('inputShow')  && _dvC('pp_dv_inshow') !== a.inputShow) errors.push('Input Message / Show → ' + (a.inputShow ? 'tick' : 'bỏ tick'));
  if(has('inputTitle') && !_dvSame(_dvV('pp_dv_intitle'), a.inputTitle)) errors.push('Input Message / Title → "' + a.inputTitle + '"');
  if(has('inputMsg')   && !_dvSame(_dvV('pp_dv_inmsg'),   a.inputMsg))   errors.push('Input Message / Nội dung → "' + a.inputMsg + '"');

  /* Error Alert */
  if(has('errShow')  && _dvC('pp_dv_errshow') !== a.errShow) errors.push('Error Alert / Show → ' + (a.errShow ? 'tick' : 'bỏ tick'));
  if(has('errStyle') && _dvV('pp_dv_errstyle') !== a.errStyle) errors.push('Error Alert / Style → ' + a.errStyle);
  if(has('errTitle') && !_dvSame(_dvV('pp_dv_errtitle'), a.errTitle)) errors.push('Error Alert / Title → "' + a.errTitle + '"');
  if(has('errMsg')   && !_dvSame(_dvV('pp_dv_errmsg'),   a.errMsg))   errors.push('Error Alert / Nội dung → "' + a.errMsg + '"');

  if(errors.length){ _showPopupError('pp_err_dv', '❌ Chưa đúng! ' + errors.join(' | ')); return; }
  try{
    if(_dvV('pp_dv_allow') === 'List' && window._ppDvRange && XLWB.setValidation)
      XLWB.setValidation(window._ppDvHome, window._ppDvRange, { type:'list', source:_dvV('pp_dv_source') });
  }catch(e){ console.warn('setValidation lỗi', e); }
  closeMosPopup(); checkCorrect();
  closeMosPopup(); checkCorrect();
}
/* Thu nhỏ popup để bôi chọn vùng trên lưới, rồi điền vào ô nhập */
function pp_dvPick(targetId){
  var ov = document.querySelector('.mos-popup-overlay');
  if(!ov) return;
  ov.style.display = 'none';                       // ẩn popup, lưới hiện ra
  var bar = document.createElement('div');
  bar.id = 'pp_dv_pickbar';
  bar.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100001;'
    +'background:#fff;border:2px solid #217346;border-radius:6px;padding:8px 14px;font:14px Arial;'
    +'box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;';
  bar.innerHTML = '<span>Bôi chọn vùng trên lưới, rồi bấm <b>Xong</b></span>'
    +'<button id="pp_dv_pickok" style="background:#217346;color:#fff;border:none;border-radius:4px;padding:5px 14px;cursor:pointer;font-weight:bold;">Xong</button>';
  document.body.appendChild(bar);
  document.getElementById('pp_dv_pickok').onclick = function(){
    var g = XLWB.getSelection();
    bar.remove();
    ov.style.display = '';                          // hiện lại popup
    var sheetPart = '';
    try{ if(g.sheet !== window._ppDvHome) sheetPart = (/^[A-Za-z_]\w*$/.test(g.sheet) ? g.sheet : "'"+g.sheet+"'") + '!'; }catch(e){}
    var rng = String(g.range).replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');
    document.getElementById(targetId).value = '=' + sheetPart + rng;
  };
}


/* ============================================================
   POPUP 'excel-zoom' và 'table-style-options'
============================================================ */
(function(){
  var _old12 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-zoom'){ openExcelZoomPopup(step); return; }
    if(step && step.popupType === 'table-style-options'){ openTableStyleOptionsPopup(step); return; }
    return _old12.apply(this, arguments);
  };
})();

/* ---------- Zoom ---------- */
function openExcelZoomPopup(step){
  var box = _createPopupShell('Zoom');
  var ans = step.popupAnswer || {};
  window._ppAns = { percent: ('percent' in ans) ? Number(ans.percent) : undefined, fit: ans.fit === true, sheet: ans.sheet };
  var def = ('percentDefault' in ans) ? Number(ans.percentDefault) : 100;
  var presets = [200,100,75,50,25];
  var isPreset = presets.indexOf(def) >= 0;

  var rad = presets.map(function(p){
    return '<label style="display:flex;align-items:center;gap:7px;font-size:14px;cursor:pointer;"><input type="radio" name="pp_xz" value="'+p+'"'
         + (isPreset && p === def ? ' checked' : '') + ' onchange="pp_xzToggle()"> ' + p + '%</label>';
  }).join('');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:320px;gap:8px;padding:12px 14px;';
  body.innerHTML =
    '<div class="pp-group-title" style="margin-top:0;">Magnification</div>'
   +'<div style="display:flex;flex-direction:column;gap:8px;">' + rad
   +  '<label style="display:flex;align-items:center;gap:7px;font-size:14px;cursor:pointer;"><input type="radio" name="pp_xz" value="fit" onchange="pp_xzToggle()"> Fit selection</label>'
   +  '<div style="display:flex;align-items:center;gap:7px;">'
   +    '<label style="display:flex;align-items:center;gap:7px;font-size:14px;cursor:pointer;"><input type="radio" name="pp_xz" value="custom"'+(isPreset?'':' checked')+' onchange="pp_xzToggle()"> Custom:</label>'
   +    '<input type="number" id="pp_xz_pct" min="10" max="400" value="'+(isPreset?'':def)+'" style="width:70px;padding:3px 6px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;"><span style="font-size:14px;">%</span>'
   +  '</div></div>'
   +'<div class="pp-error" id="pp_err_xz"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkExcelZoomPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_xzToggle();
}
function pp_xzToggle(){
  var r = document.querySelector('input[name="pp_xz"]:checked'), el = document.getElementById('pp_xz_pct');
  var on = r && r.value === 'custom';
  el.disabled = !on; el.className = on ? '' : 'pp-disabled';
  if(on) el.focus();
}
function checkExcelZoomPopup(){
  _hidePopupError('pp_err_xz');
  var a = window._ppAns || {}, r = document.querySelector('input[name="pp_xz"]:checked');
  var v = r ? r.value : '', val;
  if(v === 'fit') val = 'fit';
  else if(v === 'custom') val = parseInt(document.getElementById('pp_xz_pct').value);
  else val = parseInt(v);
  if(v === 'custom' && (isNaN(val) || val < 10 || val > 400)){ _showPopupError('pp_err_xz','⚠️ Nhập số từ 10 đến 400.'); return; }

  if(a.fit){ if(val !== 'fit'){ _showPopupError('pp_err_xz','❌ Chưa đúng! Chọn: Fit selection'); return; } }
  else if(a.percent !== undefined && val !== a.percent){
    _showPopupError('pp_err_xz','❌ Chưa đúng! Zoom → ' + a.percent + '%'); return; }

  try{ if(a.sheet && typeof val === 'number' && XLWB.setZoom) XLWB.setZoom(a.sheet, val); }catch(e){}
  closeMosPopup(); checkCorrect();
}

/* ---------- Table Style Options ---------- */
var TS_OPTS = [
  ['headerRow','Header Row'], ['firstColumn','First Column'],
  ['totalRow','Total Row'],   ['lastColumn','Last Column'],
  ['bandedRows','Banded Rows'], ['bandedColumns','Banded Columns'],
  ['filterButton','Filter Button']
];
function openTableStyleOptionsPopup(step){
  var box = _createPopupShell('Table Design — Table Style Options');
  var ans = step.popupAnswer || {};
  window._ppAns = ans;
  window._ppTsName = ans.tableName;

  var init = { headerRow:true, firstColumn:false, totalRow:false, lastColumn:false, bandedRows:false, bandedColumns:false, filterButton:true };
  try{
    XLWB.getState().sheets.forEach(function(s){ (s.tables || []).forEach(function(t){
      if(ans.tableName && t.name === ans.tableName){
        init.totalRow   = !!t.totals;
        init.bandedRows = t.bandRows !== true;
        init.headerRow  = !t.noHeader;
      }
    }); });
  }catch(e){}

  var cells = TS_OPTS.map(function(o){
    return '<label style="display:flex;align-items:center;gap:7px;font-size:14px;cursor:pointer;"><input type="checkbox" id="pp_ts_'+o[0]+'"'
         + (init[o[0]] ? ' checked' : '') + '> ' + o[1] + '</label>';
  }).join('');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:340px;gap:8px;padding:12px 14px;';
  body.innerHTML =
    '<div style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:4px;padding:10px 12px;">'
   +  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;">' + cells + '</div>'
   +  '<div style="text-align:center;font-size:13px;color:#64748b;margin-top:10px;border-top:1px solid #e2e8f0;padding-top:6px;">Table Style Options</div>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_ts"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkTableStyleOptionsPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
}
function checkTableStyleOptionsPopup(){
  _hidePopupError('pp_err_ts');
  var a = window._ppAns || {}, errors = [], got = {};
  TS_OPTS.forEach(function(o){
    got[o[0]] = document.getElementById('pp_ts_' + o[0]).checked;
    if(a[o[0]] !== undefined && got[o[0]] !== a[o[0]]) errors.push(o[1] + ' → ' + (a[o[0]] ? 'tick' : 'bỏ tick'));
  });
  if(errors.length){ _showPopupError('pp_err_ts','❌ Chưa đúng! ' + errors.join(' | ')); return; }
  try{ if(window._ppTsName && XLWB.setTableOption)
         XLWB.setTableOption(window._ppTsName, { bandRows:got.bandedRows, totals:got.totalRow }); }catch(e){}
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'excel-hyperlink' — Insert Hyperlink (4 mục)
   Tham khảo popup 14 (Word). Ghi link vào đối tượng đang chọn bằng XLWB.setObject
============================================================ */
(function(){
  var _old13 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-hyperlink'){ openExcelHyperlinkPopup(step); return; }
    return _old13.apply(this, arguments);
  };
})();

var HL_TABS = [
  ['existing','📄 Existing File<br>or Web Page'], ['place','📌 Place in This<br>Document'],
  ['create','📝 Create New<br>Document'],         ['email','✉️ E-mail<br>Address']
];
var HL_RECENT = ['hoc.vien@example.com','giaovien@example.com','lienhe@example.com'];   // dữ liệu mẫu cho mục E-mail

function _hlEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _hlV(id){ var e = document.getElementById(id); return e ? e.value : ''; }
function _hlSame(a,b){ return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }

function openExcelHyperlinkPopup(step){
  var box = _createPopupShell('Insert Hyperlink');
  var ans = step.popupAnswer || {};
  var tab = ans.tabPlace ? 'place' : ans.tabCreate ? 'create' : ans.tabEmail ? 'email' : 'existing';
  window._ppAns = ans; window._ppAnsTab = tab;

  var sel = {sheet:'', obj:undefined}; try{ sel = XLWB.getSelection(); }catch(e){}
  var sheets = []; try{ sheets = XLWB.getState().sheets.filter(function(s){ return !s.hidden; }).map(function(s){ return s.name; }); }catch(e){}
  window._ppHl = { tab:'existing', sheet:sel.sheet, obj:sel.obj, sheets:sheets, pickSheet:'', edit:'' };

  var tabBtns = HL_TABS.map(function(t){
    return '<button id="pp_hl_tab_'+t[0]+'" onclick="pp_hlTab(\''+t[0]+'\')" style="text-align:left;padding:6px 8px;border:1px solid #e2e8f0;border-radius:4px;font-size:13px;cursor:pointer;background:#f8fafc;color:#374151;margin-bottom:4px;">'+t[1]+'</button>';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:600px;max-width:96%;gap:6px;padding:10px 14px;';
  body.innerHTML =
    '<div style="display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:start;">'
   +  '<div style="display:flex;flex-direction:column;"><div style="font-size:13px;font-weight:bold;color:#1e3a5f;margin-bottom:4px;padding-bottom:3px;border-bottom:1px solid #cbd5e1;">Link to:</div>'+tabBtns+'</div>'
   +  '<div id="pp_hl_content" style="display:flex;flex-direction:column;gap:8px;"></div>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_hl"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn">ScreenTip...</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkExcelHyperlinkPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_hlTab('existing');
}

function pp_hlTab(t){
  var st = window._ppHl; st.tab = t; _hidePopupError('pp_err_hl');
  HL_TABS.forEach(function(x){
    var b = document.getElementById('pp_hl_tab_'+x[0]), on = (x[0] === t);
    b.style.background = on ? '#dbeafe' : '#f8fafc'; b.style.border = on ? '1px solid #2563eb' : '1px solid #e2e8f0';
    b.style.color = on ? '#1d4ed8' : '#374151'; b.style.fontWeight = on ? 'bold' : 'normal';
  });
  var inp = 'width:100%;padding:5px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;';
  function lab(x){ return '<label style="font-size:14px;display:block;margin-bottom:3px;">'+x+'</label>'; }
  var disp = st.obj
    ? '<div>'+lab('Text to display:')+'<input type="text" id="pp_hl_text" value="&lt;&lt;Selection in Document&gt;&gt;" disabled style="'+inp+'background:#f1f5f9;color:#94a3b8;"></div>'
    : '<div>'+lab('Text to display:')+'<input type="text" id="pp_hl_text" style="'+inp+'"></div>';
  var h = '';

  if(t === 'existing'){
    h = disp
      + '<div style="display:grid;grid-template-columns:110px 1fr;gap:8px;">'
      +   '<div style="border:1px solid #94a3b8;background:#fff;min-height:110px;">'
      +     ['Current Folder','Browsed Pages','Recent Files'].map(function(x){ return '<div style="padding:5px 8px;font-size:13px;color:#374151;">'+x+'</div>'; }).join('')+'</div>'
      +   '<div style="border:1px solid #94a3b8;background:#fff;min-height:110px;"></div>'
      + '</div>'
      + '<div>'+lab('Address:')+'<input type="text" id="pp_hl_addr" placeholder="https:// hoặc đường dẫn file..." style="'+inp+'"></div>';
  } else if(t === 'place'){
    h = disp
      + '<div>'+lab('Type the cell reference:')+'<input type="text" id="pp_hl_ref" value="A1" style="'+inp+'"></div>'
      + '<div>'+lab('Or select a place in this document:')
      + '<div style="border:1px solid #94a3b8;background:#fff;padding:4px 0;">'
      +   '<div style="padding:3px 10px;font-size:14px;">📂 Cell Reference</div>'
      +   st.sheets.map(function(n){ return '<div onclick="pp_hlSheet(this)" data-n="'+_hlEsc(n)+'" style="padding:3px 10px 3px 30px;font-size:14px;cursor:pointer;">'+_hlEsc(n)+'</div>'; }).join('')
      +   '<div style="padding:3px 10px;font-size:14px;margin-top:4px;">📂 Defined Names</div>'
      + '</div></div>';
  } else if(t === 'create'){
    h = disp
      + '<div>'+lab('Name of new document:')+'<input type="text" id="pp_hl_newname" placeholder="Nhập tên file..." style="'+inp+'"></div>'
      + '<div style="font-size:13px;color:#475569;">Full path: C:\\Users\\Dell\\Documents\\ <button class="pp-btn" style="font-size:12px;padding:2px 10px;margin-left:6px;">Change...</button></div>'
      + '<div>'+lab('When to edit:')
      + '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="radio" name="pp_hl_edit" value="later"> Edit the new document later</label>'
      + '<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-top:4px;"><input type="radio" name="pp_hl_edit" value="now"> Edit the new document now</label></div>';
  } else {
    h = disp
      + '<div>'+lab('E-mail address:')+'<input type="text" id="pp_hl_mail" placeholder="example@email.com" style="'+inp+'"></div>'
      + '<div>'+lab('Subject:')+'<input type="text" id="pp_hl_subj" placeholder="Nhập tiêu đề..." style="'+inp+'"></div>'
      + '<div>'+lab('Recently used e-mail addresses:')
      + '<div style="border:1px solid #94a3b8;background:#fff;min-height:70px;">'
      +   HL_RECENT.map(function(m){ return '<div onclick="document.getElementById(\'pp_hl_mail\').value=\'mailto:'+m+'\'" style="padding:4px 8px;font-size:14px;cursor:pointer;">mailto:'+m+'</div>'; }).join('')
      + '</div></div>';
  }
  document.getElementById('pp_hl_content').innerHTML = h;
}

function pp_hlSheet(el){
  var st = window._ppHl; st.pickSheet = el.getAttribute('data-n');
  Array.prototype.forEach.call(el.parentNode.children, function(c){ c.style.background = ''; });
  el.style.background = '#dbeafe';
}

function checkExcelHyperlinkPopup(){
  _hidePopupError('pp_err_hl');
  var a = window._ppAns || {}, st = window._ppHl, t = st.tab, errors = [];
  var names = {existing:'Existing File or Web Page', place:'Place in This Document', create:'Create New Document', email:'E-mail Address'};
  var want = window._ppAnsTab;
  var link = '';

  if(t !== want){ _showPopupError('pp_err_hl','❌ Chưa đúng! Link to → ' + names[want]); return; }

  if(a.textToDisplay !== undefined && !st.obj && !_hlSame(_hlV('pp_hl_text'), a.textToDisplay))
    errors.push('Text to display → "' + a.textToDisplay + '"');

  if(t === 'existing'){
    var ad = _hlV('pp_hl_addr').trim(); link = ad;
    if(a.address !== undefined && !_hlSame(ad, a.address)) errors.push('Address → ' + a.address);
  } else if(t === 'place'){
    var ref = _hlV('pp_hl_ref').trim().toUpperCase().replace(/\$/g,'');
    if(!st.pickSheet && a.placeSheet !== undefined){ errors.push('Chọn Sheet trong "Cell Reference" → ' + a.placeSheet); }
    else {
      if(a.placeSheet !== undefined && !_hlSame(st.pickSheet, a.placeSheet)) errors.push('Sheet → ' + a.placeSheet);
      if(a.placeRef !== undefined && ref !== String(a.placeRef).toUpperCase().replace(/\$/g,'')) errors.push('Cell Reference → ' + a.placeRef);
    }
    link = st.pickSheet + '!' + ref;
  } else if(t === 'create'){
    var nm = _hlV('pp_hl_newname').trim(); link = 'new:' + nm;
    var ed = document.querySelector('input[name="pp_hl_edit"]:checked'); ed = ed ? ed.value : '';
    if(a.nameNewDoc !== undefined && !_hlSame(nm, a.nameNewDoc)) errors.push('Name of new document → "' + a.nameNewDoc + '"');
    if(a.editNow   && ed !== 'now')   errors.push('When to edit → Edit the new document now');
    if(a.editLater && ed !== 'later') errors.push('When to edit → Edit the new document later');
  } else {
    var ml = _hlV('pp_hl_mail').trim().replace(/^mailto:/i,''), sj = _hlV('pp_hl_subj').trim();
    link = 'mailto:' + ml + (sj ? '?subject=' + sj : '');
    if(a.emailAddress !== undefined && !_hlSame(ml, String(a.emailAddress).replace(/^mailto:/i,''))) errors.push('E-mail address → ' + a.emailAddress);
    if(a.emailSubject !== undefined && !_hlSame(sj, a.emailSubject)) errors.push('Subject → "' + a.emailSubject + '"');
  }

  if(errors.length){ _showPopupError('pp_err_hl','❌ Chưa đúng! ' + errors.join(' | ')); return; }
  try{ if(st.obj) XLWB.setObject(st.sheet, st.obj, { link: link }); }catch(e){ console.warn('setObject lỗi', e); }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'view-show' — nhóm Show trên thẻ View
============================================================ */
(function(){
  var _old14 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'view-show'){ openViewShowPopup(step); return; }
    return _old14.apply(this, arguments);
  };
})();

var VS_OPTS = [['ruler','Ruler'],['gridlines','Gridlines'],['formulaBar','Formula Bar'],['headings','Headings']];

function openViewShowPopup(step){
  var box = _createPopupShell('View — Show');
  var ans = step.popupAnswer || {};
  window._ppAns = ans;
  var init = { ruler:false, gridlines:true, formulaBar:true,
               headings: ('headingsDefault' in ans) ? ans.headingsDefault : (ans.sheet === 'Data' ? false : true) };

  var cells = VS_OPTS.map(function(o){
    return '<label style="display:flex;align-items:center;gap:7px;font-size:14px;cursor:pointer;"><input type="checkbox" id="pp_vs_'+o[0]+'"'
         + (init[o[0]] ? ' checked' : '') + '> ' + o[1] + '</label>';
  }).join('');
  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:300px;gap:8px;padding:12px 14px;';
  body.innerHTML =
    '<div style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:4px;padding:10px 12px;">'
   +  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;">' + cells + '</div>'
   +  '<div style="text-align:center;font-size:13px;color:#64748b;margin-top:10px;border-top:1px solid #e2e8f0;padding-top:6px;">Show</div>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_vs"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkViewShowPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
}

function checkViewShowPopup(){
  _hidePopupError('pp_err_vs');
  var a = window._ppAns || {}, errors = [], got = {};
  VS_OPTS.forEach(function(o){
    got[o[0]] = document.getElementById('pp_vs_' + o[0]).checked;
    if(a[o[0]] !== undefined && got[o[0]] !== a[o[0]]) errors.push(o[1] + ' → ' + (a[o[0]] ? 'tick' : 'bỏ tick'));
  });
  if(errors.length){ _showPopupError('pp_err_vs','❌ Chưa đúng! ' + errors.join(' | ')); return; }
  try{ if(a.sheet && XLWB.setHeadings) XLWB.setHeadings(a.sheet, got.headings); }catch(e){}
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'cell-comment' — New Comment (khung ghi chú vàng)
============================================================ */
(function(){
  var _old15 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'cell-comment'){ openCellCommentPopup(step); return; }
    return _old15.apply(this, arguments);
  };
})();

function openCellCommentPopup(step){
  var box = _createPopupShell('New Comment');
  var ans = step.popupAnswer || {};
  var sel = {sheet:'', active:''}; try{ sel = XLWB.getSelection(); }catch(e){}
  window._ppAns = { text: ('text' in ans) ? String(ans.text) : undefined,
                    sheet: ans.sheet || sel.sheet, cell: ans.cell || sel.active };
  var author = ans.author || 'Dell 15.6';

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:320px;gap:8px;padding:14px 16px;';
  body.innerHTML =
    '<div style="font-size:13px;color:#64748b;">Ô <b>' + window._ppAns.sheet + '!' + window._ppAns.cell + '</b></div>'
   +'<div style="background:#ffffe1;border:1px solid #888;box-shadow:2px 2px 4px rgba(0,0,0,.3);padding:6px 8px;">'
   +  '<div style="font-size:14px;font-weight:bold;margin-bottom:4px;">' + author + ':</div>'
   +  '<textarea id="pp_cm_text" rows="4" placeholder="Nhập nội dung ghi chú..." style="width:100%;box-sizing:border-box;border:none;background:transparent;font-size:14px;font-family:Arial,sans-serif;outline:none;resize:vertical;"></textarea>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_cm"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button>'
   +'<button class="pp-btn pp-btn-ok" onclick="checkCellCommentPopup()">OK</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  setTimeout(function(){ var t = document.getElementById('pp_cm_text'); if(t) t.focus(); }, 30);
}

function checkCellCommentPopup(){
  _hidePopupError('pp_err_cm');
  var a = window._ppAns || {};
  var v = document.getElementById('pp_cm_text').value.replace(/\s+/g,' ').trim();
  if(!v){ _showPopupError('pp_err_cm','⚠️ Hãy nhập nội dung ghi chú.'); return; }
  if(a.text !== undefined && v.toLowerCase() !== a.text.replace(/\s+/g,' ').trim().toLowerCase()){
    _showPopupError('pp_err_cm','❌ Chưa đúng! Nội dung → "' + a.text + '"'); return; }
  try{ XLWB.setProp('Comment:' + a.sheet + '!' + a.cell, v); XLWB.setCell(a.sheet, a.cell, XLWB.getCell(a.sheet, a.cell).raw); }catch(e){}
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'excel-pagesetup' — Page Setup (4 tab; chấm Page, Margins, Sheet)
============================================================ */
(function(){
  var _old16 = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'excel-pagesetup'){ openExcelPageSetupPopup(step); return; }
    return _old16.apply(this, arguments);
  };
})();

var PS_TABS = [['Page','Page'],['Margins','Margins'],['Header','Header/Footer'],['Sheet','Sheet']];
function _psN(s){ return String(s).replace(/[\s$=]/g,'').toUpperCase(); }
function _psV(id){ var e = document.getElementById(id); return e ? e.value : ''; }
function _psC(id){ var e = document.getElementById(id); return e ? e.checked : false; }
function _psR(name){ var e = document.querySelector('input[name="'+name+'"]:checked'); return e ? e.value : ''; }
/* chuẩn hóa địa chỉ dòng/cột: 2:2 -> $2:$2 ; A:A -> $A:$A */
function _psAbs(s){
  s = String(s).trim().replace(/^=/,'').replace(/\$/g,'');
  if(/^\d+:\d+$/.test(s)) return s.replace(/(\d+)/g,'$$$1');
  if(/^[A-Za-z]+:[A-Za-z]+$/i.test(s)) return s.toUpperCase().replace(/([A-Z]+)/g,'$$$1');
  return s;
}

function openExcelPageSetupPopup(step){
  var box = _createPopupShell('Page Setup');
  var a = window._ppAns = step.popupAnswer || {};

  /* Trạng thái đã lưu của Sheet (mặc định = Excel thật, đơn vị inch) */
  var pg = {};
  try{
    var sh = XLWB.getState().sheets.filter(function(s){ return s.name === (a.sheet || ''); })[0];
    if(sh) pg = sh.page || {};
  }catch(e){}
  var M = pg.margins || {};
  var I = window._ppPsInit = {
    orient: pg.orient || 'portrait',
    mode: (pg.fitW || pg.fitH) ? 'fit' : 'adjust',
    adjust: pg.scale || 100, fitW: pg.fitW || 1, fitH: pg.fitH || '',
    paper: pg.paper || 'A4',
    top: M.top !== undefined ? M.top : 0.75, bottom: M.bottom !== undefined ? M.bottom : 0.75,
    left: M.left !== undefined ? M.left : 0.7, right: M.right !== undefined ? M.right : 0.7,
    header: M.header !== undefined ? M.header : 0.3, footer: M.footer !== undefined ? M.footer : 0.3,
    hcenter: !!pg.hcenter, vcenter: !!pg.vcenter,
    area: pg.printArea || '', rows: pg.titleRows || '', cols: pg.titleCols || '',
    grid: !!pg.printGrid, bw: !!pg.blackWhite, draft: !!pg.draft, head: !!pg.printHeadings,
    comments: pg.comments || '(None)', errors: pg.errors || 'displayed', order: pg.pageOrder || 'down'
  };

  var inp = 'width:100%;padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  var num = 'width:70px;padding:3px 6px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;';
  function lab(t){ return '<label style="font-size:14px;display:block;margin-bottom:3px;">'+t+'</label>'; }
  function chk(id,t,on){ return '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'> '+t+'</label>'; }
  function rad(name,val,t,on){ return '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="radio" name="'+name+'" value="'+val+'"'+(on?' checked':'')+'> '+t+'</label>'; }
  function ref(id,t,v){ return '<div style="margin-bottom:8px;">'+lab(t)+pp_pickField(id,'abs',inp)+'</div>'; }
  function sel(id,list,cur){ return '<select id="'+id+'" style="'+inp+'">'+list.map(function(x){ return '<option value="'+x[0]+'"'+(x[0]===cur?' selected':'')+'>'+x[1]+'</option>'; }).join('')+'</select>'; }
  function mrg(id,t,v){ return '<span>'+t+':</span><input type="number" step="0.05" id="'+id+'" value="'+v+'" style="'+num+'">'; }

  var panels = {
    Page:
      '<div class="pp-group-title" style="margin-top:0;">Orientation</div>'
     +'<div style="display:flex;gap:18px;margin-bottom:10px;">'+rad('pp_ps_or','portrait','Portrait',I.orient==='portrait')+rad('pp_ps_or','landscape','Landscape',I.orient==='landscape')+'</div>'
     +'<div class="pp-group-title">Scaling</div>'
     +'<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;font-size:14px;">'+rad('pp_ps_sc','adjust','Adjust to:',I.mode==='adjust')+'<input type="number" id="pp_ps_adj" value="'+I.adjust+'" style="'+num+'"> % normal size</div>'
     +'<div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;font-size:14px;">'+rad('pp_ps_sc','fit','Fit to:',I.mode==='fit')+'<input type="number" id="pp_ps_fw" value="'+I.fitW+'" style="'+num+'"> page(s) wide by <input type="number" id="pp_ps_fh" value="'+I.fitH+'" style="'+num+'"> tall</div>'
     +'<div style="display:grid;grid-template-columns:110px 1fr;gap:6px;align-items:center;font-size:14px;"><span>Paper size:</span>'+sel('pp_ps_paper',[['A4','A4'],['A3','A3'],['Letter','Letter'],['Legal','Legal']],I.paper)+'<span>Print quality:</span>'+sel('pp_ps_q',[['600','600 dpi'],['300','300 dpi']],'600')+'</div>',
    Margins:
      '<div style="display:grid;grid-template-columns:70px 1fr 70px 1fr;gap:8px 10px;align-items:center;font-size:14px;">'
     +mrg('pp_ps_mt','Top',I.top)+mrg('pp_ps_mh','Header',I.header)
     +mrg('pp_ps_ml','Left',I.left)+mrg('pp_ps_mr','Right',I.right)
     +mrg('pp_ps_mb','Bottom',I.bottom)+mrg('pp_ps_mf','Footer',I.footer)+'</div>'
     +'<div class="pp-group-title">Center on page</div>'
     +'<div style="display:flex;gap:18px;">'+chk('pp_ps_hc','Horizontally',I.hcenter)+chk('pp_ps_vc','Vertically',I.vcenter)+'</div>',
    Header:
      '<div style="display:grid;grid-template-columns:70px 1fr;gap:8px;align-items:center;font-size:14px;"><span>Header:</span>'+sel('pp_ps_h',[['n','(none)']],'n')+'<span>Footer:</span>'+sel('pp_ps_f',[['n','(none)']],'n')+'</div>'
     +'<div style="display:flex;gap:8px;margin:10px 0;"><button class="pp-btn">Custom Header...</button><button class="pp-btn">Custom Footer...</button></div>'
     +'<div style="display:flex;flex-direction:column;gap:4px;">'+chk('pp_ps_odd','Different odd and even pages',false)+chk('pp_ps_first','Different first page',false)+chk('pp_ps_sd','Scale with document',true)+chk('pp_ps_al','Align with page margins',true)+'</div>',
    Sheet:
      ref('pp_ps_area','Print area:')
     +ref('pp_ps_rows','Rows to repeat at top:')
     +ref('pp_ps_cols','Columns to repeat at left:')
     +'<div class="pp-group-title">Print</div>'
     +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;margin-bottom:8px;">'+chk('pp_ps_grid','Gridlines',I.grid)+chk('pp_ps_bw','Black and white',I.bw)+chk('pp_ps_draft','Draft quality',I.draft)+chk('pp_ps_head','Row and column headings',I.head)+'</div>'
     +'<div style="display:grid;grid-template-columns:100px 1fr;gap:6px;align-items:center;font-size:14px;"><span>Comments:</span>'
     +sel('pp_ps_cm',[['(None)','(None)'],['At end of sheet','At end of sheet'],['As displayed on sheet','As displayed on sheet']],I.comments)
     +'<span>Cell errors as:</span>'+sel('pp_ps_er',[['displayed','displayed'],['<blank>','&lt;blank&gt;'],['--','--'],['#N/A','#N/A']],I.errors)+'</div>'
     +'<div class="pp-group-title">Page order</div>'
     +rad('pp_ps_po','down','Down, then over',I.order==='down')+rad('pp_ps_po','over','Over, then down',I.order==='over')
  };

  var tabs = PS_TABS.map(function(t){
    return '<button id="pp_ps_tab_'+t[0]+'" onclick="pp_psTab(\''+t[0]+'\')" style="padding:5px 12px;font-size:14px;border:1px solid #cbd5e1;border-bottom:none;background:#f1f5f9;cursor:pointer;margin-right:2px;">'+t[1]+'</button>';
  }).join('');
  var pans = PS_TABS.map(function(t){
    return '<div id="pp_ps_panel_'+t[0]+'" style="display:none;padding:14px;border:1px solid #cbd5e1;background:#fff;min-height:290px;">'+panels[t[0]]+'</div>';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:480px;gap:8px;padding:12px 14px;';
  body.innerHTML = '<div>'+tabs+'</div><div style="margin-top:-9px;">'+pans+'</div>'
    +'<div class="pp-error" id="pp_err_ps"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn">Print...</button><button class="pp-btn">Print Preview</button><button class="pp-btn">Options...</button>'
    +'<button class="pp-btn pp-btn-ok" onclick="checkExcelPageSetupPopup()">OK</button>'
    +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';

  document.getElementById('pp_ps_area').value = I.area;
  document.getElementById('pp_ps_rows').value = I.rows;
  document.getElementById('pp_ps_cols').value = I.cols;
  pp_psTab(a.startTab || 'Page');
}

function pp_psTab(t){
  PS_TABS.forEach(function(x){
    var on = (x[0] === t);
    document.getElementById('pp_ps_panel_'+x[0]).style.display = on ? 'block' : 'none';
    var b = document.getElementById('pp_ps_tab_'+x[0]);
    b.style.background = on ? '#fff' : '#f1f5f9'; b.style.fontWeight = on ? 'bold' : 'normal'; b.style.color = on ? '#1d4ed8' : '#374151';
  });
}

function checkExcelPageSetupPopup(){
  _hidePopupError('pp_err_ps');
  var a = window._ppAns || {}, I = window._ppPsInit, errors = [];
  function free(k){ return a.allowExtra === true || (a.allow && a.allow.indexOf(k) >= 0); }

  var mode = _psR('pp_ps_sc');
  var got = {
    orient:_psR('pp_ps_or'), mode:mode, adjust:_psV('pp_ps_adj'), fitW:_psV('pp_ps_fw'), fitH:_psV('pp_ps_fh'), paper:_psV('pp_ps_paper'),
    top:_psV('pp_ps_mt'), bottom:_psV('pp_ps_mb'), left:_psV('pp_ps_ml'), right:_psV('pp_ps_mr'), header:_psV('pp_ps_mh'), footer:_psV('pp_ps_mf'),
    hcenter:_psC('pp_ps_hc'), vcenter:_psC('pp_ps_vc'),
    area:_psV('pp_ps_area'), rows:_psV('pp_ps_rows'), cols:_psV('pp_ps_cols'),
    grid:_psC('pp_ps_grid'), bw:_psC('pp_ps_bw'), draft:_psC('pp_ps_draft'), head:_psC('pp_ps_head'),
    comments:_psV('pp_ps_cm'), errors:_psV('pp_ps_er'), order:_psR('pp_ps_po')
  };

  /* [khóa Answer, giá trị học sinh, giá trị gốc, tên hiển thị, kiểu: s chuỗi | n số | t địa chỉ | b tick] */
  var ITEMS = [
    ['orient','orient','Page / Orientation','s'], ['scaleMode','mode','Page / Scaling (adjust hoặc fit)','s'],
    ['adjust','adjust','Page / Adjust to (%)','n'], ['fitW','fitW','Page / Fit to ... wide','n'], ['fitH','fitH','Page / Fit to ... tall','n'],
    ['paper','paper','Page / Paper size','s'],
    ['top','top','Margins / Top','n'], ['bottom','bottom','Margins / Bottom','n'], ['left','left','Margins / Left','n'],
    ['right','right','Margins / Right','n'], ['header','header','Margins / Header','n'], ['footer','footer','Margins / Footer','n'],
    ['hcenter','hcenter','Margins / Horizontally','b'], ['vcenter','vcenter','Margins / Vertically','b'],
    ['printArea','area','Sheet / Print area','t'], ['rowsRepeat','rows','Sheet / Rows to repeat at top','t'], ['colsRepeat','cols','Sheet / Columns to repeat at left','t'],
    ['gridlines','grid','Sheet / Gridlines','b'], ['blackWhite','bw','Sheet / Black and white','b'],
    ['draft','draft','Sheet / Draft quality','b'], ['headings','head','Sheet / Row and column headings','b'],
    ['comments','comments','Sheet / Comments','s'], ['errors','errors','Sheet / Cell errors as','s'], ['pageOrder','order','Sheet / Page order','s']
  ];
  function eq(t, x, y){
    if(t === 'n'){ var p = parseFloat(x), q = parseFloat(y); return (isNaN(p) && isNaN(q)) || Math.abs(p - q) < 1e-9; }
    if(t === 't') return _psN(x) === _psN(y);
    return x === y;
  }
  function show(t, v){ return t === 'b' ? (v ? 'tick' : 'bỏ tick') : (v === '' ? '(để trống)' : String(v)); }

  ITEMS.forEach(function(it){
    var key = it[0], t = it[3];
    var want = a[key], now = got[it[1]], init = I[it[1]];
    if(want !== undefined){
      if(!eq(t, now, want)) errors.push(it[2] + ' → ' + show(t, want));
      return;
    }
    if(free(key)) return;
    /* chỉ so mục còn hiệu lực: adjust bỏ qua khi chọn fit, fit bỏ qua khi chọn adjust */
    if(key === 'adjust' && mode === 'fit') return;
    if((key === 'fitW' || key === 'fitH') && mode === 'adjust') return;
    if(!eq(t, now, init)) errors.push(it[2] + ' → giữ nguyên (' + show(t, init) + ')');
  });

  if(errors.length){ _showPopupError('pp_err_ps','❌ Chưa đúng! ' + errors.join(' | ')); return; }

  /* Ghi kết quả vào Sheet */
  try{
    if(a.sheet && XLWB.setPage){
      var p = {
        orient:got.orient, paper:got.paper,
        margins:{ top:parseFloat(got.top), bottom:parseFloat(got.bottom), left:parseFloat(got.left),
                  right:parseFloat(got.right), header:parseFloat(got.header), footer:parseFloat(got.footer) },
        hcenter:got.hcenter, vcenter:got.vcenter,
        printArea:got.area.trim().replace(/[$=]/g,''), titleRows:_psAbs(got.rows), titleCols:_psAbs(got.cols),
        printGrid:got.grid, blackWhite:got.bw, draft:got.draft, printHeadings:got.head,
        comments:got.comments, errors:got.errors, pageOrder:got.order
      };
      if(mode === 'fit'){ p.fitW = parseInt(got.fitW) || undefined; p.fitH = parseInt(got.fitH) || undefined; p.scale = undefined; }
      else { p.scale = parseInt(got.adjust) || 100; p.fitW = undefined; p.fitH = undefined; }
      Object.keys(p).forEach(function(k){ if(p[k] === '') delete p[k]; });
      XLWB.setPage(a.sheet, p);
    }
  }catch(e){ console.warn('setPage lỗi', e); }
  closeMosPopup(); checkCorrect();
}
/* mode: 'abs' = $A$1:$D$10 | 'rel' = A1:D10 | 'sheet' = =Sheet!$A$1:$D$10 | 'cell' = A1 */
function pp_pick(targetId, mode){
  var ov = document.querySelector('.mos-popup-overlay'); if(!ov) return;
  var home = ''; try{ home = XLWB.getSelection().sheet; }catch(e){}
  ov.style.display = 'none';
  var bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100001;background:#fff;border:2px solid #217346;border-radius:6px;padding:8px 14px;font:14px Arial;box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;';
  bar.innerHTML = '<span>Chọn trên lưới, rồi bấm <b>Xong</b></span><button id="pp_pick_ok" style="background:#217346;color:#fff;border:none;border-radius:4px;padding:5px 14px;cursor:pointer;font-weight:bold;">Xong</button>';
  document.body.appendChild(bar);
  document.getElementById('pp_pick_ok').onclick = function(){
    var g = XLWB.getSelection(), r = String(g.range).split(',')[0];
    bar.remove(); ov.style.display = '';
    var abs = /^\d+:\d+$/.test(r) ? r.replace(/(\d+)/g,'$$$1')
            : /^[A-Z]+:[A-Z]+$/.test(r) ? r.replace(/([A-Z]+)/g,'$$$1')
            : r.replace(/([A-Z]+)(\d+)/g,'$$$1$$$2');
    var v = (mode === 'rel' || mode === 'cell') ? r : abs;
    if(mode === 'sheet'){
      var sp = (g.sheet !== home) ? (/^[A-Za-z_]\w*$/.test(g.sheet) ? g.sheet : "'"+g.sheet+"'") + '!' : '';
      v = '=' + sp + abs;
    }
    document.getElementById(targetId).value = v;
  };
}
/* Tạo ô nhập kèm nút ⬆ */
function pp_pickField(id, mode, style){
  return '<div style="display:flex;gap:4px;"><input type="text" id="'+id+'" style="'+style+'">'
       + '<button class="pp-btn" title="Chọn trên lưới" onclick="pp_pick(\''+id+'\',\''+mode+'\')" style="padding:2px 10px;">⬆</button></div>';
}

/* ============================================================
   POPUP 'page-fit-sheet' — Scale to Fit + Sheet Options (1 hộp thoại ngang)
   Bí danh: 'page-sheet-options', 'page-scale-fit' cũng mở hộp thoại này.
   Mục nào khai báo trong popupAnswer thì phải đúng; mục không khai báo
   phải giữ nguyên trạng thái hiện tại của Sheet (trừ khi allow / allowExtra).
============================================================ */
(function(){
  var _oldPF = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && (step.popupType === 'page-fit-sheet' || step.popupType === 'page-sheet-options' || step.popupType === 'page-scale-fit')){
      openPageFitSheetPopup(step); return;
    }
    return _oldPF.apply(this, arguments);
  };
})();

function _plFree(a, k){ return a.allowExtra === true || (a.allow && a.allow.indexOf(k) >= 0); }

/* [khóa, nhóm, nhãn, mặc định] */
var SO_OPTS = [['gridView','Gridlines','View',true],['gridPrint','Gridlines','Print',false],
               ['headView','Headings','View',true],['headPrint','Headings','Print',false]];

function _plLabel(v){ return v === 'Automatic' ? 'Automatic' : v + (String(v) === '1' ? ' page' : ' pages'); }

function openPageFitSheetPopup(step){
  var box = _createPopupShell('Page Layout');
  var a = window._ppAns = step.popupAnswer || {};

  /* Đọc trạng thái đã lưu của Sheet (để Bước 5 thấy đúng kết quả Bước 3) */
  var pg = {}, hideHead = false;
  try{
    var sh = XLWB.getState().sheets.filter(function(s){ return s.name === (a.sheet || ''); })[0];
    if(sh){ pg = sh.page || {}; hideHead = !!sh.hideHeadings; }
  }catch(e){}
  window._ppFitInit = {
    gridView: true,               gridPrint: !!pg.printGrid,
    headView: !hideHead,          headPrint: !!pg.printHeadings,
    w: pg.fitW ? String(pg.fitW) : 'Automatic',
    h: pg.fitH ? String(pg.fitH) : 'Automatic',
    scale: pg.scale ? Number(pg.scale) : 100
  };
  var I = window._ppFitInit;

  var opts = '<option value="Automatic">Automatic</option>';
  for(var n = 1; n <= 9; n++) opts += '<option value="'+n+'">'+n+(n === 1 ? ' page' : ' pages')+'</option>';
  var sel = 'width:120px;padding:4px 6px;font-size:14px;border:1px solid #94a3b8;border-radius:3px;';
  function cb(o){ return '<label style="display:flex;align-items:center;gap:6px;font-size:14px;cursor:pointer;"><input type="checkbox" id="pp_so_'+o[0]+'"'+(I[o[0]]?' checked':'')+'> '+o[2]+'</label>'; }
  function col(t,x,y){ return '<div style="display:flex;flex-direction:column;gap:8px;"><div style="font-size:14px;font-weight:bold;color:#1e3a5f;">'+t+'</div>'+cb(x)+cb(y)+'</div>'; }

  var fit =
    '<div style="display:grid;grid-template-columns:60px auto;gap:8px 8px;align-items:center;font-size:14px;">'
   +  '<span>Width:</span><select id="pp_sf_w" onchange="pp_sfToggle()" style="'+sel+'">'+opts+'</select>'
   +  '<span>Height:</span><select id="pp_sf_h" onchange="pp_sfToggle()" style="'+sel+'">'+opts+'</select>'
   +  '<span>Scale:</span><span><input type="number" id="pp_sf_s" min="10" max="400" value="'+I.scale+'" style="width:64px;padding:4px 6px;font-size:14px;border:1px solid #94a3b8;border-radius:3px;"> %</span></div>';
  var sheet =
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 20px;">'+col('Gridlines',SO_OPTS[0],SO_OPTS[1])+col('Headings',SO_OPTS[2],SO_OPTS[3])+'</div>';
  function grp(inner, title){
    return '<div style="flex:1;border:1px solid #cbd5e1;background:#f8fafc;border-radius:4px;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">'
         + '<div>'+inner+'</div><div style="text-align:center;font-size:13px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;">'+title+'</div></div>';
  }

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:600px;max-width:96%;gap:8px;padding:12px 14px;';
  body.innerHTML =
    '<div style="display:flex;gap:10px;align-items:stretch;">'+grp(fit,'Scale to Fit')+grp(sheet,'Sheet Options')+'</div>'
   +'<div class="pp-error" id="pp_err_pf"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkPageFitSheetPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';

  document.getElementById('pp_sf_w').value = I.w;
  document.getElementById('pp_sf_h').value = I.h;
  pp_sfToggle();
}

/* Giống Excel thật: Width hoặc Height khác Automatic thì ô Scale bị khóa */
function pp_sfToggle(){
  var off = document.getElementById('pp_sf_w').value !== 'Automatic' || document.getElementById('pp_sf_h').value !== 'Automatic';
  var s = document.getElementById('pp_sf_s');
  s.disabled = off; s.className = off ? 'pp-disabled' : '';
}

function checkPageFitSheetPopup(){
  _hidePopupError('pp_err_pf');
  var a = window._ppAns || {}, I = window._ppFitInit, errors = [], got = {};
  var w = document.getElementById('pp_sf_w').value, h = document.getElementById('pp_sf_h').value;
  var sEl = document.getElementById('pp_sf_s'), sc = parseInt(sEl.value);

  /* --- Scale to Fit --- */
  [['width','Width',w,I.w],['height','Height',h,I.h]].forEach(function(o){
    if(a[o[0]] !== undefined){
      if(String(a[o[0]]) !== o[2]) errors.push('Scale to Fit / ' + o[1] + ' → ' + _plLabel(String(a[o[0]])));
    } else if(!_plFree(a, o[0]) && o[2] !== o[3]){
      errors.push('Scale to Fit / ' + o[1] + ' → giữ nguyên (' + _plLabel(o[3]) + ')');
    }
  });
  if(a.scale !== undefined){
    if(sEl.disabled) errors.push('Scale chỉ nhập được khi Width và Height đều là Automatic');
    else if(isNaN(sc) || sc !== a.scale) errors.push('Scale to Fit / Scale → ' + a.scale + '%');
  } else if(!_plFree(a, 'scale') && !sEl.disabled && sc !== I.scale){
    errors.push('Scale to Fit / Scale → ' + I.scale + '%');
  }

  /* --- Sheet Options --- */
  SO_OPTS.forEach(function(o){
    got[o[0]] = document.getElementById('pp_so_' + o[0]).checked;
    var name = 'Sheet Options / ' + o[1] + ' ' + o[2];
    if(a[o[0]] !== undefined){
      if(got[o[0]] !== a[o[0]]) errors.push(name + ' → ' + (a[o[0]] ? 'tick' : 'bỏ tick'));
    } else if(!_plFree(a, o[0]) && got[o[0]] !== I[o[0]]){
      errors.push(name + ' → giữ nguyên (' + (I[o[0]] ? 'đang tick' : 'đang để trống') + ')');
    }
  });

  if(errors.length){ _showPopupError('pp_err_pf','❌ Chưa đúng! ' + errors.join(' | ')); return; }

  /* --- Ghi kết quả vào Sheet --- */
  try{
    if(a.sheet && XLWB.setPage){
      var p = { printGrid:got.gridPrint, printHeadings:got.headPrint,
                fitW: w === 'Automatic' ? undefined : Number(w),
                fitH: h === 'Automatic' ? undefined : Number(h) };
      if(!sEl.disabled) p.scale = sc;
      XLWB.setPage(a.sheet, p);
      if(XLWB.setHeadings) XLWB.setHeadings(a.sheet, got.headView);
    }
  }catch(e){ console.warn('setPage lỗi', e); }
  closeMosPopup(); checkCorrect();
}

/* ============================================================
   POPUP 'move-chart' — hộp thoại Move Chart
============================================================ */
(function(){
  var _oldMC = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'move-chart'){ openMoveChartPopup(step); return; }
    return _oldMC.apply(this, arguments);
  };
})();

function _mvEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }

function openMoveChartPopup(step){
  var box = _createPopupShell('Move Chart');
  var ans = step.popupAnswer || {};
  window._ppAns = {
    newSheet:  ans.newSheet === true,
    sheetName: ('sheetName' in ans) ? String(ans.sheetName) : undefined,
    objectIn:  ('objectIn'  in ans) ? String(ans.objectIn)  : undefined
  };
  var names = []; try{ names = XLWB.getState().sheets.filter(function(s){ return !s.hidden; }).map(function(s){ return s.name; }); }catch(e){}
  window._ppMvSheets = names;
  var cur = ''; try{ cur = XLWB.getSelection().sheet; }catch(e){}
  var inp = 'width:100%;padding:4px 8px;border:1px solid #94a3b8;border-radius:3px;font-size:14px;box-sizing:border-box;';

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:380px;gap:8px;padding:14px 16px;';
  body.innerHTML =
    '<div style="font-size:14px;">Choose where you want the chart to be placed:</div>'
   +'<div style="display:grid;grid-template-columns:110px 1fr;gap:10px 8px;align-items:center;">'
   +  '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="radio" name="pp_mv_mode" value="new" onchange="pp_mvToggle()" checked> New sheet:</label>'
   +  '<input type="text" id="pp_mv_name" value="Chart1" style="'+inp+'">'
   +  '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="radio" name="pp_mv_mode" value="obj" onchange="pp_mvToggle()"> Object in:</label>'
   +  '<select id="pp_mv_obj" style="'+inp+'">'
   +    names.map(function(n){ return '<option value="'+_mvEsc(n)+'"'+(n===cur?' selected':'')+'>'+_mvEsc(n)+'</option>'; }).join('')
   +  '</select>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_mv"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkMoveChartPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_mvToggle();
}

/* Giống Excel thật: chọn New sheet thì khóa Object in, và ngược lại */
function pp_mvToggle(){
  var r = document.querySelector('input[name="pp_mv_mode"]:checked');
  var isNew = r && r.value === 'new';
  var n = document.getElementById('pp_mv_name'), o = document.getElementById('pp_mv_obj');
  n.disabled = !isNew; n.style.background = isNew ? '#fff' : '#f1f5f9';
  o.disabled = isNew;  o.style.background = isNew ? '#f1f5f9' : '#fff';
  if(isNew){ n.focus(); n.select(); }
}

function checkMoveChartPopup(){
  _hidePopupError('pp_err_mv');
  var a = window._ppAns || {}, errors = [];
  var r = document.querySelector('input[name="pp_mv_mode"]:checked');
  var isNew = r && r.value === 'new';
  var name = document.getElementById('pp_mv_name').value.trim();
  var obj  = document.getElementById('pp_mv_obj').value;

  if(isNew && name === ''){ _showPopupError('pp_err_mv','⚠️ Hãy nhập tên Sheet mới.'); return; }
  if(isNew && window._ppMvSheets.some(function(n){ return n.toLowerCase() === name.toLowerCase(); })){
    _showPopupError('pp_err_mv','⚠️ Tên "' + name + '" đã tồn tại. Hãy nhập tên khác.'); return; }

  if(a.newSheet && !isNew) errors.push('Chọn New sheet');
  if(a.objectIn !== undefined && (isNew || obj !== a.objectIn)) errors.push('Chọn Object in → ' + a.objectIn);
  if(a.sheetName !== undefined && (!isNew || name.toLowerCase() !== a.sheetName.trim().toLowerCase()))
    errors.push('Tên Sheet mới → "' + a.sheetName + '"');

  if(errors.length){ _showPopupError('pp_err_mv','❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}



/* ============================================================
   POPUP 'edit-series' — Edit Series (đè lên ảnh hộp thoại Select Data Source)
============================================================ */
(function(){
  var _oldES = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'edit-series'){ openEditSeriesPopup(step); return; }
    return _oldES.apply(this, arguments);
  };
})();

function _esNorm(s){ return String(s).replace(/[\s$='"]/g,'').toUpperCase(); }
function _esList(v){ return v === undefined ? undefined : [].concat(v); }
function _esColIdx(s){ var n = 0; for(var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n; }
function _esColName(n){ var s = ''; while(n > 0){ var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

/* Xem trước kết quả "= ..." ở bên phải ô, giống Excel thật */
function _esPreview(txt){
  txt = String(txt).trim();
  var b = /^=\{(.*)\}$/.exec(txt); if(b) return '= ' + b[1];
  var m = /^=?'?([^'!]+)'?!\$?([A-Za-z]+)\$?(\d+)(?::\$?([A-Za-z]+)\$?(\d+))?$/.exec(txt);
  if(!m) return '';
  var c1 = _esColIdx(m[2].toUpperCase()), r1 = +m[3], c2 = m[4] ? _esColIdx(m[4].toUpperCase()) : c1, r2 = m[5] ? +m[5] : r1, out = [];
  for(var r = Math.min(r1, r2); r <= Math.max(r1, r2); r++){
    for(var c = Math.min(c1, c2); c <= Math.max(c1, c2); c++){
      try{ var x = XLWB.getCell(m[1], _esColName(c) + r); if(x && x.value !== '') out.push(x.value); }catch(e){}
    }
  }
  return out.length ? '= ' + out.join(', ') : '';
}
function pp_esPrev(id, pid){ var e = document.getElementById(id), p = document.getElementById(pid); if(e && p) p.textContent = _esPreview(e.value); }

/* Nút ⬆: ẩn popup, bôi chọn trên lưới, điền địa chỉ LUÔN kèm tên Sheet */
function pp_pickFull(targetId, prevId){
  var ov = document.querySelector('.mos-popup-overlay'); if(!ov) return;
  ov.style.display = 'none';
  var bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100001;background:#fff;border:2px solid #217346;border-radius:6px;padding:8px 14px;font:14px Arial;box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;';
  bar.innerHTML = '<span>Chọn trên lưới, rồi bấm <b>Xong</b></span><button id="pp_pickfull_ok" style="background:#217346;color:#fff;border:none;border-radius:4px;padding:5px 14px;cursor:pointer;font-weight:bold;">Xong</button>';
  document.body.appendChild(bar);
  document.getElementById('pp_pickfull_ok').onclick = function(){
    var g = XLWB.getSelection(), r = String(g.range).split(',')[0];
    bar.remove(); ov.style.display = '';
    var abs = r.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');
    var sp = /^[A-Za-z_]\w*$/.test(g.sheet) ? g.sheet : "'" + g.sheet + "'";
    document.getElementById(targetId).value = '=' + sp + '!' + abs;
    pp_esPrev(targetId, prevId);
  };
}

function openEditSeriesPopup(step){
  var box = _createPopupShell('Select Data Source');
  var ans = step.popupAnswer || {};
  window._ppAns = { name:_esList(ans.seriesName), values:_esList(ans.seriesValues) };

  var inp = 'flex:1;min-width:0;padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  function row(id, pid, val, hint){
    return '<div style="display:flex;gap:6px;align-items:center;">'
      + '<input type="text" id="'+id+'" value="'+val+'" oninput="pp_esPrev(\''+id+'\',\''+pid+'\')" style="'+inp+'">'
      + '<button class="pp-btn" title="Chọn trên lưới" onclick="pp_pickFull(\''+id+'\',\''+pid+'\')" style="padding:2px 10px;">⬆</button>'
      + '<span id="'+pid+'" style="font-size:13px;color:#64748b;min-width:70px;">'+hint+'</span></div>';
  }
  var dlg =
    '<div style="background:#fff;border:1px solid #94a3b8;box-shadow:0 4px 16px rgba(0,0,0,.4);padding:12px 14px;min-width:430px;box-sizing:border-box;">'
   + '<div style="display:flex;justify-content:space-between;font-size:14px;font-weight:bold;margin-bottom:8px;"><span>Edit Series</span><span style="color:#64748b;">?  ✕</span></div>'
   + '<div style="font-size:14px;margin-bottom:3px;">Series name:</div>' + row('pp_es_name','pp_es_np','','Select Range')
   + '<div style="font-size:14px;margin:8px 0 3px;">Series values:</div>' + row('pp_es_vals','pp_es_vp','={1}','= 1')
   + '<div class="pp-error" id="pp_err_es" style="margin-top:8px;"></div>'
   + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">'
   +   '<button class="pp-btn pp-btn-ok" onclick="checkEditSeriesPopup()">OK</button>'
   +   '<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>'
   + '</div>';

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:480px;max-width:96%;padding:8px;';
  body.innerHTML = step.img
    ? '<div style="position:relative;"><img src="'+step.img+'" style="display:block;width:100%;height:auto;">'
      + '<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);">'+dlg+'</div></div>'
    : dlg;
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  setTimeout(function(){ var e = document.getElementById('pp_es_name'); if(e) e.focus(); }, 30);
}

function checkEditSeriesPopup(){
  _hidePopupError('pp_err_es');
  var a = window._ppAns || {}, errors = [];
  var nm = document.getElementById('pp_es_name').value, vl = document.getElementById('pp_es_vals').value;
  function ok(list, v){ return list.some(function(x){ return _esNorm(x) === _esNorm(v); }); }

  if(a.name   && !ok(a.name, nm))   errors.push('Series name → ' + a.name[0]);
  if(a.values && !ok(a.values, vl)) errors.push('Series values → ' + a.values[0]);
  if(_esNorm(vl) === '{1}') errors.push('Series values còn là giá trị mặc định ={1}');

  if(errors.length){ _showPopupError('pp_err_es','❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}


/* ============================================================
   POPUP 'format-cells' — hộp thoại Format Cells (6 tab)
   Chấm: Number, Alignment, Protection. Font, Border, Fill chỉ vẽ giao diện.
============================================================ */
(function(){
  var _oldFC = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'format-cells'){ openFormatCellsPopup(step); return; }
    return _oldFC.apply(this, arguments);
  };
})();

var FC_TABS = [['Number','Number'],['Alignment','Alignment'],['Font','Font'],['Border','Border'],['Fill','Fill'],['Protection','Protection']];
var FC_CATS = ['General','Number','Currency','Accounting','Date','Time','Percentage','Fraction','Scientific','Text','Special','Custom'];
var FC_LOCS = ['English (United States)','Vietnamese'];
var FC_SYMS = ['$','₫'];
var FC_NEGS = ['-1234.10','(1234.10)'];
var FC_TYPES = {
  Date:    {'English (United States)':['3/14/2012','March 14, 2012'], 'Vietnamese':['14/03/2012','14 Tháng Ba 2012']},
  Time:    {'English (United States)':['1:30 PM','13:30'],            'Vietnamese':['13:30','1:30 CH']},
  Special: {'English (United States)':['Zip Code','Phone Number'],    'Vietnamese':['Mã bưu chính','Số điện thoại']},
  Fraction:['Up to one digit (1/4)','Up to two digits (21/25)'],
  Custom:  ['General','0.00']
};
var FC_DEC_CATS  = ['Number','Currency','Accounting','Percentage','Scientific'];
var FC_APPLIES = {
  decimals:FC_DEC_CATS, thousands:['Number'], negative:['Number','Currency'], symbol:['Currency','Accounting'],
  type:['Date','Time','Fraction','Special'], locale:['Date','Time','Special'], custom:['Custom']
};

function _fcEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _fcSame(a, b){ return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }
function _fcV(id){ var e = document.getElementById(id); return e ? e.value : ''; }
function _fcC(id){ var e = document.getElementById(id); return e ? e.checked : false; }
function _fcTypeList(cat, loc){
  var t = FC_TYPES[cat]; if(!t) return [];
  return Array.isArray(t) ? t : (t[loc] || []);
}

function openFormatCellsPopup(step){
  var box = _createPopupShell('Format Cells');
  var a = window._ppAns = step.popupAnswer || {};
  window._ppFc = { cat:'General', dec:2, thou:false, neg:FC_NEGS[0], sym:FC_SYMS[0], type:'', loc:FC_LOCS[0], custom:'' };

  var inp = 'padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  function lab(t){ return '<div style="font-size:14px;margin-bottom:3px;">'+t+'</div>'; }
  function chk(id,t,on){ return '<label style="display:flex;align-items:center;gap:6px;font-size:14px;"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'> '+t+'</label>'; }
  function sel(id,list,cur){ return '<select id="'+id+'" style="'+inp+'width:100%;">'+list.map(function(x){ return '<option'+(x===cur?' selected':'')+'>'+x+'</option>'; }).join('')+'</select>'; }

  var catList = FC_CATS.map(function(c){
    return '<div id="pp_fc_cat_'+c+'" onclick="pp_fcCat(\''+c+'\')" style="padding:3px 10px;font-size:14px;cursor:pointer;">'+c+'</div>';
  }).join('');

  var panels = {
    Number:
      '<div style="display:grid;grid-template-columns:150px 1fr;gap:12px;">'
     +  '<div><div style="font-size:14px;margin-bottom:3px;">Category:</div><div style="border:1px solid #94a3b8;background:#fff;height:240px;overflow-y:auto;">'+catList+'</div></div>'
     +  '<div><div style="border:1px solid #cbd5e1;padding:6px 8px;margin-bottom:8px;font-size:14px;"><span style="color:#64748b;">Sample</span><div id="pp_fc_sample" style="min-height:20px;font-weight:bold;margin-top:2px;"></div></div>'
     +  '<div id="pp_fc_numbody"></div></div>'
     +'</div>',
    Alignment:
      '<div class="pp-group-title" style="margin-top:0;">Text alignment</div>'
     +'<div style="display:grid;grid-template-columns:90px 1fr 70px 70px;gap:8px 10px;align-items:center;font-size:14px;">'
     +  '<span>Horizontal:</span>'+sel('pp_fc_h',['General','Left','Center','Right','Fill'],'General')
     +  '<span>Indent:</span><input type="number" id="pp_fc_ind" value="0" min="0" style="'+inp+'width:60px;">'
     +  '<span>Vertical:</span>'+sel('pp_fc_v',['Top','Center','Bottom','Justify'],'Bottom')+'<span></span><span></span></div>'
     +'<div class="pp-group-title">Text control</div>'
     +'<div style="display:flex;flex-direction:column;gap:5px;">'+chk('pp_fc_wrap','Wrap text',false)+chk('pp_fc_shr','Shrink to fit',false)+chk('pp_fc_mrg','Merge cells',false)+'</div>'
     +'<div class="pp-group-title">Right-to-left</div>'
     +'<div style="display:grid;grid-template-columns:110px 1fr;gap:8px;align-items:center;font-size:14px;"><span>Text direction:</span>'+sel('pp_fc_dir',['Context','Left-to-Right'],'Context')+'</div>'
     +'<div class="pp-group-title">Orientation</div>'
     +'<div style="font-size:14px;">Degrees: <input type="number" id="pp_fc_deg" value="0" min="-90" max="90" style="'+inp+'width:70px;"></div>',
    Font:
      '<div style="display:grid;grid-template-columns:1.4fr 1fr 80px;gap:10px;font-size:14px;"><div>Font:<div style="border:1px solid #94a3b8;background:#fff;height:110px;margin-top:3px;padding:4px 6px;">Calibri<br>Arial<br>Times New Roman</div></div>'
     +'<div>Font style:<div style="border:1px solid #94a3b8;background:#fff;height:110px;margin-top:3px;padding:4px 6px;">Regular<br>Italic<br>Bold</div></div><div>Size:<div style="border:1px solid #94a3b8;background:#fff;height:110px;margin-top:3px;padding:4px 6px;">11<br>12<br>14</div></div></div>'
     +'<div style="font-size:13px;color:#94a3b8;margin-top:10px;">Tab này chỉ để xem, không chấm điểm.</div>',
    Border:
      '<div class="pp-group-title" style="margin-top:0;">Presets</div><div style="display:flex;gap:10px;margin-bottom:10px;"><button class="pp-btn">None</button><button class="pp-btn">Outline</button><button class="pp-btn">Inside</button></div>'
     +'<div class="pp-group-title">Line</div><div style="height:110px;border:1px solid #cbd5e1;background:#fff;"></div>'
     +'<div style="font-size:13px;color:#94a3b8;margin-top:10px;">Tab này chỉ để xem, không chấm điểm.</div>',
    Fill:
      '<div style="font-size:14px;margin-bottom:6px;">Background Color:</div>'
     +'<div style="display:grid;grid-template-columns:repeat(8,26px);gap:4px;">'
     +['#fff','#000','#e7e6e6','#44546a','#4472c4','#ed7d31','#a5a5a5','#ffc000','#5b9bd5','#70ad47','#c00000','#002060','#ff0000','#ffff00','#00b050','#7030a0'].map(function(c){ return '<div style="width:26px;height:26px;background:'+c+';border:1px solid #94a3b8;"></div>'; }).join('')
     +'</div><div style="font-size:13px;color:#94a3b8;margin-top:10px;">Tab này chỉ để xem, không chấm điểm.</div>',
    Protection:
      '<div style="display:flex;flex-direction:column;gap:8px;">'+chk('pp_fc_lock','Locked',true)+chk('pp_fc_hid','Hidden',false)+'</div>'
     +'<div style="font-size:13px;color:#64748b;margin-top:12px;">Locking cells or hiding formulas has no effect until you protect the worksheet (Review tab, Changes group, Protect Sheet button).</div>'
  };

  var tabs = FC_TABS.map(function(t){
    return '<button id="pp_fc_tab_'+t[0]+'" onclick="pp_fcTab(\''+t[0]+'\')" style="padding:5px 11px;font-size:14px;border:1px solid #cbd5e1;border-bottom:none;background:#f1f5f9;cursor:pointer;margin-right:2px;">'+t[1]+'</button>';
  }).join('');
  var pans = FC_TABS.map(function(t){
    return '<div id="pp_fc_panel_'+t[0]+'" style="display:none;padding:14px;border:1px solid #cbd5e1;background:#fff;min-height:320px;">'+panels[t[0]]+'</div>';
  }).join('');

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:560px;max-width:96%;gap:8px;padding:12px 14px;';
  body.innerHTML = '<div>'+tabs+'</div><div style="margin-top:-9px;">'+pans+'</div>'
    +'<div class="pp-error" id="pp_err_fc"></div>'
    +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkFormatCellsPopup()">OK</button>'
    +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';

  pp_fcCat('General');
  pp_fcTab(a.startTab || 'Number');
}

function pp_fcTab(t){
  FC_TABS.forEach(function(x){
    var on = (x[0] === t);
    document.getElementById('pp_fc_panel_'+x[0]).style.display = on ? 'block' : 'none';
    var b = document.getElementById('pp_fc_tab_'+x[0]);
    b.style.background = on ? '#fff' : '#f1f5f9'; b.style.fontWeight = on ? 'bold' : 'normal'; b.style.color = on ? '#1d4ed8' : '#374151';
  });
}

/* Đổi thể loại: các giá trị phụ về mặc định (Locale giữ nguyên) */
function pp_fcCat(c){
  var s = window._ppFc;
  s.cat = c; s.dec = 2; s.thou = false; s.neg = FC_NEGS[0]; s.sym = FC_SYMS[0]; s.type = ''; s.custom = '';
  FC_CATS.forEach(function(x){
    var e = document.getElementById('pp_fc_cat_'+x); if(!e) return;
    e.style.background = (x === c) ? '#2563eb' : ''; e.style.color = (x === c) ? '#fff' : '#374151';
  });
  pp_fcRenderNum();
}
function pp_fcSet(k, v){ window._ppFc[k] = v; pp_fcSample(); }
function pp_fcLoc(v){ var s = window._ppFc; s.loc = v; s.type = ''; pp_fcRenderNum(); }
function pp_fcType(i){
  var s = window._ppFc, list = (s.cat === 'Custom') ? FC_TYPES.Custom : _fcTypeList(s.cat, s.loc);
  s.type = list[i] || ''; if(s.cat === 'Custom') s.custom = s.type;
  pp_fcRenderNum();
}

function pp_fcRenderNum(){
  var s = window._ppFc, c = s.cat, h = '';
  var inp = 'padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  function lab(t){ return '<div style="font-size:14px;margin:6px 0 3px;">'+t+'</div>'; }
  function dec(){ return lab('Decimal places:')+'<input type="number" min="0" max="30" value="'+s.dec+'" oninput="pp_fcSet(\'dec\',this.value)" style="'+inp+'width:80px;">'; }
  function sel(list, cur, fn){ return '<select onchange="'+fn+'" style="'+inp+'width:100%;">'+list.map(function(x){ return '<option'+(x===cur?' selected':'')+'>'+_fcEsc(x)+'</option>'; }).join('')+'</select>'; }
  function typeList(list){
    return lab('Type:')+'<div style="border:1px solid #94a3b8;background:#fff;min-height:70px;">'+list.map(function(x,i){
      return '<div onclick="pp_fcType('+i+')" style="padding:4px 10px;font-size:14px;cursor:pointer;'+(x===s.type?'background:#2563eb;color:#fff;':'')+'">'+_fcEsc(x)+'</div>'; }).join('')+'</div>';
  }
  function loc(){ return lab('Locale (location):')+sel(FC_LOCS, s.loc, 'pp_fcLoc(this.value)'); }

  if(c === 'General') h = '<div style="font-size:14px;color:#475569;">General format cells have no specific number format.</div>';
  else if(c === 'Text') h = '<div style="font-size:14px;color:#475569;">Text format cells are treated as text even when a number is in the cell. The cell is displayed exactly as entered.</div>';
  else if(c === 'Number') h = dec()+'<label style="display:flex;align-items:center;gap:6px;font-size:14px;margin-top:8px;"><input type="checkbox" onchange="pp_fcSet(\'thou\',this.checked)"'+(s.thou?' checked':'')+'> Use 1000 Separator (,)</label>'
                           + lab('Negative numbers:')+sel(FC_NEGS, s.neg, 'pp_fcSet(\'neg\',this.value)');
  else if(c === 'Currency') h = dec()+lab('Symbol:')+sel(FC_SYMS, s.sym, 'pp_fcSet(\'sym\',this.value)')+lab('Negative numbers:')+sel(FC_NEGS, s.neg, 'pp_fcSet(\'neg\',this.value)');
  else if(c === 'Accounting') h = dec()+lab('Symbol:')+sel(FC_SYMS, s.sym, 'pp_fcSet(\'sym\',this.value)');
  else if(c === 'Percentage' || c === 'Scientific') h = dec();
  else if(c === 'Date' || c === 'Time' || c === 'Special') h = typeList(_fcTypeList(c, s.loc)) + loc();
  else if(c === 'Fraction') h = typeList(FC_TYPES.Fraction);
  else if(c === 'Custom') h = lab('Type:')+'<input type="text" value="'+_fcEsc(s.custom)+'" oninput="pp_fcSet(\'custom\',this.value)" style="'+inp+'width:100%;">'
                            + '<div style="border:1px solid #94a3b8;background:#fff;min-height:50px;margin-top:6px;">'
                            + FC_TYPES.Custom.map(function(x,i){ return '<div onclick="pp_fcType('+i+')" style="padding:4px 10px;font-size:14px;cursor:pointer;">'+_fcEsc(x)+'</div>'; }).join('')+'</div>';
  document.getElementById('pp_fc_numbody').innerHTML = h;
  pp_fcSample();
}

function pp_fcSample(){
  var s = window._ppFc, c = s.cat, e = document.getElementById('pp_fc_sample'); if(!e) return;
  var d = Math.max(0, Math.min(30, parseInt(s.dec) || 0));
  function num(v, thou){ var t = v.toFixed(d); if(thou){ var p = t.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); t = p.join('.'); } return t; }
  var out = '';
  if(c === 'General') out = '1234.1';
  else if(c === 'Text') out = '1234.1';
  else if(c === 'Number') out = num(1234.1, s.thou);
  else if(c === 'Currency') out = s.sym + num(1234.1, true);
  else if(c === 'Accounting') out = s.sym + ' ' + num(1234.1, true);
  else if(c === 'Percentage') out = (12.341 * 10).toFixed(d) + '%';
  else if(c === 'Scientific') out = (1234.1).toExponential(d).toUpperCase().replace('E+', 'E+0');
  else out = s.type;
  e.textContent = out;
}

function checkFormatCellsPopup(){
  _hidePopupError('pp_err_fc');
  var a = window._ppAns || {}, s = window._ppFc, errors = [];
  function free(k){ return a.allowExtra === true || (a.allow && a.allow.indexOf(k) >= 0); }
  function eq(t, x, y){
    if(t === 'n'){ var p = parseFloat(x), q = parseFloat(y); return (isNaN(p) && isNaN(q)) || p === q; }
    if(t === 's') return _fcSame(x, y);
    return x === y;
  }
  function show(t, v){ return t === 'b' ? (v ? 'tick' : 'bỏ tick') : (v === '' ? '(để trống)' : String(v)); }

  /* [khóa Answer, giá trị học sinh, mặc định, tên hiển thị, kiểu, áp dụng cho thể loại?] */
  var ITEMS = [
    ['category', s.cat,    'General',            'Number / Category',   's', null],
    ['decimals', s.dec,    2,                    'Number / Decimal places','n', 'decimals'],
    ['thousands',s.thou,   false,                'Number / Use 1000 Separator','b','thousands'],
    ['negative', s.neg,    FC_NEGS[0],           'Number / Negative numbers','s','negative'],
    ['symbol',   s.sym,    FC_SYMS[0],           'Number / Symbol',     's', 'symbol'],
    ['type',     s.cat === 'Custom' ? s.custom : s.type, '', 'Number / Type', 's', 'type'],
    ['locale',   s.loc,    FC_LOCS[0],           'Number / Locale',     's', 'locale'],
    ['custom',   s.custom, '',                   'Number / Custom Type','s', 'custom'],
    ['horizontal',_fcV('pp_fc_h'),   'General',  'Alignment / Horizontal','s', null],
    ['vertical',  _fcV('pp_fc_v'),   'Bottom',   'Alignment / Vertical',  's', null],
    ['indent',    _fcV('pp_fc_ind'), 0,          'Alignment / Indent',    'n', null],
    ['degrees',   _fcV('pp_fc_deg'), 0,          'Alignment / Orientation (degrees)','n', null],
    ['wrap',      _fcC('pp_fc_wrap'),false,      'Alignment / Wrap text', 'b', null],
    ['shrink',    _fcC('pp_fc_shr'), false,      'Alignment / Shrink to fit','b', null],
    ['merge',     _fcC('pp_fc_mrg'), false,      'Alignment / Merge cells','b', null],
    ['direction', _fcV('pp_fc_dir'), 'Context',  'Alignment / Text direction','s', null],
    ['locked',    _fcC('pp_fc_lock'),true,       'Protection / Locked',   'b', null],
    ['hidden',    _fcC('pp_fc_hid'), false,      'Protection / Hidden',   'b', null]
  ];

  ITEMS.forEach(function(it){
    var key = it[0], got = it[1], def = it[2], name = it[3], t = it[4], app = it[5];
    if(a[key] !== undefined){
      var ok = eq(t, got, a[key]);
      if(ok && app && FC_APPLIES[app].indexOf(s.cat) < 0) ok = false;      /* mục khai báo nhưng thể loại hiện tại không có mục này */
      if(!ok) errors.push(name + ' → ' + show(t, a[key]));
      return;
    }
    if(free(key)) return;
    if(app && FC_APPLIES[app].indexOf(s.cat) < 0) return;                  /* mục không hiện thì bỏ qua */
    if(key === 'custom' && s.cat === 'Custom') return;                     /* Custom dùng chung khóa type */
    if(!eq(t, got, def)) errors.push(name + ' → giữ nguyên (' + show(t, def) + ')');
  });

  if(errors.length){ _showPopupError('pp_err_fc','❌ Chưa đúng! ' + errors.join(' | ')); return; }
  closeMosPopup(); checkCorrect();
}
/* ============================================================
   POPUP 'select-data' — Select Data Source (có Edit Series bên trong)
============================================================ */
(function(){
  var _oldSD = window.openMosPopup;
  window.openMosPopup = function(step){
    if(step && step.popupType === 'select-data'){ openSelectDataPopup(step); return; }
    return _oldSD.apply(this, arguments);
  };
})();

function _sdNorm(s){ return String(s).replace(/[\s$='"]/g,'').toLowerCase(); }
function _sdEsc(s){ return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function _sdAbs(sheet, rg){
  if(!rg) return '';
  var abs = String(rg).replace(/\$/g,'').replace(/([A-Z]+)(\d+)/g,'$$$1$$$2');
  var sp = /^[A-Za-z_]\w*$/.test(sheet) ? sheet : "'" + sheet + "'";
  return '=' + sp + '!' + abs;
}
function _sdToRange(v){ var i = String(v).indexOf('!'); return i < 0 ? null : String(v).slice(i + 1).replace(/\$/g,''); }
/* tên hiển thị thật của Series (ô tham chiếu thì lấy giá trị ô) */
function _sdEff(n){
  n = String(n).trim();
  var m = /^=\s*'?([^'!]+)'?!\$?([A-Za-z]+)\$?(\d+)$/.exec(n);
  if(m){ try{ var x = XLWB.getCell(m[1], m[2].toUpperCase() + m[3]); if(x) return String(x.value); }catch(e){} }
  var q = /^="(.*)"$/.exec(n); if(q) return q[1];
  return n;
}

function openSelectDataPopup(step){
  var box = _createPopupShell('Select Data Source');
  var a = step.popupAnswer || {};
  window._ppAns = a;

  var cfg = {}, names = [], sheet = a.sheet || '';
  var ob = XLWB.getObject(sheet, a.objName);
  if(ob){ cfg = ob.chart || {}; names = ob.series || []; } else console.warn('Không thấy biểu đồ', sheet, a.objName);

  var list = [];
  if(cfg.series){
    cfg.series.forEach(function(s, i){
      list.push({ name: names[i] !== undefined ? names[i] : (s.name || 'Series' + (i + 1)), vals:_sdAbs(cfg.sheet || sheet, s.values), orig:i });
    });
  } else names.forEach(function(n, i){ list.push({ name:n, vals:'', orig:i }); });

  window._ppSd = { sheet:sheet, cfg:cfg, list:list, init:JSON.parse(JSON.stringify(list)), sel:0, cats:_sdAbs(cfg.sheet || sheet, cfg.categories), changedStruct:false };

  var body = document.createElement('div');
  body.className = 'mos-popup-body';
  body.style.cssText = 'min-width:620px;max-width:96%;gap:8px;padding:12px 14px;position:relative;';
  body.innerHTML =
    '<div style="font-size:14px;">Chart data range: <span style="color:#64748b;">(vùng dữ liệu được chọn ở Bước 2)</span></div>'
   +'<div style="display:flex;gap:6px;"><button class="pp-btn" onclick="pp_sdSwitch()">Switch Row/Column</button></div>'
   +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">'
   +  '<div><div style="font-size:14px;font-weight:bold;margin-bottom:4px;">Legend Entries (Series)</div>'
   +    '<div style="display:flex;gap:4px;margin-bottom:4px;"><button class="pp-btn" onclick="pp_sdAdd()">Add</button><button class="pp-btn" onclick="pp_sdEdit()">Edit</button><button class="pp-btn" onclick="pp_sdRemove()">Remove</button></div>'
   +    '<div id="pp_sd_list" style="border:1px solid #94a3b8;background:#fff;min-height:120px;"></div></div>'
   +  '<div><div style="font-size:14px;font-weight:bold;margin-bottom:4px;">Horizontal (Category) Axis Labels</div>'
   +    '<div style="margin-bottom:4px;"><button class="pp-btn" onclick="_showPopupError(\'pp_err_sd\',\'ℹ️ Mục này không cần chỉnh ở câu hỏi này.\')">Edit</button></div>'
   +    '<div id="pp_sd_cats" style="border:1px solid #94a3b8;background:#fff;min-height:120px;padding:6px 8px;font-size:14px;color:#374151;"></div></div>'
   +'</div>'
   +'<div class="pp-error" id="pp_err_sd"></div>'
   +'<div class="pp-btn-row"><button class="pp-btn pp-btn-ok" onclick="checkSelectDataPopup()">OK</button>'
   +'<button class="pp-btn pp-btn-cancel" onclick="closeMosPopup()">Cancel</button></div>'
   +'<div id="pp_sd_dlg" style="display:none;position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.25);z-index:5;align-items:center;justify-content:center;"></div>';
  box.appendChild(body);
  box.closest('.mos-popup-overlay').style.alignItems = 'flex-start';
  box.closest('.mos-popup-overlay').style.overflowY  = 'auto';
  box.closest('.mos-popup-overlay').style.paddingTop = '10px';
  pp_sdRender();
}

function pp_sdRender(){
  var st = window._ppSd;
  document.getElementById('pp_sd_list').innerHTML = st.list.map(function(s, i){
    return '<div onclick="pp_sdPick('+i+')" style="padding:5px 10px;font-size:14px;cursor:pointer;'+(i === st.sel ? 'background:#2563eb;color:#fff;' : '')+'">☑ '+_sdEsc(_sdEff(s.name))+'</div>';
  }).join('');
  var cats = [];
  try{
    var m = /^=\s*'?([^'!]+)'?!\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)$/i.exec(st.cats);
    if(m){ var c = m[2].toUpperCase(), r1 = +m[3], r2 = +m[5]; for(var r = r1; r <= r2; r++){ var x = XLWB.getCell(m[1], c + r); cats.push(x ? x.value : ''); } }
  }catch(e){}
  document.getElementById('pp_sd_cats').innerHTML = cats.length ? cats.map(function(c){ return '<div>☑ '+_sdEsc(c)+'</div>'; }).join('') : '<span style="color:#94a3b8;">(không có)</span>';
}
function pp_sdPick(i){ window._ppSd.sel = i; pp_sdRender(); }
function pp_sdSwitch(){ _showPopupError('pp_err_sd','ℹ️ Switch Row/Column không cần dùng ở câu hỏi này.'); }
function pp_sdAdd(){
  var st = window._ppSd; st.list.push({ name:'', vals:'={1}', orig:null, isNew:true }); st.sel = st.list.length - 1; st.changedStruct = true;
  pp_sdRender(); pp_sdEdit();
}
function pp_sdRemove(){
  var st = window._ppSd; if(st.list.length <= 1){ _showPopupError('pp_err_sd','⚠️ Phải còn ít nhất một Series.'); return; }
  st.list.splice(st.sel, 1); st.sel = 0; st.changedStruct = true; pp_sdRender();
}

/* hộp thoại Edit Series nằm trong popup */
function pp_sdEdit(){
  _hidePopupError('pp_err_sd');
  var st = window._ppSd, s = st.list[st.sel]; if(!s) return;
  var inp = 'flex:1;min-width:0;padding:4px 8px;border:1px solid #94a3b8;border-radius:2px;font-size:14px;box-sizing:border-box;';
  function row(id, pid, val){
    return '<div style="display:flex;gap:6px;align-items:center;"><input type="text" id="'+id+'" value="'+_sdEsc(val)+'" oninput="pp_esPrev(\''+id+'\',\''+pid+'\')" style="'+inp+'">'
         + '<button class="pp-btn" title="Chọn trên lưới" onclick="pp_pickFull(\''+id+'\',\''+pid+'\')" style="padding:2px 10px;">⬆</button><span id="'+pid+'" style="font-size:13px;color:#64748b;min-width:60px;"></span></div>';
  }
  var d = document.getElementById('pp_sd_dlg');
  d.style.display = 'flex';
  d.innerHTML =
    '<div style="background:#fff;border:1px solid #94a3b8;box-shadow:0 4px 16px rgba(0,0,0,.4);padding:12px 14px;min-width:430px;">'
   +'<div style="font-size:14px;font-weight:bold;margin-bottom:8px;">Edit Series</div>'
   +'<div style="font-size:14px;margin-bottom:3px;">Series name:</div>'+row('pp_sd_en','pp_sd_np',s.name)
   +'<div style="font-size:14px;margin:8px 0 3px;">Series values:</div>'+row('pp_sd_ev','pp_sd_vp',s.vals)
   +'<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">'
   +'<button class="pp-btn pp-btn-ok" onclick="pp_sdEditOk()">OK</button><button class="pp-btn pp-btn-cancel" onclick="pp_sdEditCancel()">Cancel</button></div></div>';
  pp_esPrev('pp_sd_en','pp_sd_np'); pp_esPrev('pp_sd_ev','pp_sd_vp');
  setTimeout(function(){ var e = document.getElementById('pp_sd_en'); if(e){ e.focus(); e.select(); } }, 30);
}
function pp_sdEditOk(){
  var st = window._ppSd, s = st.list[st.sel];
  s.name = document.getElementById('pp_sd_en').value.trim();
  s.vals = document.getElementById('pp_sd_ev').value.trim();
  s.isNew = false;
  document.getElementById('pp_sd_dlg').style.display = 'none';
  pp_sdRender();
}
function pp_sdEditCancel(){
  var st = window._ppSd, s = st.list[st.sel];
  if(s && s.isNew){ st.list.splice(st.sel, 1); st.sel = 0; }
  document.getElementById('pp_sd_dlg').style.display = 'none';
  pp_sdRender();
}

function checkSelectDataPopup(){
  _hidePopupError('pp_err_sd');
  var a = window._ppAns || {}, st = window._ppSd, errors = [];
  var want = a.seriesNames, wv = a.seriesValues;

  if(want){
    if(st.list.length !== want.length) errors.push('Số Series → ' + want.length + ' (hiện có ' + st.list.length + ')');
    want.forEach(function(w, i){
      var s = st.list[i];
      if(!s || _sdNorm(_sdEff(s.name)) !== _sdNorm(w)) errors.push('Series ' + (i + 1) + ' (tên) → ' + w);
    });
  }
  st.list.forEach(function(s, i){
    var init = st.init[i];
    if(wv){ if(!wv[i] || _sdNorm(s.vals) !== _sdNorm(wv[i])) errors.push('Series ' + (i + 1) + ' (values) → ' + (wv[i] || '')); }
    else if(a.allowExtra !== true && init && _sdNorm(s.vals) !== _sdNorm(init.vals)) errors.push('Series ' + (i + 1) + ' (values) → giữ nguyên');
  });
  if(errors.length){ _showPopupError('pp_err_sd','❌ Chưa đúng! ' + errors.join(' | ')); return; }

  /* ghi kết quả vào biểu đồ trong lưới */
  try{
    var patch = { series: st.list.map(function(s){ return _sdEff(s.name); }) };
    var valsChanged = st.changedStruct || st.list.some(function(s, i){ return st.init[i] && _sdNorm(s.vals) !== _sdNorm(st.init[i].vals); });
    if(valsChanged && st.cfg && st.cfg.series){
      patch.chart = Object.assign({}, st.cfg, { series: st.list.map(function(s){
        var base = (s.orig !== null && st.cfg.series[s.orig]) ? st.cfg.series[s.orig] : {};
        var rg = _sdToRange(s.vals);
        return Object.assign({}, base, { values: rg || base.values });
      }) });
    }
    XLWB.setObject(st.sheet, a.objName, patch);
  }catch(e){ console.warn('setObject lỗi', e); }
  closeMosPopup(); checkCorrect();
}