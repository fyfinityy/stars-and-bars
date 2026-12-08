'use strict';
// Mathematical engine. BigInt keeps every count exact, even beyond Number.MAX_SAFE_INTEGER.
function choose(n, r) {
  if (n < 0 || r < 0 || r > n) return 0n;
  r = Math.min(r, n - r);
  let result = 1n;
  for (let i = 1; i <= r; i++) result = result * BigInt(n - r + i) / BigInt(i);
  return result;
}
function countAllocations(n, k, min, max = null) {
  const s = n - k * min;
  if (s < 0 || (max !== null && (max < min || n > k * max))) return 0n;
  if (max === null) return choose(s + k - 1, k - 1);
  const width = max - min + 1;
  let total = 0n;
  // Inclusion-exclusion: subtract allocations violating the upper bound,
  // add back intersections of two violations, and continue alternating.
  for (let j = 0; j <= Math.min(k, Math.floor(s / width)); j++) {
    const term = choose(k, j) * choose(s - j * width + k - 1, k - 1);
    total += j % 2 ? -term : term;
  }
  return total;
}
// Count suffixes via dynamic programming, independently of the formula above.
// dp[g][s] = number of ways to put s items into g groups with these limits.
function makeSuffixTable(n, k, min, max = null) {
  const upper = max === null ? n : Math.min(max, n);
  const dp = Array.from({length:k+1}, () => Array(n+1).fill(0n));
  dp[0][0] = 1n;
  for (let g = 1; g <= k; g++) {
    let window = 0n;
    for (let s = 0; s <= n; s++) {
      if (s - min >= 0) window += dp[g-1][s-min];
      if (s - upper - 1 >= 0) window -= dp[g-1][s-upper-1];
      dp[g][s] = min > upper ? 0n : window;
    }
  }
  return dp;
}
// Find the allocation at a zero-based lexicographic rank without enumerating
// every preceding allocation. Each possible first value owns a block of ranks.
function allocationAt(rank, n, k, min, max, dp) {
  if (rank < 0n || rank >= dp[k][n]) throw new RangeError('Allocation rank out of range');
  const result = [];
  let remaining = n;
  for (let g = k; g > 0; g--) {
    const upper = Math.min(remaining, max === null ? remaining : max);
    for (let v = min; v <= upper; v++) {
      const block = dp[g-1][remaining-v];
      if (rank >= block) { rank -= block; }
      else { result.push(v); remaining -= v; break; }
    }
  }
  return result;
}
if (typeof module !== 'undefined') module.exports = {choose, countAllocations, makeSuffixTable, allocationAt};

