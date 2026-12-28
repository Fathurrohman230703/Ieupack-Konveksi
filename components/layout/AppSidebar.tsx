"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  ChevronsUpDown,
  Loader2,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "cn";

import { NAV_GROUPS, type NavItem } from "@/constants/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useProfile } from "./ProfileProvider";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../ui/collapsible";

const ROLE_LABELS = {
  owner: "Owner",
  admin: "Admin",
} as const;

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function getInitials(text: string) {
  return text
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function SidebarBrandHeader({ onNavigate }: { onNavigate: () => void }) {
  return (
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            tooltip="IEUPACK"
            render={<Link href="/" onClick={onNavigate} />}
          >
            <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-sidebar-border bg-white">
              <Image
                src="/IeupackLogo.png"
                alt="IEUPACK"
                width={28}
                height={28}
                className="size-7 object-contain"
                priority
              />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-bold tracking-tight">IEUPACK</span>
              <span className="truncate text-xs text-muted-foreground">
                Sistem Informasi
              </span>
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  );
}

function SidebarUserFooter() {
  const { profile, loading, logout } = useProfile();
  const { isMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useIsMounted();
  const [loggingOut, setLoggingOut] = useState(false);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  if (loading || !profile) {
    return (
      <SidebarFooter>
        <div className="flex items-center gap-2 p-2">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-1.5 group-data-[collapsible=icon]:hidden">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </SidebarFooter>
    );
  }

  const displayName = profile.nama || profile.username;
  const initials = getInitials(displayName) || "U";
  const roleLabel = ROLE_LABELS[profile.role] ?? ROLE_LABELS.admin;

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  return (
    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size="lg"
                  className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
                />
              }
            >
              <Avatar size="default">
                <AvatarFallback className="bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{displayName}</span>
                <span className="truncate text-xs text-muted-foreground">
                  @{profile.username}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={6}
              className="min-w-56"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="p-2 font-normal">
                  <div className="flex items-center gap-2.5">
                    <Avatar size="default">
                      <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid min-w-0 flex-1 text-left leading-tight">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {displayName}
                        </span>
                        <Badge
                          variant="secondary"
                          className="h-4 px-1.5 text-[10px]"
                        >
                          {roleLabel}
                        </Badge>
                      </div>
                      <span className="truncate text-xs text-muted-foreground">
                        @{profile.username}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                closeOnClick={false}
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className="justify-between"
              >
                <span className="flex items-center gap-1.5">
                  {isDark ? <Moon /> : <Sun />}
                  <span>{isDark ? "Dark Mode" : "Light Mode"}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border border-transparent transition-colors",
                    isDark ? "bg-primary" : "bg-input",
                  )}
                >
                  <span
                    className={cn(
                      "block size-3 rounded-full bg-background shadow-xs transition-transform",
                      isDark ? "translate-x-3.5" : "translate-x-0.5",
                    )}
                  />
                </span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                disabled={loggingOut}
                onClick={handleLogout}
              >
                {loggingOut ? <Loader2 className="animate-spin" /> : <LogOut />}
                {loggingOut ? "Keluar…" : "Logout"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}

interface CollapsibleNavItemProps {
  item: NavItem;
  isActiveRoute: (href: string) => boolean;
  onNavigate: () => void;
}

function CollapsibleNavItem({
  item,
  isActiveRoute,
  onNavigate,
}: CollapsibleNavItemProps) {
  const { label, href, icon: Icon, items: subItems } = item;
  const active = isActiveRoute(href);
  const isSubRouteActive =
    subItems?.some((sub) => isActiveRoute(sub.href)) ?? false;
  const shouldExpand = active || isSubRouteActive;

  const [open, setOpen] = useState(shouldExpand);

  useEffect(() => {
    if (shouldExpand) {
      setOpen(true);
    }
  }, [shouldExpand]);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <SidebarMenuButton
          isActive={active}
          tooltip={label}
          render={
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
            >
              <Icon />
              <span>{label}</span>
            </Link>
          }
        />

        <CollapsibleTrigger
          render={
            <SidebarMenuAction
              aria-label={`Toggle submenu ${label}`}
              className="cursor-pointer transition-transform duration-200 group-data-[open]/collapsible:rotate-90"
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Toggle</span>
            </SidebarMenuAction>
          }
        />

        <CollapsibleContent>
          <SidebarMenuSub>
            {subItems?.map((subItem) => {
              const subActive = isActiveRoute(subItem.href);
              return (
                <SidebarMenuSubItem key={subItem.href}>
                  <SidebarMenuSubButton
                    isActive={subActive}
                    render={
                      <Link
                        href={subItem.href}
                        onClick={onNavigate}
                        aria-current={subActive ? "page" : undefined}
                      >
                        <span>{subItem.label}</span>
                      </Link>
                    }
                  />
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export default function AppSidebar() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const isActiveRoute = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarBrandHeader onNavigate={handleNavigate} />

      <SidebarContent>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.id}>
            {group.label && (
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const { label, href, icon: Icon, items: subItems } = item;
                  const active = isActiveRoute(href);
                  const hasSubItems = Boolean(subItems?.length);

                  if (hasSubItems) {
                    return (
                      <CollapsibleNavItem
                        key={href}
                        item={item}
                        isActiveRoute={isActiveRoute}
                        onNavigate={handleNavigate}
                      />
                    );
                  }

                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={active}
                        tooltip={label}
                        render={
                          <Link
                            href={href}
                            onClick={handleNavigate}
                            aria-current={active ? "page" : undefined}
                          >
                            <Icon />
                            <span>{label}</span>
                          </Link>
                        }
                      />
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarUserFooter />
      <SidebarRail />
    </Sidebar>
  );
}
