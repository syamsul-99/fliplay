<?php

declare(strict_types=1);

namespace FlipPlay;

/**
 * Class induk untuk semua media FlipPlay.
 * Data disimpan private, akses hanya lewat getter (encapsulation).
 */
abstract class Media
{
    public function __construct(
        private string $id,
        private string $title,
        private float $rating,
        private int $units,
        private string $aura
    ) {
    }

    /** Ditentukan oleh class turunan (Anime, Manga). */
    abstract public function getType(): string;

    /** Satuan hitung: eps atau ch. */
    abstract public function getUnitLabel(): string;

    public function getId(): string
    {
        return $this->id;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getRating(): float
    {
        return $this->rating;
    }

    public function getUnits(): int
    {
        return $this->units;
    }

    public function getAura(): string
    {
        return $this->aura;
    }

    /** Satu method, hasil mengikuti tipe media (polymorphism). */
    public function describe(): string
    {
        return sprintf(
            '%s | %s | %d %s | %.1f | %s',
            $this->title,
            $this->getType(),
            $this->units,
            $this->getUnitLabel(),
            $this->rating,
            $this->aura
        );
    }
}
