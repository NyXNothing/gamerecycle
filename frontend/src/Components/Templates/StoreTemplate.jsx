import { Outlet } from "react-router-dom";
import Navbar from "@/Components/Organisms/Navbar";
import Footer from "@/Components/Organisms/Footer";

// Kerangka halaman toko: navbar di atas, isi halaman di tengah, footer di bawah.
const StoreTemplate = () => {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default StoreTemplate;