if (typeof document !== 'undefined') {
const $ = id => document.getElementById(id);
const scenarios = {
  study:{unit:'hours', groups:'Classes', singular:'Class'},
  budget:{unit:'budget units', groups:'Funds', singular:'Fund'},
  tasks:{unit:'task units', groups:'Days', singular:'Day'},
  generic:{unit:'items', groups:'Groups', singular:'Group'}
};
const PAGE = 12n;
let state = null, rank = 0n, page = 0n;
const customNames = new Map();
const fmt = v => v.toLocaleString('en-US');
function el(tag, text, cls) {const node = document.createElement(tag); if(text !== undefined) node.textContent=text; if(cls) node.className=cls; return node;}
function updateNameFields(){
  const k=Number($('groups').value), s=scenarios[$('scenario').value];
  if(!Number.isInteger(k)||k<1||k>20) return;
  const fields=[];
  for(let i=0;i<k;i++){
    const wrap=el('div'), label=el('label',`${s.singular} ${i+1}`), input=el('input');
    input.id=`category-name-${i}`; label.htmlFor=input.id; input.type='text'; input.maxLength=60;
    input.placeholder=`${s.singular} ${i+1}`; input.value=customNames.get(i)||'';
    input.addEventListener('input',()=>customNames.set(i,input.value));
    wrap.append(label,input); fields.push(wrap);
  }
  $('name-fields').replaceChildren(...fields);
}
function categoryNames(k,s){return Array.from({length:k},(_,i)=>(customNames.get(i)||'').trim()||`${s.singular} ${i+1}`);}
function csvName(value){
  // Protect spreadsheet users against formula execution and escape CSV quotes.
  const safe=/^[=+@\-\t\r\n]/.test(value)?"'"+value:value;
  return '"'+safe.replace(/"/g,'""')+'"';
}
function updateLabels(){const s=scenarios[$('scenario').value]; $('items-label').textContent='Total '+s.unit; $('groups-label').textContent=s.groups; updateNameFields();}
function calculate(){
  const n=Number($('items').value), k=Number($('groups').value), min=Number($('minimum').value);
  const max=$('maximum').value === '' ? null : Number($('maximum').value);
  $('error').hidden=true;
  if(max!==null && max<min){$('error').textContent='Maximum must be at least the minimum. Previous results are unchanged.'; $('error').hidden=false; return;}
  const total=countAllocations(n,k,min,max), dp=makeSuffixTable(n,k,min,max);
  if(total!==dp[k][n]){ $('error').textContent='Calculation check failed. Please report this input combination.'; $('error').hidden=false; return; }
  const s=scenarios[$('scenario').value];
  state={n,k,min,max,total,dp,s,names:categoryNames(k,s)}; rank=0n;page=0n;
  renderResult(); renderMath(); renderVisual(); renderPage();
}
function renderResult(){
  const {n,k,min,max,total,s}=state;
  $('count').textContent=fmt(total);
  $('result-caption').textContent=total===0n?'No distribution satisfies all of these constraints.':`Distinct ways to allocate ${n} ${s.unit} across ${k} ${s.groups.toLowerCase()}.`;
  $('summary').replaceChildren(...[`${n} identical units`,`${k} distinct groups`,`Minimum: ${min}`,`Maximum: ${max===null?'none':max}`].map(x=>el('span',x)));
}
function step(title, description, formula){const d=el('div',undefined,'step');d.append(el('strong',title),el('p',description),el('div',formula,'formula'));return d;}
function renderMath(){
  const {n,k,min,max,total}=state, s=n-k*min;
  const parts=[step('1. Translate the problem',`Let x₁ through x${k===1?'₁': 'ₖ'} represent the amounts in the labeled groups. Their sum must equal the total.`, k===1?`x₁ = ${n}`:`x₁ + … + xₖ = ${n}; k = ${k}`),step('2. Reserve the minimum',`Give each group ${min} units first. Let yᵢ = xᵢ − ${min}. The remaining units are distributed with yᵢ ≥ 0.`,`${n} − ${k} × ${min} = ${s}`)];
  if(s<0) parts.push(step('3. Check feasibility','The minimum requires more units than are available.','0 allocations'));
  else if(max!==null && n>k*max) parts.push(step('3. Check feasibility','Even filling every group to its maximum cannot use all the units. ',`${n} > ${k} × ${max}; count = 0`));
  else if(max===null) parts.push(step('3. Choose the bar positions',`Arrange ${s} remaining stars and ${k-1} bars. Choosing the bar positions uniquely determines the distribution.`,`C(${s+k-1}, ${k-1}) = ${fmt(total)}`));
  else {
    const u=max-min, w=u+1;
    parts.push(step('3. Enforce the upper bound',`Each yᵢ must be at most ${u}. A violation uses at least ${w} units in that group. Inclusion-exclusion removes violations without double-counting.`,`Σⱼ (−1)ʲ C(${k}, j) C(${s+k-1} − ${w}j, ${k-1})`));
    const terms=[];
    for(let j=0;j<=Math.min(k,Math.floor(s/w));j++){const t=choose(k,j)*choose(s-j*w+k-1,k-1);terms.push(`${j===0?'':j%2?'− ':'+ '}${fmt(t)}`);}
    parts.push(step('4. Evaluate the count',`Sum j from 0 to min(${k}, ⌊${s}/${w}⌋). C(a,b) is zero when a < b or b < 0.`,`${terms.join(' ')} = ${fmt(total)}`));
  }
  const extra=step('Why this matters','Without the formula, we would have to enumerate and check all possible assignments. The count is computed exactly, and the browser only generates the allocations you view.','C(a,b) = a! / (b!(a−b)!)');
  parts.push(extra); $('math-steps').replaceChildren(...parts);
}
function currentAllocation(r){const {n,k,min,max,dp}=state; return allocationAt(r,n,k,min,max,dp);}
function renderVisual(){
  const {n,total,names}=state, valid=total>0n;
  $('visual-body').hidden=!valid; $('no-visual').hidden=valid;
  $('previous').disabled=!valid||rank===0n; $('next').disabled=!valid||rank+1n>=total;
  $('selection').textContent=valid?`Allocation ${fmt(rank+1n)} of ${fmt(total)} · original units (including any minimum)`:'No allocation available';
  if(!valid){$('stars').replaceChildren();$('distribution').replaceChildren();return;}
  const allocation=currentAllocation(rank); const symbols=[];
  allocation.forEach((v,i)=>{if(i)symbols.push(el('span',undefined,'separator'));for(let j=0;j<v;j++){const star=el('span','★','star');star.title=names[i];symbols.push(star);}});
  if(!symbols.length)symbols.push(el('span','Empty allocation (zero items)','muted'));
  $('stars').replaceChildren(...symbols); $('stars').setAttribute('aria-label',`Stars and bars representation: ${allocation.map((v,i)=>`${names[i]}: ${v}`).join(', ')}`);
  $('distribution').replaceChildren(...allocation.map((v,i)=>{const row=el('div',undefined,'dist-row'),track=el('div',undefined,'track'),fill=el('div',undefined,'fill');fill.style.width=`${n===0?0:v/n*100}%`;track.append(fill);row.append(el('span',names[i],'dist-name'),track,el('span',v,'dist-value'));return row;}));
}
function renderPage(){
  const {total,k,names}=state, start=page*PAGE, end=start+PAGE<total?start+PAGE:total;
  const header=el('tr');['#',...names,'Visualize'].forEach(label=>{const th=el('th',label);th.scope='col';header.append(th);});$('thead').replaceChildren(header);
  const rows=[];
  for(let r=start;r<end;r++) {const tr=el('tr'); if(r===rank)tr.className='selected';tr.append(el('td',fmt(r+1n)));currentAllocation(r).forEach(v=>tr.append(el('td',v)));const td=el('td'),b=el('button','View','view');b.type='button';b.setAttribute('aria-label',`Visualize allocation ${fmt(r+1n)}`);b.addEventListener('click',()=>{rank=r;renderVisual();renderPage();document.querySelector('.visual').scrollIntoView({block:'nearest'});});td.append(b);tr.append(td);rows.push(tr);}
  if(total===0n){const tr=el('tr'),td=el('td','No valid allocations.');td.colSpan=k+2;tr.append(td);rows.push(tr);}
  $('tbody').replaceChildren(...rows);
  $('browse-note').textContent='Browse the allocations in lexicographic order (smallest first). Each row is unique. Only the current page is generated, so large result sets remain responsive.';
  $('page-label').textContent=total?`${fmt(start+1n)}–${fmt(end)} of ${fmt(total)}`:'0 allocations';
  $('page-prev').disabled=page===0n;$('page-next').disabled=end>=total;$('csv').disabled=total===0n;
}
function moveRank(delta){const candidate=rank+delta;if(candidate<0n||candidate>=state.total)return;rank=candidate;page=rank/PAGE;renderVisual();renderPage();}
$('config').addEventListener('submit',e=>{e.preventDefault();calculate();});
$('groups').addEventListener('input',updateNameFields);
$('scenario').addEventListener('change',()=>{updateLabels(); if($('config').checkValidity())calculate();});
$('reset-example').addEventListener('click',()=>{$('config').reset();customNames.clear();$('category-names').open=false;updateLabels();calculate();});
$('previous').addEventListener('click',()=>moveRank(-1n));$('next').addEventListener('click',()=>moveRank(1n));
$('page-prev').addEventListener('click',()=>{if(page>0n){page--;renderPage();}});$('page-next').addEventListener('click',()=>{if((page+1n)*PAGE<state.total){page++;renderPage();}});
$('csv').addEventListener('click',()=>{const {total,names}=state;let lines=[['Allocation',...names.map(csvName)].join(',')];for(let r=page*PAGE;r<(page+1n)*PAGE&&r<total;r++)lines.push([String(r+1n),...currentAllocation(r)].join(','));const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download='allocations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
updateLabels();calculate();
}
