// Placeholder "murals" painted on buildings and rooms, shown until real photos are uploaded.
function rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=> (s=s*16807%2147483647)/2147483647;}
function blob(r,cx,cy,rad,pts=7){let a=[];for(let i=0;i<pts;i++){const t=i/pts*Math.PI*2,rr=rad*(0.6+r()*0.6);a.push([cx+Math.cos(t)*rr,cy+Math.sin(t)*rr]);}
 let d=`M${(a[0][0]+a[pts-1][0])/2},${(a[0][1]+a[pts-1][1])/2}`;for(let i=0;i<pts;i++){const p=a[i],n=a[(i+1)%pts];d+=` Q${p[0]},${p[1]} ${(p[0]+n[0])/2},${(p[1]+n[1])/2}`;}return d+'Z';}
function mural(seed,pal,opts={}){const r=rng(seed*9301+49297),W=800,H=opts.h||600;const pick=()=>pal[Math.floor(r()*pal.length)];
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">`;
 s+=`<defs><filter id="n${seed}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${seed}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
 <linearGradient id="g${seed}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs>`;
 s+=`<rect width="${W}" height="${H}" fill="url(#g${seed})"/>`;
 const style=opts.style||Math.floor(r()*4);
 if(style===0){for(let i=0;i<6;i++)s+=`<path d="${blob(r,r()*W,r()*H,120+r()*220)}" fill="${pick()}" opacity="${.75+r()*.25}"/>`;
  for(let i=0;i<5;i++)s+=`<circle cx="${r()*W}" cy="${r()*H}" r="${20+r()*70}" fill="${pick()}"/>`;}
 if(style===1){for(let i=0;i<14;i++){const y=i*H/13;s+=`<path d="M-20 ${y} C ${W*.3} ${y-80*r()}, ${W*.6} ${y+120*r()}, ${W+20} ${y-40}" stroke="${pick()}" stroke-width="${18+r()*40}" fill="none" stroke-linecap="round"/>`;}
  s+=`<circle cx="${W*.65}" cy="${H*.4}" r="${H*.28}" fill="${pick()}"/><circle cx="${W*.65}" cy="${H*.4}" r="${H*.16}" fill="${pick()}"/>`;}
 if(style===2){for(let i=0;i<9;i++){const x=r()*W,y=r()*H,w=80+r()*260,h=80+r()*260;s+=`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" fill="${pick()}" transform="rotate(${(r()-.5)*40} ${x} ${y})"/>`;}
  for(let i=0;i<3;i++)s+=`<path d="M${r()*W} 0 L${r()*W} ${H} L${r()*W} ${H}Z" stroke="${pick()}" stroke-width="10" fill="none"/>`;}
 if(style===3){s+=`<path d="M0 ${H*.65} Q ${W*.25} ${H*.45} ${W*.5} ${H*.62} T ${W} ${H*.55} V ${H} H0Z" fill="${pick()}"/>`;
  s+=`<path d="M0 ${H*.8} Q ${W*.3} ${H*.7} ${W*.55} ${H*.82} T ${W} ${H*.75} V ${H} H0Z" fill="${pick()}"/>`;
  s+=`<circle cx="${W*(.2+r()*.6)}" cy="${H*.3}" r="${70+r()*60}" fill="${pick()}"/>`;
  for(let i=0;i<4;i++)s+=`<path d="${blob(r,r()*W,H*.2+r()*H*.3,40+r()*60,6)}" fill="${pick()}" opacity=".9"/>`;
  for(let i=0;i<30;i++)s+=`<circle cx="${r()*W}" cy="${r()*H*.5}" r="${2+r()*5}" fill="#fff" opacity=".8"/>`;}
 s+=`<rect width="${W}" height="${H}" filter="url(#n${seed})"/>`;
 if(opts.wall){ // brick-wall texture overlay
  let b='';for(let y=0;y<H;y+=24){const off=(y/24)%2?0:40;for(let x=-off;x<W;x+=80)b+=`<rect x="${x}" y="${y}" width="80" height="24" fill="none" stroke="#000" stroke-opacity=".10" stroke-width="2"/>`;}s+=b;}
 return s+'</svg>';}
function inner(seed,pal,style,x,y,w,h,paint){let s=mural(seed,pal,{style,h:600});
 s=s.replace(/^<svg[^>]*>/,`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">`);
 if(paint){s=s.replace('<rect width="800"',`<g filter="url(#pp${seed})"><rect width="800"`).replace(/<\/svg>$/,'</g></svg>');
  s=s.replace('</defs>',`<filter id="pp${seed}"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="28"/></filter></defs>`);}
 return s;}
