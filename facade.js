import { angleRay, cameraFrame, orderedQuad, paperMatrix } from './projection.js';

const startCoordinates = [55.763655, 37.635887];
const streetStart = [301.2, 10];

const {live,note,viewport,reset,status:info}=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,e]));
let streetPlayer,width,height;
const key = '7b739e86-aa23-4437-87ec-69feb3b26f10';
function rectangleAt(bearing, pitch, halfWidth, halfHeight) {
  return [
    angleRay(bearing - halfWidth, pitch + halfHeight),
    angleRay(bearing + halfWidth, pitch + halfHeight),
    angleRay(bearing + halfWidth, pitch - halfHeight),
    angleRay(bearing - halfWidth, pitch - halfHeight)
  ];
}

function activeCamera() {
  const [bearing, pitch] = streetPlayer.getDirection();
  const [horizontal, vertical] = streetPlayer.getSpan();
  const scene = streetPlayer.getPanorama();
  const position = scene.getPosition().map(value => value.toFixed(7)).join(',');
  return { bearing, pitch, horizontal, vertical, scene: scene.getName() + '|' + position };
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
async function start(){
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
  } catch {
    streetPlayer?.destroy();
    live.hidden = note.hidden = true;
    info.textContent = 'Не удалось открыть Мясницкую. Проверьте соединение и повторите попытку.';
    reset.textContent = 'Повторить';
    reset.hidden = false;
    reset.onclick = () => location.reload();
  }
}
start();
