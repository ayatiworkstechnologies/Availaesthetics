export type BlogStatus = "draft" | "published" | "unpublished" | "archived";
export type CommentStatus = "pending" | "approved" | "rejected" | "spam";

export type BlogMark = {
  type: "bold" | "italic" | "link";
  attrs?: { href: string };
};

export type BlogContentNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: BlogContentNode[];
  text?: string;
  marks?: BlogMark[];
};

export type BlogDocument = BlogContentNode & { type: "doc"; content: BlogContentNode[] };

export type BlogPostContent = {
  title: string;
  slug: string;
  category_id: number;
  author_id: number;
  short_description: string;
  cover_image: string;
  cover_image_alt: string;
  article_content: BlogDocument;
  is_featured: boolean;
  show_on_homepage: boolean;
  homepage_sort_order: number | null;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  original_legacy_url: string | null;
  social_image: string | null;
  social_links: BlogSocialLink[];
  comments_enabled: boolean;
};

export type BlogPostAdminResponse = {
  id: number;
  draft_content: BlogPostContent;
  published_content: (BlogPostContent & {
    category?: Record<string, unknown>;
    author?: Record<string, unknown>;
  }) | null;
  status: BlogStatus;
  draft_version: number;
  published_version: number;
  created_at: string;
  updated_at: string;
  first_published_at: string | null;
  published_at: string | null;
  published_slug: string | null;
  can_delete: boolean;
};

export type BlogPostSummary = {
  id: number;
  title: string;
  slug: string;
  cover_image: string;
  category_id: number;
  author_id: number;
  status: BlogStatus;
  is_featured: boolean;
  show_on_homepage: boolean;
  draft_version: number;
  published_version: number;
  updated_at: string;
  published_at: string | null;
  published_slug: string | null;
  can_delete: boolean;
};

export type BlogListResponse = {
  items: BlogPostSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  counts: Record<BlogStatus | "total", number>;
};

export type BlogCategory = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BlogCategoryInput = Omit<BlogCategory, "id" | "created_at" | "updated_at">;
export type BlogCategoryListResponse = { items: BlogCategory[]; total: number };

export type BlogAuthor = {
  id: number;
  name: string;
  slug: string;
  designation: string | null;
  biography: string | null;
  profile_image_id: number | null;
  profile_image: string | null;
  profile_image_alt: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BlogAuthorInput = Omit<
  BlogAuthor,
  "id" | "profile_image" | "created_at" | "updated_at"
>;
export type BlogAuthorListResponse = { items: BlogAuthor[]; total: number };

export type BlogPageSettingsContent = {
  page_heading: string;
  desktop_hero_image: string;
  mobile_hero_image: string;
  hero_image_alt: string;
  seo_title: string | null;
  meta_description: string | null;
  social_image: string | null;
};

export type BlogSocialPlatform =
  | "facebook"
  | "x"
  | "pinterest"
  | "linkedin"
  | "telegram";

export type BlogSocialLink = {
  logo: string;
  logo_alt: string;
  url: string;
};

export type BlogPageSettingsResponse = {
  scope: "global";
  draft_content: BlogPageSettingsContent | null;
  published_content: BlogPageSettingsContent | null;
  draft_version: number;
  published_version: number;
  updated_at: string | null;
  published_at: string | null;
};

export type BlogComment = {
  id: number;
  blog_post_id: number;
  visitor_name: string;
  visitor_email: string;
  website_url: string | null;
  comment: string;
  moderation_status: CommentStatus;
  reviewed_by_admin_id: number | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BlogCommentListResponse = {
  items: BlogComment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type ApiErrorBody = {
  detail?: string | { message?: string; issues?: string[] } | Array<{ msg?: string }>;
};

export type PublicBlogCategory = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
};

export type PublicBlogAuthor = {
  id: number;
  name: string;
  slug: string;
  designation: string | null;
  biography: string | null;
  profile_image: string | null;
  profile_image_alt: string | null;
};

export type PublicBlogCard = {
  slug: string;
  title: string;
  short_description: string;
  cover_image: string;
  cover_image_alt: string;
  is_featured: boolean;
  published_at: string;
  category: PublicBlogCategory;
  author: PublicBlogAuthor;
  approved_comment_count: number;
};

export type PublicBlogListResponse = {
  items: PublicBlogCard[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type PublicBlogDetail = PublicBlogCard & {
  article_content: BlogDocument;
  comments_enabled: boolean;
  social_links: BlogSocialLink[];
  seo: {
    title: string;
    description: string;
    canonical_url: string | null;
    original_legacy_url: string | null;
    social_image: string | null;
  };
  updated_at: string;
  previous: { slug: string; title: string; category_slug: string } | null;
  next: { slug: string; title: string; category_slug: string } | null;
};

export type PublicBlogSettings = BlogPageSettingsContent;
export type PublicBlogCategorySummary = PublicBlogCategory & { post_count: number };
export type PublicBlogArchive = { year: number; month: number; count: number };
export type PublicRecentComment = {
  id: number;
  visitor_name: string;
  comment: string;
  created_at: string;
  article: { slug: string; title: string };
};
export type PublicBlogComment = {
  id: number;
  visitor_name: string;
  website_url: string | null;
  comment: string;
  created_at: string;
};
export type PublicBlogCommentList = {
  items: PublicBlogComment[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};
export type BlogCommentSubmission = {
  message: string;
  moderation_status: "pending";
  privacy_notice: string;
};