function facade(seed,pal,o={}){const r=rng(seed*7+3),W=800,H=600;const sky=o.sky||['#BFD6F2','#EAF2FB'];const tone=o.tone||'#C9C3B8',tone2=o.tone2||'#A8A096';
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><defs><linearGradient id="sk${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
 <linearGradient id="sh${seed}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`;
 s+=`<rect width="${W}" height="${H}" fill="url(#sk${seed})"/>`;
 // distant skyline
 for(let x=-20;x<W;x+=60+r()*50){const h=120+r()*180;s+=`<rect x="${x}" y="${470-h}" width="${50+r()*50}" height="${h}" fill="${sky[0]}" opacity=".9" style="filter:brightness(.82)"/>`;}
 const mx=o.left?60:200+r()*120,mw=o.w||420,mtop=o.top||90;
 // neighbour building with windows
 const nx=mx+mw,nw=W-nx+20;s+=`<rect x="${nx}" y="${mtop+40}" width="${nw}" height="${520-mtop}" fill="${tone}"/>`;
 for(let yy=mtop+70;yy<470;yy+=58)for(let xx=nx+22;xx<W;xx+=52)s+=`<rect x="${xx}" y="${yy}" width="28" height="38" fill="#2B3448" opacity=".75"/><rect x="${xx}" y="${yy}" width="28" height="5" fill="#fff" opacity=".35"/>`;
 if(mx>40){s+=`<rect x="-10" y="${mtop+80}" width="${mx+10}" height="${520-mtop}" fill="${tone2}"/>`;for(let yy=mtop+110;yy<470;yy+=58)for(let xx=10;xx<mx-20;xx+=50)s+=`<rect x="${xx}" y="${yy}" width="26" height="36" fill="#2B3448" opacity=".7"/>`;}
 // mural wall
 s+=`<rect x="${mx}" y="${mtop}" width="${mw}" height="${520-mtop}" fill="${tone}"/>`;
 s+=inner(seed,pal,o.style,mx,mtop,mw,520-mtop,o.paint);
 s+=`<rect x="${mx}" y="${mtop}" width="${mw}" height="${520-mtop}" fill="url(#sh${seed})"/><rect x="${mx-4}" y="${mtop-8}" width="${mw+8}" height="10" fill="${tone2}"/>`;
 // ground
 s+=`<rect y="520" width="${W}" height="80" fill="#8E949E"/><rect y="520" width="${W}" height="8" fill="#B5BAC2"/><rect y="560" width="${W}" height="40" fill="#5E6470"/>`;
 // people for scale
 for(let i=0;i<3;i++){const px=mx+40+r()*(mw-80),c=['#1D2433','#3A3F4D','#C04A3A','#2E5BBA'][i%4];s+=`<g transform="translate(${px},0)"><circle cx="0" cy="${488}" r="6" fill="#1D2433"/><rect x="-6" y="495" width="12" height="20" rx="4" fill="${c}"/><rect x="-5" y="513" width="4" height="12" fill="#1D2433"/><rect x="1" y="513" width="4" height="12" fill="#1D2433"/></g>`;}
 // tree
 if(o.tree!==false){const tx=o.left?W-80:60;s+=`<rect x="${tx-4}" y="460" width="8" height="62" fill="#4A3B2E"/><circle cx="${tx}" cy="440" r="34" fill="#4C6B4F"/><circle cx="${tx+18}" cy="455" r="24" fill="#5B7D5E"/>`;}
 return s+'</svg>';}
function room(seed,pal,o={}){const W=800,H=600;const wall=o.wall||'#EDEAE4',floor=o.floor||'#C8B49A';
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">`;
 s+=`<rect width="${W}" height="${H}" fill="${wall}"/>`;
 s+=inner(seed,pal,o.style,0,0,W,440,o.paint);
 s+=`<rect y="440" width="${W}" height="160" fill="${floor}"/><rect y="436" width="${W}" height="8" fill="#fff" opacity=".7"/><rect y="440" width="${W}" height="30" fill="#000" opacity=".08"/>`;
 // bench + plant
 s+=`<rect x="250" y="470" width="300" height="20" rx="4" fill="#3B3226"/><rect x="270" y="488" width="10" height="50" fill="#3B3226"/><rect x="520" y="488" width="10" height="50" fill="#3B3226"/>`;
 s+=`<path d="M660 540 L700 540 L694 600 L666 600Z" fill="#E7E2D8"/><path d="M680 540 C 640 470, 620 470, 640 440 M680 540 C 690 460, 700 440, 690 410 M680 540 C 720 480, 740 470, 730 445" stroke="#4C6B4F" stroke-width="10" fill="none" stroke-linecap="round"/>`;
 s+=`<g transform="translate(140,0)"><circle cx="0" cy="430" r="13" fill="#2A2A2A"/><rect x="-14" y="445" width="28" height="55" rx="10" fill="#2E5BBA"/><rect x="-11" y="497" width="9" height="40" fill="#222"/><rect x="2" y="497" width="9" height="40" fill="#222"/></g>`;
 return s+'</svg>';}
export { facade, room };
