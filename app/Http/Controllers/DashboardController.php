<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\TitikSampah\Models\TitikSampah;
use Modules\Laporan\Models\Laporan;

class DashboardController extends Controller
{
    /**
     * Ringkasan jumlah data untuk petugas dan mahasiswa.
     */
    public function __invoke(Request $request): Response
    {
        return Inertia::render('dashboard', [
            'totalTitikSampah' => TitikSampah::count(),
            'totalLaporan' => Laporan::count(),
            'totalUsers' => $request->user()->isAdmin() ? User::count() : null,
        ]);
    }
}
