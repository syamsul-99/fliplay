# FlipPlay (Frontend + Backend PHP - Modul 1 s.d. Modul 6)

Aplikasi katalog anime dan manga **FlipPlay** yang ditata per jenis file agar mudah dipahami dan sesuai urutan modul praktikum Pemrograman Web (Modul 1 sampai Modul 6).

## Struktur Folder

```text
.
├── package.json               # Script build & watch Tailwind CSS v4
├── .gitignore                 # Mengecualikan node_modules dan .env
├── README.md                  # Dokumentasi utama project & endpoint API
│
├── frontend/                  # Frontend Web (Modul 1, 2, dan 6)
│   ├── index.html             # Redirect ke html/index.html
│   ├── html/                  # Semua file HTML (Modul 1)
│   │   ├── index.html         # Katalog terpadu (FlipPlay API + Kitsu API + Favorit)
│   │   ├── login.html         # Halaman login JWT
│   │   ├── register.html      # Halaman registrasi akun (role user)
│   │   ├── studio.html        # Creator Studio (protected, role creator)
│   │   └── favorit.html       # Halaman Favorit Saya (protected, user & creator)
│   ├── css/                   # Semua file CSS / Tailwind CSS v4 (Modul 1)
│   │   ├── main.css           # Token @theme & komponen custom
│   │   └── output.css         # Hasil compile Tailwind CSS v4
│   ├── js/                    # Semua file JavaScript logika halaman (Modul 2)
│   │   ├── main.js            # Katalog terpadu, search, filter Aura, modal, Favorit, Kitsu + Import
│   │   ├── login.js           # Logika form login & status sesi
│   │   ├── register.js        # Logika form registrasi & validasi 422 per field
│   │   ├── studio.js          # Route guard & CRUD media + upload FormData
│   │   └── favorit.js         # Daftar media favorit & tombol Hapus Favorit
│   └── api/                   # Semua file konfigurasi & client API frontend (Modul 2 & 6)
│       ├── config.js          # Konfigurasi terpusat API_BASE_URL
│       └── api.js             # apiFetch terpusat, JWT auth, role nav, XSS helpers
│
├── php/                       # Semua file PHP (Modul 3, 4, dan 5)
│   ├── laravel-api/           # Backend REST API Laravel 12 (Modul 4, 5, dan 6)
│   │   ├── app/               # Model, Controller, Request, Resource, Middleware CheckRole
│   │   ├── config/cors.php    # Whitelist CORS (termasuk port 5500 & 5501 Live Server)
│   │   ├── database/          # Migration & Seeder akun/media
│   │   ├── routes/api.php     # Definisi endpoint REST API
│   │   ├── storage/           # File thumbnail upload (disk public)
│   │   ├── postman/           # Postman Collection & file sampel upload
│   │   └── .env.example       # Contoh konfigurasi environment backend
│   └── oop-cli/               # Prototipe PHP OOP berbasis terminal (Modul 3)
│       ├── index.php          # Entry point simulasi
│       └── src/               # Class Media, Anime, Manga, Library, Member
│
└── lainnya/                   # File pendukung yang tidak berkaitan langsung dengan kode modul
    └── README.md
```

*(Folder `.vscode/`, `node_modules/`, `package.json`, `package-lock.json`, dan `.git/` tetap berada di root karena wajib dibaca dari lokasi root oleh editor, npm, dan git.)*

## Kesesuaian Modul 1 sampai 6

