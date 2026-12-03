// Buku Tamu Lab: aplikasi contoh modul Docker
const http = require('http');

const PORT = Number(process.env.PORT) || 3000;
const PAKAI_DB = Boolean(process.env.DB_HOST);
const MODE = PAKAI_DB ? 'PostgreSQL' : 'memori';
const aman = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

let siapkan, simpan, ambil;
if (PAKAI_DB) {
  // Mode basis data: data disimpan di PostgreSQL
  const pool = new (require('pg').Pool)({
    host: process.env.DB_HOST,
    user: process.env.DB_USER || 'bukutamu',
    password: process.env.DB_PASSWORD || 'rahasia123',
    database: process.env.DB_NAME || 'bukutamu',
    port: Number(process.env.DB_PORT) || 5432
  });
  siapkan = () => pool.query(
    `CREATE TABLE IF NOT EXISTS tamu (
       id SERIAL PRIMARY KEY, nama TEXT NOT NULL, waktu TIMESTAMP DEFAULT NOW())`);
  simpan = (nama) => pool.query('INSERT INTO tamu (nama) VALUES ($1)', [nama]);
  ambil = async () => (await pool.query('SELECT nama FROM tamu ORDER BY id')).rows;
} else {
  // Mode memori: data hilang saat container berhenti
  const data = [];
  siapkan = async () => {};
  simpan = async (nama) => { data.push({ nama }); };
  ambil = async () => data;
}

const GAYA = `
:root{--aksen:#c8541e;--muda:#fbe9dd;--garis:#eadfd2;--redup:#7a6a5b}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;color:#2d2218;line-height:1.55;
  font-family:"Segoe UI",system-ui,sans-serif;
  background:radial-gradient(900px 420px at 85% -10%,#f6dcc7,transparent 60%),#fbf7f1}
main{max-width:640px;margin:0 auto;padding:56px 20px 40px}
header{text-align:center;margin-bottom:28px}
h1{margin:14px 0 6px;font:clamp(30px,6vw,40px)/1.15 Georgia,serif}
p{margin:0;color:var(--redup)}
.lencana,.jumlah{padding:3px 12px;border-radius:99px;background:var(--muda);
  color:#a8430f;font-size:13px;font-weight:600}
.kartu{background:#fff;border:1px solid var(--garis);border-radius:18px;padding:24px;
  box-shadow:0 12px 32px -12px rgba(60,35,15,.15)}
.kartu+.kartu{margin-top:20px}
.baris{display:flex;gap:10px;margin-top:8px}
label{font-weight:600}
input{flex:1;min-width:0;padding:13px 16px;font:inherit;background:#fbf7f1;
  border:1.5px solid var(--garis);border-radius:12px;outline:0}
input:focus{background:#fff;border-color:var(--aksen);box-shadow:0 0 0 4px var(--muda)}
button{padding:13px 22px;font:inherit;font-weight:600;color:#fff;border:0;
  border-radius:12px;background:var(--aksen);cursor:pointer}
button:hover{background:#a8430f}
.judul{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
h2{margin:0;font-size:18px}
ul{list-style:none;margin:0;padding:0}
li{display:flex;align-items:center;gap:14px;padding:12px 4px;border-top:1px solid var(--garis)}
li:first-child{border-top:0}
.avatar{flex:none;width:40px;height:40px;display:grid;place-items:center;
  border-radius:50%;color:#fff;font-weight:700}
.nama{flex:1;word-break:break-word;font-weight:500}
.urut{color:#b3a495;font-size:13px}
.kosong{text-align:center;padding:20px 8px 8px;color:var(--redup)}
footer{margin-top:26px;text-align:center;color:var(--redup);font-size:13px}
@media(max-width:480px){.baris{flex-direction:column}button{width:100%}}`;

function bagianDaftar(daftar) {
  const isi = daftar.map((t, i) => `<li>
    <div class="avatar" style="background:hsl(${(i * 47 + 15) % 360} 45% 45%)">${
      aman(Array.from(String(t.nama).trim())[0] || '?').toUpperCase()}</div>
    <div class="nama">${aman(t.nama)}</div><div class="urut">#${i + 1}</div></li>`);

  return `<div class="judul"><h2>Daftar Tamu</h2>
  <span class="jumlah">${daftar.length}</span></div>
  ${isi.length ? `<ul>${isi.join('')}</ul>`
    : '<div class="kosong">Belum ada tamu. Jadilah yang pertama!</div>'}`;
}

function halaman(daftar) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Buku Tamu Lab</title><style>${GAYA}</style></head><body><main>
<header><span class="lencana">Laboratorium Cloud Computing</span>
  <h1>Buku Tamu Lab</h1><p>Selamat datang! Tinggalkan nama Anda di sini.</p></header>
<section class="kartu"><form method="post" action="/tambah">
  <label for="nama">Nama Anda</label>
  <div class="baris"><input id="nama" name="nama" placeholder="Contoh: Aqil"
    maxlength="100" autocomplete="off" required autofocus>
  <button>Simpan</button></div></form></section>
<section class="kartu" id="daftar">${bagianDaftar(daftar)}</section>
<footer>Penyimpanan: ${PAKAI_DB ? `PostgreSQL (${aman(process.env.DB_HOST)})` : MODE}
  | Node.js ${aman(process.version)}</footer></main>
<script>
// Perbarui daftar tamu otomatis tiap 2 detik tanpa memuat ulang halaman
setInterval(async () => {
  try {
    const r = await fetch('/daftar');
    if (r.ok) document.getElementById('daftar').innerHTML = await r.text();
  } catch (e) {}
}, 2000);
</script></body></html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url === '/tambah') {
      let body = '';
      req.on('data', (b) => { body += b; });
      req.on('end', async () => {
        await simpan((new URLSearchParams(body).get('nama') || 'Tanpa nama').slice(0, 100));
        res.writeHead(303, { Location: '/' }).end();
      });
      return;
    }
    const daftar = await ambil();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(req.url === '/daftar' ? bagianDaftar(daftar) : halaman(daftar));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Galat basis data: ' + (err.message || err.code));
  }
});

siapkan()
  .then(() => server.listen(PORT, () =>
    console.log(`Buku Tamu Lab berjalan di port ${PORT} (${MODE})`)))
  .catch((err) => {
    console.error('Gagal terhubung ke basis data:', err.message || err.code);
    process.exit(1);
  });
