<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Daftar Media FlipPlay</title>
    <style>
        :root {
            color-scheme: light;
            --bg: #f4f6fb;
            --card: #ffffff;
            --text: #1f2937;
            --muted: #6b7280;
            --line: #e5e7eb;
            --accent: #2563eb;
            --accent-soft: #dbeafe;
        }

        * { box-sizing: border-box; }

        body {
            margin: 0;
            background: var(--bg);
            color: var(--text);
            font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
            line-height: 1.5;
        }

        .wrap {
            max-width: 1120px;
            margin: 0 auto;
            padding: 40px 20px;
        }

        .head {
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            gap: 16px;
            margin-bottom: 20px;
            flex-wrap: wrap;
        }

        h1 {
            margin: 0 0 4px;
            font-size: 26px;
            letter-spacing: -0.02em;
        }

        .sub {
            margin: 0;
            color: var(--muted);
            font-size: 14px;
        }

        .api-link {
            color: var(--accent);
            font-size: 14px;
            text-decoration: none;
            font-weight: 600;
        }

        .api-link:hover { text-decoration: underline; }

        .card {
            background: var(--card);
            border: 1px solid var(--line);
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
        }

        .table-scroll { overflow-x: auto; }

        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 14px;
            min-width: 760px;
        }

        th, td {
            padding: 12px 16px;
            text-align: left;
            border-bottom: 1px solid var(--line);
            vertical-align: middle;
        }

        th {
            background: #f9fafb;
            color: #374151;
            font-size: 12px;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            white-space: nowrap;
        }

        tbody tr:hover { background: #f8fafc; }
        tbody tr:last-child td { border-bottom: 0; }

        .thumb {
            width: 56px;
            height: 72px;
            object-fit: cover;
            border-radius: 8px;
            border: 1px solid var(--line);
            background: #eef2ff;
            display: block;
        }

        .empty-thumb {
            width: 56px;
            height: 72px;
            border-radius: 8px;
            border: 1px dashed #cbd5e1;
            display: grid;
            place-items: center;
            color: #94a3b8;
            font-size: 11px;
            background: #f8fafc;
        }

        .title { font-weight: 600; }

        .badge {
            display: inline-block;
            padding: 2px 10px;
            border-radius: 999px;
            background: var(--accent-soft);
            color: #1d4ed8;
            font-size: 12px;
            font-weight: 600;
            text-transform: capitalize;
        }

        .muted { color: var(--muted); }

        .empty {
            padding: 48px 20px;
            text-align: center;
            color: var(--muted);
        }

        @media (max-width: 640px) {
            .wrap { padding: 24px 14px; }
            h1 { font-size: 22px; }
        }
    </style>
</head>
<body>
    <main class="wrap">
        <div class="head">
            <div>
                <h1>Daftar Media FlipPlay</h1>
                <p class="sub">
                    {{ $media->count() }} media tersimpan di database
                    <strong>flipplay_api.media</strong>.
                </p>
            </div>
            <a class="api-link" href="{{ url('/api/media') }}">Lihat JSON API &rarr;</a>
        </div>

        <div class="card">
            @if ($media->isEmpty())
                <div class="empty">Belum ada media. Tambahkan lewat Postman sebagai creator.</div>
            @else
                <div class="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Thumbnail</th>
                                <th>Judul</th>
                                <th>Tipe</th>
                                <th>Rating</th>
                                <th>Units</th>
                                <th>Aura</th>
                                <th>Koleksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($media as $item)
                                <tr>
                                    <td class="muted">{{ $item->id }}</td>
                                    <td>
                                        @if ($item->thumbnail)
                                            <img
                                                class="thumb"
                                                src="{{ asset('storage/'.$item->thumbnail) }}"
                                                alt="Thumbnail {{ $item->title }}"
                                                loading="lazy"
                                            >
                                        @else
                                            <div class="empty-thumb">Tidak ada</div>
                                        @endif
                                    </td>
                                    <td class="title">{{ $item->title }}</td>
                                    <td><span class="badge">{{ $item->type }}</span></td>
                                    <td>{{ number_format((float) $item->rating, 1) }}</td>
                                    <td>{{ $item->units }}</td>
                                    <td>{{ $item->aura }}</td>
                                    <td>{{ $item->users_count }} user</td>
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            @endif
        </div>
    </main>
</body>
</html>
