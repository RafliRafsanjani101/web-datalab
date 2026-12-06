const S={me:null,tab:'home',lab:{sort:null,min:0},ans:{},res:null,open:null};
const TABS={siswa:[['home','Beranda'],['modul','Materi'],['proyek','Proyek'],['nilai','Nilaiku'],['akun','Akun']],
 guru:[['dasbor','Dasbor'],['kelola','Kelola Materi'],['info','Pengumuman'],['lab','Lab Data'],['akun','Akun']]};
async function init(){try{S.me=await api('GET','/auth/me');S.tab=firstTab()}catch{S.me=null}render()}
function nav(){$('#role').textContent=S.me?(S.me.role==='guru'?'Guru / Admin':'Siswa'):'';
 $('#nav').innerHTML=S.me?TABS[S.me.role].map(([k,l])=>`<button class="${S.tab===k?'on':''}" data-t="${k}">${l}</button>`).join(''):''}
async function render(){nav();const a=$('#app');
 if(!S.me){a.innerHTML=authView();return}
 try{a.innerHTML=await VIEWS[S.tab]()}catch(e){if(e.status===401){S.me=null;return render()}a.innerHTML=`<div class="card err">${esc(e.message)}</div>`}}
function authView(){const reg=S.reg;return`<div class="card auth"><h1>${reg?'Daftar Siswa':'Masuk'}</h1><p class="mu">E‑modul Informatika Fase E · Pengolahan dan Pemrosesan Data</p>
 <form data-f="${reg?'reg':'login'}">${reg?'<label>Nama lengkap</label><input name="nama" required><label>Kelas</label><input name="kelas" placeholder="mis. X‑3" required>':''}
 <label>Username</label><input name="username" autocomplete="username" required><label>Password</label><input name="password" type="password" autocomplete="${reg?'new-password':'current-password'}" required>
 <div class="err" id="err"></div><button class="btn">${reg?'Daftar':'Masuk'}</button> <button type="button" class="btn sec" data-a="swap">${reg?'Sudah punya akun':'Daftar siswa baru'}</button></form></div>`}
