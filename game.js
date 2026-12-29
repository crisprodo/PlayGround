import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=(s)=>document.querySelector(s), $$=(s)=>document.querySelectorAll(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const raceData=[
 {name:'Humano',tier:'Común',glyph:'◉',desc:'Versátil y decidido',bonus:'Equilibrado'},
 {name:'Elfo',tier:'Común',glyph:'♢',desc:'Agilidad ancestral',bonus:'+ Magia'},
 {name:'Duende',tier:'Raro',glyph:'✤',desc:'Astucia de las sombras',bonus:'+ Destreza'},
 {name:'Esqueleto',tier:'Raro',glyph:'☠',desc:'Voluntad que supera la muerte',bonus:'+ Vitalidad'},
 {name:'Zombi',tier:'Raro',glyph:'♟',desc:'Resiste castigos atroces',bonus:'+ Vida'},
 {name:'Fantasma',tier:'Muy Raro',glyph:'◌',desc:'Cuerpo entre mundos',bonus:'+ Maná'},
 {name:'Cyborg',tier:'Muy Raro',glyph:'⬡',desc:'Armas forjadas sobre carne',bonus:'+ Poder'},
 {name:'Vampiro',tier:'Épico',glyph:'♦',desc:'Sed de sangre eterna',bonus:'Robo de vida'},
 {name:'Hombre lobo',tier:'Épico',glyph:'◆',desc:'Bestia bajo la luna',bonus:'+ Velocidad'},
 {name:'Hombre tigre',tier:'Épico',glyph:'▲',desc:'Ferocidad felina',bonus:'+ Fuerza'},
 {name:'Hombre pájaro',tier:'Épico',glyph:'⌁',desc:'Espíritu de las alturas',bonus:'+ Agilidad'},
 {name:'Sangre de dragón',tier:'Legendario',glyph:'♜',desc:'Esencia dracónica antigua',bonus:'+ Fuego'},
 {name:'Sangre demoníaca',tier:'Legendario',glyph:'⛧',desc:'Poder sellado en las sombras',bonus:'+ Caos'},
 {name:'Sangre de ángel',tier:'Mítico',glyph:'✦',desc:'Luz celestial naciente',bonus:'+ Divinidad'},
 {name:'Sangre de Buzan',tier:'Mítico',glyph:'☼',desc:'Herencia del primer gigante',bonus:'+ Cosmos'}
];
const styleData=[
 {name:'Mago',glyph:'✦',desc:'Hechizos y control arcano'},
 {name:'Espadachín',glyph:'⚔',desc:'Técnica precisa y veloz'},
 {name:'Arquero',glyph:'➶',desc:'Ataques a distancia'},
 {name:'Berserker',glyph:'♨',desc:'Furia y fuerza salvaje'},
 {name:'Demonio celestial',glyph:'⛧',desc:'Poder prohibido del cielo'},
 {name:'Arte divino',glyph:'☼',desc:'Sagrada disciplina ancestral'},
 {name:'Superhumano',glyph:'⬡',desc:'Físico sobrehumano'},
 {name:'Garra de dragón',glyph:'♜',desc:'Instinto dracónico'},
 {name:'Furia berserk',glyph:'♨',desc:'Poder sin límites'}
];
const worlds=[
 {name:'VALLE ESMERALDA',subtitle:'FRONTERA DE AETHERIA',color:'#68a67b',fog:0xc5d0a3},
 {name:'OSCURIDAD UMBRÍA',subtitle:'TIERRA DE LOS VIENTOS NEGROS',color:'#4b426d',fog:0x1a1830},
 {name:'CIMAS DE HIELO',subtitle:'REINO DEL INVIERNO ETERNO',color:'#78a8bd',fog:0x9ab0bd},
 {name:'VOLCÁN AZAROTH',subtitle:'DOMINIO DE LA CENIZA',color:'#a85b3f',fog:0x5a3328},
 {name:'JARDÍN CELESTIAL',subtitle:'REFUGIO DE LOS ÁNGELES',color:'#b79f67',fog:0xddd0a5}
];
const questSets=[
 {title:'Ecos en la arboleda',description:'La corrupción se extiende por el valle. Derrota a los espectros errantes.',target:'Espectros',count:3,reward:85},
 {title:'Sombras del sendero',description:'Purga las criaturas que acechan el camino antiguo.',target:'Criaturas',count:5,reward:130},
 {title:'Prueba del portador',description:'Demuestra tu fuerza ante los guardianes del portal.',target:'Guardianes',count:7,reward:180}
];

let selectedRace=0,selectedStyle=1,activeWorld=0,gameStarted=false;
let scene,camera,renderer,clock,playerMesh,weaponMesh;
let enemyMeshes=[],worldObjects=[],held={},attackCooldown=0,abilityCooldown=0,invuln=0,lastTime=-1,questKills=0,currentQuest=0,attacks=0;
const player={x:0,z:0,level:1,coins:120,xp:0,xpNeed:100,skillPoints:0,health:100,maxHealth:100,mana:60,maxMana:60,potions:3,weaponPower:0,stats:{fuerza:6,vitalidad:6,agilidad:6,intelecto:6}};

function initThree(){
  const canvas=$('#world');
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xa8b68e);scene.fog=new THREE.FogExp2(0xb4c0a0,.018);
  camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,500);camera.position.set(0,13.4,28);
  clock=new THREE.Clock();
  scene.add(new THREE.HemisphereLight(0xfff1d2,0x31412d,2));
  const sun=new THREE.DirectionalLight(0xffdda1,3);sun.position.set(-15,25,10);sun.castShadow=true;scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0x65885b,roughness:.9}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  buildWorld();buildPlayer();
  for(let i=0;i<5;i++)createEnemy((Math.random()-.5)*20,(Math.random()-.5)*20,Math.random()*100);
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
  animate();
}
function mat(color,metal=0,rough=.7){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough});}
function buildWorld(){
  for(let i=0;i<55;i++){const x=(Math.random()-.5)*58,z=(Math.random()-.5)*58;if(Math.abs(x)<3&&Math.abs(z)<3)continue;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,2.2,7),mat(0x6c4a2d));trunk.position.set(x,1.1,z);trunk.castShadow=true;const crown=new THREE.Mesh(new THREE.ConeGeometry(1.1,3,8),mat(0x345f3d));crown.position.set(x,3,z);crown.castShadow=true;scene.add(trunk,crown);worldObjects.push(trunk,crown);}
  for(let i=0;i<70;i++){const stone=new THREE.Mesh(new THREE.IcosahedronGeometry(.18+Math.random()*.35,0),mat(i%3?0x7e8768:0xa9a78b));stone.position.set((Math.random()-.5)*48,-.05,(Math.random()-.5)*48);stone.scale.y=.25;scene.add(stone);worldObjects.push(stone);}
  const portal=new THREE.Mesh(new THREE.TorusGeometry(2.1,.18,12,32),mat(0x66d4c1,.4,.25));portal.position.set(0,.6,-18);portal.rotation.x=Math.PI/2;portal.userData.portal=true;scene.add(portal);worldObjects.push(portal);
}
function buildPlayer(){
  if(playerMesh)scene.remove(playerMesh);playerMesh=new THREE.Group();const cloak=new THREE.Mesh(new THREE.CapsuleGeometry(.52,1.15,5,10),mat(selectedStyle===0?0x4b4bb5:selectedStyle===3?0x74352d:0x4c6651));cloak.position.y=1.35;cloak.castShadow=true;playerMesh.add(cloak);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.35,14,10),mat(raceData[selectedRace].name.includes('Esqueleto')?0xd8d2bd:0xb98562));head.position.y=2.45;head.castShadow=true;playerMesh.add(head);
  const aura=new THREE.Mesh(new THREE.RingGeometry(.7,.78,28),mat(selectedStyle===4?0x9c4ed1:0xd0b45c,.5,.3));aura.rotation.x=-Math.PI/2;aura.position.y=.02;playerMesh.add(aura);
  weaponMesh=new THREE.Mesh(new THREE.BoxGeometry(.08,1.7,.08),mat(0xbfd1c8,.7,.25));weaponMesh.position.set(.72,1.55,.15);weaponMesh.rotation.z=-.35;weaponMesh.castShadow=true;playerMesh.add(weaponMesh);
  playerMesh.position.set(player.x,0,player.z);scene.add(playerMesh);
}
function createEnemy(x,z,phase){
  const g=new THREE.Group(),kind=activeWorld===1?'Fantasma':activeWorld===2?'Esqueleto':activeWorld===3?'Zombi':activeWorld===4?'Ángel oscuro':'Espectro';
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.45,.8,5,8),mat(kind==='Zombi'?0x6b7a48:kind==='Esqueleto'?0xbdb69f:0x6c4d82));body.position.y=1.05;body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),mat(kind==='Esqueleto'?0xd8d3ba:0xa49575));head.position.y=1.95;g.add(head);g.position.set(x,0,z);g.userData={hp:34+activeWorld*12,dead:false,phase,attack:0};scene.add(g);enemyMeshes.push(g);
}
function renderCreation(){
  $('#race-picker').innerHTML=raceData.map((r,i)=>`<button class="race-card ${i===selectedRace?'selected':''}" data-race="${i}"><i>${r.glyph}</i><div><strong>${r.name}</strong><span>${r.tier}</span></div></button>`).join('');
  $('#style-picker').innerHTML=styleData.map((r,i)=>`<button class="style-card ${i===selectedStyle?'selected':''}" data-style="${i}"><i>${r.glyph}</i><b>${r.name}</b></button>`).join('');
  $$('#race-picker .race-card').forEach(b=>b.onclick=()=>{selectedRace=+b.dataset.race;renderCreation();updatePreview();buildPlayer();});
  $$('#style-picker .style-card').forEach(b=>b.onclick=()=>{selectedStyle=+b.dataset.style;renderCreation();updatePreview();buildPlayer();});updatePreview();
}
function updatePreview(){const r=raceData[selectedRace],s=styleData[selectedStyle];$('#race-note').innerHTML=`<strong>${r.name}</strong> · ${r.desc}<br><small>${r.bonus}</small>`;$('#preview-glyph').textContent=r.glyph;$('#preview-label').textContent=s.name.toUpper;$('#preview-name').textContent=r.name;$('#preview-stats').textContent=`${r.bonus} · ${s.desc} · Nivel 1`;$('#preview-rarity').textContent=r.tier.toUpperCase();$('#ability-name').textContent=s.name.toUpperCase();}
function startGame(){gameStarted=true;$('#creation').classList.add('hidden');$('#landing').classList.add('hidden');$('#hud').classList.remove('hidden');if(innerWidth<800)$('#touch-controls').classList.remove('hidden');buildPlayer();updateHud();showToast(`Bienvenido, ${raceData[selectedRace].name} ${styleData[selectedStyle].name}`);}
function updateHud(){const x=clamp(player.health/player.maxHealth*100,0,100);$('#health-fill').style.width=x+'%';$('#health-label').textContent=`${Math.ceil(player.health)} / ${player.maxHealth}`;$('#mana-fill').style.width=(player.mana/player.maxMana*100)+'%';$('#mana-label').textContent=`${Math.ceil(player.mana)} / ${player.maxMana}`;$('#level-number').textContent=String(player.level).padStart(2,'0');$('#xp-fill').style.width=clamp(player.xp/player.xpNeed*100,0,100)+'%';$('#xp-text').textContent=`${player.xp} / ${player.xpNeed} XP`;$('#skill-points').textContent=`${player.skillPoints} PTS`;$('#coin-count').textContent=player.coins;$('#potion-count').textContent=player.potions;$('#hud-race').textContent=`${raceData[selectedRace].name} · ${styleData[selectedStyle].name}`;$('#hud-avatar').textContent=raceData[selectedRace].glyph;$('#quest-title').textContent=questSets[currentQuest].title;$('#quest-description').textContent=questSets[currentQuest].description;$('#quest-progress').textContent=`${questSets[currentQuest].target}: ${questKills} / ${questSets[currentQuest].count}`;$('#quest-fill').style.width=(questKills/questSets[currentQuest].count*100)+'%';}
function showToast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.remove('show'),2600);}
function damageEnemy(e,damage){if(e.userData.dead)return;e.userData.hp-=damage;const pos=e.position.clone().project(camera),el=document.createElement('span');el.className='floating-damage';el.textContent=`-${damage}`;el.style.left=((pos.x*.5+.5)*innerWidth)+'px';el.style.top=(((-pos.y*.5)+.5)*innerHeight)+'px';e.scale.setScalar(1.12);setTimeout(()=>e.scale.setScalar(1),90);if(e.userData.hp<=0){e.userData.dead=true;scene.remove(e);enemyMeshes=enemyMeshes.filter(x=>x!==e);const gold=14+Math.floor(Math.random()*9);player.coins+=gold;player.xp+=24;questKills++;if(questKills>=questSets[currentQuest].count)completeQuest();else showToast(`+${gold} oro · ${questSets[currentQuest].target} ${questKills}/${questSets[currentQuest].count}`);setTimeout(()=>createEnemy((Math.random()-.5)*20,(Math.random()-.5)*20,Math.random()*100),2500);}$('#damage-layer').appendChild(el);setTimeout(()=>el.remove(),900);updateHud();}
function attack(ability=false){if(!gameStarted||!$('#modal-layer').classList.contains('hidden'))return;const now=performance.now();if(ability){if(now<abilityCooldown)return;if(player.mana<20)return showToast('No tienes suficiente maná');player.mana-=20;abilityCooldown=now+3800;}else{if(now<attackCooldown)return;attackCooldown=now+440;}let hit=0;for(const e of [...enemyMeshes])if(Math.hypot(player.x-e.position.x,player.z-e.position.z)<(ability?8:3.25)){const base=selectedStyle===3?15:selectedStyle===0?10:12;damageEnemy(e,Math.floor(base+player.stats.fuerza*1.6+player.weaponPower+(ability?22:0)));hit++;}if(!hit)showToast(ability?'La onda arcana se pierde en la niebla':'Acércate a una criatura para atacar');updateHud();}
function completeQuest(){const q=questSets[currentQuest];const gain=Math.min(3,3000-player.level);player.level=Math.min(3000,player.level+3);player.coins+=q.reward;player.skillPoints++;player.xp=0;player.xpNeed=Math.min(99999,100+player.level*6);player.maxHealth+=12;player.health=player.maxHealth;player.maxMana+=5;player.mana=player.maxMana;questKills=0;currentQuest=(currentQuest+1)%questSets.length;showToast(`MISIÓN COMPLETADA · +${gain} niveles · +${q.reward} oro`);updateHud();}
function usePotion(){if(!player.potions)return showToast('No te quedan pociones');if(player.health>=player.maxHealth)return showToast('Tu salud ya está al máximo');player.potions--;player.health=Math.min(player.maxHealth,player.health+50);updateHud();showToast('Poción usada · +50 salud');}
function updateGame(dt){
  if(!gameStarted){camera.position.lerp(new THREE.Vector3(0,13.4,28),.018);camera.lookAt(0,1.2,-2);if(playerMesh){playerMesh.position.set(5.7,0,1);playerMesh.rotation.y=Math.sin(clock.elapsedTime*.45)*.15;}return;}
  let mx=0,mz=0;if(held.KeyW||held.ArrowUp)mz-=1;if(held.KeyS||held.ArrowDown)mz+=1;if(held.KeyA||held.ArrowLeft)mx-=1;if(held.KeyD||held.ArrowRight)mx+=1;if(mx||mz){const l=Math.hypot(mx,mz);mx/=l;mz/=l;const speed=(held.Shift?9:6.3)*(raceData[selectedRace].name==='Hombre lobo'?1.14:1);player.x=clamp(player.x+mx*speed*dt,-25,25);player.z=clamp(player.z+mz*speed*dt,-25,23);playerMesh.rotation.y=Math.atan2(mx,mz);}playerMesh.position.set(player.x,Math.sin(clock.elapsedTime*3)*.035,player.z);
  camera.position.lerp(new THREE.Vector3(player.x,13.5,player.z+25),.055);camera.lookAt(player.x*.82,1,player.z-2.8);if(invuln>0)invuln-=dt;player.mana=Math.min(player.maxMana,player.mana+dt*1.5);
  for(const e of [...enemyMeshes]){const dx=player.x-e.position.x,dz=player.z-e.position.z,d=Math.hypot(dx,dz);if(d<13&&d>1.3){e.position.x+=dx/d*dt*(1.15+activeWorld*.24);e.position.z+=dz/d*dt*(1.15+activeWorld*.24);e.rotation.y=Math.atan2(dx,dz);}if(d<1.6&&invuln<=0&&performance.now()-e.userData.attack>1200){e.userData.attack=performance.now();invuln=.7;player.health-=Math.max(3,5+activeWorld*2-Math.floor(player.stats.vitalidad/4));if(player.health<=0){player.health=player.maxHealth*.55;player.x=player.z=0;player.coins=Math.max(0,player.coins-15);showToast('Te reagrupas en el refugio · perdiste 15 oro');}updateHud();}}
  if(Math.floor(clock.elapsedTime*3)!==lastTime){lastTime=Math.floor(clock.elapsedTime*3);updateHud();}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);updateGame(dt);renderer.render(scene,camera);}
