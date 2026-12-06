export default function VisiPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Visi & Misi</h1>
      <div className="space-y-6">
        <div>
          <h3 className="font-bold text-green-800 mb-2">Visi</h3>
          <p className="text-slate-600 leading-7">Menjadi perusahaan agro terintegrasi terdepan di Indonesia yang menghadirkan pertanian presisi berkelanjutan.</p>
        </div>
        <div>
          <h3 className="font-bold text-green-800 mb-2">Misi</h3>
          <ul className="text-slate-600 leading-7 space-y-1 list-disc pl-5">
            <li>Mengintegrasikan teknologi dalam rantai pertanian hulu–hilir.</li>
            <li>Memberdayakan petugas lapangan dan karyawan lokal.</li>
            <li>Menjaga kualitas produk dan keberlanjutan lingkungan.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}