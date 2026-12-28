// The atlas reads the existing portal catalog and leaves the current filters in place.
const atlasReader = byId('atlas-reader');
let atlasPages = [], atlasIndex = 0, turning = false, turnFrame = 0;
let atlasTrigger;

function relatedPages(project) {
 const lab = labOf(project.id);
 if (lab) return lab.modes.map(([id]) => projects.get(id)).filter(Boolean);
 const topic = topicOf(project.id);
 if (topic) return topic.ids.map(id => projects.get(id)).filter(Boolean);
 return PROJECTS_DATA.filter(item => item.category === project.category);
}

function openAtlas(button) {
 const project = projectOf(button);
 atlasTrigger = button;
 atlasPages = relatedPages(project);
 atlasReader.showModal();
 showAtlasPage(project);
}

function showAtlasPage(project) {
 atlasIndex = atlasPages.indexOf(project);
 const category = CATEGORY_META[project.category] || CATEGORY_META.all;
 const topic = labOf(project.id)?.name || topicOf(project.id)?.name;
 byId('atlas-chapter').textContent = [category.shortName, topic].filter(Boolean).join(' ／ ');
 byId('atlas-levels').textContent = project.levels.join('・');
 byId('page-title').textContent = project.title;
 byId('atlas-description').textContent = project.description;
 const image = byId('atlas-image');
 image.alt = project.title + '動畫預覽';
 image.hidden = !project.imgUrl || !navigator.onLine;
 if (!image.hidden) image.src = project.imgUrl;
 else image.removeAttribute('src');
 byId('atlas-placeholder').hidden = !image.hidden;
 byId('atlas-placeholder').textContent = category.emoji;
 byId('atlas-caption').textContent = image.hidden ? category.shortName : '動畫預覽 · ' + category.shortName;
 const launch = byId('atlas-launch');
 launch.href = project.demoUrl;
 launch.hidden = !navigator.onLine && !project.offline;
 launch.onclick = () => remember(project);
 byId('atlas-position').textContent = '第 ' + (atlasIndex+1) + ' 頁，共 ' + atlasPages.length + ' 頁';
 byId('atlas-prev').disabled = atlasIndex <= 0;
 byId('atlas-next').disabled = atlasIndex >= atlasPages.length-1;
 const neighbors = [atlasIndex-1,atlasIndex+1].filter(index => atlasPages[index]);
 byId('atlas-related').replaceChildren(...neighbors.map(index => {
   const button = document.createElement('button');
   button.className = 'atlas-button';
   button.textContent = atlasPages[index].title;
   button.onclick = () => flipTo(atlasPages[index], Math.sign(index-atlasIndex));
   return button;
 }));
 atlasReader.scrollTop = 0;
 byId('page-title').focus({preventScroll:true});
}

function turnAtlas(step) {
 const project = atlasPages[atlasIndex+step];
 if (project) flipTo(project,step);
}

byId('atlas-prev').onclick = () => turnAtlas(-1);
byId('atlas-next').onclick = () => turnAtlas(1);
byId('atlas-back').onclick = () => atlasReader.close();
atlasReader.addEventListener('close', () => {
 finishTurn();
 atlasTrigger?.focus({preventScroll:true});
});
atlasReader.addEventListener('keydown', event => {
 if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
   event.preventDefault();
   turnAtlas(event.key === 'ArrowRight' ? 1 : -1);
 }
});

const diagram = byId('diagram');
const ctx = diagram.getContext('2d');
const slider = byId('scan-position');

function stroke(context, points, color, width=2) {
 context.strokeStyle = color;
 context.lineWidth = width;
 context.beginPath();
 points.forEach(([x,y],i) => i ? context.lineTo(x,y) : context.moveTo(x,y));
 context.stroke();
}