const VIEWS={
 async home(){const[m,i]=await Promise.all([api('GET','/modul'),api('GET','/info')]);const n=m.filter(x=>x.skor!=null).length;
  return`<h1>Halo, ${esc(S.me.nama)}!</h1><p class="mu">Kelas ${esc(S.me.kelas)}</p>${i.teks?`<div class="note">📢 ${esc(i.teks)}</div>`:''}
  <div class="card"><h2>Progres belajar</h2><div class="prog"><i style="width:${m.length?n/m.length*100:0}%"></i></div><p class="mu">${n} dari ${m.length} modul selesai · rata‑rata ${avg(m.map(x=>x.skor))}</p><button class="btn" data-t="modul">Lanjutkan Materi</button></div>`},
 async modul(){if(S.open)return modulDetail(S.open);const m=await api('GET','/modul');
  return`<h1>Modul &amp; Kuis</h1><div class="grid">${m.map(x=>`<div class="card"><h2>${esc(x.judul)}</h2><p class="mu">${esc((x.deskripsi||'').slice(0,90))}…</p><p>${x.skor!=null?'✅ Skor '+x.skor:'Belum dikerjakan'}${x.berkas?` · 📎 ${x.berkas} file`:''}</p><button class="btn" data-o="${x.id}">Buka</button></div>`).join('')}</div>`},
 async lab(){if(S.me.role!=='guru')return'<div class="card">Halaman ini khusus guru.</div>';
  const{siswa}=await api('GET','/guru/siswa');let r=siswa.filter(x=>x.rata>=S.lab.min);if(S.lab.sort)r=[...r].sort((a,b)=>S.lab.sort===1?b.rata-a.rata:b.selesai-a.selesai);
  const av=r.length?(r.reduce((t,x)=>t+x.rata,0)/r.length).toFixed(1):0;
  const isi=!siswa.length?'<p class="mu">Belum ada data siswa. Tabel dan grafik akan terisi otomatis setelah siswa mendaftar dan mengerjakan kuis.</p>':
   `<div class="row"><button class="btn sec" data-s="1">Urutkan rata-rata ↓</button><button class="btn sec" data-s="2">Urutkan modul selesai ↓</button><button class="btn sec" data-f="75">Filter rata-rata ≥ 75</button><button class="btn sec" data-f="0">Reset</button></div>
   <div class="tbl"><table><tr><th>Nama</th><th>Kelas</th><th>Modul selesai</th><th>Rata-rata kuis</th></tr>${r.map(x=>`<tr><td>${esc(x.nama)}</td><td>${esc(x.kelas)}</td><td>${x.selesai}</td><td>${x.rata}</td></tr>`).join('')}</table></div>
   <p><b>COUNT</b> = ${r.length} · <b>AVERAGE</b> (rata-rata kuis) = ${av}</p>
   ${r.length?`<svg viewBox="0 0 300 ${r.length*24+8}" width="100%" role="img" aria-label="Diagram batang rata-rata kuis per siswa">${r.map((x,i)=>`<text x="0" y="${i*24+16}" font-size="11" fill="currentColor">${esc(x.nama.slice(0,8))}</text><rect x="62" y="${i*24+4}" width="${x.rata*2.1}" height="14" rx="3" fill="var(--pr)"/><text x="${66+x.rata*2.1}" y="${i*24+16}" font-size="11" fill="currentColor">${x.rata}</text>`).join('')}</svg>`:''}`;
  return`<h1>Lab Data</h1><div class="card"><h2>Data siswa terdaftar</h2>${isi}</div><div class="card"><h2>CODAP – Analisis Data Visual</h2><p class="mu">Alat analisis data gratis berbasis web untuk dataset yang lebih besar.</p><a class="btn" href="https://codap.concord.org" target="_blank" rel="noopener">Buka CODAP ↗</a></div>`},
 async proyek(){const p=await api('GET','/proyek');
  return`<h1>Proyek Kelompok</h1><form class="card" data-f="proyek"><p class="mu">Analisis dataset otentik (BPS/BMKG) bersama kelompokmu.</p>${[['pertanyaan','Pertanyaan penelitian'],['data','Sumber data & langkah pengolahan'],['temuan','Temuan utama'],['kesimpulan','Kesimpulan & keterbatasan data']].map(([k,l])=>`<label>${l}</label><textarea name="${k}">${esc(p[k])}</textarea>`).join('')}<label>Anggota kelompok</label><input name="anggota" value="${esc(p.anggota)}"><div class="err" id="err"></div><button class="btn">Simpan Proyek</button>${p.updated_at?` <span class="mu">Tersimpan ${esc(p.updated_at)} UTC</span>`:''}</form>`},
 async nilai(){const m=await api('GET','/modul');return`<h1>Nilaiku</h1><div class="card tbl"><table><tr><th>Modul</th><th>Skor</th></tr>${m.map(x=>`<tr><td>${esc(x.judul)}</td><td>${x.skor??'—'}</td></tr>`).join('')}<tr><th>Rata‑rata</th><th>${avg(m.map(x=>x.skor))}</th></tr></table></div>`},
 akun(){return`<h1>Akun</h1><form class="card" data-f="pw"><p class="mu">${esc(S.me.nama)} (${esc(S.me.username)})</p><label>Password lama</label><input name="lama" type="password" required><label>Password baru</label><input name="baru" type="password" minlength="6" required><div class="err" id="err"></div><button class="btn">Ganti Password</button> <button type="button" class="btn sec" data-a="logout">Keluar</button></form>`},
 async dasbor(){const{siswa,totalModul}=await api('GET','/guru/siswa');
  return`<h1>Dasbor Guru</h1><div class="grid"><div class="card"><h2>${siswa.length}</h2><span class="mu">Siswa terdaftar</span></div><div class="card"><h2>${avg(siswa.filter(x=>x.selesai).map(x=>x.rata))}</h2><span class="mu">Rata‑rata skor kelas</span></div><div class="card"><h2>${siswa.filter(x=>x.proyek).length}</h2><span class="mu">Proyek terkumpul</span></div></div>
  <div class="card"><a class="btn sec" href="/api/guru/rekap.csv">⬇ Unduh rekap CSV</a></div><div class="card tbl"><table><tr><th>Nama</th><th>Kelas</th><th>Modul</th><th>Rata‑rata</th><th>Aksi</th></tr>${siswa.map(x=>`<tr><td>${esc(x.nama)}<br><span class="mu">${esc(x.username)}</span></td><td>${esc(x.kelas)}</td><td>${x.selesai}/${totalModul}</td><td>${x.rata}</td><td>${x.proyek?`<button class="btn sm sec" data-pv="${x.id}">Proyek</button> `:''}<button class="btn sm sec" data-rs="${x.id}">Reset PW</button> <button class="btn sm bad" data-del="${x.id}">Hapus</button></td></tr>`).join('')||'<tr><td colspan="5" class="mu">Belum ada siswa terdaftar.</td></tr>'}</table></div><div id="pv"></div>`},
 async kelola(){const m=await api('GET','/guru/modul');
  return`<h1>Kelola Modul</h1><div class="row"><button class="btn" data-a="newmod">+ Modul baru</button></div>${m.map(x=>`<form class="card" data-f="mod" data-id="${x.id}"><label>Judul</label><input name="judul" value="${esc(x.judul)}" required><label>Urutan</label><input name="urutan" type="number" value="${x.urutan}"><label>Deskripsi</label><textarea name="deskripsi">${esc(x.deskripsi)}</textarea><label>Langkah (satu per baris)</label><textarea name="langkah">${esc(x.langkah.join('\n'))}</textarea><label>Tautan materi (opsional, https)</label><input name="tautan" value="${esc(x.tautan)}"><label>File materi — PDF, PPT, dll. (maks 10 MB per file)</label><div>${x.lampiran.map(l=>`<button type="button" class="btn sm bad" data-dml="${l.id}" title="Hapus file">× ${esc(l.nama)}</button> `).join('')||'<span class="mu">Belum ada file.</span>'}</div><input type="file" id="mf${x.id}" multiple><button type="button" class="btn sm sec" data-uml="${x.id}">Unggah file</button><div class="err" id="me${x.id}"></div><div class="row"><button class="btn">Simpan</button><button type="button" class="btn sec" data-so="${x.id}">Soal (${x.jumlahSoal})</button><button type="button" class="btn bad" data-dm="${x.id}">Hapus</button></div><div id="so${x.id}"></div></form>`).join('')}`},
 async info(){const i=await api('GET','/info');return`<h1>Pengumuman</h1><form class="card" data-f="info"><label>Pesan untuk siswa</label><textarea name="teks">${esc(i.teks)}</textarea><div class="err" id="err"></div><button class="btn">Publikasikan</button></form>`}};
