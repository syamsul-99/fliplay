<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {

        $this->call(CreatorSeeder::class);

        $users = collect([
            ['name' => 'rizky', 'email' => 'rizky@flipplay.test'],
            ['name' => 'nadia', 'email' => 'nadia@flipplay.test'],
            ['name' => 'bima', 'email' => 'bima@flipplay.test'],
        ])->map(fn (array $data) => User::firstOrCreate(
            ['email' => $data['email']],
            ['name' => $data['name'], 'password' => 'password'],
        ));

        $media = collect([
            ['title' => 'Jujutsu Kaisen', 'type' => 'anime', 'rating' => 8.7, 'units' => 24, 'aura' => 'Domain Expansion'],
            ['title' => 'Frieren', 'type' => 'anime', 'rating' => 9.2, 'units' => 28, 'aura' => 'Tenang tapi mematikan'],
            ['title' => 'One Piece', 'type' => 'manga', 'rating' => 9.0, 'units' => 1100, 'aura' => 'Haki'],
            ['title' => 'Chainsaw Man', 'type' => 'manga', 'rating' => 8.5, 'units' => 97, 'aura' => 'Chaos'],
            ['title' => 'Oshi no Ko', 'type' => 'anime', 'rating' => 8.3, 'units' => 11, 'aura' => 'Idol'],
        ])->map(fn (array $data) => Media::firstOrCreate(
            ['title' => $data['title']],
            $data,
        ));

        $users[0]->media()->syncWithoutDetaching([$media[0]->id, $media[2]->id]);
        $users[1]->media()->syncWithoutDetaching([$media[1]->id]);
    }
}
