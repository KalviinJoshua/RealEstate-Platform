import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { cn } from "../../utils/cn.ts";
import {
  MAX_PROPERTY_IMAGES,
  validateSelectedImageFiles,
} from "../../utils/propertyValidation.ts";
import { Alert, Button } from "../common/index.ts";

export interface PropertyImageUploaderProps {
  existingCount: number;
  selectedFiles: File[];
  onSelectedFilesChange: (files: File[]) => void;
  onUpload?: () => Promise<void> | void;
  isUploading?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  uploadButtonLabel?: string;
  className?: string;
}

const formatFileSizeMB = (bytes: number): string => {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const PropertyImageUploader = ({
  existingCount,
  selectedFiles,
  onSelectedFilesChange,
  onUpload,
  isUploading = false,
  disabled = false,
  disabledReason,
  uploadButtonLabel = "Upload Selected Images",
  className,
}: PropertyImageUploaderProps) => {
  const [selectionErrors, setSelectionErrors] = useState<string[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [previews, setPreviews] = useState<Array<{ file: File; url: string }>>(
    []
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const remainingCapacity = Math.max(
    0,
    MAX_PROPERTY_IMAGES - existingCount - selectedFiles.length
  );
  const totalSlotsRemaining = Math.max(0, MAX_PROPERTY_IMAGES - existingCount);
  const isInputDisabled =
    disabled || isUploading || totalSlotsRemaining === 0 || remainingCapacity === 0;

  useEffect(() => {
    const nextPreviews = selectedFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setPreviews(nextPreviews);

    return () => {
      for (const item of nextPreviews) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, [selectedFiles]);

  const handleIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled || isUploading) {
      return;
    }

    const result = validateSelectedImageFiles(
      Array.from(fileList),
      existingCount,
      selectedFiles
    );

    setSelectionErrors(result.errors);
    if (result.accepted.length > 0) {
      onSelectedFilesChange([...selectedFiles, ...result.accepted]);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleIncomingFiles(event.target.files);
    event.target.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isInputDisabled) {
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragActive(false);
    if (!isInputDisabled) {
      handleIncomingFiles(event.dataTransfer.files);
    }
  };

  const handleRemoveFile = (indexToRemove: number) => {
    if (isUploading) return;
    setSelectionErrors([]);
    onSelectedFilesChange(
      selectedFiles.filter((_, index) => index !== indexToRemove)
    );
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
        <span>
          Supported formats: <strong className="text-primary">JPEG, PNG, WebP</strong>{" "}
          &bull; Max <strong className="text-primary">5 MB</strong> per image
        </span>
        <span className="font-medium text-primary tabular-nums">
          {existingCount + selectedFiles.length} / {MAX_PROPERTY_IMAGES} slots
          used ({remainingCapacity} remaining)
        </span>
      </div>

      {disabledReason && (
        <Alert variant="warning">{disabledReason}</Alert>
      )}

      {selectionErrors.length > 0 && (
        <Alert
          variant="error"
          onDismiss={() => setSelectionErrors([])}
        >
          <ul className="list-disc space-y-1 pl-4">
            {selectionErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors",
          isDragActive
            ? "border-accent bg-blue-50/70"
            : "border-border bg-background/60",
          isInputDisabled && "opacity-60"
        )}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-accent">
          <UploadCloud className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="mt-3 text-sm font-medium text-primary">
          {totalSlotsRemaining === 0
            ? "Maximum of 4 property images reached"
            : remainingCapacity === 0
              ? "All remaining image slots are queued for upload"
              : "Drag and drop property images here, or select files"}
        </p>

        <p className="mt-1 text-xs text-secondary">
          {totalSlotsRemaining > 0
            ? `You can select up to ${remainingCapacity} more image${remainingCapacity === 1 ? "" : "s"}.`
            : "Delete an existing image to upload a replacement."}
        </p>

        <div className="mt-4">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={isInputDisabled}
            onChange={handleFileInputChange}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-primary shadow-2xs transition-colors",
              isInputDisabled
                ? "pointer-events-none opacity-50"
                : "cursor-pointer hover:bg-slate-50 focus-within:ring-2 focus-within:ring-accent"
            )}
          >
            <ImagePlus className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Choose Images</span>
          </label>
        </div>
      </div>

      {previews.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-primary">
            Selected images ready to upload ({previews.length})
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {previews.map((item, index) => (
              <div
                key={`${item.file.name}-${item.file.lastModified}-${index}`}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div className="aspect-[16/10] w-full bg-slate-100">
                  <img
                    src={item.url}
                    alt={`Selected preview: ${item.file.name}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-primary">
                      {item.file.name}
                    </p>
                    <p className="text-[11px] text-secondary">
                      {formatFileSizeMB(item.file.size)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => handleRemoveFile(index)}
                    aria-label={`Remove ${item.file.name}`}
                    className="shrink-0 rounded-lg p-1.5 text-secondary transition-colors hover:bg-red-50 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {onUpload && (
            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploading}
                onClick={() => onSelectedFilesChange([])}
              >
                Clear Selection
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={isUploading}
                disabled={disabled}
                onClick={() => void onUpload()}
                leftIcon={
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                }
              >
                {isUploading ? "Uploading images..." : uploadButtonLabel}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
