<?php

namespace Modules\Laporan\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Modules\TitikSampah\Models\TitikSampah;

class Laporan extends Model
{
    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */

    protected $table = 'laporan';
    protected $fillable = [
        'user_id',
        'titik_sampah_id',
        'volume_sampah',
        'deskripsi',
        'status_kondisi',
        'foto_bukti',
    ];

    /**
     * The accessors to append to the model's array and JSON form.
     *
     * @var list<string>
     */
    protected $appends = [
        'foto_bukti_url',
        'nama_tps_pelapor',
        'nama_titik_sampah',
    ];

    /**
     * Public URL of the uploaded photo, or null when there is no photo.
     */
    protected function fotoUrl(): Attribute
    {
        return Attribute::get(fn(): ?string => $this->foto_bukti ? asset('storage/' . $this->foto_bukti) : null);
    }

    /**
     * Nama pengguna yang membuat laporan (relasi ke tabel users).
     */
    protected function namaPelapor(): Attribute
    {
        return Attribute::get(fn(): ?string => $this->user?->name);
    }

    /**
     * Nama titiksampah yang diadukan (relasi ke modul TitikSampah).
     */
    protected function nama_tpsTitikSampah(): Attribute
    {
        return Attribute::get(fn(): ?string => $this->titiksampah?->nama_tps);
    }

    /**
     * Laporan dimiliki oleh satu pengguna.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Laporan menunjuk satu titiksampah.
     *
     * @return BelongsTo<TitikSampah, $this>
     */
    public function titikSampah(): BelongsTo
    {
        return $this->belongsTo(TitikSampah::class);
    }
}
