import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import { propertyService } from "../../services/propertyService.ts";
import type { PropertyImage, PropertyStatus } from "../../types/property.ts";
import { cn } from "../../utils/cn.ts";
import { getSafeImageUrl } from "../../utils/propertyFormat.ts";
import {
  MAX_PROPERTY_IMAGES,
  parsePropertyMutationError,
} from "../../utils/propertyValidation.ts";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
} from "../common/index.ts";
import { PropertyImageUploader } from "./PropertyImageUploader.tsx";

export interface PropertyImageManagerProps {
  propertyId: string;
  propertyStatus: PropertyStatus;
  images: PropertyImage[];
  onImagesUpdated: (nextImages: PropertyImage[]) => void;
  onRefreshProperty: () => Promise<void> | void;
}

export const PropertyImageManager = ({
  propertyId,
  propertyStatus,
  images,
  onImagesUpdated,
  onRefreshProperty,
}: PropertyImageManagerProps) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [failedFileIds, setFailedFileIds] = useState<Record<string, true>>({});
  const [pendingDeleteImage, setPendingDeleteImage] =
    useState<PropertyImage | null>(null);
  const [draggedFileId, setDraggedFileId] = useState<string | null>(null);

  const [isMutating, setIsMutating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [showRefreshPrompt, setShowRefreshPrompt] = useState(false);

  const mutatingRef = useRef(false);

  const runMutation = async (
    kind: "upload" | "reorder" | "delete",
    task: () => Promise<void>
  ) => {
    if (mutatingRef.current || isMutating) {
      return;
    }

    mutatingRef.current = true;
    setIsMutating(true);
    if (kind === "upload") setIsUploading(true);
    if (kind === "delete") setIsDeleting(true);
    setActionError(null);
    setActionSuccess(null);
    setShowRefreshPrompt(false);

    try {
      await task();
    } finally {
      mutatingRef.current = false;
      setIsMutating(false);
      setIsUploading(false);
      setIsDeleting(false);
    }
  };

  const handleUploadSelected = async () => {
    if (selectedFiles.length === 0) {
      return;
    }

    await runMutation("upload", async () => {
      try {
        const response = await propertyService.uploadPropertyImages(
          propertyId,
          selectedFiles
        );
        onImagesUpdated(response.images);
        setSelectedFiles([]);
        setActionSuccess(
          `${response.images.length === 1 ? "Image" : "Images"} uploaded successfully.`
        );
      } catch (error) {
        const parsed = parsePropertyMutationError(error, {
          fallback: "Unable to upload images. Please try again.",
          timeoutMessage:
            "Image upload timed out. Refresh the property to verify whether the images were saved before retrying.",
        });
        setActionError(parsed.message);
        if (parsed.isConflict || parsed.isTimeout) {
          setShowRefreshPrompt(true);
        }
      }
    });
  };

  const handleReorder = async (nextOrderedFileIds: string[]) => {
    if (
      nextOrderedFileIds.length !== images.length ||
      nextOrderedFileIds.length <= 1
    ) {
      return;
    }

    await runMutation("reorder", async () => {
      try {
        const response = await propertyService.reorderPropertyImages(
          propertyId,
          nextOrderedFileIds
        );
        onImagesUpdated(response.images);
        setActionSuccess("Image order updated.");
      } catch (error) {
        const parsed = parsePropertyMutationError(error, {
          fallback: "Unable to reorder images. Please try again.",
          timeoutMessage:
            "Image reorder timed out. Refresh the property to check the current image order.",
        });
        setActionError(parsed.message);
        if (parsed.isConflict || parsed.isTimeout) {
          setShowRefreshPrompt(true);
        }
      }
    });
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    if (
      toIndex < 0 ||
      toIndex >= images.length ||
      fromIndex === toIndex ||
      isMutating
    ) {
      return;
    }
    const nextIds = images.map((img) => img.fileId);
    const [moved] = nextIds.splice(fromIndex, 1);
    nextIds.splice(toIndex, 0, moved);
    void handleReorder(nextIds);
  };

  const handleSetAsCover = (index: number) => {
    if (index <= 0 || index >= images.length || isMutating) {
      return;
    }
    const nextIds = images.map((img) => img.fileId);
    const [chosen] = nextIds.splice(index, 1);
    nextIds.unshift(chosen);
    void handleReorder(nextIds);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteImage) {
      return;
    }
    const targetFileId = pendingDeleteImage.fileId;

    await runMutation("delete", async () => {
      try {
        const response = await propertyService.deletePropertyImage(
          propertyId,
          targetFileId
        );
        onImagesUpdated(response.images);
        setPendingDeleteImage(null);
        setActionSuccess("Image removed from listing.");
      } catch (error) {
        const parsed = parsePropertyMutationError(error, {
          fallback: "Unable to delete this image. Please try again.",
          timeoutMessage:
            "Image deletion timed out. Refresh the property to check whether the image was removed.",
        });
        setPendingDeleteImage(null);
        setActionError(parsed.message);
        if (parsed.isConflict || parsed.isTimeout || parsed.isNotFound) {
          setShowRefreshPrompt(true);
        }
      }
    });
  };

  const isInactive = propertyStatus === "inactive";

  return (
    <Card>
      <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <CardTitle>Property Images</CardTitle>
          <CardDescription>
            Manage up to {MAX_PROPERTY_IMAGES} photos. The first image is used
            as the cover photo on search and property cards.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge variant="neutral">
            {images.length} / {MAX_PROPERTY_IMAGES} uploaded
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isMutating}
            onClick={() => void onRefreshProperty()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Refresh
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {actionError && (
          <Alert
            variant="error"
            onDismiss={() => {
              setActionError(null);
              setShowRefreshPrompt(false);
            }}
          >
            <div className="space-y-2">
              <p>{actionError}</p>
              {showRefreshPrompt && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowRefreshPrompt(false);
                    void onRefreshProperty();
                  }}
                  leftIcon={
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  }
                >
                  Refresh Property Images
                </Button>
              )}
            </div>
          </Alert>
        )}

        {actionSuccess && (
          <Alert variant="success" onDismiss={() => setActionSuccess(null)}>
            {actionSuccess}
          </Alert>
        )}

        {images.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {images.map((image, index) => {
              const safeUrl = getSafeImageUrl(image.url);
              const isBroken = !safeUrl || Boolean(failedFileIds[image.fileId]);
              const isCover = index === 0;

              return (
                <div
                  key={image.fileId}
                  draggable={!isMutating && images.length > 1}
                  onDragStart={() => setDraggedFileId(image.fileId)}
                  onDragOver={(event) => {
                    if (draggedFileId && draggedFileId !== image.fileId) {
                      event.preventDefault();
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (!draggedFileId || draggedFileId === image.fileId) {
                      setDraggedFileId(null);
                      return;
                    }
                    const fromIdx = images.findIndex(
                      (item) => item.fileId === draggedFileId
                    );
                    setDraggedFileId(null);
                    if (fromIdx !== -1) {
                      handleMove(fromIdx, index);
                    }
                  }}
                  onDragEnd={() => setDraggedFileId(null)}
                  className={cn(
                    "flex flex-col overflow-hidden rounded-xl border bg-surface transition-shadow",
                    isCover ? "border-accent shadow-xs" : "border-border",
                    draggedFileId === image.fileId && "opacity-60"
                  )}
                >
                  <div className="relative aspect-[16/10] w-full bg-slate-100">
                    {!isBroken && safeUrl ? (
                      <img
                        src={safeUrl}
                        alt={`Property photo ${index + 1}`}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedFileIds((prev) => ({
                            ...prev,
                            [image.fileId]: true,
                          }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-secondary">
                        <Building2 className="h-6 w-6" aria-hidden="true" />
                        <span className="text-xs">Image preview unavailable</span>
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {isCover ? (
                        <Badge variant="primary">Cover Image</Badge>
                      ) : (
                        <Badge variant="neutral">Photo {index + 1}</Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isMutating || index === 0}
                        onClick={() => handleMove(index, index - 1)}
                        aria-label={`Move photo ${index + 1} earlier`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-primary transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={isMutating || index === images.length - 1}
                        onClick={() => handleMove(index, index + 1)}
                        aria-label={`Move photo ${index + 1} later`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-primary transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      {!isCover && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          onClick={() => handleSetAsCover(index)}
                          leftIcon={
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                          }
                        >
                          Set as Cover
                        </Button>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => setPendingDeleteImage(image)}
                      leftIcon={
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                      className="text-error hover:bg-red-50 hover:text-error"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-6 text-center text-sm text-secondary">
            No images uploaded yet. Add up to {MAX_PROPERTY_IMAGES} photos
            below.
          </p>
        )}

        <div className="border-t border-border pt-5">
          <PropertyImageUploader
            existingCount={images.length}
            selectedFiles={selectedFiles}
            onSelectedFilesChange={setSelectedFiles}
            onUpload={handleUploadSelected}
            isUploading={isUploading}
            disabled={isMutating || isInactive}
            disabledReason={
              isInactive
                ? "Inactive properties cannot accept new image uploads. Set the property status to Available, Sold, or Rented first."
                : undefined
            }
          />
        </div>
      </CardContent>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingDeleteImage)}
        onClose={() => {
          if (!isDeleting) setPendingDeleteImage(null);
        }}
        title="Delete Property Image"
        description="Removing this image deletes it from this property listing."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setPendingDeleteImage(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isDeleting}
              onClick={() => void handleConfirmDelete()}
            >
              {isDeleting ? "Deleting..." : "Delete Image"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Are you sure you want to remove this photo from your listing? If this
          was your cover photo, the next remaining image will automatically
          become the cover photo.
        </p>
      </Modal>
    </Card>
  );
};
