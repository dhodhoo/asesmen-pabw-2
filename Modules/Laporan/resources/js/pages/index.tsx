import { Head } from "@inertiajs/react";
import { LoaderCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { AlertMessage } from "@/components/alert-message";
import { ConfirmDialog } from "@/components/confirm-dialog";
import InputError from "@/components/input-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import AppLayout from "@/layouts/app-layout";
import { useSharedProps } from "@/hooks/use-shared-props";
import { http, HttpError } from "@/lib/http";
import type { ValidationErrors } from "@/lib/http";
import type { BreadcrumbItem } from "@/types";

type Laporan = {
    id: number;
    user_id: number;
    titik_sampah_id: number;
    volume_sampah: string;
    deskripsi: string;
    status_kondisi: string;
    foto_bukti: string | null;
    foto_bukti_url: string | null;
    nama_tps_pelapor: string | null;
    nama_titik_sampah: string | null;
};

type FasilitasOption = { id: number; nama_tps: string; kecamatan: string };

type FormFields = {
    titik_sampah_id: string;
    volume_sampah: string;
    deskripsi: string;
    status_kondisi: string;
};

type Message = { type: "success" | "error"; text: string } | null;

const STATUS = ["Menunggu", "Diproses", "Selesai"];

const emptyForm: FormFields = {
    titik_sampah_id: "",
    volume_sampah: "",
    deskripsi: "",
    status_kondisi: "Menunggu",
};

const urls = {
    data: "/laporan/data",
    titiksampah: "/laporan/titiksampah",
    store: "/laporan",
    edit: (id: number) => `/laporan/${id}/edit`,
    update: (id: number) => `/laporan/${id}`,
    destroy: (id: number) => `/laporan/${id}`,
};

const breadcrumbs: BreadcrumbItem[] = [{ title: "Laporan", href: "/laporan" }];

export default function Index() {
    const { isAdmin } = useSharedProps();

    const [records, setRecords] = useState<Laporan[]>([]);
    const [titiksampah, setTitikSampah] = useState<FasilitasOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [keyword, setKeyword] = useState("");
    const [message, setMessage] = useState<Message>(null);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<Laporan | null>(null);
    const [form, setForm] = useState<FormFields>(emptyForm);
    const [foto_bukti, setFoto] = useState<File | null>(null);
    const [fotoKey, setFotoKey] = useState(0);
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState<Laporan | null>(null);
    const [processingDelete, setProcessingDelete] = useState(false);

    const showError = (error: unknown, fallback: string) => {
        const text =
            error instanceof HttpError
                ? (error.data?.message ?? fallback)
                : fallback;
        setMessage({ type: "error", text });
    };

    // Admin melihat semua laporan; user hanya miliknya. Daftar titiksampah untuk dropdown.
    const loadData = async () => {
        setLoading(true);

        try {
            const [list, options] = await Promise.all([
                http<Laporan[]>(urls.data),
                http<FasilitasOption[]>(urls.titiksampah),
            ]);

            setRecords(list);
            setTitikSampah(options);
        } catch (error) {
            showError(error, "Gagal memuat data laporan.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const filtered = useMemo(() => {
        const q = keyword.trim().toLowerCase();

        if (q === "") {
            return records;
        }

        return records.filter((item) =>
            [
                item.volume_sampah,
                item.deskripsi,
                item.status_kondisi,
                item.nama_titik_sampah ?? "",
                item.nama_tps_pelapor ?? "",
            ].some((v) => v.toLowerCase().includes(q)),
        );
    }, [records, keyword]);

    const resetFotoAndErrors = () => {
        setFoto(null);
        setFotoKey((k) => k + 1);
        setErrors({});
    };

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        resetFotoAndErrors();
        setDialogOpen(true);
    };

    const openEdit = async (id: number) => {
        try {
            const data = await http<Laporan>(urls.edit(id));

            setEditing(data);
            setForm({
                titik_sampah_id: String(data.titik_sampah_id),
                volume_sampah: data.volume_sampah,
                deskripsi: data.deskripsi,
                status_kondisi: data.status_kondisi,
            });
            resetFotoAndErrors();
            setDialogOpen(true);
        } catch (error) {
            showError(error, "Data tidak ditemukan.");
        }
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [event.target.name]: event.target.value });
    };

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        const formData = new FormData();
        Object.entries(form).forEach(([key, value]) =>
            formData.append(key, value),
        );

        if (foto_bukti) {
            formData.append("foto_bukti", foto_bukti);
        }

        if (editing) {
            formData.append("_method", "PUT");
        }

        try {
            const result = await http<{ success: string }>(
                editing ? urls.update(editing.id) : urls.store,
                { method: "POST", body: formData },
            );

            setDialogOpen(false);
            setMessage({ type: "success", text: result.success });
            await loadData();
        } catch (error) {
            if (error instanceof HttpError && error.status_kondisi === 422) {
                setErrors(error.data?.errors ?? {});
            } else {
                showError(error, "Terjadi kesalahan, silakan coba lagi.");
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleting) {
            return;
        }

        setProcessingDelete(true);

        try {
            const result = await http<{ success: string }>(
                urls.destroy(deleting.id),
                {
                    method: "DELETE",
                },
            );

            setMessage({ type: "success", text: result.success });
            await loadData();
        } catch (error) {
            showError(error, "Data gagal dihapus.");
        } finally {
            setProcessingDelete(false);
            setDeleting(null);
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Laporan" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-semibold">
                            Laporan Kerusakan{" "}
                            <Badge variant="secondary">{records.length}</Badge>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin
                                ? "Semua laporan dari seluruh mahasiswa."
                                : "Daftar laporan yang Anda kirim."}
                        </p>
                    </div>
                    <Button onClick={openCreate}>
                        <Plus /> Buat Laporan
                    </Button>
                </div>

                <AlertMessage
                    type={message?.type ?? "success"}
                    message={message?.text}
                    onClose={() => setMessage(null)}
                />

                <div className="relative max-w-sm">
                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={keyword}
                        onChange={(event) => setKeyword(event.target.value)}
                        placeholder="Cari volume_sampah, titiksampah, pelapor..."
                        className="pl-9"
                    />
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-left">
                            <tr>
                                <th className="px-4 py-3 font-medium">No</th>
                                <th className="px-4 py-3 font-medium">
                                    TitikSampah
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    Volume Sampah
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    Deskripsi
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    Status
                                </th>
                                <th className="px-4 py-3 font-medium">Foto</th>
                                <th className="px-4 py-3 text-right font-medium">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-8 text-center text-muted-foreground"
                                    >
                                        <LoaderCircle className="mx-auto size-5 animate-spin" />
                                    </td>
                                </tr>
                            )}
                            {!loading && filtered.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-8 text-center text-muted-foreground"
                                    >
                                        {records.length === 0
                                            ? "Belum ada laporan."
                                            : "Data tidak ditemukan."}
                                    </td>
                                </tr>
                            )}
                            {!loading &&
                                filtered.map((item, index) => (
                                    <tr key={item.id} className="border-t">
                                        <td className="px-4 py-3">
                                            {index + 1}
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            {item.nama_titik_sampah ?? "-"}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.volume_sampah}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.nama_tps_pelapor ?? "-"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                variant={
                                                    item.status_kondisi ===
                                                    "Selesai"
                                                        ? "secondary"
                                                        : item.status_kondisi ===
                                                            "Diproses"
                                                          ? "default"
                                                          : "destructive"
                                                }
                                            >
                                                {item.status_kondisi}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.foto_bukti_url ? (
                                                <a
                                                    href={item.foto_bukti_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-primary underline-offset-4 hover:underline"
                                                >
                                                    Lihat foto_bukti
                                                </a>
                                            ) : (
                                                <span className="text-muted-foreground">
                                                    -
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openEdit(item.id)
                                                    }
                                                >
                                                    <Pencil /> Edit
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() =>
                                                        setDeleting(item)
                                                    }
                                                >
                                                    <Trash2 /> Hapus
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => !saving && setDialogOpen(open)}
            >
                <DialogContent className="sm:max-w-lg">
                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        className="space-y-4"
                    >
                        <DialogHeader>
                            <DialogTitle>
                                {editing ? "Edit Laporan" : "Buat Laporan"}
                            </DialogTitle>
                            <DialogDescription>
                                Pilih titiksampah yang rusak, lalu jelaskan
                                kerusakannya.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-2">
                            <Label>
                                TitikSampah{" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={form.titik_sampah_id}
                                onValueChange={(value) =>
                                    setForm({ ...form, titik_sampah_id: value })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih titiksampah" />
                                </SelectTrigger>
                                <SelectContent>
                                    {titiksampah.map((f) => (
                                        <SelectItem
                                            key={f.id}
                                            value={String(f.id)}
                                        >
                                            {f.nama_tps} | {f.kecamatan}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.titik_sampah_id?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="volume_sampah">
                                Volume Sampah{" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="volume_sampah"
                                name="volume_sampah"
                                value={form.volume_sampah}
                                onChange={handleChange}
                                aria-invalid={!!errors.volume_sampah}
                            />
                            <InputError message={errors.volume_sampah?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="deskripsi">
                                Deskripsi{" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <textarea
                                id="deskripsi"
                                name="deskripsi"
                                rows={3}
                                value={form.deskripsi}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        deskripsi: event.target.value,
                                    })
                                }
                                aria-invalid={!!errors.deskripsi}
                                className="min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            />
                            <InputError message={errors.deskripsi?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label>
                                Status <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={form.status_kondisi}
                                onValueChange={(value) =>
                                    setForm({ ...form, status_kondisi: value })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {STATUS.map((s) => (
                                        <SelectItem key={s} value={s}>
                                            {s}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.status_kondisi?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="foto_bukti">Foto Kerusakan</Label>
                            <Input
                                key={fotoKey}
                                id="foto_bukti"
                                type="file"
                                accept=".jpg,.jpeg,.png"
                                onChange={(event) =>
                                    setFoto(event.target.files?.[0] ?? null)
                                }
                                aria-invalid={!!errors.foto_bukti}
                            />
                            <p className="text-xs text-muted-foreground">
                                Format jpg, jpeg, atau png, maksimal 2 MB.
                            </p>
                            <InputError message={errors.foto_bukti?.[0]} />
                        </div>

                        <DialogFooter className="gap-2">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setDialogOpen(false)}
                                disabled={saving}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={saving}>
                                {saving && (
                                    <LoaderCircle className="animate-spin" />
                                )}
                                {saving ? "Menyimpan..." : "Simpan"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={deleting !== null}
                description={`Yakin ingin menghapus laporan "${deleting?.volume_sampah}"?`}
                processing={processingDelete}
                onConfirm={handleDelete}
                onOpenChange={(open) => !open && setDeleting(null)}
            />
        </AppLayout>
    );
}
