<?php

namespace App\Http\Controllers;

use App\Models\Media;
use Illuminate\View\View;

class MediaWebController extends Controller
{
    public function index(): View
    {
        $media = Media::withCount('users')->latest()->get();

        return view('media.index', compact('media'));
    }
}
