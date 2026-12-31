<?php

declare(strict_types=1);

namespace FlipPlay;

/**
 * Pengguna FlipPlay dengan koleksi media pribadi.
 */
class Member
{
    /** @var Media[] */
    private array $collection = [];

    public function __construct(private string $username)
    {
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    public function addToCollection(Media $media): void
    {
        $this->collection[] = $media;
    }

    /** @return Media[] */
    public function getCollection(): array
    {
        return $this->collection;
    }
}
