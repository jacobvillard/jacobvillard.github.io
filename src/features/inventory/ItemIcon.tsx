import type { ComponentType, ReactElement, SVGProps } from "react";
import type { InventoryItem } from "./items";

type IconProps = SVGProps<SVGSVGElement>;

function IconFrame(props: IconProps): ReactElement {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props} />;
}

function FoodIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M5 13c0-4 3-7 7-7s7 3 7 7c0 3-3 5-7 5s-7-2-7-5ZM12 6c0-1.5 1-2.5 2.5-3" />
    </IconFrame>
  );
}

function PotionIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M10 3h4M10.5 3v5L6 16a3.5 3.5 0 0 0 3 5h6a3.5 3.5 0 0 0 3-5l-4.5-8V3M7.5 14h9" />
    </IconFrame>
  );
}

function DaggerIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M12 3l2 9h-4l2-9ZM8 12h8M12 12v6M10.5 21h3" />
    </IconFrame>
  );
}

function BladeIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M12 1.5l2 14h-4l2-14ZM7.5 15.5h9M12 15.5v5M10.5 22.5h3" />
    </IconFrame>
  );
}

function StaffIcon(props: IconProps): ReactElement {
  return (
    <IconFrame {...props}>
      <path d="M12 8v14M12 2.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM9 6l-2-2M15 6l2-2" />
    </IconFrame>
  );
}

/** Pictograms by item category. The original sprites come from licensed asset packs, so they are not reused here. */
export const itemIcons: Record<InventoryItem["icon"], ComponentType<IconProps>> = {
  food: FoodIcon,
  potion: PotionIcon,
  dagger: DaggerIcon,
  blade: BladeIcon,
  staff: StaffIcon,
};
