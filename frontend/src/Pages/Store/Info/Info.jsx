import { Mail, MapPin, ShieldCheck, RefreshCw, HelpCircle, PackageCheck } from "lucide-react";
import Card from "@/Components/Atoms/Card";
import Heading from "@/Components/Atoms/Heading";

const Info = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-8 py-6">
      {/* Header Utama */}
      <div className="text-center space-y-3">
        <Heading as="h1">Tentang GameRecycle & Kebijakan Layanan</Heading>
        <p className="mx-auto max-w-2xl text-sm text-ink-soft">
          Platform marketplace jual beli kaset, cartridge, dan aksesori game fisik bekas antar-gamer di Indonesia dengan sistem pembayaran terverifikasi.
        </p>
      </div>

      {/* Identitas & Kontak Pengelola (Wajib untuk Verifikasi Payment Gateway) */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5 text-brand">
          <HelpCircle size={22} />
          <Heading as="h2" className="text-lg">Informasi Pengelola & Layanan Pelanggan</Heading>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">
          <strong>GameRecycle</strong> dikelola secara independen sebagai wadah komunitas gamer untuk memperjualbelikan game fisik original bekas pakai secara aman dan transparan. Jika kamu mengalami kendala transaksi, pembayaran, atau sengketa pesanan, silakan hubungi tim pengelola melalui kontak resmi berikut:
        </p>
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3.5 text-sm">
            <Mail size={18} className="shrink-0 text-brand" />
            <div>
              <p className="text-xs text-muted">Email Bantuan & Pengelola</p>
              <a href="mailto:irghy230@gmail.com" className="font-semibold text-white hover:text-brand hover:underline">
                irghy230@gmail.com
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3.5 text-sm">
            <MapPin size={18} className="shrink-0 text-mint" />
            <div>
              <p className="text-xs text-muted">Lokasi Operasional</p>
              <p className="font-semibold text-white">Semarang, Jawa Tengah, Indonesia</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Syarat & Ketentuan Transaksi */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5 text-mint">
          <ShieldCheck size={22} />
          <Heading as="h2" className="text-lg">Syarat & Ketentuan Penggunaan</Heading>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
          <li>
            <strong>Produk Fisik Original:</strong> Penjual hanya diperbolehkan menjual kaset, cartridge, atau aksesori konsol game fisik original (PS4, PS5, Nintendo Switch, Xbox, dll.) yang masih berfungsi normal.
          </li>
          <li>
            <strong>Sistem Pembayaran Aman:</strong> Seluruh pembayaran diproses melalui gateway pembayaran resmi (Virtual Account, QRIS, dan e-Wallet) dan dana ditahan sementara oleh sistem hingga barang diterima pembeli.
          </li>
          <li>
            <strong>Kewajiban Pengiriman:</strong> Penjual wajib mengirimkan barang sesuai foto dan deskripsi kondisi serta menginput nomor resi pengiriman yang valid pada panel penjual.
          </li>
        </ul>
      </Card>

      {/* Kebijakan Pengembalian Dana (Refund Policy) */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5 text-brand">
          <RefreshCw size={22} />
          <Heading as="h2" className="text-lg">Kebijakan Pengiriman & Pengembalian Dana (Refund)</Heading>
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-ink-soft">
          <div className="flex items-start gap-3">
            <PackageCheck size={18} className="mt-0.5 shrink-0 text-mint" />
            <p>
              <strong>Konfirmasi Penerimaan:</strong> Setelah paket tiba, pembeli wajib mengecek kondisi fisik kaset/game dan menekan tombol <em>Pesanan Diterima</em> agar dana diteruskan ke saldo penjual.
            </p>
          </div>
          <p>
            <strong>Syarat Pengajuan Refund:</strong> Pembeli berhak mengajukan pembatalan atau pengembalian dana penuh apabila: (1) penjual tidak mengirimkan pesanan melewati batas waktu yang ditentukan, (2) barang yang diterima rusak/tidak terbaca di konsol, atau (3) judul game berbeda dari pesanan. Pengajuan dapat dikirimkan ke <strong>irghy230@gmail.com</strong> dengan menyertakan nomor pesanan dan video unboxing.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Info;
