
// Main online lewat ruang pribadi (Firebase)
(function(){
  const config={apiKey:"AIzaSyD6pofjwqeLCmTHBpJ2mQyK7DX-QTEV5mI",authDomain:"seruukita.firebaseapp.com",databaseURL:"https://seruukita-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"seruukita",appId:"1:486250417287:web:558e93db4c13f7767a3c22"};
  const panel=document.createElement('div');
  panel.style.cssText='background:#2e2470;border-radius:10px;padding:10px;margin:8px 0';
  panel.innerHTML='<b>🌐 Main online</b><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button id="buatR" style="border:2px solid #fff">Buat ruang</button><input id="kodeR" placeholder="Kode" maxlength="6" style="width:90px;font:inherit;border-radius:8px;padding:8px;text-transform:uppercase"><button id="gabungR" style="border:2px solid #fff">Gabung</button><button id="serahR" style="border:2px solid #fff" hidden>Menyerah</button></div><div id="infoR" style="margin-top:8px"></div>';
  document.querySelector('.pilihan').after(panel);
  const info=t=>$('infoR').textContent=t;
  let db, uid, selisih=0, ruang=null, kode='', saya='', lengkap=false;
  const petak=t=>(8-t[1])*8+'abcdefgh'.indexOf(t[0]), nama=i=>'abcdefgh'[i%8]+(8-(i>>3));

  const asli={pindah:pindah,sentuh:sentuh,baru:baru,batal:batal,simpan:simpan};
  simpan=()=>{if(!ruang)asli.simpan();};
  batal=()=>{if(ruang)pesan.textContent='Tidak bisa batalkan langkah saat online';else asli.batal();};
  sentuh=i=>{if(ruang&&(!lengkap||g.s.giliran!==saya))return;asli.sentuh(i);};
  baru=()=>{if(!ruang)asli.baru();else if(confirm('Keluar dari ruang online?'))location.reload();};
  pindah=(dari,ke,jadi)=>{
    if(!ruang)return asli.pindah(dari,ke,jadi);
    const c=g.s.giliran, w=WAKTU[g.mode], waktu={w:g.w,b:g.b};
    waktu[c]=w[3]?w[1]*1000:sisa(c)+w[2]*1000;
    pilih=-1;tujuan=[];
    ruang.child('langkah/'+(g.lalu||[]).length).set({m:nama(dari)+nama(ke)+(jadi||''),w:waktu.w,b:waktu.b,t:firebase.database.ServerValue.TIMESTAMP})
      .catch(()=>info('Langkah ditolak server. Muat ulang lalu gabung lagi.'));
  };
  const analisa=$('mulaiA');
  if(analisa){const mulai=analisa.onclick;analisa.onclick=()=>{if(ruang&&!g.selesai)$('hasilA').textContent='Analisa terkunci sampai permainan selesai';else mulai();};}

  const muat=src=>new Promise((ok,gagal)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=gagal;document.head.appendChild(s);});
  async function siap(){
    if(db)return;
    const dasar='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
    await muat(dasar+'app-compat.js');
    await muat(dasar+'auth-compat.js');
    await muat(dasar+'database-compat.js');
    if(!firebase.apps.length)firebase.initializeApp(config);
    uid=(await firebase.auth().signInAnonymously()).user.uid;
    db=firebase.database();
    db.ref('.info/serverTimeOffset').on('value',x=>selisih=x.val()||0);
  }
  function mulaiRuang(ref,k,warna,mode){
    $('waktu').value=mode;$('lawan').value=-1;$('warna').value=warna;
    asli.baru();
    ruang=ref;kode=k;saya=warna;
    ['lawan','waktu','warna','buatR','gabungR','kodeR'].forEach(x=>$(x).disabled=true);
    $('serahR').hidden=false;
    const lawanWarna=warna==='w'?'b':'w';
    info('Kode ruang: '+k+'. Menunggu teman...');
    ref.child(lawanWarna).on('value',x=>{if(x.val()){lengkap=true;info('Ruang '+k+': teman sudah masuk. Anda '+(saya==='w'?'Putih':'Hitam'));}});
    ref.child('langkah').on('child_added',x=>{
      const d=x.val(), a=petak(d.m.slice(0,2)), b=petak(d.m.slice(2,4));
      if(!sah(g.s,a).includes(b))return;
      g.selesai='';
      asli.pindah(a,b,d.m[4]);
      g.w=d.w;g.b=d.b;g.sejak=d.t-selisih;jam();
    });
    ref.child('menyerah').on('value',x=>{
      if(!x.val())return;
      g.selesai=(x.val()==='w'?'Putih':'Hitam')+' menyerah';gambar();
    });
  }
  async function coba(kerja){
    try{info('Menghubungkan...');await siap();await kerja();}
    catch(e){info('Gagal: '+(e.code||e.message));}
  }
  $('buatR').onclick=()=>coba(async()=>{
    const k=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
    const warna=$('warna').value==='a'?(Math.random()<0.5?'w':'b'):$('warna').value, mode=$('waktu').value;
    const ref=db.ref('ruang/'+k);
    await ref.update({tc:mode,[warna]:uid});
    mulaiRuang(ref,k,warna,mode);
  });
  $('gabungR').onclick=()=>coba(async()=>{
    const k=$('kodeR').value.trim().toUpperCase();
    if(k.length!==6){info('Kode harus 6 karakter');return;}
    const ref=db.ref('ruang/'+k), d=(await ref.once('value')).val();
    if(!d||!d.tc){info('Ruang tidak ditemukan');return;}
    let warna=d.w===uid?'w':d.b===uid?'b':'';
    if(!warna){
      warna=d.w?'b':'w';
      if(d[warna]){info('Ruang sudah penuh');return;}
      await ref.child(warna).set(uid);
    }
    mulaiRuang(ref,k,warna,d.tc);
  });
  $('serahR').onclick=()=>{if(lengkap&&!g.selesai&&confirm('Yakin menyerah?'))ruang.child('menyerah').set(saya);};
})();
