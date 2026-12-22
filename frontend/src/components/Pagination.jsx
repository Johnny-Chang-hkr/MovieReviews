import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

const Pagination = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  return (
    <nav className="join flex justify-center mt-8" aria-label="Pagination">
      <button
        className="join-item btn"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="join-item btn btn-disabled no-animation">
        Page {page} of {totalPages}
      </span>
      <button
        className="join-item btn"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRightIcon className="size-4" />
      </button>
    </nav>
  );
};

export default Pagination;
