// Analisa permainan memakai Stockfish.js (GPLv3): https://github.com/nmrugg/stockfish.js
(function(){
  const wadah=document.createElement('div');
  wadah.style.cssText='background:#2e2470;border-radius:10px;padding:10px;margin:8px 0;text-align:center';
  wadah.innerHTML='<button id="mulaiA" style="border:2px solid #fff">🔍 Analisa permainan</button><div id="hasilA"></div><div id="navA" hidden><button>⏮</button> <button>◀</button> <button>▶</button> <button>Tutup</button></div><small>Mesin: <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a> (GPLv3)</small>';
  document.querySelector('.riwayat').before(wadah);
  const gaya=document.createElement('style');
  gaya.textContent='body{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}'+
    '#papan{container-type:inline-size;aspect-ratio:1;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr))}'+
    '#papan div{aspect-ratio:auto;min-width:0;min-height:0;font-size:9cqw}'+
    '.aksi button,#mulaiA{min-height:52px;font-size:17px}#mulaiA{width:100%}'+
    '#navA{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;margin:10px 0}#navA[hidden]{display:none}'+
    '#navA button{min-height:56px;font-size:22px;background:#5f4bc4}#navA button:last-child{font-size:16px}'+
    '#hasilA{min-height:64px;margin-top:8px}';
  document.head.appendChild(gaya);
  const hasil=$('hasilA'), nav=$('navA'), tulis=t=>hasil.textContent=t;
  let mesin, data=[], posisi=[], ke=0, sibuk=false;
  const nama=i=>'abcdefgh'[i%8]+(8-(i>>3));
  const petak=t=>(8-t[1])*8+'abcdefgh'.indexOf(t[0]);
  function fen(s){
    const baris=[];
    for(let r=0;r<8;r++){
      let t='',n=0;
      for(let c=0;c<8;c++){
        const b=s.p[r*8+c];
        if(!b){n++;continue;}
        t+=(n||'')+(b[0]==='w'?b[1]:b[1].toLowerCase());n=0;
      }
      baris.push(t+(n||''));
    }
    const hak=(raja,benteng,w)=>s.rokade[raja]&&s.rokade[benteng]&&s.p[raja]===w+'K'&&s.p[benteng]===w+'R';
    const rok=(hak(60,63,'w')?'K':'')+(hak(60,56,'w')?'Q':'')+(hak(4,7,'b')?'k':'')+(hak(4,0,'b')?'q':'');
    return baris.join('/')+' '+s.giliran+' '+(rok||'-')+' '+(s.ep<0?'-':nama(s.ep))+' 0 1';
  }
  function tanyaMesin(s){
    if(!semua(s).length)return Promise.resolve({skor:skak(s.p,s.giliran)?-1000:0,saran:''});
    return new Promise((selesai,gagal)=>{
      let skor=0;
      mesin.onmessage=e=>{
        const m=String(e.data), x=m.match(/score (cp|mate) (-?\d+)/);
        if(x)skor=x[1]==='cp'?Math.max(-1000,Math.min(1000,+x[2])):(+x[2]>0?1000:-1000);
        if(m.startsWith('bestmove'))selesai({skor:skor,saran:m.split(' ')[1]});
      };
      mesin.onerror=gagal;
      mesin.postMessage('position fen '+fen(s));
      mesin.postMessage('go depth 12');
    });
  }
  function tampil(){
    const s=posisi[ke], d=data[ke-1];
    kotak.forEach((k,i)=>{
      k.textContent='';
      k.classList.remove('pilih','boleh','skak');
      if(s.p[i]){
        const b=document.createElement('span');
        b.className=s.p[i][0]==='w'?'putih':'hitam';
        b.textContent=simbol[s.p[i][1]]+'\uFE0E';
        k.appendChild(b);
      }
    });
    if(!d){tulis('Posisi awal. Tekan ▶');return;}
    const awalP=posisi[ke-1];
    const pindahan=s.p.map((b,i)=>i).filter(i=>s.p[i]&&s.p[i][0]===awalP.giliran&&s.p[i]!==awalP.p[i]);
    const tujuan=pindahan.find(i=>s.p[i][1]==='K');
    const t=tujuan===undefined?pindahan[0]:tujuan;
    const [simbolL,warna]={'Terbaik':['★','#1c7ed6'],'Bagus':['✓','#2f9e44'],'Kurang tepat ?!':['?!','#f08c00'],'Kesalahan ?':['?','#e8590c'],'Blunder ??':['??','#e03131']}[d.label];
    const tanda=document.createElement('b');
    tanda.textContent=simbolL;
    tanda.style.cssText='position:absolute;top:0;right:0;z-index:1;min-width:20px;height:20px;padding:0 2px;border-radius:10px;border:2px solid #fff;font:bold 12px/20px system-ui;text-align:center;color:#fff;background:'+warna;
    kotak[t].appendChild(tanda);
    let teks=Math.ceil(ke/2)+(ke%2?'. ':'... ')+g.riwayat[ke-1]+' : '+d.label;
    if(d.saran){
      const a=petak(d.saran.slice(0,2)), b=petak(d.saran.slice(2,4));
      kotak[a].classList.add('pilih');kotak[b].classList.add('boleh');
      teks+='. Saran: '+nama(a)+' ke '+nama(b)+' (kuning ke hijau, dari posisi sebelumnya)';
    }
    tulis(teks);
  }
  $('mulaiA').onclick=async()=>{
    if(sibuk)return;
    if(!g.lalu||!g.lalu.length){tulis('Belum ada langkah');return;}
    if(!g.selesai){
      if(!confirm('Akhiri permainan untuk dianalisa?'))return;
      g.selesai='Permainan diakhiri';versi++;simpan();gambar();
    }
    sibuk=true;const v=versi;
    try{
      mesin=mesin||new Worker('stockfish-19-lite-single.js');
      mesin.postMessage('uci');
      posisi=g.lalu.map(x=>x.s).concat(g.s);
      const nilaiP=[];
      for(let i=0;i<posisi.length;i++){
        tulis('Menganalisa '+(i+1)+' dari '+posisi.length+'...');
        nilaiP.push(await tanyaMesin(posisi[i]));
        if(v!==versi){tulis('');return;}
      }
      data=g.lalu.map((x,i)=>{
        const rugi=nilaiP[i].skor+nilaiP[i+1].skor, s=posisi[i], t=posisi[i+1];
        const saran=nilaiP[i].saran;
        const sama=saran&&!s.p[petak(saran.slice(2,4))].startsWith(s.giliran)&&jalan(s,petak(saran.slice(0,2)),petak(saran.slice(2,4)),(saran[4]||'q').toUpperCase()).p.join()===t.p.join();
        const label=sama?'Terbaik':rugi>=200?'Blunder ??':rugi>=100?'Kesalahan ?':rugi>=50?'Kurang tepat ?!':'Bagus';
        return {label:label,saran:sama?'':saran};
      });
      ke=0;nav.hidden=false;tampil();
    }catch(e){mesin=null;tulis('Mesin gagal dimuat. Cek file Stockfish di repository.');}
    finally{sibuk=false;}
  };
  const t=nav.querySelectorAll('button');
  t[0].onclick=()=>{ke=0;tampil();};
  t[1].onclick=()=>{ke=Math.max(0,ke-1);tampil();};
  t[2].onclick=()=>{ke=Math.min(data.length,ke+1);tampil();};
  t[3].onclick=()=>{nav.hidden=true;tulis('');gambar();};
  const asli=gambar;
  gambar=function(){asli();if(!sibuk){nav.hidden=true;tulis('');}};
})();
