const {DatabaseSync}=require('node:sqlite'),bcrypt=require('bcryptjs'),seed=require('./seed');
const db=new DatabaseSync(process.env.DB_PATH||'datalab.db');db.exec('PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE NOT NULL,nama TEXT NOT NULL,kelas TEXT,role TEXT NOT NULL CHECK(role IN('guru','siswa')),hash TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS modul(id INTEGER PRIMARY KEY,urutan INTEGER DEFAULT 0,judul TEXT NOT NULL,deskripsi TEXT,langkah TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS soal(id INTEGER PRIMARY KEY,modul_id INTEGER NOT NULL REFERENCES modul(id) ON DELETE CASCADE,pertanyaan TEXT NOT NULL,opsi TEXT NOT NULL,kunci INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS hasil(user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,modul_id INTEGER REFERENCES modul(id) ON DELETE CASCADE,skor INTEGER,percobaan INTEGER DEFAULT 1,updated_at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,modul_id));
CREATE TABLE IF NOT EXISTS proyek(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,pertanyaan TEXT,data TEXT,temuan TEXT,kesimpulan TEXT,anggota TEXT,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS pengaturan(k TEXT PRIMARY KEY,v TEXT);
CREATE TABLE IF NOT EXISTS kelas(id INTEGER PRIMARY KEY,nama TEXT NOT NULL,kode TEXT UNIQUE NOT NULL,guru_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS anggota(kelas_id INTEGER REFERENCES kelas(id) ON DELETE CASCADE,user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(kelas_id,user_id));
CREATE TABLE IF NOT EXISTS post(id INTEGER PRIMARY KEY,kelas_id INTEGER NOT NULL REFERENCES kelas(id) ON DELETE CASCADE,tipe TEXT NOT NULL,judul TEXT NOT NULL,isi TEXT,tenggat TEXT,file_nama TEXT,file_path TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS pengumpulan(id INTEGER PRIMARY KEY,post_id INTEGER NOT NULL REFERENCES post(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,teks TEXT,file_nama TEXT,file_path TEXT,terlambat INTEGER DEFAULT 0,nilai INTEGER,umpan TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(post_id,user_id));
CREATE TABLE IF NOT EXISTS aktivitas(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,tipe TEXT,ref INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS ix_akt ON aktivitas(user_id,created_at);
CREATE TABLE IF NOT EXISTS lampiran(id INTEGER PRIMARY KEY,post_id INTEGER NOT NULL REFERENCES post(id) ON DELETE CASCADE,nama TEXT,path TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);`);
db.exec('CREATE TABLE IF NOT EXISTS modul_lampiran(id INTEGER PRIMARY KEY,modul_id INTEGER NOT NULL REFERENCES modul(id) ON DELETE CASCADE,nama TEXT,path TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP)');
for(const a of ['ALTER TABLE modul ADD COLUMN tautan TEXT','ALTER TABLE post ADD COLUMN tautan TEXT','ALTER TABLE kelas ADD COLUMN terbuka INTEGER DEFAULT 1']){try{db.exec(a)}catch{}}
db.exec('INSERT INTO lampiran(post_id,nama,path) SELECT id,file_nama,file_path FROM post WHERE file_path IS NOT NULL AND id NOT IN (SELECT post_id FROM lampiran)');
if(!db.prepare("SELECT 1 FROM users WHERE role='guru'").get()){
 const u=process.env.ADMIN_USER||'guru',p=process.env.ADMIN_PASS||'guru12345';
 db.prepare("INSERT INTO users(username,nama,role,hash) VALUES(?,?,'guru',?)").run(u,'Guru / Admin',bcrypt.hashSync(p,10));
 console.log(`Akun guru dibuat: ${u} / ${process.env.ADMIN_PASS?'(dari ADMIN_PASS)':p} -> segera ganti password!`)}
if(!db.prepare('SELECT 1 FROM modul').get()){
 const im=db.prepare('INSERT INTO modul(urutan,judul,deskripsi,langkah) VALUES(?,?,?,?)'),is=db.prepare('INSERT INTO soal(modul_id,pertanyaan,opsi,kunci) VALUES(?,?,?,?)');
 db.exec('BEGIN');try{seed.forEach((m,i)=>{const id=im.run(i+1,m.judul,m.deskripsi,JSON.stringify(m.langkah)).lastInsertRowid;m.soal.forEach(s=>is.run(id,s[0],JSON.stringify(s[1]),s[2]))});db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
module.exports=db;
