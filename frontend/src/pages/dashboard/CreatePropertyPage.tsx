import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Edit3, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/common/index.ts";
import {
  PropertyForm,
  PropertyImageUploader,
} from "../../components/property/index.ts";
import { propertyService } from "../../services/propertyService.ts";
import type { Property } from "../../types/property.ts";
import {
  buildCreatePropertyPayload,
  createEmptyPropertyFormValues,
  parsePropertyMutationError,
  type PropertyFormValues,
} from "../../utils/propertyValidation.ts";

export const CreatePropertyPage = () => {
  const [formValues, setFormValues] = useState<PropertyFormValues>(() =>
    createEmptyPropertyFormValues()
  );
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingRecovery, setIsUploadingRecovery] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdProperty, setCreatedProperty] = useState<Property | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [uploadSucceeded, setUploadSucceeded] = useState(false);

  const submittingRef = useRef(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Add Property | RealEstate Platform";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const isDirty =
    createdProperty === null &&
    (formValues.title.trim().length > 0 ||
      formValues.description.trim().length > 0 ||
      formValues.price.trim().length > 0 ||
      formValues.area.trim().length > 0 ||
      formValues.address.trim().length > 0 ||
      stagedFiles.length > 0);

  const handleCreateSubmit = async (values: PropertyFormValues) => {
    if (submittingRef.current || isSubmitting || createdProperty !== null) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    setImageUploadError(null);

    let savedProperty: Property;
    try {
      const payload = buildCreatePropertyPayload(values);
      const createResponse = await propertyService.createProperty(payload);
      savedProperty = createResponse.property;
      setCreatedProperty(savedProperty);
    } catch (error) {
      const parsed = parsePropertyMutationError(error, {
        fallback: "Unable to create the property listing. Please try again.",
        timeoutMessage:
          "The property creation request timed out. Your listing may have been created—please check My Properties before submitting again.",
      });
      setFormError(parsed.message);
      submittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (stagedFiles.length === 0) {
      setUploadSucceeded(true);
      submittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const uploadResponse = await propertyService.uploadPropertyImages(
        savedProperty._id,
        stagedFiles
      );
      setCreatedProperty(uploadResponse.property);
      setStagedFiles([]);
      setUploadSucceeded(true);
    } catch (error) {
      const parsed = parsePropertyMutationError(error, {
        fallback:
          "Your property was created, but uploading images failed. You can retry image upload below or continue to Edit Property.",
        timeoutMessage:
          "Your property was created, but the image upload timed out. Open Edit Property to check whether images were saved before retrying.",
      });
      setImageUploadError(parsed.message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleRetryImageUpload = async () => {
    if (
      !createdProperty ||
      stagedFiles.length === 0 ||
      submittingRef.current ||
      isUploadingRecovery
    ) {
      return;
    }

    submittingRef.current = true;
    setIsUploadingRecovery(true);
    setImageUploadError(null);

    try {
      const uploadResponse = await propertyService.uploadPropertyImages(
        createdProperty._id,
        stagedFiles
      );
      setCreatedProperty(uploadResponse.property);
      setStagedFiles([]);
      setUploadSucceeded(true);
    } catch (error) {
      const parsed = parsePropertyMutationError(error, {
        fallback: "Image upload failed again. You can retry or continue without images.",
        timeoutMessage:
          "Image upload timed out. Open Edit Property to verify current images before retrying.",
      });
      setImageUploadError(parsed.message);
    } finally {
      submittingRef.current = false;
      setIsUploadingRecovery(false);
    }
  };

  if (createdProperty) {
    const editPath = `/dashboard/properties/${encodeURIComponent(createdProperty._id)}/edit`;
    const publicPath = `/properties/${encodeURIComponent(createdProperty._id)}`;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Property Created
          </h1>
          <Link to="/dashboard/properties">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              My Properties
            </Button>
          </Link>
        </div>

        <Alert
          variant="success"
          title="Property listing created successfully"
        >
          <strong>{createdProperty.title}</strong> has been saved with status{" "}
          <strong>Available</strong>.
        </Alert>

        {imageUploadError && !uploadSucceeded && (
          <Card>
            <CardHeader>
              <CardTitle>Finish Uploading Property Images</CardTitle>
              <CardDescription>
                Your property is already saved. Do not re-create the listing;
                you can retry uploading your selected images below or continue
                without images.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="error">{imageUploadError}</Alert>

              <PropertyImageUploader
                existingCount={createdProperty.images.length}
                selectedFiles={stagedFiles}
                onSelectedFilesChange={setStagedFiles}
                onUpload={handleRetryImageUpload}
                isUploading={isUploadingRecovery}
                uploadButtonLabel="Retry Image Upload"
              />
            </CardContent>
          </Card>
        )}

        {uploadSucceeded && (
          <Card>
            <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-success"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-primary">
                    {createdProperty.images.length > 0
                      ? `${createdProperty.images.length} image${createdProperty.images.length === 1 ? "" : "s"} uploaded and attached to your listing.`
                      : "Your listing is live on the marketplace. You can add photos anytime from Edit Property."}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Link to={editPath}>
            <Button
              variant="primary"
              leftIcon={<Edit3 className="h-4 w-4" aria-hidden="true" />}
            >
              Edit Property &amp; Images
            </Button>
          </Link>

          <Link to={publicPath}>
            <Button
              variant="outline"
              leftIcon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
            >
              View Public Listing
            </Button>
          </Link>

          <Link to="/dashboard/properties">
            <Button variant="ghost">Continue to My Properties</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Add Property
          </h1>
          <p className="mt-1 text-sm text-secondary">
            New properties are published with status Available. Prices use INR
            and areas use square feet.
          </p>
        </div>

        <Link to="/dashboard/properties">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            Back to My Properties
          </Button>
        </Link>
      </div>

      {formError && (
        <Alert variant="error" onDismiss={() => setFormError(null)}>
          <div className="space-y-2">
            <p>{formError}</p>
            <Link
              to="/dashboard/properties"
              className="inline-block text-xs font-semibold text-accent underline"
            >
              Check My Properties
            </Link>
          </div>
        </Alert>
      )}

      <PropertyForm
        mode="create"
        values={formValues}
        onChange={setFormValues}
        onSubmit={handleCreateSubmit}
        isSubmitting={isSubmitting}
        isDirty={isDirty}
        secondaryAction={
          <Link to="/dashboard/properties">
            <Button type="button" variant="outline" disabled={isSubmitting}>
              Cancel
            </Button>
          </Link>
        }
        extraSections={
          <Card>
            <CardHeader>
              <CardTitle>Property Photos (Optional)</CardTitle>
              <CardDescription>
                Select up to 4 images to upload automatically right after your
                listing is created.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PropertyImageUploader
                existingCount={0}
                selectedFiles={stagedFiles}
                onSelectedFilesChange={setStagedFiles}
                disabled={isSubmitting}
              />
            </CardContent>
          </Card>
        }
      />
    </div>
  );
};
