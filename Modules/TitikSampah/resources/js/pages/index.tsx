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
import AppLayout from "@/layouts/app-layout";
import { useSharedProps } from "@/hooks/use-shared-props";
import { http, HttpError } from "@/lib/http";
import type { ValidationErrors } from "@/lib/http";
import type { BreadcrumbItem } from "@/types";

type TitikSampah = {
    id: number;
    nama_tps: string;
    kecamatan: string;
    deskripsi: string;
    kapasitas_kg: number;
    laporan_count: number;
};

type FormFields = Pick<
    TitikSampah,
    "nama_tps" | "kecamatan" | "deskripsi" | "kapasitas_kg"
>;

type Message = { type: "success" | "error"; text: string } | null;

const emptyForm: FormFields = {
    nama_tps: "",
    kecamatan: "",
    deskripsi: "",
    kapasitas_kg: 0,
};

const urls = {
    data: "/titiksampah/data",
    store: "/titiksampah",
    edit: (id: number) => `/titiksampah/${id}/edit`,
    update: (id: number) => `/titiksampah/${id}`,
    destroy: (id: number) => `/titiksampah/${id}`,
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: "TitikSampah", href: "/titiksampah" },
];

export default function Index() {
    const { isAdmin } = useSharedProps();

    const [records, setRecords] = useState<TitikSampah[]>([]);
    const [loading, setLoading] = useState(true);
    const [keyword, setKeyword] = useState("");
    const [message, setMessage] = useState<Message>(null);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<TitikSampah | null>(null);
    const [form, setForm] = useState<FormFields>(emptyForm);
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState<TitikSampah | null>(null);
    const [processingDelete, setProcessingDelete] = useState(false);

    const showError = (error: unknown, fallback: string) => {
        const text =
            error instanceof HttpError
                ? (error.data?.message ?? fallback)
                : fallback;
        setMessage({ type: "error", text });
    };

    const loadData = async () => {
        setLoading(true);

        try {
            setRecords(await http<TitikSampah[]>(urls.data));
        } catch (error) {
            showError(error, "Gagal memuat data titiksampah.");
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
            [item.nama_tps, item.kecamatan, item.deskripsi].some((v) =>
                v.toLowerCase().includes(q),
            ),
        );
    }, [records, keyword]);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setDialogOpen(true);
    };

    const openEdit = async (id: number) => {
        try {
            const data = await http<TitikSampah>(urls.edit(id));

            setEditing(data);
            setForm({
                nama_tps: data.nama_tps,
                kecamatan: data.kecamatan,
                deskripsi: data.deskripsi,
                kapasitas_kg: data.kapasitas_kg,
            });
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
            formData.append(key, String(value)),
        );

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
            if (error instanceof HttpError) {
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
            <Head title="TitikSampah" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-semibold">
                            Data TitikSampah{" "}
                            <Badge variant="secondary">{records.length}</Badge>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {isAdmin
                                ? "Petugas dapat menambah, mengubah, dan menghapus titiksampah."
                                : "Mahasiswa hanya dapat melihat daftar titiksampah."}
                        </p>
                    </div>
                    {isAdmin && (
                        <Button onClick={openCreate}>
                            <Plus /> Tambah TitikSampah
                        </Button>
                    )}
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
                        placeholder="Cari nama_tps, kecamatan, deskripsi..."
                        className="pl-9"
                    />
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-left">
                            <tr>
                                <th className="px-4 py-3 font-medium">No</th>
                                <th className="px-4 py-3 font-medium">Nama</th>
                                <th className="px-4 py-3 font-medium">
                                    Kecamatan
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    Deskripsi
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    Kapasitas
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    Laporan
                                </th>
                                {isAdmin && (
                                    <th className="px-4 py-3 text-right font-medium">
                                        Aksi
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-8 text-center text-muted-foreground"
                                    >
                                        <LoaderCircle className="mx-auto size-5 animate-spin" />
                                    </td>
                                </tr>
                            )}
                            {!loading && filtered.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-8 text-center text-muted-foreground"
                                    >
                                        {records.length === 0
                                            ? "Belum ada data titiksampah."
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
                                            {item.nama_tps}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.kecamatan}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.deskripsi}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.kapasitas_kg}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.laporan_count}
                                        </td>
                                        {isAdmin && (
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
                                        )}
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
                                {editing
                                    ? "Edit TitikSampah"
                                    : "Tambah TitikSampah"}
                            </DialogTitle>
                            <DialogDescription>
                                Lengkapi data titiksampah.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-2">
                            <Label htmlFor="nama_tps">
                                Nama <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="nama_tps"
                                name="nama_tps"
                                value={form.nama_tps}
                                onChange={handleChange}
                                aria-invalid={!!errors.nama_tps}
                            />
                            <InputError message={errors.nama_tps?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="kecamatan">
                                Kecamatan{" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="kecamatan"
                                name="kecamatan"
                                value={form.kecamatan}
                                onChange={handleChange}
                                aria-invalid={!!errors.kecamatan}
                            />
                            <InputError message={errors.kecamatan?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="deskripsi">
                                Deskripsi{" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="deskripsi"
                                name="deskripsi"
                                value={form.deskripsi}
                                onChange={handleChange}
                                aria-invalid={!!errors.deskripsi}
                            />
                            <InputError message={errors.deskripsi?.[0]} />
                        </div>

                        <div className="grid gap-2">
                            <Label>
                                Kapasitas{" "}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="kapasitas_kg"
                                name="kapasitas_kg"
                                value={form.kapasitas_kg}
                                onChange={handleChange}
                                aria-invalid={!!errors.kapasitas_kg}
                                type="number"
                            />
                            <InputError message={errors.kapasitas_kg?.[0]} />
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
                description={`Yakin ingin menghapus titiksampah ${deleting?.nama_tps}? Semua laporan terkait ikut terhapus.`}
                processing={processingDelete}
                onConfirm={handleDelete}
                onOpenChange={(open) => !open && setDeleting(null)}
            />
        </AppLayout>
    );
}
