const r=require('express').Router(),bcrypt=require('bcryptjs'),db=require('../db'),{sign,cookieOpt,need,limiter}=require('../middleware/auth');
const bersih=s=>String(s??'').trim();
r.post('/register',limiter(10,3600e3),(q,s)=>{
 const username=bersih(q.body.username).toLowerCase(),nama=bersih(q.body.nama).slice(0,80),kelas=bersih(q.body.kelas).slice(0,20),pw=String(q.body.password??'');
 if(!/^[a-z0-9_]{3,20}$/.test(username))return s.status(400).json({error:'Username 3–20 karakter: huruf kecil, angka, garis bawah'});
 if(!nama||!kelas)return s.status(400).json({error:'Nama dan kelas wajib diisi'});
 if(pw.length<6)return s.status(400).json({error:'Password minimal 6 karakter'});
 if(db.prepare('SELECT 1 FROM users WHERE username=?').get(username))return s.status(409).json({error:'Username sudah dipakai'});
 const id=db.prepare("INSERT INTO users(username,nama,kelas,role,hash) VALUES(?,?,?,'siswa',?)").run(username,nama,kelas,bcrypt.hashSync(pw,10)).lastInsertRowid;
 s.cookie('tok',sign({id}),cookieOpt).json({id,username,nama,kelas,role:'siswa'})});
r.post('/login',limiter(15,600e3),(q,s)=>{
 const u=db.prepare('SELECT * FROM users WHERE username=?').get(bersih(q.body.username).toLowerCase());
 if(!u||!bcrypt.compareSync(String(q.body.password??''),u.hash))return s.status(401).json({error:'Username atau password salah'});
 s.cookie('tok',sign(u),cookieOpt).json({id:u.id,username:u.username,nama:u.nama,kelas:u.kelas,role:u.role})});
r.post('/logout',(q,s)=>s.clearCookie('tok').json({ok:true}));
r.get('/me',need(),(q,s)=>s.json(q.user));
r.put('/password',need(),(q,s)=>{
 const u=db.prepare('SELECT * FROM users WHERE id=?').get(q.user.id),n=String(q.body.baru??'');
 if(!bcrypt.compareSync(String(q.body.lama??''),u.hash))return s.status(400).json({error:'Password lama salah'});
 if(n.length<6)return s.status(400).json({error:'Password baru minimal 6 karakter'});
 db.prepare('UPDATE users SET hash=? WHERE id=?').run(bcrypt.hashSync(n,10),u.id);s.json({ok:true})});
module.exports=r;
