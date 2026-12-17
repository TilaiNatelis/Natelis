/* Navélie — ouverture animée des blocs dépliables (<details>) sur tout le site.
   Le bloc s'ouvre et se referme en glissant ; le contenu apparaît en fondu.
   Un groupe (data-acc-group) n'autorise qu'un bloc ouvert à la fois.
   Les menus de navigation et les champs du compte gardent leur comportement. */
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.22,.7,.2,1)';

  function skip(d){
    return d.hasAttribute('data-no-anim') || d.closest('.nat-mnav, .nat-nav, .nat-mega, .nat-soon__staff');
  }

  function setOpen(d, open){
    var anim = !reduce && typeof d.animate === 'function';
    if(d._natAnim){ d._natAnim.cancel(); d._natAnim = null; }
    if(!anim){ d.open = open; return; }
    var from = d.offsetHeight, to;
    if(open){ d.open = true; to = d.offsetHeight; }
    else { d.open = false; to = d.offsetHeight; d.open = true; }
    if(from === to){ d.open = open; return; }
    d.style.overflow = 'hidden';
    d.classList.toggle('is-closing', !open);
    var a = d.animate({ height: [from + 'px', to + 'px'] }, { duration: open ? 360 : 280, easing: EASE });
    d._natAnim = a;
    a.onfinish = function(){
      d._natAnim = null; d.style.overflow = ''; d.classList.remove('is-closing');
      if(!open) d.open = false;
    };
    a.oncancel = function(){ d.style.overflow = ''; d.classList.remove('is-closing'); };
  }

  document.addEventListener('click', function(e){
    var s = e.target.closest('summary');
    if(!s) return;
    var inner = e.target.closest('a, button, input, label');
    if(inner && inner !== s && s.contains(inner)) return;
    var d = s.parentElement;
    if(!d || d.tagName !== 'DETAILS' || skip(d)) return;
    e.preventDefault();
    var opening = !d.open || d.classList.contains('is-closing');
    var group = d.getAttribute('data-acc-group');
    if(opening && group){
      document.querySelectorAll('details[data-acc-group="' + group + '"][open]').forEach(function(o){
        if(o !== d && !o.classList.contains('is-closing')) setOpen(o, false);
      });
    }
    setOpen(d, opening);
  });

  // Ouverture par programme (ex. « Écrire un avis ») : on expose l'aide.
  window.natSetDetails = setOpen;
})();