| Modul | Materi Utama | Lokasi Implementasi |
| --- | --- | --- |
| **Modul 1** | HTML5 semantik, Tailwind CSS v4 (`@theme`), layout responsif | `frontend/html/`, `frontend/css/` |
| **Modul 2** | JS eksternal (`defer`), ES6+, DOM, Event Handling, Fetch API, The Vibe Grid (search + Aura), sanitasi XSS | `frontend/js/main.js`, `frontend/api/api.js` |
| **Modul 3** | PHP OOP (5 class, constructor, access modifier, inheritance, type hinting, namespace) | `php/oop-cli/` |
| **Modul 4** | Laravel 12 REST API CRUD, Eloquent `belongsToMany`, Form Request, API Resource, attach/detach koleksi | `php/laravel-api/` |
| **Modul 5** | JWT auth (`register`, `login`, `logout`, `me`), middleware `auth:api` & `role:creator`, upload thumbnail `public`, CORS, Blade `/media`, Postman | `php/laravel-api/` |
| **Modul 6** | Base URL terpusat, `apiFetch()`, auth & route guard frontend, `FormData` + `_method=PATCH`, loading/422/401/403, dokumentasi | `frontend/api/`, `frontend/html/`, `frontend/js/`, `README.md` |

## Akun Demo (Seeder)

| Email | Password | Role | Akses |
| --- | --- | --- | --- |
| `creator@flipplay.test` | `password` | `creator` | Creator Studio (CRUD + upload thumbnail), Import dari Kitsu API, dan tambah/hapus favorit |
| `rizky@flipplay.test` | `password` | `user` | Menjelajahi katalog & tambah/hapus media favorit |
| `nadia@flipplay.test` | `password` | `user` | Menjelajahi katalog & tambah/hapus media favorit |
| `bima@flipplay.test` | `password` | `user` | Menjelajahi katalog & tambah/hapus media favorit |

## Cara Menjalankan

### 1. Backend Laravel (`php/laravel-api/`)
```bash
cd php/laravel-api
composer install
copy .env.example .env   # Linux/macOS: cp .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan migrate --seed
php artisan storage:link
php artisan config:clear
php artisan serve --host=127.0.0.1 --port=8000
```

### 2. Frontend Statis (`frontend/`)
Dari root project:
```bash
npm install
npm run build
php -S 127.0.0.1:5500 -t frontend
```
Buka `http://127.0.0.1:5500` (otomatis diarahkan ke `html/index.html`). Jika memakai VS Code Live Server (port `5501`), buka `frontend/html/index.html`. Origin `5500` dan `5501` sudah diizinkan di `php/laravel-api/config/cors.php`.

### 3. Prototipe PHP OOP Modul 3 (`php/oop-cli/`)
```bash
cd php/oop-cli
php index.php
```

## Dokumentasi Endpoint API

Semua request protected memerlukan header `Authorization: Bearer <token>`. Base URL dikonfigurasi di `frontend/api/config.js` (`http://127.0.0.1:8000/api`).

| Method | Endpoint | Auth | Role | Deskripsi |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Tidak | Public | Registrasi akun baru (role selalu `user`; field: `name`, `email`, `password`, `password_confirmation`) |
| `POST` | `/api/auth/login` | Tidak | Public | Login dan mendapatkan `token` JWT serta `user` langsung di root JSON |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Mengakhiri sesi dan me-revoke token JWT |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Profil pengguna aktif dari token JWT |
| `GET` | `/api/media` | Tidak | Public | Daftar media (mendukung `?search=judul`) |
| `GET` | `/api/media/{media}` | Tidak | Public | Detail satu media beserta user yang memfavoritkan |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Tambah media (mendukung `FormData` upload `thumbnail`: jpg/jpeg/png/webp, maks. 10 MB) |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Ubah media (upload file via frontend memakai `POST` + `_method=PATCH`) |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Hapus media beserta file thumbnail di storage (`204`) |
| `GET` | `/api/users` | Ya (Bearer) | `user`, `creator` | Daftar pengguna |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Daftar media favorit pengguna |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media (`media_id`) ke favorit (non-eksklusif, `201` atau `409` jika sudah ada di favorit Anda) |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari favorit pengguna (`204`, atau `404` jika tidak ada) |

## Referensi Tambahan

- **Environment Example:** [`php/laravel-api/.env.example`](php/laravel-api/.env.example)
- **Postman Collection:** [`php/laravel-api/postman/FlipPlay-Modul5.postman_collection.json`](php/laravel-api/postman/FlipPlay-Modul5.postman_collection.json)
- **Sampel Upload:** `php/laravel-api/postman/sample-thumbnail.png`
