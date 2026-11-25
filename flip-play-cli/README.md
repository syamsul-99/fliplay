# FlipPlay - Simulasi Backend Engine (PHP OOP)

Demo Modul 3, dijalankan lewat terminal.

```bash
cd flip-play-cli
php index.php
```

## Struktur

```
flip-play-cli/
├── index.php        # entry point + alur simulasi
└── src/
    ├── Media.php    # abstract class (induk)
    ├── Anime.php    # extends Media
    ├── Manga.php    # extends Media
    ├── Library.php  # tambah, tampil, cari media
    └── Member.php   # koleksi media pengguna
```

## Ketentuan demo

| Ketentuan | Lokasi |
|---|---|
| Minimal 3 class | Media, Anime/Manga, Library, Member |
| Constructor | `Media::__construct`, `Member::__construct` |
| Property & method | `Media` (id, title, rating, units, aura) + getter |
| Access modifier | property `private`, method `public` |
| Inheritance | `Media` abstrak, diwarisi `Anime` dan `Manga` |
| Type hinting & return type | parameter `Media`, return `void`/`array`/`?Media` |
| Namespace | `namespace FlipPlay;` + `require_once` manual di `index.php` |
| Entry point | `index.php` |

## Alur

1. Tambah 4 media ke library
2. Tampilkan daftar media
3. Cari judul "titan"
4. Tampilkan detail satu media
5. Member menambah 2 media ke koleksi pribadi
