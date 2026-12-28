"use client";

import { Bell, Menu, Search } from "lucide-react";
import Logo from "./Logo";
import { useProfile } from "./ProfileProvider";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../ui/input-group";
import { Button } from "../ui/button";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "../ui/breadcrumb";
import Link from "next/link";

export default function Header({ trigger }: { trigger: React.ReactNode }) {
  const { profile } = useProfile();

  return (
    <header className="flex justify-between items-center w-full px-4 py-5 border-b border-border">
      <div className="flex items-center gap-8">
        {trigger}
        {/* <Logo size="sm" /> */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={
                <Link href="/">Dashboard</Link>
              } />
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>IEUPACK</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="relative hidden w-full max-w-sm sm:block">
        <InputGroup className="w-full max-w-sm h-9">
          <InputGroupInput placeholder="Search..." />
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
        </InputGroup>
      </div>

      <div className=" flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" aria-label="Notifikasi">
          <Bell className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