function drawScanner() {
 const scan = Number(slider.value) * 9;
 ctx.fillStyle = '#0c2635';
 ctx.fillRect(0,0,900,400);
 for(let x=20;x<900;x+=32) stroke(ctx,[[x,0],[x,400]],'#173b4a',1);
 for(let y=8;y<400;y+=32) stroke(ctx,[[0,y],[900,y]],'#173b4a',1);
 stroke(ctx,[[32,204],[868,204]],'#628896');
 ctx.fillStyle = '#48ae9d28';
 ctx.strokeStyle = '#70bfba';
 ctx.lineWidth = 3;
 ctx.beginPath();
 ctx.moveTo(420,46);
 ctx.quadraticCurveTo(495,200,420,364);
 ctx.quadraticCurveTo(345,200,420,46);
 ctx.fill();
 ctx.stroke();
 stroke(ctx,[[112,204],[112,108],[102,124]],'#eaf1e9',3);
 stroke(ctx,[[112,108],[122,124]],'#eaf1e9',3);
 ctx.fillStyle = '#afd9d6';
 ctx.font = '22px system-ui';
 for(const x of [266,574]){
   ctx.beginPath();
   ctx.arc(x,204,4,0,Math.PI*2);
   ctx.fill();
   ctx.fillText('F',x-6,235);
 }
 ctx.save();
 ctx.beginPath();
 ctx.rect(0,0,scan,400);
 ctx.clip();
 ctx.shadowBlur = 14;
 ctx.shadowColor = '#f5cc78';
 stroke(ctx,[[112,108],[420,108],[866,386]],'#ffda92',4);
 ctx.shadowColor = '#6af9d0';
 stroke(ctx,[[112,108],[866,343]],'#87f4d3',3);
 if (scan >= 728){
   ctx.shadowBlur = 21;
   ctx.fillStyle = '#fff4c9';
   ctx.beginPath();
   ctx.arc(728,300,5,0,Math.PI*2);
   ctx.fill();
   stroke(ctx,[[728,204],[728,300],[718,284]],'#f7faf3',3);
   stroke(ctx,[[728,300],[738,284]],'#f7faf3',3);
 }
 ctx.restore();
 if (scan > 0 && scan < 900){
   const band = ctx.createLinearGradient(scan-44,0,scan+30,0);
   band.addColorStop(0,'#70f9de00');
   band.addColorStop(.6,'#70f9de38');
   band.addColorStop(1,'#70f9de00');
   ctx.fillStyle = band;
   ctx.fillRect(scan-44,0,74,400);
   stroke(ctx,[[scan,0],[scan,400]],'#a0ffde',2);
   ctx.fillStyle = '#a0ffde';
   ctx.fillRect(scan-8,14,16,4);
   ctx.fillRect(scan-8,382,16,4);
 }
}
function moveScanner(event) {
 const bounds = diagram.getBoundingClientRect();
 slider.value = Math.round((event.clientX - bounds.left) / bounds.width * 100);
 drawScanner();
}
diagram.addEventListener('pointerdown', event => {
 diagram.setPointerCapture(event.pointerId);
 moveScanner(event);
});
diagram.addEventListener('pointermove', event => {
 if (diagram.hasPointerCapture(event.pointerId)) moveScanner(event);
});
slider.addEventListener('input',drawScanner);
drawScanner();

function finishTurn() {
 cancelAnimationFrame(turnFrame);
 byId('page-frame').querySelector('.departing')?.remove();
 byId('page-light').hidden = true;
 turning = false;
}

function flipTo(item, step) {
 if (turning) return;
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
   showAtlasPage(item);
   return;
 }
 turning = true;
 const frame = byId('page-frame');
 const old = byId('sheet').cloneNode(true);
 old.classList.add('departing');
 old.removeAttribute('id');
 old.setAttribute('aria-hidden','true');
 old.inert = true;
 old.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
 frame.append(old);
 showAtlasPage(item);
 const light = byId('page-light');
 const width = frame.clientWidth;
 const height = frame.clientHeight;
 const ratio = Math.min(devicePixelRatio,2);
 light.width = width * ratio;
 light.height = height * ratio;
 const beam = light.getContext('2d');
 beam.scale(ratio,ratio);
 light.hidden = false;
 const started = performance.now();

 function paint(now) {
   const time = Math.max(0,(now-started)/1000);
   const sweep = Math.min(1,time/.85);
   const eased = sweep*sweep*(3-2*sweep);
   const crease = step > 0 ? (1-eased)*width : eased*width;
   old.style.clipPath = step > 0
     ? 'inset(0 '+(100*eased)+'% 0 0)'
     : 'inset(0 0 0 '+(100*eased)+'%)';

   beam.clearRect(0,0,width,height);
   beam.globalAlpha = Math.max(0,Math.min(1,time/.13,(1-time)/.18));
   const bend = Math.max(5,Math.min(width-5,crease));
   const fold = beam.createLinearGradient(bend-46,0,bend+46,0);
   fold.addColorStop(0,'#ebddae00');
   fold.addColorStop(.38,'#432a25a0');
   fold.addColorStop(.51,'#fff4d9');
   fold.addColorStop(.63,'#cbc19a77');
   fold.addColorStop(1,'#ddc89000');
   beam.fillStyle = fold;
   if (sweep < 1) beam.fillRect(bend-46,0,92,height);

   const startX = step > 0 ? 0 : width;
   const endX = step > 0 ? Math.max(width*.86,bend) : Math.min(width*.14,bend);
   const y = height*.42;
   const endY = height*(.56 + .09*Math.sin(Math.PI*eased));
   beam.lineCap='round';
   const path = [[startX,y],[bend,y],[endX,endY]];
   beam.shadowColor='#dc8b27';
   beam.shadowBlur=22;
   stroke(beam,path,'#c87835bb',9);
   beam.shadowColor='#ffb944';
   beam.shadowBlur=13;
   stroke(beam,path,'#ffbd5d',5);
   stroke(beam,path,'#fff8cc',2);
   const sparkle = Math.max(0,1-Math.abs(time-.82)/.22);
   beam.globalAlpha *= sparkle;
   beam.fillStyle='#fff6cc';
   beam.beginPath();
   beam.arc(endX,endY,6,0,Math.PI*2);
   beam.fill();
   beam.shadowBlur=0;
   if(time < 1) turnFrame = requestAnimationFrame(paint);
   else finishTurn();
 }
 turnFrame = requestAnimationFrame(paint);
}
