import { useRouter } from "next/router";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "../../contexts/AuthContext";
import Avatar from "../ui/Avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import RailLabel from "./RailLabel";

interface UserMenuProps {
  /** The open semester, which Settings keeps in its URL so the way back leads to it. */
  semesterId?: string;
  onLogout: () => void;
  /** Avatar and chevron in the phone's bar, with the name in the sidebar, alone in its rail. */
  placement?: "bar" | "sidebar" | "rail";
}

/** The student's avatar, opening Settings and Log out. */
const UserMenu = ({ semesterId, onLogout, placement = "bar" }: UserMenuProps) => {
  const { user, profile } = useAuth();
  const router = useRouter();

  if (!user) return null;

  const name = profile.displayName || user.displayName || user.email?.split("@")[0] || "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "group relative flex items-center gap-2 rounded-control p-1.5 text-left text-body font-medium text-foreground outline-hidden transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent",
          placement === "sidebar" && "w-full",
          placement === "rail" && "size-10 justify-center",
        )}
        aria-label={`Account menu for ${name}`}
      >
        <Avatar size="sm" name={name} />
        {placement === "sidebar" && <span className="min-w-0 flex-1 truncate">{name}</span>}
        {placement === "rail" ? (
          <RailLabel>{name}</RailLabel>
        ) : (
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={placement === "bar" ? "end" : "start"}
        side={placement === "rail" ? "right" : "bottom"}
        className="max-w-64"
      >
        <DropdownMenuLabel>
          <span className="block truncate text-body font-semibold text-foreground">{name}</span>
          <span className="mt-0.5 block truncate">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            router.push({
              pathname: "/settings",
              query: semesterId ? { semester: semesterId } : {},
            })
          }
        >
          <Settings aria-hidden />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserMenu;
