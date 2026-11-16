<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\TitikSampah\Models\TitikSampah;
use Modules\Laporan\Models\Laporan;

uses(RefreshDatabase::class);

beforeEach(function () {
    Storage::fake('public');
});

function dataTitikSampah(array $overrides = []): array
{
    return [
        'nama_tps' => 'Lab Komputer 1',
        'kecamatan' => 'Gedung A',
        'deskripsi' => 'Laboratorium',
        'kondisi' => 'Rusak Ringan',
        ...$overrides,
    ];
}

test('admin bisa membuka halaman index modul titiksampah', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->get('/titiksampah')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('TitikSampah::index', false));
});

test('user biasa tidak boleh menambah titiksampah', function () {
    $this->actingAs(User::factory()->create())
        ->post('/titiksampah', dataTitikSampah())
        ->assertForbidden();
});

test('admin bisa menyimpan titiksampah beserta foto_bukti', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->post('/titiksampah', dataTitikSampah(['foto_bukti' => UploadedFile::fake()->image('lab.jpg')]))
        ->assertCreated();

    $titiksampah = TitikSampah::firstOrFail();

    expect($titiksampah->nama_tps)->toBe('Lab Komputer 1')
        ->and($titiksampah->foto_bukti)->not->toBeNull();

    Storage::disk('public')->assertExists($titiksampah->foto_bukti);
});

test('data titiksampah menyertakan jumlah laporan', function () {
    $titiksampah = TitikSampah::create(dataTitikSampah());
    $user = User::factory()->create();

    Laporan::create([
        'user_id' => $user->id,
        'titik_sampah_id' => $titiksampah->id,
        'volume_sampah' => 'AC rusak',
        'deskripsi' => 'AC tidak dingin sejak minggu lalu.',
        'status_kondisi' => 'Menunggu',
    ]);

    $this->actingAs($user)
        ->get('/titiksampah/data')
        ->assertOk()
        ->assertJsonPath('0.laporan_count', 1);
});

test('laporan menyimpan user_id dari pengguna yang login', function () {
    $user = User::factory()->create();
    $titiksampah = TitikSampah::create(dataTitikSampah());

    $this->actingAs($user)->post('/laporan', [
        'titik_sampah_id' => $titiksampah->id,
        'volume_sampah' => 'AC rusak',
        'deskripsi' => 'AC tidak dingin sejak minggu lalu.',
        'status_kondisi' => 'Menunggu',
    ])->assertCreated();

    expect(Laporan::firstOrFail()->user_id)->toBe($user->id);
});

test('laporan memakai dua relasi dengan benar', function () {
    $user = User::factory()->create(['name' => 'Siti']);
    $titiksampah = TitikSampah::create(dataTitikSampah(['nama_tps' => 'Perpustakaan']));

    $laporan = Laporan::create([
        'user_id' => $user->id,
        'titik_sampah_id' => $titiksampah->id,
        'volume_sampah' => 'Rak rusak',
        'deskripsi' => 'Rak buku patah.',
        'status_kondisi' => 'Diproses',
    ]);

    $fresh = Laporan::with(['titiksampah', 'user'])->findOrFail($laporan->id);

    expect($fresh->titiksampah->nama_tps)->toBe('Perpustakaan')
        ->and($fresh->user->name)->toBe('Siti')
        ->and($titiksampah->laporan()->count())->toBe(1);
});

test('user hanya melihat pengaduannya sendiri', function () {
    $siti = User::factory()->create();
    $budi = User::factory()->create();
    $titiksampah = TitikSampah::create(dataTitikSampah());

    foreach ([$siti, $budi] as $pelapor) {
        Laporan::create([
            'user_id' => $pelapor->id,
            'titik_sampah_id' => $titiksampah->id,
            'volume_sampah' => 'Laporan '.$pelapor->id,
            'deskripsi' => 'Deskripsi laporan.',
            'status_kondisi' => 'Menunggu',
        ]);
    }

    $this->actingAs($siti)
        ->get('/laporan/data')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.user_id', $siti->id);
});

test('admin melihat semua laporan', function () {
    $titiksampah = TitikSampah::create(dataTitikSampah());

    foreach (User::factory()->count(2)->create() as $pelapor) {
        Laporan::create([
            'user_id' => $pelapor->id,
            'titik_sampah_id' => $titiksampah->id,
            'volume_sampah' => 'Laporan',
            'deskripsi' => 'Deskripsi laporan.',
            'status_kondisi' => 'Menunggu',
        ]);
    }

    $this->actingAs(User::factory()->admin()->create())
        ->get('/laporan/data')
        ->assertOk()
        ->assertJsonCount(2);
});

test('titiksampah wajib dipilih saat membuat laporan', function () {
    $this->actingAs(User::factory()->create())
        ->postJson('/laporan', [
            'volume_sampah' => 'Tanpa titiksampah',
            'deskripsi' => 'Deskripsi.',
            'status_kondisi' => 'Menunggu',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors('titik_sampah_id');
});

test('menghapus titiksampah ikut menghapus pengaduannya', function () {
    $admin = User::factory()->admin()->create();
    $titiksampah = TitikSampah::create(dataTitikSampah());

    Laporan::create([
        'user_id' => User::factory()->create()->id,
        'titik_sampah_id' => $titiksampah->id,
        'volume_sampah' => 'AC rusak',
        'deskripsi' => 'AC tidak dingin.',
        'status_kondisi' => 'Menunggu',
    ]);

    $this->actingAs($admin)->delete("/titiksampah/{$titiksampah->id}")->assertOk();

    expect(TitikSampah::count())->toBe(0)
        ->and(Laporan::count())->toBe(0);
});
