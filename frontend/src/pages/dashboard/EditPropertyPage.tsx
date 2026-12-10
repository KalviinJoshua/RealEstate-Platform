import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Building2, ExternalLink, Power } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Modal,
  type BadgeVariant,
} from "../../components/common/index.ts";
import {
  PropertyForm,
  PropertyImageManager,
} from "../../components/property/index.ts";
import { isApiRequestError, isRequestCanceled } from "../../services/api.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Property, PropertyImage, PropertyStatus } from "../../types/property.ts";
import {
  formatPropertyStatusLabel,
  getSafePropertyApiErrorMessage,
  isValidMongoObjectId,
} from "../../utils/propertyFormat.ts";
import {
  buildUpdatePropertyPayload,
  parsePropertyMutationError,
  propertyToFormValues,
  type PropertyFormValues,
} from "../../utils/propertyValidation.ts";

const STATUS_BADGE_VARIANT: Record<PropertyStatus, BadgeVariant> = {
  available: "success",
  sold: "primary",
  rented: "warning",
  inactive: "neutral",
};

export const EditPropertyPage = () => {
  const { id } = useParams<{ id: string }>();
  const trimmedId = id?.trim() ?? "";
  const isValidId = isValidMongoObjectId(trimmedId);

  const [property, setProperty] = useState<Property | null>(null);
  const [formValues, setFormValues] = useState<PropertyFormValues | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isValidId);
  const [loadErrorState, setLoadErrorState] = useState<{
    kind: "forbidden" | "not_found" | "error";
    message: string;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    variant: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const loadRequestIdRef = useRef(0);
  const mutatingRef = useRef(false);

  const fetchOwnerProperty = useCallback(
    async (signal?: AbortSignal) => {
      if (!isValidId) {
        setIsLoading(false);
        return;
      }

      const requestId = loadRequestIdRef.current + 1;
      loadRequestIdRef.current = requestId;
      setIsLoading(true);
      setLoadErrorState(null);

      try {
        const response = await propertyService.getMyPropertyById(trimmedId, {
          signal,
        });
        if (loadRequestIdRef.current !== requestId) {
          return;
        }
        setProperty(response.property);
        setFormValues(propertyToFormValues(response.property));
      } catch (error) {
        if (loadRequestIdRef.current !== requestId || isRequestCanceled(error)) {
          return;
        }
        if (isApiRequestError(error) && error.status === 403) {
          setLoadErrorState({
            kind: "forbidden",
            message: "You do not have permission to edit this property.",
          });
          return;
        }
        if (isApiRequestError(error) && error.status === 404) {
          setLoadErrorState({
            kind: "not_found",
            message: "This property listing could not be found.",
          });
          return;
        }
        setLoadErrorState({
          kind: "error",
          message: getSafePropertyApiErrorMessage(
            error,
            "Unable to load property details."
          ),
        });
      } finally {
        if (loadRequestIdRef.current === requestId) {
          setIsLoading(false);
        }
      }
    },
    [isValidId, trimmedId]
  );

  useEffect(() => {
    const previousTitle = document.title;
    document.title = property?.title
      ? `Edit ${property.title} | RealEstate Platform`
      : "Edit Property | RealEstate Platform";
    return () => {
      document.title = previousTitle;
    };
  }, [property?.title]);

  useEffect(() => {
    setProperty(null);
    setFormValues(null);
    setSaveMessage(null);

    if (!isValidId) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    void fetchOwnerProperty(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchOwnerProperty, isValidId]);

  if (!isValidId) {
    return (
      <EmptyState
        icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
        title="Invalid property identifier"
        description="The property ID in this URL is not valid."
        action={
          <Link to="/dashboard/properties">
            <Button
              variant="primary"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Return to My Properties
            </Button>
          </Link>
        }
      />
    );
  }

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading property editor"
        className="space-y-6"
      >
        <LoadingSkeleton className="h-10 w-64" />
        <LoadingSkeleton className="h-72 w-full rounded-xl" />
        <LoadingSkeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (loadErrorState) {
    if (loadErrorState.kind === "forbidden" || loadErrorState.kind === "not_found") {
      return (
        <EmptyState
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          title={
            loadErrorState.kind === "forbidden"
              ? "Access denied"
              : "Property not found"
          }
          description={loadErrorState.message}
          action={
            <Link to="/dashboard/properties">
              <Button
                variant="primary"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Return to My Properties
              </Button>
            </Link>
          }
        />
      );
    }

    return (
      <div className="space-y-4">
        <ErrorState
          title="Unable to load property"
          message={loadErrorState.message}
          onRetry={() => void fetchOwnerProperty()}
        />
        <div className="text-center">
          <Link
            to="/dashboard/properties"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to My Properties</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!property || !formValues) {
    return null;
  }

  const isDirty = buildUpdatePropertyPayload(formValues, property) !== null;

  const handleUpdateSubmit = async (values: PropertyFormValues) => {
    if (mutatingRef.current || isSaving) {
      return;
    }

    const updatePayload = buildUpdatePropertyPayload(values, property);
    if (!updatePayload) {
      setSaveMessage({
        variant: "info",
        text: "No changes to save.",
      });
      return;
    }

    mutatingRef.current = true;
    setIsSaving(true);
    setSaveMessage(null);

    try {
      const response = await propertyService.updateProperty(
        property._id,
        updatePayload
      );
      setProperty(response.property);
      setFormValues(propertyToFormValues(response.property));
      setSaveMessage({
        variant: "success",
        text: "Property details updated successfully.",
      });
    } catch (error) {
      const parsed = parsePropertyMutationError(error, {
        fallback: "Unable to save property updates. Please try again.",
        timeoutMessage:
          "Save request timed out. Refresh this page to check whether your changes were applied before retrying.",
      });
      setSaveMessage({
        variant: "error",
        text: parsed.message,
      });
    } finally {
      mutatingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleImagesUpdated = (nextImages: PropertyImage[]) => {
    setProperty((prev) => (prev ? { ...prev, images: nextImages } : prev));
  };

  const handleConfirmDeactivate = async () => {
    if (mutatingRef.current || isDeactivating) {
      return;
    }

    mutatingRef.current = true;
    setIsDeactivating(true);
    setSaveMessage(null);

    try {
      const response = await propertyService.deleteProperty(property._id);
      setProperty(response.property);
      setFormValues(propertyToFormValues(response.property));
      setIsDeactivateModalOpen(false);
      setSaveMessage({
        variant: "success",
        text: "Property deactivated and removed from public search.",
      });
    } catch (error) {
      const parsed = parsePropertyMutationError(error, {
        fallback: "Unable to deactivate this property.",
      });
      setIsDeactivateModalOpen(false);
      setSaveMessage({
        variant: "error",
        text: parsed.message,
      });
    } finally {
      mutatingRef.current = false;
      setIsDeactivating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-primary">
              Edit Property
            </h1>
            <Badge variant={STATUS_BADGE_VARIANT[property.status]}>
              {formatPropertyStatusLabel(property.status)}
            </Badge>
          </div>
          <p className="text-sm text-secondary">{property.title}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {property.status === "available" && (
            <Link to={`/properties/${encodeURIComponent(property._id)}`}>
              <Button
                variant="outline"
                size="sm"
                leftIcon={
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                }
              >
                View Public Listing
              </Button>
            </Link>
          )}

          <Link to="/dashboard/properties">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Return to My Properties
            </Button>
          </Link>
        </div>
      </div>

      {saveMessage && (
        <Alert
          variant={saveMessage.variant}
          onDismiss={() => setSaveMessage(null)}
        >
          {saveMessage.text}
        </Alert>
      )}

      {/* Image Management */}
      <PropertyImageManager
        propertyId={property._id}
        propertyStatus={property.status}
        images={property.images}
        onImagesUpdated={handleImagesUpdated}
        onRefreshProperty={() => fetchOwnerProperty()}
      />

      {/* Property Details Form */}
      <PropertyForm
        mode="edit"
        values={formValues}
        onChange={(next) => {
          setFormValues(next);
          if (saveMessage) setSaveMessage(null);
        }}
        onSubmit={handleUpdateSubmit}
        isSubmitting={isSaving}
        isDirty={isDirty}
        hadInitialBedrooms={typeof property.bedrooms === "number"}
        hadInitialBathrooms={typeof property.bathrooms === "number"}
        secondaryAction={
          <Link to="/dashboard/properties">
            <Button type="button" variant="outline" disabled={isSaving}>
              Cancel
            </Button>
          </Link>
        }
      />

      {/* Soft Deactivation */}
      {property.status !== "inactive" && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-base text-error">
              Deactivate Property Listing
            </CardTitle>
            <CardDescription>
              Deactivating sets status to Inactive and removes the listing from
              public search while preserving photos and existing appointments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={isSaving || isDeactivating}
              onClick={() => setIsDeactivateModalOpen(true)}
              leftIcon={<Power className="h-4 w-4" aria-hidden="true" />}
            >
              Deactivate Property
            </Button>
          </CardContent>
        </Card>
      )}

      <Modal
        isOpen={isDeactivateModalOpen}
        onClose={() => {
          if (!isDeactivating) setIsDeactivateModalOpen(false);
        }}
        title="Deactivate Property"
        description={property.title}
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isDeactivating}
              onClick={() => setIsDeactivateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isDeactivating}
              onClick={() => void handleConfirmDeactivate()}
            >
              {isDeactivating ? "Deactivating..." : "Deactivate Property"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-secondary">
          Are you sure you want to deactivate this property? It will no longer
          appear in public search results, while existing property details,
          photos, and appointment records remain preserved.
        </p>
      </Modal>
    </div>
  );
};
