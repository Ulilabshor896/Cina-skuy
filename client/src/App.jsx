import {
  Menu, X, ArrowUpRight, Star, ArrowLeft, Calendar, CheckCircle2,
  Home, BedDouble, History, User, MapPin,
  QrCode, Landmark, Banknote, Copy, Check,
  ShieldCheck, LogOut, Trash2
} from 'lucide-react';
import { useState } from 'react';
import { ROOMS } from './data/rooms';

const formatRp = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const TESTIMONIALS = [
  {
    name: 'Michael & Laura S.',
    detail: 'Deluxe King • Kediri',
    quote: 'Dari proses pesan sampai check-in semuanya mulus. Tidak ada biaya tersembunyi, kamarnya bersih, dan stafnya sangat responsif.',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  },
  {
    name: 'Caroline W.',
    detail: 'Executive Suite • Malang',
    quote: 'Pengalaman booking hotel paling rapi yang pernah saya pakai. Informasi fasilitas jelas dan konfirmasi langsung masuk.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
  },
  {
    name: 'Dimas & Rina P.',
    detail: 'Superior Twin • Surabaya',
    quote: 'Kamar persis seperti di foto, proses checkout transparan dengan pajak 10% dihitung jelas dari awal.',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
  },
  {
    name: 'Alya N.',
    detail: 'Executive Suite • Batu',
    quote: 'Tampilannya menenangkan dan mudah dipakai lewat HP. Benar-benar terasa seperti layanan hotel butik.',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80',
  },
];

