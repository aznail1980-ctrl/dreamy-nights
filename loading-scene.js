'use strict';
// Distort the existing painted scene: no duplicate boat sprites or pasted water.
window.createDreamHarborScene=function(canvas,art){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
 if(!gl)return {draw(){},dispose(){}};
 let ready=false,dead=false,program,texture,buffer;
 const sea=[[0,.5],[.32,.5],[.29,.54],[.215,.57],[.24,.63],[.19,.7],[.25,.77],[.37,.85],[.43,.83],[.46,.85],[.37,1],[0,1]];
 const basin=[[.31,.66],[.38,.61],[.51,.55],[.59,.59],[.58,.66],[.56,.72],[.535,.79],[.515,.86],[.48,.86],[.46,.8],[.45,.74],[.34,.71]];
 function polygon(name,points){return `float ${name}(vec2 p){bool inside=false;float edge=1.;vec2 a,b,d;`+points.map((v,i)=>{const b=points[(i+1)%points.length];return `a=vec2(${v.map(n=>n.toFixed(4))});b=vec2(${b.map(n=>n.toFixed(4))});d=b-a;edge=min(edge,length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)));if((a.y>p.y)!=(b.y>p.y)){if(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}`;}).join('')+`return inside?smoothstep(0.,.006,edge):0.;}`;}
 const vertex='attribute vec2 position;varying vec2 uv;void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position,0.,1.);}';
 const fragment=`precision highp float;varying vec2 uv;uniform sampler2D scene;uniform vec4 cover;uniform float time;
 ${polygon('seaMask',sea)}${polygon('basinMask',basin)}
 vec2 boat(vec2 p,vec2 c,vec2 r,float phase,float amount){vec2 d=p-c;float m=1.-smoothstep(.65,1.,length(d/r));float a=sin(time*.65+phase)*.012;return m*(vec2(sin(time*.37+phase)*amount,cos(time*.85+phase)*amount*.55)+vec2(-d.y*.56,d.x*1.78)*a);}
 float boatMask(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.5,1.,length((p-c)/r));}
 void main(){vec2 p=uv*cover.xy+cover.zw;vec2 shift=boat(p,vec2(.49,.755),vec2(.052,.108),0.,.0025)+boat(p,vec2(.565,.621),vec2(.031,.079),1.7,.0015)+boat(p,vec2(.20,.532),vec2(.018,.035),3.1,.0009)+boat(p,vec2(.15,.584),vec2(.019,.04),4.4,.001);
 float boats=max(max(boatMask(p,vec2(.49,.755),vec2(.052,.108)),boatMask(p,vec2(.565,.621),vec2(.031,.079))),max(boatMask(p,vec2(.20,.532),vec2(.018,.035)),boatMask(p,vec2(.15,.584),vec2(.019,.04))));
 float water=max(seaMask(p),basinMask(p))*(1.-boats);float wave=sin(p.y*220.-time*1.6+p.x*12.);vec2 ripple=vec2(wave*.0008,sin(p.x*140.+p.y*80.-time*1.1)*.00045)*water;
 vec3 color=texture2D(scene,clamp(p-shift+ripple,vec2(0.),vec2(1.))).rgb;
 color+=vec3(.012,.025,.028)*water*sin(p.y*330.-time*1.9+p.x*18.)*.32;
 gl_FragColor=vec4(color,1.);}`;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('Harbor shader unavailable');}return s;}
 function setup(){if(dead||ready||!art.naturalWidth)return;try{const v=shader(gl.VERTEX_SHADER,vertex),f=shader(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Harbor renderer unavailable');gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,art);ready=true;draw(0,canvas.clientWidth,canvas.clientHeight);}catch{canvas.hidden=true;}}
 function draw(t,width,height){if(!ready||dead)return;const w=Math.min(1440,Math.max(1,width)),h=Math.max(1,Math.round(w*height/Math.max(1,width)));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);const s=Math.max(w/1672,h/941),rw=1672*s,rh=941*s;gl.uniform4f(gl.getUniformLocation(program,'cover'),w/rw,h/rh,-(w-rw)*.66/rw,-(h-rh)*.5/rh);gl.uniform1f(gl.getUniformLocation(program,'time'),t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.classList.add('ready');}
 function lost(e){e.preventDefault();ready=false;canvas.classList.remove('ready');}
 canvas.addEventListener('webglcontextlost',lost);art.addEventListener('load',setup);setup();
 return {draw,dispose(){dead=true;art.removeEventListener('load',setup);canvas.removeEventListener('webglcontextlost',lost);if(texture)gl.deleteTexture(texture);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);}};
};
