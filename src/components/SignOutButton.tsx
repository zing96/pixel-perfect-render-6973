import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function SignOutButton() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return <Button variant="ghost" size="icon" title="Sign out" aria-label="Sign out" onClick={async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }}><LogOut className="h-5 w-5" /></Button>;
}