const DESTINATIONS = [
  { name: 'Kediri', sub: 'Dekat pusat kota & kuliner', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80' },
  { name: 'Malang', sub: 'Sejuk & akses wisata', img: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80' },
  { name: 'Surabaya', sub: 'Pusat bisnis & modern', img: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80' },
];


const BANKS = [
  { id: 'bca', name: 'BCA', acc: '1234 5678 9012', holder: 'PT NusaStay Hospitality' },
  { id: 'mandiri', name: 'Mandiri', acc: '1400 0987 6543 2', holder: 'PT NusaStay Hospitality' },
  { id: 'bni', name: 'BNI', acc: '0891 2345 67', holder: 'PT NusaStay Hospitality' },
  { id: 'bri', name: 'BRI', acc: '0034 0100 1234 567', holder: 'PT NusaStay Hospitality' },
];

const QRIS_APPS = [
  'BCA mobile',
  'Livin’ by Mandiri',
  'BRImo',
  'GoPay',
  'OVO',
  'DANA',
  'ShopeePay',
];

const PAYMENT_METHODS = [
  { id: 'qris', label: 'QRIS', desc: 'Scan via e-wallet / m-banking', icon: QrCode },
  { id: 'transfer', label: 'Transfer Bank', desc: 'BCA, Mandiri, BNI, BRI', icon: Landmark },
  { id: 'cash', label: 'Tunai di Hotel', desc: 'Bayar saat check-in', icon: Banknote },
];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState('home'); // home | detail | success | history
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [bookings, setBookings] = useState([]);
  const [lastBooking, setLastBooking] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('qris'); // qris | transfer | cash
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [selectedQrisApp, setSelectedQrisApp] = useState(QRIS_APPS[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = (text) => {
  navigator.clipboard?.writeText(text.replace(/\s+/g, ''));
  setCopied(true);
  setTimeout(() => setCopied(false), 1800);
};
// STATE ADMIN
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  const handleAdminLogin = (e) => {
   e.preventDefault();
    if (adminEmail === 'admin@nusastay.com' && adminPassword === 'admen123') {
    setIsAdmin(true);
    setAdminError('');
    setAdminEmail('');
    setAdminPassword('');
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
   } else {
    setAdminError('Email atau password admin salah.');
    }
};

  const handleAdminLogout = () => {
  setIsAdmin(false);
  setView('home');
};

  const updateBookingStatus = (code, newStatus) => {
  setBookings(bookings.map((b) => (b.code === code ? { ...b, status: newStatus } : b)));
};

const deleteBooking = (code) => {
  setBookings(bookings.filter((b) => b.code !== code));
};

  const handleBook = (e) => {
  e.preventDefault();
  if (!selectedRoom || nights <= 0) return;
  const subtotal = selectedRoom.price * nights;
  const tax = Math.round(subtotal * 0.1);
  const booking = {
    code: `HTL-${Math.floor(1000 + Math.random() * 9000)}`,
    room: selectedRoom,
    checkIn,
    checkOut,
    nights,
    total: subtotal + tax,
    paymentMethod,
    paymentDetail:
      paymentMethod === 'qris'
        ? `QRIS (${selectedQrisApp})`
        : paymentMethod === 'transfer'
        ? `Transfer ${selectedBank.name} • ${selectedBank.acc}`
        : 'Tunai saat Check-in',
    bank: paymentMethod === 'transfer' ? selectedBank : null,
    qrisApp: paymentMethod === 'qris' ? selectedQrisApp : null,
    status: paymentMethod === 'cash' ? 'Bayar di Resepsionis' : 'Menunggu Pembayaran',
  };
  setBookings([booking, ...bookings]);
  setLastBooking(booking);
  setView('success');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
  const featured = ROOMS[1] || ROOMS[0];

  const nights = (() => {
    if (!checkIn || !checkOut) return 0;
    const diff = (new Date(checkOut) - new Date(checkIn)) / 86400000;
    return diff > 0 ? diff : 0;
  })();

  const openRoom = (room) => {
    setSelectedRoom(room);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-[#1A1A1A] pb-20 md:pb-0">
      {/* FULL-SCREEN MENU DRAWER (ala Oakline) */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col justify-between p-6 md:p-12 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold tracking-[0.18em] text-[#C5A46D] uppercase">NusaStay</span>
            <button
              onClick={() => setMenuOpen(false)}
              className="w-11 h-11 rounded-full bg-[#C5A46D] text-white flex items-center justify-center cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <div className="max-w-6xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-10 items-center my-10">
            <div className="hidden md:grid md:col-span-5 relative h-80">
              <img
                src="https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=700&q=80"
                alt="Room preview"
                className="w-60 h-64 object-cover rounded-3xl shadow-md"
              />
              <img
                src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=700&q=80"
                alt="Suite preview"
                className="w-44 h-44 object-cover rounded-3xl border-4 border-white shadow-lg absolute bottom-0 right-10"
              />
            </div>

            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-4">
                <p className="text-xs uppercase tracking-widest text-neutral-400">Menu</p>
                {[
                  { label: 'Home', action: () => { setView('home'); setMenuOpen(false); } },
                  { label: 'Kamar Pilihan', action: () => { setView('home'); setMenuOpen(false); } },
                  { label: 'Riwayat Pesanan', action: () => { setView('history'); setMenuOpen(false); } },
                  { label: 'Destinasi', action: () => { setView('home'); setMenuOpen(false); } },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={item.action}
                    className="block text-3xl font-light hover:text-[#C5A46D] transition cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="space-y-4">
                <p className="text-xs uppercase tracking-widest text-neutral-400">Informasi</p>
                {['Tentang Kami', 'Testimoni', 'Bantuan', 'Hubungi Kami'].map((item) => (
                  <button
                    key={item}
                    onClick={() => { setView('home'); setMenuOpen(false); }}
                    className="block text-3xl font-light hover:text-[#C5A46D] transition cursor-pointer"
                  >
                    {item}
                  </button>
                ))}
                <button
                 onClick={() => {
                   setView(isAdmin ? 'admin' : 'admin-login');
                    setMenuOpen(false);
                   }}
                   className="block text-3xl font-light hover:text-[#C5A46D] transition cursor-pointer"
                   >
                  {isAdmin ? 'Panel Admin' : 'Login Admin'}
                </button>
              </div>
            </div>
          </div>
          <p className="text-xs text-neutral-400">© 2026 NusaStay. Pesan Kamar Tanpa Ribet.</p>
        </div>
      )}

      {/* HOME */}
      {view === 'home' && (
        <>
          {/* 1. HERO FULL-BLEED ROUNDED (ala Oakline) */}
          <div className="p-3 sm:p-4">
            <section className="relative h-[86vh] min-h-[600px] rounded-[28px] overflow-hidden text-white flex flex-col justify-between p-6 sm:p-10">
              <img
                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=80"
                alt="NusaStay Architecture"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-black/55" />

              {/* Navbar di atas foto */}
              <header className="relative z-10 flex items-center justify-between">
                <span className="text-lg font-bold tracking-[0.2em] uppercase">NusaStay</span>
                <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-white/90">
                  <a href="#kamar" className="hover:text-white">Kamar</a>
                  <a href="#testimoni" className="hover:text-white">Testimoni</a>
                  <button onClick={() => setView('history')} className="hover:text-white cursor-pointer">Riwayat</button>
                </nav>
                <button
                  onClick={() => setMenuOpen(true)}
                  className="w-11 h-11 rounded-full bg-white text-[#1A1A1A] flex items-center justify-center shadow hover:scale-105 transition cursor-pointer"
                >
                  <Menu size={18} />
                </button>
              </header>

              {/* Judul Besar Tengah */}
              <div className="relative z-10 text-center my-auto px-4">
                <h1 className="text-5xl sm:text-7xl lg:text-8xl font-normal tracking-tight">
                  NusaStay Group
                </h1>
                <p className="text-base sm:text-lg text-white/90 mt-2 font-light">
                  Pengalaman Menginap Nyaman & Transparan
                </p>
              </div>

              {/* Floating Featured Card Bawah */}
              {featured && (
                <div className="relative z-10 mx-auto w-full max-w-md bg-white text-[#1A1A1A] rounded-2xl p-3 shadow-2xl flex items-center gap-4">
                  <div className="flex-1 pl-2">
                    <p className="font-semibold text-sm">{featured.name}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{featured.bed} • {featured.size}</p>
                    <p className="font-bold text-sm mt-1.5">{formatRp(featured.price)}</p>
                    <button
                      onClick={() => openRoom(featured)}
                      className="mt-2.5 bg-[#C5A46D] hover:bg-[#B3925A] text-white text-xs font-medium px-4 py-1.5 rounded-full transition cursor-pointer"
                    >
                      Lihat Kamar
                    </button>
                  </div>
                  <div className="relative w-32 h-28 rounded-xl overflow-hidden shrink-0">
                    <img src={featured.image} alt={featured.name} className="w-full h-full object-cover" />
                    <span className="absolute top-2 right-2 bg-white/95 text-[#1A1A1A] text-[10px] font-medium px-2 py-0.5 rounded-full">
                      ● Tersedia
                    </span>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* 2. SELECTED ROOMS (3 KOLOM) */}
          <section id="kamar" className="max-w-6xl mx-auto px-5 py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs uppercase tracking-widest text-neutral-400 mb-2">Katalog</p>
                <h2 className="text-4xl font-normal tracking-tight">Kamar Pilihan</h2>
              </div>
              <p className="text-xs text-neutral-500 max-w-xs leading-relaxed">
                Pilihan kamar terkurasi dengan harga transparan, fasilitas lengkap, dan konfirmasi instan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {ROOMS.map((room) => (
                <article
                  key={room.id}
                  onClick={() => openRoom(room)}
                  className="group bg-[#F6F6F4] rounded-2xl overflow-hidden cursor-pointer flex flex-col"
                >
                  <div className="relative h-60 overflow-hidden">
                    <img
                      src={room.image}
                      alt={room.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-white/95 text-[#1A1A1A] text-[10px] font-semibold px-2.5 py-1 rounded-full">
                      {room.type}
                    </span>
                  </div>
                  <div className="p-5 flex items-end justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-base">{room.name}</h3>
                      <p className="text-xs text-neutral-500 mt-0.5">{room.bed} • {room.size}</p>
                    </div>
                    <p className="font-bold text-sm">{formatRp(room.price)}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 3. BANNER STATISTIK */}
          <section className="px-3 sm:px-4">
            <div className="relative rounded-3xl overflow-hidden max-w-[1400px] mx-auto px-8 py-20 text-white">
              <img
                src="https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1600&q=80"
                alt="Lounge"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/55" />
              <div className="relative z-10 max-w-5xl mx-auto">
                <p className="text-sm text-white/85 mb-8">Lebih Dari Sekadar Penginapan</p>
                <div className="flex flex-wrap gap-12 sm:gap-20">
                  <div>
                    <p className="text-4xl sm:text-5xl font-light">123+</p>
                    <p className="text-xs text-white/75 mt-1">Kamar Siap Huni</p>
                  </div>
                  <div>
                    <p className="text-4xl sm:text-5xl font-light">15+</p>
                    <p className="text-xs text-white/75 mt-1">Destinasi Populer</p>
                  </div>
                  <div>
                    <p className="text-4xl sm:text-5xl font-light">4.9</p>
                    <p className="text-xs text-white/75 mt-1">Rating Tamu</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. TESTIMONIALS (ASIMETRIS ALA OAKLINE) */}
          <section id="testimoni" className="max-w-6xl mx-auto px-5 py-24">
            <h2 className="text-3xl sm:text-4xl font-normal text-center mb-12">
              Kamar Nyaman, Cerita Berkesan
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-6 relative rounded-3xl overflow-hidden min-h-[460px] flex flex-col justify-between p-7 text-white">
                <img
                  src="https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80"
                  alt="Featured Testimonial"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/70" />
                <div className="relative z-10 max-w-md space-y-3">
                  <p className="text-2xl font-normal leading-snug">
                    "NusaStay membantu kami menemukan kamar tenang dengan harga yang transparan. Semuanya terasa tanpa ribet."
                  </p>
                  <div className="pt-2 text-sm">
                    <p className="font-medium">James & Sarah M.</p>
                    <p className="text-white/80 text-xs">Menginap di Suite Utama, 3 Malam</p>
                  </div>
                </div>
                <div className="relative z-10 flex items-end justify-between border-t border-white/25 pt-5">
                  <div>
                    <p className="text-xs text-white/90">Dipercaya ratusan tamu di Jawa Timur</p>
                    <div className="flex items-center gap-1.5 text-xs mt-1">
                      <span className="flex">
                        {[...Array(5)].map((_, i) => <Star key={i} size={12} className="fill-white" />)}
                      </span>
                      <span>4.9 / 5.0</span>
                    </div>
                  </div>
                  <button
                    onClick={() => openRoom(ROOMS[0])}
                    className="w-11 h-11 rounded-full bg-white text-[#1A1A1A] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUpRight size={18} />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {TESTIMONIALS.map((item) => (
                  <article key={item.name} className="bg-[#F6F6F4] rounded-3xl p-6 flex flex-col justify-between">
                    <div className="flex items-center gap-3">
                      <img src={item.avatar} alt={item.name} className="w-11 h-11 rounded-xl object-cover" />
                      <div>
                        <p className="text-sm font-semibold">— {item.name}</p>
                        <p className="text-xs text-neutral-500">{item.detail}</p>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-700 mt-6">"{item.quote}"</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* 5. DESTINASI */}
          <section className="max-w-6xl mx-auto px-5 pb-24">
            <h2 className="text-3xl sm:text-4xl font-normal mb-10">Destinasi Kami</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {DESTINATIONS.map((d) => (
                <div key={d.name} className="relative h-80 rounded-2xl overflow-hidden text-white">
                  <img src={d.img} alt={d.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <div className="absolute bottom-5 left-5">
                    <p className="text-2xl font-normal flex items-center gap-1.5"><MapPin size={18} /> {d.name}</p>
                    <p className="text-xs text-white/80 mt-0.5">{d.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 6. FOOTER MALAM (ala Oakline) */}
          <footer className="px-3 sm:px-4 pb-4">
            <div className="relative rounded-[28px] overflow-hidden max-w-[1400px] mx-auto px-8 py-20 text-white min-h-[340px] flex flex-col justify-between">
              <img
                src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80"
                alt="NusaStay Night"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/30" />
              <div className="relative z-10 max-w-md space-y-4">
                <p className="text-sm uppercase tracking-[0.2em] font-bold">NusaStay</p>
                <h2 className="text-3xl font-light leading-snug">Siap untuk pengalaman menginap berikutnya?</h2>
                <button
                  onClick={() => openRoom(ROOMS[0])}
                  className="bg-[#C5A46D] hover:bg-[#B3925A] text-white text-xs font-medium px-6 py-2.5 rounded-full transition cursor-pointer"
                >
                  Pesan Sekarang
                </button>
              </div>
              <div className="relative z-10 flex flex-wrap justify-between gap-4 pt-12 text-xs text-white/70">
                <span>© 2026 NusaStay. All rights reserved.</span>
                <span>Kediri, Jawa Timur</span>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* DETAIL & BOOKING */}
      {view === 'detail' && selectedRoom && (
        <section className="max-w-3xl mx-auto px-5 py-10">
          <button onClick={() => setView('home')} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium hover:text-[#C5A46D] cursor-pointer">
            <ArrowLeft size={16} /> Kembali ke Katalog
          </button>
          <div className="bg-[#F6F6F4] rounded-3xl overflow-hidden">
            <img src={selectedRoom.image} alt={selectedRoom.name} className="w-full h-72 object-cover" />
            <form onSubmit={handleBook} className="p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-semibold">{selectedRoom.name}</h1>
                  <p className="text-sm text-neutral-500">{selectedRoom.bed} • {selectedRoom.size}</p>
                </div>
                <p className="text-2xl font-bold text-[#C5A46D]">{formatRp(selectedRoom.price)}<span className="text-xs font-normal text-neutral-500"> /malam</span></p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-xs font-medium">
                  <span className="flex items-center gap-1 mb-1.5"><Calendar size={14} /> Check-in</span>
                  <input type="date" required value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full bg-white border border-neutral-200 rounded-xl p-3 text-sm" />
                </label>
                <label className="text-xs font-medium">
                  <span className="flex items-center gap-1 mb-1.5"><Calendar size={14} /> Check-out</span>
                  <input type="date" required value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full bg-white border border-neutral-200 rounded-xl p-3 text-sm" />
                </label>
              </div>

              {/* PILIHAN METODE PEMBAYARAN */}
<div className="space-y-3 pt-2">
  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
    Metode Pembayaran
  </p>

  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
    {PAYMENT_METHODS.map((m) => {
      const Icon = m.icon;
      const active = paymentMethod === m.id;
      return (
        <button
          key={m.id}
          type="button"
          onClick={() => setPaymentMethod(m.id)}
          className={`p-3.5 rounded-2xl text-left border transition cursor-pointer ${
            active
              ? 'bg-white border-[#C5A46D] ring-1 ring-[#C5A46D]'
              : 'bg-white/70 border-neutral-200 hover:border-neutral-300'
          }`}
        >
          <Icon size={18} className={active ? 'text-[#C5A46D]' : 'text-neutral-500'} />
          <p className="text-sm font-semibold mt-2">{m.label}</p>
          <p className="text-[11px] text-neutral-500 mt-0.5">{m.desc}</p>
        </button>
      );
    })}
  </div>

  {/* Sub-opsi: QRIS */}
  {paymentMethod === 'qris' && (
    <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-2.5">
      <p className="text-xs font-medium text-neutral-600">
        Pilih aplikasi / m-banking untuk scan QRIS:
      </p>
      <div className="flex flex-wrap gap-2">
        {QRIS_APPS.map((app) => (
          <button
            key={app}
            type="button"
            onClick={() => setSelectedQrisApp(app)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              selectedQrisApp === app
                ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                : 'bg-[#F6F6F4] text-neutral-700 border-transparent hover:border-neutral-300'
            }`}
          >
            {app}
          </button>
        ))}
      </div>
    </div>
  )}

  {/* Sub-opsi: Transfer Bank */}
  {paymentMethod === 'transfer' && (
    <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 space-y-2.5">
      <p className="text-xs font-medium text-neutral-600">Pilih Bank Tujuan:</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {BANKS.map((bank) => (
          <button
            key={bank.id}
            type="button"
            onClick={() => setSelectedBank(bank)}
            className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              selectedBank.id === bank.id
                ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                : 'bg-[#F6F6F4] text-neutral-700 border-transparent hover:border-neutral-300'
            }`}
          >
            {bank.name}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-neutral-500">
        No. rekening {selectedBank.name} akan ditampilkan setelah konfirmasi pesanan.
      </p>
    </div>
  )}

  {/* Sub-opsi: Tunai */}
  {paymentMethod === 'cash' && (
    <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 text-xs text-neutral-600 leading-relaxed">
      Pembayaran dilakukan langsung di resepsionis saat check-in dengan menunjukkan kode booking{' '}
      <strong className="text-[#1A1A1A]">HTL-XXXX</strong>.
    </div>
  )}
</div>

              {nights > 0 && (
                <div className="bg-white rounded-2xl p-4 text-sm space-y-2 border border-neutral-200/70">
                  <div className="flex justify-between"><span>{nights} malam × {formatRp(selectedRoom.price)}</span><span>{formatRp(selectedRoom.price * nights)}</span></div>
                  <div className="flex justify-between text-neutral-500"><span>Pajak (10%)</span><span>{formatRp(Math.round(selectedRoom.price * nights * 0.1))}</span></div>
                  <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total</span><span>{formatRp(Math.round(selectedRoom.price * nights * 1.1))}</span></div>
                </div>
              )}

              <button type="submit" disabled={nights <= 0} className="w-full bg-[#C5A46D] hover:bg-[#B3925A] disabled:bg-neutral-300 text-white font-semibold py-3.5 rounded-full transition cursor-pointer">
                Konfirmasi Pesanan
              </button>
            </form>
          </div>
        </section>
      )}

      {/* SUCCESS / QR */}
      {view === 'success' && lastBooking && (
        <section className="max-w-md mx-auto px-5 py-16 text-center">
          <div className="bg-[#F6F6F4] rounded-3xl p-8 space-y-4">
  <CheckCircle2 className="mx-auto text-emerald-600" size={48} />
  <h1 className="text-2xl font-semibold">Pesanan Berhasil</h1>
  <p className="text-sm text-neutral-600">
    Kode Booking: <strong>{lastBooking.code}</strong>
  </p>

  {/* Jika QRIS */}
  {lastBooking.paymentMethod === 'qris' && (
    <div className="bg-white p-5 rounded-2xl border border-neutral-200 space-y-2">
      <p className="text-xs text-neutral-500">
        Scan menggunakan <strong className="text-[#1A1A1A]">{lastBooking.qrisApp}</strong>
      </p>
      <div className="w-40 h-40 mx-auto border-2 border-dashed border-[#C5A46D] rounded-xl flex items-center justify-center text-xs text-neutral-500">
        QRIS {lastBooking.qrisApp}<br />{lastBooking.code}
      </div>
    </div>
  )}

  {/* Jika Transfer Bank */}
  {lastBooking.paymentMethod === 'transfer' && lastBooking.bank && (
    <div className="bg-white p-5 rounded-2xl border border-neutral-200 text-left space-y-2">
      <p className="text-xs text-neutral-500">Transfer ke Bank {lastBooking.bank.name}</p>
      <div className="flex items-center justify-between gap-2">
        <p className="text-lg font-bold tracking-wide">{lastBooking.bank.acc}</p>
        <button
          type="button"
          onClick={() => handleCopy(lastBooking.bank.acc)}
          className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full bg-[#F6F6F4] hover:bg-neutral-200 transition cursor-pointer"
        >
          {copied ? <><Check size={13} /> Tersalin</> : <><Copy size={13} /> Salin</>}
        </button>
      </div>
      <p className="text-xs text-neutral-500">a.n. {lastBooking.bank.holder}</p>
    </div>
  )}

  {/* Jika Tunai */}
  {lastBooking.paymentMethod === 'cash' && (
    <div className="bg-white p-5 rounded-2xl border border-neutral-200 text-xs text-neutral-600 leading-relaxed">
      Silakan bayar tunai di resepsionis saat check-in dan tunjukkan kode booking{' '}
      <strong className="text-[#1A1A1A]">{lastBooking.code}</strong>.
    </div>
  )}

  <p className="font-bold text-xl">{formatRp(lastBooking.total)}</p>
  <button
    onClick={() => setView('history')}
    className="w-full bg-[#1A1A1A] text-white py-3 rounded-full text-sm font-medium cursor-pointer"
  >
    Lihat Riwayat Pesanan
  </button>
</div>

        </section>
      )}

      {/* RIWAYAT */}
      {view === 'history' && (
        <section className="max-w-3xl mx-auto px-5 py-12 space-y-4">
          <button onClick={() => setView('home')} className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-[#C5A46D] cursor-pointer">
            <ArrowLeft size={16} /> Kembali
          </button>
          <h1 className="text-3xl font-normal">Riwayat Pesanan</h1>
          {bookings.length === 0 ? (
            <p className="text-sm text-neutral-500 bg-[#F6F6F4] p-6 rounded-2xl">Belum ada pesanan.</p>
          ) : bookings.map((b) => (
            <div key={b.code} className="bg-[#F6F6F4] p-5 rounded-2xl flex justify-between items-center">
              <div>
                <p className="font-semibold">{b.room.name} <span className="text-xs text-neutral-500">({b.code})</span></p>
                <p className="text-xs text-neutral-500">{b.checkIn} → {b.checkOut} ({b.nights} malam)</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-[#C5A46D]">{formatRp(b.total)}</p>
                <p className="text-[11px] text-neutral-500">{b.status}</p>
              </div>
            </div>
          ))}
        </section>
      )}
      {/* LOGIN ADMIN */}
{view === 'admin-login' && (
  <section className="max-w-md mx-auto px-5 py-16">
    <button
      onClick={() => setView('home')}
      className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium hover:text-[#C5A46D] cursor-pointer"
    >
      <ArrowLeft size={16} /> Kembali ke Beranda
    </button>

    <div className="bg-[#F6F6F4] rounded-3xl p-8 space-y-5">
      <div className="text-center space-y-1">
        <ShieldCheck className="mx-auto text-[#C5A46D]" size={40} />
        <h1 className="text-2xl font-semibold">Login Admin</h1>
        <p className="text-xs text-neutral-500">
          Masuk untuk mengelola pesanan & status pembayaran
        </p>
      </div>

      <form onSubmit={handleAdminLogin} className="space-y-4">
        <label className="block text-xs font-medium">
          <span className="block mb-1.5">Email Admin</span>
          <input
            type="email"
            required
            placeholder="admin@nusastay.com"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            className="w-full bg-white border border-neutral-200 rounded-xl p-3 text-sm"
          />
        </label>

        <label className="block text-xs font-medium">
          <span className="block mb-1.5">Password</span>
          <input
            type="password"
            required
            placeholder="••••••••"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            className="w-full bg-white border border-neutral-200 rounded-xl p-3 text-sm"
          />
        </label>

        {adminError && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
            {adminError}
          </p>
        )}

        <button
          type="submit"
          className="w-full bg-[#1A1A1A] hover:bg-neutral-800 text-white font-medium py-3 rounded-full text-sm transition cursor-pointer"
        >
          Masuk ke Panel Admin
        </button>
      </form>

      <p className="text-[11px] text-neutral-400 text-center">
        Demo: <strong>admin@nusastay.com</strong> / <strong>admin123</strong>
      </p>
    </div>
  </section>
)}

{/* DASHBOARD ADMIN */}
{view === 'admin' && isAdmin && (
  <section className="max-w-5xl mx-auto px-5 py-12 space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-widest text-neutral-400">Admin Panel</p>
        <h1 className="text-3xl font-normal">Kelola Pesanan</h1>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setView('home')}
          className="px-4 py-2 rounded-full text-xs font-medium bg-[#F6F6F4] hover:bg-neutral-200 transition cursor-pointer"
        >
          Lihat Web
        </button>
        <button
          onClick={handleAdminLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#1A1A1A] text-white cursor-pointer"
        >
          <LogOut size={14} /> Logout
        </button>
      </div>
    </div>

    {/* Ringkasan Cepat */}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="bg-[#F6F6F4] rounded-2xl p-5">
        <p className="text-xs text-neutral-500">Total Pesanan</p>
        <p className="text-3xl font-semibold mt-1">{bookings.length}</p>
      </div>
      <div className="bg-[#F6F6F4] rounded-2xl p-5">
        <p className="text-xs text-neutral-500">Pesanan Lunas</p>
        <p className="text-3xl font-semibold mt-1 text-emerald-600">
          {bookings.filter((b) => b.status === 'Lunas').length}
        </p>
      </div>
      <div className="bg-[#F6F6F4] rounded-2xl p-5">
        <p className="text-xs text-neutral-500">Total Pendapatan</p>
        <p className="text-2xl font-semibold mt-1 text-[#C5A46D]">
          {formatRp(bookings.filter((b) => b.status === 'Lunas').reduce((sum, b) => sum + b.total, 0))}
        </p>
      </div>
    </div>

    {/* Daftar Pesanan Masuk */}
    <div className="space-y-3">
      {bookings.length === 0 ? (
        <div className="bg-[#F6F6F4] rounded-2xl p-8 text-center text-sm text-neutral-500">
          Belum ada pesanan masuk. Coba buat pesanan dari halaman utama dulu.
        </div>
      ) : (
        bookings.map((b) => (
          <div
            key={b.code}
            className="bg-[#F6F6F4] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="font-semibold">
                {b.room.name}{' '}
                <span className="text-xs font-normal text-neutral-500">({b.code})</span>
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                {b.checkIn} → {b.checkOut} ({b.nights} malam) • {b.paymentDetail}
              </p>
              <p className="text-sm font-bold text-[#C5A46D] mt-1">{formatRp(b.total)}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={b.status}
                onChange={(e) => updateBookingStatus(b.code, e.target.value)}
                className="bg-white border border-neutral-200 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer"
              >
                <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                <option value="Bayar di Resepsionis">Bayar di Resepsionis</option>
                <option value="Lunas">Lunas</option>
                <option value="Check-in">Check-in</option>
                <option value="Dibatalkan">Dibatalkan</option>
              </select>

              <button
                onClick={() => deleteBooking(b.code)}
                title="Hapus pesanan"
                className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center text-neutral-500 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </section>
)}

      {/* BOTTOM NAV KHUSUS MOBILE / APK */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-neutral-200 flex justify-around py-2.5 text-[11px] z-40">
        <button onClick={() => setView('home')} className={`flex flex-col items-center gap-0.5 ${view === 'home' ? 'text-[#C5A46D]' : 'text-neutral-500'}`}><Home size={20} />Beranda</button>
        <button onClick={() => { setView('home'); setTimeout(() => document.getElementById('kamar')?.scrollIntoView({ behavior: 'smooth' }), 100); }} className={`flex flex-col items-center gap-0.5 ${view === 'detail' ? 'text-[#C5A46D]' : 'text-neutral-500'}`}><BedDouble size={20} />Kamar</button>
        <button onClick={() => setView('history')} className={`flex flex-col items-center gap-0.5 ${view === 'history' || view === 'success' ? 'text-[#C5A46D]' : 'text-neutral-500'}`}><History size={20} />Riwayat</button>
        <button onClick={() => setMenuOpen(true)} className="flex flex-col items-center gap-0.5 text-neutral-500"><User size={20} />Menu</button>
      </nav>
    </div>
  );
}