<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        $creator = User::firstOrCreate(
            ['email' => 'creator@flipplay.test'],
            ['name' => 'Creator Studio', 'password' => 'password'],
        );

        $creator->forceFill(['role' => 'creator'])->save();
    }
}
