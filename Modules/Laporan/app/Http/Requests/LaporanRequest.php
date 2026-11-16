<?php

namespace Modules\Laporan\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LaporanRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'titik_sampah_id' => ['required', 'integer', 'exists:titiksampah,id'],
            'volume_sampah' => ['required', 'string', 'max:255'],
            'deskripsi' => ['required', 'string', 'max:2000'],
            'status_kondisi' => ['required', 'in:Menunggu,Diproses,Selesai'],
            'foto_bukti' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:2048'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'titik_sampah_id.required' => 'TitikSampah wajib dipilih.',
            'titik_sampah_id.exists' => 'TitikSampah yang dipilih tidak ditemukan.',
            'status_kondisi.in' => 'Status harus Menunggu, Diproses, atau Selesai.',
            'foto_bukti.image' => 'Foto harus berupa gambar.',
            'foto_bukti.mimes' => 'Foto harus berformat jpg, jpeg, atau png.',
            'foto_bukti.max' => 'Ukuran foto_bukti maksimal 2 MB.',
        ];
    }

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }
}
