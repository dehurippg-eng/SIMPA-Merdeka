import type {
  AtpItem,
  CpAtpRecord,
  EssayItem,
  ExamPackageRecord,
  GradeLevel,
  KaldikEvent,
  KisiKisiRow,
  KktpCriterion,
  LiteracyPassageGroup,
  MatchingItem,
  ModulAjarContent,
  ModulAttachment,
  PhaseType,
  SemesterType,
  TrueFalseItem,
} from '../types';

export interface SubjectCurriculumMeta {
  name: string;
  shortCode: string;
  jpPerWeek: Record<GradeLevel, number>;
  chapters: Record<GradeLevel, string[]>;
  recommendedMedia: string[];
  modelPembelajaranDefault: string;
  cpByPhase: Record<PhaseType, { cpUtama: string; elemen: { namaElemen: string; capaianElemen: string }[] }>;
  glossarySeed: { istilah: string; definisi: string }[];
  bibliographySeed: string[];
}

export const ACADEMIC_YEARS = [
  '2024/2025',
  '2025/2026',
  '2026/2027',
  '2027/2028',
];

export const GENERAL_SUBJECTS: SubjectCurriculumMeta[] = [
  {
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    shortCode: 'PAI-BP',
    jpPerWeek: { X: 3, XI: 3, XII: 3 },
    chapters: {
      X: [
        'Bab 1: Meraih Kesuksesan dengan Kompetisi dalam Kebaikan dan Etos Kerja (QS. Al-Maidah/5: 48 & QS. At-Taubah/9: 105)',
        'Bab 2: Memahami Hakikat dan Mewujudkan Ketauhidan dengan Syu’abul Iman',
        'Bab 3: Menjalani Hidup Penuh Manfaat dengan Menghindari Berfoya-foya, Riya’, Sum’ah, Takabur, dan Hasad',
        'Bab 4: Asuransi, Bank, dan Koperasi Syariah untuk Perekonomian Umat',
        'Bab 5: Meneladani Peran Ulama Penyebar Ajaran Islam di Indonesia',
        'Bab 6: Menjauhi Pergaulan Bebas dan Perbuatan Zina untuk Melindungi Harkat Martabat Manusia',
      ],
      XI: [
        'Bab 1: Membiasakan Berpikir Kritis dan Semangat Mencintai Iptek (QS. Ali Imran/3: 190-191)',
        'Bab 2: Bukti Beriman: Memenuhi Janji, Mensyukuri Nikmat, Memelihara Lisan, Menutupi Aib Orang Lain',
        'Bab 3: Menghindari Perkelahian Pelajar, Minuman Keras, dan Narkoba',
        'Bab 4: Menguatkan Kerukunan Melalui Toleransi dan Memelihara Kehidupan Manusia',
        'Bab 5: Meneladani Jejak Langkah Ulama Indonesia yang Mendunia',
      ],
      XII: [
        'Bab 1: Meraih Kasih Allah dengan Sabar dalam Menghadapi Musibah dan Ujian (QS. Al-Baqarah/2: 155-156)',
        'Bab 2: Menjadi Khalifah dengan Inovasi Iptek dan Menjaga Kelestarian Alam',
        'Bab 3: Etika Bermedia Sosial, Tabayyun, dan Menghindari Hoaks dalam Islam',
        'Bab 4: Ketentuan Pernikahan dalam Islam dan Pembentukan Keluarga Sakinah',
        'Bab 5: Ketentuan Waris (Faraid) dalam Islam dan Keadilan Sosial',
      ],
    },
    recommendedMedia: [
      'Mushaf Al-Qur’an Digital & Aplikasi Tajwid Interaktif',
      'Video Tafsir Kontekstual & Kisah Teladan Ulama Nusantara',
      'Kartu Ayat & Hadis Berpasangan (Make a Match)',
      'LKPD Analisis Studi Kasus Sosial Kemasyarakatan',
      'Presentasi Slide Interaktif & Kuis Evaluasi HOTS',
    ],
    modelPembelajaranDefault: 'Problem Based Learning (PBL) Terintegrasi Nilai Karakter',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami ayat Al-Qur’an dan hadis tentang kompetisi dalam kebaikan, etos kerja, larangan pergaulan bebas, cabang-cabang iman, akhlak tercela, fikih muamalah syariah, dan sejarah dakwah Islam di Nusantara untuk diimplementasikan dalam kehidupan sehari-hari secara moderat dan toleran.',
        elemen: [
          {
            namaElemen: 'Al-Qur’an dan Hadis',
            capaianElemen: 'Menganalisis ayat Al-Qur’an dan hadis tentang perintah berkompetisi dalam kebaikan, etos kerja, serta larangan pergaulan bebas dan zina dengan bacaan tartil.',
          },
          {
            namaElemen: 'Akidah',
            capaianElemen: 'Menganalisis makna syu’abul iman (cabang-cabang iman), pengertian, dalil, dan penerapannya dalam memperkuat ketauhidan.',
          },
          {
            namaElemen: 'Akhlak',
            capaianElemen: 'Memecahkan masalah akhlak tercela (israf, riya’, sum’ah, takabur, hasad) serta membiasakan perilaku syukur dan rendah hati.',
          },
          {
            namaElemen: 'Fikih',
            capaianElemen: 'Mengevaluasi implementasi prinsip fikih muamalah dalam perbankan, asuransi, dan koperasi syariah modern.',
          },
          {
            namaElemen: 'Sejarah Peradaban Islam',
            capaianElemen: 'Menganalisis sejarah dan peran tokoh ulama penyebar Islam di Indonesia secara damai dan berkeadaban.',
          },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis ayat Al-Qur’an dan hadis tentang berpikir kritis, semangat iptek, toleransi, kesabaran menghadapi ujian, etika digital, serta menerapkan fikih munakahat, mawaris, dan keteladanan peradaban Islam global dalam konteks kebangsaan.',
        elemen: [
          {
            namaElemen: 'Al-Qur’an dan Hadis',
            capaianElemen: 'Mengkaji QS. Ali Imran/3: 190-191 dan QS. Al-Baqarah/2: 155-156 tentang ulil albab, berpikir kritis, dan keteguhan menghadapi ujian hidup.',
          },
          {
            namaElemen: 'Akhlak & Etika Digital',
            capaianElemen: 'Menerapkan etika bermedia sosial (tabayyun), toleransi antarumat, serta menjauhi penyalahgunaan narkotika dan tawuran.',
          },
          {
            namaElemen: 'Fikih Munakahat & Mawaris',
            capaianElemen: 'Menganalisis ketentuan pernikahan dan pembagian warisan (faraid) sesuai syariat Islam dan perundang-undangan di Indonesia.',
          },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Fastabiqul Khairat', definisi: 'Berlomba-lomba dalam melakukan kebaikan dan amal saleh yang bermanfaat bagi sesama.' },
      { istilah: 'Etos Kerja', definisi: 'Semangat kerja yang dilandasi kesadaran moral, ketekunan, dan tanggung jawab ibadah.' },
      { istilah: 'Syu’abul Iman', definisi: 'Cabang-cabang keimanan yang meliputi dimensi hati (niat), lisan (ucapan), dan perbuatan anggota badan.' },
      { istilah: 'Tabayyun', definisi: 'Meneliti, mengklarifikasi, dan memverifikasi kebenaran suatu informasi sebelum menyebarkannya.' },
      { istilah: 'Ulil Albab', definisi: 'Orang-orang yang berakal sehat, berpikir kritis, dan senantiasa mengingat Allah dalam fenomena alam.' },
      { istilah: 'Muamalah Syariah', definisi: 'Tata aturan interaksi ekonomi dan sosial yang bebas dari riba, gharar, dan maysir.' },
      { istilah: 'Moderasi Beragama', definisi: 'Cara pandang dan sikap beragama yang adil, berimbang, toleran, dan anti-kekerasan.' },
      { istilah: 'Riya’ dan Sum’ah', definisi: 'Memamerkan amal kebaikan atau memperdengarkannya agar dipuji oleh manusia.' },
      { istilah: 'Iffah', definisi: 'Sikap menjaga kesucian diri dan kehormatan dari perbuatan yang dilarang agama.' },
      { istilah: 'Faraid', definisi: 'Ilmu yang mengatur tata cara pembagian harta warisan secara adil menurut ketentuan syariat.' },
    ],
    bibliographySeed: [
      'Taufik, Ahmad & Setyowati, Nurwastuti. 2024. Pendidikan Agama Islam dan Budi Pekerti untuk SMA/SMK. Jakarta: Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi.',
      'Badan Standar, Kurikulum, dan Asesmen Pendidikan (BSKAP). 2024. Keputusan Kepala BSKAP Nomor 032/H/KR/2024 tentang Capaian Pembelajaran pada Kurikulum Merdeka.',
      'Shihab, M. Quraish. 2020. Tafsir Al-Mishbah: Pesan, Kesan, dan Keserasian Al-Qur’an. Tangerang: Lentera Hati.',
      'Kementerian Agama RI. 2022. Moderasi Beragama dan Implementasinya dalam Pendidikan Menengah. Jakarta: Balitbang Diklat Kemenag RI.',
    ],
  },
  {
    name: 'Pendidikan Pancasila',
    shortCode: 'PPKn',
    jpPerWeek: { X: 2, XI: 2, XII: 2 },
    chapters: {
      X: [
        'Bab 1: Pancasila sebagai Pemersatu Bangsa dan Ideologi Terbuka',
        'Bab 2: Membangun Budaya Taat Hukum dan Konstitusi UUD NRI Tahun 1945',
        'Bab 3: Mengelola Kebinekaan sebagai Modal Sosial dalam Bingkai Bhinneka Tunggal Ika',
        'Bab 4: Negara Kesatuan Republik Indonesia dan Ketahanan Wilayah Nasional',
      ],
      XI: [
        'Bab 1: Menjiwai Pancasila dalam Dinamika Kehidupan Bernegara dan Demokrasi',
        'Bab 2: Demokrasi Pancasila, Sistem Pemilu, dan Partisipasi Warga Negara Muda',
        'Bab 3: Harmoni dalam Keberagaman dan Pencegahan Konflik Sosial Budaya',
        'Bab 4: Menjaga Keutuhan Wilayah NKRI dan Wawasan Nusantara',
      ],
      XII: [
        'Bab 1: Aktualisasi Nilai Pancasila dalam Menghadapi Tantangan Global dan Digitalisasi',
        'Bab 2: Perlindungan dan Penegakan Hukum serta Hak Asasi Manusia (HAM)',
        'Bab 3: Peran Indonesia dalam Perdamaian Dunia dan Hubungan Internasional',
        'Bab 4: Gotong Royong Kebangsaan dan Penguatan Demokrasi Berkeadaban',
      ],
    },
    recommendedMedia: [
      'Naskah UUD NRI Tahun 1945 & Arsip Sejarah Sidang BPUPKI Digital',
      'Video Simulasi Musyawarah & Studi Kasus Pelanggaran Hukum/HAM',
      'Infografis Peta Keberagaman Budaya dan Geopolitik NKRI',
      'LKPD Analisis Kasus Demokrasi & Etika Kewarganegaraan Digital',
    ],
    modelPembelajaranDefault: 'Project Citizen / Discovery Learning Kontekstual',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik menganalisis cara pandang para pendiri bangsa tentang Pancasila, menerapkan nilai-nilai Pancasila dalam kehidupan bermasyarakat, mematuhi norma dan UUD NRI 1945, serta merawat kebinekaan dan keutuhan NKRI.',
        elemen: [
          { namaElemen: 'Pancasila', capaianElemen: 'Menganalisis proses perumusan Pancasila dan penerapannya sebagai dasar negara serta pandangan hidup.' },
          { namaElemen: 'UUD NRI Tahun 1945', capaianElemen: 'Menerapkan perilaku taat hukum berdasarkan hierarki peraturan perundang-undangan.' },
          { namaElemen: 'Bhinneka Tunggal Ika', capaianElemen: 'Menginisiasi kegiatan kolaboratif lintas budaya untuk merawat persatuan dalam keberagaman.' },
          { namaElemen: 'NKRI', capaianElemen: 'Mengidentifikasi hak dan kewajiban warga negara dalam menjaga keutuhan wilayah NKRI.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik mengevaluasi kedudukan Pancasila sebagai ideologi terbuka di era global, menganalisis kasus pelanggaran hak dan pengingkaran kewajiban, serta berpartisipasi aktif dalam demokrasi konstitusional dan peran global Indonesia.',
        elemen: [
          { namaElemen: 'Pancasila & Ideologi Terbuka', capaianElemen: 'Mengkritisi tantangan ideologi transnasional dan merumuskan solusi berbasis nilai Pancasila.' },
          { namaElemen: 'Demokrasi & Penegakan Hukum', capaianElemen: 'Menganalisis peran lembaga penegak hukum dalam perlindungan HAM dan sistem demokrasi Indonesia.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Ideologi Terbuka', definisi: 'Sistem nilai dasar yang bersifat tetap namun aktualisasinya dinamis mengikuti perkembangan zaman.' },
      { istilah: 'Konstitusi', definisi: 'Hukum dasar tertulis maupun tidak tertulis yang menjadi pedoman penyelenggaraan negara.' },
      { istilah: 'Wawasan Nusantara', definisi: 'Cara pandang bangsa Indonesia tentang diri dan lingkungannya sebagai satu kesatuan utuh.' },
      { istilah: 'Rule of Law', definisi: 'Prinsip bahwa hukum memegang kekuasaan tertinggi dan berlaku adil bagi seluruh warga negara.' },
      { istilah: 'Demokrasi Konstitusional', definisi: 'Pemerintahan rakyat yang dibatasi dan diatur oleh ketentuan hukum dasar negara.' },
      { istilah: 'Bhinneka Tunggal Ika', definisi: 'Semboyan persatuan bangsa Indonesia yang tetap menyatu di tengah keragaman suku, agama, dan budaya.' },
      { istilah: 'HAM', definisi: 'Hak Asasi Manusia yang melekat pada martabat setiap insan sebagai anugerah Tuhan Yang Maha Esa.' },
      { istilah: 'Asas Desentralisasi', definisi: 'Penyerahan wewenang pemerintahan oleh pemerintah pusat kepada daerah otonom.' },
      { istilah: 'Kewarganegaraan Digital', definisi: 'Kesadaran etika, keamanan, dan tanggung jawab hukum saat berinteraksi di ruang siber.' },
      { istilah: 'Ketahanan Nasional', definisi: 'Kondisi dinamis bangsa yang tangguh menghadapi ancaman, tantangan, hambatan, dan gangguan.' },
    ],
    bibliographySeed: [
      'Kemendikbudristek. 2024. Buku Panduan Guru dan Siswa Pendidikan Pancasila SMA/SMK. Jakarta: Pusat Perbukuan BSKAP.',
      'Undang-Undang Dasar Negara Republik Indonesia Tahun 1945 (Naskah Perubahan I–IV).',
      'Latif, Yudi. 2018. Negara Paripurna: Historisitas, Rasionalitas, dan Aktualitas Pancasila. Jakarta: Gramedia.',
    ],
  },
  {
    name: 'Bahasa Indonesia',
    shortCode: 'BIND',
    jpPerWeek: { X: 4, XI: 4, XII: 4 },
    chapters: {
      X: [
        'Bab 1: Mengungkap Fakta Alam Secara Objektif melalui Teks Laporan Hasil Observasi',
        'Bab 2: Mengungkapkan Kritik Lewat Senyuman dalam Teks Anekdot',
        'Bab 3: Menyelisik Nilai dan Kearifan Lokal dalam Teks Hikayat & Cerpen',
        'Bab 4: Belajar Menjadi Negosiator Ulung melalui Teks Negosiasi',
        'Bab 5: Memetik Keteladanan dari Biografi Tokoh Inspiratif',
        'Bab 6: Berkarya dan Berekspresi melalui Puisi',
      ],
      XI: [
        'Bab 1: Mengenalkan dan Mempromosikan Produk Pangan Lokal melalui Teks Argumentasi & Persuasi',
        'Bab 2: Menyajikan Berita Inovasi yang Menghibur melalui Teks Berita Vlog & Media',
        'Bab 3: Menggali Nilai Sejarah Bangsa Lewat Cerita Pendek Bertema Kebangsaan',
        'Bab 4: Menulis Puisi yang Menginspirasikan Adanya Kesempatan untuk Semua',
        'Bab 5: Mengenal Keberagaman Indonesia Lewat Pertunjukan Drama',
        'Bab 6: Berperan dalam Konservasi Alam Indonesia Lewat Karya Ilmiah',
      ],
      XII: [
        'Bab 1: Mengkritisi Informasi dari Berbagai Sumber melalui Teks Editorial & Opini',
        'Bab 2: Menimbang dan Mempresentasikan Ide Kewirausahaan melalui Teks Prosedur Kompleks',
        'Bab 3: Memahami dan Menulis Surat Lamaran Pekerjaan & Esai Akademik',
        'Bab 4: Memaknai Isu Kontemporer melalui Novel dan Kritik Sastra',
      ],
    },
    recommendedMedia: [
      'Artikel Media Massa Terkini & Teks Sastra Nusantara Digital',
      'Video Iklan Layanan Masyarakat, Vlog Berita, & Pembacaan Puisi',
      'Rubrik Telaah Kebahasaan (PUEBI/EYD V) & Peta Konsep Teks',
      'LKPD Menulis Terbimbing dan Peer-Review Karya Tulis',
    ],
    modelPembelajaranDefault: 'Genre-Based Approach (Pedagogi Genre) & Diskusi Kritis',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memiliki kemampuan berbahasa untuk berkomunikasi dan bernalar sesuai tujuan, konteks sosial, akademis, dan dunia kerja melalui teks laporan hasil observasi, anekdot, hikayat, negosiasi, biografi, dan puisi secara kritis dan kreatif.',
        elemen: [
          { namaElemen: 'Menyimak', capaianElemen: 'Mengevaluasi gagasan dan informasi akurat dari berbagai teks monolog, dialog, dan gelar wicara.' },
          { namaElemen: 'Membaca dan Memirsa', capaianElemen: 'Menginterpretasi informasi tersurat dan tersirat serta menilai akurasi teks multimodal.' },
          { namaElemen: 'Berbicara dan Mempresentasikan', capaianElemen: 'Menyajikan gagasan secara logis, santun, dan persuasif dalam forum diskusi maupun negosiasi.' },
          { namaElemen: 'Menulis', capaianElemen: 'Menulis berbagai teks fiksi dan nonfiksi sesuai kaidah EYD V dan struktur genre.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik mampu mengevaluasi dan mengkreasi informasi kompleks berupa teks argumentasi, berita, karya ilmiah, editorial, surat lamaran kerja, dan kritik sastra secara sistematis serta beretika.',
        elemen: [
          { namaElemen: 'Literasi Informasi & Argumentasi', capaianElemen: 'Memvalidasi fakta dan opini dalam artikel argumentatif dan editorial untuk merumuskan argumen logis.' },
          { namaElemen: 'Penulisan Karya Ilmiah & Profesional', capaianElemen: 'Menyusun karya ilmiah, proposal, dan surat lamaran pekerjaan berstandar EYD V.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Teks Observasi', definisi: 'Teks yang memaparkan hasil pengamatan objek secara objektif, faktual, dan sistematis.' },
      { istilah: 'Kaidah Kebahasaan', definisi: 'Aturan tata bahasa, diksi, konjungsi, dan ejaan (EYD V) yang mencirikan jenis teks tertentu.' },
      { istilah: 'Anekdot', definisi: 'Cerita singkat yang menarik karena lucu dan mengesankan, berisi kritik sosial terhadap fenomena umum.' },
      { istilah: 'Kohesi dan Koherensi', definisi: 'Kepaduan bentuk antarkalimat dan keterkaitan makna antarparagraf dalam sebuah wacana.' },
      { istilah: 'Tesis', definisi: 'Pernyataan pendapat atau posisi penulis yang didukung oleh argumen dan bukti empiris.' },
      { istilah: 'Editorial', definisi: 'Artikel pokok dalam surat kabar yang memuat pandangan redaksi terhadap isu aktual.' },
      { istilah: 'EYD Edisi V', definisi: 'Pedoman Ejaan Bahasa Indonesia yang Disempurnakan edisi kelima sebagai acuan baku penulisan.' },
      { istilah: 'Majas', definisi: 'Gaya bahasa kiasan untuk menimbulkan efek imajinatif dan memperkuat makna teks.' },
      { istilah: 'Abstrak', definisi: 'Ringkasan padat mengenai tujuan, metode, dan temuan utama dalam suatu karya ilmiah.' },
      { istilah: 'Negosiasi', definisi: 'Proses tawar-menawar melalui jalan perundingan untuk mencapai kesepakatan bersama.' },
    ],
    bibliographySeed: [
      'Aulia, Fadillah Tri & Gumilar, Sefi Indra. 2024. Cerdas Cergas Berbahasa dan Bersastra Indonesia SMA/SMK. Jakarta: Kemendikbudristek.',
      'Badan Pengembangan dan Pembinaan Bahasa. 2022. Ejaan Bahasa Indonesia yang Disempurnakan (EYD V). Jakarta: Kemendikbudristek.',
      'Kosasih, E. 2021. Jenis-Jenis Teks dalam Pembelajaran Kurikulum Merdeka. Bandung: Yrama Widya.',
    ],
  },
  {
    name: 'Matematika',
    shortCode: 'MAT',
    jpPerWeek: { X: 4, XI: 4, XII: 4 },
    chapters: {
      X: [
        'Bab 1: Eksponen dan Logaritma dalam Pemodelan Pertumbuhan',
        'Bab 2: Barisan dan Deret Aritmetika serta Geometri',
        'Bab 3: Vektor dan Operasinya dalam Bidang Datar',
        'Bab 4: Trigonometri Segitiga Siku-Siku dan Aplikasinya',
        'Bab 5: Sistem Persamaan dan Pertidaksamaan Linear',
        'Bab 6: Fungsi Kuadrat serta Statistika & Peluang Majemuk',
      ],
      XI: [
        'Bab 1: Komposisi Fungsi dan Fungsi Invers',
        'Bab 2: Lingkaran, Garis Singgung, dan Busur Lingkaran',
        'Bab 3: Statistika Bivariat (Diagram Pencar, Regresi Linear, dan Korelasi)',
        'Bab 4: Transformasi Geometri dan Matriks (Matematika Lanjut / Terapan)',
      ],
      XII: [
        'Bab 1: Transformasi Fungsi dan Pemodelan Periodik',
        'Bab 2: Busur dan Juring Lingkaran serta Geometri Analitik',
        'Bab 3: Kaidah Pencacahan, Permutasi, Kombinasi, dan Peluang Kejadian',
        'Bab 4: Turunan Fungsi Aljabar & Integral Dasar dalam Optimasi',
      ],
    },
    recommendedMedia: [
      'Aplikasi GeoGebra / Desmos Graphing Calculator Interaktif',
      'LKPD Pemecahan Masalah Kontekstual Berbasis Numerasi AKM',
      'Alat Peraga Klinometer Sederhana & Papan Koordinat',
      'Video Simulasi Pemodelan Data Statistika & Keuangan',
    ],
    modelPembelajaranDefault: 'Problem Based Learning (PBL) Berbasis Numerasi Kontekstual',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik mampu menggeneralisasi sifat-sifat bilangan berpangkat dan logaritma, menerapkan barisan/deret dalam masalah bunga majemuk, menyelesaikan sistem persamaan linear tiga variabel, menggunakan perbandingan trigonometri, serta menganalisis data dan peluang.',
        elemen: [
          { namaElemen: 'Bilangan', capaianElemen: 'Menggeneralisasi sifat bilangan berpangkat (eksponen) dan logaritma untuk memodelkan fenomena pertumbuhan.' },
          { namaElemen: 'Aljabar dan Fungsi', capaianElemen: 'Menyelesaikan masalah kontekstual sistem persamaan linear, fungsi kuadrat, dan fungsi eksponensial.' },
          { namaElemen: 'Geometri', capaianElemen: 'Menyelesaikan permasalahan segitiga siku-siku dengan perbandingan trigonometri.' },
          { namaElemen: 'Analisis Data dan Peluang', capaianElemen: 'Merepresentasikan data dengan ukuran pemusatan, penyebaran, dan menghitung peluang kejadian majemuk.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik mampu memodelkan masalah kontekstual menggunakan komposisi fungsi dan invers, menganalisis sifat lingkaran dan garis singgung, memodelkan data bivariat dengan regresi linear, serta menerapkan kaidah pencacahan dan peluang dalam pengambilan keputusan.',
        elemen: [
          { namaElemen: 'Aljabar dan Fungsi', capaianElemen: 'Menentukan komposisi dan invers fungsi serta transformasi grafik fungsi dalam pemodelan.' },
          { namaElemen: 'Analisis Data Bivariat', capaianElemen: 'Menggambar diagram pencar, menentukan persamaan regresi linear, dan menginterpretasi koefisien korelasi.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Eksponen', definisi: 'Bentuk perkalian berulang suatu bilangan pokok sebanyak pangkat tertentu.' },
      { istilah: 'Logaritma', definisi: 'Operasi invers dari perpangkatan untuk menentukan besar pangkat suatu bilangan pokok.' },
      { istilah: 'Rasio Geometri', definisi: 'Nilai perbandingan tetap antara dua suku berurutan dalam barisan geometri.' },
      { istilah: 'Trigonometri', definisi: 'Cabang matematika yang mempelajari hubungan antara panjang sisi dan besar sudut segitiga.' },
      { istilah: 'Regresi Linear', definisi: 'Metode statistika untuk memodelkan hubungan linear antara variabel bebas dan variabel terikat.' },
      { istilah: 'Korelasi', definisi: 'Ukuran kekuatan dan arah hubungan linear antara dua variabel kuantitatif.' },
      { istilah: 'Fungsi Invers', definisi: 'Fungsi kebalikan yang memetakan daerah hasil kembali ke daerah asal secara satu-satu.' },
      { istilah: 'Permutasi', definisi: 'Banyaknya cara menyusun unsur-unsur berbeda dengan memperhatikan urutan.' },
      { istilah: 'Kombinasi', definisi: 'Banyaknya cara memilih himpunan bagian unsur tanpa memperhatikan urutan.' },
      { istilah: 'Simpangan Baku', definisi: 'Ukuran penyebaran data yang menunjukkan rata-rata jarak penyimpangan data dari mean.' },
    ],
    bibliographySeed: [
      'Susanto, Dicky dkk. 2024. Matematika untuk SMA/SMK Kelas X, XI, XII. Jakarta: Kemendikbudristek.',
      'BSKAP Kemendikbudristek. 2024. Capaian Pembelajaran Mata Pelajaran Matematika Fase E dan Fase F.',
      'Polya, George. 2014. How to Solve It: A New Aspect of Mathematical Method. Princeton University Press.',
    ],
  },
  {
    name: 'Fisika (IPA)',
    shortCode: 'FIS',
    jpPerWeek: { X: 3, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Pengukuran dalam Kerja Ilmiah dan Ketidakpastian Alat Ukur',
        'Bab 2: Energi Terbarukan dan Transformasi Energi Berkelanjutan',
        'Bab 3: Pemanasan Global: Konsep, Dampak, dan Solusi Mitigasi Fisika',
      ],
      XI: [
        'Bab 1: Vektor dan Kinematika Gerak Lurus serta Gerak Parabola',
        'Bab 2: Dinamika Gerak Partikel, Hukum Newton, dan Momentum Impuls',
        'Bab 3: Fluida Statis dan Dinamis dalam Teknologi Rekayasa',
        'Bab 4: Gelombang Bunyi, Cahaya, dan Termodinamika',
      ],
      XII: [
        'Bab 1: Listrik Statis, Kapasitor, dan Rangkaian Arus Searah (DC)',
        'Bab 2: Medan Magnet, Induksi Elektromagnetik, dan Arus Bolak-Balik (AC)',
        'Bab 3: Fisika Modern: Efek Fotolistrik, Relativitas, dan Teknologi Digital',
      ],
    },
    recommendedMedia: [
      'Simulasi Laboratorium Virtual PhET Interactive Simulations',
      'Alat Ukur Jangka Sorong, Mikrometer Sekrup, & Multimeter Digital',
      'Video Eksperimen Fenomena Fisika & Panel Surya Mini',
      'LKPD Inkuiri Terbimbing Pengolahan Data Grafik Eksperimen',
    ],
    modelPembelajaranDefault: 'Inquiry Based Learning & Praktikum Laboratorium',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami hakikat fisika dan pengukuran presisi, menganalisis konsep energi dan sumber energi terbarukan, serta merancang solusi berbasis sains terhadap isu pemanasan global.',
        elemen: [
          { namaElemen: 'Pemahaman Fisika', capaianElemen: 'Menerapkan prinsip pengukuran, besaran satuan, konversi energi terbarukan, dan efek rumah kaca.' },
          { namaElemen: 'Keterampilan Proses', capaianElemen: 'Mengamati, mempertanyakan, merencanakan penyelidikan, mengolah data ketidakpastian, dan mengomunikasikan hasil.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis gerak dan gaya dalam kinematika/dinamika, fluida, gelombang, termodinamika, kelistrikan dan kemagnetan, hingga fisika modern untuk diterapkan dalam teknologi rekayasa.',
        elemen: [
          { namaElemen: 'Mekanika & Fluida', capaianElemen: 'Memecahkan masalah kinematika, dinamika rotasi, momentum, serta hukum Pascal dan Bernoulli.' },
          { namaElemen: 'Elektromagnetik & Fisika Modern', capaianElemen: 'Menganalisis hukum Ohm, Kirchhoff, induksi Faraday, dan gejala kuantum dalam perangkat modern.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Ketidakpastian Pengukuran', definisi: 'Batas kesalahan atau toleransi nilai ukur akibat keterbatasan skala alat dan pengamat.' },
      { istilah: 'Angka Penting', definisi: 'Semua angka yang diperoleh dari hasil pengukuran, terdiri atas angka pasti dan satu angka taksiran.' },
      { istilah: 'Energi Terbarukan', definisi: 'Sumber energi alami yang dapat diperbarui secara berkelanjutan seperti surya, angin, dan hidro.' },
      { istilah: 'Efek Rumah Kaca', definisi: 'Proses terperangkapnya radiasi inframerah di atmosfer oleh gas CO2, metana, dan uap air.' },
      { istilah: 'Kinematika', definisi: 'Cabang mekanika yang membahas gerak benda tanpa meninjau penyebab timbulnya gerak.' },
      { istilah: 'Impuls', definisi: 'Hasil kali gaya rata-rata dengan selang waktu singkat bekerjanya gaya tersebut.' },
      { istilah: 'Hukum Bernoulli', definisi: 'Prinsip kekekalan energi pada fluida bergerak antara tekanan, energi kinetik, dan energi potensial.' },
      { istilah: 'Induksi Elektromagnetik', definisi: 'Timbulnya gaya gerak listrik akibat perubahan fluks magnetik pada kumparan.' },
      { istilah: 'Efek Fotolistrik', definisi: 'Terlepasnya elektron dari permukaan logam ketika disinari cahaya berfrekuensi tertentu.' },
      { istilah: 'Efisiensi Energi', definisi: 'Perbandingan antara energi keluaran yang bermanfaat dengan total energi masukan sistem.' },
    ],
    bibliographySeed: [
      'Lasmi, Ni Ketut & Pushpa, A. 2024. Fisika untuk SMA/MA Kelas X, XI, XII Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Halliday, D., Resnick, R., & Walker, J. 2021. Fundamentals of Physics. Wiley.',
      'University of Colorado Boulder. PhET Interactive Simulations for Physics.',
    ],
  },
  {
    name: 'Kimia (IPA)',
    shortCode: 'KIM',
    jpPerWeek: { X: 3, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Kimia Hijau (Green Chemistry) dalam Pembangunan Berkelanjutan 2030',
        'Bab 2: Struktur Atom, Konfigurasi Elektron, dan Sistem Periodik Unsur',
        'Bab 3: Hukum Dasar Kimia dan Stoikiometri Reaksi Sederhana',
      ],
      XI: [
        'Bab 1: Ikatan Kimia, Bentuk Molekul, dan Gaya Antarmolekul',
        'Bab 2: Termokimia, Laju Reaksi, dan Kesetimbangan Kimia',
        'Bab 3: Larutan Asam-Basa, Titrasi, dan Larutan Penyangga',
      ],
      XII: [
        'Bab 1: Sifat Koligatif Larutan dan Penerapannya dalam Industri',
        'Bab 2: Reaksi Redoks, Sel Volta, Elektrolisis, dan Korosi',
        'Bab 3: Kimia Organik: Gugus Fungsi, Polimer, dan Makromolekul',
      ],
    },
    recommendedMedia: [
      'Tabel Periodik Interaktif & Model Molekul 3D (MolView)',
      'Simulasi Titrasi Asam-Basa & Laju Reaksi PhET',
      'Video Praktikum Prinsip 12 Kimia Hijau & Sel Elektrokimia',
      'LKPD Analisis Reaksi Kimia Ramah Lingkungan',
    ],
    modelPembelajaranDefault: 'Discovery Learning & Praktikum Analisis Kimia',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami konsep kimia hijau untuk mengatasi isu lingkungan, struktur atom dan kecenderungan sifat periodik unsur, serta hukum-hukum dasar kimia dalam persamaan reaksi setara.',
        elemen: [
          { namaElemen: 'Pemahaman Kimia', capaianElemen: 'Menerapkan 12 prinsip kimia hijau, konfigurasi elektron Bohr/mekanika kuantum, dan hukum dasar kimia.' },
          { namaElemen: 'Keterampilan Proses', capaianElemen: 'Merancang percobaan sederhana ramah lingkungan dan menuliskan persamaan reaksi kimia secara akurat.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis ikatan kimia, perubahan entalpi, kesetimbangan, sifat larutan asam-basa, sel elektrokimia, serta senyawa karbon dan makromolekul dalam kehidupan serta industri.',
        elemen: [
          { namaElemen: 'Struktur & Energi Reaksi', capaianElemen: 'Menentukan bentuk molekul, entalpi reaksi, orde laju, dan arah pergeseran kesetimbangan.' },
          { namaElemen: 'Larutan & Elektrokimia', capaianElemen: 'Menghitung pH larutan asam-basa/penyangga dan merancang sel Volta serta pencegahan korosi.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Kimia Hijau', definisi: 'Pendekatan desain proses dan produk kimia yang meminimalkan limbah serta bahan berbahaya.' },
      { istilah: 'Konfigurasi Elektron', definisi: 'Susunan penyebaran elektron pada kulit atau subkulit orbital di sekitar inti atom.' },
      { istilah: 'Stoikiometri', definisi: 'Perhitungan kuantitatif hubungan massa dan mol zat-zat dalam reaksi kimia.' },
      { istilah: 'Ikatan Kovalen', definisi: 'Ikatan kimia yang terbentuk melalui pemakaian bersama pasangan elektron antaratom nonlogam.' },
      { istilah: 'Entalpi (ΔH)', definisi: 'Kandungan kalor atau energi total sistem kimia pada tekanan tetap.' },
      { istilah: 'Katalis', definisi: 'Zat yang mempercepat laju reaksi dengan menurunkan energi aktivasi tanpa ikut habis bereaksi.' },
      { istilah: 'Larutan Penyangga', definisi: 'Larutan yang mampu mempertahankan nilai pH relatif konstan saat ditambah sedikit asam/basa.' },
      { istilah: 'Oksidasi', definisi: 'Reaksi pelepasan elektron atau kenaikan bilangan oksidasi suatu spesi kimia.' },
      { istilah: 'Elektrolisis', definisi: 'Penguraian elektrolit oleh arus listrik searah menjadi unsur atau senyawa baru.' },
      { istilah: 'Polimer', definisi: 'Makromolekul rantai panjang yang tersusun dari pengulangan unit monomer sederhana.' },
    ],
    bibliographySeed: [
      'Puspaningsih, Ayuk Ratna dkk. 2024. Ilmu Pengetahuan Alam & Kimia SMA/SMK Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Chang, Raymond & Overby, Jason. 2022. Chemistry (14th ed.). McGraw-Hill Education.',
    ],
  },
  {
    name: 'Biologi (IPA)',
    shortCode: 'BIO',
    jpPerWeek: { X: 3, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Virus dan Peranannya dalam Kesehatan serta Bioteknologi',
        'Bab 2: Keanekaragaman Hayati Indonesia dan Upaya Konservasi',
        'Bab 3: Ekosistem, Aliran Energi, dan Perubahan Lingkungan',
        'Bab 4: Bioteknologi Konvensional dan Modern untuk Ketahanan Pangan',
      ],
      XI: [
        'Bab 1: Sel sebagai Unit Struktural dan Fungsional Kehidupan serta Transpor Membran',
        'Bab 2: Sistem Gerak, Sirkulasi, Pencernaan, dan Respirasi Manusia',
        'Bab 3: Sistem Ekskresi, Koordinasi Saraf-Hormon, dan Imunitas Tubuh',
      ],
      XII: [
        'Bab 1: Enzim dan Metabolisme Sel (Katabolisme & Anabolisme)',
        'Bab 2: Materi Genetik (DNA, RNA), Sintesis Protein, dan Pembelahan Sel',
        'Bab 3: Pola Hereditas Mendel, Mutasi, dan Evolusi Makhluk Hidup',
      ],
    },
    recommendedMedia: [
      'Mikroskop Cahaya / Atlas Preparat Sel Virtual 3D',
      'Video Animasi Replikasi Virus, Transpor Membran, & Sintesis Protein',
      'Kit Praktikum Fermentasi Bioteknologi Pangan Lokal',
      'LKPD Observasi Keanekaragaman Hayati Lingkungan Sekolah',
    ],
    modelPembelajaranDefault: 'Project Based Learning (PjBL) & Observasi Lapangan',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik menganalisis karakteristik virus dan pencegahannya, mengklasifikasikan keanekaragaman hayati Indonesia, memecahkan masalah interaksi ekosistem, serta menerapkan bioteknologi ramah lingkungan.',
        elemen: [
          { namaElemen: 'Pemahaman Biologi', capaianElemen: 'Mengaitkan struktur virus, biodiversitas, jaring makanan, dan inovasi bioteknologi bagi kehidupan.' },
          { namaElemen: 'Keterampilan Proses', capaianElemen: 'Merancang proyek konservasi atau produk bioteknologi konvensional secara kolaboratif.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis struktur sel, mekanisme bioproses sistem organ manusia, jalur metabolisme enzimatis, ekspresi genetik DNA-RNA, serta hukum pewarisan sifat dan evolusi.',
        elemen: [
          { namaElemen: 'Sel & Sistem Organ', capaianElemen: 'Mengevaluasi keterkaitan struktur organel dan jaringan terhadap kelainan sistem fisiologis manusia.' },
          { namaElemen: 'Metabolisme & Genetika', capaianElemen: 'Menghitung rasio pewarisan sifat serta menjelaskan mekanisme transkripsi dan translasi gen.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Bakteriofag', definisi: 'Virus yang menginfeksi dan bereplikasi di dalam sel bakteri inang.' },
      { istilah: 'Biodiversitas', definisi: 'Keanekaragaman hayati pada tingkat gen, jenis/spesies, dan ekosistem.' },
      { istilah: 'Endemik', definisi: 'Spesies flora atau fauna asli yang hanya ditemukan secara alami di wilayah geografis tertentu.' },
      { istilah: 'Osmosis', definisi: 'Perpindahan molekul pelarut melalui membran semipermeabel dari hipotonik ke hipertonik.' },
      { istilah: 'Homeostasis', definisi: 'Kemampuan tubuh mempertahankan kestabilan kondisi lingkungan internal secara dinamis.' },
      { istilah: 'Antigen & Antibodi', definisi: 'Zat asing pemicu respons imun dan protein pertahanan spesifik yang dihasilkan limfosit B.' },
      { istilah: 'Katabolisme', definisi: 'Reaksi pemecahan senyawa organik kompleks menjadi sederhana dengan melepaskan energi ATP.' },
      { istilah: 'Kodon', definisi: 'Urutan tiga basa nitrogen pada mRNA yang menyandi satu jenis asam amino tertentu.' },
      { istilah: 'Mitosis', definisi: 'Pembelahan sel somatik yang menghasilkan dua sel anakan identik dengan jumlah kromosom tetap.' },
      { istilah: 'Bioteknologi Modern', definisi: 'Pemanfaatan rekayasa genetika dan kultur jaringan untuk menghasilkan produk unggul.' },
    ],
    bibliographySeed: [
      'Irnaningtyas & Sagita, Sylva. 2024. Biologi untuk SMA/MA Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Campbell, N.A., Urry, L.A., et al. 2021. Biology (12th ed.). Pearson.',
    ],
  },
  {
    name: 'Sejarah (IPS)',
    shortCode: 'SEJ',
    jpPerWeek: { X: 3, XI: 2, XII: 2 },
    chapters: {
      X: [
        'Bab 1: Pengantar Ilmu Sejarah: Manusia, Ruang, dan Waktu dalam Diakronis-Sinkronis',
        'Bab 2: Asal-Usul Nenek Moyang Bangsa Indonesia dan Jalur Rempah Nusantara',
        'Bab 3: Kerajaan-Kerajaan Maritim dan Agraris Hindu-Buddha serta Islam di Nusantara',
      ],
      XI: [
        'Bab 1: Kolonialisme dan Perlawanan Bangsa Indonesia terhadap Hegemoni Barat',
        'Bab 2: Pergerakan Kebangsaan Indonesia, Sumpah Pemuda, dan Lahirnya Kesadaran Nasional',
        'Bab 3: Pendudukan Jepang di Indonesia dan Persiapan Kemerdekaan RI',
      ],
      XII: [
        'Bab 1: Proklamasi Kemerdekaan dan Perjuangan Mempertahankan Kedaulatan RI (1945–1949)',
        'Bab 2: Dinamika Pemerintahan Indonesia: Demokrasi Liberal, Terpimpin, hingga Orde Baru',
        'Bab 3: Era Reformasi 1998 dan Tantangan Demokrasi Indonesia Kontemporer',
      ],
    },
    recommendedMedia: [
      'Linimasa Sejarah Interaktif & Arsip Foto/Dokumen ANRI Digital',
      'Peta Jalur Rempah Nusantara & Rute Pelayaran Dunia',
      'Video Dokumenter Proklamasi dan Pergerakan Nasional',
      'LKPD Analisis Sumber Sejarah Primer dan Sekunder',
    ],
    modelPembelajaranDefault: 'Historical Inquiry & Diskusi Multi-Perspektif',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami konsep dasar ilmu sejarah (diakronis, sinkronis, kausalitas), menganalisis asal-usul masyarakat Nusantara, Jalur Rempah, serta warisan kerajaan Hindu-Buddha dan Islam secara kritis.',
        elemen: [
          { namaElemen: 'Pemahaman Konsep Sejarah', capaianElemen: 'Menggunakan konsep ruang dan waktu untuk meneliti peristiwa sejarah lokal hingga nasional.' },
          { namaElemen: 'Keterampilan Proses Sejarah', capaianElemen: 'Melakukan heuristik, verifikasi sumber, interpretasi, dan historiografi sederhana.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik mengevaluasi dinamika kolonialisme, pergerakan kebangsaan, proklamasi kemerdekaan, hingga perkembangan politik-ekonomi Indonesia pada masa Orde Lama, Orde Baru, dan Reformasi.',
        elemen: [
          { namaElemen: 'Sejarah Pergerakan & Kemerdekaan', capaianElemen: 'Menghubungkan peran tokoh nasional dan lokal dalam merebut serta mempertahankan kemerdekaan RI.' },
          { namaElemen: 'Sejarah Kontemporer', capaianElemen: 'Menganalisis perubahan sosial politik dari Demokrasi Liberal hingga Reformasi untuk refleksi kebangsaan.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Diakronis', definisi: 'Cara berpikir sejarah yang memanjang dalam dimensi waktu namun terbatas pada ruang.' },
      { istilah: 'Sinkronis', definisi: 'Cara berpikir sejarah yang meluas dalam aspek ruang dan struktur pada satu kurun waktu tertentu.' },
      { istilah: 'Heuristik', definisi: 'Tahapan penelitian sejarah untuk mencari dan mengumpulkan berbagai sumber data sejarah.' },
      { istilah: 'Kritik Sumber', definisi: 'Proses pengujian keaslian (intern dan ekstern) suatu dokumen atau artefak sejarah.' },
      { istilah: 'Historiografi', definisi: 'Tahap penulisan dan penyusunan kisah sejarah berdasarkan fakta yang telah diverifikasi.' },
      { istilah: 'Jalur Rempah', definisi: 'Jaringan perdagangan maritim kuno Nusantara yang menghubungkan peradaban Asia hingga Eropa.' },
      { istilah: 'Politik Etis', definisi: 'Kebijakan balas budi pemerintah kolonial Belanda meliputi edukasi, irigasi, dan emigrasi.' },
      { istilah: 'Sumpah Pemuda', definisi: 'Ikrar persatuan pemuda Indonesia tanggal 28 Oktober 1928 tentang satu tanah air, bangsa, dan bahasa.' },
      { istilah: 'Diplomasi', definisi: 'Perjuangan perundingan antarnegara seperti Linggarjati, Renville, dan KMB untuk pengakuan kedaulatan.' },
      { istilah: 'Reformasi 1998', definisi: 'Gerakan perubahan sistem politik dan tata kelola pemerintahan Indonesia menuju demokrasi terbuka.' },
    ],
    bibliographySeed: [
      'Oktafiana, Sari dkk. 2024. Sejarah untuk SMA/SMK Kelas X, XI, XII Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Kuntowijoyo. 2018. Pengantar Ilmu Sejarah. Yogyakarta: Tiara Wacana.',
      'Ricklefs, M.C. 2016. Sejarah Indonesia Modern 1200–2008. Jakarta: Serambi.',
    ],
  },
  {
    name: 'Ekonomi (IPS)',
    shortCode: 'EKO',
    jpPerWeek: { X: 3, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Pengantar Ilmu Ekonomi, Kelangkaan, dan Biaya Peluang',
        'Bab 2: Kegiatan Ekonomi, Pelaku Ekonomi, dan Mekanisme Pasar (Permintaan-Penawaran)',
        'Bab 3: Lembaga Jasa Keuangan, OJK, dan Literasi Keuangan Pribadi',
      ],
      XI: [
        'Bab 1: Badan Usaha dalam Perekonomian (BUMN, BUMS, BUMD, dan Koperasi)',
        'Bab 2: Pendapatan Nasional, Pertumbuhan Ekonomi, dan Ketenagakerjaan',
        'Bab 3: Indeks Harga, Inflasi, Kebijakan Moneter, dan Kebijakan Fiskal',
      ],
      XII: [
        'Bab 1: Pertumbuhan dan Pembangunan Ekonomi serta Perdagangan Internasional',
        'Bab 2: Akuntansi sebagai Sistem Informasi dan Persamaan Dasar Akuntansi',
        'Bab 3: Siklus Akuntansi Perusahaan Jasa dan Dagang',
      ],
    },
    recommendedMedia: [
      'Simulasi Kurva Permintaan-Penawaran & Data Statistik BPS/BI Terkini',
      'Laporan Keuangan Sederhana & Kertas Kerja Akuntansi Spreadsheet',
      'Video Literasi Keuangan OJK & Pasar Modal Edukatif',
      'LKPD Studi Kasus UMKM dan Perencanaan Anggaran Pribadi',
    ],
    modelPembelajaranDefault: 'Case-Based Learning & Simulasi Analisis Ekonomi',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami konsep kelangkaan, biaya peluang, sistem ekonomi, mekanisme keseimbangan pasar, serta peran lembaga jasa keuangan dan alat pembayaran dalam pengelolaan keuangan cerdas.',
        elemen: [
          { namaElemen: 'Pemahaman Konsep Ekonomi', capaianElemen: 'Menganalisis masalah pokok ekonomi dan interaksi pelaku ekonomi dalam circular flow diagram.' },
          { namaElemen: 'Literasi Keuangan', capaianElemen: 'Merancang pengelolaan keuangan pribadi yang bijak serta mengenali layanan perbankan dan fintech legal.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis pendapatan nasional, inflasi, kebijakan moneter/fiskal, perdagangan internasional, serta menyusun siklus akuntansi perusahaan jasa dan dagang secara akurat.',
        elemen: [
          { namaElemen: 'Makroekonomi & Kebijakan', capaianElemen: 'Mengevaluasi dampak inflasi, pengangguran, dan kebijakan Bank Indonesia/APBN terhadap masyarakat.' },
          { namaElemen: 'Akuntansi Keuangan', capaianElemen: 'Mencatat jurnal umum, buku besar, neraca saldo, dan laporan keuangan usaha secara sistematis.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Kelangkaan', definisi: 'Kondisi ketidakseimbangan antara kebutuhan manusia yang tidak terbatas dengan alat pemuas yang terbatas.' },
      { istilah: 'Biaya Peluang', definisi: 'Nilai manfaat terbaik yang dikorbankan saat memilih suatu alternatif keputusan ekonomi.' },
      { istilah: 'Harga Keseimbangan', definisi: 'Tingkat harga di mana jumlah barang yang diminta sama dengan jumlah yang ditawarkan.' },
      { istilah: 'Inflasi', definisi: 'Kenaikan harga barang dan jasa secara umum dan terus-menerus dalam periode tertentu.' },
      { istilah: 'Produk Domestik Bruto (PDB)', definisi: 'Nilai total barang dan jasa akhir yang dihasilkan dalam suatu wilayah negara selama satu tahun.' },
      { istilah: 'Kebijakan Moneter', definisi: 'Langkah bank sentral mengatur jumlah uang beredar dan suku bunga demi stabilitas nilai rupiah.' },
      { istilah: 'Kebijakan Fiskal', definisi: 'Kebijakan pemerintah mengelola penerimaan pajak dan belanja negara (APBN).' },
      { istilah: 'Neraca Pembayaran', definisi: 'Catatan sistematis seluruh transaksi ekonomi internasional penduduk suatu negara dalam satu tahun.' },
      { istilah: 'Persamaan Dasar Akuntansi', definisi: 'Hubungan keseimbangan antara Aset (Harta) sama dengan Liabilitas (Utang) ditambah Ekuitas (Modal).' },
      { istilah: 'Inklusi Keuangan', definisi: 'Ketersediaan akses layanan keuangan formal yang terjangkau, aman, dan berkualitas bagi seluruh lapisan.' },
    ],
    bibliographySeed: [
      'Alam, S. & Mulyanti, Yeni. 2024. Ekonomi untuk SMA/MA Kelas X, XI, XII Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Mankiw, N. Gregory. 2021. Principles of Economics. Cengage Learning.',
      'Otoritas Jasa Keuangan (OJK). 2023. Buku Seri Literasi Keuangan Tingkat SMA/SMK.',
    ],
  },
  {
    name: 'Geografi (IPS)',
    shortCode: 'GEO',
    jpPerWeek: { X: 3, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Pengetahuan Dasar Geografi, Prinsip, Konsep, dan Pendekatan Keruangan',
        'Bab 2: Peta, Penginderaan Jauh, dan Sistem Informasi Geografis (SIG)',
        'Bab 3: Dinamika Litosfer, Atmosfer, dan Hidrosfer serta Mitigasi Bencana',
      ],
      XI: [
        'Bab 1: Posisi Strategis Indonesia dan Potensi Sumber Daya Alam Nusantara',
        'Bab 2: Keragaman Hayati Flora-Fauna Indonesia dan Dunia',
        'Bab 3: Lingkungan Hidup, Kependudukan, dan Mitigasi Adaptasi Bencana',
      ],
      XII: [
        'Bab 1: Pengembangan Wilayah, Tata Ruang, dan Interaksi Desa-Kota',
        'Bab 2: Pemanfaatan Peta Digital, Citra Penginderaan Jauh, dan SIG untuk Tata Wilayah',
        'Bab 3: Kerja Sama Antarnegara Maju dan Negara Berkembang',
      ],
    },
    recommendedMedia: [
      'Peta Digital Google Earth / Ina-Geoportal BIG & Citra Satelit',
      'Peta Rupa Bumi Indonesia (RBI) & Peta Rawan Bencana BNPB',
      'Video Simulasi Pergerakan Lempeng Tektonik & Siklus Hidrologi',
      'LKPD Pemetaan Spasial & Analisis Risiko Bencana Daerah',
    ],
    modelPembelajaranDefault: 'Spatial Thinking & Problem Based Learning',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami konsep dasar geografi, keterampilan membaca serta memanfaatkan peta, penginderaan jauh, dan SIG, serta menganalisis dinamika geosfer (litosfer, atmosfer, hidrosfer) dalam kehidupan.',
        elemen: [
          { namaElemen: 'Pemahaman Konsep Geografi', capaianElemen: 'Menerapkan pendekatan keruangan, kelingkungan, dan kompleks wilayah pada fenomena geosfer.' },
          { namaElemen: 'Keterampilan Proses Spasial', capaianElemen: 'Menginterpretasi peta dasar dan citra satelit untuk menyusun rekomendasi mitigasi bencana.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis posisi strategis Indonesia, pengelolaan sumber daya alam berkelanjutan, dinamika kependudukan, perencanaan tata ruang desa-kota, serta kerja sama pembangunan antarwilayah.',
        elemen: [
          { namaElemen: 'Kewilayahan & Sumber Daya', capaianElemen: 'Mengevaluasi potensi maritim dan agraris Indonesia berbasis prinsip pembangunan berkelanjutan.' },
          { namaElemen: 'Tata Ruang & SIG', capaianElemen: 'Merancang analisis kesesuaian lahan dan pola interaksi wilayah menggunakan data SIG.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Pendekatan Keruangan', definisi: 'Analisis fenomena geografi berdasarkan persamaan dan perbedaan struktur, pola, serta proses ruang.' },
      { istilah: 'Penginderaan Jauh', definisi: 'Teknik memperoleh informasi objek permukaan bumi menggunakan sensor tanpa kontak langsung.' },
      { istilah: 'SIG (GIS)', definisi: 'Sistem komputer berbasis spasial untuk mengolah, menganalisis, dan memvisualkan data geografis.' },
      { istilah: 'Tektonisme', definisi: 'Tenaga endogen penggerak kerak bumi yang menghasilkan lipatan, patahan, dan pegunungan.' },
      { istilah: 'Garis Wallace & Weber', definisi: 'Garis imajiner pemisah persebaran fauna tipe Asiatis, Peralihan, dan Australis di Indonesia.' },
      { istilah: 'Piramida Penduduk', definisi: 'Grafik komposisi penduduk menurut kelompok umur dan jenis kelamin pada suatu wilayah.' },
      { istilah: 'Mitigasi Bencana', definisi: 'Upaya terencana sebelum, saat, dan pascabencana untuk meminimalkan risiko korban dan kerugian.' },
      { istilah: 'Aglomerasi', definisi: 'Pemusatan kegiatan industri atau permukiman pada suatu kawasan tertentu karena faktor aksesibilitas.' },
      { istilah: 'Daya Dukung Lingkungan', definisi: 'Kemampuan ekosistem menopang kehidupan manusia dan makhluk hidup secara seimbang.' },
      { istilah: 'Poros Maritim', definisi: 'Visi strategis Indonesia mengoptimalkan konektivitas dan ekonomi kelautan lintas samudra.' },
    ],
    bibliographySeed: [
      'Oktafiana, Sari & Efendi, Y. 2024. Geografi untuk SMA/MA Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Badan Informasi Geospasial (BIG). Atlas Nasional Indonesia dan Ina-Geoportal.',
    ],
  },
  {
    name: 'Sosiologi (IPS)',
    shortCode: 'SOS',
    jpPerWeek: { X: 3, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Sosiologi sebagai Ilmu Pengetahuan tentang Masyarakat',
        'Bab 2: Individu, Kelompok, dan Hubungan Sosial dalam Kehidupan Bermasyarakat',
        'Bab 3: Ragam Gejala Sosial, Nilai, Norma, dan Penelitian Sosial Sederhana',
      ],
      XI: [
        'Bab 1: Kelompok Sosial, Partikularisme, dan Eksklusivisme Sosial',
        'Bab 2: Permasalahan Sosial Akibat Pengelompokan Sosial (Kemiskinan, Kesenjangan, Kriminalitas)',
        'Bab 3: Konflik Sosial, Kekerasan, dan Strategi Resolusi Damai / Harmoni Sosial',
      ],
      XII: [
        'Bab 1: Perubahan Sosial dan Dampaknya terhadap Kehidupan Masyarakat',
        'Bab 2: Globalisasi, Masyarakat Digital, dan Ketimpangan Sosial Global',
        'Bab 3: Kearifan Lokal dan Pemberdayaan Komunitas Berkelanjutan',
      ],
    },
    recommendedMedia: [
      'Instrumen Angket Digital / Lembar Wawancara Penelitian Sosial',
      'Video Studi Fenomena Masyarakat & Kearifan Lokal Nusantara',
      'Artikel Analisis Masalah Sosial & Resolusi Konflik Damai',
      'LKPD Rancangan Penelitian Sosial Mini Lapangan',
    ],
    modelPembelajaranDefault: 'Social Inquiry & Penelitian Sosial Sederhana',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik memahami fungsi sosiologi untuk mengkaji gejala sosial, menganalisis bentuk interaksi sosial serta lembaga sosial, dan merancang penelitian sosial sederhana berbasis etika ilmiah.',
        elemen: [
          { namaElemen: 'Pemahaman Konsep', capaianElemen: 'Menjelaskan peran nilai, norma, sosialisasi, dan penyimpangan dalam keteraturan sosial.' },
          { namaElemen: 'Keterampilan Inkuiri Sosial', capaianElemen: 'Melakukan observasi dan wawancara sederhana serta menyusun laporan gejala sosial di sekolah/lingkungan.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menganalisis dinamika kelompok sosial, akar permasalahan sosial, resolusi konflik damai, arus perubahan sosial-globalisasi, serta merancang aksi pemberdayaan komunitas berbasis kearifan lokal.',
        elemen: [
          { namaElemen: 'Kelompok, Konflik & Harmoni', capaianElemen: 'Merumuskan strategi mediasi dan integrasi sosial yang inklusif di masyarakat multikultural.' },
          { namaElemen: 'Perubahan Sosial & Pemberdayaan', capaianElemen: 'Merancang proyek pemberdayaan UMKM atau komunitas remaja dalam menghadapi tantangan era digital.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Fakta Sosial', definisi: 'Cara bertindak, berpikir, dan berperasaan di luar individu yang memiliki daya paksa sosial.' },
      { istilah: 'Interaksi Sosial', definisi: 'Hubungan timbal balik yang dinamis antarindividu atau antarkelompok melalui kontak dan komunikasi.' },
      { istilah: 'Stratifikasi Sosial', definisi: 'Pengelompokan masyarakat secara vertikal berdasarkan status ekonomi, kekuasaan, atau kehormatan.' },
      { istilah: 'Diferensiasi Sosial', definisi: 'Penggolongan masyarakat secara horizontal berdasarkan profesi, ras, etnis, atau agama tanpa tingkatan.' },
      { istilah: 'Mobilitas Sosial', definisi: 'Perpindahan posisi status sosial seseorang atau kelompok baik vertikal maupun horizontal.' },
      { istilah: 'Resolusi Konflik', definisi: 'Upaya penyelesaian pertikaian secara konstruktif melalui mediasi, arbitrase, atau konsiliasi.' },
      { istilah: 'Globalisasi', definisi: 'Proses mendunianya integrasi ekonomi, informasi, dan budaya lintas batas negara.' },
      { istilah: 'Ketimpangan Sosial', definisi: 'Kondisi ketidakseimbangan akses sumber daya dan kesejahteraan antarkelompok masyarakat.' },
      { istilah: 'Kearifan Lokal', definisi: 'Nilai budaya, pengetahuan, dan praktik luhur setempat yang menuntun harmoni hidup komunitas.' },
      { istilah: 'Pemberdayaan Komunitas', definisi: 'Proses penguatan kapasitas warga agar mandiri secara ekonomi, sosial, dan lingkungan.' },
    ],
    bibliographySeed: [
      'Pratiwi, Joan Hesti Gita & Sudarmi, Sri. 2024. Sosiologi untuk SMA/MA Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Soekanto, Soerjono. 2019. Sosiologi Suatu Pengantar. Jakarta: Rajawali Pers.',
    ],
  },
  {
    name: 'Bahasa Inggris',
    shortCode: 'BING',
    jpPerWeek: { X: 2, XI: 2, XII: 2 },
    chapters: {
      X: [
        'Unit 1: Great Athletes (Descriptive Text & Character Traits)',
        'Unit 2: Sports Events (Recount Text & Past Experience)',
        'Unit 3: Sports and Health (Procedure Text & Healthy Habits Tips)',
        'Unit 4: Healthy Foods (Procedure & Descriptive Multimodal Infographic)',
        'Unit 5: Graffiti & Public Art (Expository Text & Giving Opinions)',
        'Unit 6: Fractured Stories (Narrative Text & Creative Retelling)',
      ],
      XI: [
        'Unit 1: Digital Literacies and My Identities (Analytical Exposition & Digital Footprint)',
        'Unit 2: Love Your Environment (Hortatory Exposition & Green Action)',
        'Unit 3: Fantasy and Adventure Stories (Narrative Text & Moral Reflection)',
        'Unit 4: Healthy Life for a Healthy Future (Discussion & Persuasive Campaign)',
      ],
      XII: [
        'Unit 1: Narrative & Folktales in Modern Perspective',
        'Unit 2: Argumentative Text: E-Money, AI, and Future Careers',
        'Unit 3: Hortatory Exposition & Netiquette in Social Media',
        'Unit 4: Discussion Text & Academic Writing for College/Work Readiness',
      ],
    },
    recommendedMedia: [
      'Audio Listening Native Speaker & Podcast Edukatif Bahasa Inggris',
      'Video Multimodal (TED-Ed, Infografis Digital, & Artikel Berita Global)',
      'Flashcard Kosakata Akademik & Grammar Matrix',
      'LKPD Reading Comprehension & Speaking Roleplay Prompts',
    ],
    modelPembelajaranDefault: 'Genre-Based Learning & Communicative Language Teaching (CLT)',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik menggunakan bahasa Inggris untuk berkomunikasi dalam berbagai konteks melalui teks deskriptif, recount, prosedur, eksposisi sederhana, dan naratif secara lisan, tulisan, serta multimodal.',
        elemen: [
          { namaElemen: 'Menyimak – Berbicara', capaianElemen: 'Memahami ide utama dan detail dari teks lisan serta merespons opini secara santun dan fasih.' },
          { namaElemen: 'Membaca – Memirsa', capaianElemen: 'Menganalisis struktur teks dan makna tersirat pada bacaan cetak maupun multimodal.' },
          { namaElemen: 'Menulis – Mempresentasikan', capaianElemen: 'Menghasilkan teks deskriptif, recount, dan prosedur menggunakan tata bahasa yang tepat.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik menggunakan bahasa Inggris secara kritis untuk mengevaluasi dan menyusun teks eksposisi analitis, hortatori, diskusi, dan naratif kompleks sesuai konteks akademik serta dunia kerja.',
        elemen: [
          { namaElemen: 'Critical Reading & Viewing', capaianElemen: 'Mengidentifikasi bias, argumen penulis, dan bukti pendukung dalam teks eksposisi maupun diskusi.' },
          { namaElemen: 'Academic & Persuasive Writing', capaianElemen: 'Menulis esai argumentatif dan mempresentasikan kampanye ide dengan kohesi yang kuat.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Descriptive Text', definisi: 'Teks yang menggambarkan ciri fisik, sifat, dan keunikan orang, tempat, atau benda secara rinci.' },
      { istilah: 'Recount Text', definisi: 'Teks yang menceritakan kembali rangkaian peristiwa atau pengalaman nyata di masa lampau.' },
      { istilah: 'Analytical Exposition', definisi: 'Teks argumentatif yang meyakinkan pembaca bahwa suatu isu penting dengan menyajikan argumen logis.' },
      { istilah: 'Hortatory Exposition', definisi: 'Teks persuasif yang diakhiri dengan rekomendasi atau ajakan tindakan bagi pembaca.' },
      { istilah: 'Discussion Text', definisi: 'Teks yang memaparkan dua sudut pandang (pro dan kontra) sebelum merumuskan kesimpulan berimbang.' },
      { istilah: 'Cohesive Devices', definisi: 'Kata hubung seperti however, furthermore, dan therefore untuk mengaitkan gagasan antarkalimat.' },
      { istilah: 'Inference', definisi: 'Penarikan kesimpulan atas makna tersirat berdasarkan petunjuk teks dan pengetahuan awal.' },
      { istilah: 'Multimodal Text', definisi: 'Teks yang memadukan bahasa tulis, gambar, audio, dan tata letak visual secara terpadu.' },
      { istilah: 'Main Idea', definisi: 'Gagasan pokok atau inti pesan utama yang dibahas dalam suatu paragraf atau wacana.' },
      { istilah: 'Passive Voice', definisi: 'Struktur kalimat yang memfokuskan subjek sebagai penerima tindakan (be + past participle).' },
    ],
    bibliographySeed: [
      'Hermawan, Budi dkk. 2024. Bahasa Inggris: Work in Progress & English for Change SMA/SMK. Jakarta: Kemendikbudristek.',
      'Derewianka, B. & Jones, P. 2016. Teaching Language in Context. Oxford University Press.',
    ],
  },
  {
    name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
    shortCode: 'PJOK',
    jpPerWeek: { X: 3, XI: 3, XII: 2 },
    chapters: {
      X: [
        'Bab 1: Permainan Bola Besar (Sepak Bola, Bola Basket, Bola Voli) dan Kerja Sama Tim',
        'Bab 2: Permainan Bola Kecil (Bulu Tangkis / Tenis Meja) dan Strategi Bertahan-Menyerang',
        'Bab 3: Atletik (Lari Jarak Pendek, Lompat Jauh) dan Kebugaran Jasmani',
        'Bab 4: Pergaulan Sehat Remaja, Pencegahan Bahaya Narkoba, dan P3K Dasar',
      ],
      XI: [
        'Bab 1: Analisis Strategi Permainan Invasi dan Net Berbasis Sportivitas',
        'Bab 2: Senam Lantai, Aktivitas Gerak Berirama, dan Kebugaran Kardiorespirasi',
        'Bab 3: Budaya Hidup Sehat, Gizi Seimbang, dan Manajemen Stres Remaja',
      ],
      XII: [
        'Bab 1: Merancang Program Latihan Kebugaran Jasmani Mandiri untuk Kesiapan Karier',
        'Bab 2: Taktik Pertandingan Cabang Olahraga Pilihan dan Kepemimpinan Wasit/Tim',
        'Bab 3: Kesehatan Reproduksi Remaja, Pencegahan Penyakit Menular, dan Keselamatan Diri',
      ],
    },
    recommendedMedia: [
      'Video Analisis Teknik Gerak Spesifik & Biomekanika Olahraga',
      'Peralatan Lapangan (Bola, Cone, Stopwatch, Matras, Peluit)',
      'Aplikasi Penghitung Denyut Nadi & Indeks Massa Tubuh (IMT)',
      'LKPD Observasi Keterampilan Gerak & Jurnal Kebugaran Mingguan',
    ],
    modelPembelajaranDefault: 'Teaching Games for Understanding (TGfU) & Praktik Lapangan',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik merancang dan mempraktikkan keterampilan gerak spesifik permainan bola besar, bola kecil, atletik, bela diri, senam, dan kebugaran jasmani serta menerapkan pola hidup sehat dan anti-narkoba.',
        elemen: [
          { namaElemen: 'Terampil Bergerak', capaianElemen: 'Menerapkan variasi dan kombinasi teknik dasar olahraga permainan serta atletik dengan koordinasi baik.' },
          { namaElemen: 'Belajar Melalui Gerak', capaianElemen: 'Menunjukkan sportivitas, kepemimpinan tim, dan kepatuhan terhadap peraturan pertandingan.' },
          { namaElemen: 'Bergaya Hidup Aktif & Sehat', capaianElemen: 'Mengukur kebugaran jasmani pribadi dan memahami pencegahan perilaku berisiko pada remaja.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik mengevaluasi strategi permainan, merancang program peningkatan kebugaran jasmani mandiri sesuai kebutuhan tubuh, serta mengampanyekan kesehatan jasmani dan mental secara berkelanjutan.',
        elemen: [
          { namaElemen: 'Strategi Gerak & Evaluasi', capaianElemen: 'Menganalisis efektivitas taktik menyerang dan bertahan serta melakukan perbaikan teknik mandiri.' },
          { namaElemen: 'Program Kebugaran & Kesehatan', capaianElemen: 'Menyusun jadwal latihan kebugaran terukur dan menu gizi seimbang remaja.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Kebugaran Jasmani', definisi: 'Kemampuan tubuh melakukan aktivitas sehari-hari secara efisien tanpa mengalami kelelahan berlebih.' },
      { istilah: 'VO2 Max', definisi: 'Volume oksigen maksimal yang dapat diserap dan dimanfaatkan tubuh saat berolahraga intens.' },
      { istilah: 'Koordinasi Gerak', definisi: 'Kemampuan memadukan beberapa gerakan tubuh secara serasi, cepat, dan tepat sasaran.' },
      { istilah: 'Kelincahan (Agility)', definisi: 'Kemampuan mengubah arah posisi tubuh dengan cepat tanpa kehilangan keseimbangan.' },
      { istilah: 'Daya Tahan Kardiorespirasi', definisi: 'Kapasitas jantung, paru-paru, dan pembuluh darah menyuplai oksigen ke otot saat bekerja lama.' },
      { istilah: 'Permainan Invasi', definisi: 'Olahraga tim yang bertujuan memasuki wilayah pertahanan lawan untuk mencetak poin seperti sepak bola.' },
      { istilah: 'Fair Play', definisi: 'Sikap jujur, menghormati lawan, wasit, dan aturan main baik saat menang maupun kalah.' },
      { istilah: 'Pemanasan Dinamis', definisi: 'Gerakan aktif peregangan otot dan sendi sebelum latihan inti untuk mencegah cedera.' },
      { istilah: 'Indeks Massa Tubuh', definisi: 'Indikator proporsi berat badan terhadap tinggi badan untuk menilai status gizi.' },
      { istilah: 'TGfU', definisi: 'Pendekatan pembelajaran olahraga yang menekankan pemahaman taktik permainan sebelum penguasaan teknik.' },
    ],
    bibliographySeed: [
      'Muhajir & Agus Gunawan. 2024. Pendidikan Jasmani, Olahraga, dan Kesehatan SMA/SMK Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Bompa, T.O. & Buzzichelli, C. 2019. Periodization: Theory and Methodology of Training. Human Kinetics.',
    ],
  },
  {
    name: 'Informatika',
    shortCode: 'INF',
    jpPerWeek: { X: 2, XI: 5, XII: 5 },
    chapters: {
      X: [
        'Bab 1: Berpikir Komputasional (Dekomposisi, Pengenalan Pola, Abstraksi, Algoritma)',
        'Bab 2: Teknologi Informasi dan Komunikasi (Integrasi Aplikasi Perkantoran)',
        'Bab 3: Sistem Komputer dan Jaringan Komputer serta Internet Aman',
        'Bab 4: Analisis Data, Algoritma Pemrograman Dasar, dan Dampak Sosial Informatika',
      ],
      XI: [
        'Bab 1: Strategi Algoritmik Rekursif, Greedy, dan Pemrograman Lanjut',
        'Bab 2: Analisis Data Lanjutan, Visualisasi Data, dan Basis Data Relasional',
        'Bab 3: Jaringan Komputer, Keamanan Siber, dan Etika Kecerdasan Artifisial',
      ],
      XII: [
        'Bab 1: Pengembangan Proyek Aplikasi Web / Sistem Informasi Lintas Bidang',
        'Bab 2: Keamanan Informasi, Kriptografi Dasar, dan Privasi Data Digital',
        'Bab 3: Informatika untuk Masa Depan: IoT, Cloud Computing, dan Etika AI',
      ],
    },
    recommendedMedia: [
      'Platform Pemrograman Visual/Teks (Blockly, Python/JS Sandbox, Spreadsheet)',
      'Simulasi Gerbang Logika & Topologi Jaringan Komputer (Packet Tracer/Web)',
      'Dataset Publik Terbuka untuk Praktik Analisis Data',
      'LKPD Pemecahan Masalah Berpikir Komputasional Bebas Kertas/Digital',
    ],
    modelPembelajaranDefault: 'Computational Thinking & Project Based Learning (PjBL)',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik menerapkan berpikir komputasional untuk memecahkan persoalan pencarian, pengurutan, tumpukan, dan antrean; memanfaatkan integrasi TIK; memahami arsitektur komputer serta jaringan; mengolah data; dan memprogram solusi sederhana dengan memperhatikan dampak sosial digital.',
        elemen: [
          { namaElemen: 'Berpikir Komputasional', capaianElemen: 'Menerapkan strategi algoritmik standar (search, sort, stack, queue) pada persoalan sehari-hari.' },
          { namaElemen: 'Algoritma & Pemrograman', capaianElemen: 'Menulis program prosedural sederhana dengan variabel, percabangan, dan perulangan.' },
          { namaElemen: 'Dampak Sosial Informatika', capaianElemen: 'Menganalisis aspek hukum, hak cipta digital, keamanan akun, dan etika berinternet.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik merancang solusi berbasis strategi algoritmik kompleks, mengelola basis data dan visualisasi analisis data, menerapkan keamanan jaringan, serta membangun proyek informatika kolaboratif lintas disiplin.',
        elemen: [
          { namaElemen: 'Strategi Algoritmik & Pemrograman', capaianElemen: 'Mengimplementasikan struktur data dan fungsi modular untuk menyelesaikan kasus kompleks.' },
          { namaElemen: 'Analisis Data & Keamanan Siber', capaianElemen: 'Mengolah data besar menjadi informasi visual yang akurat dan menerapkan prinsip keamanan siber.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Berpikir Komputasional', definisi: 'Metode pemecahan masalah melalui dekomposisi, pengenalan pola, abstraksi, dan perancangan algoritma.' },
      { istilah: 'Algoritma', definisi: 'Urutan langkah logis yang sistematis dan terbatas untuk menyelesaikan suatu permasalahan.' },
      { istilah: 'Abstraksi', definisi: 'Proses menyaring informasi penting dan mengabaikan detail yang tidak relevan terhadap solusi.' },
      { istilah: 'Struktur Data Stack', definisi: 'Kumpulan data linier yang menerapkan prinsip Last In First Out (LIFO).' },
      { istilah: 'Struktur Data Queue', definisi: 'Kumpulan data linier yang menerapkan prinsip First In First Out (FIFO).' },
      { istilah: 'Enkripsi', definisi: 'Proses mengubah data asli (plaintext) menjadi kode sandi (ciphertext) demi kerahasiaan.' },
      { istilah: 'Phishing', definisi: 'Teknik penipuan digital dengan menyamar sebagai pihak tepercaya untuk mencuri kredensial pengguna.' },
      { istilah: 'Basis Data', definisi: 'Kumpulan data terstruktur yang tersimpan secara elektronik dan dapat diakses dengan cepat.' },
      { istilah: 'Kecerdasan Artifisial (AI)', definisi: 'Sistem komputer yang dirancang mampu meniru fungsi kognitif manusia seperti belajar dan bernalar.' },
      { istilah: 'Jejak Digital', definisi: 'Rekam jejak data aktivitas seseorang selama berinteraksi menggunakan internet dan perangkat digital.' },
    ],
    bibliographySeed: [
      'Mushthofa dkk. 2024. Informatika untuk SMA/SMK Kelas X, XI, XII Kurikulum Merdeka. Jakarta: Kemendikbudristek.',
      'Wing, Jeannette M. 2006. Computational Thinking. Communications of the ACM.',
    ],
  },
  {
    name: 'Seni Budaya (Seni Rupa / Musik / Tari / Teater)',
    shortCode: 'SBD',
    jpPerWeek: { X: 2, XI: 2, XII: 2 },
    chapters: {
      X: [
        'Bab 1: Mengalami dan Mengeksplorasi Unsur serta Prinsip Seni Rupa Dua-Tiga Dimensi',
        'Bab 2: Apresiasi Musik Tradisional dan Musik Kontemporer Nusantara',
        'Bab 3: Eksplorasi Gerak Tari Tradisional dan Tari Kreasi Nusantara',
        'Bab 4: Pemeranan dan Penulisan Naskah Teater Kontekstual',
      ],
      XI: [
        'Bab 1: Mencipta Karya Seni Rupa Terapan Berbasis Masalah Lingkungan',
        'Bab 2: Aransemen Lagu Daerah dengan Instrumen Modern dan Digital Audio',
        'Bab 3: Koreografi Tari Kelompok Bertema Kearifan Lokal',
      ],
      XII: [
        'Bab 1: Kurasi Pameran Seni Rupa dan Kritik Karya Seni Kontemporer',
        'Bab 2: Produksi Pertunjukan Musik dan Teater Kolaboratif Sekolah',
      ],
    },
    recommendedMedia: [
      'Galeri Karya Seni Rupa Nusantara & Video Pertunjukan Seni Digital',
      'Alat Musik Tradisional/Modern & Perangkat Lunak Desain Grafis/Audio',
      'LKPD Apresiasi Estetika dan Sketsa Konsep Karya',
    ],
    modelPembelajaranDefault: 'Studio-Based Learning & Project Karya Seni Kolaboratif',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik mengamati, merekam, merefleksikan pengalaman estetis, dan menciptakan karya seni rupa/musik/tari/teater yang terinspirasi dari keragaman budaya lokal dan isu lingkungan.',
        elemen: [
          { namaElemen: 'Mengalami & Merefleksikan', capaianElemen: 'Mengidentifikasi unsur, teknik, dan nilai estetika pada karya seni tradisional maupun modern.' },
          { namaElemen: 'Menciptakan', capaianElemen: 'Menghasilkan karya seni orisinal melalui eksplorasi media dan teknik secara bertanggung jawab.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik merancang, mengkurasi, dan memamerkan atau mementaskan proyek karya seni kolaboratif yang memiliki nilai artistik, fungsi sosial, dan kritik konstruktif.',
        elemen: [
          { namaElemen: 'Berdampak & Berkolaborasi', capaianElemen: 'Mengelola pameran atau pementasan seni sekolah yang mengkomunikasikan pesan budaya dan kemanusiaan.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Estetika', definisi: 'Nilai keindahan dan pengalaman rasa yang timbul saat mengamati atau menciptakan karya seni.' },
      { istilah: 'Komposisi', definisi: 'Penataan unsur visual atau musikal agar tercipta kesatuan, keseimbangan, dan irama yang harmonis.' },
      { istilah: 'Apresiasi Seni', definisi: 'Aktivitas memahami, menghayati, dan menilai suatu karya seni secara empatik dan objektif.' },
      { istilah: 'Kurasi', definisi: 'Proses seleksi, pengelompokan, dan penyusunan narasi karya seni untuk kebutuhan pameran.' },
      { istilah: 'Aransemen', definisi: 'Penyesuaian atau penggubahan komposisi lagu untuk instrumen maupun vokal tanpa mengubah melodi utama.' },
      { istilah: 'Koreografi', definisi: 'Seni merancang dan menyusun rangkaian gerak tari yang bermakna serta berirama.' },
      { istilah: 'Improvisasi', definisi: 'Penciptaan gerak, nada, atau dialog secara spontan sesuai situasi pertunjukan.' },
      { istilah: 'Seni Terapan', definisi: 'Karya seni rupa yang mengutamakan fungsi praktis sehari-hari sekaligus keindahan bentuk.' },
      { istilah: 'Bloking Panggung', definisi: 'Pengaturan posisi dan perpindahan aktor di atas pentas agar tampak seimbang dan dramatis.' },
      { istilah: 'Kearifan Artistik', definisi: 'Pemanfaatan motif, bahan, dan filosofi budaya lokal dalam penciptaan karya seni baru.' },
    ],
    bibliographySeed: [
      'Kemendikbudristek. 2024. Buku Panduan Guru Seni Rupa, Musik, Tari, dan Teater SMA/SMK. Jakarta: BSKAP.',
    ],
  },
  {
    name: 'Prakarya dan Kewirausahaan (PKWU)',
    shortCode: 'PKWU',
    jpPerWeek: { X: 2, XI: 2, XII: 2 },
    chapters: {
      X: [
        'Bab 1: Karakteristik Kewirausahaan dan Peluang Usaha Kerajinan Bahan Alam Lokal',
        'Bab 2: Perencanaan Usaha Pengolahan Pangan Khas Daerah yang Awet',
        'Bab 3: Perhitungan Harga Pokok Produksi (HPP), Break Even Point (BEP), dan Pemasaran Digital',
      ],
      XI: [
        'Bab 1: Inovasi Produk Rekayasa Teknologi Tepat Guna dan Sistem Kendali Sederhana',
        'Bab 2: Usaha Budidaya Tanaman Pangan/Hias Bernilai Ekonomi Tinggi',
        'Bab 3: Strategi Branding, Kemasan Ramah Lingkungan, dan E-Commerce',
      ],
      XII: [
        'Bab 1: Manajemen Usaha Rintisan (Startup) dan Proposal Bisnis Lengkap',
        'Bab 2: Pemasaran Global, Evaluasi Keuangan Usaha, dan Skalabilitas Bisnis',
      ],
    },
    recommendedMedia: [
      'Canvas Model Bisnis (Business Model Canvas) & Spreadsheet Kalkulator HPP/BEP',
      'Video Kisah Sukses Wirausaha Muda UMKM Indonesia',
      'Sampel Bahan Baku Lokal & Alat Produksi Sederhana',
      'LKPD Perancangan Prototype Produk dan Strategi Pemasaran Digital',
    ],
    modelPembelajaranDefault: 'Project Based Learning (PjBL) Berbasis Produksi Wirausaha',
    cpByPhase: {
      E: {
        cpUtama:
          'Peserta didik mengeksplorasi peluang usaha kerajinan dan pengolahan bahan lokal, menyusun perencanaan produksi dan perhitungan HPP sederhana, membuat prototipe produk, serta memasarkannya secara kreatif.',
        elemen: [
          { namaElemen: 'Observasi & Eksplorasi', capaianElemen: 'Mengidentifikasi potensi sumber daya daerah dan kebutuhan pasar konsumen masa kini.' },
          { namaElemen: 'Produksi & Pemasaran', capaianElemen: 'Menghasilkan produk kerajinan/pangan bernilai jual disertai kemasan dan strategi promosi digital.' },
        ],
      },
      F: {
        cpUtama:
          'Peserta didik merancang usaha rintisan berbasis rekayasa/budidaya/pengolahan inovatif, menyusun analisis kelayakan finansial (HPP, BEP, laba rugi), serta mengevaluasi umpan balik pasar untuk pengembangan bisnis.',
        elemen: [
          { namaElemen: 'Desain & Kelayakan Bisnis', capaianElemen: 'Menyusun Business Model Canvas dan proyeksi keuangan usaha secara realistis.' },
        ],
      },
    },
    glossarySeed: [
      { istilah: 'Kewirausahaan', definisi: 'Kemampuan melihat peluang, mengelola sumber daya, dan berani mengambil risiko terukur untuk menciptakan nilai tambah.' },
      { istilah: 'Harga Pokok Produksi (HPP)', definisi: 'Total biaya bahan baku, tenaga kerja langsung, dan overhead untuk menghasilkan satu unit produk.' },
      { istilah: 'Break Even Point (BEP)', definisi: 'Titik impas di mana total pendapatan penjualan sama persis dengan total biaya produksi.' },
      { istilah: 'Business Model Canvas', definisi: 'Kerangka kerja visual sembilan blok untuk memetakan strategi operasional dan nilai jual bisnis.' },
      { istilah: 'Prototipe', definisi: 'Purwarupa atau model awal produk yang dibuat untuk menguji fungsi dan penerimaan pasar.' },
      { istilah: 'Unique Selling Proposition', definisi: 'Keunggulan khas produk yang membedakannya secara jelas dari produk pesaing.' },
      { istilah: 'Biaya Tetap (Fixed Cost)', definisi: 'Biaya usaha yang nilainya konstan meskipun volume produksi bertambah atau berkurang.' },
      { istilah: 'Biaya Variabel', definisi: 'Biaya yang besarnya berubah sebanding dengan jumlah unit barang yang diproduksi.' },
      { istilah: 'Kemasan Primer', definisi: 'Wadah yang bersentuhan langsung dengan produk guna menjaga mutu, kebersihan, dan estetika.' },
      { istilah: 'Pemasaran Digital', definisi: 'Kegiatan promosi dan penjualan produk memanfaatkan media sosial, marketplace, dan kanal daring.' },
    ],
    bibliographySeed: [
      'Kemendikbudristek. 2024. Prakarya dan Kewirausahaan SMA/SMK Kurikulum Merdeka. Jakarta: BSKAP.',
      'Osterwalder, A. & Pigneur, Y. 2010. Business Model Generation. Wiley.',
    ],
  },
];

export function getSubjectMeta(subjectName: string): SubjectCurriculumMeta {
  return (
    GENERAL_SUBJECTS.find(
      (s) => s.name.toLowerCase() === subjectName.toLowerCase()
    ) || GENERAL_SUBJECTS[0]
  );
}

export function getPhaseFromGrade(grade: GradeLevel): PhaseType {
  return grade === 'X' ? 'E' : 'F';
}

export function buildDefaultCpAtpList(): CpAtpRecord[] {
  const now = new Date().toISOString();
  const list: CpAtpRecord[] = [];
  for (const subj of GENERAL_SUBJECTS) {
    for (const grade of ['X', 'XI', 'XII'] as GradeLevel[]) {
      const phase = getPhaseFromGrade(grade);
      const cpData = subj.cpByPhase[phase];
      const chapters = subj.chapters[grade];
      const jpPerWeek = subj.jpPerWeek[grade];
      const atpItems: AtpItem[] = chapters.map((ch, idx) => {
        const sem: SemesterType = idx < Math.ceil(chapters.length / 2) ? 'Ganjil' : 'Genap';
        const elemenName = cpData.elemen[idx % cpData.elemen.length]?.namaElemen || 'Pemahaman Konsep';
        return {
          kode: `${subj.shortCode}.${grade}.${idx + 1}`,
          elemen: elemenName,
          tujuanPembelajaran: `Peserta didik mampu menganalisis, mengimplementasikan, dan mengevaluasi konsep serta aplikasi nyata pada ${ch.replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '')} dengan kritis dan kolaboratif.`,
          materiPokok: ch,
          jp: jpPerWeek * 3,
          semester: sem,
          profilPancasila: 'Bernalar Kritis, Mandiri, Gotong Royong',
        };
      });
      list.push({
        id: `cpatp_${subj.shortCode}_${grade}`,
        subject: subj.name,
        phase,
        gradeLevel: grade,
        bskapVersion: 'BSKAP No. 032/H/KR/2024 (Pembaruan Otomatis Terkini)',
        cpUtama: cpData.cpUtama,
        elemenList: cpData.elemen,
        atpItems,
        updatedBy: 'Sistem Sinkronisasi Kurikulum Merdeka',
        updatedAt: now,
      });
    }
  }
  return list;
}

export function buildFull9Attachments(params: {
  subjectMeta: SubjectCurriculumMeta;
  gradeLevel: GradeLevel;
  chapter: string;
  meetingsCount: 1 | 2 | 3;
  teacherName: string;
  schoolName: string;
  mediaList: string[];
}): ModulAttachment[] {
  const { subjectMeta, gradeLevel, chapter, meetingsCount, mediaList } = params;
  const cleanChapter = chapter.replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '');
  const phase = getPhaseFromGrade(gradeLevel);

  const l1: ModulAttachment = {
    nomor: 1,
    judul: 'LAMPIRAN 1: LEMBAR KERJA PESERTA DIDIK (LKPD)',
    subjudul: `${subjectMeta.name} — Kelas ${gradeLevel} (Fase ${phase}) — ${chapter}`,
    pengantar: `Lembar Kerja Peserta Didik (LKPD) ini disusun sebagai instrumen aktivitas belajar terstruktur bagi peserta didik untuk mengeksplorasi konsep, memvalidasi informasi berbasis bukti ilmiah, menganalisis studi kasus nyata, serta merumuskan solusi kontekstual terkait materi "${cleanChapter}". Setiap peserta didik diharapkan membaca seluruh petunjuk pengerjaan secara cermat, berperan aktif dalam diskusi kelompok heterogen, menjaga ketelitian pencatatan data, serta menautkan temuan belajar dengan realitas kehidupan sehari-hari dan dunia kerja jenjang SMA/SMK.`,
    bagianUtama: [
      {
        judulBagian: 'A. Identitas Kelompok, Tujuan, dan Petunjuk Pengerjaan',
        isi: [
          `Nama Kelompok / Kelas / Tanggal: .................. .......... / Kelas ${gradeLevel} / .............. ..........`,
          `Anggota Kelompok: (1) ................... (2) ................... (3) ................... (4) ...................`,
          `Tujuan Kegiatan: Melalui pemanfaatan media ${mediaList.slice(0, 2).join(' dan ')}, peserta didik mampu mengidentifikasi konsep esensial, menganalisis hubungan sebab-akibat pada permasalahan aktual, menguji argumen menggunakan prinsip keilmuan ${subjectMeta.name}, serta menyajikan simpulan dan rekomendasi solusi secara logis, sistematis, dan komunikatif.`,
          `Petunjuk Pengerjaan: (a) Bacalah stimulus kasus dan Bahan Bacaan (Lampiran 2) sebelum mengisi kolom analisis; (b) Bagilah peran anggota kelompok sebagai moderator, pencatat data, penguji argumen, dan penyaji; (c) Cantumkan sumber rujukan atau bukti data di setiap jawaban agar argumen kelompok dapat dipertanggungjawabkan secara akademik.`,
        ],
      },
      {
        judulBagian: 'B. Stimulus Kontekstual & Langkah Kerja Terstruktur',
        isi: [
          `1. Orientasi Masalah (Pertemuan 1): Amatilah fenomena dan studi kasus terkini yang ditayangkan guru melalui ${mediaList[0] || 'bahan tayang'} mengenai penerapan ${cleanChapter} di lingkungan sekolah, masyarakat, maupun sektor industri relevan. Identifikasi sekurang-kurangnya tiga pertanyaan kritis yang perlu dijawab oleh kelompok Anda.`,
          `2. Pengumpulan Data & Eksplorasi Literatur: Telusuri minimal tiga sumber terpercaya (Buku Teks Kemendikbudristek, Bahan Bacaan pada Lampiran 2, serta data/referensi digital yang terverifikasi), kemudian klasifikasikan fakta penting ke dalam catatan kerja kelompok.`,
          `3. Pengolahan, Verifikasi & Analisis Kritis${meetingsCount >= 2 ? ' (Pendalaman Pertemuan 2)' : ''}: Diskusikan temuan kelompok, bandingkan kesesuaiannya dengan teori atau kaidah ${subjectMeta.name}, uji keabsahan kesimpulan sementara, dan rumuskan alternatif pemecahan masalah yang realistis.`,
          `4. Penyajian Karya & Penguatan Reflektif${meetingsCount === 3 ? ' (Finalisasi Pertemuan 3)' : ''}: Susun laporan ringkas, peta konsep, atau bahan paparan presentasi kelompok, sampaikan di depan kelas secara bergiliran, dan catat umpan balik konstruktif dari guru maupun kelompok penyanggah.`,
        ],
      },
      {
        judulBagian: 'C. Matriks Pengamatan, Analisis Kasus, dan Rekomendasi Solusi',
        isi: [
          'Isilah tabel analisis berikut secara lengkap, runtut, dan berbasis data hasil diskusi kelompok sebelum menyusun simpulan akhir:',
        ],
        tabel: {
          header: ['No', 'Aspek Kajian / Permasalahan', 'Fakta, Data, atau Bukti Temuan', 'Analisis Keilmuan & Solusi Rekomendasi'],
          rows: [
            ['1', `Konsep Inti & Prinsip Dasar ${cleanChapter}`, '.................... ....................', '.................... ....................'],
            ['2', 'Penerapan Nyata di Lingkungan Sekolah/Masyarakat', '.................... ....................', '.................... ....................'],
            ['3', 'Analisis Penyebab Masalah / Kendala Lapangan', '.................... ....................', '.................... ....................'],
            ['4', 'Alternatif Solusi & Strategi Implementasi Nyata', '.................... ....................', '.................... ....................'],
            ['5', 'Dampak Positif & Nilai Profil Pelajar Pancasila', '.................... ....................', '.................... ....................'],
          ],
        },
      },
    ],
    catatanPenutup: `Rumusan Kesimpulan Akhir Kelompok: .................... .................... .................... .................... Skor Kinerja LKPD: ........ / 100 · Catatan & Paraf Guru Pembimbing: ....................`,
  };

  const l2: ModulAttachment = {
    nomor: 2,
    judul: 'LAMPIRAN 2: BAHAN BACAAN GURU DAN PESERTA DIDIK',
    subjudul: `Uraian Materi Esensial & Elaborasi Kontekstual — ${chapter}`,
    pengantar: `Bahan bacaan ini dirancang sebagai referensi pendamping utama bagi guru dan peserta didik untuk memperdalam pemahaman konseptual, prosedural, serta aplikatif mengenai "${cleanChapter}" pada mata pelajaran ${subjectMeta.name} Kelas ${gradeLevel} (Fase ${phase}). Penyajian materi diselaraskan dengan Kurikulum Merdeka terkini agar peserta didik menguasai teori sekaligus terampil menalar secara kritis.`,
    bagianUtama: [
      {
        judulBagian: 'A. Landasan Konseptual dan Capaian Keilmuan',
        isi: [
          `Dalam kurikulum ${subjectMeta.name} Fase ${phase}, topik "${cleanChapter}" berperan sebagai fondasi dalam membentuk cara berpikir sistematis, analitis, dan berkarakter. Penguasaan materi menuntut kecakapan menghubungkan konsep dasar ke dalam analisis fenomena nyata di sekolah, masyarakat, maupun tantangan dunia kerja abad ke-21.`,
          `Arah penguasaan kompetensi merujuk pada Capaian Pembelajaran: ${subjectMeta.cpByPhase[phase].cpUtama}`,
          `Pembelajaran mengintegrasikan elemen inti: ${subjectMeta.cpByPhase[phase].elemen.map((e) => `${e.namaElemen} (${e.capaianElemen})`).join('; ')}. Keterpaduan ini melatih peserta didik menelaah persoalan secara objektif dan berbasis bukti.`,
        ],
      },
      {
        judulBagian: 'B. Elaborasi Materi dan Aplikasi Kontekstual SMA/SMK',
        isi: [
          `Pada jenjang SMA dan SMK, pembahasan "${cleanChapter}" menekankan penguatan literasi informasi, penalaran logis, serta kolaborasi pemecahan masalah. Peserta didik dibimbing memverifikasi sumber data, membedakan fakta empiris dari opini, menemukan pola hubungan antarkonsep, serta menyusun argumen yang terstruktur.`,
          `Materi ini menginternalisasikan Profil Pelajar Pancasila (Beriman dan Berakhlak Mulia, Bernalar Kritis, Bergotong Royong, Mandiri, dan Kreatif). Guru memfasilitasi pertanyaan terbuka serta pendampingan berdiferensiasi sesuai tingkat kesiapan belajar siswa.`,
        ],
        tabel: {
          header: ['Dimensi Penguasaan', 'Penjelasan Konseptual untuk Guru & Siswa', 'Contoh Implementasi Kontekstual SMA/SMK'],
          rows: [
            ['1. Pemahaman Konsep', `Menguasai definisi, prinsip kerja, dan ruang lingkup ${cleanChapter} secara tepat.`, 'Memetakan konsep kunci melalui peta pikiran atau rangkuman terstruktur.'],
            ['2. Analisis Kritis', 'Menelaah hubungan sebab-akibat dan menguji argumen berdasarkan data valid.', 'Membedah studi kasus aktual dari artikel ilmiah atau data observasi.'],
            ['3. Aplikasi & Inovasi', 'Menerjemahkan pemahaman menjadi langkah solusi atau produk karya nyata.', 'Menyusun proyek mini, simulasi penyelesaian kasus, atau kampanye edukatif.'],
            ['4. Refleksi Karakter', 'Menilai dampak sikap dan keputusan diri selaras dengan etika dan nilai kebangsaan.', 'Menulis jurnal komitmen penerapan nilai positif di sekolah dan rumah.'],
          ],
        },
      },
      {
        judulBagian: 'C. Poin Rangkuman dan Penguatan Pemahaman Lanjutan',
        isi: [
          `1. Konsep inti pada ${cleanChapter} relevan langsung dengan pembentukan pola pikir ilmiah, etika bermasyarakat, dan kesiapan memasuki studi lanjut maupun dunia kerja.`,
          `2. Pembelajaran berbasis masalah dan proyek melatih peserta didik mengamati fenomena, mengolah bukti akurat, dan mengomunikasikan gagasan secara persuasif.`,
        ],
      },
    ],
    catatanPenutup: `Referensi Bacaan Lanjutan: Guru dan peserta didik dianjurkan memperkaya pemahaman melalui Buku Panduan Kemendikbudristek, sumber digital terverifikasi, serta literatur rujukan resmi pada Lampiran 9.`,
  };

  const l3: ModulAttachment = {
    nomor: 3,
    judul: 'LAMPIRAN 3: INSTRUMEN ASESMEN DIAGNOSTIK (AWAL PEMBELAJARAN)',
    subjudul: `Pemetaan Kesiapan Belajar, Minat, dan Profil Gaya Belajar — Kelas ${gradeLevel}`,
    pengantar: `Asesmen diagnostik merupakan langkah awal esensial dalam Kurikulum Merdeka sebelum materi "${cleanChapter}" diajarkan secara mendalam. Instrumen ini terdiri atas asesmen non-kognitif (untuk mengenali kondisi emosional, minat, dukungan belajar di rumah, dan kecenderungan gaya belajar visual-auditori-kinestetik) serta asesmen kognitif (untuk mendeteksi penguasaan kompetensi prasyarat dan potensi miskonsepsi awal). Hasil pemetaan menjadi landasan guru dalam merancang pembelajaran berdiferensiasi secara tepat sasaran.`,
    bagianUtama: [
      {
        judulBagian: 'A. Asesmen Diagnostik Non-Kognitif (Kesiapan Psikologis, Minat & Gaya Belajar)',
        isi: [
          '1. Bagaimana kondisi perasaan dan kesiapan mental Anda saat ini sebelum memulai pembelajaran materi baru? (A. Sangat Antusias; B. Tenang dan Siap; C. Masih Ragu/Cemas; D. Kurang Fokus/Lelah)',
          '2. Cara belajar manakah yang paling membantu Anda memahami konsep sulit pada mata pelajaran ini? (A. Melihat diagram, infografis, atau video; B. Mendengarkan penjelasan & diskusi; C. Praktik langsung/simulasi)',
          '3. Bagaimana suasana dan fasilitas belajar yang tersedia di rumah untuk mendukung pengerjaan tugas maupun literasi mandiri (meja belajar tenang, gawai, buku, atau jaringan internet)?',
          '4. Bentuk penugasan atau aktivitas kelompok seperti apa yang paling Anda minati untuk menunjukkan pemahaman Anda pada bab ini? (Poster digital, laporan analitis, presentasi lisan, atau simulasi proyek)',
          '5. Kendala non-akademik apakah yang kerap memengaruhi fokus belajar Anda di kelas serta dukungan apa yang Anda harapkan dari guru pendamping?',
        ],
      },
      {
        judulBagian: 'B. Asesmen Diagnostik Kognitif (Pemetaan Pemahaman Prasyarat Materi)',
        isi: [
          `1. Jelaskan secara ringkas dengan bahasa Anda sendiri mengenai konsep dasar yang Anda ketahui terkait topik "${cleanChapter}"!`,
          `2. Berikan minimal dua contoh peristiwa, fenomena, atau permasalahan di lingkungan sekitar Anda yang berkaitan dengan ${subjectMeta.name} khususnya pada pokok bahasan ini!`,
          `3. Mengapa penguasaan keterampilan dan wawasan pada materi ${cleanChapter} penting dimiliki oleh pelajar SMA/SMK dalam menghadapi tantangan masa kini dan dunia kerja?`,
          `4. Bagian konsep prasyarat atau istilah teknis mana dari materi sebelumnya yang menurut Anda masih membingungkan dan perlu diulas kembali bersama guru?`,
          `5. Menurut analisis awal Anda, hubungan sebab-akibat apa yang paling menentukan keberhasilan penerapan prinsip ${cleanChapter} dalam kehidupan sehari-hari?`,
        ],
      },
      {
        judulBagian: 'C. Matriks Pemetaan Kesiapan & Strategi Tindak Lanjut Diferensiasi Guru',
        isi: [
          'Berdasarkan analisis jawaban peserta didik pada bagian A dan B, guru memetakan kelas ke dalam tiga kelompok layanan pembelajaran berdiferensiasi (konten, proses, dan produk) sebagai berikut:',
        ],
        tabel: {
          header: ['Kategori Kesiapan Belajar', 'Indikator Capaian Asesmen Awal', 'Rencana Layanan Diferensiasi & Pendampingan Guru'],
          rows: [
            ['Paham Utuh (Mahir)', 'Menjawab benar ≥ 80% soal prasyarat disertai argumentasi logis dan contoh akurat.', 'Diberikan pengayaan materi HOTS, eksplorasi studi kasus kompleks, serta dilibatkan sebagai tutor sebaya dalam kelompok heterogen.'],
            ['Paham Sebagian (Reguler)', 'Menjawab benar 50%–79% prasyarat, namun masih ragu pada aplikasi kasus nyata.', 'Mengikuti alur pembelajaran utama menggunakan LKPD terstruktur dengan bimbingan bertahap dan diskusi kelompok terpimpin.'],
            ['Perlu Bimbingan (Dasar)', 'Menjawab benar < 50% prasyarat atau ditemukan miskonsepsi konsep fundamental.', 'Diberikan penguatan konsep prasyarat (scaffolding) intensif melalui bahan bacaan ringkas, media visual konkret, dan pendampingan khusus guru.'],
          ],
        },
      },
      {
        judulBagian: 'D. Pedoman Pengolahan Hasil & Pembentukan Kelompok Belajar',
        isi: [
          'Guru merekapitulasi hasil pemetaan diagnostik pada awal pertemuan pertama untuk membentuk kelompok diskusi heterogen beranggotakan 4–5 siswa dengan komposisi seimbang antara kelompok Mahir, Reguler, dan Dasar sehingga proses saling asah-asuh berjalan efektif.',
        ],
      },
    ],
    catatanPenutup: `Catatan Pedagogis: Skor asesmen diagnostik tidak dimasukkan sebagai komponen nilai rapor, melainkan berfungsi murni sebagai peta diagnostik guru untuk memastikan setiap peserta didik memperoleh layanan belajar yang adil dan bermakna.`,
  };

  const l4: ModulAttachment = {
    nomor: 4,
    judul: 'LAMPIRAN 4: INSTRUMEN ASESMEN FORMATIF (SELAMA PROSES PEMBELAJARAN)',
    subjudul: `Lembar Observasi Profil Pelajar Pancasila, Keaktifan Diskusi & Umpan Balik Proses`,
    pengantar: `Asesmen formatif dilaksanakan secara berkelanjutan sepanjang proses pembelajaran (Pertemuan 1${meetingsCount > 1 ? ` sampai dengan Pertemuan ${meetingsCount}` : ''}). Berbeda dengan asesmen sumatif di akhir bab, asesmen formatif berfokus memantau perkembangan pemahaman konseptual, keterampilan bernalar kritis, kualitas kolaborasi dalam diskusi kelompok, serta memberikan umpan balik korektif secara langsung agar peserta didik dapat memperbaiki strategi belajarnya sebelum penilaian akhir.`,
    bagianUtama: [
      {
        judulBagian: 'A. Lembar Observasi Perkembangan Dimensi Profil Pelajar Pancasila',
        isi: [
          'Petunjuk Penskoran Guru: Amati perilaku autentik peserta didik selama aktivitas kelas lalu tuliskan skor: 1 (Mulai Berkembang/MB), 2 (Sedang Berkembang/SB), 3 (Berkembang Sesuai Harapan/BSH), atau 4 (Sangat Berkembang/SAB) beserta catatan anekdotal singkat:',
        ],
        tabel: {
          header: ['No', 'Nama Peserta Didik', 'Beriman & Berakhlak', 'Bernalar Kritis', 'Gotong Royong', 'Kreatif & Mandiri', 'Catatan Anekdotal & Tindak Lanjut'],
          rows: [
            ['1', '................ ....', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '.................... ..........'],
            ['2', '................ ....', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '.................... ..........'],
            ['3', '................ ....', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '.................... ..........'],
            ['4', '................ ....', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '.................... ..........'],
            ['5', '................ ....', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '.................... ..........'],
            ['6', '................ ....', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '1 / 2 / 3 / 4', '.................... ..........'],
          ],
        },
      },
      {
        judulBagian: 'B. Rubrik Penilaian Kualitas Diskusi Kelompok dan Presentasi Kelas',
        isi: [
          'Rubrik analitik ini digunakan guru untuk menilai kedalaman penguasaan materi dan keterampilan komunikasi ilmiah peserta didik saat membedah LKPD maupun memaparkan hasil kerja kelompok di hadapan kelas:',
        ],
        tabel: {
          header: ['Aspek Penilaian', 'Skor 4 (Sangat Baik)', 'Skor 3 (Baik)', 'Skor 2 (Cukup)', 'Skor 1 (Perlu Bimbingan)'],
          rows: [
            ['Ketajaman Argumen & Bukti', 'Argumen sangat logis, berbasis data valid, dan merujuk teori tepat.', 'Argumen logis namun dukungan data/referensi masih terbatas.', 'Argumen masih bersifat umum dan kurang terhubung konsep.', 'Kesulitan menyusun argumen runtut atau tidak berbasis bukti.'],
            ['Etika & Kejelasan Bahasa', 'Santun, artikulasi jelas, sistematis, dan menghargai perbedaan pendapat.', 'Santun dan cukup jelas namun sesekali kurang menyimak penyanggah.', 'Cukup sopan tetapi masih ragu-ragu atau pasif menanggapi.', 'Kurang memperhatikan etika forum diskusi maupun kejelasan lisan.'],
            ['Kolaborasi & Peran Tim', 'Aktif mengoordinasi tim, berbagi tugas adil, dan membantu rekan.', 'Menyelesaikan bagian tugas kelompok dengan tepat waktu.', 'Berkontribusi hanya ketika diarahkan ketua kelompok atau guru.', 'Tidak menunjukkan partisipasi aktif dalam pengerjaan tim.'],
            ['Respons Pertanyaan Kritis', 'Menjawab sanggahan dengan tenang, akurat, dan memperkaya wawasan.', 'Menjawab sebagian besar pertanyaan dengan alasan cukup tepat.', 'Menjawab singkat dan masih memerlukan bantuan rekan/guru.', 'Belum mampu menanggapi pertanyaan audiens secara relevan.'],
          ],
        },
      },
      {
        judulBagian: 'C. Prosedur Umpan Balik Formatif & Penyesuaian Strategi Mengajar',
        isi: [
          '1. Guru memberikan umpan balik verbal langsung saat berkeliling memantau diskusi kelompok apabila ditemukan miskonsepsi konsep atau kekeliruan langkah pengisian LKPD.',
          '2. Jika lebih dari separuh kelompok mengalami kendala pada indikator tertentu, guru menghentikan diskusi sejenak (mini-lecture 5 menit) untuk memberikan klarifikasi konsep secara klasikal.',
        ],
      },
    ],
    catatanPenutup: `Mekanisme Umpan Balik Cepat: Guru wajib menyampaikan apresiasi positif atas capaian siswa serta saran perbaikan konkret secara langsung di akhir sesi diskusi agar miskonsepsi dapat segera diluruskan.`,
  };

  const l5: ModulAttachment = {
    nomor: 5,
    judul: 'LAMPIRAN 5: INSTRUMEN ASESMEN SUMATIF LINGKUP MATERI & PEDOMAN PENSKORAN',
    subjudul: `Uji Kompetensi Ketercapaian Tujuan Pembelajaran — ${chapter}`,
    pengantar: `Asesmen sumatif lingkup materi dilaksanakan setelah seluruh rangkaian pertemuan pada bab "${cleanChapter}" selesai dipelajari. Instrumen ini dirancang untuk mengukur ketercapaian Tujuan Pembelajaran (TP) secara objektif, terstandar, dan berjenjang dari level kognitif penerapan (C3), analisis (C4), evaluasi (C5), hingga kreasi solusi (C6) berbasis stimulus kontekstual sebagai salah satu dasar pengolahan nilai capaian hasil belajar peserta didik.`,
    bagianUtama: [
      {
        judulBagian: 'A. Kisi-Kisi Singkat & Butir Soal Uji Kompetensi Lingkup Materi',
        isi: [
          `1. [Pilihan Ganda Literasi Kontekstual - Level C4] Bacalah dengan cermat paparan kasus mengenai implementasi "${cleanChapter}" dalam kehidupan modern pada naskah soal. Berdasarkan analisis data dan teori ${subjectMeta.name}, manakah pernyataan yang paling tepat menjelaskan hubungan sebab-akibat sekaligus dampak utamanya? (Opsi A, B, C, D, E tersedia lengkap pada paket Bank Soal).`,
          `2. [Pilihan Ganda Aplikasi Prosedural - Level C3] Dalam menyelesaikan persoalan praktis ${subjectMeta.name} terkait bab ini, tahapan prosedural manakah yang harus diprioritaskan pertama kali agar keputusan yang diambil memenuhi standar ketepatan keilmuan dan etika?`,
          `3. [Uraian Analisis - Level C4 | Skor Maks: 25] Uraikan secara sistematis tiga prinsip fundamental yang mendasari "${cleanChapter}", kemudian sertakan masing-masing satu contoh implementasi konkret yang dapat Anda temui di lingkungan sekolah atau dunia kerja!`,
          `4. [Uraian Evaluasi - Level C5 | Skor Maks: 25] Apabila ditemukan ketidaksesuaian atau penyimpangan dalam penerapan konsep materi ini di tengah masyarakat, rumuskan dua solusi strategis yang realistis berdasarkan kaidah ${subjectMeta.name} beserta alasan keunggulannya!`,
          `5. [Uraian Kreasi - Level C6 | Skor Maks: 30] Rancanglah sebuah skenario rencana aksi sederhana (memuat judul kegiatan, tujuan terukur, langkah pelaksanaan, pihak yang terlibat, dan indikator keberhasilan) untuk mengaktualisasikan kompetensi dari bab ini!`,
        ],
      },
      {
        judulBagian: 'B. Pedoman Penskoran, Rumus Penilaian & Kriteria Ketuntasan (KKTP)',
        isi: [
          'Penilaian dilakukan secara transparan dengan merujuk pada indikator jawaban sempurna dan formula konversi nilai berikut:',
        ],
        tabel: {
          header: ['Nomor & Bentuk Soal', 'Kriteria Jawaban Sempurna (Skor Penuh)', 'Bobot Maks', 'Formula Nilai & Kategori KKTP'],
          rows: [
            ['Soal 1 & 2 (Pilihan Ganda)', 'Memilih opsi kunci tepat disertai alasan konseptual yang benar.', '20 (2 × 10)', 'Skor Total = PG + Uraian 3 + 4 + 5 (Maks 100)'],
            ['Soal 3 (Uraian Analisis C4)', 'Menjelaskan 3 prinsip akurat lengkap dengan 3 contoh konkret relevan.', '25', 'Nilai Akhir = (Skor Perolehan / 100) × 100'],
            ['Soal 4 (Uraian Evaluasi C5)', 'Menyajikan 2 solusi logis, aplikatif, dan didukung argumen keilmuan kuat.', '25', 'Kriteria Ketuntasan (KKTP): Nilai ≥ 75'],
            ['Soal 5 (Uraian Kreasi C6)', 'Rancangan aksi sistematis memuat 5 komponen lengkap dan terukur.', '30', '≥ 75: Tuntas / Pengayaan · < 75: Remedial Terstruktur'],
          ],
        },
      },
      {
        judulBagian: 'C. Ketentuan Pelaksanaan Ujian, Pengolahan Rapor & Tindak Lanjut',
        isi: [
          '1. Durasi pengerjaan asesmen sumatif lingkup materi adalah 45 menit secara mandiri (jujur dan tanpa bekerja sama), dengan hasil yang dikoreksi maksimal 3 hari kerja setelah pelaksanaan agar peserta didik segera memperoleh konfirmasi ketuntasan.',
          '2. Nilai akhir sumatif lingkup materi digabungkan bersama nilai kinerja produk/proyek (Lampiran 6) serta asesmen tengah/akhir semester dalam menu Absensi & Rekap Nilai guna menyusun deskripsi capaian kompetensi rapor.',
        ],
      },
    ],
    catatanPenutup: `Integrasi Bank Soal: Paket asesmen lengkap (Kisi-kisi, Soal Literasi 5 Opsi A–E, 10 Benar/Salah, 10 Menjodohkan, dan 5 Esai beserta Kunci Jawaban) dapat langsung dicetak melalui menu "Kisi-Kisi & Soal".`,
  };

  const l6: ModulAttachment = {
    nomor: 6,
    judul: 'LAMPIRAN 6: RUBRIK PENILAIAN PRODUK / PROYEK DAN UNJUK KERJA',
    subjudul: `Matriks Penilaian Kinerja Otentik Peserta Didik — ${subjectMeta.name} Kelas ${gradeLevel}`,
    pengantar: `Penilaian produk/proyek dan unjuk kerja bertujuan mengevaluasi kompetensi peserta didik secara autentik dalam mentransfer penguasaan teori "${cleanChapter}" menjadi karya nyata, laporan investigasi, prototipe, atau paparan presentasi ilmiah. Penggunaan rubrik analitik berskala 1–4 ini menjamin objektivitas guru, memperjelas ekspektasi kualitas bagi peserta didik sejak awal tugas diberikan, serta mendukung umpan balik kinerja yang spesifik.`,
    bagianUtama: [
      {
        judulBagian: 'A. Ketentuan Pelaksanaan Proyek & Unjuk Kerja Peserta Didik',
        isi: [
          `1. Penugasan karya atau proyek dikerjakan secara kolaboratif (atau mandiri sesuai diferensiasi minat produk) dengan linimasa pengerjaan yang disepakati bersama di kelas.`,
          `2. Setiap kelompok wajib mendokumentasikan alur perencanaan, pembagian peran anggota, referensi sumber tepercaya yang dipakai, serta draf uji kelayakan sebelum penyajian akhir.`,
          `3. Pada sesi unjuk kerja, setiap anggota kelompok memperoleh porsi berbicara yang setara untuk memaparkan gagasan dan menanggapi pertanyaan kritis dari audiens.`,
        ],
      },
      {
        judulBagian: 'B. Matriks Rubrik Penilaian Produk, Proyek & Unjuk Kerja (Skala 1–4)',
        isi: [
          'Berikan skor pada setiap kriteria penilaian sesuai deskriptor capaian kinerja nyata peserta didik di bawah ini:',
        ],
        tabel: {
          header: ['Kriteria Penilaian', '1 (Perlu Bimbingan)', '2 (Cukup)', '3 (Baik)', '4 (Sangat Baik)'],
          rows: [
            [
              '1. Perencanaan & Desain Konsep',
              'Rancangan belum terarah, tidak memuat tujuan kerja dan pembagian peran.',
              'Rancangan sudah ada namun alur langkah kerja dan topik belum sinkron.',
              'Rancangan sistematis, tujuan jelas, serta selaras dengan materi bab.',
              'Rancangan sangat matang, inovatif, lengkap dengan linimasa dan sumber daya.',
            ],
            [
              '2. Ketepatan Konten Keilmuan',
              'Terdapat banyak miskonsepsi dan tidak merujuk pada fakta/teori benar.',
              'Sebagian konsep benar namun penjelasan masih dangkal dan minim bukti.',
              'Konsep akurat, runtut, dan didukung referensi keilmuan yang valid.',
              'Konsep sangat mendalam, kritis, analitis, dan mampu mengaitkan lintas konteks.',
            ],
            [
              '3. Kualitas Produk & Kreativitas',
              'Produk belum selesai atau tampilan kurang rapi sehingga sulit dipahami.',
              'Produk selesai memenuhi batas minimal namun kurang sentuhan orisinal.',
              'Produk rapi, menarik, fungsional, dan memenuhi seluruh spesifikasi tugas.',
              'Produk sangat rapi, estetis, orisinal, dan siap diterapkan secara nyata.',
            ],
            [
              '4. Kolaborasi & Tanggung Jawab',
              'Sebagian besar anggota pasif dan tidak menuntaskan bagian tugasnya.',
              'Kerja sama berjalan cukup baik namun koordinasi waktu masih lemah.',
              'Seluruh anggota aktif berpartisipasi dan menuntaskan tugas tepat waktu.',
              'Sinergi tim luar biasa solid, saling mendukung, dan menjaga kualitas bersama.',
            ],
            [
              '5. Presentasi & Unjuk Kerja',
              'Membaca teks secara kaku dan belum mampu menjawab pertanyaan audiens.',
              'Penyampaian cukup lancar namun penguasaan materi masih terbatas.',
              'Komunikatif, percaya diri, dan menjawab pertanyaan dengan argumen logis.',
              'Sangat persuasif, interaktif, menguasai forum, dan menginspirasi audiens.',
            ],
          ],
        },
      },
      {
        judulBagian: 'C. Formula Pengolahan Nilai, Konversi Predikat & Dokumentasi Portofolio',
        isi: [
          '1. Formula Nilai Akhir Kinerja = (Jumlah Skor Perolehan ÷ 20) × 100. Contoh: jika peserta didik memperoleh total skor 17 dari 5 kriteria, maka Nilai Akhir = (17 ÷ 20) × 100 = 85 (Kategori Baik).',
          '2. Konversi Kategori Ketuntasan: 90–100 (Sangat Baik / Mahir), 80–89 (Baik / Cakap), 75–79 (Cukup / Memenuhi KKTP), serta < 75 (Perlu Bimbingan dan revisi bagian produk yang masih lemah).',
          '3. Produk terbaik dapat dipublikasikan pada majalah dinding sekolah, repositori digital kelas, atau pameran karya pelajar sebagai apresiasi sekaligus pemantik motivasi belajar.',
        ],
      },
    ],
    catatanPenutup: `Prinsip Transparansi: Guru membagikan rubrik penilaian ini kepada peserta didik sebelum proyek dimulai agar mereka memahami standar mutu karya yang diharapkan.`,
  };

  const l7: ModulAttachment = {
    nomor: 7,
    judul: 'LAMPIRAN 7: PROGRAM PENGAYAAN DAN REMEDIAL',
    subjudul: `Layanan Tindak Lanjut Ketuntasan Belajar Kurikulum Merdeka — Kelas ${gradeLevel}`,
    pengantar: `Program pengayaan dan remedial merupakan wujud layanan pendidikan berkeadilan yang mengakomodasi perbedaan kecepatan belajar peserta didik. Setelah asesmen sumatif lingkup materi "${cleanChapter}" dianalisis, guru memberikan tantangan pengayaan bagi peserta didik yang melampaui kriteria ketuntasan minimal serta layanan remedial terstruktur bagi peserta didik yang masih membutuhkan pendampingan pada indikator tujuan pembelajaran tertentu.`,
    bagianUtama: [
      {
        judulBagian: 'A. Program Pengayaan (Peserta Didik Melampaui Ketuntasan / Nilai ≥ 85)',
        isi: [
          `1. Sasaran & Tujuan: Ditujukan kepada peserta didik yang telah menguasai seluruh Tujuan Pembelajaran bab "${cleanChapter}" lebih cepat agar potensi bernalar kritis dan kreativitas mereka berkembang optimal.`,
          `2. Bentuk Kegiatan Pengayaan Operasional:`,
          `a. Eksplorasi Studi Kasus Tingkat Lanjut (HOTS): Menganalisis isu kontemporer nasional maupun global yang berkaitan dengan ${subjectMeta.name} serta menyusun tinjauan solusinya.`,
          `b. Proyek Mini / Karya Tulis Ilmiah Populer: Menghasilkan artikel opini, infografis edukatif, atau video ringkas sebagai bahan belajar tambahan bagi komunitas sekolah.`,
          `c. Program Tutor Sebaya: Mendampingi rekan sejawat pada kelompok belajar di bawah supervisi guru guna melatih kepemimpinan, komunikasi, dan empati sosial.`,
        ],
      },
      {
        judulBagian: 'B. Program Remedial (Peserta Didik Belum Mencapai KKTP / Nilai < 75)',
        isi: [
          `1. Prinsip Dasar: Remedial bersifat diagnosis-korektif dan hanya memfokuskan pembelajaran ulang serta asesmen ulang pada indikator tujuan pembelajaran yang belum dikuasai siswa.`,
          `2. Strategi Layanan Berdasarkan Persentase Ketidaktuntasan Klasikal:`,
          `a. < 20% siswa belum tuntas: Pemberian bimbingan individual tatap muka singkat dan lembar latihan terarah sesuai letak kesalahan konsep.`,
          `b. 20%–50% siswa belum tuntas: Pembelajaran kelompok kecil (small group tutoring) menggunakan media visual, peraga, dan contoh langkah demi langkah yang lebih konkret.`,
          `c. > 50% siswa belum tuntas: Pembelajaran ulang secara klasikal (reteaching) dengan mengubah metode mengajar menjadi lebih interaktif sebelum dilakukan tes ulang.`,
        ],
        tabel: {
          header: ['No', 'Nama Peserta Didik', 'Indikator TP Belum Tuntas', 'Bentuk Layanan Remedial', 'Nilai Awal', 'Nilai Akhir', 'Keterangan'],
          rows: [
            ['1', '................ ....', '.................... ..........', 'Bimbingan / Tugas / Tes Ulang', '........', '........', 'Tuntas / Lanjut'],
            ['2', '................ ....', '.................... ..........', 'Bimbingan / Tugas / Tes Ulang', '........', '........', 'Tuntas / Lanjut'],
            ['3', '................ ....', '.................... ..........', 'Bimbingan / Tugas / Tes Ulang', '........', '........', 'Tuntas / Lanjut'],
            ['4', '................ ....', '.................... ..........', 'Bimbingan / Tugas / Tes Ulang', '........', '........', 'Tuntas / Lanjut'],
            ['5', '................ ....', '.................... ..........', 'Bimbingan / Tugas / Tes Ulang', '........', '........', 'Tuntas / Lanjut'],
            ['6', '................ ....', '.................... ..........', 'Bimbingan / Tugas / Tes Ulang', '........', '........', 'Tuntas / Lanjut'],
          ],
        },
      },
      {
        judulBagian: 'C. Ketentuan Pengolahan Nilai Remedial & Jadwal Pelaksanaan',
        isi: [
          'Pelaksanaan program pengayaan dan remedial dijadwalkan maksimal satu minggu setelah hasil asesmen sumatif diumumkan, dengan batas nilai ketuntasan remedial mengacu pada KKTP sekolah (75) sehingga seluruh siswa berkesempatan menuntaskan capaian belajar sebelum beralih ke bab berikutnya.',
        ],
      },
    ],
    catatanPenutup: `Dokumentasi Ketuntasan: Nilai hasil remedial diolah secara proporsional sesuai kebijakan penilaian sekolah (menggunakan batas KKTP ≥ 75 atau rata-rata terbimbing) dan dilaporkan pada buku rekap nilai guru.`,
  };

  const l8: ModulAttachment = {
    nomor: 8,
    judul: 'LAMPIRAN 8: LEMBAR REFLEKSI GURU DAN PESERTA DIDIK',
    subjudul: `Evaluasi Kualitas Proses Pembelajaran dan Rencana Perbaikan Berkelanjutan`,
    pengantar: `Refleksi pembelajaran merupakan bagian tak terpisahkan dari siklus peningkatan mutu pendidikan secara berkelanjutan (continuous improvement). Melalui instrumen refleksi ini, peserta didik dilatih mengembangkan kesadaran metakognitif atas kemajuan serta hambatan belajarnya, sedangkan guru memperoleh umpan balik autentik untuk menyempurnakan strategi pedagogis, pengelolaan waktu, efektivitas media, dan layanan diferensiasi pada pertemuan berikutnya.`,
    bagianUtama: [
      {
        judulBagian: 'A. Lembar Refleksi Peserta Didik (Diisi Mandiri pada Akhir Pembelajaran Bab)',
        isi: [
          'Petunjuk: Jawablah setiap pertanyaan di bawah ini secara jujur, objektif, dan ringkas sesuai pengalaman belajarmu selama mengikuti bab ini:',
        ],
        tabel: {
          header: ['No', 'Pertanyaan Refleksi Peserta Didik', 'Jawaban, Kesan, & Komitmen Siswa'],
          rows: [
            ['1', `Pengetahuan atau keterampilan baru apakah yang paling bermakna bagi kamu dari materi ${cleanChapter}?`, '.................... .................... ....................'],
            ['2', `Kegiatan atau media belajar (${mediaList[0] || 'media kelas'}) manakah yang paling membantumu memahami konsep sulit?`, '.................... .................... ....................'],
            ['3', 'Bagian materi atau langkah pembelajaran mana yang masih membingungkan dan perlu dijelaskan ulang oleh guru?', '.................... .................... ....................'],
            ['4', 'Bagaimana pengalaman kerja samamu di dalam kelompok diskusi serta kontribusi nyata yang sudah kamu berikan?', '.................... .................... ....................'],
            ['5', 'Komitmen tindakan positif apa yang akan kamu terapkan di sekolah atau rumah setelah mempelajari bab ini?', '.................... .................... ....................'],
          ],
        },
      },
      {
        judulBagian: 'B. Lembar Refleksi Guru Pengajar & Rencana Tindak Lanjut Supervisi',
        isi: [
          'Diisi oleh guru setelah seluruh pertemuan selesai dilaksanakan sebagai bahan evaluasi diri dan portofolio supervisi akademik sekolah:',
        ],
        tabel: {
          header: ['No', 'Aspek Evaluasi Kualitas Pembelajaran', 'Hasil Pengamatan Guru & Rencana Perbaikan'],
          rows: [
            ['1', 'Kesesuaian pelaksanaan skenario langkah pembelajaran dengan alokasi waktu yang direncanakan.', 'Sesuai / Perlu Penyesuaian: .................... ..........'],
            ['2', `Efektivitas media (${mediaList.slice(0, 2).join(', ')}) dalam memantik keaktifan siswa.`, 'Sangat Efektif / Cukup / Perlu Variasi: ....................'],
            ['3', 'Persentase peserta didik yang aktif bertanya, berkolaborasi, dan mencapai batas ketuntasan (KKTP).', '......... % tuntas sesuai KKTP; ......... % ikut remedial.'],
            ['4', 'Keberhasilan layanan pembelajaran berdiferensiasi bagi kelompok mahir maupun perlu bimbingan.', '.................... .................... ....................'],
            ['5', 'Inovasi metode, media, atau instrumen asesmen yang akan diperbaiki pada bab/pertemuan berikutnya.', '.................... .................... ....................'],
          ],
        },
      },
      {
        judulBagian: 'C. Komitmen Tindak Lanjut & Penjaminan Mutu Pembelajaran',
        isi: [
          'Hasil refleksi dua arah guru dan peserta didik dianalisis bersama untuk menyusun perbaikan desain modul ajar pada bab selanjutnya, mencakup penyesuaian alokasi waktu diskusi, variasi stimulus kontekstual, serta pendampingan individu bagi siswa yang masih membutuhkan penguatan literasi dan numerasi.',
        ],
      },
    ],
    catatanPenutup: `Pengesahan Portofolio: Lembar refleksi ini disimpan sebagai lampiran resmi perangkat ajar guru dan menjadi bahan dialog konstruktif bersama Kepala Sekolah / Koordinator Kurikulum.`,
  };

  return [l1, l2, l3, l4, l5, l6, l7, l8];
}

export function buildExampleModulAjar(params: {
  subjectName: string;
  gradeLevel: GradeLevel;
  chapter?: string;
  meetingsCount?: 1 | 2 | 3;
  academicYear?: string;
  semester?: SemesterType;
  schoolName?: string;
  schoolCity?: string;
  principalName?: string;
  principalNip?: string;
  teacherName?: string;
  teacherNip?: string;
  mediaList?: string[];
}): ModulAjarContent {
  const subjectMeta = getSubjectMeta(params.subjectName);
  const grade = params.gradeLevel;
  const phase = getPhaseFromGrade(grade);
  const chapter = params.chapter || subjectMeta.chapters[grade][0];
  const meetingsCount = params.meetingsCount || 2;
  const jpPerMeeting = subjectMeta.jpPerWeek[grade];
  const totalJp = jpPerMeeting * meetingsCount;
  const mediaList =
    params.mediaList && params.mediaList.length > 0
      ? params.mediaList
      : subjectMeta.recommendedMedia;
  const cleanChapter = chapter.replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '');
  const cpInfo = subjectMeta.cpByPhase[phase];

  const kegiatanPembelajaran = Array.from({ length: meetingsCount }, (_, idx) => {
    const pNum = idx + 1;
    const tahapFocus =
      pNum === 1
        ? `Eksplorasi Konsep Dasar dan Orientasi Masalah: ${cleanChapter}`
        : pNum === 2
        ? `Pendalaman Analisis, Kolaborasi LKPD, dan Aplikasi Kontekstual: ${cleanChapter}`
        : `Finalisasi Karya/Proyek, Presentasi Kelas, dan Evaluasi Sumatif: ${cleanChapter}`;
    return {
      pertemuanKe: pNum,
      topikPertemuan: tahapFocus,
      alokasiWaktu: `${jpPerMeeting} JP (${jpPerMeeting * 45} Menit)`,
      pendahuluan: [
        `Guru membuka pembelajaran dengan salam, doa bersama sesuai keyakinan masing-masing, memeriksa kehadiran dan kebersihan kelas, serta memastikan kesiapan fisik maupun psikologis peserta didik (10 Menit).`,
        `Guru melakukan apersepsi dengan mengaitkan pengalaman belajar sebelumnya menuju topik pertemuan ke-${pNum} yakni ${tahapFocus}, disertai penyampaian pertanyaan pemantik serta pemetaan diagnostik singkat.`,
        `Guru menyampaikan tujuan pembelajaran spesifik, pemahaman bermakna bagi kesiapan karier pelajar SMA/SMK, serta alur penilaian formatif yang akan berlangsung selama sesi kelas.`,
      ],
      kegiatanInti: [
        `Stimulasi & Orientasi Kontekstual: Peserta didik mengamati secara saksama fenomena atau studi kasus aktual melalui ${mediaList[idx % mediaList.length]} yang disajikan guru, lalu mencatat permasalahan inti yang perlu dikaji.`,
        `Pengorganisasian Kelompok & Diferensiasi: Peserta didik bergabung dalam kelompok heterogen beranggotakan 4–5 orang sesuai pemetaan kesiapan belajar, menerima LKPD (Lampiran 1) serta Bahan Bacaan (Lampiran 2), dan membagi peran tugas tim.`,
        `Penyelidikan Kritis & Pengolahan Data: Secara kolaboratif, peserta didik menelusuri referensi ilmiah/teks utama, berdiskusi menguji validitas argumen keilmuan ${subjectMeta.name}, dan menuangkan hasil analisis ke dalam matriks LKPD dengan pendampingan diferensiasi dari guru.`,
        `Presentasi, Tanya Jawab & Penguatan Konsep: Perwakilan kelompok memaparkan hasil telaah di hadapan forum kelas, kelompok lain memberikan tanggapan kritis secara santun, dan guru meluruskan miskonsepsi serta merangkum konsep secara utuh.`,
      ],
      penutup: [
        `Guru membimbing peserta didik menyusun simpulan kolektif mengenai poin-poin esensial ${tahapFocus} dan mengaitkannya kembali dengan nilai Profil Pelajar Pancasila.`,
        `Peserta didik mengisi lembar refleksi singkat pengalaman belajar (Lampiran 8) serta menerima umpan balik formatif langsung dari guru atas keaktifan diskusi dan ketepatan tugas.`,
        `Guru menginformasikan agenda pengayaan/remedial atau persiapan pertemuan berikutnya, kemudian menutup pembelajaran dengan doa penutup dan salam.`,
      ],
    };
  });

  return {
    informasiUmum: {
      namaPenyusun: params.teacherName || 'Yahya, S.Pd.I',
      nipPenyusun: params.teacherNip || '198605122014021002',
      institusi: params.schoolName || 'SMA / SMK Negeri Nusantara',
      kota: params.schoolCity || 'Jakarta',
      tahunPelajaran: params.academicYear || '2025/2026',
      jenjang: 'SMA / SMK',
      kelas: grade,
      fase: phase,
      semester: params.semester || 'Ganjil',
      mataPelajaran: subjectMeta.name,
      babMateri: chapter,
      jumlahPertemuan: meetingsCount,
      alokasiWaktu: `${meetingsCount} × Pertemuan (${totalJp} JP @ 45 Menit)`,
      kompetensiAwal: `Peserta didik telah menguasai pengetahuan prasyarat dasar pada mata pelajaran ${subjectMeta.name} dari jenjang atau bab sebelumnya, memiliki keterampilan literasi membaca sumber ilmiah maupun digital secara selektif, serta terbiasa bekerja sama secara santun dalam diskusi kelompok kecil.`,
      profilPelajarPancasila: [
        'Beriman, Bertakwa kepada Tuhan YME, dan Berakhlak Mulia',
        'Bernalar Kritis',
        'Gotong Royong',
        'Kreatif dan Mandiri',
      ],
      saranaPrasarana: [
        'Ruang kelas kondusif, papan tulis, LCD Proyektor / Smart TV, tata suara kelas, dan jaringan internet sekolah yang stabil',
        'Buku Paket Kurikulum Merdeka Kemendikbudristek, Bahan Bacaan Guru & Siswa (Lampiran 2), LKPD cetak/digital (Lampiran 1), serta gawai/laptop siswa',
      ],
      mediaPembelajaran: mediaList,
      targetPesertaDidik: `Peserta didik reguler/tipikal Kelas ${grade} (Fase ${phase}) SMA/SMK dengan penerapan pembelajaran berdiferensiasi (diferensiasi konten, proses, dan produk) untuk melayani peserta didik berkecepatan tinggi, reguler, maupun yang memerlukan bimbingan khusus.`,
      modelPembelajaran: subjectMeta.modelPembelajaranDefault,
    },
    kompetensiInti: {
      capaianPembelajaran: `${cpInfo.cpUtama} Melalui materi ${cleanChapter}, peserta didik mengintegrasikan elemen ${cpInfo.elemen.map((e) => e.namaElemen).join(', ')} secara utuh dan kontekstual.`,
      tujuanPembelajaran: [
        `Peserta didik mampu memahami, mengidentifikasi, dan menjelaskan konsep inti beserta prinsip keilmuan pada materi ${cleanChapter} secara tepat dan sistematis.`,
        `Peserta didik mampu menganalisis permasalahan kontekstual di lingkungan sekolah maupun dunia kerja yang berkaitan dengan ${cleanChapter} melalui diskusi kelompok berbasis data valid.`,
        `Peserta didik mampu mengevaluasi alternatif penyelesaian masalah serta menyajikan karya, laporan, atau simpulan argumentatif mengenai ${cleanChapter} secara lisan dan tertulis dengan penuh tanggung jawab.`,
        `Peserta didik mampu menginternalisasikan nilai-nilai Profil Pelajar Pancasila dalam sikap kolaboratif, etika komunikasi, dan perilaku sehari-hari yang selaras dengan materi.`,
      ],
      alurTujuanPembelajaran: [
        `Tahap 1 (Pemahaman Dasar): Mengidentifikasi fenomena nyata, istilah kunci, dan konsep fundamental pada ${cleanChapter}.`,
        `Tahap 2 (Analisis Masalah): Menelaah hubungan sebab-akibat, memverifikasi fakta-data, dan menguji argumen keilmuan pada ${cleanChapter} melalui pengerjaan LKPD.`,
        `Tahap 3 (Kreasi & Presentasi): Merumuskan solusi aplikatif atau rancangan produk kontekstual serta mempresentasikannya secara persuasif di forum kelas.`,
        `Tahap 4 (Evaluasi & Refleksi): Menilai ketuntasan penguasaan materi melalui asesmen sumatif dan melakukan refleksi perbaikan belajar berkelanjutan.`,
      ],
      pemahamanBermakna: `Penguasaan mendalam terhadap ${cleanChapter} bukan sekadar pemenuhan tuntutan akademik di kelas, melainkan bekal penting bagi peserta didik SMA/SMK untuk membangun pola pikir analitis, ketajaman literasi dalam menyaring informasi, tanggung jawab etika sosial, serta kesiapan memecahkan tantangan nyata di masyarakat, perguruan tinggi, maupun dunia kerja secara mandiri dan kolaboratif.`,
      pertanyaanPemantik: [
        `Mengapa pemahaman dan penguasaan materi mengenai ${cleanChapter} sangat relevan dengan realitas kehidupan pelajar SMA/SMK serta tantangan dunia kerja saat ini?`,
        `Dampak nyata apa yang berpotensi muncul di lingkungan sosial maupun profesional apabila prinsip-prinsip penting dalam ${cleanChapter} diabaikan atau keliru diterapkan?`,
        `Langkah konkret apa yang dapat Anda rancang dan praktikkan mulai hari ini sebagai bukti penguasaan kompetensi dari pembelajaran bab ini?`,
      ],
      persiapanPembelajaran: [
        'Guru menyiapkan perangkat ajar lengkap (Modul Inti, LKPD Lampiran 1, dan Bahan Bacaan Lampiran 2) dalam format cetak maupun tautan digital kelas.',
        `Guru memastikan seluruh media ajar pilihan (${mediaList.slice(0, 2).join(', ')}) serta perangkat proyektor/internet siap beroperasi sebelum bel masuk berbunyi.`,
        'Guru menyiapkan instrumen asesmen diagnostik awal (Lampiran 3) dan lembar observasi formatif (Lampiran 4) untuk memetakan kebutuhan diferensiasi siswa.',
        'Guru menata ruang belajar kondusif yang memudahkan perpindahan dari format klasikal ke formasi diskusi kelompok kecil.',
      ],
      kegiatanPembelajaran,
      asesmenRingkas: {
        diagnostik: 'Dilaksanakan di awal bab secara non-kognitif (gaya belajar, minat, kesiapan mental) dan kognitif (pemahaman prasyarat) untuk memetakan kelompok diferensiasi belajar (Lampiran 3).',
        formatif: 'Dilaksanakan sepanjang proses pertemuan melalui observasi dimensi Profil Pelajar Pancasila, rubrik keaktifan diskusi/presentasi, serta pemeriksaan bertahap LKPD kelompok (Lampiran 4).',
        sumatif: 'Dilaksanakan di akhir lingkup materi berupa uji kompetensi tertulis HOTS (PG Literasi dan Uraian C4–C6) serta rubrik penilaian produk/proyek dan unjuk kerja siswa (Lampiran 5 & 6).',
      },
      pengayaanRemedialRingkas:
        'Peserta didik dengan capaian ≥ 85 mengikuti program pengayaan berupa eksplorasi studi kasus HOTS, penyusunan karya ilmiah populer, dan peran tutor sebaya; sedangkan peserta didik dengan capaian < 75 memperoleh layanan remedial terarah sesuai persentase ketidaktuntasan (bimbingan individu, kelompok kecil, atau pembelajaran ulang) hingga tuntas (Lampiran 7).',
      refleksiSingkat:
        'Guru dan peserta didik melaksanakan refleksi dua arah pada akhir bab untuk mengevaluasi ketercapaian tujuan pembelajaran, efektivitas media, pengelolaan waktu, kendala siswa, serta merumuskan rencana perbaikan berkelanjutan pada bab berikutnya (Lampiran 8).',
      glosarium: subjectMeta.glossarySeed,
      daftarPustaka: [
        ...subjectMeta.bibliographySeed,
        'Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. 2024. Panduan Pembelajaran dan Asesmen Pendidikan Anak Usia Dini, Pendidikan Dasar, dan Menengah (Edisi Revisi). Jakarta: BSKAP Kemendikbudristek.',
        'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Republik Indonesia tentang Standar Proses dan Standar Penilaian Pendidikan pada Kurikulum Merdeka.',
      ],
      panduanSumberRujukan: `Peserta didik dianjurkan menelusuri buku teks utama serta sumber bacaan digital terkait "${cleanChapter}" secara bertanggung jawab dengan selalu mencantumkan sitasi apabila mengutip data atau pendapat ahli ke dalam laporan kelompok maupun tugas proyek.`,
    },
    lampiran: buildFull9Attachments({
      subjectMeta,
      gradeLevel: grade,
      chapter,
      meetingsCount,
      teacherName: params.teacherName || 'Yahya, S.Pd.I',
      schoolName: params.schoolName || 'SMA / SMK Negeri Nusantara',
      mediaList,
    }),
  };
}

export function buildDefaultKaldikEvents(academicYear = '2025/2026'): KaldikEvent[] {
  const startYear = parseInt(academicYear.split('/')[0], 10) || 2025;
  const endYear = startYear + 1;
  return [
    {
      id: 'kal_1',
      academicYear,
      semester: 'Ganjil',
      monthIndex: 7,
      yearNum: startYear,
      title: 'MPLS & Awal Tahun Pelajaran Baru',
      category: 'kegiatan_sekolah',
      startDate: `${startYear}-07-14`,
      endDate: `${startYear}-07-18`,
      nonEffectiveWeeks: 1,
    },
    {
      id: 'kal_2',
      academicYear,
      semester: 'Ganjil',
      monthIndex: 8,
      yearNum: startYear,
      title: 'Peringatan HUT Kemerdekaan RI & Kegiatan Kokurikuler',
      category: 'libur_nasional',
      startDate: `${startYear}-08-17`,
      endDate: `${startYear}-08-18`,
      nonEffectiveWeeks: 0,
    },
    {
      id: 'kal_3',
      academicYear,
      semester: 'Ganjil',
      monthIndex: 9,
      yearNum: startYear,
      title: 'Sumatif Tengah Semester (STS) Ganjil & ANBK',
      category: 'ujian',
      startDate: `${startYear}-09-22`,
      endDate: `${startYear}-09-27`,
      nonEffectiveWeeks: 1,
    },
    {
      id: 'kal_4',
      academicYear,
      semester: 'Ganjil',
      monthIndex: 10,
      yearNum: startYear,
      title: 'Pekan Proyek Penguatan Profil Pelajar Pancasila (P5)',
      category: 'kegiatan_sekolah',
      startDate: `${startYear}-10-20`,
      endDate: `${startYear}-10-25`,
      nonEffectiveWeeks: 1,
    },
    {
      id: 'kal_5',
      academicYear,
      semester: 'Ganjil',
      monthIndex: 12,
      yearNum: startYear,
      title: 'Sumatif Akhir Semester (SAS) Ganjil & Pengolahan Rapor',
      category: 'ujian',
      startDate: `${startYear}-12-01`,
      endDate: `${startYear}-12-12`,
      nonEffectiveWeeks: 2,
    },
    {
      id: 'kal_6',
      academicYear,
      semester: 'Ganjil',
      monthIndex: 12,
      yearNum: startYear,
      title: 'Libur Akhir Semester Ganjil & Hari Natal',
      category: 'libur_semester',
      startDate: `${startYear}-12-22`,
      endDate: `${startYear}-12-31`,
      nonEffectiveWeeks: 2,
    },
    {
      id: 'kal_7',
      academicYear,
      semester: 'Genap',
      monthIndex: 1,
      yearNum: endYear,
      title: 'Hari Pertama Masuk Semester Genap & Tahun Baru',
      category: 'efektif',
      startDate: `${endYear}-01-05`,
      endDate: `${endYear}-01-05`,
      nonEffectiveWeeks: 0,
    },
    {
      id: 'kal_8',
      academicYear,
      semester: 'Genap',
      monthIndex: 3,
      yearNum: endYear,
      title: 'Sumatif Tengah Semester (STS) Genap & Libur Awal Ramadan/Idulfitri',
      category: 'ujian',
      startDate: `${endYear}-03-16`,
      endDate: `${endYear}-03-28`,
      nonEffectiveWeeks: 2,
    },
    {
      id: 'kal_9',
      academicYear,
      semester: 'Genap',
      monthIndex: 4,
      yearNum: endYear,
      title: 'Ujian Sekolah / UKK Kelas XII & Libur Hari Raya',
      category: 'ujian',
      startDate: `${endYear}-04-13`,
      endDate: `${endYear}-04-18`,
      nonEffectiveWeeks: 1,
    },
    {
      id: 'kal_10',
      academicYear,
      semester: 'Genap',
      monthIndex: 6,
      yearNum: endYear,
      title: 'Sumatif Akhir Tahun (SAT), Pembagian Rapor & Libur Kenaikan Kelas',
      category: 'libur_semester',
      startDate: `${endYear}-06-08`,
      endDate: `${endYear}-06-30`,
      nonEffectiveWeeks: 3,
    },
  ];
}

export function buildCpAtpRecordFromCatalog(
  subjectName: string,
  gradeLevel: GradeLevel,
  updatedBy = 'Sinkronisasi Katalog BSKAP Kurikulum Merdeka'
): CpAtpRecord {
  const subj = getSubjectMeta(subjectName);
  const phase = getPhaseFromGrade(gradeLevel);
  const cpData = subj.cpByPhase[phase];
  const chapters = subj.chapters[gradeLevel];
  const jpPerWeek = subj.jpPerWeek[gradeLevel];
  const atpItems: AtpItem[] = chapters.map((ch, idx) => {
    const sem: SemesterType = idx < Math.ceil(chapters.length / 2) ? 'Ganjil' : 'Genap';
    const elemenName = cpData.elemen[idx % cpData.elemen.length]?.namaElemen || 'Pemahaman Konsep';
    return {
      kode: `${subj.shortCode}.${gradeLevel}.${idx + 1}`,
      elemen: elemenName,
      tujuanPembelajaran: `Peserta didik mampu menganalisis, mengimplementasikan, dan mengevaluasi konsep serta aplikasi nyata pada ${ch.replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '')} secara kritis, sistematis, dan kolaboratif.`,
      materiPokok: ch,
      jp: jpPerWeek * 3,
      semester: sem,
      profilPancasila: 'Bernalar Kritis, Mandiri, Gotong Royong, Kreatif',
    };
  });

  return {
    id: `cpatp_${subj.shortCode}_${gradeLevel}`,
    subject: subj.name,
    phase,
    gradeLevel,
    bskapVersion: 'BSKAP No. 032/H/KR/2024 (Sinkronisasi Katalog Terkini)',
    cpUtama: cpData.cpUtama,
    elemenList: cpData.elemen,
    atpItems,
    updatedBy: updatedBy.slice(0, 150),
    updatedAt: new Date().toISOString(),
  };
}

export function buildKktpCriteriaFromCatalog(
  subjectName: string,
  gradeLevel: GradeLevel,
  batasTuntas = 75
): KktpCriterion[] {
  const meta = getSubjectMeta(subjectName);
  const cleanBatas = Math.max(40, Math.min(100, Math.round(batasTuntas || 75)));
  const chapters = meta.chapters[gradeLevel];
  return chapters.slice(0, 5).map((ch, i) => {
    const cleanCh = ch.replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '');
    return {
      kodeTp: `${meta.shortCode}.${gradeLevel}.${i + 1}`,
      tujuanPembelajaran: `Memahami, menganalisis, dan menyajikan penerapan konsep utama pada ${cleanCh}`,
      perluBimbingan: `0–${cleanBatas - 16} (Belum menguasai konsep esensial dan memerlukan bimbingan terstruktur)`,
      cukup: `${cleanBatas - 15}–${cleanBatas - 1} (Memahami konsep dasar namun ketepatan analisis masih perlu penguatan)`,
      baik: `${cleanBatas}–88 (Menguasai konsep secara mandiri dan mampu menyelesaikan studi kasus kontekstual)`,
      sangatBaik: `89–100 (Mampu mengevaluasi secara kritis HOTS dan mempresentasikan solusi inovatif)`,
      intervalKetuntasan: `≥ ${cleanBatas} (Tuntas)`,
    };
  });
}

export function buildExamPackageFromCatalog(params: {
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: SemesterType;
  examType: 'harian' | 'sumatif';
  chapter: string;
  literacyPassagesCount: number;
  ownerId: string;
}): ExamPackageRecord {
  const meta = getSubjectMeta(params.subject);
  const passagesCount = Math.max(1, Math.min(4, Number(params.literacyPassagesCount) || 2));
  const cleanChapter = params.chapter.replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '');
  const terms = meta.glossarySeed.length > 0
    ? meta.glossarySeed
    : [
        { istilah: 'Konsep Esensial', definisi: `Prinsip utama yang mendasari kajian ${cleanChapter}` },
        { istilah: 'Analisis Kontekstual', definisi: `Penelaahan penerapan materi ${params.subject} pada persoalan nyata` },
      ];
  const term = (idx: number) => terms[idx % terms.length];
  const now = new Date().toISOString();
  const phase = getPhaseFromGrade(params.gradeLevel);

  const kisiKisi: KisiKisiRow[] = [
    {
      no: 1,
      tujuanPembelajaran: `Mengidentifikasi gagasan pokok, konsep ${term(0).istilah}, dan konteks bacaan pada ${cleanChapter}.`,
      materi: cleanChapter,
      indikatorSoal: 'Disajikan teks stimulus literasi aktual, peserta didik menentukan analisis yang paling tepat.',
      levelKognitif: 'L1 (C1-C2)',
      bentukSoal: 'Pilihan Ganda Literasi',
      nomorSoal: `1–${passagesCount * 3}`,
    },
    {
      no: 2,
      tujuanPembelajaran: `Menerapkan prinsip ${term(1).istilah} dalam penyelesaian masalah ${params.subject}.`,
      materi: `${cleanChapter} (Aplikasi Kontekstual)`,
      indikatorSoal: 'Disajikan teks bacaan kasus, peserta didik menyimpulkan penerapan konsep dengan tepat.',
      levelKognitif: 'L2 (C3)',
      bentukSoal: 'Pilihan Ganda Literasi',
      nomorSoal: `1–${passagesCount * 3}`,
    },
    {
      no: 3,
      tujuanPembelajaran: `Mengevaluasi kebenaran pernyataan terkait kaidah ${cleanChapter}.`,
      materi: `Prinsip & Kaidah ${cleanChapter}`,
      indikatorSoal: 'Disajikan pernyataan evaluatif, peserta didik menilai ketepatan konsep (Benar/Salah).',
      levelKognitif: 'L2 (C3)',
      bentukSoal: 'Benar / Salah',
      nomorSoal: '1–10',
    },
    {
      no: 4,
      tujuanPembelajaran: `Menghubungkan istilah kunci dan konsep pada materi ${params.subject} Kelas ${params.gradeLevel}.`,
      materi: `Glosarium & Hubungan Konsep ${cleanChapter}`,
      indikatorSoal: 'Disajikan daftar premis dan definisi/konsep, peserta didik menjodohkan pasangan yang sesuai.',
      levelKognitif: 'L1 (C1-C2)',
      bentukSoal: 'Menjodohkan',
      nomorSoal: '1–10',
    },
    {
      no: 5,
      tujuanPembelajaran: `Menganalisis dan merumuskan solusi berbasis bukti pada ${cleanChapter}.`,
      materi: `Pemecahan Masalah HOTS ${cleanChapter}`,
      indikatorSoal: 'Disajikan studi kasus kontekstual, peserta didik menguraikan argumentasi dan solusi terstruktur.',
      levelKognitif: 'L3 (C4-C6)',
      bentukSoal: 'Esai / Uraian',
      nomorSoal: '1–3',
    },
    {
      no: 6,
      tujuanPembelajaran: `Merefleksikan keterkaitan ${cleanChapter} dengan karakter Profil Pelajar Pancasila.`,
      materi: `Evaluasi & Refleksi ${cleanChapter}`,
      indikatorSoal: 'Peserta didik merancang langkah tindak lanjut atau proyek mini yang relevan.',
      levelKognitif: 'L3 (C4-C6)',
      bentukSoal: 'Esai / Uraian',
      nomorSoal: '4–5',
    },
  ];

  let mcqCounter = 1;
  const literacyPassages: LiteracyPassageGroup[] = Array.from({ length: passagesCount }, (_, pIdx) => {
    const tA = term(pIdx * 2);
    const tB = term(pIdx * 2 + 1);
    const topicLabel = pIdx === 0 ? `Konteks Aktual ${cleanChapter}` : `Studi Kasus Terapan ${cleanChapter} (Bagian ${pIdx + 1})`;
    const teksBacaan =
      `Dalam pembelajaran ${params.subject} Kelas ${params.gradeLevel} (Fase ${phase}), pemahaman terhadap ${cleanChapter} tidak cukup berhenti pada hafalan definisi, melainkan menuntut kemampuan menelaah fenomena nyata secara kritis. Di lingkungan sekolah dan masyarakat Indonesia saat ini, penerapan ${tA.istilah} menjadi salah satu kunci penting dalam memahami persoalan secara objektif. ${tA.istilah} merujuk pada ${tA.definisi.toLowerCase()}.\n\n` +
      `Selain itu, peserta didik juga perlu mengaitkan temuan di lapangan dengan aspek ${tB.istilah}, yaitu ${tB.definisi.toLowerCase()}. Melalui pendekatan ${meta.modelPembelajaranDefault} serta pemanfaatan media ${meta.recommendedMedia[0] || 'referensi terpercaya'}, siswa dilatih mengumpulkan data yang sahih, membedakan fakta dengan opini, serta menyusun simpulan yang bertanggung jawab.\n\n` +
      `Oleh karena itu, penguasaan ${cleanChapter} pada Semester ${params.semester} Tahun Pelajaran ${params.academicYear} diharapkan membentuk peserta didik yang bernalar kritis, mampu berkolaborasi secara sehat, serta terampil menerapkan konsep keilmuan ${params.subject} untuk menyelesaikan tantangan kehidupan sehari-hari.`;

    const soal = [
      {
        nomor: mcqCounter++,
        pertanyaan: `Berdasarkan teks bacaan "${topicLabel}", fokus utama penguasaan materi ${cleanChapter} dalam pembelajaran ${params.subject} adalah...`,
        opsi: {
          A: 'Kemampuan menelaah fenomena nyata secara kritis dengan memadukan konsep dan bukti',
          B: 'Menghafal seluruh definisi istilah tanpa mengaitkannya dengan konteks lapangan',
          C: 'Mengabaikan verifikasi data demi mempercepat penarikan kesimpulan pribadi',
          D: 'Membatasi diskusi kelompok agar setiap siswa bekerja tanpa kolaborasi',
          E: 'Menggunakan satu sumber informasi tunggal tanpa membandingkan validitasnya',
        },
        kunci: 'A' as const,
        pembahasan: 'Teks menegaskan bahwa penguasaan materi tidak cukup berhenti pada hafalan, melainkan menuntut penelaahan fenomena nyata secara kritis berbasis bukti.',
      },
      {
        nomor: mcqCounter++,
        pertanyaan: `Merujuk pada bacaan di atas, peran utama dari konsep "${tA.istilah}" dalam mempelajari ${cleanChapter} berkaitan erat dengan...`,
        opsi: {
          A: 'Pengurangan jam belajar tatap muka di kelas secara sepihak',
          B: tA.definisi,
          C: 'Penggantian seluruh aktivitas praktikum dengan catatan hafalan semata',
          D: 'Penolakan terhadap metode kolaborasi lintas kelompok di sekolah',
          E: 'Penyeragaman jawaban tanpa mempertimbangkan alasan logis peserta didik',
        },
        kunci: 'B' as const,
        pembahasan: `Dalam bacaan dijelaskan secara eksplisit bahwa ${tA.istilah} merujuk pada ${tA.definisi.toLowerCase()}.`,
      },
      {
        nomor: mcqCounter++,
        pertanyaan: `Langkah strategis yang paling tepat dilakukan peserta didik setelah memahami hubungan antara ${tA.istilah} dan ${tB.istilah} adalah...`,
        opsi: {
          A: 'Menyimpan hasil pengamatan tanpa menguji kesesuaiannya dengan teori',
          B: 'Mengandalkan asumsi pribadi ketika berhadapan dengan data yang berbeda',
          C: 'Mengumpulkan data sahih, memilah fakta dari opini, dan menyusun solusi bertanggung jawab',
          D: 'Menghindari evaluasi teman sejawat agar kesimpulan tidak dikritik',
          E: 'Menunda penerapan konsep hingga akhir jenjang pendidikan menengah',
        },
        kunci: 'C' as const,
        pembahasan: 'Bacaan menekankan pentingnya pengumpulan data sahih, pemilahan fakta-opini, serta penyusunan simpulan/solusi yang bertanggung jawab.',
      },
    ];

    return {
      judulTeks: topicLabel,
      sumber: `Adaptasi Modul Literasi ${params.subject} Kelas ${params.gradeLevel} — Kurikulum Merdeka`,
      teksBacaan,
      soal,
    };
  });

  const trueFalseItems: TrueFalseItem[] = [
    {
      nomor: 1,
      pernyataan: `Pemahaman ${cleanChapter} pada mata pelajaran ${params.subject} Kelas ${params.gradeLevel} menuntut keterkaitan antara konsep teoritis dan konteks nyata.`,
      kunci: 'Benar',
      alasan: 'Pembelajaran Kurikulum Merdeka menekankan pemahaman bermakna melalui aplikasi kontekstual.',
    },
    {
      nomor: 2,
      pernyataan: `Konsep "${term(0).istilah}" sama sekali tidak memiliki keterkaitan dengan pembahasan ${cleanChapter}.`,
      kunci: 'Salah',
      alasan: `${term(0).istilah} merupakan salah satu istilah kunci yang membentuk kerangka konsep ${params.subject}.`,
    },
    {
      nomor: 3,
      pernyataan: `Dalam menyusun kesimpulan berbasis bukti pada ${params.subject}, fakta objektif harus dipisahkan dari sekadar opini.`,
      kunci: 'Benar',
      alasan: 'Bernalar kritis mensyaratkan pemilahan data valid sebelum mengambil simpulan.',
    },
    {
      nomor: 4,
      pernyataan: `Model pembelajaran ${meta.modelPembelajaranDefault} bertujuan melatih siswa pasif mendengarkan ceramah tanpa berdiskusi.`,
      kunci: 'Salah',
      alasan: `${meta.modelPembelajaranDefault} mendorong keaktifan peserta didik untuk mengeksplorasi, berdiskusi, dan memecahkan masalah.`,
    },
    {
      nomor: 5,
      pernyataan: `Pemanfaatan media ${meta.recommendedMedia[0] || 'pembelajaran relevan'} membantu memperjelas pemahaman peserta didik terhadap ${cleanChapter}.`,
      kunci: 'Benar',
      alasan: 'Media ajar relevan memvisualisasikan konsep abstrak menjadi lebih mudah dipahami.',
    },
    {
      nomor: 6,
      pernyataan: `Nilai karakter Profil Pelajar Pancasila seperti bernalar kritis dan gotong royong terintegrasi dalam pembelajaran ${params.subject}.`,
      kunci: 'Benar',
      alasan: 'Setiap perangkat ajar Kurikulum Merdeka mengintegrasikan dimensi Profil Pelajar Pancasila.',
    },
    {
      nomor: 7,
      pernyataan: `Evaluasi hasil belajar hanya boleh menilai aspek hafalan tanpa mengukur kemampuan analisis masalah.`,
      kunci: 'Salah',
      alasan: 'Asesmen Kurikulum Merdeka mencakup pemahaman konsep, keterampilan proses, dan penalaran tingkat tinggi (HOTS).',
    },
    {
      nomor: 8,
      pernyataan: `Diskusi kelompok heterogen pada materi ${cleanChapter} melatih kemampuan komunikasi serta saling menghargai argumen.`,
      kunci: 'Benar',
      alasan: 'Kolaborasi kelompok efektif mengembangkan keterampilan komunikasi akademik.',
    },
    {
      nomor: 9,
      pernyataan: `Peserta didik tidak perlu mencantumkan alasan logis atau sumber rujukan saat menyampaikan simpulan.`,
      kunci: 'Salah',
      alasan: 'Argumen ilmiah wajib disertai bukti data atau rujukan yang dapat dipertanggungjawabkan.',
    },
    {
      nomor: 10,
      pernyataan: `Refleksi pembelajaran di akhir kegiatan membantu guru dan siswa memetakan materi ${cleanChapter} yang sudah dikuasai maupun yang perlu penguatan.`,
      kunci: 'Benar',
      alasan: 'Refleksi adalah dasar perbaikan proses belajar dan tindak lanjut remedial/pengayaan.',
    },
  ];

  const matchingPairs = Array.from({ length: 10 }, (_, idx) => {
    const t = term(idx);
    const letter = String.fromCharCode(65 + idx);
    return {
      nomor: idx + 1,
      premisKiri: idx < meta.glossarySeed.length
        ? t.istilah
        : `Penerapan ${t.istilah} pada ${cleanChapter} (${idx + 1})`,
      pilihanKanan: idx < meta.glossarySeed.length
        ? t.definisi
        : `Integrasi prinsip ${t.istilah.toLowerCase()} dalam pemecahan kasus ${params.subject} Kelas ${params.gradeLevel}`,
      hurufKunci: letter,
    };
  });
  const matchingItems: MatchingItem[] = matchingPairs;

  const essayItems: EssayItem[] = [
    {
      nomor: 1,
      pertanyaan: `Jelaskan secara sistematis konsep inti pada materi "${cleanChapter}" dalam mata pelajaran ${params.subject} beserta contoh penerapannya dalam kehidupan sehari-hari!`,
      pedomanJawaban: `Menjelaskan definisi konseptual ${cleanChapter} dengan tepat (skor 10) serta memberikan minimal 2 contoh aplikasi kontekstual yang relevan (skor 10).`,
      skorMaksimal: 20,
    },
    {
      nomor: 2,
      pertanyaan: `Analisislah keterkaitan antara "${term(0).istilah}" dan "${term(1).istilah}" ketika menyelesaikan suatu permasalahan aktual pada topik ${cleanChapter}!`,
      pedomanJawaban: `Menguraikan pengertian masing-masing konsep secara akurat (skor 8) dan menjelaskan hubungan sebab-akibat atau sinergi keduanya dalam studi kasus (skor 12).`,
      skorMaksimal: 20,
    },
    {
      nomor: 3,
      pertanyaan: `Mengapa verifikasi sumber data dan argumen logis sangat penting sebelum menarik kesimpulan pada kajian ${params.subject}? Berikan ilustrasi singkat!`,
      pedomanJawaban: `Menguraikan peran validitas bukti dalam mencegah bias/kekeliruan analisis (skor 10) dan menyertakan ilustrasi kasus yang runtut (skor 10).`,
      skorMaksimal: 20,
    },
    {
      nomor: 4,
      pertanyaan: `Rancanglah 3 langkah kerja strategis apabila kelompok Anda diminta menyusun proyek mini atau pemecahan masalah bertema "${cleanChapter}"!`,
      pedomanJawaban: `Menyusun 3 tahapan operasional: identifikasi masalah & pembagian peran, pengumpulan/pengolahan data berbasis konsep, serta penyajian dan evaluasi hasil (skor 20).`,
      skorMaksimal: 20,
    },
    {
      nomor: 5,
      pertanyaan: `Bagaimana nilai Bernalar Kritis dan Gotong Royong dalam Profil Pelajar Pancasila dapat Anda wujudkan secara nyata selama mempelajari ${cleanChapter}?`,
      pedomanJawaban: `Menjelaskan wujud konkret Bernalar Kritis (menguji informasi dan menyampaikan argumen berbobot) dan Gotong Royong (berkolaborasi adil dalam tim) (skor 20).`,
      skorMaksimal: 20,
    },
  ];

  return {
    id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ownerId: params.ownerId,
    subject: meta.name,
    gradeLevel: params.gradeLevel,
    academicYear: params.academicYear,
    semester: params.semester,
    examType: params.examType,
    title: `Asesmen ${params.examType === 'sumatif' ? 'Sumatif Lingkup Materi' : 'Harian / Formatif'} — ${meta.name}`,
    chapter: params.chapter,
    kisiKisi,
    literacyPassages,
    trueFalseItems,
    matchingItems,
    essayItems,
    createdAt: now,
    updatedAt: now,
  };
}

