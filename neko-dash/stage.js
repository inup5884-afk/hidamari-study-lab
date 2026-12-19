async function createStage(cached){
const skyColor=0xbce6ff;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false});renderer.sortObjects=false;renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.NoToneMapping;renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(skyColor);try{
const scene=new THREE.Scene();scene.matrixAutoUpdate=false;scene.fog=new THREE.Fog(skyColor,75,210);const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,350);const sky=new THREE.HemisphereLight(0xfff4dc,0x94ad9c,.91);sky.matrixAutoUpdate=false;scene.add(sky);const sun=new THREE.DirectionalLight(0xfff2e4,.49);sun.position.set(-20,50,30);sun.updateMatrix();sun.matrixAutoUpdate=false;scene.add(sun);
const LENGTH=3000;
const ground=new THREE.Mesh(new THREE.BoxGeometry(100,.5,LENGTH+400),new THREE.MeshLambertMaterial({color:new THREE.Color(0xaacb9c).convertSRGBToLinear()}));ground.position.set(0,-.35,LENGTH/2);ground.updateMatrix();ground.matrixAutoUpdate=false;scene.add(ground);
const loader=new THREE.GLTFLoader();
function loadTown(){return new Promise((resolve,reject)=>{if(true){const binary=atob(TOWN_DATA),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);loader.parse(bytes.buffer,'',resolve,reject)}else loader.load('models/town_kit.glb',resolve,undefined,reject)})}
const town=await loadTown(),townMeshes={},townDummy=new THREE.Object3D(),townEntries={};
town.scene.updateMatrixWorld(true);
town.scene.traverse(o=>{if(o.isMesh){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(o.material.map)o.material.map.encoding=THREE.sRGBEncoding;townMeshes[o.name]={geometry:g,material:o.material}}});
// Eight reusable 40-stud neighborhoods cover the fogged view behind the camera.
function townAdd(name,x,z,rot=0,y=0,scale=1){(townEntries[name]||(townEntries[name]=[])).push({x,z,rot,y,scale})}
for(let block=-1;block<7;block++){
 const z=30+block*40;
 for(let side of [-1,1]){
  townAdd(['house_small','house_tall','cafe','fish_shop'][(block+5+(side+1)/2)%4],side*17,z,side<0?Math.PI/2:-Math.PI/2);
  townAdd(side<0?'tree_round':'tree_tall',side*16,z-13);
  if(side<0)townAdd('flower_bed',side*12,z+6,Math.PI/2);
  townAdd('fence',side*11.5,z-4,Math.PI/2);
  townAdd('lamp',side*14,z+10);
  townAdd(side<0?'bench':'mailbox',side*12,z+13,side<0?Math.PI/2:-Math.PI/2);
  townAdd('bush',side*13,z-20);
  townAdd('cloud',side*32,z-10,0,18,2);
 }
 townAdd('cat_sign',-12,z-20,Math.PI/2);townAdd('bunting',13,z-10,Math.PI/2);townAdd('hills',block%2?35:-35,z-10,0,0,2);
 for(let k=0;k<2;k++)townAdd('road',0,z+k*20+10);
}
townAdd('start_arch',0,20);townAdd('finish_arch',0,LENGTH);
// Raise the lintel above the camera and move the posts outside the formation.
townMeshes.start_arch.geometry.scale(1.6,1.45,1);townMeshes.finish_arch.geometry.scale(1.6,1.45,1);
const townNames=Object.keys(townEntries);for(const name of townNames){const item=townMeshes[name];if(!item)throw Error('Missing town piece: '+name);const im=new THREE.InstancedMesh(item.geometry,item.material,townEntries[name].length);im.frustumCulled=false;if(name!=='start_arch'&&name!=='finish_arch')im.matrixAutoUpdate=false;scene.add(im);townEntries[name].mesh=im}
let townWindow=NaN;
const course={length:NaN,finish:LENGTH,uploadedFinish:NaN};
// Bake the repeating town's local transforms. Only the world Z column moves.
for(const name of townNames){
 const entries=townEntries[name];
 for(const entry of entries){
  townDummy.position.set(entry.x,entry.y,0);
  townDummy.rotation.set(0,entry.rot,0);
  townDummy.scale.setScalar(entry.scale);
  townDummy.updateMatrix();
  entry.matrix=new Float32Array(townDummy.matrix.elements);
 }
}
function updateTown(window){
 const finish=course.finish;
 if(window===townWindow&&finish===course.uploadedFinish)return;
 const anchor=window*20;
 for(let n=0;n<townNames.length;n++){
  const name=townNames[n],entries=townEntries[name],im=entries.mesh,fixed=name==='start_arch'||name==='finish_arch';
  if(fixed?finish===course.uploadedFinish:window===townWindow)continue;
  const matrices=im.instanceMatrix.array;
  let count=0;
  for(let i=0;i<entries.length;i++){
   const e=entries[i],z=name==='start_arch'?e.z:name==='finish_arch'?finish:e.z+Math.ceil((anchor-240-e.z)/320)*320;
   if(!fixed&&z<anchor-220)continue;
   const offset=count++*16;
   matrices.set(e.matrix,offset);
   matrices[offset+14]=z;
  }
  im.count=count;im.instanceMatrix.needsUpdate=true;
 }
 townWindow=window;course.uploadedFinish=finish;
}
updateTown(0);
// Looping fibre tile. Sample in bind space so the nap follows the moving toy.
function fibreTile(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const g=canvas.getContext('2d');g.fillStyle='#444';g.fillRect(0,0,512,512);
 let seed=871;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 g.lineCap='round';
 for(let i=0;i<21000;i++){
  const x=rand()*512,y=rand()*512,bend=6*Math.sin(x*.098+y*.049)+4*Math.sin(y*.147-x*.07363),dy=4+rand()*13;
  const light=Math.floor(30+rand()*220);
  g.strokeStyle='rgb('+light+','+light+','+light+')';g.lineWidth=.7+rand()*1.9;
  for(const u of [x,x<20?x+512:x-512])for(const v of [y,y-512]){
   if(u< -20||u>532||v< -20)continue;
   g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+bend*.3+rand()*4-2,v+dy*.68,u+bend,v+dy);g.stroke()
  }
 }
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 return tex
}
const velvet=fibreTile();
function fleece(layer,rig=true){
 const m=new THREE.MeshStandardMaterial({vertexColors:true,skinning:rig,roughness:.96,transparent:layer>0});
 m.customProgramCacheKey=()=> 'pile'+layer+rig;
 m.onBeforeCompile=s=>{
  s.uniforms.nap={value:velvet};s.uniforms.lift={value:layer};
  const decl='varying vec3 fiberPoint; varying float amount; uniform float lift;\n';
  s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>',`
   amount=uv.x;fiberPoint=position;
   float wave=sin(21.*position.x+8.*position.y)*cos(22.*position.y+9.*position.z);
   vec3 transformed=position+amount*lift*(normal*(.050+.007*wave)+vec3(.009*wave,-.011*lift+.008*wave,.0));
  `);
  s.fragmentShader=decl+'uniform sampler2D nap;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 coord=vec2(fiberPoint.x+.39*fiberPoint.z,fiberPoint.y-.51*fiberPoint.z);
   coord.y+=.014*sin(18.*coord.x+11.*coord.y);coord.x+=.027*sin(15.*coord.y+7.*coord.x);
   float fluff=texture2D(nap,coord*.95).r;
   float tuft=texture2D(nap,coord*.32).r;
   if(lift>0. && (amount<.08 || fluff*.80+tuft*.20 < .11+.31*lift))discard;
   if(lift>0.) diffuseColor.a=(1.-.53*lift)*smoothstep(.09+.30*lift,.41+.32*lift,fluff*.80+tuft*.20);
   float grain=texture2D(nap,coord*1.27+vec2(.17,-.19)*lift).r;
   float napValue=.056*(grain-.5)+.984+.15*(fluff-.5)+.12*(tuft-.5)+.11*lift;
   diffuseColor.rgb*=mix(1.,napValue,smoothstep(.0,.22,amount));
  `).replace('#include <tonemapping_fragment>',`
   float fuzz=smoothstep(0.,.24,amount);
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.07,.92,.98),.39*fuzz);
   float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
   float cocoa=1.-smoothstep(.06,.2,luminance);
   outgoingLight+=fuzz*cocoa*vec3(.028,.021,.019)*(.48+lift);
   outgoingLight-=fuzz*.47*max(outgoingLight-vec3(.78),vec3(0.));
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight=mix(outgoingLight,diffuseColor.rgb,.31+.44*(1.-fuzz));
   outgoingLight*=mix(1.,.57,smoothstep(.65,1.,edge)*fuzz);
   float occlusion=1.-.18*smoothstep(.8,1.48,fiberPoint.y)*fuzz*(1.-smoothstep(-.2,.42,fiberPoint.z));
   outgoingLight*=occlusion;
   outgoingLight+=amount*vec3(1.,.83,.75)*(.092+.146*lift)*pow(edge,2.);
   #include <tonemapping_fragment>
  `);
 };
 return m
}
const baseFur=fleece(0),previewFur=fleece(0,false),layers=[.21,.45,.73,1].map(k=>fleece(k));