async function modulDetail(id){const m=await api('GET','/modul/'+id),R=S.res;
 return`<button class="btn sec" data-o="">← Semua modul</button><div class="card" style="margin-top:12px"><h1>${esc(m.judul)}</h1><p>${esc(m.deskripsi)}</p><h3>Langkah kerja</h3><ol>${m.langkah.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${(m.lampiran&&m.lampiran.length)||m.tautan?`<h3>📎 Bahan belajar</h3><p>${(m.lampiran||[]).map(x=>`<a class="btn sec sm" href="/api/file/modul/${x.id}">⬇ ${esc(x.nama)}</a>`).join(' ')}</p>${m.tautan&&/^https:\/\//.test(m.tautan)?`<p><a href="${esc(m.tautan)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(m.tautan)}</a></p>`:''}`:''}<div class="note">💡 Kerjakan berpasangan: satu mengoperasikan, satu mencatat, lalu bertukar peran.</div></div>
 <div class="card"><h2>Exit ticket</h2>${m.soal.map((q,i)=>`<p><b>${i+1}. ${esc(q.pertanyaan)}</b></p>${q.opsi.map((o,j)=>`<button class="opt ${S.ans[q.id]===j?'sel':''} ${R?(R.benar[q.id]===false&&S.ans[q.id]===j?'no':R.benar[q.id]&&S.ans[q.id]===j?'ok':''):''}" data-q="${q.id}" data-j="${j}">${esc(o)}</button>`).join('')}`).join('')||'<p class="mu">Belum ada soal.</p>'}
 <div class="err" id="err"></div>${R?`<div class="note">Skor kamu: <b>${R.skor}</b> (tersimpan). Kamu boleh mengulang.</div>`:''}${m.soal.length?`<button class="btn" data-a="kirim">Kirim Jawaban</button>`:''}</div>`}
async function submitForm(f){const d=Object.fromEntries(new FormData(f)),k=f.dataset.f,err=$('#err');if(err)err.textContent='';
 try{
  if(k==='login'||k==='reg'){S.me=await api('POST','/auth/'+(k==='reg'?'register':'login'),d);S.tab=firstTab();render()}
  else if(k==='proyek'){await api('PUT','/proyek',d);err.textContent='';alert('Proyek tersimpan.');render()}
  else if(k==='pw'){await api('PUT','/auth/password',d);alert('Password diganti.');f.reset()}
  else if(k==='info'){await api('PUT','/guru/info',d);alert('Pengumuman dipublikasikan.')}
  else if(k==='mod'){await api('PUT','/guru/modul/'+f.dataset.id,d);alert('Modul disimpan.')}
  else if(k==='soal'){await api('POST','/guru/modul/'+f.dataset.id+'/soal',{pertanyaan:d.pertanyaan,opsi:[d.o0,d.o1,d.o2,d.o3],kunci:+d.kunci});showSoal(f.dataset.id)}
 }catch(e){if(err)err.textContent=e.message;else alert(e.message)}}
async function showSoal(id){const el=$('#so'+id),s=await api('GET','/guru/modul/'+id+'/soal');
 el.innerHTML=`<h3>Daftar soal</h3>${s.map(q=>`<div class="note">${esc(q.pertanyaan)}<br>${q.opsi.map((o,i)=>`${i===q.kunci?'✅':'▫️'} ${esc(o)}`).join(' · ')} <button type="button" class="btn sm bad" data-ds="${q.id}" data-m="${id}">Hapus</button></div>`).join('')||'<p class="mu">Belum ada soal.</p>'}
 <div data-f="soal" data-id="${id}" class="card"><input name="pertanyaan" placeholder="Pertanyaan">${[0,1,2,3].map(i=>`<input name="o${i}" placeholder="Opsi ${'ABCD'[i]}">`).join('')}<select name="kunci">${[0,1,2,3].map(i=>`<option value="${i}">Kunci: ${'ABCD'[i]}</option>`).join('')}</select><button type="button" class="btn sm" data-addsoal="${id}">Tambah soal</button><div class="err"></div></div>`}
document.addEventListener('submit',e=>{e.preventDefault();submitForm(e.target)});
document.addEventListener('click',async e=>{const t=e.target.closest('button,a[data-a]');if(!t)return;const d=t.dataset;
 try{
 if(d.t){S.tab=d.t;S.open=null;S.res=null;S.ans={};return render()}
 if(d.o!==undefined){S.open=d.o||null;S.res=null;S.ans={};return render()}
 if(d.q){if(S.res)S.res=null;S.ans[d.q]=+d.j;return render()}
 if(d.s){S.lab.sort=+d.s;return render()}if(d.f!==undefined){S.lab.min=+d.f;S.lab.sort=null;return render()}
 if(d.a==='swap'){S.reg=!S.reg;return render()}
 if(d.a==='logout'){await api('POST','/auth/logout');S.me=null;return render()}
 if(d.a==='kirim'){try{S.res=await api('POST',`/modul/${S.open}/jawab`,{jawaban:S.ans});render()}catch(x){$('#err').textContent=x.message}return}
 if(d.a==='newmod'){await api('POST','/guru/modul',{judul:'Modul baru'});return render()}
 if(d.uml){const er=$('#me'+d.uml);try{const fs=[...$('#mf'+d.uml).files];if(!fs.length)throw new Error('Pilih file dulu');for(let i=0;i<fs.length;i++){er.textContent=`Mengunggah ${i+1}/${fs.length}…`;await api('POST',`/guru/modul/${d.uml}/lampiran`,{file:await rd(fs[i])})}render()}catch(x){er.textContent=x.message}return}
 if(d.dml&&confirm('Hapus file ini?')){await api('DELETE','/guru/lampiran-modul/'+d.dml);return render()}
 if(d.dm&&confirm('Hapus modul beserta soal dan nilainya?')){await api('DELETE','/guru/modul/'+d.dm);return render()}
 if(d.so)return showSoal(d.so);
 if(d.addsoal){const b=t.closest('[data-f="soal"]'),v=n=>b.querySelector(`[name=${n}]`).value;try{await api('POST','/guru/modul/'+d.addsoal+'/soal',{pertanyaan:v('pertanyaan'),opsi:[v('o0'),v('o1'),v('o2'),v('o3')],kunci:+v('kunci')});showSoal(d.addsoal)}catch(x){b.querySelector('.err').textContent=x.message}return}
 if(d.ds){await api('DELETE','/guru/soal/'+d.ds);return showSoal(d.m)}
 if(d.del&&confirm('Hapus akun siswa ini beserta datanya?')){await api('DELETE','/guru/siswa/'+d.del);return render()}
 if(d.rs){const p=prompt('Password baru (min. 6 karakter):');if(p){await api('POST',`/guru/siswa/${d.rs}/reset`,{password:p});alert('Password direset.')}return}
 if(d.pv){const p=await api('GET',`/guru/siswa/${d.pv}/proyek`);$('#pv').innerHTML=`<div class="card"><h2>Proyek: ${esc(p.nama)}</h2>${['pertanyaan','data','temuan','kesimpulan','anggota'].map(k=>`<h3>${k}</h3><p>${esc(p[k])||'—'}</p>`).join('')}</div>`}
 }catch(x){alert(x.message)}});
init();
