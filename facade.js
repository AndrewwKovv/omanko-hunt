import { angleRay, cameraFrame, orderedQuad, paperMatrix } from './projection.js';

const startCoordinates = [55.763655, 37.635887];
const streetStart = [301.2, 10];
const squareStart = { bearing: -151, pitch: 1.5, horizontal: 77 };

const {live,square,note,viewport,reset,photo,status:info}=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,e]));
let streetPlayer,squareViewer,width,height;
const key = '';
function rectangleAt(bearing, pitch, halfWidth, halfHeight) {
  return [
    angleRay(bearing - halfWidth, pitch + halfHeight),
    angleRay(bearing + halfWidth, pitch + halfHeight),
    angleRay(bearing + halfWidth, pitch - halfHeight),
    angleRay(bearing - halfWidth, pitch - halfHeight)
  ];
}

function verticalSpan(horizontal) {
  return 360 / Math.PI * Math.atan(Math.tan(horizontal * Math.PI / 360) * height / width);
}

function activeCamera() {
  if (streetPlayer) {
    const [bearing, pitch] = streetPlayer.getDirection();
    const [horizontal, vertical] = streetPlayer.getSpan();
    const scene = streetPlayer.getPanorama();
    const position = scene.getPosition().map(value => value.toFixed(7)).join(',');
    return { bearing, pitch, horizontal, vertical, scene: `${scene.getName()}|${position}` };
  }

  const horizontal = squareViewer.getHfov();
  return { bearing: squareViewer.getYaw(), pitch: squareViewer.getPitch(), horizontal, vertical: verticalSpan(horizontal), scene: 'square' };
}

function timed(operation) {
  let timer;
  const deadline = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('API did not respond')), 20000);
  });
  return Promise.race([operation, deadline]).finally(() => clearTimeout(timer));
}

async function loadYandex(key) {
  const url = new URL('https://api-maps.yandex.ru/2.1/');
  url.search = new URLSearchParams({ lang: 'ru_RU', apikey: key });
  const script = document.createElement('script');
  script.src = url;
  script.referrerPolicy = 'strict-origin-when-cross-origin';

  try {
    return await timed(new Promise((resolve, reject) => {
      script.onerror = reject;
      script.onload = () => {
        const api = window.ymaps;
        if (api?.ready) api.ready(() => resolve(api), reject);
        else reject(new Error('API did not initialize'));
      };
      document.head.append(script);
    }));
  } catch (error) {
    script.remove();
    throw error;
  }
}

function project(scene,rays){
  let last='';
  function draw(){
    const camera=activeCamera();
    width=viewport.clientWidth; height=viewport.clientHeight;
    const stamp=JSON.stringify([camera,width,height]);
    if(stamp!==last && width && height){
      last=stamp;
      const points=rays.map(cameraFrame(camera,width,height).project);
      const matrix=camera.scene===scene && points.every(Boolean) && orderedQuad(points) && paperMatrix(points,180,110);
      note.hidden=!matrix;
      if(matrix) note.style.transform='matrix3d('+matrix.join(',')+')';
    }
    requestAnimationFrame(draw);
  }
  width=viewport.clientWidth; height=viewport.clientHeight;
  draw();
  reset.hidden=false;
}
function still(){
  square.hidden=live.hidden=note.hidden=reset.hidden=true;
  photo.hidden=false;
  info.textContent='Панорама недоступна. Найдите Ö на фото и нажмите на записку.';
  photo.querySelector('button').onclick=e=>e.currentTarget.textContent='Ö / ЛИНИЯ';
}
function backup(){
  if(!window.pannellum) return still();
  live.hidden=true;
  square.hidden=false;
  info.innerHTML='Красная площадь · <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Panorama_360_Red_Square.jpg">A.Savin</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>';
  try{
    squareViewer=window.pannellum.viewer(square,{type:'equirectangular',panorama:'assets/red-square-2009.jpg',autoLoad:true,haov:360,vaov:61.6,ignoreGPanoXMP:true,avoidShowingBackground:true,minPitch:-30.8,maxPitch:30.8,minHfov:12,maxHfov:92,showFullscreenCtrl:false,yaw:squareStart.bearing,pitch:squareStart.pitch,hfov:squareStart.horizontal});
    squareViewer.on('load',()=>project('square',rectangleAt(-131.8,0.1,2.5,1.6)));
    squareViewer.on('error',still);
    reset.onclick=()=>squareViewer.lookAt(squareStart.pitch,squareStart.bearing,squareStart.horizontal,false);
  }catch{still()}
}
async function start(){
  if(!key) return backup();
  try{
    const api=await loadYandex(key);
    if(!api.panorama.isSupported()) throw Error();
    const [stage]=await timed(api.panorama.locate(startCoordinates));
    if(!stage) throw Error();
    live.hidden=false;
    streetPlayer=new api.panorama.Player(live,stage,{direction:streetStart,controls:['zoomControl'],autoFitToViewport:'always'});
    const label='Яндекс Панорамы · Мясницкая';
    info.textContent=label;
    streetPlayer.events.add('error',()=>info.textContent='Кадр недоступен. Вернитесь на старт.');
    streetPlayer.events.add('panoramachange',()=>info.textContent=label);
    reset.onclick=()=>{streetPlayer.setPanorama(stage);streetPlayer.setDirection(streetStart);streetPlayer.setSpan('auto')};
    project(activeCamera().scene,rectangleAt(streetStart[0]-11,5,3.9,2.4));
  }catch{streetPlayer?.destroy();streetPlayer=null;backup()}
}
start();