const names=['Ginger','Snow','Cocoa','Calico','Misty','Tux'];
const file=await loader.loadAsync('cats.glb?v=0.19.0');
const smile=await new THREE.TextureLoader().loadAsync('art/smile.webp');
smile.flipY=false;smile.generateMipmaps=false;smile.minFilter=THREE.LinearFilter;
const throat=new THREE.MeshBasicMaterial({color:new THREE.Color(0x853a50).convertSRGBToLinear()});
const tongue=new THREE.MeshBasicMaterial({color:new THREE.Color(0xf9969f).convertSRGBToLinear()});
const ballGeom=new THREE.SphereGeometry(1,18,12);
function faceMaterial(tex){
 tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
 return new THREE.ShaderMaterial({
  uniforms:{base:{value:tex},closed:{value:smile},eyes:{value:new THREE.Vector2()},rare:{value:new THREE.Vector3()},drift:{value:0}},
  vertexShader:`
    varying vec2 st;
    varying vec3 N, local;
    void main(){
      local=position;st=uv;N=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 st;
    varying vec3 N, local;
    uniform sampler2D base,closed;
    uniform vec2 eyes;
    uniform vec3 rare;
    uniform float drift;
    void main(){
      vec2 px=fract(st*vec2(3.,2.))*512.;
      vec3 n=normalize(N);
      vec3 rgb=texture2D(base,st).rgb;
      float right=step(264.,px.x);
      vec2 origin=mix(vec2(181.,297.),vec2(345.,296.),right);
      float blink=mix(eyes.x,eyes.y,right);
      vec2 delta=px-origin;
      float cap=1.-smoothstep(41.,66.,length(delta));
      if(cap>0.&&local.z>.21){
        if(blink>.001){
          vec2 eyelid=st;
          if(blink>1.1)eyelid.y-=delta.y/512.;
          rgb=mix(rgb,texture2D(closed,eyelid).rgb,cap*min(blink,1.));
        }else{
          // The catchlight moves on the curved cornea under the same key light.
          float r=length(delta*vec2(1.05,.90));
          float pupil=1.-smoothstep(16.,20.,r);
          float iris=1.-smoothstep(31.,35.,length(delta*vec2(1.,.94)));
          float glint=smoothstep(.76,.98,min(rgb.r,min(rgb.g,rgb.b)));
          vec3 ink=vec3(.192,.146,.225)+vec3(.061,.033,.075)*smoothstep(-12.,24.,delta.y);
          rgb=mix(rgb,ink,(.88*pupil+.12*iris)*(1.-glint));
          vec2 sparkle=delta-vec2(mix(8.,5.,right)+drift*3.,-19.);
          rgb=mix(rgb,vec3(1.,.995,.977),.94*(1.-smoothstep(5.,7.4,length(sparkle))));
          rgb+=vec3(.39,.34,.31)*(1.-smoothstep(.7,3.6,length(delta-vec2(-13.,13.))));
        }
      }
      if(rare.r>0.&&cap<.67){
        float value=dot(rgb,vec3(.299,.587,.114));
        float dye=(1.-smoothstep(.83,1.0,value))*(1.-smoothstep(.09,.75,cap));
        if(rare.b>.9&&rare.g>.79)dye=max(dye,smoothstep(.70,.91,value)*.7*(1.-cap));
        rgb=mix(rgb,rare*(.45+.66*value),.72*dye);
      }
      float edge=pow(1.-clamp(n.z,0.,1.),2.);
      float light=dot(n,normalize(vec3(-.6,.8,.55)));
      vec3 rim=vec3(1.,.85,.76);
      rgb*=.992+.046*light;
      rgb=mix(rgb,rim,edge*(.13+.35*max(0.,light)));
      rgb*=1.-.148*smoothstep(.61,.98,edge);
      gl_FragColor=vec4(rgb,1.);
    }`
 })
}
const floorTexture=(()=>{
 const tile=document.createElement('canvas');tile.width=tile.height=64;
 const g=tile.getContext('2d'),glow=g.createRadialGradient(32,32,0,32,32,32);
 glow.addColorStop(0,'#fff');glow.addColorStop(.46,'#ffffffe0');glow.addColorStop(1,'#ffffff00');
 g.fillStyle=glow;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(tile)
})();
const cats=names.map((name,i)=>{
 const root=file.scene.getObjectByName(name),get=k=>root.getObjectByName(k+name);
 scene.add(root);root.visible=false;
 const head=get('Head'),bow=get('Bow'),threads=get('Whiskers');
 root.traverse(o=>{if(o.isMesh&&o!==head)o.material=previewFur});
 head.material=faceMaterial(head.material.map);
 threads.material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.68});
 threads.position.sub(head.position);head.add(threads);
 const mouth=new THREE.Group(),inside=new THREE.Mesh(ballGeom,throat),lip=new THREE.Mesh(ballGeom,tongue);
 inside.scale.set(.075,.074,.023);lip.scale.set(.065,.05,.015);
 lip.position.set(0,-.033,.012);mouth.position.set(0,-.306,.705);
 mouth.add(inside,lip);mouth.visible=false;head.add(mouth);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:floorTexture,transparent:true,color:0x492419,opacity:.16,depthWrite:false,depthTest:true}));
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);shadow.visible=false;
 return {root,shadow,head,bow,mouth,tail:get('Tail'),legs:['FrontL','FrontR','BackR','BackL'].map(get)};
});
function pose(c,f){
 const sleepy=f===5||f===6;
 const level=sleepy?2:f===2?1:0;
 c.head.material.uniforms.eyes.value.set(f===1?1:level,level);
 c.mouth.visible=f===1||f===2||f===3;
 c.mouth.scale.set(f===3?.66:1,f===1?.85:1,1);
 c.head.rotation.z=f===4?.23:f===1?-.134:f===5?.175:-.028
}
const photo=new THREE.Scene(),lens=new THREE.OrthographicCamera(-1.80,1.80,1.605,-1.605,.01,20);
lens.position.set(-.1,1.77,7);lens.lookAt(-.1,1.428,0);photo.add(sky.clone(),sun.clone());
renderer.setPixelRatio(1);renderer.setSize(280,250);renderer.setClearColor(0,0);
if(!cached)window.catIcons=cats.map((c,i)=>{
 photo.add(c.root);c.root.visible=true;c.root.position.set(0,0,0);c.root.rotation.y=-.14;
 c.legs[0].rotation.x=-.54;
 const pics=Array.from({length:7},(_,f)=>{pose(c,f);renderer.render(photo,lens);return renderer.domElement.toDataURL()});
 scene.add(c.root);c.root.visible=false;c.legs[0].rotation.x=0;return pics
});

