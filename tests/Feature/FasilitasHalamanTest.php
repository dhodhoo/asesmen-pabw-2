<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('halaman titiksampah render', function () {
    $this->actingAs(User::factory()->admin()->create())
        ->get('/titiksampah')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('TitikSampah::index', false));
});
