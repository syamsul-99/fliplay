<?php

declare(strict_types=1);

namespace FlipPlay;

/**
 * Menyimpan semua media yang tersedia di FlipPlay.
 */
class Library
{
    /** @var Media[] */
    private array $items = [];

    public function add(Media $media): void
    {
        $this->items[] = $media;
    }

    /** @return Media[] */
    public function all(): array
    {
        return $this->items;
    }

    public function findById(string $id): ?Media
    {
        foreach ($this->items as $media) {
            if ($media->getId() === $id) {
                return $media;
            }
        }

        return null;
    }

    /** @return Media[] */
    public function search(string $keyword): array
    {
        $hasil = [];

        foreach ($this->items as $media) {
            if (stripos($media->getTitle(), $keyword) !== false) {
                $hasil[] = $media;
            }
        }

        return $hasil;
    }
}
