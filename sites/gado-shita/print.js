/* 版画機: 1枚の絵（赤=墨の版、緑=暖色の版、青=寒色の版）を、画面の上で網点に刷る。
   WebGLの画面は1つだけ使い、刷り上がりを各カードのcanvasへ写す。 */
(()=>{
const V=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const F=`precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 res,fit,oa,ob,m;uniform vec3 a,b,k,pp;uniform float pitch,lens;uniform vec3 rv;
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float scr(vec2 q,float an,float c,float pc){float s=sin(an),o=cos(an);q=mat2(o,-s,s,o)*q/pc*6.28318;float th=.5+.25*(cos(q.x)+cos(q.y));float w=.09+.9/pc;c=c*1.04-.02;return smoothstep(-w,w,c-(1.-th))*step(.02,c);}
vec3 pl(vec2 px,vec2 o){vec2 u=((px+o)/res-.5)*fit+.5;return texture2D(t,vec2(u.x,u.y)).rgb;}
void main(){vec2 px=vec2(v.x,1.-v.y)*res;vec2 q=px;float pc=pitch;
 if(lens>.001){vec2 d=px-m;float r=pitch*17.;float e=smoothstep(r,r*.96,length(d))*lens;q=mix(px,m+d*.42,e);if(length(d)<r)pc=mix(pitch,pitch*2.38,e);px=mix(px,px,1.);}
 float g=1.,dr=1.;
 float ca=pl(q,oa).g,cb=pl(q,ob).b,ck=pl(q,vec2(0.)).r;
 float ya=step(v.y,1.)*smoothstep(0.,.02,rv.x*1.04-(1.-v.y)),yb=smoothstep(0.,.02,rv.y*1.04-(1.-v.y)),yk=smoothstep(0.,.02,rv.z*1.04-(1.-v.y));
 vec2 qq=q*(pc/pitch);float ma=scr(px+oa,1.309,ca,pc)*ya*dr,mb=scr(px+ob,.262,cb,pc)*yb*dr,mk=scr(px,.785,min(1.,ck*1.12),pc)*yk*(.93+.09*g);
 vec3 c=pp;c*=mix(vec3(1.),a,ma);c*=mix(vec3(1.),b,mb);c*=mix(vec3(1.),k,mk);
 if(lens>.001){float d=abs(length(px-m)-pitch*17.);c=mix(c,k,smoothstep(2.2,1.,d)*lens);}
 gl_FragColor=vec4(c,1.);}`;
let gl,cv,U={},ok=false;const tx={};
const rgb=s=>{s=s.trim();return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255)};
const init=()=>{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,V));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,F));gl.linkProgram(P);gl.useProgram(P);
 const B=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 for(const u of['res','fit','oa','ob','m','a','b','k','pp','pitch','lens','rv'])U[u]=gl.getUniformLocation(P,u);return ok=true};
const load=id=>tx[id]||(tx[id]=new Promise((y,n)=>{const i=new Image;i.onload=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);y({t,w:i.width,h:i.height})};i.onerror=n;i.src=`img/${id}.webp`}));
/* s: {ox,oy,rv:[0..1]x3,lens,mx,my} */
const draw=(c,T,ink,s)=>{const d=Math.min(2,devicePixelRatio||1),r=c.getBoundingClientRect(),w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d);if(!w||!h)return;
 if(c.width!=w||c.height!=h){c.width=w;c.height=h}if(cv.width<w||cv.height<h){cv.width=Math.max(cv.width,w);cv.height=Math.max(cv.height,h)}
 gl.viewport(0,0,w,h);gl.bindTexture(gl.TEXTURE_2D,T.t);const ar=(w/h)/(T.w/T.h);gl.uniform2f(U.res,w,h);gl.uniform2f(U.fit,ar>1?1:ar,ar>1?1/ar:1);
 const o=d*(s.k||1);gl.uniform2f(U.oa,(2.2+s.ox)*o,(1.2+s.oy)*o);gl.uniform2f(U.ob,(-1.6-s.ox*.8)*o,(-1-s.oy*.7)*o);gl.uniform2f(U.m,s.mx*d||0,s.my*d||0);gl.uniform1f(U.lens,s.lens||0);
 gl.uniform3fv(U.a,rgb(ink[0]));gl.uniform3fv(U.b,rgb(ink[1]));gl.uniform3fv(U.k,rgb(ink[2]));gl.uniform3fv(U.pp,rgb(ink[3]));gl.uniform1f(U.pitch,Math.max(4.2,Math.min(6.4,3.6+c.clientWidth/260))*d);gl.uniform3fv(U.rv,s.rv);
 gl.drawArrays(gl.TRIANGLES,0,3);c.getContext('2d').drawImage(cv,0,cv.height-h,w,h,0,0,w,h)};
window.Riso={init,load,draw,get ok(){return ok}};
})();
