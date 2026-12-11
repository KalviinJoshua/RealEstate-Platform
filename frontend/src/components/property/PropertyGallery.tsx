import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Expand,
  Images,
} from "lucide-react";
import type { PropertyImage, PropertyType } from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import {
  formatPropertyTypeLabel,
  getSafeImageUrl,
} from "../../utils/propertyFormat.ts";
import { Modal } from "../common/index.ts";

export interface PropertyGalleryProps {
  images: PropertyImage[];
  title: string;
  propertyType: PropertyType;
  className?: string;
}

const MAX_GALLERY_IMAGES = 4;

interface ValidatedImageItem {
  key: string;
  url: string;
}

export const PropertyGallery = ({
  images,
  title,
  propertyType,
  className,
}: PropertyGalleryProps) => {
  const boundedImages: ValidatedImageItem[] = images
    .slice(0, MAX_GALLERY_IMAGES)
    .map((img, index) => {
      const safeUrl = getSafeImageUrl(img?.url);
      if (!safeUrl) {
        return null;
      }
      return {
        key: img.fileId || `${safeUrl}-${index}`,
        url: safeUrl,
      };
    })
    .filter((item): item is ValidatedImageItem => item !== null);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedKeys, setFailedKeys] = useState<Record<string, true>>({});
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const safeIndex =
    boundedImages.length === 0
      ? 0
      : Math.min(selectedIndex, boundedImages.length - 1);

  const activeImage = boundedImages[safeIndex] ?? null;
  const activeImageFailed = activeImage
    ? Boolean(failedKeys[activeImage.key])
    : false;
  const hasMultipleImages = boundedImages.length > 1;
  const propertyTypeLabel = formatPropertyTypeLabel(propertyType);

  const handlePrevious = useCallback(() => {
    if (boundedImages.length <= 1) {
      return;
    }
    setSelectedIndex((prev) =>
      prev <= 0 ? boundedImages.length - 1 : prev - 1
    );
  }, [boundedImages.length]);

  const handleNext = useCallback(() => {
    if (boundedImages.length <= 1) {
      return;
    }
    setSelectedIndex((prev) =>
      prev >= boundedImages.length - 1 ? 0 : prev + 1
    );
  }, [boundedImages.length]);

  useEffect(() => {
    if (!isViewerOpen || !hasMultipleImages) {
      return;
    }

    const handleModalArrowKeys = (event: globalThis.KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    };

    document.addEventListener("keydown", handleModalArrowKeys);
    return () => {
      document.removeEventListener("keydown", handleModalArrowKeys);
    };
  }, [isViewerOpen, hasMultipleImages, handlePrevious, handleNext]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!hasMultipleImages) {
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  };

  const markImageFailed = (key: string) => {
    setFailedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const renderFallback = (compact = false) => (
    <div
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-2.5 bg-slate-100 px-6 text-center",
        compact && "gap-1 px-2"
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-xl border border-border bg-surface text-secondary shadow-2xs",
          compact ? "h-8 w-8" : "h-14 w-14"
        )}
      >
        <Building2
          className={compact ? "h-4 w-4" : "h-7 w-7"}
          aria-hidden="true"
        />
      </div>
      {!compact && (
        <>
          <p className="text-sm font-semibold text-primary">
            {propertyTypeLabel}
          </p>
          <p className="text-xs text-secondary">
            {boundedImages.length === 0
              ? "No photos uploaded for this property"
              : "Photo preview unavailable"}
          </p>
        </>
      )}
    </div>
  );

  return (
    <section
      aria-label="Property photo gallery"
      onKeyDown={handleKeyDown}
      className={cn("space-y-3", className)}
    >
      {/* Primary Image Viewport */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-slate-100 shadow-xs sm:aspect-[16/9]">
        {activeImage && !activeImageFailed ? (
          <img
            src={activeImage.url}
            alt={`${title} — photo ${safeIndex + 1} of ${boundedImages.length}`}
            decoding="async"
            onError={() => markImageFailed(activeImage.key)}
            className="h-full w-full object-cover"
          />
        ) : (
          renderFallback(false)
        )}

        {/* Top Image Count & Enlarge Trigger */}
        {boundedImages.length > 0 && (
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <Images className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {safeIndex + 1} / {boundedImages.length}
              </span>
            </span>

            {!activeImageFailed && (
              <button
                type="button"
                onClick={() => setIsViewerOpen(true)}
                aria-label={`Open enlarged view for photo ${safeIndex + 1} of ${boundedImages.length}`}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View larger</span>
              </button>
            )}
          </div>
        )}

        {/* Previous / Next Controls */}
        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={handlePrevious}
              aria-label="Previous property image"
              className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-surface/90 text-primary shadow-sm transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next property image"
              className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-surface/90 text-primary shadow-sm transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails (only when multiple images exist) */}
      {hasMultipleImages && (
        <div
          role="list"
          aria-label="Property image thumbnails"
          className="grid grid-cols-4 gap-2.5 sm:gap-3"
        >
          {boundedImages.map((image, index) => {
            const isSelected = index === safeIndex;
            const isBroken = Boolean(failedKeys[image.key]);

            return (
              <div key={image.key} role="listitem">
                <button
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Select photo ${index + 1} of ${boundedImages.length}`}
                  aria-current={isSelected ? "true" : undefined}
                  className={cn(
                    "relative aspect-[16/10] w-full overflow-hidden rounded-xl border-2 bg-slate-100 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                    isSelected
                      ? "border-accent shadow-xs"
                      : "border-transparent opacity-80 hover:opacity-100"
                  )}
                >
                  {!isBroken ? (
                    <img
                      src={image.url}
                      alt={`${title} thumbnail ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      onError={() => markImageFailed(image.key)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    renderFallback(true)
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Enlarged Image Viewer Modal */}
      <Modal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        title={title}
        description={
          boundedImages.length > 0
            ? `Photo ${safeIndex + 1} of ${boundedImages.length}`
            : undefined
        }
        size="lg"
      >
        <div
          onKeyDown={handleKeyDown}
          tabIndex={-1}
          className="space-y-4 focus:outline-none"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-slate-100">
            {activeImage && !activeImageFailed ? (
              <img
                src={activeImage.url}
                alt={`${title} — enlarged photo ${safeIndex + 1} of ${boundedImages.length}`}
                decoding="async"
                onError={() => markImageFailed(activeImage.key)}
                className="h-full w-full object-contain bg-slate-950/95"
              />
            ) : (
              renderFallback(false)
            )}
          </div>

          {hasMultipleImages && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevious}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-primary transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-medium text-secondary">
                {safeIndex + 1} of {boundedImages.length}
              </span>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-primary transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </Modal>
    </section>
  );
};
