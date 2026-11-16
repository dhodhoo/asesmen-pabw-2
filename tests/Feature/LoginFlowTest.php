<?php

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('petugas login lalu membuka titiksampah dan laporan', function () {
    User::create([
        'name' => 'Petugas',
        'email' => 'petugas@example.com',
        'password' => 'password',
        'role' => UserRole::Admin,
    ]);

    $this->post('/login', [
        'email' => 'petugas@example.com',
        'password' => 'password',
    ])->assertRedirect();

    $this->assertAuthenticated();

    $this->get('/titiksampah')->assertOk();
    $this->get('/laporan')->assertOk();
    $this->get('/admin/users')->assertOk();
    $this->get('/dashboard')->assertOk();
});

test('mahasiswa ditolak di halaman kelola user', function () {
    User::create([
        'name' => 'Mahasiswa',
        'email' => 'mhs@example.com',
        'password' => 'password',
        'role' => UserRole::User,
    ]);

    $this->post('/login', [
        'email' => 'mhs@example.com',
        'password' => 'password',
    ]);

    $this->get('/titiksampah')->assertOk();
    $this->get('/laporan')->assertOk();
    $this->get('/admin/users')->assertForbidden();
});
