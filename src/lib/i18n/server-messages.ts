import type { Locale } from "./types";

// Server code answers in English. These are the same messages in Indonesian,
// written without "kamu" or "Anda" because students and staff both read them.
const EXACT_MESSAGES: Record<string, string> = {
  "A class with that name already exists in the active term.":
    "Sudah ada kelas dengan nama itu di tahun ajaran ini.",
  "Add at least one question before publishing this exam.":
    "Tambahkan minimal satu soal sebelum membagikan ujian.",
  "An academic year with that name already exists.":
    "Sudah ada tahun ajaran dengan nama itu.",
  "A subject with that code already exists.":
    "Sudah ada mata pelajaran dengan kode itu.",
  "This year is in use, so it cannot be deleted.":
    "Tahun ajaran ini sudah dipakai, jadi tidak bisa dihapus.",
  "This subject is taught in a class, so it cannot be deleted.":
    "Mata pelajaran ini sudah dipakai di kelas, jadi tidak bisa dihapus.",
  "Create and activate an academic year first.":
    "Buat dan aktifkan tahun ajaran dulu.",
  "Current password is incorrect.": "Sandi saat ini salah.",
  "Exam attempt is already closed.": "Ujian ini sudah selesai.",
  "Exam is locked.": "Ujian terkunci.",
  "Exam is locked. Ask your teacher to unlock or finalize it.":
    "Ujian terkunci. Minta guru untuk membukanya.",
  "Exam is not available.": "Ujian tidak tersedia.",
  "Exam time has expired.": "Waktu ujian sudah habis.",
  "File is required": "Pilih file dulu.",
  "File must be between 1 byte and 10 MB": "Ukuran file paling besar 10 MB.",
  "Invalid video URL. Use a valid https:// link.":
    "Link video belum benar. Pakai link yang diawali https://.",
  "Invalid due date": "Batas waktu belum benar.",
  "Logo file missing.": "Pilih file logo dulu.",
  "Logo file must be 2 MB or smaller.": "Ukuran logo paling besar 2 MB.",
  "Logo must be a valid PNG, JPG, or WebP image.":
    "Logo harus berupa gambar PNG, JPG, atau WebP.",
  "Select a PNG, JPG, or WebP logo file.":
    "Pilih logo berupa gambar PNG, JPG, atau WebP.",
  "No active exam attempt found.": "Tidak ada ujian yang sedang dikerjakan.",
  "No enrolled students found in submission.":
    "Tidak ada siswa kelas ini di data yang dikirim.",
  "Not enrolled in this class.": "Tidak terdaftar di kelas ini.",
  "You are not enrolled in this class.": "Tidak terdaftar di kelas ini.",
  "Student is not enrolled in this class.":
    "Siswa ini tidak terdaftar di kelas ini.",
  "Only teacher accounts can be assigned as School Counselor (Guru BK).":
    "Hanya akun guru yang bisa dijadikan Guru BK.",
  "Please complete all fields.": "Lengkapi semua isian dulu.",
  "Please write an answer or attach a photo/PDF before turning in.":
    "Tulis jawaban atau lampirkan foto atau PDF dulu.",
  "Provide either postId or assignmentId.":
    "Belum berhasil. Silakan coba lagi.",
  "Push endpoint must use HTTPS.":
    "Notifikasi hanya bisa dipakai lewat alamat https.",
  "Web Push is not configured on the server.":
    "Notifikasi belum disiapkan untuk sekolah ini.",
  "Select a valid teacher.": "Pilih guru dulu.",
  "Select both a subject and a teacher.": "Pilih mata pelajaran dan guru dulu.",
  "Reports accept only photos and screenshots.":
    "Laporan hanya menerima foto dan screenshot.",
  "Selected teacher is not available.": "Guru yang dipilih tidak tersedia.",
  "Selected user is not an active teacher.":
    "Akun yang dipilih bukan guru aktif.",
  "Selected user is not a student.": "Akun yang dipilih bukan siswa.",
  "Stored file missing on disk": "File ini sudah tidak ada.",
  "That username or ID is already taken.":
    "Username atau nomor itu sudah dipakai.",
  "This assignment is already graded and cannot be modified.":
    "Tugas ini sudah dinilai, jadi tidak bisa diubah lagi.",
  "This exam has not started yet.": "Ujian ini belum dibuka.",
  "This exam window has already closed.": "Ujian ini sudah ditutup.",
  Unauthorized: "Silakan masuk lagi.",
  "Account not available.": "Akun tidak tersedia.",
  "Unsupported or invalid file content. Allowed: PDF, JPG, PNG, WEBP, DOCX, PPTX.":
    "File ini tidak bisa dipakai. Gunakan PDF, JPG, PNG, WEBP, DOCX, atau PPTX.",
  "You cannot deactivate your own account.":
    "Akun yang sedang dipakai tidak bisa dinonaktifkan.",
  "You can only create assignments for classes you teach.":
    "Tugas hanya bisa dibuat untuk kelas yang diajar.",
  "You can only post to classes you teach.":
    "Materi hanya bisa dibagikan ke kelas yang diajar.",
  "You have reached the daily report limit (2 per 24 hours). Please use your tracking code to add follow-up details to an existing report.":
    "Batas 2 laporan sehari sudah tercapai. Buka laporan yang sudah dikirim untuk menambah cerita.",
  "At least one student entry is required.": "Minimal harus ada satu siswa.",
  "Comment cannot be empty.": "Komentar masih kosong.",
  "Comment must be 1000 characters or fewer.":
    "Komentar paling panjang 1000 huruf.",
  "Content is required": "Isi masih kosong.",
  "Instructions are required": "Petunjuk masih kosong.",
  "Current password is required": "Isi sandi saat ini dulu.",
  "End time must be after start time.":
    "Jam selesai harus setelah jam mulai.",
  "Enter a valid tracking code": "Kode laporan belum benar.",
  "Location is required": "Isi lokasi kejadian dulu.",
  "Message is too short": "Pesan terlalu pendek.",
  "Multiple choice questions require options A through D and a correct answer.":
    "Soal pilihan ganda perlu pilihan A sampai D dan satu jawaban benar.",
  "New password and confirmation do not match.": "Kedua sandi baru tidak sama.",
  "New password must be at least 6 characters": "Sandi baru minimal 6 karakter.",
  "New password must be different from your current password.":
    "Sandi baru harus berbeda dari sandi saat ini.",
  "Password is required": "Isi sandi dulu.",
  "Password must be at least 6 characters": "Sandi minimal 6 karakter.",
  "Please confirm that this report is truthful.":
    "Centang dulu bahwa laporan ini benar.",
  "Please confirm your new password": "Ulangi sandi baru dulu.",
  "Please describe what happened with at least 30 characters so staff can help.":
    "Ceritakan kejadiannya, minimal 30 huruf.",
  "Question prompt is required.": "Pertanyaan masih kosong.",
  "School name must be 100 characters or fewer.":
    "Nama sekolah paling panjang 100 huruf.",
  "School name must be at least 2 characters.": "Nama sekolah minimal 2 huruf.",
  "Select at least one class.": "Pilih minimal satu kelas.",
  "Select at least one class": "Pilih minimal satu kelas.",
  "Specify either a material post or an assignment.":
    "Belum berhasil. Silakan coba lagi.",
  "Title is required.": "Judul masih kosong.",
  "Title is required": "Judul masih kosong.",
  "Title is too short": "Judul terlalu pendek.",
  "Username is required": "Isi username dulu.",
  "Choose at least one lesson.": "Pilih minimal satu pelajaran.",
  "Choose at least one student.": "Pilih minimal satu siswa.",
  "Enter at least one class.": "Tulis minimal satu nama kelas.",
  "Paste the list or choose a CSV file.":
    "Tempel daftarnya atau pilih file CSV dulu.",
  "Take out its students and subjects before deleting this class.":
    "Keluarkan dulu siswa dan mata pelajarannya sebelum menghapus kelas ini.",
};

