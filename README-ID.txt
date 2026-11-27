WPTC TO3 – SUMBER APLIKASI

Status paket: kerangka aplikasi peserta + Netlify Functions sudah disiapkan. Ini BELUM dipublikasikan dan BELUM siap dipakai peserta sebelum deploy, konfigurasi rahasia, pengujian, serta integrasi impor CAT selesai.

FITUR YANG SUDAH ADA DI SUMBER
- Landing identitas peserta dan Pakta Integritas.
- Delapan mapel dengan urutan tetap.
- 90 menit global berdasarkan waktu server saat sesi dibuat.
- Pengacakan nomor soal per mapel per sesi.
- Pilihan jawaban, autosave ke Netlify Blobs, dan fallback localStorage.
- Pemulihan sesi memakai username tanpa mengulang timer.
- Kode hasil setelah ujian selesai.
- Endpoint admin untuk mengambil hasil dengan secret.
- Lembar soal ditampilkan dari gambar halaman sumber agar rumus, diagram, dan teks pada dokumen tidak diubah.

BELUM SELESAI / WAJIB SEBELUM DIGUNAKAN
1. Tambahkan logo asli: salin file C:\xampp_baru\htdocs\WPTC-NARC\assets\img\logo-wptc.png ke public\assets\img\logo-wptc.png.
2. Deploy melalui repository Git yang dihubungkan ke Netlify. Netlify Drop statis saja tidak cukup untuk menjalankan Netlify Functions.
3. Atur environment variable TO3_ADMIN_SECRET di Netlify dengan nilai acak rahasia yang panjang.
4. Uji sesi, autosave, resume, timer, dan kode hasil dengan akun uji.
5. Buat importer TO3 pada CAT setelah skema tabel CAT yang benar diperiksa. Endpoint admin-result mengembalikan data peserta dan jawaban; importer harus mengambilnya dengan Authorization: Bearer TO3_ADMIN_SECRET. Tidak ada perubahan pada database CAT dalam paket ini.
6. Verifikasi sumber kunci dan pemetaan skor secara teknis sesuai keputusan pemilik. Paket ini tidak mengubah atau mengoreksi isi soal/kunci.

CATATAN PENTING
- File sumber asli 8 SOAL TRYOUT 3 - 28 NOV 2026.docx tetap dipertahankan di luar paket aplikasi.
- Gambar halaman yang digunakan hanya halaman soal, bukan halaman kunci/pembahasan.
- Skema nilai final tetap Akademik 55% + Psikologi 45%; perhitungan CAT belum diintegrasikan.
- Username saja untuk pemulihan sesi mengikuti spesifikasi, tetapi bukan autentikasi kuat. Jangan gunakan username yang mudah ditebak jika peserta membutuhkan privasi tinggi.
