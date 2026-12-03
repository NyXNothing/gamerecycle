import Spinner from "@/Components/Atoms/Spinner";

const PageLoader = () => (
  <div className="flex justify-center py-16 text-brand">
    <Spinner size={32} />
  </div>
);

export default PageLoader;
