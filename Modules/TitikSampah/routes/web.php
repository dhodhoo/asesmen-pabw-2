<?php

use Illuminate\Support\Facades\Route;
use Modules\TitikSampah\Http\Controllers\TitikSampahController;

// Semua pengguna yang login boleh melihat daftar titiksampah.
Route::middleware(['auth'])->group(function () {
    Route::get('titiksampah', [TitikSampahController::class, 'index'])->name('titiksampah.index');
    Route::get('titiksampah/data', [TitikSampahController::class, 'getData'])->name('titiksampah.data');
});

// Hanya petugas (admin) yang boleh mengubah data titiksampah.
Route::middleware(['auth', 'role:admin'])->group(function () {
    Route::post('titiksampah', [TitikSampahController::class, 'store'])->name('titiksampah.store');
    Route::get('titiksampah/{titiksampah}/edit', [TitikSampahController::class, 'edit'])->name('titiksampah.edit');
    Route::put('titiksampah/{titiksampah}', [TitikSampahController::class, 'update'])->name('titiksampah.update');
    Route::delete('titiksampah/{titiksampah}', [TitikSampahController::class, 'destroy'])->name('titiksampah.destroy');
});
