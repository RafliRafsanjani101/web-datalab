const jwt=require('jsonwebtoken'),db=require('../db');
const SECRET=process.env.JWT_SECRET||'dev-secret-ganti-di-produksi';
if(process.env.NODE_ENV==='production'&&!process.env.JWT_SECRET){console.error('JWT_SECRET wajib diisi di production');process.exit(1)}
exports.sign=u=>jwt.sign({id:u.id},SECRET,{expiresIn:'8h'});
exports.cookieOpt={httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:8*3600e3};
exports.need=role=>(req,res,next)=>{
 try{const t=jwt.verify(req.cookies.tok,SECRET);const u=db.prepare('SELECT id,username,nama,kelas,role FROM users WHERE id=?').get(t.id);if(!u)throw 0;
  if(role&&u.role!==role)return res.status(403).json({error:'Akses ditolak'});req.user=u;next()}
 catch{res.status(401).json({error:'Silakan login'})}};
const hits=new Map();
exports.limiter=(max,ms)=>(req,res,next)=>{const k=req.ip,now=Date.now(),a=(hits.get(k)||[]).filter(t=>now-t<ms);if(a.length>=max)return res.status(429).json({error:'Terlalu banyak percobaan, coba lagi nanti'});a.push(now);hits.set(k,a);next()};
