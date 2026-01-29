'use client';

import * as React from "react";
import { cn } from "@/lib/utils";

// Context to share state between DropdownMenu components
const DropdownMenuContext = React.createContext<{
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}>({
  isOpen: false,
  setIsOpen: () => {},
});

// DropdownMenu - Root component
interface DropdownMenuProps {
  children: React.ReactNode;
}

export function DropdownMenu({ children }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  const toggle = () => setIsOpen(!isOpen);
  const close = () => setIsOpen(false);

  return (
    <DropdownMenuContext.Provider value={{ isOpen, setIsOpen: toggle }}>
      <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
        {React.Children.map(children, child =>
          React.isValidElement(child)
            ? React.cloneElement(child, { isOpen, close } as any)
            : child
        )}
      </div>
      {/* Click outside to close */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={close}
        />
      )}
    </DropdownMenuContext.Provider>
  );
}

// DropdownMenuTrigger - The button that opens the menu
interface DropdownMenuTriggerProps {
  children: React.ReactNode;
  isOpen?: boolean;
  close?: () => void;
  className?: string;
}

export function DropdownMenuTrigger({ children, className }: DropdownMenuTriggerProps) {
  const { isOpen, setIsOpen } = React.useContext(DropdownMenuContext);

  return (
    <div onClick={() => setIsOpen(!isOpen)} className={className}>
      {children}
    </div>
  );
}

// DropdownMenuContent - The menu content
interface DropdownMenuContentProps {
  children: React.ReactNode;
  className?: string;
  align?: 'start' | 'center' | 'end';
  isOpen?: boolean;
  close?: () => void;
}

export function DropdownMenuContent({ children, className, align = 'center' }: DropdownMenuContentProps) {
  const { isOpen } = React.useContext(DropdownMenuContext);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "absolute z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-950 shadow-md dark:border-gray-800 dark:bg-gray-950 dark:text-gray-50 mt-1",
        align === 'start' && "left-0",
        align === 'center' && "left-1/2 -translate-x-1/2",
        align === 'end' && "right-0",
        className
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  );
}

// DropdownMenuLabel - Section label
interface DropdownMenuLabelProps {
  children: React.ReactNode;
  className?: string;
  suppressHydrationWarning?: boolean;
}

export function DropdownMenuLabel({ children, className, suppressHydrationWarning }: DropdownMenuLabelProps) {
  return (
    <div className={cn("px-2 py-1.5 text-sm font-semibold", className)} suppressHydrationWarning={suppressHydrationWarning}>
      {children}
    </div>
  );
}

// DropdownMenuSeparator - Visual separator
interface DropdownMenuSeparatorProps {
  className?: string;
}

export function DropdownMenuSeparator({ className }: DropdownMenuSeparatorProps) {
  return (
    <div className={cn("-mx-1 my-1 h-px bg-gray-100 dark:bg-gray-800", className)} />
  );
}

// DropdownMenuItem - Clickable menu item
interface DropdownMenuItemProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  suppressHydrationWarning?: boolean;
}

export function DropdownMenuItem({ children, className, onClick, suppressHydrationWarning }: DropdownMenuItemProps) {
  const { setIsOpen } = React.useContext(DropdownMenuContext);

  const handleClick = () => {
    if (onClick) onClick();
    setIsOpen(false);
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        "relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-gray-100 focus:bg-gray-100 focus:text-gray-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 dark:hover:bg-gray-800 dark:focus:bg-gray-800 dark:focus:text-gray-50",
        className
      )}
      suppressHydrationWarning={suppressHydrationWarning}
    >
      {children}
    </div>
  );
}
