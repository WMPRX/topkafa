// cel.js — gerçek üç boyutlu hücre gölgeli çizici (WebGL2, three.js). Dünya: x sağ, y yukarı, z izleyiciye; birim metre.
// Sıra: gölge haritası → su aynası (düzlemsel yansıma) → ana geçiş (renk | normal+kimlik+derinlik; GGX + ayrıntı haritaları) → AO → mürekkep+yansıma+hava perspektifi → saydamlar → hacimsel ışık → mercek → ışıma → ton+FXAA
THREE.ColorManagement.enabled = false;
const V = (x, y, z) => new THREE.Vector3(x, y, z), renk3 = h => { const c = new THREE.Color(); c.setStyle(h, THREE.LinearSRGBColorSpace); return new THREE.Vector3(c.r, c.g, c.b); };
const CEL = (() => {
  const tuval = document.createElement('canvas'); tuval.width = FW; tuval.height = FH;
  const R = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.setSize(FW, FH, false); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.info.autoReset = false;
  const N = THREE.NearestFilter, L = THREE.LinearFilter, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { minFilter: L, magFilter: L, depthBuffer: false, type: THREE.UnsignedByteType, ...o });
  const G = new THREE.WebGLRenderTarget(FW, FH, { count: 2, minFilter: N, magFilter: N, depthBuffer: true, type: THREE.HalfFloatType }); G.textures[1].type = THREE.FloatType; G.textures[0].type = THREE.UnsignedByteType; G.textures[0].minFilter = G.textures[0].magFilter = L;
  const SM = KAT > 1 ? 4096 : 2048, GH = new THREE.WebGLRenderTarget(SM, SM, { minFilter: L, magFilter: L, depthBuffer: true, type: THREE.HalfFloatType }); GH.depthTexture = new THREE.DepthTexture(SM, SM); GH.depthTexture.compareFunction = THREE.LessEqualCompare; GH.depthTexture.minFilter = GH.depthTexture.magFilter = L;
  const AO = rt(FW / 2, FH / 2), AO2 = rt(FW / 2, FH / 2), C1 = rt(FW, FH), C2 = rt(FW, FH), YD = rt(FW / 2, FH / 2), YO = rt(FW / 2, FH / 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), YS = rt(FW / 2, FH / 2, { depthBuffer: true }), HA = rt(FW / 4, FH / 4, { type: THREE.HalfFloatType }), HB = rt(FW / 4, FH / 4, { type: THREE.HalfFloatType }), B1 = rt(FW / 4, FH / 4), B2 = rt(FW / 4, FH / 4), B3 = rt(FW / 16, FH / 16), B4 = rt(FW / 16, FH / 16);
  // Sahne genel değişkenleri (bütün malzemeler aynı nesneyi paylaşır)
  const U = {
    uL: { value: V(.5, .7, .5) }, uIsik: { value: V(1, 1, 1) }, uGolge: { value: V(.42, .38, .62) }, uGolgeG: { value: .6 }, uGM: { value: new THREE.Matrix4() }, uGH: { value: GH.depthTexture }, uGVar: { value: 1 },
    uSis: { value: V(.1, .1, .25) }, uSisA: { value: new THREE.Vector4(0, 1, 0, 1) }, uSek: { value: V(0, -1, 0) }, uSekR: { value: V(1, .8, .4) }, uSekG: { value: 0 }, uKen: { value: V(1, .4, -.5) }, uKenR: { value: V(1, .95, .8) }, uKenG: { value: .0 },
    uNP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, .001)) }, uNR: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uMur: { value: renk3(INK) }, uDPP: { value: .001 }, uT: { value: 0 }, uKamY: { value: V(0, 0, 1) },
    uUstR: { value: V(1, 1, 1) }, uUst: { value: 0 }, uDet: { value: yuzeyHarita() }, uCevU: { value: V(.4, .5, .7) }, uCevO: { value: V(.8, .8, .9) }, uCevA: { value: V(.3, .25, .3) },
    uHavA: { value: new THREE.Vector4(12, 160, 0, 60) }, uHavR: { value: V(.6, .65, .75) }, uGob: { value: new THREE.Vector4(0, 1, .1, 0) }, uGobM: { value: new THREE.Matrix4() },
  };
  const ORT = `precision highp float; precision highp sampler2DShadow; precision highp sampler2DArray; uniform sampler2DArray uDet; uniform vec3 uCevU,uCevO,uCevA,uHavR; uniform vec4 uHavA,uGob; uniform mat4 uGobM; uniform vec3 uL,uIsik,uGolge,uSis,uSek,uSekR,uKen,uKenR,uMur,uKamY,uUstR; uniform float uGolgeG,uGVar,uSekG,uKenG,uDPP,uT,uUst; uniform vec4 uSisA; uniform mat4 uGM; uniform sampler2DShadow uGH; uniform vec4 uNP[4]; uniform vec4 uNR[4];
  float sis(vec3 p){ float d=distance(p,cameraPosition); float f=1.-exp(-pow(max(0.,d-uSisA.x)/uSisA.y,1.3)); f*=uSisA.z; return clamp(f,0.,uSisA.w); }
  float havaF(float d,float y){ return (1.-exp(-pow(max(0.,d-uHavA.x)/uHavA.y,1.15)))*uHavA.z*mix(1.,.5,clamp(y/uHavA.w,0.,1.)); }
  vec3 hava(vec3 c,float f){ c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),f*.6); return mix(c,uHavR,f*.74); }
  float _h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float _v(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(_h(i),_h(i+vec2(1,0)),f.x),mix(_h(i+vec2(0,1)),_h(i+vec2(1,1)),f.x),f.y); }
  // ışık kalıbı: 1 pencere, 2 panjur, 3 yaprak, 4 bulut, 5 delik, 6 su kostiği, 7 parmaklık
  float gobo(vec3 p){ if(uGob.x<.5) return 1.; vec2 q=(uGobM*vec4(p,1.)).xy*uGob.y; float s=uGob.z, g; if(uGob.x<1.5){ vec2 f=fract(q); g=smoothstep(.07,.07+s,f.x)*smoothstep(.93,.93-s,f.x)*smoothstep(.07,.07+s,f.y)*smoothstep(.93,.93-s,f.y); } else if(uGob.x<2.5){ float f=fract(q.y); g=smoothstep(.22,.22+s,f)*smoothstep(.96,.96-s,f); } else if(uGob.x<3.5){ q+=.05*vec2(sin(uT*.9+q.y),cos(uT*.7+q.x)); float v=_v(q*2.1)*.6+_v(q*4.7+3.)*.4; g=smoothstep(.43-s,.43+s,v); } else if(uGob.x<4.5){ float v=_v(q+uT*.05)*.62+_v(q*2.3+5.-uT*.03)*.38; g=smoothstep(.34,.34+.1+s,v); } else if(uGob.x<5.5){ q.y+=step(1.,mod(q.x,2.))*.5; g=smoothstep(.36+s,.36-s,length(fract(q)-.5)); } else if(uGob.x<6.5){ g=clamp(smoothstep(.55,.95,1.-abs(sin(q.x*1.3+sin(q.y*1.7+uT)*1.2)*sin(q.y*1.5+sin(q.x*1.4-uT*.8)*1.3))),0.,1.)*.8+.2; } else { float f=fract(q.x); g=smoothstep(.2,.2+s,f); } return g; }
  float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); }
  // çözümsel çevre: gök/ufuk/yer tonları + ufuk parlaması + ana ışık lobu; pürüz arttıkça düzleşir
  vec3 cev(vec3 r,float p){ float y=r.y,s=1.-p; vec3 c=y>0.?mix(uCevO,uCevU,smoothstep(0.,.7,y)):mix(uCevO*.5,uCevA,smoothstep(0.,-.3,y)); float d=.5+.5*sin(r.x*5.+1.3*sin(r.z*4.+r.y*3.))*sin(r.z*6.+r.x*2.); c*=mix(1.,.5+.95*smoothstep(.35,.8,d),s*.85); c+=uCevO*smoothstep(.10,.0,abs(y-.07))*s*s*.8; c+=uIsik*pow(max(0.,dot(r,uL)),mix(5.,80.,s*s))*s*.8; return mix(c,(uCevU+uCevO+uCevA)*.33,p*p*.8); }`;
  const GOLGE = `float golge(vec3 p, vec3 n){ if(uGVar<.5) return 1.; vec4 q=uGM*vec4(p+n*.018,1.); vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.) return 1.; float a=0.; float e=1.1/${SM}.; a+=texture(uGH,vec3(s.xy+vec2(-e,-e*.4),s.z-.0012)); a+=texture(uGH,vec3(s.xy+vec2(e*.4,-e),s.z-.0012)); a+=texture(uGH,vec3(s.xy+vec2(e,e*.4),s.z-.0012)); a+=texture(uGH,vec3(s.xy+vec2(-e*.4,e),s.z-.0012)); return smoothstep(.3,.7,a*.25); }`;
  // ---- Hücre malzemesi ----
  const VS = `in vec3 rp,rn; out vec3 vP,vN,vR,vNo; out vec2 vU; out vec3 vC; flat out mat3 vT; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=vec3(1.); mat4 M=modelMatrix; float ino=0.;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n; M=modelMatrix*instanceMatrix; ino=float(gl_InstanceID)*.617;
  #ifdef USE_INSTANCING_COLOR
  vC=instanceColor;
  #endif
  #endif
  #ifdef RENKLI
  vC*=color;
  #endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); vec3 ol=vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz)); vT=mat3(M[0].xyz/ol.x,M[1].xyz/ol.y,M[2].xyz/ol.z);
  #ifdef RP
  vR=rp*ol; vNo=rn;
  #else
  vR=position*ol+ino; vNo=normal/ol;
  #endif
  vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FS = ORT + GOLGE + `layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; in vec3 vP,vN,vR,vC,vNo; in vec2 vU; flat in mat3 vT; uniform vec3 uR,uG; uniform vec2 uYuz; uniform vec4 uPbr,uPb2; uniform float uGobS,uNYum,uGel,uParla,uYan,uKimlik,uCiz,uDuz,uEsik,uHac,uSekK,uKenK,uIz; uniform sampler2D uDoku; uniform vec4 uDokuK;
  // ayrıntı haritası: nesne uzayında baskın eksen(ler)den izdüşüm; g: eğim (nesne uzayı)
  vec4 ayrinti(vec3 p,vec3 no,out vec3 g){ vec3 a=abs(normalize(no)),dx=dFdx(p),dy=dFdy(p); int e=int(uPb2.w+.5); vec4 s=vec4(0.); g=vec3(0.); float W=0.; for(int i=0;i<3;i++){ float w=max(0.,a[i]-.5); w*=w; if(w<=0.) continue; int u=(i+1)%3,v=(i+2)%3; if(v==e){ int t=u; u=v; v=t; } vec4 t=textureGrad(uDet,vec3(p[u]+float(i)*.37,p[v],uYuz.x),vec2(dx[u],dx[v]),vec2(dy[u],dy[v])); vec2 q=(t.xy*2.-1.)*w; g[u]-=q.x; g[v]-=q.y; s+=t*w; W+=w; } g/=W; return s/W; }
  void main(){ vec3 n=normalize(vN); if(uDuz>.5) n=normalize(cross(dFdx(vP),dFdy(vP))); if(!gl_FrontFacing&&uDuz<.5) n=-n; vec3 v=normalize(cameraPosition-vP);
  vec3 A=uR*vC, S=uG*vC; float em=uParla; vec4 d=vec4(1.,1.,1.,0.);
  #ifdef DOKU
  vec2 uv=vU*uDokuK.xy+uDokuK.zw; d=texture(uDoku,uv);
  #ifdef PARDOKU
  d.rgb/=max(d.a,.01); em=max(em,smoothstep(.62,.9,d.a));
  #endif
  #ifdef CARP
  A*=d.rgb; S*=d.rgb;
  #endif
  #endif
  // --- yüzey: aşınma rengi, pürüz, normal
  float pu=uPbr.x, me=uPbr.y; vec3 n0=n;
  if(uYuz.x>=0.){ vec3 g; vec4 y=ayrinti(vR*uYuz.y,vNo,g); float as=y.a*2.-1.; if(uPb2.z>.5){ float so=smoothstep(.55,.62,as)*uPbr.w; A=mix(A*(1.+min(as,.3)*.3),vec3(.52,.54,.64)*(.45+.45*dot(A,vec3(.33))),so); S=mix(S*(1.+min(as,.3)*.3),vec3(.24,.22,.36),so); me=mix(me,.9,so); pu=mix(pu,.4,so); } else { A*=1.+as*.40*uPbr.w; S*=1.+as*.34*uPbr.w; } pu=clamp(pu+(y.b*2.-1.)*.55*uPbr.w,.07,1.); n=normalize(n+vT*g*uPbr.z); 
  #ifdef CARP
  { float l=dot(d.rgb,vec3(.33)); vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n0),r2=cross(n0,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(l)*r1+dFdy(l)*r2)*.02; n=normalize(n-clamp(gr/max(abs(dt),1e-7),-.7,.7)*uPbr.z*.6); }
  #endif
  if(dot(n,v)<.02) n=normalize(n+v*(.02-dot(n,v))); }
  if(uGel<.5) S=mix(A*uGolge, uGolge*dot(A,vec3(.3,.55,.15))*1.15, .28)*(.55+uGolgeG); else S=mix(S,S*uGolge*1.5,uGolgeG*.35);
  vec3 nc=normalize(mix(n0,n,.34)); float nl=dot(nc,uL), sh=golge(vP,n0)*mix(1.,gobo(vP),uGob.w*uGobS); float w=max(fwidth(nl)*.8,.006)+min(.12,length(nc-n0)*1.1); float k=smoothstep(uEsik-w,uEsik+w,nl)*sh;
  vec3 c=mix(S,A*uIsik,k); c*=1.+(dot(n,uL)-dot(n0,uL))*k*.9+(n.y-n0.y)*(1.-k)*.55;
  float f1=clamp((nl-uEsik)*.9,-1.,1.); c*=1.+uHac*mix(.10*f1+.07*n.y, .10*(f1-.55)+.02*n.y, k);
  float b2=smoothstep(uEsik+.17+w,uEsik+.17-w,nl)*k; c=mix(c,mix(S,A*uIsik,.62),b2*uHac*.75);
  float nv=max(.03,dot(n,v)), al=max(pu*pu,.012); vec3 F0=mix(vec3(uPb2.x>0.?.028:.04),A*1.08,me), sp=vec3(0.); c*=1.-me*.66;
  if(uPb2.x>0.){ float bt=smoothstep(uEsik-w,uEsik+.05,nl)*smoothstep(uEsik+.42,uEsik+.04,nl)*sh; c=mix(c,A*vec3(1.10,.74,.72)*uIsik,bt*.30*uPb2.x); c*=mix(1.,.90+.10*smoothstep(.1,.95,nl),k); c+=A*uIsik*.05*(1.-k)*max(0.,.6+nl); c+=A*uCevA*max(0.,-n.y*.8+.2)*.20*(1.-k*.6); }
  float sk=smoothstep(.80,.815,dot(n0,normalize(uSek-v*.62))); c=mix(c,mix(c,A*uSekR*1.05,.62),sk*(1.-k*.55)*uSekG*uSekK);
  for(int i=0;i<4;i++){ vec4 np=uNP[i]; vec3 q=np.xyz-vP; float r=length(q)/np.w; if(r<1.){ float t=(1.-r); t*=dot(n,q/length(q))*.75+.25; float z=smoothstep(.10,.125,t)*.42+smoothstep(.30,.33,t)*.34+smoothstep(.58,.61,t)*.24; z=mix(z,smoothstep(0.,.8,t)*.85,max(uDuz*.35+.25,uNYum)); c+=(A*.86+.07)*uNR[i].rgb*z*uNR[i].w*(1.-me*.5); vec3 l=q/length(q),h=normalize(l+v); float nn=max(0.,dot(n,l)); sp+=uNR[i].rgb*uNR[i].w*(F0+.02)*min(ggx(max(0.,dot(n,h)),al),40.)*nn*(1.-r)*(1.-r)*.5/mix(2.*nn*nv+.001,nn+nv,al)*3.2; } }
  float fr=1.-max(0.,dot(n,v)); float ke=smoothstep(.70,.74,fr+.12*dot(n,uKen))*smoothstep(.12,.2,dot(n,normalize(uKen))); c=mix(c,uKenR,ke*uKenG*uKenK);
  { vec3 h=normalize(uL+v); float nn=max(0.,dot(n,uL)); sp+=uIsik*F0*min(ggx(max(0.,dot(n,h)),al),60.)*nn*sh*.5/mix(2.*nn*nv+.001,nn+nv,al)*2.6; vec3 fr=F0+max(vec3(0.),vec3(1.-pu)-F0)*pow(1.-nv,5.); sp+=cev(reflect(-v,n),pu)*fr*(.62+.38*sh)*(1.-.5*pu*(1.-me)); c+=A*uIsik*uPb2.y*pow(1.-nv,3.)*(.25+.5*k); c+=min(sp,vec3(1.3))*mix(1.,.35,step(.5,uPb2.x)*step(.4,pu)); }
  #ifdef DOKU
  #ifdef CIKARTMA
  c=mix(c,d.rgb/max(d.a,.001)*mix(1.,.86,1.-k),d.a);
  #endif
  #endif
  c=mix(c,uUstR,uUst);
  c=mix(c,A,em); c=mix(c,uSis,sis(vP)*(1.-em*.75));
  float ya=max(uYan,me*smoothstep(.46,.16,pu)*.6); oA=vec4(c, ya>.02 ? .5+.5*ya : min(.49,em*.49)); vec3 vn=mat3(viewMatrix)*(ya>.02?nc:n0); oB=vec4(vn.xy,uKimlik+clamp(uCiz,0.,.99),distance(vP,cameraPosition)); }`;
  let kimlik = 1;
  // renk: '#..' ya da [aydınlık, gölge]. o: parla 0..1, yan (yansıma) 0..1, spek, duz (yüz normali), ciz (kenar çizgisi 0..1), doku (CanvasTexture), kip 'carp'|'cikartma'|'parla', esik, hac
  function mal(renk, o = {}) {
    const a = Array.isArray(renk) ? renk : [renk, null], def = {}; if (o.doku) { def.DOKU = 1; def[{ carp: 'CARP', cikartma: 'CIKARTMA', parla: 'PARDOKU' }[o.kip || 'carp']] = 1; if (o.kip === 'parla') def.CARP = 1; } if (o.renkli) def.RENKLI = 1; if (o.rp) def.RP = 1;
    const z = o.yuz ? YUZ[o.yuz] : o.spek ? { ...YUZ.seramik, kat: -1, pur: clamp(.5 - .36 * o.spek, .1, .5) } : { kat: -1, pur: .86, met: 0, olc: 1, nor: 0, asn: 0 };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, defines: def, side: o.cift ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!o.renkli,
      uniforms: { ...U, uR: { value: renk3(a[0]) }, uG: { value: renk3(a[1] || a[0]) }, uGel: { value: a[1] ? 1 : 0 }, uNYum: { value: o.nyum || 0 }, uParla: { value: o.parla || 0 }, uYan: { value: o.yan || 0 }, uYuz: { value: new THREE.Vector2(z.kat, o.olc ?? z.olc) }, uPbr: { value: new THREE.Vector4(o.pur ?? z.pur, o.met ?? z.met, o.nor ?? z.nor, o.asn ?? z.asn) }, uPb2: { value: new THREE.Vector4(o.sss ?? z.ten ?? 0, o.hav ?? z.hav ?? 0, o.yuz === 'boya' ? 1 : 0, o.eks || 0) }, uGobS: { value: o.gobo ?? 0 }, uKimlik: { value: o.kimlik ?? (kimlik = kimlik % 900 + 1) }, uCiz: { value: o.ciz ?? .8 }, uDuz: { value: o.duz ? 1 : 0 }, uEsik: { value: o.esik ?? .06 }, uHac: { value: o.hac ?? 1 }, uSekK: { value: o.sek ?? 1 }, uKenK: { value: o.ken ?? 0 }, uIz: { value: 0 }, uDoku: { value: o.doku || null }, uDokuK: { value: new THREE.Vector4(...(o.dokuK || [1, 1, 0, 0])) } } });
    m.userData.o = o; return m;
  }
  // ---- Su: gerçek düzlemsel yansıma. dalga: eğim gücü, olc: dalga sıklığı (1/m), hiz, pur: bulanıklık, yan: en az yansıma, kopuk 0..1
  function su(o = {}) { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: `out vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: ORT + GOLGE + `layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; in vec3 vP; uniform sampler2D uYT; uniform mat4 uYM; uniform vec3 uDR,uSR; uniform vec4 uDal,uDa2; uniform vec2 uAk;
    vec4 dk(vec2 p){ vec4 t=texture(uDet,vec3(p,11.)); t.xy=t.xy*2.-1.; return t; } vec3 yn(vec3 r,float L){ vec4 q=uYM*vec4(vP+r*L,1.); vec4 t=texture(uYT,clamp(q.xy/q.w,.002,.998)); return t.rgb*(1.+t.a*1.8); }
    void main(){ float D=distance(vP,cameraPosition); vec3 v=(cameraPosition-vP)/D; vec2 p=vP.xz*uDal.y; float t=uT*uDal.z; mat2 m1=mat2(.8,.6,-.6,.8),m2=mat2(.28,.96,-.96,.28);
    vec4 a=dk(p*.21+uAk*t*.030),b=dk(m1*p*.57-uAk.yx*t*.055),e=dk(m2*p*1.55+uAk*t*.11),f=dk(m1*p*.055+uAk*t*.011); vec2 g=(a.xy+(b.xy*m1)*.62+(e.xy*m2)*.34+(f.xy*m1)*.9)*uDal.x; float h=(a.w+b.w*.6+f.w*.8)/2.4;
    vec3 n=normalize(vec3(-g.x,1.,-g.y)); float nv=max(.0,dot(n,v)); float L=uDa2.z+D*.22; vec3 y=vec3(0.); for(int i=0;i<4;i++){ float s=mix(1.-uDal.w,1.+uDal.w,float(i)/3.); vec3 q=reflect(-v,normalize(vec3(-g.x*s,1.,-g.y*s))); q.y=max(q.y,.015); y+=yn(q,L); } y*=.25;
    float F=uDa2.x+(1.-uDa2.x)*pow(1.-nv,uDa2.w); float sh=golge(vP,vec3(0.,1.,0.)); vec3 c=mix(uDR,uSR,smoothstep(.30,.72,h)*.75+.25*pow(1.-max(0.,v.y),2.)); c*=mix(uGolge*1.1,uIsik,.45+.55*sh*max(0.,uL.y*.6+.4)); c=mix(c,y,clamp(F,0.,.96));
    if(uDa2.y>0.){ float k=smoothstep(.60,.72,h+.14*(e.w-.5)+.10*(b.w-.5)); c=mix(c,mix(uGolge,uIsik,.7)*.98,k*uDa2.y); }
    vec3 hv=normalize(uL+v); float s=min(ggx(max(0.,dot(n,hv)),mix(.05,.16,smoothstep(5.,120.,D))),30.)*.02*max(0.,uL.y*.5+.5)*sh; s=smoothstep(.05,.5,s)*.9; c+=uIsik*s; for(int i=0;i<4;i++){ vec3 q=uNP[i].xyz-vP; float r=length(q)/uNP[i].w; if(r<1.){ float z=ggx(max(0.,dot(n,normalize(q/length(q)+v))),.10)*(1.-r)*.10; c+=uNR[i].rgb*uNR[i].w*(min(z,1.)+.12*(1.-r)*(1.-r)); } }
    c=mix(c,uSis,sis(vP)*.55); oA=vec4(c,min(.49,s*.25)); oB=vec4((mat3(viewMatrix)*vec3(0.,1.,0.)).xy,950.,D); }`, uniforms: { ...U, uYT: { value: YS.texture }, uYM: { value: new THREE.Matrix4() }, uDR: { value: renk3(o.derin || '#12324E') }, uSR: { value: renk3(o.tepe || '#2F6C86') }, uDal: { value: new THREE.Vector4(o.dalga ?? .16, o.olc ?? 1, o.hiz ?? 1, o.pur ?? .45) }, uDa2: { value: new THREE.Vector4(o.yan ?? .16, o.kopuk || 0, o.uzan ?? 2.5, o.us ?? 3.4) }, uAk: { value: new THREE.Vector2(...(o.akis || [.8, .5])) } } }); m.userData.su = 1; return m; }
  // ---- Ters kabuk kontur: kal (dünya kalınlığı), enAz/enCok piksel; ken: ışık tarafında dışarı taşan parlak kenar
  const KV = `uniform float uDPP,uKal,uMin,uMax,uEk; uniform vec3 uKay; void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal); float d=max(.05,-(viewMatrix*w).z)*uDPP; float k=clamp(uKal,uMin*d,uMax*d); w.xyz+=n*(k+uEk*d); w.xyz+=uKay*d; w.xyz+=normalize(w.xyz-cameraPosition)*k*1.3; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const KF = `precision highp float; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; uniform vec3 uR,uSis; uniform float uEm; void main(){ oA=vec4(uR,uEm); oB=vec4(0.,0.,0.,1./gl_FragCoord.w); }`;
  function kabuk(o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: KV, fragmentShader: KF, side: THREE.BackSide, uniforms: { uDPP: U.uDPP, uSis: U.uSis, uKal: { value: o.kal ?? .012 }, uMin: { value: o.enAz ?? 1.7 }, uMax: { value: o.enCok ?? 13 }, uEk: { value: o.ek || 0 }, uKay: { value: V(0, 0, 0) }, uR: { value: o.renk ? renk3(o.renk) : U.uMur.value }, uEm: { value: o.em || 0 } } }); }
  const golgeMal = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: `void main(){ vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }`, fragmentShader: `precision highp float; out vec4 o; void main(){ o=vec4(1.); }` });
  // ---- Gök küresi: degrade + mürekkepli şerit bulutlar + halkalı güneş + yıldız
  const gokU = { ...U, uK: { value: [0, 1, 2, 3, 4].map(() => V(0, 0, 0)) }, uKY: { value: [-.05, .06, .2, .45, .9] }, uB1: { value: V(0, 0, 0) }, uB2: { value: V(0, 0, 0) }, uBul: { value: new THREE.Vector4(0, 6, 40, .5) }, uGun: { value: new THREE.Vector4(0, .1, -1, 0) }, uGunR: { value: V(1, .9, .6) }, uYil: { value: 0 }, uGT: { value: null }, uGTV: { value: 0 } };
  const gokM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: gokU, vertexShader: `out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=vec4(p.xy,0.,p.w); }`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; in vec3 vD; uniform vec3 uK[5]; uniform float uKY[5]; uniform vec3 uB1,uB2,uGunR; uniform vec4 uBul,uGun; uniform float uYil,uT,uGTV; uniform sampler2D uGT;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*9.+1.)*.08; }
    void main(){ vec3 d=normalize(vD); float e=d.y; vec3 c=uK[0]; for(int i=1;i<5;i++) c=mix(c,uK[i],smoothstep(uKY[i-1],uKY[i],e)); float az=atan(d.x,-d.z);
    float r=acos(clamp(dot(d,normalize(uGun.xyz)),-1.,1.)); if(uGun.w>0.){ float q=r/uGun.w; c=mix(c,uGunR,.16*smoothstep(3.1,3.06,q)+.2*smoothstep(2.05,2.02,q)); c=mix(c,uGunR,smoothstep(1.02,.99,q)); }
    if(uBul.x>0.){ vec2 p=vec2(az*uBul.y+uT*.02,e*uBul.z/(.25+abs(e))); float n=fb(p+vec2(fb(p*.6)*1.3,0.)); if(abs(az)>2.2){ vec2 p2=vec2((az-sign(az)*6.2831853)*uBul.y+uT*.02,p.y); n=mix(n,fb(p2+vec2(fb(p2*.6)*1.3,0.)),smoothstep(2.2,3.1416,abs(az))*.5); } float t=1.-uBul.w; float a=smoothstep(t,t+.012,n), b=smoothstep(t+.085,t+.097,n); float ed=smoothstep(-.02,.05,e); c=mix(c,uB1,a*uBul.x*ed); c=mix(c,uB2,b*uBul.x*ed); }
    if(uYil>0.){ vec2 g=vec2(az*60.,e*60.); vec2 i=floor(g); float s=h(i); vec2 o=vec2(h(i+7.),h(i+13.))*.7+.15; float q=length(fract(g)-o); c+=vec3(.95,.97,1.)*smoothstep(.13*s,.0,q)*step(1.-.22*uYil,s)*(.6+.4*sin(uT*3.+s*90.)); }
    if(uGTV>0.){ vec3 q=vec3(d.y*.96+d.x*.28,d.x*.96-d.y*.28,d.z); vec4 t=textureLod(uGT,vec2(atan(q.x,-q.z)/6.28318+.5,clamp(asin(clamp(q.y,-1.,1.))/3.14159+.5,0.,1.)),0.); c=mix(c,t.rgb,t.a*uGTV); }
    float em=uGun.w>0.?smoothstep(1.02,.99,r/uGun.w)*.35:0.; oA=vec4(c,em); oB=vec4(0.,0.,0.,900.); }` });
  const gokSahne = new THREE.Scene(), gokKure = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), gokM); gokKure.frustumCulled = false; gokSahne.add(gokKure);
  // ---- Tam ekran geçişleri
  const tamS = new THREE.Scene(), tamK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tamG = new THREE.BufferGeometry(); tamG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const tamM = new THREE.Mesh(tamG); tamM.frustumCulled = false; tamS.add(tamM);
  const TV = `out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, gec = (fs, un) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: TV, fragmentShader: `precision highp float; in vec2 u; out vec4 o;` + fs, uniforms: un, depthTest: false, depthWrite: false });
  const kos = (m, h) => { tamM.material = m; R.setRenderTarget(h); R.render(tamS, tamK); };
  const K = { uB: { value: G.textures[1] }, uA: { value: G.textures[0] }, uTan: { value: new THREE.Vector2(1, 1) }, uPr: { value: new THREE.Matrix4() } };
  const aoM = gec(`uniform sampler2D uB; uniform vec2 uTan; uniform float uYar; vec3 P(vec2 q,float d){ vec3 r=vec3((q*2.-1.)*uTan,-1.); return normalize(r)*d; }
    void main(){ vec4 b=texture(uB,u); float d=b.w; if(d>800.||b.z==0.){ o=vec4(1.,d,0.,1.); return; } vec3 p=P(u,d); vec3 n=vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy)))); float a=0.; float rot=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.283; float R1=uYar*(.35+.07*d);
    for(int i=0;i<10;i++){ float t=rot+float(i)*2.399; float r=R1*sqrt((float(i)+.5)/10.); vec2 q=u+vec2(cos(t),sin(t))*r/(-p.z)/uTan*.5; vec3 s=P(q,texture(uB,q).w); vec3 v=s-p; float l=length(v); a+=max(0.,dot(n,v/max(l,.0001))-.12)*smoothstep(R1*2.2,R1*.3,l); }
    a=clamp(1.-a/10.*2.3,0.,1.); o=vec4(a,d,0.,1.); }`, { ...K, uYar: { value: .55 } });
  const aoB = gec(`uniform sampler2D uX; uniform vec2 uY; void main(){ vec2 c=texture(uX,u).xy; float s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 q=texture(uX,u+uY*float(i)).xy; float k=exp(-abs(q.y-c.y)/max(.02,c.y*.02)); s+=q.x*k; w+=k; } o=vec4(s/w,c.y,0.,1.); }`, { uX: { value: null }, uY: { value: new THREE.Vector2() } });
  AO.texture.type = AO2.texture.type = THREE.HalfFloatType;
  const cizM = gec(`uniform sampler2D uA,uB,uAO; uniform vec2 uTan; uniform mat4 uPr; uniform vec3 uMur,uAOR,uSis,uHavR,uKamU; uniform vec4 uSisA,uHavA; uniform float uAOG,uCizG,uCizK,uKamH;
    vec3 yon(vec2 q){ return normalize(vec3((q*2.-1.)*uTan,-1.)); }
    void main(){ vec4 a=texture(uA,u), b=texture(uB,u); vec3 c=a.rgb; float em=a.a<.5?a.a*2.:0., ya=a.a>.5?(a.a-.5)*2.:0.; float d=b.w; vec2 px=1./vec2(${W}.,${H}.);
    if(ya>0.){ vec3 p=yon(u)*d; vec3 n=normalize(vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy))))); vec3 r=reflect(normalize(p),n); float st=.05*d+.03; vec3 q=p; float bul=0.; vec2 s=u; for(int i=0;i<22;i++){ q+=r*st; st*=1.24; vec4 h=uPr*vec4(q,1.); s=h.xy/h.w*.5+.5; if(s.x<0.||s.x>1.||s.y>1.||h.w<0.) break; float t=texture(uB,s).w; float l=length(q); if(t<l&&l-t<st*2.2+.25){ bul=1.; break; } } vec3 y=bul>.5?texture(uA,s).rgb:c; float ke=smoothstep(0.,.08,s.x)*smoothstep(1.,.92,s.x)*smoothstep(1.,.93,s.y); float fre=.35+.65*pow(1.-max(0.,dot(-normalize(p),n)),2.); c=mix(c,mix(y,c*y*1.7,.35),bul*ke*ya*fre); }
    float ao=texture(uAO,u).x; if(b.z>0.) c*=mix(vec3(1.),mix(uAOR,vec3(1.),smoothstep(.15,.95,ao)),uAOG*(1.-em));
    float id=floor(b.z), iw=fract(b.z); if(d<800.||true){ float kal=clamp(uCizK*7./max(d,1.),.75,2.1); vec2 e=px*kal*.75; vec4 p1=texture(uB,u+vec2(e.x,0.)),p2=texture(uB,u-vec2(e.x,0.)),p3=texture(uB,u+vec2(0.,e.y)),p4=texture(uB,u-vec2(0.,e.y));
      float li=0.; float gu=max(iw,max(max(fract(p1.z),fract(p2.z)),max(fract(p3.z),fract(p4.z)))); bool kab=b.z==0.&&d<800.;
      if(!kab){ float dm=min(d,min(min(p1.w,p2.w),min(p3.w,p4.w))); vec4 I=floor(vec4(p1.z,p2.z,p3.z,p4.z)); if(any(greaterThan(abs(I-id),vec4(.5)))) li=1.; vec2 dn=abs(p1.xy+p2.xy-2.*b.xy)+abs(p3.xy+p4.xy-2.*b.xy); li=max(li,smoothstep(.34,.62,dn.x+dn.y)); float lap=abs(p1.w+p2.w-2.*d)+abs(p3.w+p4.w-2.*d); li=max(li,smoothstep(.02,.05,lap/dm-.0)*step(.0,iw)); float f=1.-exp(-pow(max(0.,dm-uSisA.x)/uSisA.y,1.3)); f=clamp(f*uSisA.z,0.,uSisA.w); float uz=clamp(1.25-dm*.012,.32,1.); li*=gu*uCizG*uz*(1.-f*.8); vec3 mk=mix(c*.24,uMur,.62); c=mix(c,mix(mk,uSis,f*.6),li*(1.-em*.7)); } }
    if(uHavA.z>0.){ float wy=dot(yon(u),uKamU), f; if(d>800.) f=uHavA.z*.8*exp(-max(0.,wy)*7.)*(1.-em); else f=(1.-exp(-pow(max(0.,d-uHavA.x)/uHavA.y,1.15)))*uHavA.z*mix(1.,.5,clamp((uKamH+wy*d)/uHavA.w,0.,1.))*(1.-em*.45); c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),f*.6); c=mix(c,uHavR,f*.74); }
    o=vec4(c,em); }`, { ...K, uAO: { value: AO.texture }, uMur: U.uMur, uSis: U.uSis, uSisA: U.uSisA, uAOR: { value: V(.35, .3, .55) }, uAOG: { value: .9 }, uCizG: { value: 1 }, uCizK: { value: 1 }, uHavA: U.uHavA, uHavR: U.uHavR, uKamU: { value: V(0, 1, 0) }, uKamH: { value: 1 } });
  // Hacimsel ışık: gölge haritası boyunca ışın yürüyüşü (tozlu, kalıplı) + noktasal ışık haleleri; 1/4 çözünürlük, derinliğe saygılı yumuşatma
  const hacU = { ...U, ...K, uKM: { value: new THREE.Matrix4() }, uHacR: { value: V(1, 1, 1) }, uHacA: { value: new THREE.Vector4(.3, 6, .5, 1) }, uHacN: { value: .25 }, uGM2: U.uGM };
  const hacM = gec(ORT + `uniform sampler2D uB; uniform vec2 uTan; uniform mat4 uKM; uniform vec3 uHacR; uniform vec4 uHacA; uniform float uHacN; float n3(vec3 p){ float a=_v(p.xy+p.z*.7),b=_v(p.zy*1.1+p.x*.6+7.); return a*b*1.9+.05; }
    void main(){ float D=texture(uB,u).w; vec3 r=normalize(mat3(uKM)*vec3((u*2.-1.)*uTan,-1.)), k=uKM[3].xyz; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float L=min(D,uHacA.y*3.2), s=L/22., a=0.; vec3 to=vec3(uT*.11,-uT*.05,uT*.07);
      for(int i=0;i<22;i++){ vec3 p=k+r*s*(float(i)+j); vec4 q=uGM*vec4(p,1.); vec3 z=q.xyz/q.w*.5+.5; float g=.45; vec2 m=abs(z.xy*2.-1.); float ic=max(m.x,m.y); if(uGVar>.5&&ic<1.&&z.z<1.) g=mix(texture(uGH,vec3(z.xy,z.z-.002)),.45,smoothstep(.8,1.,ic)); a+=g*mix(1.,gobo(p),min(1.,uGob.w*1.3))*mix(1.,n3((p+to)*uHacA.w),.65); }
      float c=dot(r,uL), g=uHacA.z, ph=mix(1.,(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.55+.35,.8); vec3 o3=uHacR*min(1.6,ph)*(a/22.)*uHacA.x*(1.-exp(-L/uHacA.y*1.1));
      for(int i=0;i<4;i++){ if(uNR[i].w<=0.) continue; vec3 q=uNP[i].xyz-k; float b=dot(q,r), h=max(.12*uNP[i].w*.3,sqrt(max(0.,dot(q,q)-b*b))); float I=(atan((min(D,60.)-b)/h)-atan(-b/h))/h; o3+=uNR[i].rgb*uNR[i].w*I*uNP[i].w*.018*uHacN*mix(1.,n3((uNP[i].xyz+r*b+to)*1.6),.4)*smoothstep(1.15,.2,h/uNP[i].w); }
      o=vec4(o3,min(D,900.)); }`, hacU);
  const hacB = gec(`uniform sampler2D uX; uniform vec2 uY; void main(){ vec4 c=texture(uX,u); vec3 s=vec3(0.); float w=0.; for(int i=-3;i<=3;i++){ vec4 q=texture(uX,u+uY*float(i)); float k=exp(-abs(q.a-c.a)/max(.04,c.a*.06))*(1.-abs(float(i))*.18); s+=q.rgb*k; w+=k; } o=vec4(s/w,c.a); }`, { uX: { value: null }, uY: { value: new THREE.Vector2() } });
  const hacK = gec(`uniform sampler2D uX,uB; void main(){ float d=min(texture(uB,u).w,900.); vec2 e=vec2(${4 / W},${4 / H})*.5; vec3 s=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec4 q=texture(uX,u+e*vec2(i%2==0?-1.:1.,i<2?-1.:1.)); float k=1./(.02+abs(q.a-d)/max(.2,d*.08)); s+=q.rgb*k; w+=k; } s/=w; o=vec4(s,min(.6,dot(s,vec3(.33))*.45)); }`, { uX: { value: null }, uB: K.uB });
  hacK.transparent = true; hacK.blending = THREE.CustomBlending; hacK.blendSrc = THREE.OneFactor; hacK.blendDst = THREE.OneMinusSrcAlphaFactor; hacK.blendSrcAlpha = THREE.ZeroFactor; hacK.blendDstAlpha = THREE.OneFactor;
  // Mercek: işaretli karışıklık dairesi (+uzak, −yakın) yarı çözünürlükte; yerel yarıçapa göre yoğunlaşan disk, parlak noktalar bokeh, köşede kedi gözü
  const COC = `uniform vec4 uD; float coc(float d){ return d>uD.x?min(uD.w,(d-uD.x)/d*uD.y):-min(uD.w,(uD.x-d)/d*uD.z); }`;
  const dofH = gec(`uniform sampler2D uX,uB; ${COC} void main(){ o=vec4(texture(uX,u).rgb,coc(texture(uB,u).w)); }`, { uX: { value: null }, uB: K.uB, uD: { value: new THREE.Vector4(5, 0, 0, 0) } });
  const dofM = gec(`uniform sampler2D uX; uniform vec4 uD;
    void main(){ vec4 m=textureLod(uX,u,0.); float c0=m.a, en=abs(c0), mx=uD.w; vec2 px=1./vec2(${W}.,${H}.); for(int i=0;i<10;i++){ float t=float(i)*2.39996; en=max(en,-textureLod(uX,u+vec2(cos(t),sin(t))*mx*sqrt((float(i)+.5)/10.)*px,1.).a); } if(en<.6){ o=vec4(m.rgb,0.); return; }
      float R=min(mx,en+.5), lod=clamp(log2(R/7.),0.,2.2), w=0.; vec3 s=vec3(0.); vec2 ke=(u-.5)*1.15;
      for(int i=0;i<32;i++){ float q=sqrt((float(i)+.5)/32.), t=float(i)*2.39996; vec2 e=vec2(cos(t),sin(t))*q; if(length(e+ke)>1.28) continue; vec4 z=textureLod(uX,u+e*R*px,lod); float c=abs(z.a), r=q*R; if(z.a>c0) c=min(c,abs(c0)*1.5); float k=smoothstep(r-1.6,r+1.6,c)*(.8+.45*q); float l=max(z.r,max(z.g,z.b)); k*=1.+6.*l*l*l*l*l*l; s+=z.rgb*k; w+=k; }
      o=w>0.?vec4(s/w,0.):vec4(m.rgb,0.); }`, { uX: { value: null }, uD: dofH.uniforms.uD });
  const dofK = gec(`uniform sampler2D uX,uY,uB; ${COC}
    void main(){ float d=texture(uB,u).w, c=abs(coc(d)); vec2 px=1./vec2(${W}.,${H}.); float w=smoothstep(.6,2.4,c); if(w<1.&&uD.z>0.){ float y=0.; for(int i=0;i<10;i++){ float a=float(i)*2.39996+.3, r=uD.w*sqrt((float(i)+.5)/10.); float e=texture(uB,u+vec2(cos(a),sin(a))*r*px).w; if(e<d-.02*d) y+=smoothstep(r-1.6,r+1.6,-coc(e)); } w=max(w,min(1.,y/5.)); } vec4 k=texture(uX,u); o=w>0.?vec4(mix(k.rgb,texture(uY,u).rgb,w),k.a*(1.-w*.5)):k; }`, { uX: { value: null }, uY: { value: null }, uB: K.uB, uD: dofH.uniforms.uD });
  const parM = gec(`uniform sampler2D uX; uniform float uE; void main(){ vec2 p=.5/vec2(${W / 4}.,${H / 4}.); vec4 s=(texture(uX,u+p)+texture(uX,u-p)+texture(uX,u+vec2(p.x,-p.y))+texture(uX,u+vec2(-p.x,p.y)))*.25; float l=max(s.r,max(s.g,s.b)); o=vec4(s.rgb*(s.a*1.25+smoothstep(uE,1.2,l)*.16),1.); }`, { uX: { value: null }, uE: { value: .86 } });
  const bulM = gec(`uniform sampler2D uX; uniform vec2 uY; void main(){ vec3 s=texture(uX,u).rgb*.2; float w[4]=float[4](.17,.12,.07,.04); for(int i=1;i<5;i++) s+=(texture(uX,u+uY*float(i)*1.4).rgb+texture(uX,u-uY*float(i)*1.4).rgb)*w[i-1]; o=vec4(s,1.); }`, { uX: { value: null }, uY: { value: new THREE.Vector2() } });
  // Opaklar önden arkaya: küçük ve yakın önce, zemin/duvar gibi büyük kabuklar en son (üst üste boyama azalır)
  { const uz = q => { const b = q.geometry.boundingSphere; return q.z + (b ? Math.min(400, b.radius * q.object.matrixWorld.getMaxScaleOnAxis()) * .02 : 0); }; R.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || uz(a) - uz(b) || a.id - b.id); }
  const sonM = gec(`uniform sampler2D uX,uP,uQ; uniform float uPar,uVin,uGren,uT,uDoy,uKon; uniform vec3 uVR,uTon; vec3 X(vec2 q){ return texture(uX,q).rgb; } float l(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
    void main(){ vec2 p=1./vec2(${FW}.,${FH}.); vec3 m=X(u); float a=l(X(u+vec2(-p.x,-p.y)*.75)),b=l(X(u+vec2(p.x,-p.y)*.75)),c=l(X(u+vec2(-p.x,p.y)*.75)),d=l(X(u+vec2(p.x,p.y)*.75)),e=l(m); float mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d))); if(mx-mn>.05){ vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03,.008); float s=1./(min(abs(g.x),abs(g.y))+r); g=clamp(g*s,-7.,7.)*p; vec3 A=.5*(X(u+g*(1./3.-.5))+X(u+g*(2./3.-.5))); vec3 B=A*.5+.25*(X(u-g*.5)+X(u+g*.5)); float z=l(B); m=(z<mn||z>mx)?A:B; }
    { vec2 q=u-.5; float k=smoothstep(.22,.75,dot(q,q)*2.); if(k>.01){ vec2 f=q*k*.0016; m.r=mix(m.r,X(u+f).r,.85); m.b=mix(m.b,X(u-f).b,.85); } }
    m+=(texture(uP,u).rgb*.75+texture(uQ,u).rgb*.6)*uPar; { vec3 y=max(m-.8,0.); m=min(m,vec3(.8))+.2*(1.-exp(-y*5.)); } m=mix(vec3(l(m)),m,uDoy); m=(m-.5)*uKon+.5; m*=uTon; vec2 q=(u-.5)*vec2(1.25,1.); m=mix(m,m*uVR,smoothstep(.32,.95,length(q)*1.25)*uVin); float n=fract(sin(dot(gl_FragCoord.xy+uT*71.,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(m+n*uGren,1.); }`, { uX: { value: null }, uP: { value: B1.texture }, uQ: { value: B3.texture }, uPar: { value: .9 }, uVin: { value: .55 }, uVR: { value: V(.3, .25, .5) }, uGren: { value: .018 }, uT: U.uT, uDoy: { value: 1.04 }, uKon: { value: 1.02 }, uTon: { value: V(1, 1, 1) } });
  // ---- Saydamlar: derinliği kendisi sınar (yumuşak kesişme)
  const SFX = `uniform sampler2D uB; uniform float uYum; float gor(float d){ float z=texture(uB,gl_FragCoord.xy/vec2(${FW}.,${FH}.)).w; return clamp((z-d)/uYum+.0,0.,1.); }`;
  const SG = { uGec: { value: 0 }, uMer: { value: new THREE.Vector4(1, 0, 0, 0) } }; // mercek geçişi: net düzlemdeki saydamlar (cam, buhar) bulanıklıktan sonra çizilir
  function saydam(renk, o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: o.topla ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: o.topla ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, defines: o.doku ? { DOKU: 1 } : {}, vertexShader: `out vec3 vP,vN; out vec2 vU; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: ORT + SFX + `in vec3 vP,vN; in vec2 vU; out vec4 o; uniform vec3 uR; uniform float uAl,uFre,uSisK,uGec; uniform vec4 uDeg,uMer; uniform sampler2D uDoku; void main(){ vec4 c=vec4(uR,uAl);
  #ifdef DOKU
  vec4 t=texture(uDoku,vU); c*=vec4(t.rgb/max(t.a,.001),t.a);
  #endif
  float g=uDeg.z>.5?smoothstep(uDeg.x,uDeg.y,vU.y):1.; c.a*=g; if(uFre!=0.){ float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP))); c.a*=uFre>0.?mix(.12,1.,pow(f,uFre)):pow(1.-f,-uFre); } c.a*=gor(distance(vP,cameraPosition)); c.rgb=mix(c.rgb,uSis,sis(vP)*uSisK); if(uHavA.z>0.){ float f=havaF(distance(vP,cameraPosition),vP.y); if(uSisK>0.) c.rgb=hava(c.rgb,f*uSisK); else c.a*=1.-f*.55; } if(uGec>.5){ float d=distance(vP,cameraPosition), q=(d-uMer.x)/d, cc=abs(clamp(q*(q<0.?uMer.z:uMer.y),-uMer.w,uMer.w)), nt=1.-smoothstep(.8,3.5,cc); c.a*=uGec<1.5?1.-nt:nt; } if(c.a<.003) discard; o=vec4(c.rgb,c.a); }`,
    uniforms: { ...U, uGec: SG.uGec, uMer: SG.uMer, uB: K.uB, uYum: { value: o.yum ?? .05 }, uR: { value: renk3(renk) }, uAl: { value: o.a ?? .3 }, uFre: { value: o.fre || 0 }, uSisK: { value: o.topla ? 0 : (o.sis ?? 1) }, uDeg: { value: new THREE.Vector4(...(o.deg ? [o.deg[0], o.deg[1], 1, 0] : [0, 1, 0, 0])) }, uDoku: { value: o.doku || null } } }); }
  const gKam = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 120), T = { ms: 0 };
  // Su aynası: kamera düzlemin altına yansıtılır, su seviyesinin altı eğik yakın düzlemle kırpılır
  const yKam = new THREE.PerspectiveCamera(), yQ = new THREE.Vector4(), yC = new THREE.Vector4();
  function ayna(m, sahne, kam) { const h = m.getWorldPosition(V(0, 0, 0)).y, P = kam.position; if (P.y <= h + .01) return 0; const f = V(0, 0, -1).applyQuaternion(kam.quaternion), up = V(0, 1, 0).applyQuaternion(kam.quaternion); yKam.position.set(P.x, 2 * h - P.y, P.z); yKam.up.set(up.x, -up.y, up.z); yKam.lookAt(P.x + f.x, 2 * h - P.y - f.y, P.z + f.z); yKam.near = kam.near; yKam.far = kam.far; yKam.updateMatrixWorld(); yKam.projectionMatrix.copy(kam.projectionMatrix); m.material.uniforms.uYM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(yKam.projectionMatrix).multiply(yKam.matrixWorldInverse);
    const pl = new THREE.Plane(V(0, 1, 0), -(h - .004)).applyMatrix4(yKam.matrixWorldInverse), e = yKam.projectionMatrix.elements; yC.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); yQ.set((Math.sign(yC.x) + e[8]) / e[0], (Math.sign(yC.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); yC.multiplyScalar(2 / yC.dot(yQ)); e[2] = yC.x; e[6] = yC.y; e[10] = yC.z + 1; e[14] = yC.w; yKam.projectionMatrixInverse.copy(yKam.projectionMatrix).invert();
    const dp = U.uDPP.value; U.uDPP.value *= 2; R.setRenderTarget(YS); R.setClearColor(0, 0); R.clear(); R.render(gokSahne, yKam); R.clearDepth(); R.render(sahne, yKam); U.uDPP.value = dp; return 1; }
  // Kare çizimi. sahne: opak; say: saydam; ayar: uygulanmış genel değişkenler
  function ciz(sahne, say, kam, o) {
    kam.updateMatrixWorld(); kam.updateProjectionMatrix(); const th = Math.tan(kam.fov * Math.PI / 360); U.uDPP.value = 2 * th / H; K.uTan.value.set(th * kam.aspect, th); K.uPr.value.copy(kam.projectionMatrix); hacU.uKM.value.copy(kam.matrixWorld); { const e = kam.matrixWorldInverse.elements; cizM.uniforms.uKamU.value.set(e[4], e[5], e[6]); cizM.uniforms.uKamH.value = kam.position.y; } sahne.updateMatrixWorld(); say.updateMatrixWorld();
    const g = o.golge; if (!T.haz) { T.haz = 1; R.setRenderTarget(GH); R.clear(); } U.uGVar.value = g ? 1 : 0; if (g) { const L3 = U.uL.value; gKam.left = gKam.bottom = -g.r; gKam.right = gKam.top = g.r; gKam.far = g.uz * 2; gKam.position.set(...g.m).addScaledVector(L3, g.uz); gKam.up.set(0, Math.abs(L3.y) > .98 ? 0 : 1, Math.abs(L3.y) > .98 ? 1 : 0); gKam.lookAt(...g.m); gKam.updateMatrixWorld(); gKam.updateProjectionMatrix(); U.uGobM.value.copy(gKam.matrixWorldInverse); U.uGM.value.multiplyMatrices(gKam.projectionMatrix, gKam.matrixWorldInverse); const kapali = []; sahne.traverseVisible(m => { if (m.isMesh && m.userData.golgesiz) kapali.push(m); }); kapali.forEach(m => m.visible = false); sahne.overrideMaterial = golgeMal; const uv = U.uGH.value; U.uGH.value = null; R.setRenderTarget(GH); R.clear(); R.render(sahne, gKam); sahne.overrideMaterial = null; U.uGH.value = uv; kapali.forEach(m => m.visible = true); }
    const sular = [], gizli = []; sahne.traverseVisible(m => { if (m.isMesh && m.material.userData.su) sular.push(m); }); { const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); for (let i = sular.length; i--;) if (!fr.intersectsObject(sular[i])) { sular[i].visible = false; gizli.push(sular[i]); sular.splice(i, 1); } } if (sular.length) { sular.forEach(m => m.visible = false); ayna(sular[0], sahne, kam); for (let i = 1; i < sular.length; i++) sular[i].material.uniforms.uYM.value.copy(sular[0].material.uniforms.uYM.value); sular.forEach(m => m.visible = true); }
    R.setRenderTarget(G); R.setClearColor(0, 0); R.clear(); gokKure.visible = true; R.render(gokSahne, kam); R.clearDepth(); R.render(sahne, kam);
    if (o.ao !== 0) { kos(aoM, AO); aoB.uniforms.uX.value = AO.texture; aoB.uniforms.uY.value.set(2.2 / W, 0); kos(aoB, AO2); aoB.uniforms.uX.value = AO2.texture; aoB.uniforms.uY.value.set(0, 2.2 / H); kos(aoB, AO); } cizM.uniforms.uAOG.value = o.ao === 0 ? 0 : (o.ao ?? .9);
    gizli.forEach(m => m.visible = true); kos(cizM, C1); if (say.children.length) { SG.uGec.value = o.net ? 1 : 0; if (o.net) SG.uMer.value.set(...o.net); R.setRenderTarget(C1); R.render(say, kam); }
    if (o.hacim) { const h = o.hacim; hacU.uHacR.value.copy(h.renk); hacU.uHacA.value.set(h.guc, h.uz || (g ? g.r : 8), h.yon ?? .55, h.toz ?? .9); hacU.uHacN.value = h.nokta ?? .5; kos(hacM, HA); hacB.uniforms.uX.value = HA.texture; hacB.uniforms.uY.value.set(4 / W, 0); kos(hacB, HB); hacB.uniforms.uX.value = HB.texture; hacB.uniforms.uY.value.set(0, 4 / H); kos(hacB, HA); hacK.uniforms.uX.value = HA.texture; kos(hacK, C1); }
    let X = C1; if (o.net) { dofH.uniforms.uX.value = C1.texture; dofH.uniforms.uD.value.set(...o.net); kos(dofH, YO); dofM.uniforms.uX.value = YO.texture; kos(dofM, YD); dofK.uniforms.uX.value = C1.texture; dofK.uniforms.uY.value = YD.texture; kos(dofK, C2); X = C2; if (say.children.length) { SG.uGec.value = 2; R.setRenderTarget(C2); R.render(say, kam); } }
    parM.uniforms.uX.value = X.texture; kos(parM, B1); const bl = (a, b, s) => { bulM.uniforms.uX.value = a.texture; bulM.uniforms.uY.value.set(s / W, 0); kos(bulM, b); bulM.uniforms.uX.value = b.texture; bulM.uniforms.uY.value.set(0, s / H); kos(bulM, a); }; bl(B1, B2, 4); parM.uniforms.uE.value = 9; const e0 = parM.uniforms.uE.value; bulM.uniforms.uX.value = B1.texture; bulM.uniforms.uY.value.set(8 / W, 0); kos(bulM, B3); bl(B3, B4, 16); parM.uniforms.uE.value = o.parE ?? .9;
    sonM.uniforms.uX.value = X.texture; kos(sonM, null); return tuval;
  }
  return { R, U, tuval, mal, kabuk, saydam, su, ciz, gokU, sonU: sonM.uniforms, cizU: cizM.uniforms, aoU: aoM.uniforms };
})();
