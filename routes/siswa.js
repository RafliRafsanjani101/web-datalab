const r=require('express').Router(),db=require('../db'),path=require('path'),K=require('./kelas');
const J=s=>{try{return JSON.parse(s)}catch{return[]}};
r.get('/info',(q,s)=>s.json({teks:(db.prepare("SELECT v FROM pengaturan WHERE k='pengumuman'").get()||{}).v||''}));
r.get('/modul',(q,s)=>s.json(db.prepare('SELECT m.id,m.judul,m.deskripsi,h.skor,(SELECT COUNT(*) FROM modul_lampiran WHERE modul_id=m.id) berkas FROM modul m LEFT JOIN hasil h ON h.modul_id=m.id AND h.user_id=? ORDER BY m.urutan,m.id').all(q.user.id)));
r.get('/modul/:id',(q,s)=>{
 const m=db.prepare('SELECT * FROM modul WHERE id=?').get(q.params.id);if(!m)return s.status(404).json({error:'Modul tidak ditemukan'});
 const soal=db.prepare('SELECT id,pertanyaan,opsi FROM soal WHERE modul_id=? ORDER BY id').all(m.id).map(x=>({...x,opsi:J(x.opsi)}));
 s.json({...m,langkah:J(m.langkah),soal,lampiran:db.prepare('SELECT id,nama FROM modul_lampiran WHERE modul_id=?').all(m.id)})});
r.get('/file/modul/:id',(q,s)=>{const l=db.prepare('SELECT * FROM modul_lampiran WHERE id=?').get(q.params.id);if(!l)return s.status(404).json({error:'Tidak ada file'});s.download(path.join(K.UP,l.path),l.nama)});
r.post('/modul/:id/jawab',(q,s)=>{
 const soal=db.prepare('SELECT id,kunci FROM soal WHERE modul_id=? ORDER BY id').all(q.params.id),j=q.body.jawaban||{};
 if(!soal.length)return s.status(400).json({error:'Modul belum punya soal'});
 if(soal.some(x=>!Number.isInteger(j[x.id])))return s.status(400).json({error:'Jawab semua soal dulu'});
 const benar=soal.map(x=>j[x.id]===x.kunci),skor=Math.round(benar.filter(Boolean).length/soal.length*100);
 db.prepare(`INSERT INTO hasil(user_id,modul_id,skor) VALUES(?,?,?) ON CONFLICT(user_id,modul_id) DO UPDATE SET skor=excluded.skor,percobaan=percobaan+1,updated_at=CURRENT_TIMESTAMP`).run(q.user.id,q.params.id,skor);
 db.prepare("INSERT INTO aktivitas(user_id,tipe,ref) VALUES(?,'kuis',?)").run(q.user.id,q.params.id);
 s.json({skor,benar:Object.fromEntries(soal.map((x,i)=>[x.id,benar[i]]))})});
r.get('/proyek',(q,s)=>s.json(db.prepare('SELECT * FROM proyek WHERE user_id=?').get(q.user.id)||{}));
r.put('/proyek',(q,s)=>{
 const f=['pertanyaan','data','temuan','kesimpulan','anggota'].map(k=>String(q.body[k]??'').slice(0,4000));
 db.prepare(`INSERT INTO proyek(user_id,pertanyaan,data,temuan,kesimpulan,anggota) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET pertanyaan=excluded.pertanyaan,data=excluded.data,temuan=excluded.temuan,kesimpulan=excluded.kesimpulan,anggota=excluded.anggota,updated_at=CURRENT_TIMESTAMP`).run(q.user.id,...f);s.json({ok:true})});
module.exports=r;
