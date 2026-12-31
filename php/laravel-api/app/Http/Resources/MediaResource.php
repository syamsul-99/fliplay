<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'type' => $this->type,
            'rating' => $this->rating,
            'units' => $this->units,
            'aura' => $this->aura,
            'description' => $this->description,
            'thumbnail' => $this->thumbnail,
            'cover_url' => $this->cover_url,
            'thumbnail_url' => $this->thumbnail ? Storage::disk('public')->url($this->thumbnail) : $this->cover_url,
            'users' => UserResource::collection($this->whenLoaded('users')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
