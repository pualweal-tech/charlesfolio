(() => {
'use strict';
const data=window.PORTFOLIO;
const list=document.getElementById('projects-list');
if(!data?.projects||!list)return;
const projects=data.projects;
const home=document.getElementById('home-view');
const detail=document.getElementById('detail-view');
const detailContent=document.getElementById('detail-content');
const page=document.getElementById('page-content');
const nav=document.getElementById('site-nav');
const menu=document.getElementById('menu-toggle');
const status=document.getElementById('route-status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function el(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!=null)node.textContent=text;
 return node;
}
function description(project){return Array.isArray(project.description)?project.description.join('\n'):project.description||'';}
function meta(project){
 const dl=el('dl','project-meta');
 [['职责 / ROLE',project.role],['周期 / DURATION',project.duration],['类型 / TYPE',project.type]].forEach(([label,value])=>{
  const group=el('div');group.append(el('dt','',label),el('dd','',value||''));dl.append(group);
 });
 return dl;
}
function projectHeading(project) {
 const heading = el('h3', 'project-title');
 if (!project.titleLines) {
  heading.textContent = project.title;
  return heading;
 }
 const [firstLine, secondLine] = project.titleLines;
 heading.append(firstLine, el('br', 'design-title-break'), secondLine);
 return heading;
}

function afterEntranceAnimations(elements) {
 const animations = [...elements].flatMap(element => element.getAnimations?.() ?? []);
 const entrances = animations.filter(animation => animation.animationName === 'lift-in');
 return Promise.allSettled(entrances.map(animation => animation.finished));
}

function setupScrollReveals() {
 if (!('IntersectionObserver' in window) || reduced.matches) return;

 const about = document.getElementById('about');
 const projects = document.getElementById('projects-title');
 const threshold = .08;
 let aboutPlaying = false;
 let projectsInView = false;

 function revealProjectsWhenReady() {
  if (!projectsInView || aboutPlaying) return;
  projects.classList.replace('is-waiting', 'is-revealed');
  observer.unobserve(projects);
 }

 const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
   const visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
   if (entry.target === projects) {
    projectsInView = visible;
   } else if (visible) {
    aboutPlaying = true;
    about.classList.replace('is-waiting', 'is-revealed');
    observer.unobserve(about);
    afterEntranceAnimations(about.querySelectorAll('#about-title, .about-copy p')).then(() => {
     aboutPlaying = false;
     revealProjectsWhenReady();
    });
   }
  }
  revealProjectsWhenReady();
 }, { rootMargin: '-72px 0px -8% 0px', threshold });

 const intro = document.querySelectorAll('.play-home-intro :is(.hero-line, .hero-action, #home-logo, #site-nav a)');
 const sections = [about, projects];
 sections.forEach(section => section.classList.add('is-waiting'));
 afterEntranceAnimations(intro).then(() => {
  sections.forEach(section => observer.observe(section));
 });
}

function image(project,cls,eager=false){
 const img=el('img',cls);
 img.src=project.image;
 img.alt=project.title+'作品展示';
 img.loading=eager?'eager':'lazy';
 img.decoding='async';
 img.addEventListener('error',()=>{img.hidden=true;img.parentElement?.append(el('span','image-error','图片暂时无法显示'));},{once:true});
 return img;
}
function projectUrl(project){
 const url=new URL(location.href);
 url.searchParams.set('project',project.id);url.hash='';
 return url.pathname+url.search;
}
function homeUrl(hash=''){
 const url=new URL(location.href);
 url.searchParams.delete('project');url.hash=hash;
 return url.pathname+url.search+url.hash;
}
function closeMenu(){
 menu?.setAttribute('aria-expanded','false');
 menu?.setAttribute('aria-label','打开导航菜单');
 nav?.classList.remove('is-open');
}
const fragment=document.createDocumentFragment();
projects.forEach(project=>{
 const article=el('article','project project--'+project.id);
 article.id='project-'+project.id;
 const link=el('a','project-link');
 link.href = project.externalUrl ?? projectUrl(project);
 link.target = '_blank';
 link.rel = 'noopener';
 link.setAttribute('aria-label','查看'+project.title+'（新标签页）');
 const info = el('div', 'project-info');
 info.append(projectHeading(project), el('p', 'project-copy', description(project)), meta(project));
 const cover=el('div','project-cover'+(project.missing?' project-cover--missing':''));
 const clip=el('div','cover-clip');
 if(project.image)clip.append(image(project,'cover-image'+(project.crop?' cover-image--'+project.crop:'')));
 else clip.append(el('span','sr-only','封面待补充'));
 cover.append(clip);link.append(info,cover);article.append(link);fragment.append(article);
});
list.replaceChildren(fragment);
const currentId=new URL(location.href).searchParams.get('project');
const current=projects.find(project=>project.id===currentId);
if(current&&home&&detail&&detailContent){
 home.hidden=true;detail.hidden=false;detailContent.replaceChildren();
 const header=el('div','detail-header');
 header.append(el('h1','',current.title),el('p','detail-description',description(current)),meta(current));
 detailContent.append(header);
 if(current.image)detailContent.append(image(current,'detail-image',true));
 else detailContent.append(el('div','detail-placeholder','项目视觉素材待补充'));
 const next=projects[(projects.indexOf(current)+1)%projects.length];
 const nextLink=el('a','detail-next');nextLink.href=projectUrl(next);
 nextLink.append(el('small','','下一个项目 / NEXT PROJECT'),el('span','',next.title));
 detailContent.append(nextLink);
 document.title=current.title+' — Charles';
 if(status)status.textContent=current.title;
 nav?.querySelectorAll('a[href^="#"]').forEach(link=>{link.href=homeUrl(link.getAttribute('href'));});
}else{
 if(home)home.hidden=false;if(detail)detail.hidden=true;
}
document.getElementById('back-to-projects')?.addEventListener('click',()=>{location.assign(homeUrl('#projects'));});
document.getElementById('home-logo')?.setAttribute('href',homeUrl());
menu?.addEventListener('click',()=>{
 const open=menu.getAttribute('aria-expanded')!=='true';
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'关闭导航菜单':'打开导航菜单');
 nav?.classList.toggle('is-open',open);
});
nav?.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('keydown', event => {
 if (event.key !== 'Escape' || menu?.getAttribute('aria-expanded') !== 'true') return;
 closeMenu();
 menu.focus();
});
document.addEventListener('click',event=>{
 if(menu?.getAttribute('aria-expanded')==='true'&&!nav?.contains(event.target)&&!menu.contains(event.target))closeMenu();
});
matchMedia('(min-width: 481px)').addEventListener('change',closeMenu);
if(current&&!reduced.matches&&page){
 page.classList.add('route-enter');setTimeout(()=>page.classList.remove('route-enter'),700);
}
if(!current){
 setupScrollReveals();
 let queued=false;
 function updateActiveSection(){
  queued=false;
  const marker=scrollY+(document.querySelector('.site-header')?.getBoundingClientRect().height||80)+64;
  let active='projects';
  for(const id of ['about','projects','contact']){
   const section=document.getElementById(id);
   if(section&&section.offsetTop<=marker)active=id;
  }
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)active='contact';
  nav?.querySelectorAll('a').forEach(link=>{
   if(link.getAttribute('href')==='#'+active)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  });
 }
 addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(updateActiveSection);}},{passive:true});
 addEventListener('resize',updateActiveSection);
 addEventListener('pageshow',updateActiveSection);
 updateActiveSection();
}
})();