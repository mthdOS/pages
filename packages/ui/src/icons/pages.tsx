import * as React from "react";

export interface PagesLogoProps extends Omit<React.SVGProps<SVGSVGElement>, "width" | "height"> {
  size?: number;
}

export function PagesLogo({
  size = 24,
  className,
  fill = "oklch(0.819 0.121 131.147)",
  ...props
}: PagesLogoProps): React.ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M1024 1024H0V0H1024V1024ZM128 896H848C848 801.448 829.377 707.822 793.193 620.468C757.01 533.113 703.975 453.741 637.117 386.883C570.259 320.025 490.887 266.99 403.532 230.807C316.178 194.623 222.552 176 128 176V896Z"
        fill={fill}
      />
    </svg>
  );
}
