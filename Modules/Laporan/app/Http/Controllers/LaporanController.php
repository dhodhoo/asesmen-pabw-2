<?php

namespace Modules\Laporan\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Modules\TitikSampah\Models\TitikSampah;
use Modules\Laporan\Http\Requests\LaporanRequest;
use Modules\Laporan\Models\Laporan;

class LaporanController extends Controller
{
    /**
     * Display the React page. Data is loaded via AJAX.
     */
    public function index(): Response
    {
        return Inertia::render('Laporan::index');
    }

    /**
     * Return complaints as JSON.
     *
     * Admin melihat semua laporan; user biasa hanya melihat miliknya sendiri.
     */
    public function getData(): JsonResponse
    {
        $user = Auth::user();

        $query = Laporan::with(['titiksampah', 'user'])->latest();

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        return response()->json($query->get());
    }

    /**
     * Daftar titiksampah untuk dropdown pada form laporan.
     */
    public function fasilitasList(): JsonResponse
    {
        return response()->json(
            TitikSampah::orderBy('nama_tps')->get(['id', 'nama_tps', 'kecamatan'])
        );
    }

    /**
     * Store a newly created complaint. user_id diisi dari pengguna yang login.
     */
    public function store(LaporanRequest $request): JsonResponse
    {
        $data = $request->safe()->except('foto_bukti');

        $data['user_id'] = Auth::id();

        if ($request->hasFile('foto_bukti')) {
            $data['foto_bukti'] = $request->file('foto_bukti')->store('foto_bukti_laporan', 'public');
        }

        Laporan::create($data);

        return response()->json(['success' => 'Laporan berhasil dikirim.'], 201);
    }

    /**
     * Return a single complaint for the edit form.
     */
    public function edit(Laporan $laporan): JsonResponse
    {
        return response()->json($laporan);
    }

    /**
     * Update the specified complaint.
     */
    public function update(LaporanRequest $request, Laporan $laporan): JsonResponse
    {
        $data = $request->safe()->except('foto_bukti');

        if ($request->hasFile('foto_bukti')) {
            if ($laporan->foto_bukti) {
                Storage::disk('public')->delete($laporan->foto_bukti);
            }

            $data['foto_bukti'] = $request->file('foto_bukti')->store('foto_bukti_laporan', 'public');
        }

        $laporan->update($data);

        return response()->json(['success' => 'Laporan berhasil diperbarui.']);
    }

    /**
     * Remove the specified complaint and its uploaded photo.
     */
    public function destroy(Laporan $laporan): JsonResponse
    {
        if ($laporan->foto_bukti) {
            Storage::disk('public')->delete($laporan->foto_bukti);
        }

        $laporan->delete();

        return response()->json(['success' => 'Laporan berhasil dihapus.']);
    }
}
