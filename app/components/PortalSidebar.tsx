"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Navigation links specific to each portal
interface SidebarLink {
    label: string;
    href: string;
}

// Properties used by the shared portal sidebar
interface PortalSidebarProps {
    title: string;
    links: SidebarLink[];
    children?: ReactNode;
    profile?: ReactNode;
}

export default function PortalSidebar({
    title,
    links,
    children,
    profile,
}: PortalSidebarProps) {
    const pathname = usePathname();

    return (
        <aside className="portal-sidebar">
            <h2 className="portal-sidebar-title">
                {title}
            </h2>

            {profile}

            <nav
                className="portal-sidebar-nav"
                aria-label={`${title} Navigation`}
            >
                {links.map((link) => {
                    const isActive = pathname === link.href;

                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`portal-sidebar-link ${
                                isActive ? "portal-sidebar-active" : ""
                            }`}
                            aria-current={isActive ? "page" : undefined}
                        >
                            {link.label}
                        </Link>
                    );
                })}
            </nav>

            {children && (
                <div className="portal-sidebar-content">
                    {children}
                </div>
            )}
        </aside>
    );
}