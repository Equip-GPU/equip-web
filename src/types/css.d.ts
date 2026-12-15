// Allows CSS custom properties (the prototype's --z, --p, --fill ...) in React style objects.
import 'react';

declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
