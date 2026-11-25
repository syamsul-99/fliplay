<?php

declare(strict_types=1);

namespace FlipPlay;

class Anime extends Media
{
    public function getType(): string
    {
        return 'Anime';
    }

    public function getUnitLabel(): string
    {
        return 'eps';
    }
}
