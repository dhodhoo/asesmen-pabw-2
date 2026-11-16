<?php

namespace Modules\TitikSampah\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Modules\Laporan\Models\Laporan;

class TitikSampah extends Model
{
    protected $table = 'titiksampah';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'nama_tps',
        'kecamatan',
        'deskripsi',
        'kapasitas_kg',
    ];

    public function laporan(): HasMany
    {
        return $this->hasMany(Laporan::class);
    }
}
