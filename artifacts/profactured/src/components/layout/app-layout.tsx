import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, FileText, Package, Box, Layers, Settings, LogOut } from "lucide-react";
import { useClerk, useUser } from "@clerk/react";
import { useI18n } from "@/lib/i18n";
import React from "react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { t, lang, setLang, dir } = useI18n();

  const navigation = [
    { nameKey: "nav_dashboard" as const, href: "/dashboard", icon: LayoutDashboard },
    { nameKey: "nav_quotes" as const, href: "/quotes", icon: FileText },
    { nameKey: "nav_packages" as const, href: "/packages", icon: Package },
    { nameKey: "nav_systems" as const, href: "/systems", icon: Layers },
    { nameKey: "nav_items" as const, href: "/items", icon: Box },
  ];

  const isActive = (href: string) =>
    href === "/dashboard"
      ? location === "/dashboard"
      : location.startsWith(href);

  return (
    <div className="flex min-h-screen w-full" dir={dir}>
      <Sidebar>
        <SidebarHeader className="border-b border-sidebar-border h-14 flex items-center px-4">
          <div className="flex items-center gap-2 font-bold text-lg text-sidebar-foreground">
            <div className="w-6 h-6 bg-primary rounded-sm flex items-center justify-center text-primary-foreground text-xs font-black">
              P
            </div>
            ProFactured
          </div>
        </SidebarHeader>

        <SidebarContent className="flex flex-col justify-between h-full">
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navigation.map((item) => (
                  <SidebarMenuItem key={item.nameKey}>
                    <SidebarMenuButton asChild isActive={isActive(item.href)} tooltip={t(item.nameKey)}>
                      <Link href={item.href} className="flex items-center gap-3">
                        <item.icon className="h-4 w-4" />
                        <span>{t(item.nameKey)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className="mt-auto pb-2">
            <SidebarGroupContent>
              <SidebarMenu>
                {/* Language toggle */}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setLang(lang === "en" ? "ar" : "en")}
                    tooltip={lang === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}
                    className="cursor-pointer"
                  >
                    <span className="text-base leading-none">🌐</span>
                    <span className="font-medium">{lang === "en" ? "العربية" : "English"}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                {/* Settings */}
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/settings"} tooltip={t("nav_settings")}>
                    <Link href="/settings" className="flex items-center gap-3">
                      <Settings className="h-4 w-4" />
                      <span>{t("nav_settings")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                {/* User + Sign out */}
                {user && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={() => signOut()}
                      tooltip={t("auth_sign_out")}
                      className="cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span className="truncate text-xs">
                        {user.firstName ?? user.emailAddresses[0]?.emailAddress ?? t("auth_sign_out")}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>

      <main className="flex-1 flex flex-col min-w-0 bg-background">
        {children}
      </main>
    </div>
  );
}
