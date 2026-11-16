<?php

namespace Modules\TitikSampah\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;
use Modules\TitikSampah\Http\Requests\TitikSampahRequest;
use Modules\TitikSampah\Models\TitikSampah;

class TitikSampahController extends Controller
{
    /**
     * Display the React page. Data is loaded via AJAX.
     */
    public function index(): Response
    {
        return Inertia::render('TitikSampah::index');
    }

    /**
     * Return all facilities as JSON, with the complaint count per facility.
     */
    public function getData(): JsonResponse
    {
        return response()->json(
            TitikSampah::withCount('laporan')->latest()->get()
        );
    }

    /**
     * Store a newly created facility together with its uploaded photo.
     */
    public function store(TitikSampahRequest $request): JsonResponse
    {
        $data = $request->safe();

        TitikSampah::create($data);

        return response()->json(['success' => 'TitikSampah berhasil disimpan.'], 201);
    }

    /**
     * Return a single facility for the edit form.
     */
    public function edit(TitikSampah $titiksampah): JsonResponse
    {
        return response()->json($titiksampah);
    }

    /**
     * Update the specified facility. The old photo is replaced only when a new one is uploaded.
     */
    public function update(TitikSampahRequest $request, TitikSampah $titiksampah): JsonResponse
    {
        $data = $request->safe()->except('foto_bukti');

        $titiksampah->update($data);

        return response()->json(['success' => 'TitikSampah berhasil diperbarui.']);
    }

    /**
     * Remove the specified facility and its uploaded photo.
     */
    public function destroy(TitikSampah $titiksampah): JsonResponse
    {

        $titiksampah->delete();

        return response()->json(['success' => 'TitikSampah berhasil dihapus.']);
    }
}
