"use client";

import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ProfileSection } from "@/components/shared/profile-section";
import { SolidButton } from "@/components/shared/solid-button";
import { useCurrentUser } from "@/features/auth/session-context";
import { NOTIFICATION_TYPES, type NotificationType } from "@/types/notification";

import { useUpdateNotificationPreferencesMutation } from "../queries";
import type { NotificationPreferencesInput } from "../schemas";

const LABELS: Record<NotificationType, { title: string; hint: string }> = {
  order_created: { title: "New orders", hint: "An order was placed or assigned to your lab." },
  status_changed: {
    title: "Status changes",
    hint: "An order moved on, was shipped, delivered or completed.",
  },
  message: { title: "Messages", hint: "Somebody wrote in the chat of an order." },
  order_cancelled: { title: "Cancellations", hint: "An order was cancelled." },
};

/** Lets the signed-in user choose which kinds of notification reach them. */
export function NotificationPreferencesSection() {
  const user = useCurrentUser();
  const updatePreferences = useUpdateNotificationPreferencesMutation();
  const { register, handleSubmit } = useForm<NotificationPreferencesInput>({
    defaultValues: user.preferences.notifications,
  });

  const onSubmit = (values: NotificationPreferencesInput) => {
    updatePreferences.mutate(values, {
      onSuccess: () => toast.success("Notification preferences saved"),
      onError: () => toast.error("Couldn't save the preferences"),
    });
  };

  return (
    <ProfileSection
      title="Notifications"
      description="Choose what the bell tells you about. With the backend, the same choice applies to email."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <ul className="space-y-3">
          {NOTIFICATION_TYPES.map((type) => (
            <li key={type}>
              <label className="flex items-start gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-brand-solid"
                  {...register(type)}
                />
                <span>
                  <span className="font-medium">{LABELS[type].title}</span>
                  <span className="block text-label">{LABELS[type].hint}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <SolidButton
          type="submit"
          variant="outline"
          className="mt-4"
          loading={updatePreferences.isPending}
        >
          Save preferences
        </SolidButton>
      </form>
    </ProfileSection>
  );
}
