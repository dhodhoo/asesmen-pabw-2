<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('dashboard render dengan props hitungan', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard', false)
            ->has('totalTitikSampah')
            ->has('totalLaporan')
            ->has('totalUsers'));
});

test('halaman laporan render', function () {
    $this->actingAs(User::factory()->create())
        ->get('/laporan')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Laporan::index', false));
});

test('mahasiswa tidak boleh membuka kelola user', function () {
    $this->actingAs(User::factory()->create())
        ->get('/admin/users')
        ->assertForbidden();
});

test('admin bisa membuka kelola user', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->get('/admin/users')
        ->assertOk();
});
