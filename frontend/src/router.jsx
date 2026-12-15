import { createBrowserRouter, Navigate } from "react-router-dom";
import AppProviders from "@/Contexts/AppProviders";
import AuthTemplate from "@/Components/Templates/AuthTemplate";
import DashboardTemplate from "@/Components/Templates/DashboardTemplate";
import ProtectedRoute from "@/Components/Templates/ProtectedRoute";
import StoreTemplate from "@/Components/Templates/StoreTemplate";

import Login from "@/Pages/Auth/Login/Login";
import Register from "@/Pages/Auth/Register/Register";
import ForgotPassword from "@/Pages/Auth/ForgotPassword/ForgotPassword";
import ResetPassword from "@/Pages/Auth/ResetPassword/ResetPassword";
import VerifyEmail from "@/Pages/Auth/VerifyEmail/VerifyEmail";


import Home from "@/Pages/Store/Home/Home";
import Games from "@/Pages/Store/Games/Games";
import GameDetail from "@/Pages/Store/GameDetail/GameDetail";
import Market from "@/Pages/Store/Market/Market";
import Accessories from "@/Pages/Store/Accessories/Accessories";
import ListingDetail from "@/Pages/Store/ListingDetail/ListingDetail";
import StoreProfile from "@/Pages/Store/StoreProfile/StoreProfile";
import Wishlist from "@/Pages/Store/Wishlist/Wishlist";
import Cart from "@/Pages/Store/Cart/Cart";
import Checkout from "@/Pages/Store/Checkout/Checkout";
import Orders from "@/Pages/Store/Orders/Orders";
import OpenStore from "@/Pages/Store/OpenStore/OpenStore";
import Info from "@/Pages/Store/Info/Info";

import SellerOverview from "@/Pages/Seller/SellerOverview/SellerOverview";
import MyListings from "@/Pages/Seller/MyListings/MyListings";
import ListingEditor from "@/Pages/Seller/ListingEditor/ListingEditor";
import SellerOrders from "@/Pages/Seller/SellerOrders/SellerOrders";
import StoreSettings from "@/Pages/Seller/StoreSettings/StoreSettings";
import Withdrawal from "@/Pages/Seller/Withdrawal/Withdrawal";

import Dashboard from "@/Pages/Admin/Dashboard/Dashboard";
import ListingReview from "@/Pages/Admin/ListingReview/ListingReview";
import AdminGames from "@/Pages/Admin/AdminGames/AdminGames";
import AdminPlatforms from "@/Pages/Admin/AdminPlatforms/AdminPlatforms";
import AdminUsers from "@/Pages/Admin/AdminUsers/AdminUsers";
import AdminWithdrawals from "@/Pages/Admin/Withdrawals/Withdrawals";

import PageNotFound from "@/Pages/Error/PageNotFound";

const protect = (element, options) => <ProtectedRoute {...options}>{element}</ProtectedRoute>;

const router = createBrowserRouter([
  {
    element: <AppProviders />, // semua halaman berada di dalam provider (auth, bahasa, keranjang, ...)
    children: [
      {
        // ---------- Toko (publik + butuh login untuk beberapa halaman) ----------
        element: <StoreTemplate />,
        children: [
          { path: "/", element: <Home /> },
          { path: "/games", element: <Games /> },
          { path: "/games/:id", element: <GameDetail /> },
          { path: "/market", element: <Market /> },
          { path: "/market/:id", element: <ListingDetail /> },
          { path: "/accessories", element: <Accessories /> },
          { path: "/stores/:id", element: <StoreProfile /> },
          { path: "/wishlist", element: protect(<Wishlist />) },
          { path: "/cart", element: protect(<Cart />) },
          { path: "/checkout", element: protect(<Checkout />) },
          { path: "/orders", element: protect(<Orders />) },
          { path: "/sell/open", element: protect(<OpenStore />) },
          { path: "/stores/:id", element: <StoreProfile /> },
          { path: "/info", element: <Info /> },
          { path: "/wishlist", element: protect(<Wishlist />) },
        ],
      },

      // ---------- Login & registrasi ----------
      {
        element: <AuthTemplate />,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/register", element: <Register /> },
          { path: "/forgot-password", element: <ForgotPassword /> },
          { path: "/reset-password", element: <ResetPassword /> },
          { path: "/verify-email", element: <VerifyEmail /> },
        ],
      },

      // ---------- Panel Penjual (user yang sudah punya toko) ----------
      {
        path: "/seller",
        element: protect(<DashboardTemplate area="seller" />, { requireStore: true }),
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: "overview", element: <SellerOverview /> },
          { path: "listings", element: <MyListings /> },
          { path: "listings/new", element: <ListingEditor /> },
          { path: "listings/:id/edit", element: <ListingEditor /> },
          { path: "orders", element: <SellerOrders /> },
          { path: "withdrawal", element: <Withdrawal /> },
          { path: "store", element: <StoreSettings /> },
        ],
      },

      // ---------- Panel Admin ----------
      {
        path: "/admin",
        element: protect(<DashboardTemplate area="admin" />, { adminOnly: true }),
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "dashboard", element: <Dashboard /> },
          { path: "review", element: <ListingReview /> },
          { path: "games", element: <AdminGames /> },
          { path: "platforms", element: <AdminPlatforms /> },
          { path: "users", element: <AdminUsers /> },
          { path: "withdrawals", element: <AdminWithdrawals /> },
        ],
      },

      { path: "*", element: <PageNotFound /> },
    ],
  },
]);

export default router;
