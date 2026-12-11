import { useState } from "react";
import { FaBoxOpen } from "react-icons/fa";

export default function ProductImage({ product, className }) {
  const [failedUrl, setFailedUrl] = useState(null);
  if (product.image && product.image !== failedUrl) {
    return <img src={product.image} alt={product.name} className={className} loading="lazy"
      referrerPolicy="no-referrer" onError={() => setFailedUrl(product.image)} />;
  }
  return <div className={`grid place-items-center bg-slate-100 text-4xl text-slate-400 ${className}`} aria-hidden="true"><FaBoxOpen /></div>;
}
