-- =====================================================================
--  GameRecycle - skema database (MySQL 8)
--  File ini dijalankan otomatis oleh Docker saat database pertama dibuat.
-- =====================================================================

SET NAMES utf8mb4;

-- ---------- Pengguna & toko ----------
CREATE TABLE users (
  id                  INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name                VARCHAR(100) NOT NULL,
  email               VARCHAR(150) NOT NULL UNIQUE,
  password_hash       VARCHAR(255) NOT NULL,
  role                VARCHAR(10)  NOT NULL DEFAULT 'user',
  is_active           TINYINT(1)   NOT NULL DEFAULT 1,
  password_changed_at DATETIME     NULL,      -- token login yang lebih lama dari ini tidak berlaku lagi
  created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_role_check CHECK (role IN ('admin', 'user'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Satu user boleh membuka satu toko. Punya toko = bisa berjualan.
CREATE TABLE stores (
  id          INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  owner_id    INT          NOT NULL UNIQUE,
  name        VARCHAR(80)  NOT NULL,
  description TEXT         NOT NULL,
  city        VARCHAR(80)  NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT stores_owner_fk FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Permintaan reset kata sandi. Yang disimpan hanya hash token, bukan token aslinya.
CREATE TABLE password_resets (
  id         INT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id    INT      NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT password_resets_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Katalog (dikelola Admin) ----------
-- Jenis console/platform: PS5, Switch, PC, dst.
CREATE TABLE platforms (
  id           INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(80)  NOT NULL UNIQUE,
  category     VARCHAR(10)  NOT NULL,
  manufacturer VARCHAR(80)  NULL,
  release_year INT          NULL,
  image_url    VARCHAR(255) NULL,            -- foto bentuk konsol (diunggah Admin)
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT platforms_category_check CHECK (category IN ('pc', 'console', 'mobile'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Katalog game. Diisi dari RAWG API (atau game_dataset.csv sebagai cadangan).
CREATE TABLE games (
  id              INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  rawg_id         INT          NULL UNIQUE,   -- id game di RAWG (untuk pembaruan data)
  name            VARCHAR(200) NOT NULL UNIQUE,
  primary_genre   VARCHAR(50)  NOT NULL DEFAULT 'Other',
  rating          DECIMAL(3,2) NOT NULL DEFAULT 0,
  ratings_count   INT          NOT NULL DEFAULT 0,
  release_year    INT          NULL,
  metacritic      INT          NULL,
  playtime        INT          NOT NULL DEFAULT 0,
  genre_count     INT          NOT NULL DEFAULT 1,
  game_type       VARCHAR(20)  NULL,
  platform_count  INT          NOT NULL DEFAULT 1,
  on_pc           TINYINT(1)   NOT NULL DEFAULT 0,
  on_console      TINYINT(1)   NOT NULL DEFAULT 0,
  on_mobile       TINYINT(1)   NOT NULL DEFAULT 0,
  esrb_rating     VARCHAR(30)  NULL,
  reference_price INT          NOT NULL,      -- harga acuan (IDR)
  description     TEXT         NULL,
  cover_url       VARCHAR(500) NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX games_genre_idx (primary_genre),
  INDEX games_rating_idx (rating),
  CONSTRAINT games_price_check CHECK (reference_price > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Barang yang dijual user (listing) ----------
-- item_type: game (kaset), console (konsol), accessory (aksesoris).
-- status: pending (menunggu cek admin) -> approved / rejected. archived = dihapus penjual.
CREATE TABLE listings (
  id             INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  store_id       INT          NOT NULL,
  item_type      VARCHAR(10)  NOT NULL,
  game_id        INT          NULL,
  platform_id    INT          NULL,           -- aksesoris boleh tanpa platform (universal)
  accessory_type VARCHAR(20)  NULL,
  title          VARCHAR(150) NOT NULL,
  description    TEXT         NOT NULL,
  price          INT          NOT NULL,
  stock          INT          NOT NULL,
  item_condition VARCHAR(10)  NOT NULL,
  status         VARCHAR(10)  NOT NULL DEFAULT 'pending',
  review_note    TEXT         NULL,
  reviewed_by    INT          NULL,
  reviewed_at    DATETIME     NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX listings_status_idx (status),
  CONSTRAINT listings_store_fk    FOREIGN KEY (store_id)    REFERENCES stores(id)    ON DELETE CASCADE,
  CONSTRAINT listings_game_fk     FOREIGN KEY (game_id)     REFERENCES games(id)     ON DELETE RESTRICT,
  CONSTRAINT listings_platform_fk FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE RESTRICT,
  CONSTRAINT listings_reviewer_fk FOREIGN KEY (reviewed_by) REFERENCES users(id)     ON DELETE SET NULL,
  CONSTRAINT listings_price_check     CHECK (price > 0),
  CONSTRAINT listings_stock_check     CHECK (stock >= 0),
  CONSTRAINT listings_type_check      CHECK (item_type IN ('game', 'console', 'accessory')),
  CONSTRAINT listings_condition_check CHECK (item_condition IN ('new', 'like_new', 'used')),
  CONSTRAINT listings_status_check    CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  CONSTRAINT listings_accessory_check CHECK (accessory_type IS NULL OR accessory_type IN
    ('controller', 'headset', 'charger', 'memory_card', 'cable', 'case', 'other')),
  -- Aturan isi tiap jenis barang: kaset wajib game + platform, konsol wajib platform, aksesoris wajib jenis aksesoris.
  CONSTRAINT listings_shape_check CHECK (
    (item_type = 'game'      AND game_id IS NOT NULL AND platform_id IS NOT NULL AND accessory_type IS NULL) OR
    (item_type = 'console'   AND game_id IS NULL     AND platform_id IS NOT NULL AND accessory_type IS NULL) OR
    (item_type = 'accessory' AND game_id IS NULL     AND accessory_type IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE listing_images (
  id         INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  listing_id INT          NOT NULL,
  url        VARCHAR(255) NOT NULL,
  position   INT          NOT NULL DEFAULT 0,
  CONSTRAINT listing_images_listing_fk FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Listing yang boleh tampil di marketplace: disetujui admin, ada stok, dan penjual aktif.
CREATE VIEW available_listings AS
  SELECT l.*
  FROM listings l
  JOIN stores s ON s.id = l.store_id
  JOIN users  u ON u.id = s.owner_id
  WHERE l.status = 'approved' AND l.stock > 0 AND u.is_active = 1;

-- ---------- Wishlist, keranjang, riwayat lihat ----------
CREATE TABLE wishlist_items (
  user_id    INT      NOT NULL,
  game_id    INT      NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, game_id),
  CONSTRAINT wishlist_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT wishlist_game_fk FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cart_items (
  user_id    INT NOT NULL,
  listing_id INT NOT NULL,
  quantity   INT NOT NULL,
  PRIMARY KEY (user_id, listing_id),
  CONSTRAINT cart_user_fk    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT cart_listing_fk FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
  CONSTRAINT cart_quantity_check CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dipakai sistem rekomendasi untuk mengenali selera pengguna.
CREATE TABLE game_views (
  id        INT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id   INT      NOT NULL,
  game_id   INT      NOT NULL,
  viewed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX game_views_user_idx (user_id, viewed_at),
  CONSTRAINT game_views_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT game_views_game_fk FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Pesanan (checkout Midtrans) ----------
CREATE TABLE orders (
  id               INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  buyer_id         INT          NOT NULL,
  payment_method   VARCHAR(20)  NOT NULL,
  shipping_name    VARCHAR(100) NOT NULL,
  shipping_phone   VARCHAR(30)  NOT NULL,
  shipping_address TEXT         NOT NULL,
  total            INT          NOT NULL,
  payment_status   VARCHAR(20)  NOT NULL DEFAULT 'pending_payment',
  midtrans_order_id VARCHAR(100) NULL,
  midtrans_transaction_id VARCHAR(100) NULL,
  paid_at          DATETIME     NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT orders_buyer_fk FOREIGN KEY (buyer_id) REFERENCES users(id),
  CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('pending_payment', 'paid', 'failed', 'expired', 'cancelled', 'refunded', 'completed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Satu baris = satu barang dari satu toko. admin_fee adalah pendapatan platform.
CREATE TABLE order_items (
  id              INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id        INT          NOT NULL,
  listing_id      INT          NULL,
  store_id        INT          NOT NULL,
  title           VARCHAR(150) NOT NULL,
  unit_price      INT          NOT NULL,
  quantity        INT          NOT NULL,
  admin_fee       INT          NOT NULL,
  seller_earning  INT          NOT NULL,
  status          VARCHAR(20)  NOT NULL DEFAULT 'awaiting_payment',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX order_items_store_idx (store_id),
  CONSTRAINT order_items_order_fk   FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  CONSTRAINT order_items_listing_fk FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE SET NULL,
  CONSTRAINT order_items_store_fk   FOREIGN KEY (store_id)   REFERENCES stores(id),
  CONSTRAINT order_items_quantity_check CHECK (quantity > 0),
  CONSTRAINT order_items_status_check   CHECK (status IN ('awaiting_payment', 'paid', 'shipped', 'completed', 'payment_failed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Penarikan dana penjual (withdrawal) ----------
CREATE TABLE withdrawals (
  id              INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  store_id        INT          NOT NULL,
  amount          INT          NOT NULL,
  admin_fee       INT          NOT NULL,
  net_amount      INT          NOT NULL,
  status          VARCHAR(20)  NOT NULL DEFAULT 'pending',
  bank_name       VARCHAR(100) NOT NULL,
  bank_account    VARCHAR(50)  NOT NULL,
  account_holder  VARCHAR(100) NOT NULL,
  processed_at    DATETIME     NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT withdrawals_store_fk FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  CONSTRAINT withdrawals_status_check CHECK (status IN ('pending', 'processing', 'completed', 'rejected', 'failed')),
  CONSTRAINT withdrawals_amount_check CHECK (amount > 0),
  CONSTRAINT withdrawals_net_amount_check CHECK (net_amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
