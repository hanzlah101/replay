import "react";

// Lets `style` set CSS custom properties (`--name-w`) that classes read with
// `w-(--name-w)`, without casting.
declare module "react" {
  interface CSSProperties {
    // oxlint-disable-next-line typescript/consistent-indexed-object-style -- a Record type can't merge into React's interface
    [property: `--${string}`]: string | number | undefined;
  }
}
