"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AddressFields } from "@/components/shared/address-fields";
import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { GradientButton } from "@/components/shared/gradient-button";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ProfileFields } from "@/components/shared/profile-fields";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/session-context";
import { useLogout } from "@/features/auth/use-logout";
import { isApiError } from "@/lib/api-error";

import { useUpdateOwnLabMutation } from "../queries";
import { ownLabSchema, type OwnLabInput } from "../schemas";

/** Lets the signed-in admin edit the contact details and address of their own lab. */
export function OwnLabForm({ showLogout = false }: { showLogout?: boolean }) {
  const user = useCurrentUser();
  const logout = useLogout();
  const updateOwnLab = useUpdateOwnLabMutation();

  const form = useForm<OwnLabInput>({
    resolver: zodResolver(ownLabSchema),
    defaultValues: {
      firstName: user.firstName,
      emailAddress: user.emailAddress,
      contactNumber: user.contactNumber,
      country: user.country ?? "",
      stateName: user.stateName ?? "",
      city: user.city ?? "",
      zipCode: user.zipCode ?? "",
    },
  });

  const onSubmit = (values: OwnLabInput) => {
    updateOwnLab.mutate(values, {
      onSuccess: () => toast.success("Successfully updated the Lab"),
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_EMAIL")
            ? "Email address already exist"
            : "Couldn't update the Lab"
        ),
    });
  };

  return (
    <PageCard>
      <PageHeading title="Manage Lab details" />
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FormColumns>
            <div>
              <FormSectionTitle>Lab details</FormSectionTitle>
              <ProfileFields nameLabel="Lab name*" namePlaceholder="First Name" />
            </div>
            <AddressFields required />
          </FormColumns>
          <FormActions>
            <GradientButton type="submit" loading={updateOwnLab.isPending}>
              Update Lab
            </GradientButton>
          </FormActions>
          {showLogout && (
            <Button
              variant="outline"
              onClick={logout}
              className="mt-2 border-destructive/50 text-destructive uppercase hover:border-destructive hover:bg-destructive/5 hover:text-destructive"
            >
              Logout
            </Button>
          )}
        </form>
      </FormProvider>
    </PageCard>
  );
}
