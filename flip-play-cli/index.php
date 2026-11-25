<?php

declare(strict_types=1);

/*
 * FlipPlay - Simulasi Backend Engine (PHP OOP)
 * Jalankan: php index.php
 */

use FlipPlay\Anime;
use FlipPlay\Library;
use FlipPlay\Manga;
use FlipPlay\Media;
use FlipPlay\Member;

// Load class secara manual (tanpa autoloader)
require_once __DIR__ . '/src/Media.php';
require_once __DIR__ . '/src/Anime.php';
require_once __DIR__ . '/src/Manga.php';
require_once __DIR__ . '/src/Library.php';
require_once __DIR__ . '/src/Member.php';

/** @param Media[] $items */
function showMedia(array $items): void
{
    foreach ($items as $media) {
        echo '  ' . $media->describe() . PHP_EOL;
    }
}

$library = new Library();

// 1. Menambahkan media ke library
$library->add(new Anime('anime-1', 'Attack on Titan', 8.4, 25, 'High Energy'));
$library->add(new Anime('anime-2', 'Death Note', 8.6, 37, 'Binge Mode'));
$library->add(new Manga('manga-1', 'One Piece', 8.7, 1100, 'Binge Mode'));
$library->add(new Manga('manga-2', 'Hunter x Hunter', 8.6, 390, 'High Energy'));

$member = new Member('Rani');

echo 'Member: ' . $member->getUsername() . PHP_EOL;

// 2. Menampilkan daftar media
echo PHP_EOL . 'Library Media' . PHP_EOL;
showMedia($library->all());

// 3. Mencari media berdasarkan judul
echo PHP_EOL . 'Cari "titan"' . PHP_EOL;
showMedia($library->search('titan'));

// 4. Detail media
$detail = $library->findById('anime-2');

echo PHP_EOL . 'Detail Media' . PHP_EOL;
echo '  Judul   : ' . $detail->getTitle() . PHP_EOL;
echo '  Tipe    : ' . $detail->getType() . PHP_EOL;
echo '  Jumlah  : ' . $detail->getUnits() . ' ' . $detail->getUnitLabel() . PHP_EOL;
echo '  Rating  : ' . $detail->getRating() . PHP_EOL;
echo '  Aura    : ' . $detail->getAura() . PHP_EOL;

// 5. Koleksi media milik pengguna
$member->addToCollection($library->findById('anime-1'));
$member->addToCollection($library->findById('manga-1'));

echo PHP_EOL . 'Koleksi ' . $member->getUsername() . PHP_EOL;
showMedia($member->getCollection());
