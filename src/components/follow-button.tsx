"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Button, buttonClasses } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

export function FollowButton({
  doctorId,
  initialFollowing = false,
  size = "sm",
  className,
  onChange,
}: {
  doctorId: string;
  initialFollowing?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  onChange?: (following: boolean) => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [override, setOverride] = useState<{ base: boolean; value: boolean } | null>(null);
  const following = override && override.base === initialFollowing ? override.value : initialFollowing;

  const mutation = useMutation({
    mutationFn: async () => {
      const response = await apiFetch<{ isFollowing: boolean }>(`/doctors/${doctorId}/follow`, {
        method: following ? "DELETE" : "POST",
      });
      return response.data;
    },
    onSuccess: (data) => {
      setOverride({ base: initialFollowing, value: data.isFollowing });
      onChange?.(data.isFollowing);
      toast.success(data.isFollowing ? "You are now following this doctor" : "Doctor removed from your following list");
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      queryClient.invalidateQueries({ queryKey: ["doctor", doctorId] });
      queryClient.invalidateQueries({ queryKey: ["following"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "patient"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (!user) {
    return (
      <Link href="/login" className={buttonClasses("outline", size === "md" ? "md" : "sm", cn("flex-1", className))}>
        <Heart /> Sign in to follow
      </Link>
    );
  }

  if (user.role !== "patient") return null;

  return (
    <Button
      variant={following ? "soft" : "primary"}
      size={size}
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
      className={cn("flex-1", className)}
      aria-pressed={following}
    >
      {mutation.isPending ? (
        <Loader2 className="animate-spin" />
      ) : (
        <Heart className={cn(following && "fill-teal-600")} />
      )}
      {following ? "Following" : "Follow"}
    </Button>
  );
}