function closeModal(){ $('#modal-layer').classList.add('hidden'); }
function openModal(html){$('#modal-card').innerHTML=html;$('#modal-layer').classList.remove('hidden');$('#modal-card').querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal);}
function openShop(){openModal(`<div class="modal-head"><span>REFUGIO</span><h2>Tienda de Aetheria</h2><button data-close>×</button></div><div class="shop-grid"><button onclick="buyRace()"><i>✦</i><b>Restablecer linaje</b><small>250 oro</small></button><button onclick="buyStyle()"><i>⚔</i><b>Restablecer estilo</b><small>200 oro</small></button><button onclick="buyPotion()"><i>♧</i><b>Poción mayor</b><small>35 oro</small></button><button onclick="buyWeapon()"><i>◆</i><b>Arma ancestral</b><small>500 oro</small></button></div>`)}
function openWorlds(){openModal(`<div class="modal-head"><span>PORTALES</span><h2>Viajes de Aetheria</h2><button data-close>×</button></div><div class="world-grid">${worlds.map((w,i)=>`<button data-world="${i}"><i>✧</i><b>${w.name}</b><small>${w.subtitle}</small></button>`).join('')}</div>`);$('#modal-card').querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>travelWorld(+b.dataset.world));}
function travelWorld(i){activeWorld=i;scene.background=new THREE.Color(worlds[i].color);scene.fog.color=new THREE.Color(worlds[i].fog);$('#world-name').textContent=worlds[i].name;$('#world-subtitle').textContent=worlds[i].subtitle;closeModal();showToast(`Portal abierto: ${worlds[i].name}`);}
function openCodex(){openModal(`<div class="modal-head"><span>CÓDICE</span><h2>Linajes y criaturas</h2><button data-close>×</button></div><div class="codex-grid">${raceData.map(r=>`<button><i>${r.glyph}</i><b>${r.name}</b><small>${r.tier}</small></button>`).join('')}</div>`)}
function openStats(){openModal(`<div class="modal-head"><span>ATRIBUTOS</span><h2>Héroe nivel ${player.level}</h2><button data-close>×</button></div><div class="stats-grid"><b>Fuerza <span>${player.stats.fuerza}</span></b><b>Vitalidad <span>${player.stats.vitalidad}</span></b><b>Agilidad <span>${player.stats.agilidad}</span></b><b>Intelecto <span>${player.stats.intelecto}</span></b></div>`)}
window.buyRace=()=>{if(player.coins>=250){player.coins-=250;selectedRace=0;renderCreation();updateHud();showToast('Linaje restablecido')}else showToast('Oro insuficiente')};window.buyStyle=()=>{if(player.coins>=200){player.coins-=200;selectedStyle=1;renderCreation();updateHud();showToast('Estilo restablecido')}else showToast('Oro insuficiente')};window.buyPotion=()=>{if(player.coins>=35){player.coins-=35;player.potions++;updateHud();showToast('Poción obtenida')}else showToast('Oro insuficiente')};window.buyWeapon=()=>{if(player.coins>=500){player.coins-=500;player.weaponPower+=8;showToast('Arma ancestral equipada')}else showToast('Oro insuficiente')};

