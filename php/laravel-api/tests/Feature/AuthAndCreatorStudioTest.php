<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AuthAndCreatorStudioTest extends TestCase
{
    use RefreshDatabase;

    private function creator(): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'creator'])->save();

        return $user;
    }

    private function token(User $user): string
    {
        return $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');
    }

    private function mediaPayload(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Konten Creator',
            'type' => 'anime',
            'rating' => 8.9,
            'units' => 12,
            'aura' => 'Baru',
        ], $overrides);
    }

    public function test_register_creates_user_role_and_ignores_role_from_request(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'User Baru',
            'email' => 'baru@flipplay.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'creator',
        ]);

        $response->assertCreated()->assertJsonPath('data.role', 'user');
        $this->assertDatabaseHas('users', ['email' => 'baru@flipplay.test', 'role' => 'user']);
    }

    public function test_login_returns_jwt_and_me_requires_token(): void
    {
        $user = User::factory()->create();

        $this->getJson('/api/auth/me')->assertUnauthorized();

        $token = $this->token($user);
        $this->assertNotEmpty($token);

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $user->email);
    }

    public function test_logout_revokes_token(): void
    {
        $user = User::factory()->create();
        $token = $this->token($user);

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_protected_route_without_token_returns_401_without_json_accept_header(): void
    {

        $this->post('/api/media', $this->mediaPayload())
            ->assertStatus(401)
            ->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_regular_user_cannot_access_creator_studio(): void
    {
        $token = $this->token(User::factory()->create());

        $this->withToken($token)->postJson('/api/media', $this->mediaPayload())
            ->assertForbidden();
    }

    public function test_creator_can_upload_thumbnail_and_crud_media(): void
    {
        Storage::fake('public');
        $token = $this->token($this->creator());

        $create = $this->withToken($token)->post('/api/media', $this->mediaPayload([
            'thumbnail' => UploadedFile::fake()->image('thumb.png', 400, 600),
        ]));

        $create->assertCreated()->assertJsonPath(
            'data.thumbnail_url',
            fn ($url) => is_string($url) && str_contains($url, '/storage/thumbnails/')
        );

        $mediaId = $create->json('data.id');
        Storage::disk('public')->assertExists($create->json('data.thumbnail'));

        $this->withToken($token)->patchJson("/api/media/{$mediaId}", $this->mediaPayload([
            'title' => 'Konten Creator Updated',
        ]))->assertOk()->assertJsonPath('data.title', 'Konten Creator Updated');

        $this->withToken($token)->deleteJson("/api/media/{$mediaId}")->assertNoContent();
        $this->assertDatabaseMissing('media', ['id' => $mediaId]);
    }

    public function test_upload_rejects_invalid_file_type(): void
    {
        Storage::fake('public');
        $token = $this->token($this->creator());

        $this->withToken($token)->post('/api/media', $this->mediaPayload([
            'thumbnail' => UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf'),
        ]))->assertUnprocessable()->assertJsonValidationErrors('thumbnail');
    }
}
