"""Mesma paginação no HTML aberto pelo usuário e na exportação do PDF."""
PAGINATE=r'''() => {
 let count=0;
 for(let i=0;i<document.querySelectorAll('.page').length;i++){
  const sheet=document.querySelectorAll('.page')[i];if(sheet.classList.contains('capa'))continue;
  const content=sheet.querySelector('.content');if(!content)continue;
  const area=parseFloat(getComputedStyle(sheet).getPropertyValue('--area-segura-rodape'))||144;
  const limit=Math.min(sheet.getBoundingClientRect().bottom-area,sheet.querySelector('.page-no').getBoundingClientRect().top-32);
  const overflow=[];
  while(content.lastElementChild&&content.lastElementChild.getBoundingClientRect().bottom>limit&&content.children.length>1){overflow.unshift(content.lastElementChild);content.lastElementChild.remove()}
  if(overflow.length){
   const next=sheet.cloneNode(true);next.classList.add('continua');next.dataset.id=sheet.dataset.id+'-continua-'+(++count);
   next.querySelector('.content').replaceChildren(...overflow);
   const kicker=next.querySelector('.topo>.kicker');if(!kicker.textContent.includes('Continuação'))kicker.textContent+=' • Continuação';sheet.after(next);
  }
  if(count>100)throw Error('Não foi possível acomodar os blocos nas páginas.');
 }
 const pages=[...document.querySelectorAll('.page')];pages.forEach((p,i)=>{const n=p.querySelector('.contador');if(n)n.textContent=(i+1)+' / '+pages.length});return pages.length;
}'''
AUDIT=r'''() => {
 const errors=[];const pages=[...document.querySelectorAll('.page')];let minimumFooterGap=Infinity;
 if(!document.fonts.check('16px Nunito')||!document.fonts.check('16px "Baloo 2"'))errors.push('Fontes canônicas não carregaram');
 for(const p of pages){
  const box=p.getBoundingClientRect(),content=p.querySelector('.content');if(!content)continue;
  const footer=p.querySelector('.page-no').getBoundingClientRect();
  const area=parseFloat(getComputedStyle(p).getPropertyValue('--area-segura-rodape'))||144;
  const limit=Math.min(box.bottom-area,footer.top-28);
  for(const e of content.querySelectorAll('*')){
   const clipped=e.closest('.cena-didatica');if(clipped&&e!==clipped)continue;
   const b=e.getBoundingClientRect();if(b.width===0&&b.height===0)continue;
   minimumFooterGap=Math.min(minimumFooterGap,footer.top-b.bottom);
   if(b.bottom>limit+1||b.right>box.right+1||b.left<box.left-1)errors.push(p.dataset.id+': '+e.tagName+' excede área útil');
  }
 }
 return {pages:pages.length,footerSafeAreaMm:38,minimumFooterGapPx:Math.round(minimumFooterGap),errors:[...new Set(errors)]};
}'''
CLIENT_SCRIPT=r'''<script>
window.bookReady=false;
window.paginateBook=__PAGINATE__;
window.auditBook=__AUDIT__;
window.bookReadyPromise=(async()=>{
 try{
  await document.fonts.ready;
  await Promise.all([...document.images].map(i=>i.decode()));
  await Promise.all([...document.querySelectorAll('svg image')].map(e=>{const image=new Image();image.src=new URL(e.getAttribute('href'),document.baseURI).href;return image.decode()}));
  window.paginateBook();window.bookAudit=window.auditBook();
  if(window.bookAudit.errors.length)throw Error(window.bookAudit.errors.join('; '));
  window.bookReady=true;document.documentElement.dataset.bookReady='true';
 }catch(error){window.bookError=String(error);console.error(error)}
})();
</script>'''.replace('__PAGINATE__',PAGINATE).replace('__AUDIT__',AUDIT)
