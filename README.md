# Buku Tamu Lab

Aplikasi contoh modul "Cloud Computing dengan Docker"
(Node.js 24 + PostgreSQL 17).

## Prasyarat
- Docker Engine 29.9.x atau Docker Desktop (Engine 29.9)
- Docker Compose v5.x (`docker compose version`)

## Menjalankan
```
cp .env.example .env      # ganti kata sandi
docker compose up -d --build
docker compose ps         # db harus "healthy"
```
Buka http://localhost:8080

## Menghentikan
```
docker compose down       # data tetap tersimpan
docker compose down -v    # data ikut dihapus
```

## Struktur folder
- server.js, package.json: aplikasi
- Dockerfile, .dockerignore: resep image
- docker-compose.yml, .env.example: layanan

## Pemecahan masalah
- Port 8080 terpakai: ubah "8080:3000" di compose.
- web gagal mulai: `docker compose logs web`.

## Tim dan lisensi
[Nama anggota] - [Lisensi, misalnya MIT]
