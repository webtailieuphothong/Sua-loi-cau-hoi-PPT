/* ============================================================
   mos-excel-bridge.js — Cầu nối workbook (XLWB) với engine MOS V3
   NẠP SAU mos-excel-popups.js và mos-excel-workbook.js.
   Khai báo DỮ LIỆU và ĐÁP ÁN trong popupAnswer của bước (giống Word):
     popupAnswer:{
       sheets:[ {name:'Sales', tableData:[['Item','Qty'],['Pen',10]], startCell:'A1'}, {name:'Rates', ...} ],
                       // thay cả workbook — áp khi VÀO CÂU (khai ở bước đầu); ở bước sau cần reset:true
       cellPatch:[ {sheet:'Sales',cell:'B2',value:12} ],   // đổi vài ô (áp 1 lần khi bước hiển thị)
       fontSize:'16px',  formulaBar:{editableCells:['F2']},
       gridStep:true,                                       // người học nhập trong lưới, tự chấm khi nhập xong
       xlVerify:{sheet,cell,formula?,value?} | [..]         // đáp án đúng
     }
       xlSelect:{sheet:'Data',range:'C1:C13'}               // vùng người học PHẢI chọn trước khi bấm hotspot của bước này
   Ngoài ra vẫn dùng được ở cấp bước: xlApply:function(X){}, xlVerify, gridStep.
   Dự phòng: q.workbook, window.XL_DEFAULT_DATA (chỉ dùng khi KHÔNG khai báo sheets).
   ============================================================ */
