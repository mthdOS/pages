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

export interface CompassPointerIconProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  size?: number | string;
}

/**
 * The Explore mark. Same Blode geometry as the compass pointer in the mobile tab bar
 * (`CompassPointerNativeIcon`), tilted 45° the way mobile tilts it so it reads as a compass needle.
 * Outlined, 2px stroke, in `currentColor`.
 */
export function CompassPointerIcon({
  size = 24,
  ...props
}: CompassPointerIconProps): React.ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3.78657 17.7091L10.195 4.28182C10.9196 2.76377 13.0804 2.76377 13.805 4.28183L20.2134 17.7091C21.0081 19.3742 19.3164 21.1356 17.6206 20.4088L12.7878 18.3376C12.2847 18.122 11.7153 18.122 11.2122 18.3376L6.37937 20.4088C4.68357 21.1356 2.99188 19.3742 3.78657 17.7091Z"
        transform="rotate(45 12 12)"
      />
    </svg>
  );
}
