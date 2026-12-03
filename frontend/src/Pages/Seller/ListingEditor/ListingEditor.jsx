import { Navigate, useNavigate, useParams } from "react-router-dom";
import Heading from "@/Components/Atoms/Heading";
import ErrorState from "@/Components/Molecules/ErrorState";
import PageLoader from "@/Components/Molecules/PageLoader";
import ListingForm from "@/Components/Organisms/ListingForm";
import { useLanguage } from "@/Contexts/LanguageContext";
import { useToast } from "@/Contexts/ToastContext";
import useFetch from "@/Hooks/useFetch";
import { createListing, getMyListings, updateListing } from "@/Services/sellerService";

// Satu halaman untuk dua keperluan: /seller/listings/new (tambah) dan /seller/listings/:id/edit (ubah).
const ListingEditor = () => {
  const { id } = useParams();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const { data, loading, error, reload } = useFetch(() => (id ? getMyListings() : Promise.resolve(null)), [id]);

  if (id && loading) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const listing = id ? data.items.find((item) => item.id === Number(id)) : null;
  if (id && !listing) return <Navigate to="/seller/listings" replace />;

  const handleSubmit = async (formData) => {
    if (listing) await updateListing(listing.id, formData);
    else await createListing(formData);

    toast.success(t(listing ? "seller.updated" : "seller.created"));
    navigate("/seller/listings");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Heading as="h1">{t(listing ? "seller.editItem" : "seller.addItem")}</Heading>
      <ListingForm initial={listing} onSubmit={handleSubmit} submitLabel={t(listing ? "common.saveChanges" : "seller.publish")} />
    </div>
  );
};

export default ListingEditor;
