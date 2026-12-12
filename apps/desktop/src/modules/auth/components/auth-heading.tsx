import type { ReactNode } from "react";

export const AuthHeading = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-1.5 text-center">
    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
    <p className="text-muted-foreground text-sm text-pretty">{children}</p>
  </div>
);
