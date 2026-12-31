<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => [
                'required',
                'string',
                'max:255',

                Rule::unique('media', 'title')->ignore($this->route('medium') ?? $this->route('media')),
            ],
            'type' => ['required', Rule::in(['anime', 'manga'])],
            'rating' => ['required', 'numeric', 'between:0,10'],
            'units' => ['required', 'integer', 'min:1'],
            'aura' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:5000'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            'cover_url' => ['nullable', 'url:http,https', 'max:2048'],
        ];
    }
}
