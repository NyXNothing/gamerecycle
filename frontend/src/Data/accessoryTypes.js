import { Cable, Gamepad2, Headphones, MemoryStick, Package, ShieldCheck, Zap } from "lucide-react";

// Ikon tiap jenis aksesoris (daftar nilai harus sama dengan backend: backend/src/Utils/constants.js).
// Teks tampilan ada di translations.js sebagai accessory.type.<value>.
export const ACCESSORY_ICONS = {
  controller: Gamepad2,
  headset: Headphones,
  charger: Zap,
  memory_card: MemoryStick,
  cable: Cable,
  case: ShieldCheck,
  other: Package,
};

export const ACCESSORY_TYPES = Object.entries(ACCESSORY_ICONS).map(([value, icon]) => ({ value, icon }));
