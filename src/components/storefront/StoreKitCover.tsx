import React from 'react';
import { Layers } from 'lucide-react';
import { ProductKitProduct } from '../../types';
import { StoreProductImage } from './StoreProductImage';

interface StoreKitCoverProps {
  kitName: string;
  products: Array<Pick<ProductKitProduct, 'id' | 'name' | 'thumbnail_url'>>;
  aspectRatio?: string;
  className?: string;
}

/**
 * Renders a visual cover for a product kit by reusing the existing cover images
 * of its included products.
 */
export const StoreKitCover: React.FC<StoreKitCoverProps> = ({
  kitName,
  products,
  aspectRatio = 'aspect-[4/3]',
  className = '',
}) => {
  const images = products
    .filter((p) => Boolean(p.thumbnail_url))
    .slice(0, 3);

  if (images.length === 0) {
    return (
      <div
        className={`relative overflow-hidden ${aspectRatio} ${className} bg-[#f5effa] flex flex-col items-center justify-center p-4 text-center text-[#7859a8]`}
      >
        <Layers className="w-8 h-8 mb-1.5 opacity-80" />
        <span className="text-[11px] font-black uppercase tracking-wider">
          Kit com {products.length} {products.length === 1 ? 'material' : 'materiais'}
        </span>
      </div>
    );
  }

  if (images.length === 1) {
    return (
      <StoreProductImage
        src={images[0].thumbnail_url}
        alt={kitName}
        aspectRatio={aspectRatio}
        containerClassName={className}
        className="w-full h-full object-cover"
      />
    );
  }

  if (images.length === 2) {
    return (
      <div className={`relative overflow-hidden ${aspectRatio} ${className} bg-[#f5effa] grid grid-cols-2 gap-1 p-1`}>
        {images.map((item) => (
          <div key={item.id} className="relative overflow-hidden rounded-lg h-full">
            <StoreProductImage
              src={item.thumbnail_url}
              alt={item.name}
              aspectRatio="h-full w-full"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${aspectRatio} ${className} bg-[#f5effa] grid grid-cols-3 gap-1 p-1`}>
      <div className="col-span-2 relative overflow-hidden rounded-lg h-full">
        <StoreProductImage
          src={images[0].thumbnail_url}
          alt={images[0].name}
          aspectRatio="h-full w-full"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="col-span-1 grid grid-rows-2 gap-1 h-full">
        {images.slice(1, 3).map((item) => (
          <div key={item.id} className="relative overflow-hidden rounded-lg h-full">
            <StoreProductImage
              src={item.thumbnail_url}
              alt={item.name}
              aspectRatio="h-full w-full"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
};
