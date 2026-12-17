const startCenter=[43.3178,45.6982];
const map=L.map('map',{zoomControl:true}).setView(startCenter,12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
let currentPos=null, destination=null, routeLayer=null, startMarker=null, destMarker=null;
const $=id=>document.getElementById(id);
function status(msg){$('status').textContent=msg}
function clearRoute(){if(routeLayer)map.removeLayer(routeLayer);routeLayer=null;if(startMarker)map.removeLayer(startMarker);startMarker=null;if(destMarker)map.removeLayer(destMarker);destMarker=null;$('routeInfo').textContent=''}
$('searchBtn').addEventListener('click',searchPlace);
$('destination').addEventListener('keydown',e=>{if(e.key==='Enter')searchPlace()});
async function searchPlace(){
 const q=$('destination').value.trim(); if(!q){status('Введите адрес или название места.');return}
 status('Ищем место…');$('results').innerHTML='';destination=null;$('routeBtn').disabled=true;
 try{
  const url='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=ru&viewbox=44.5,44.5,42.5,43.5&bounded=1&q='+encodeURIComponent(q+', Чеченская Республика');
  const data=await fetch(url,{headers:{'Accept-Language':'ru'}}).then(r=>r.json());
  if(!data.length){status('Ничего не найдено. Попробуйте уточнить запрос.');return}
  status('Выберите подходящий результат:');
  data.forEach(item=>{const b=document.createElement('button');b.className='result-item';b.textContent=item.display_name;b.addEventListener('click',()=>selectDestination(item));$('results').appendChild(b)});
 }catch(e){status('Не удалось выполнить поиск. Проверьте интернет и попробуйте ещё раз.')}
}
function selectDestination(item){
 destination=[Number(item.lat),Number(item.lon)];$('results').innerHTML='';$('destination').value=item.display_name.split(',').slice(0,3).join(',');$('routeBtn').disabled=false;
 if(destMarker)map.removeLayer(destMarker);destMarker=L.marker(destination).addTo(map).bindPopup('Пункт назначения').openPopup();map.setView(destination,14);status('Место выбрано. Теперь постройте маршрут.');
}
$('locateBtn').addEventListener('click',locate);
function locate(){
 if(!navigator.geolocation){status('Геолокация не поддерживается браузером.');return}
 status('Определяем ваше местоположение…');
 navigator.geolocation.getCurrentPosition(p=>{currentPos=[p.coords.latitude,p.coords.longitude];if(startMarker)map.removeLayer(startMarker);startMarker=L.marker(currentPos).addTo(map).bindPopup('Вы здесь');map.setView(currentPos,15);status('Местоположение определено.')},()=>status('Не удалось получить геопозицию. Разрешите доступ к местоположению.'),{enableHighAccuracy:true,timeout:12000});
}
$('routeBtn').addEventListener('click',buildRoute);
async function buildRoute(){
 if(!destination){status('Сначала выберите пункт назначения.');return}
 if(!currentPos){locate();status('Разрешите геолокацию, затем нажмите «Построить маршрут» ещё раз.');return}
 status('Строим маршрут…');clearRoute();
 try{
  const coords=`${currentPos[1]},${currentPos[0]};${destination[1]},${destination[0]}`;
  const data=await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`).then(r=>r.json());
  if(!data.routes?.length)throw new Error('no route');
  const r=data.routes[0],latlngs=r.geometry.coordinates.map(c=>[c[1],c[0]]);
  routeLayer=L.polyline(latlngs,{color:'#168cff',weight:6,opacity:.9}).addTo(map);
  startMarker=L.marker(currentPos).addTo(map).bindPopup('Старт');destMarker=L.marker(destination).addTo(map).bindPopup('Финиш');
  map.fitBounds(routeLayer.getBounds(),{padding:[30,30]});
  $('routeInfo').textContent=`Расстояние: ${(r.distance/1000).toFixed(1)} км · Примерное время: ${Math.round(r.duration/60)} мин. Без учёта пробок.`;
  status('Маршрут построен. Следуйте дорожным знакам.');
 }catch(e){status('Не удалось построить маршрут. Попробуйте позже.')}
}
$('clearBtn').addEventListener('click',()=>{clearRoute();destination=null;$('destination').value='';$('results').innerHTML='';$('routeBtn').disabled=true;status('Поиск и маршрут сброшены.');map.setView(startCenter,12)});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));