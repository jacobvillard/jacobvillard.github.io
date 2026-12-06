import type { ComponentType, ReactElement, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function IconFrame(props: IconProps): ReactElement {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" {...props} />;
}

function SwordIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="m6 19 11-11M14 5l5 5M5 20l3-3M4 21l2-2" />
    </IconFrame>
  );
}

function RifleIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M3 12h12l3-3 2 2-3 3h4M8 12v4M13 12l-2-3" />
    </IconFrame>
  );
}

function PotionIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M9 3h6M10 3v5l-4 6a5 5 0 0 0 4 7h4a5 5 0 0 0 4-7l-4-6V3M8 15h8" />
    </IconFrame>
  );
}

function AppleIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M12 8c-4-4-8 0-8 6 0 5 3 7 8 7s8-2 8-7c0-6-4-10-8-6ZM12 8c0-3 2-5 5-5" />
    </IconFrame>
  );
}

function RationsIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <rect x="4" y="6" width="16" height="13" />
      <path d="M4 10h16M8 6v4M16 6v4" />
    </IconFrame>
  );
}

function ShieldIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z" />
    </IconFrame>
  );
}

function BreadIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M4 18v-5c0-4 3-7 8-7 4 0 8 2 8 7v5H4ZM9 10l1 3M14 9l1 3" />
    </IconFrame>
  );
}

/** Inline pictograms indexed by item id for the inventory UI. */
export const itemIcons: Record<string, ComponentType<IconProps>> = {
  sword: SwordIcon,
  rifle: RifleIcon,
  health: PotionIcon,
  buff: PotionIcon,
  apple: AppleIcon,
  rations: RationsIcon,
  shield: ShieldIcon,
  bread: BreadIcon,
};
