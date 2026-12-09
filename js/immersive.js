const side=document.querySelector('.side');
const hud=document.querySelector('.side-top');
document.querySelector('#world').append(hud);
document.body.classList.add('panel-open');
document.querySelector('#panel-close').addEventListener('click',()=>document.querySelector('[data-action="observe"]').click());
const full=document.createElement('button');full.className='iconbtn';full.textContent='⛶';full.title='전체 화면';full.setAttribute('aria-label','전체 화면 전환');full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.title='이 브라우저에서는 전체 화면을 지원하지 않아요';}};document.querySelector('.stats').append(full);