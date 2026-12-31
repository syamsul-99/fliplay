<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class UserController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return UserResource::collection(User::orderBy('id')->get());
    }

    public function collection(User $user): UserResource
    {
        return new UserResource($user->load('media'));
    }

    public function attach(Request $request, User $user): JsonResponse
    {
        if ($request->filled('media_id')) {
            $validated = $request->validate([
                'media_id' => ['required', 'integer', 'exists:media,id'],
            ]);
            $mediaId = (int) $validated['media_id'];
        } else {
            $validated = $request->validate([
                'title' => ['required', 'string', 'max:255'],
                'type' => ['required', 'in:anime,manga'],
                'rating' => ['nullable', 'numeric', 'between:0,10'],
                'units' => ['nullable', 'integer', 'min:1'],
                'aura' => ['nullable', 'string', 'max:100'],
                'description' => ['nullable', 'string'],
                'cover_url' => ['nullable', 'url:http,https', 'max:500'],
            ]);

            $title = trim($validated['title']);
            $media = Media::whereRaw('LOWER(title) = ?', [mb_strtolower($title)])->first();

            if (! $media) {
                $media = Media::create([
                    'title' => $title,
                    'type' => $validated['type'],
                    'rating' => $validated['rating'] ?? 0,
                    'units' => $validated['units'] ?? 1,
                    'aura' => $validated['aura'] ?? 'Populer',
                    'description' => $validated['description'] ?? null,
                    'cover_url' => $validated['cover_url'] ?? null,
                ]);
            }

            $mediaId = (int) $media->id;
        }

        if ($user->media()->whereKey($mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di daftar favorit Anda.',
            ], 409);
        }

        $user->media()->attach($mediaId);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke favorit.',
            'media' => new MediaResource(Media::with('users')->findOrFail($mediaId)),
        ], 201);
    }

    public function detach(User $user, Media $media): JsonResponse|Response
    {
        if (! $user->media()->whereKey($media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ada di daftar favorit Anda.',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->noContent();
    }
}