// Bind rigid toy components to one skeleton per kitten for the running scene.
for(const c of cats){
 const parts=[c.tail,c.root.children.find(o=>o.name.startsWith('Belly')),...c.legs];
 const uv=[],pos=[],norm=[],color=[],ids=[],weights=[],indices=[],bones=[];
 for(const [i,part] of parts.entries()){
  const bone=new THREE.Bone();bone.name=part.name;
  bone.position.copy(part.position);bone.rotation.copy(part.rotation);bone.scale.copy(part.scale);
  c.root.add(bone);bones.push(bone);
  const g=part.geometry,attr=g.attributes,offset=pos.length/3;
  const v=new THREE.Vector3(),origin=part.position.clone();
  
  for(let j=0;j<attr.position.count;j++){
   v.fromBufferAttribute(attr.position,j).add(origin);pos.push(v.x,v.y,v.z);
   v.fromBufferAttribute(attr.normal,j);
   uv.push(attr.uv?.getX(j)||0,0);
   norm.push(v.x,v.y,v.z);
   const a=attr.color,at=j*a.itemSize;
   for(let k=0;k<3;k++)color.push(a.array[at+k]/(a.normalized?(a.array.BYTES_PER_ELEMENT===1?255:65535):1));
   ids.push(i,0,0,0);weights.push(1,0,0,0)
  }
  for(const j of g.index.array)indices.push(j+offset);
  part.parent.remove(part);g.dispose()
 }
 // Bend just above each paw. Keep the pads level through the weight-bearing
 // phase, and use a continuous weight band to avoid a seam at the wrist.
 const wrists=[],tailLinks=[];
 const ramp=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 for(let j=0;j<4;j++){
   const joint=new THREE.Bone();joint.name='Wrist_'+parts[j+2].name;
   joint.position.set(0,-.538,.022);bones[2+j].add(joint);
   wrists.push(joint);bones.push(joint)
 }
 // Two caudal joints follow the swept curve of the tail at a slight delay.
 for(const [n,x,y,z] of [[0,-.84,-.09,-.40],[1,-.664,.39,-.05]]){
   const joint=new THREE.Bone();joint.name='Curl'+n;
   joint.position.set(x,y,z);
   (n?tailLinks[0]:bones[0]).add(joint);
   tailLinks.push(joint);bones.push(joint)
 }
 for(let at=0;at<ids.length;at+=4){
   const bone=ids[at],i=at/4*3;
   const x=pos[i],y=pos[i+1];
   if(bone>=2){
     const blend=ramp((.405-y)/.173);
     ids[at+1]=bone+4;weights[at]=1-blend;weights[at+1]=blend
   }else if(!bone){
     const mid=ramp((-x-.57)/.49),tip=ramp((y-.997)/.485)*ramp((-x-.93)/.27);
     weights[at]=1-mid;ids[at+1]=10;weights[at+1]=mid*(1-tip);ids[at+2]=11;weights[at+2]=mid*tip
   }
 }
 c.wrists=wrists;c.curls=tailLinks;

 const g=new THREE.BufferGeometry();g.setIndex(indices);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 for(const [key,values] of Object.entries({position:pos,normal:norm,color}))g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
 const mesh=new THREE.SkinnedMesh(g,baseFur);
 mesh.frustumCulled=false;c.root.add(mesh);
 c.root.rotation.set(0,0,0);bones.forEach(b=>{b.scale.setScalar(1);b.rotation.set(0,0,0)});
 c.root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));
 c.coat=layers.map(mat=>{
  const shell=new THREE.SkinnedMesh(g,mat);shell.frustumCulled=false;
  shell.bind(mesh.skeleton,mesh.bindMatrix);c.root.add(shell);return shell
 });
 c.tail=bones[0];c.legs=bones.slice(2,6);
}
// Photograph the live plush meshes for the garden and the distant parade rows.
const portraits=[],visitors=[],social=new THREE.Group();
scene.add(social);
// Reuse the same pre-rendered portraits as the garden. This avoids 54 synchronous
// WebGL renders and readbacks during startup on phones. Regenerate if art is absent.
const dyes=[[1,.32,.55],[.48,.84,1],[.65,.47,1],[1,.72,.29],[.43,1,.65],[1,.52,.25]];
// Rare leaders share a rig with their ordinary coat. Restore the original
// vertex colors before reusing the same mesh as a companion.
let tinted=-1;
function setCoat(i,rare){
 const c=cats[i],a=c.coat[0].geometry.attributes;
 const colors=a.color;
 if(!c.natural)c.natural=colors.array.slice();
 if(!rare){
  c.head.material.uniforms.rare.value.set(0,0,0);
  colors.array.set(c.natural)
 }else{
  const dye=dyes[i];
  c.head.material.uniforms.rare.value.fromArray(dye);
  for(let j=0;j<colors.count;j++){
   if(a.uv.getX(j)<.06)continue;
   const r=colors.getX(j),g=colors.getY(j),b=colors.getZ(j);
   if(i!==1&&Math.min(r,g,b)>.76)continue;
   const light=.21+.8*Math.max(r,g,b);
   colors.setXYZ(j,dye[0]*light,dye[1]*light,dye[2]*light)
  }
 }
 colors.needsUpdate=true
}
if(cached){
 const images=cached.images;
 await Promise.all(images.map(image=>image.decode()));
 for(const [id,image] of images.entries()){
  const map=new THREE.Texture(image);map.encoding=THREE.sRGBEncoding;map.needsUpdate=true;
  portraits[id]=cached.portraits[id];
  visitors[id]=new THREE.SpriteMaterial({map,alphaTest:.08,transparent:true})
 }
}else{

renderer.setSize(320,286);
for(let i=0;i<6;i++){
 const c=cats[i];photo.add(c.root);c.root.visible=true;c.legs[0].rotation.x=-.66;
 pose(c,0);c.head.rotation.x=-.07;c.root.rotation.y=-.092;
 const mesh=c.root.children.find(o=>o.isSkinnedMesh);
 const a=mesh.geometry.attributes.color,skin=mesh.geometry.attributes.skinIndex,original=a.array.slice();
 for(let mode=0;mode<2;mode++){
  if(mode){
   c.head.material.uniforms.rare.value.fromArray(dyes[i]);
   for(let j=0;j<a.count;j++){
    if(mesh.geometry.attributes.uv.getX(j)<.06)continue;
    if(Math.min(a.getX(j),a.getY(j),a.getZ(j))>.76&&i!==1)continue;
    const light=.21+.8*Math.max(a.getX(j),a.getY(j),a.getZ(j));
    a.setXYZ(j,...dyes[i].map(v=>v*light))
   }
   a.needsUpdate=true
  }
  renderer.render(photo,lens);
  const id=i+mode*6,cn=document.createElement('canvas');cn.width=320;cn.height=286;
  cn.getContext('2d').drawImage(renderer.domElement,0,0);
  portraits[id]=cn.toDataURL('image/webp',.92);
  const map=new THREE.CanvasTexture(cn);map.encoding=THREE.sRGBEncoding;
  visitors[id]=new THREE.SpriteMaterial({map,alphaTest:.08,transparent:true})
 }
 c.head.material.uniforms.rare.value.set(0,0,0);a.array.set(original);a.needsUpdate=true;c.root.visible=false;scene.add(c.root)
}
}
const line=Array.from({length:14},()=>{const o=new THREE.Sprite(visitors[0]);social.add(o);o.visible=false;return o});
let extras=0,walk=false;
function parade(id){if(extras>=line.length)return;const o=line[extras++];o.material=visitors[id];o.visible=true;o.userData.at=t}
function march(size,z,phase,reduced){
 for(let j=0;j<extras;j++){
  const o=line[j],row=j<4?0:j<9?1:2,count=row?5:4,col=j-[0,4,9][row];
  const q=phase+j*1.7,hop=reduced?0:Math.max(0,1-(t-o.userData.at)*2);
  o.position.set((col-(count-1)*.5)*size*1.98,1.42*size+Math.abs(Math.sin(q))*.26+hop*1.8+(reduced?0:lift(row*.05+.13)*2.25),z-13-row*6);
  o.scale.set(1.98*size,1.78*size,1);o.material.rotation=Math.sin(q*.5)*.08
 }
}