(function(){
var lastProject=-1, loadedKey=null, applied={}, optKey='', patching=false, snapKey=null, snapState=null;
  function colN(t){ var n=0; for(var i=0;i<t.length;i++) n=n*26+t.charCodeAt(i)-64; return n; }
  function rectOf(r){ var m=/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(r); if(!m) return null; var c1=colN(m[1]),r1=+m[2],c2=m[3]?colN(m[3]):c1,r2=m[4]?+m[4]:r1; return {c1:Math.min(c1,c2),r1:Math.min(r1,r2),c2:Math.max(c1,c2),r2:Math.max(r1,r2)}; }
    function sameSet(a,b){ var f=function(x){ return String(x).split(',').map(function(s){return s.trim();}).sort().join(','); }; return f(a)===f(b); }
function insideOf(selR,area){ var a=rectOf(area); return !!a && String(selR).split(',').every(function(x){ var g=rectOf(x); return g&&g.c1>=a.c1&&g.c2<=a.c2&&g.r1>=a.r1&&g.r2<=a.r2; }); }
  function curQ(){ return (typeof PROJECTS!=='undefined' && PROJECTS[currentProject]) ? PROJECTS[currentProject][currentQuestion] : null; }
  function ans(step){ return (step && (step.popupAnswer||step.answer)) || {}; }
  function hostEl(){ return document.getElementById('xlHost'); }
  function vOf(step){ return step.xlVerify || ans(step).xlVerify || null; }
  /* số dòng mỗi trang trắng: câu (q.pageRows hoặc popupAnswer.pageRows ở bước đầu) > window.XL_PAGE_ROWS > 10 */
  function pageRows(q){ var a=ans(q&&q.steps&&q.steps[0]); return (q&&q.pageRows)||a.pageRows||window.XL_PAGE_ROWS||10; }
  function isGrid(step){ return !!(step.gridStep || ans(step).gridStep); }

  function dataFor(q){
    var a0 = ans(q.steps && q.steps[0]);
    if(a0.sheets) return XLWB.buildData(a0.sheets);
    if(q.workbook) return q.workbook;
    var list = PROJECTS[currentProject] || [];
    for(var i=0;i<list.length;i++){
      var s=list[i]; if(!s) continue;
      if(s.workbook) return s.workbook;
      var a = ans(s.steps && s.steps[0]); if(a.sheets) return XLWB.buildData(a.sheets);
    }
    return window.XL_DEFAULT_DATA || null;
  }
  function patch(list){
    patching = true;
    list.forEach(function(p){ XLWB.setCell(p.sheet, p.cell, p.value); });
    patching = false;
  }
  /* vào câu: reset nếu đổi project / câu khai báo sheets / resetWorkbook; ngược lại GIỮ dữ liệu */
  function enter(q){
    var el=hostEl(); if(!el || typeof XLWB==='undefined') return;
    var data = dataFor(q); var _pa=document.getElementById('pptArea'); if(!data){ (_pa||el).style.display='none'; return; }
    (_pa||el).style.display='';
    var newProject = (currentProject!==lastProject); if(newProject) applied={};
    var pre='p'+currentProject+'q'+currentQuestion+'s';
    Object.keys(applied).forEach(function(k){ if(k.indexOf(pre)===0) delete applied[k]; });
    var reset = newProject || q.resetWorkbook===true || !!ans(q.steps[0]).sheets;
    lastProject = currentProject; optKey='';
    XLWB.mount(el, data, { reset:reset, pageRows:pageRows(q), onChange:onXlChange });
    if(q.cellPatch) patch(q.cellPatch);
  }
  function onStep(){
    var q=curQ(), step=q && q.steps[currentStep]; if(!q||!step) return;
    var key=currentProject+'-'+currentQuestion;
    if(loadedKey!==key){ loadedKey=key; enter(q); }
    if(typeof XLWB==='undefined' || !hostEl()) return;
    var sk=key+'-'+currentStep;
    if(snapKey!==sk){ snapKey=sk; try{ snapState=XLWB.getState(); }catch(e){ snapState=null; } }
    var a=ans(step), k='p'+currentProject+'q'+currentQuestion+'s'+currentStep;
    if(currentStep>0 && a.sheets && a.reset===true && !applied[k+'r']){
      applied[k+'r']=true; optKey='';
      XLWB.mount(hostEl(), XLWB.buildData(a.sheets), { reset:true, pageRows:pageRows(q), onChange:onXlChange });
    }
    if(a.cellPatch && !applied[k]){ applied[k]=true; patch(a.cellPatch); }
    if(a.fillHandle && !applied[k+'h']){ applied[k+'h']=true; XLWB.setFillHandle(a.fillHandle.sheet, a.fillHandle.cell, a.fillHandle); }
    var fs=a.fontSize||q.fontSize||window.XL_FONT_SIZE||null, fb=a.formulaBar||q.formulaBar||null;
    var ok=JSON.stringify([fs,fb]);
    if(ok!==optKey){ optKey=ok; XLWB.setOptions({fontSize:fs, formulaBar:fb}); }
  }
  /* nói rõ ô nào chưa đạt: ô hiện đang là gì, cần kết quả/hàm gì (chỉ Training, sau khi đã đúng Bước 1) */
  function gridHint(c){ var sp=document.getElementById('stepPopup'), sx=sp&&sp.querySelector('span');
    if(!sx || typeof testMode==='undefined' || testMode || typeof step1Completed==='undefined' || !step1Completed || !c.cell) return;
    var cur=XLWB.getCell(c.sheet,c.cell), need=[];
    if(c.value!==undefined) need.push('kết quả cần: "'+c.value+'"');
    if(c.formulaHas) need.push('dùng hàm '+[].concat(c.formulaHas).join(' / '));
    if(c.formulaAny) need.push('phải là công thức (bắt đầu bằng =)');
    sx.textContent += ' — Ô '+c.cell+' hiện: "'+(cur?cur.value:'')+'"'+(need.length?' ('+need.join('; ')+')':''); }
  /* bước gridStep: nhập xong ô đích -> tự chấm */
  function onXlChange(info){
    if(patching) return;
    var q=curQ(), st=q && q.steps[currentStep];
    if(!st || !isGrid(st) || !vOf(st)) return;
    var checks=[].concat(vOf(st));
    if(!checks.some(function(c){ return c.sheet===info.sheet && c.cell===info.cell; })) return;
    var bad=checks.filter(function(c){ return !XLWB.verify(c); });
    if(!bad.length) window.checkCorrect(); else { checkWrong(); gridHint(bad[0]); }
  }

  var _lq = window.loadQuestion;
  window.loadQuestion = function(i){ loadedKey=null; snapKey=null; snapState=null; _lq(i); };
var _rq = window.renderQuestion;
	window.renderQuestion = function(){
  	try{ _rq(); }
  	catch(err){
    	console.error('renderQuestion lỗi:', err);
    	var sp=document.getElementById('stepPopup');
    	if(sp){ sp.style.display='block'; sp.style.background='#fef2f2'; sp.textContent='⚠ Lỗi mở bước: '+err.message; }
  	}
  	onStep();
};
  document.addEventListener('DOMContentLoaded', function(){
    var _cc = window.checkCorrect;
    window.checkCorrect = function(){
      var q=curQ(), step=q && q.steps[currentStep];
      if(step && typeof step1Completed!=='undefined' && !step1Completed && !(typeof debugMode!=='undefined' && debugMode)){
        try{ if(snapState && typeof XLWB!=='undefined') XLWB.setState(snapState); }catch(e){ console.warn('reset lỗi',e); }
        Object.keys(applied).forEach(function(k){ if(k.indexOf('p'+currentProject+'q'+currentQuestion+'s'+currentStep)===0) delete applied[k]; });
        optKey='';
        _cc();
        setTimeout(renderQuestion,0);
        return;
      }
      /* xlSelect: {sheet:'Data', range:'C1:C13'} (range có thể là mảng các vùng chấp nhận) — kiểm tra VÙNG NGƯỜI HỌC ĐÃ CHỌN trước khi cho qua bước */
      var xs = step && ans(step).xlSelect;
      if(xs && typeof XLWB!=='undefined'){
        var g = XLWB.getSelection();
        var ok = (!xs.sheet || g.sheet===xs.sheet)
              && (xs.range===undefined || [].concat(xs.range).indexOf(g.range)!==-1)
              && (xs.rangeSet===undefined || [].concat(xs.rangeSet).some(function(w){ return sameSet(w,g.range); }))
              && (xs.inside===undefined || insideOf(g.range, xs.inside))
              && (xs.obj===undefined || g.obj===xs.obj)
              && (xs.colHeader===undefined || (g.tmode!=='row' && g.tcol===xs.colHeader))
              && (xs.rowText===undefined || (g.tmode!=='col' && !!g.trow && g.trow.indexOf(xs.rowText)>=0));
        if(!ok){
          if(typeof checkWrong==='function') checkWrong();
          var sp=document.getElementById('stepPopup'), sx=sp&&sp.querySelector('span');
          if(sx && typeof step1Completed!=='undefined' && step1Completed){
            var want=[];
            if(xs.range!==undefined)  want.push([].concat(xs.range).join(' hoặc '));
            if(xs.rangeSet!==undefined) want.push([].concat(xs.rangeSet).join(' hoặc '));
            if(xs.inside!==undefined) want.push('một ô bất kỳ trong '+xs.inside);
            if(xs.obj!==undefined)    want.push('đối tượng '+xs.obj);
            if(xs.colHeader!==undefined) want.push('cột "'+xs.colHeader+'"');
            if(xs.rowText!==undefined)   want.push('dòng "'+xs.rowText+'"');
            sx.textContent += ' — Chưa chọn đúng vùng dữ liệu' + ((typeof testMode!=='undefined' && testMode) ? '' : ' (chọn đúng: '+(xs.sheet||g.sheet)+(want.length?' → '+want.join('; '):'')+')');
          }
          return;
        }
      }

if(step && typeof XLWB!=='undefined' && (step.xlApply || vOf(step))){
        var key='p'+currentProject+'q'+currentQuestion+'s'+currentStep+'a', applyErr='';
        if(step.xlApply && !applied[key]){ applied[key]=true; try{ step.xlApply(XLWB); }catch(e){ applyErr='xlApply lỗi: '+e.message; console.warn(applyErr,e); } }
        var checks=[].concat(vOf(step)||[]);
        for(var i=0;i<checks.length;i++){
          if(!XLWB.verify(checks[i])){
            if(typeof checkWrong==='function') checkWrong();
            var spd=document.getElementById('stepPopup'), sxd=spd&&spd.querySelector('span');
            if(sxd && !(typeof testMode!=='undefined' && testMode)) sxd.textContent+=' — [Kiểm tra] '+(applyErr||JSON.stringify(checks[i]));
            if(step.popupType && typeof renderQuestion==='function') setTimeout(renderQuestion,0);
            return;
          }
        }
}
      _cc();
    };
  });
})();