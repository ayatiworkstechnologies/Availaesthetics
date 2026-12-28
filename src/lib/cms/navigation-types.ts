export type NavigationLink = { label: string; href: string | null };

export type TreatmentSubcategory = {
  slug: string;
  label: string;
  treatments: { label: string; href: string }[];
};

export type TreatmentNavigationCategory = {
  id: number;
  slug: string;
  label: string;
  subcategories: TreatmentSubcategory[];
};

export type MainWebsiteNavigation = {
  treatments: TreatmentNavigationCategory[];
  locations: NavigationLink[];
};