$('#start-btn').onclick=()=>{$('#landing').classList.add('hidden');$('#creation').classList.remove('hidden');renderCreation();};$('#back-landing').onclick=()=>{$('#creation').classList.add('hidden');$('#landing').classList.remove('hidden');};$('#enter-world').onclick=startGame;$('#shop-btn').onclick=openShop;$('#map-btn').onclick=openWorlds;$('#codex-btn').onclick=openCodex;$('#stats-btn').onclick=openStats;$('#quest-track').onclick=()=>showToast(`Objetivo marcado · ${questSets[currentQuest].target}`);$('#plus-coins').onclick=()=>showToast('Completa misiones y derrota monstruos para ganar oro');
$('#world').addEventListener('pointerdown',e=>{if(e.button===0)attack(false)});$('.touch-attack').onclick=()=>attack(false);
$$('[data-dir]').forEach(b=>{const code={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD'}[b.dataset.dir];b.addEventListener('pointerdown',e=>{e.preventDefault();held[code]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>held[code]=false));});
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();held[e.code]=true;if(e.repeat)return;if(e.code==='Space'||e.code==='Digit1')attack(false);if(e.code==='KeyQ'||e.code==='Digit2')attack(true);if(e.code==='Digit3')usePotion();if(e.code==='Escape')closeModal();if(e.code==='KeyM')openWorlds();});addEventListener('keyup',e=>held[e.code]=false);
initThree();renderCreation();
