const K=require('./kelas'),r=require('express').Router(),bcrypt=require('bcryptjs'),db=require('../db');
const J=s=>{try{return JSON.parse(s)}catch{return[]}};
const REKAP=`SELECT u.id,u.username,u.nama,u.kelas,COUNT(h.modul_id) selesai,COALESCE(ROUND(AVG(h.skor)),0) rata,COALESCE((SELECT 1 FROM proyek p WHERE p.user_id=u.id AND p.kesimpulan<>''),0) proyek FROM users u LEFT JOIN hasil h ON h.user_id=u.id WHERE u.role='siswa' GROUP BY u.id ORDER BY u.kelas,u.nama`;
r.get('/siswa',(q,s)=>s.json({siswa:db.prepare(REKAP).all(),totalModul:db.prepare('SELECT COUNT(*) n FROM modul').get().n}));
r.delete('/siswa/:id',(q,s)=>{db.prepare("DELETE FROM users WHERE id=? AND role='siswa'").run(q.params.id);s.json({ok:true})});
r.post('/siswa/:id/reset',(q,s)=>{const n=String(q.body.password??'');if(n.length<6)return s.status(400).json({error:'Password minimal 6 karakter'});
 db.prepare("UPDATE users SET hash=? WHERE id=? AND role='siswa'").run(bcrypt.hashSync(n,10),q.params.id);s.json({ok:true})});
r.get('/siswa/:id/proyek',(q,s)=>s.json(db.prepare('SELECT p.*,u.nama FROM proyek p JOIN users u ON u.id=p.user_id WHERE p.user_id=?').get(q.params.id)||{}));
r.get('/rekap.csv',(q,s)=>{
 const c=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const rows=db.prepare(REKAP).all(),tm=db.prepare('SELECT COUNT(*) n FROM modul').get().n;
 const csv=['Username,Nama,Kelas,Modul selesai,Rata-rata skor,Proyek',...rows.map(x=>[x.username,x.nama,x.kelas,x.selesai+'/'+tm,x.rata,x.proyek?'Terkumpul':'Belum'].map(c).join(','))].join('\r\n');
 s.type('text/csv; charset=utf-8').set('Content-Disposition','attachment; filename="rekap-datalab.csv"').send('\ufeff'+csv)});
r.get('/modul',(q,s)=>s.json(db.prepare('SELECT m.*,(SELECT COUNT(*) FROM soal WHERE modul_id=m.id) jumlahSoal FROM modul m ORDER BY urutan,id').all().map(m=>({...m,langkah:J(m.langkah),lampiran:db.prepare('SELECT id,nama FROM modul_lampiran WHERE modul_id=?').all(m.id)}))));
const modulData=b=>{const t=String(b.judul??'').trim();if(!t)return null;const l=(Array.isArray(b.langkah)?b.langkah:String(b.langkah??'').split('\n')).map(x=>String(x).trim()).filter(Boolean);return[t.slice(0,120),String(b.deskripsi??'').slice(0,3000),JSON.stringify(l),Number(b.urutan)||0,String(b.tautan??'').trim().slice(0,500)||null]};
r.post('/modul',(q,s)=>{const d=modulData(q.body);if(!d)return s.status(400).json({error:'Judul wajib diisi'});if(d[4]&&!/^https:\/\/[^\s]{3,480}$/.test(d[4]))return s.status(400).json({error:'Tautan harus diawali https://'});
 s.json({id:db.prepare('INSERT INTO modul(judul,deskripsi,langkah,urutan,tautan) VALUES(?,?,?,?,?)').run(...d).lastInsertRowid})});
r.put('/modul/:id',(q,s)=>{const d=modulData(q.body);if(!d)return s.status(400).json({error:'Judul wajib diisi'});if(d[4]&&!/^https:\/\/[^\s]{3,480}$/.test(d[4]))return s.status(400).json({error:'Tautan harus diawali https://'});
 db.prepare('UPDATE modul SET judul=?,deskripsi=?,langkah=?,urutan=?,tautan=? WHERE id=?').run(...d,q.params.id);s.json({ok:true})});
r.delete('/modul/:id',(q,s)=>{const f=db.prepare('SELECT path FROM modul_lampiran WHERE modul_id=?').all(q.params.id);db.prepare('DELETE FROM modul WHERE id=?').run(q.params.id);f.forEach(x=>K.hapusFile(x.path));s.json({ok:true})});
r.get('/modul/:id/soal',(q,s)=>s.json(db.prepare('SELECT * FROM soal WHERE modul_id=? ORDER BY id').all(q.params.id).map(x=>({...x,opsi:J(x.opsi)}))));
const soalData=b=>{const o=(b.opsi||[]).map(x=>String(x).trim()).filter(Boolean),k=Number(b.kunci),t=String(b.pertanyaan??'').trim();
 return t&&o.length>=2&&Number.isInteger(k)&&k>=0&&k<o.length?[t.slice(0,500),JSON.stringify(o.map(x=>x.slice(0,200))),k]:null};
r.post('/modul/:id/soal',(q,s)=>{const d=soalData(q.body);if(!d)return s.status(400).json({error:'Isi pertanyaan, minimal 2 opsi, dan kunci yang valid'});
 db.prepare('INSERT INTO soal(modul_id,pertanyaan,opsi,kunci) VALUES(?,?,?,?)').run(q.params.id,...d);s.json({ok:true})});
r.delete('/soal/:id',(q,s)=>{db.prepare('DELETE FROM soal WHERE id=?').run(q.params.id);s.json({ok:true})});
r.put('/info',(q,s)=>{db.prepare("INSERT INTO pengaturan(k,v) VALUES('pengumuman',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(String(q.body.teks??'').slice(0,1000));s.json({ok:true})});
r.post('/modul/:id/lampiran',(q,s)=>{try{
 if(!db.prepare('SELECT 1 FROM modul WHERE id=?').get(q.params.id))return s.status(404).json({error:'Modul tidak ditemukan'});
 if(db.prepare('SELECT COUNT(*) n FROM modul_lampiran WHERE modul_id=?').get(q.params.id).n>=10)return s.status(400).json({error:'Maksimal 10 file per modul'});
 const f=K.simpan(q.body.file);if(!f.file_path)return s.status(400).json({error:'File tidak ada'});
 s.json({id:db.prepare('INSERT INTO modul_lampiran(modul_id,nama,path) VALUES(?,?,?)').run(q.params.id,f.file_nama,f.file_path).lastInsertRowid})}
 catch(e){s.status(e.code||500).json({error:e.code?e.message:'Kesalahan server'})}});
r.delete('/lampiran-modul/:id',(q,s)=>{const l=db.prepare('SELECT * FROM modul_lampiran WHERE id=?').get(q.params.id);if(l){db.prepare('DELETE FROM modul_lampiran WHERE id=?').run(l.id);K.hapusFile(l.path)}s.json({ok:true})});
module.exports=r;