renderer.setClearColor(skyColor,1);
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();
let golden=-20;
function goldJump(at){golden=at}
function lift(delay){const since=t-golden-delay;return since>=0&&since<.64?Math.sin(Math.PI*since/.64):0}
let party=[],face=0,t=0,jump=-10,bonk=-10,hit=-10,win=false;
const skies=[0xffe5af,0xffcddc,0x858aca,0x9ee6cf,0x85d9f6,0x514886];
function reset(id=0,f=0,path,short=false,route=0){
 const wanted=id>=6?id%6:-1;
 if(tinted!==wanted){
  if(tinted>=0)setCoat(tinted,false);
  if(wanted>=0)setCoat(wanted,true);
  tinted=wanted
 }
 id=id%6;
 const tint=short?skies[route]:skyColor;
 renderer.setClearColor(tint,1);scene.fog.color.setHex(tint);
 sky.color.setHex(short?[0xfff0c6,0xffdae2,0xe1ddff,0xe1ffbe,0xe3fbff,0xcccaff][route]:0xfff4dc);
 walk=short;extras=0;line.forEach(o=>o.visible=false);
 golden=-20;party=[id];patAt=-10;aim=0;hand=1;delivery=null;direction=0;power=0;ribbon.visible=false;face=f;t=0;jump=bonk=hit=-10;win=false;
 cats.forEach(c=>{c.root.visible=c.shadow.visible=false})
}
function react(code,at,kind,streak,breaks,milestone,invite){
 if(code===3)bonk=at[0];else hit=at[0];
 if(code!==3&&(walk||kind===HidamariScatter.JUMP||milestone))jump=at[0];
 if(invite&&party.length<6){let id=(party[0]+party.length)%6;party.push(id);return id}return -1
}
// Felt accessories share an icon with the garden and attach to the moving head.
function badge(i){
 const cn=document.createElement('canvas');cn.width=cn.height=192;
 const a=cn.getContext('2d');a.scale(2,2);a.lineJoin='round';
 function patch(p,light,dark){
   const gradient=a.createLinearGradient(0,18,0,80);gradient.addColorStop(0,light);gradient.addColorStop(1,dark);
   a.strokeStyle='#783726';a.lineWidth=5;a.stroke(p);a.fillStyle=gradient;a.fill(p);
   a.strokeStyle='#fff8ce';a.lineWidth=1.8;a.setLineDash([3,3]);a.stroke(p);a.setLineDash([])
 }
 function dot(x,y,r,c){a.fillStyle=c;a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill()}
 if(i===0){
  patch(new Path2D('M48 40Q6 -1 7 32L9 69Q10 86 47 56Q86 86 87 69L89 32Q86 0 48 40Z'),'#ff9699','#cb2556');
  patch(new Path2D('M38 40Q47 30 58 40L58 56Q48 65 38 56Z'),'#ffebbc','#ffa432')
 }else if(i===1){
  for(let n=0;n<6;n++){
   const u=n*Math.PI/3,p=new Path2D();p.arc(48+24*Math.cos(u),48+24*Math.sin(u),16,0,Math.PI*2);
   patch(p,'#fff7e1','#ffbfa9')
  }
  dot(48,48,20,'#dc7428');dot(48,48,17,'#ffcd47');dot(43,43,5,'#fff6cf')
 }else if(i===2){
  patch(new Path2D('M8 28L30 46L48 14L66 46L88 28L77 77Q48 85 19 77Z'),'#fff7a8','#ec8a14');
  for(const [x,y] of [[8,28],[48,14],[88,28]])dot(x,y,6,'#ffcc39');
  dot(48,60,10,'#fff5ae');dot(48,60,7,'#e44c54')
 }else if(i===3){
  patch(new Path2D('M46 26C-6 7 11 72 41 86Q50 93 61 82C88 55 95 11 46 26Z'),'#ff9589','#dd2352');
  patch(new Path2D('M23 17Q33 12 42 19Q44 5 52 5L54 19Q69 12 74 20L61 27L68 38Q55 38 48 30L37 39L36 29L22 29Z'),'#bcf681','#429c69');
  for(const [x,y] of [[27,45],[44,48],[64,44],[37,61],[56,61],[48,74]])dot(x,y,3,'#fff3a8')
 }else if(i===4){
  patch(new Path2D('M45 44C19 -4 -9 24 19 53C2 81 28 96 46 62C68 97 93 78 76 52C105 17 72 1 45 44Z'),'#96ecff','#7472df');
  for(const [x,y] of [[25,38],[70,38],[28,65],[67,65]]){
   dot(x,y,8,'#fff4dd');dot(x+1,y-1,4,'#f696b6')
  }
  patch(new Path2D('M39 38Q47 28 55 38L53 61Q47 71 41 61Z'),'#fff395','#ed9130')
 }else if(i===5){
  patch(new Path2D('M7 69Q18 -9 71 19Q86 27 85 46L63 40L73 69Z'),'#88b1ff','#6048b4');
  const band=new Path2D('M10 59L69 59Q83 61 78 77Q74 84 60 83L13 83Q2 82 3 71Q2 62 10 59Z');
  patch(band,'#fff9e9','#ffd9e7');
  const pom=new Path2D();pom.arc(82,46,11,0,Math.PI*2);patch(pom,'#fff9e9','#ffd9e7');
  patch(new Path2D('M40 25L44 33L54 35L47 42L49 51L40 47L31 51L33 42L26 35L36 33Z'),'#fff7a8','#ffb848');
  dot(59,29,3,'#fff6dd')
 }
 return cn
}
const pins=[],badges=[0,1,2,3,4,5,6,7,8].map(i=>{
 const cn=i>=6?Treasure.badge(i-6):badge(i);pins.push(cn.toDataURL());
 const map=new THREE.CanvasTexture(cn);map.encoding=THREE.sRGBEncoding;
 return new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false,alphaTest:.1,rotation:i===2?0:.28})
});
// Draw the accessory after the transparent fur shells, following the head bone.
const ribbon=new THREE.Sprite(badges[0]),pinAnchor=new THREE.Object3D();
ribbon.visible=false;scene.add(ribbon);
function dress(id){
 ribbon.visible=!!badges[id];
 if(!ribbon.visible)return;
 const hat=id===2||id===5||id===8;
 ribbon.material=badges[id];pinAnchor.position.set(hat?0:-.478,hat?(id===5||id===8?.818:.717):.56,.55);
 cats[party[0]].head.add(pinAnchor)
}
let patAt=-10,direction=0,power=0,aim=0,hand=0,delivery=null;
const pawPoint=new THREE.Vector3(),tau=Math.PI*2;
const clamp01=x=>Math.min(1,Math.max(0,x));
function ease(t){t=clamp01(t);return t*t*(3-2*t)}
function look(x){aim=Math.max(-1,Math.min(1,x))}
function pat(when,side,gold,target){
 // Use the displayed pose as the origin. Audio calibration belongs to scoring.
 patAt=t;direction=Math.max(-1,Math.min(1,side));power=gold?1.23:1;
 hand=Math.abs(side)<.105?1-hand:side<0?0:1;
 if(delivery)delivery.flight=1;
 delivery=target;
 if(target){target.hand=hand?1:-1;target.double=gold;target.flight=0}
}
function plantPaws(c,phase,age,run,reach,spring,hero,gold){
 const catchPhase=reach*ease((age-.032)/.135)*(1-ease((age-.258)/.177));
 for(let j=0;j<4;j++){
  const leg=c.legs[j],wrist=c.wrists[j];
  const fore=j<2,side=j===0||j===3?-1:1;
  leg.scale.setScalar(1);wrist.rotation.set(0,0,0);
  if(!run){
   leg.rotation.set(j===0?-1.035+.063*Math.cos(phase):0,0,0);continue
  }
  // Diagonal footfalls. The planted paw travels backwards relative to the
  // chest at road speed; the free paw folds and passes below the shoulder.
  const u=(phase/tau+(j%2?.5:0)+(fore?0:.045)+20)%1;
  const plant=.283,swing=clamp01((u-plant)/(1-plant)),lift=Math.sin(Math.PI*swing);
  const step=u<plant?u/plant:1-ease(swing);
  const stride=Math.atan((step-.5)*1.24);
  const liftFoot=lift*(fore?.144:.177);
  const gather=fore?-.19:.35;
  const reachLeg=hero&&fore&&(j===hand||gold)?catchPhase:0;
  const alpha=stride+spring*(gather-stride)*.82;
  const pose=alpha*(1-reachLeg)+(-1.255-.075*Math.sin(Math.PI*catchPhase))*reachLeg;
  leg.rotation.set(pose,side*.26*reachLeg,side*(.04*lift+.238*reachLeg),'ZXY');
  const roll=-stride*(1-lift*.94)+.58*lift*Math.sin(tau*swing);
  wrist.rotation.x=(roll*(1-spring)+spring*.155)*(1-reachLeg)-.225*reachLeg;
  wrist.rotation.z=-side*.14*reachLeg;
  const length=1+.119*(step-.5)**2*4-liftFoot;
  leg.scale.y=length*(1-Math.max(reachLeg,spring))+(1+reachLeg*.048)*Math.max(reachLeg,spring)
 }
}
function trackPaw(c,index){
 const joint=c.wrists[index];
 return pawPoint.set(0,-.235,.125).applyMatrix4(joint.matrixWorld).project(camera)
}
function catchPoint(){
 if(!delivery)return;
 const elapsed=t-patAt;
 const kind=delivery.toyID;
 const length=[1,3,4,6].includes(kind)?.665:.49;
 if(elapsed<0||elapsed>length){delivery.flight=1;delivery=null;return}
 const c=cats[party[0]],p=trackPaw(c,hand);
 let x=p.x,y=p.y;
 if(delivery.double){const other=trackPaw(c,1-hand);x=(x+other.x)*.5;y=(y+other.y)*.5}
 // At contact give the toy its own resting point on the live skeleton.
 const hold=ease((elapsed-.19)/.13);
 if(kind===1){
  const lip=pawPoint.set(0,-.34,.766).applyMatrix4(c.head.matrixWorld).project(camera);
  x+=(lip.x-x)*hold;y+=(lip.y-y)*hold
 }else if(kind===6){
  const other=trackPaw(c,1-hand),pass=ease((elapsed-.2)/.325);
  x+=(other.x-x)*pass;y+=(other.y-y)*pass-.046*Math.sin(pass*Math.PI)
 }
 delivery.x=innerWidth*(x+1)*.5;delivery.y=innerHeight*(1-y)*.5;
 delivery.flight=clamp01(elapsed/length)
}

