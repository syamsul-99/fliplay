<?php

declare(strict_types=1);

namespace FlipPlay;

class Manga extends Media
{
    public function getType(): string
    {
        return 'Manga';
    }

    public function getUnitLabel(): string
    {
        return 'ch';
    }
}