const MESSAGE_PATTERNS: Array<[RegExp, string]> = [
  [/^Class (.+) already exists/, "Kelas $1 sudah ada."],
  [
    /^Class (.+) already has (.+) \((.+)\)/,
    "Kelas $1 sudah ada pelajaran $2 ($3).",
  ],
  [
    /^(.+) already teaches (.+) \((.+)\)/,
    "$1 sudah mengajar di $2 ($3).",
  ],
  [
    /^(.+) already has work in this class/,
    "$1 sudah punya tugas atau absensi di kelas ini, jadi tidak bisa dihapus.",
  ],
  [
    /^Import at most (\d+) rows/,
    "Paling banyak $1 baris sekali masuk. Bagi daftarnya menjadi beberapa bagian.",
  ],
  [
    /^A student already has (\d+), so/,
    "Sudah ada siswa dengan nilai $1, jadi nilai maksimal tidak bisa lebih rendah dari itu.",
  ],
  [/^Score cannot exceed max score \((\d+)\)/, "Nilai paling tinggi $1."],
  [
    /^Too many .* wait (\d+) seconds/,
    "Terlalu sering mencoba. Tunggu $1 detik, lalu coba lagi.",
  ],
  [/^Failed to upload (?!logo)(.+)$/, "File $1 gagal diunggah."],
  [
    /^Use HH:MM format/,
    "Tulis jam dengan dua angka, misalnya 07:30.",
  ],
  [/^Use YYYY-MM/, "Tanggal belum benar."],
  [/^Not authorized/, "Akun ini tidak punya akses untuk melakukan itu."],
  [/not found\b/i, "Data tidak ditemukan. Muat ulang halaman, lalu coba lagi."],
  [/^Failed to /, "Belum berhasil. Silakan coba lagi."],
  [
    /^(Invalid|Too small|Too big)\b/,
    "Ada isian yang belum benar. Periksa lagi, lalu coba sekali lagi.",
  ],
];

/** Shows a message from the server in the language the reader has chosen. */
export function translateServerMessage(
  message: string,
  locale: Locale,
): string {
  if (locale === "en") {
    return message;
  }

  const exactMessage = EXACT_MESSAGES[message];

  if (exactMessage) {
    return exactMessage;
  }

  for (const [pattern, replacement] of MESSAGE_PATTERNS) {
    const match = pattern.exec(message);

    if (match) {
      return replacement.replace(
        /\$(\d)/g,
        (_, group: string) => match[Number(group)] ?? "",
      );
    }
  }

  return message;
}