const spots=[[0,0],[-1.045,2.86],[1.045,2.86],[-1.61,8.38],[1.61,8.38],[0,10.7]];
function draw(sample,playing,reduced,length,frozen=false){
 const greet=walk&&!playing&&party.length===1&&!document.getElementById('callKit').hidden;
 const motion=greet&&!reduced;
 const idle=motion?performance.now()*.001:0;
 const title=!document.getElementById('title').hidden;
 if(playing)t=sample[1];
 const z=reduced?0:t*8,ratio=camera.aspect,mobile=ratio<.85;
 course.finish=length?length*8:3000;updateTown(Math.floor(z/20));
 camera.position.set(0,6.9,z+17);camera.rotation.x=-.306;
 const size=walk?Math.min(1.48,ratio*2.68):title?Math.min(1.91,ratio*3.52):Math.min(1.91,ratio*3.12),phase=reduced?0:title?performance.now()*.003:t*Math.min(14.4,Math.max(10.1,13.2/size));
 party.forEach((id,k)=>{
  const c=cats[id];for(let m=0;m<c.coat.length;m++)c.coat[m].visible=k===0||m===1||m===3;const p=phase-k*.57,run=(playing||frozen&&t>0)&&!reduced,scale=size*(k?.68:greet?1.29:1);
  const toy=walk&&!reduced&&!k?delivery?.toyID:-1;
  const petAge=t-patAt;
  const playingWith=run&&petAge>0?ease((petAge-.108)/.106)*(1-ease((petAge-.44)/.218)):0;
  const nuzzle=toy===3?playingWith:0;
  const follow=toy===6?playingWith*(hand?1:-1)*Math.cos(9.4*(petAge-.20)):0;
  const bell=toy===4?playingWith*Math.sin(28*(petAge-.18)):0;
  const x=title&&innerHeight<=620&&ratio>1?ratio*3.5:spots[k][0]*size*(walk?1.92:1.98),y=z-spots[k][1],d=t-jump-k*.05;
  const age=t-patAt-k*.043,anticipate=walk&&!reduced&&age>=0&&age<.53?power:0;
  const press=anticipate*(.065*Math.exp(-(((age-.041)/.035)**2))-.027*Math.exp(-(((age-.145)/.065)**2))+.052*Math.exp(-(((age-.38)/.056)**2)));
  const turn=anticipate*direction*Math.sin(Math.PI*age/.53);
  const gold=walk&&lift(k*.032)>0;
  const flight=walk?clamp01((d-.045)/.332):clamp01(d/.55);
  const arc=4*flight*(1-flight);
  const leap=reduced?0:gold?2.19*lift(k*.032):win?.31+.23*Math.sin(phase+k):arc*(walk?.795:1.19);
  const spring=run?clamp01(leap/.67):0;
  c.shadow.visible=c.root.visible=true;c.shadow.position.set(x+turn*.29,.21,y+.045);
  const contact=Math.max(.42,1-.28*leap);
  c.shadow.material.opacity=(k?.245:.337)*contact;
  c.shadow.scale.set(scale*.98*contact,scale*1.17*contact,1);
  c.root.position.set(x+turn*.34+.21*follow,.275+leap+(run?.069*(1-Math.cos(2*p-1.74))*(1-spring):0),y+1.12*nuzzle);
  const breath=motion?.012*Math.sin(3.2*idle):title&&!reduced?.014*Math.sin(p):0;
  const cushion=run?press+.014*Math.cos(2*p-1.74)+(!walk?.039*Math.exp(-Math.pow((d-.565)/.075,2)):0):0;
  c.root.scale.set(scale*(1+cushion*.58),scale*(1+breath-cushion),scale);
  c.head.position.y=1.868+breath*.58+(run?.026*Math.sin(2*p-1.71):0);
  c.head.scale.set(1/(1+cushion*.58),1/(1-cushion),1);
  c.root.rotation.y=turn*.172+(k?-x*.049:-.032)+.035*Math.sin(p);
  c.root.rotation.z=(walk&&extras===14&&!reduced?.054*Math.sin(p*.55):0)+(!reduced&&t-bonk<.29?-.115:.036*Math.sin(p));
  plantPaws(c,p,age,run,anticipate?1:0,spring,k===0,power>1);
  if(playingWith){
    if(toy===4)c.wrists[hand].rotation.x+=.41*bell;
    if(toy===6)c.legs[1-hand].rotation.x-=.79*playingWith*ease((petAge-.265)/.165)
  }
  const curl=run?Math.sin(p*.42):0;
  c.tail.rotation.z=run?-.162+.11*curl:.05+.143*Math.sin(p*.58-.4);
  c.tail.rotation.x=.076+.071*Math.sin(p*.36);
  c.curls[0].rotation.z=run?-.174+.154*Math.sin(p*.42-.79):0;
  c.curls[1].rotation.z=run?-.038+.249*Math.sin(p*.42-1.72):0;
  c.curls[1].rotation.x=run?.224*Math.cos(p*.42-1.3):0;
  c.head.rotation.x=-.246+.026*Math.cos(2*p-.7);
  const since=t-hit-k*.044;
  const caught=since>=.088&&since<.38&&(!k||k%2===1);
  const happy=walk&&(gold||nuzzle>0||delivery?.gift||delivery?.perfect&&delivery.streak%3===0);
  pose(c,t-bonk<.24?3:win?2:caught?(happy?2:1):!reduced&&p%37>35.6?6:k?0:face);
  if(caught&&!happy&&hand===1&&!k)c.head.material.uniforms.eyes.value.set(0,1);
  c.head.rotation.z-=turn*.109;
  c.head.material.uniforms.drift.value=Math.sin(.66*p);
  c.bow.rotation.z=(run?.116*Math.sin(p-.6):0)+turn*.31;
  c.bow.rotation.x=run?-.124+.13*Math.cos(2*p):0;
  c.tail.rotation.y=run?-.35+.116*Math.sin(.41*p):0;
  if(greet){
    c.legs[0].rotation.z=0;
    if(motion){
      const cycle=idle%5.8;
      if(cycle>4.72&&cycle<4.856)pose(c,6);
      c.legs[0].rotation.x=-1.07+.186*Math.sin(4.1*idle);
      c.legs[0].rotation.z=-.112+.089*Math.cos(4.1*idle);
      c.tail.rotation.z=.05+.13*Math.sin(2.22*idle);
      c.bow.rotation.z=.043*Math.sin(idle*3.2-.26);
      c.head.rotation.z+=.151+.077*Math.sin(idle*1.75)
    }else c.head.rotation.z+=.15
  }else if(!run)c.legs[0].rotation.z=0;
  if(run){c.head.rotation.y=turn*.05+.038*Math.sin(p*.5)+(walk&&!k&&!anticipate?aim*.101:0);c.head.rotation.z+=.036*Math.cos(p)}
  else c.head.rotation.y=motion?.042*Math.cos(idle*1.72):0;
  if(playingWith){
   c.head.rotation.y+=.19*follow;
   c.head.rotation.z+=.12*follow+.08*bell+.14*nuzzle;
   if(toy===1)c.head.rotation.x+=.126*playingWith;
   if(nuzzle>.24||toy===4&&playingWith>.45)pose(c,2)
  }
  if(title&&!reduced)c.head.rotation.z+=.073*Math.sin(p*.55+.6);
 });
 if(ribbon.visible){
  const cap=ribbon.material===badges[5]||ribbon.material===badges[8];
  pinAnchor.getWorldPosition(ribbon.position);ribbon.scale.setScalar(cats[party[0]].root.scale.x*(cap?1.01:.699));
  ribbon.material.rotation=(ribbon.material===badges[2]||cap?0:.28)+cats[party[0]].head.rotation.z
 }
 if(walk)march(size,z,phase,reduced);renderer.render(scene,camera);if(delivery&&!reduced)catchPoint()
}
resize();addEventListener('resize',resize);
renderer.domElement.hidden=true;
document.body.prepend(renderer.domElement);
// Reuse the live bones, fur and costume under an orthographic camera.
function skyActor(){
 const room=new THREE.Scene(),eye=new THREE.OrthographicCamera(-4,4,4,-4,.05,90);
 eye.position.set(0,0,32);
 room.add(sky.clone(),sun.clone());
 let cat=null,lastHero=-1;
 const canvas=renderer.domElement;
 canvas.classList.add('jumpActor');
 function remove(){
   if(cat){scene.add(cat.root);cat.root.visible=false;cat=null}
   scene.add(ribbon);ribbon.visible=false
 }
 function paint(m){
   if(lastHero!==m.id){
     remove();reset(m.id);dress(m.wear);
     lastHero=m.id;cat=cats[m.id%6];room.add(cat.root,ribbon);
     cat.root.visible=true;
     cat.coat.forEach(o=>o.visible=true);
     renderer.setClearColor(0,0)
   }
   const {x,y,h,w,size,t,look,squat,fly,reach,joy,spin}=m;
   const unit=size/2.94;
   eye.left=-w/(2*unit);eye.right=-eye.left;eye.top=h/(2*unit);eye.bottom=-eye.top;eye.updateProjectionMatrix();
   const c=cat,breath=.015*Math.cos(4.3*t),squish=.16*squat-.044*fly;
   c.root.position.set((x-w*.5)/unit,(h*.5-y)/unit+.038,0);
   c.root.rotation.set(-.04*fly,.17*look,-.15*look*fly+.041*spin);
   c.root.scale.set(1+squish*.61,1-squish+breath,1);
   c.head.scale.set(1/(1+.61*squish),1/(1-squish),1);
   c.head.position.y=1.86+.042*fly+.016*Math.sin(5*t)-.07*squat;
   c.head.rotation.x=-.125-.148*fly+.035*Math.cos(4.8*t)+.10*squat;
   c.head.rotation.y=.24*look;
   pose(c,m.surprise>.16?3:joy>.09?2:fly>.47?3:Math.cos(2.15*t)>.995?6:0);
   c.head.rotation.z+=m.tilt+.082*look+.041*Math.sin(t*2.35);
   c.tail.rotation.set(.055*Math.cos(t*3),-.29,-.03+.2*Math.sin(4*t)+m.cheer*.46);
   c.curls[0].rotation.z=.22*Math.sin(4*t-.58);
   c.curls[1].rotation.set(.16*Math.sin(4*t),0,.32*Math.cos(4*t-1.4));
   c.bow.rotation.set(.25*fly,0,.09*Math.sin(t*6)-.19*look*fly);
   for(let j=0;j<4;j++){
     const side=j===0||j===3?-1:1,front=j<2;
     const v=front?Math.max(fly,m.cheer*(m.id%3===0?1:side*m.tilt>0?1:.54),m.surprise*.63,side*spin>0?reach:.23*reach):fly;
     c.legs[j].rotation.set(front?-.12*squat-v*(1.32+.37*fly):.68*v+.21*squat,0,side*v*(front?.41:.17),'ZXY');
     c.legs[j].scale.set(1,1-.075*squat,1);
     c.wrists[j].rotation.set(front?-.19*v:.42*v,0,-side*.12*v)
   }
   if(ribbon.visible){
     const hat=[2,5,8].includes(m.wear);
     pinAnchor.getWorldPosition(ribbon.position);ribbon.scale.setScalar(hat?.96:.71);
     ribbon.material.rotation=(hat?0:.28)+c.head.rotation.z+c.root.rotation.z
   }
   renderer.render(room,eye)
 }
 function end(){
   remove();canvas.classList.remove('jumpActor');
   renderer.setClearColor(skyColor,1);renderer.clear();
   if(lastHero>=0)reset(lastHero)
 }
 return {paint,end}
}
return {pins,dress,skyActor,look,pat,goldJump,portraits,parade,draw,reset,react,cheer(){win=true},freeze(){},frame(t,dt,p,r,l){draw([0,t,0,dt],p,r,l)},getFriends:()=>party.length-1,trails(a){party.forEach((id,i)=>{a[i*2]=innerWidth/2+spots[i][0]*innerWidth*.22;a[i*2+1]=innerHeight*.55});return party.length},stumbling:()=>t-bonk<.3,getDraw:()=>renderer.info.render.calls,cats,renderer,camera}
}catch(error){renderer.dispose();throw error}
}
