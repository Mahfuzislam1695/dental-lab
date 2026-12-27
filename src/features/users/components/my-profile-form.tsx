"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AddressFields } from "@/components/shared/address-fields";
import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { ProfileFields } from "@/components/shared/profile-fields";
import { SolidButton, solidButtonClass } from "@/components/shared/solid-button";
import { useCurrentUser } from "@/features/auth/session-context";
import { isApiError } from "@/lib/api-error";
import { hasAccess } from "@/lib/roles";

import { useUpdateProfileMutation } from "../queries";
import { updateAdminProfileSchema, updateProfileSchema, type UpdateProfileInput } from "../schemas";
import { ToothNumberingField } from "./tooth-numbering-field";

/**
 * Lets the signed-in user edit their own contact details and how tooth numbers
 * are shown; admins also their address.
 */
export function MyProfileForm() {
  const user = useCurrentUser();
  const updateProfile = useUpdateProfileMutation();
  // Employees have no address of their own; they belong to their admin's lab.
  const hasAddress = hasAccess(user.userRole, "admin");

  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(hasAddress ? updateAdminProfileSchema : updateProfileSchema),
    defaultValues: {
      firstName: user.firstName,
      emailAddress: user.emailAddress,
      contactNumber: user.contactNumber,
      toothNumbering: user.preferences.toothNumbering,
      country: user.country ?? "",
      stateName: user.stateName ?? "",
      city: user.city ?? "",
      zipCode: user.zipCode ?? "",
    },
  });

  const onSubmit = (values: UpdateProfileInput) => {
    updateProfile.mutate(values, {
      onSuccess: () => toast.success("Successfully updated the User"),
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_EMAIL")
            ? "Email address already exist"
            : "Couldn't update the User"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <div>
            <FormSectionTitle>User profile details</FormSectionTitle>
            <ProfileFields nameLabel="User name*" namePlaceholder="Full Name" />
            <ToothNumberingField />
          </div>
          {hasAddress && <AddressFields required />}
        </FormColumns>
        <FormActions className="md:w-1/2">
          <SolidButton type="submit" loading={updateProfile.isPending}>
            Save profile
          </SolidButton>
          <Link href="/me/password" className={solidButtonClass("outline")}>
            Change password
          </Link>
        </FormActions>
      </form>
    </FormProvider>
  );
}
