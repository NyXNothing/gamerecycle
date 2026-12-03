import Badge from "@/Components/Atoms/Badge";
import { useLanguage } from "@/Contexts/LanguageContext";

const TONES = {
  pending: "lemon",
  approved: "success",
  rejected: "danger",
  paid: "brand",
  shipped: "lemon",
  completed: "success",
  new: "success",
  like_new: "brand",
  used: "neutral",
};

// Menampilkan status pesanan/barang atau kondisi barang dengan warna & teks sesuai bahasa.
const StatusBadge = ({ status }) => {
  const { t } = useLanguage();
  return <Badge tone={TONES[status] ?? "neutral"}>{t(`status.${status}`)}</Badge>;
};

export default StatusBadge;
