/** Guides shown in the site footer and on /blog, grouped by topic.
 *  Every file in content/blog must be listed here: the SEO build fails otherwise. */
export type Guide = { slug: string; label: string };
export type GuideGroup = { title: string; guides: Guide[] };

export const GUIDE_GROUPS: GuideGroup[] = [
  {
    title: "Check-in and the law",
    guides: [
      { slug: "web-check-in-for-homestays", label: "Web check-in setup" },
      { slug: "hotel-check-in-check-out-time", label: "Check-in and check-out times" },
      { slug: "form-c-foreign-guests-homestay-india", label: "C Form for foreign guests" },
      { slug: "guest-id-verification-homestays-india", label: "Guest ID verification" },
      { slug: "hotel-guest-register-format", label: "Guest register format" },
      { slug: "homestay-registration-india", label: "Homestay registration" },
    ],
  },
  {
    title: "Guest experience",
    guides: [
      { slug: "mehmaan-nawazi-meaning", label: "Mehmaan Nawazi meaning" },
      { slug: "welcome-message-for-guests", label: "Welcome messages for guests" },
      { slug: "house-rules-for-guests", label: "House rules template" },
      { slug: "digital-guidebook-for-guests", label: "Digital guidebook for guests" },
      { slug: "whatsapp-guest-check-in-homestay", label: "WhatsApp check-in" },
    ],
  },
  {
    title: "Grow your stay",
    guides: [
      { slug: "increase-homestay-revenue", label: "Extras that raise revenue" },
      { slug: "guest-feedback-form", label: "Guest feedback form" },
      { slug: "reply-to-guest-reviews", label: "Replying to guest reviews" },
      { slug: "homestay-crm-repeat-guests", label: "Homestay CRM" },
    ],
  },
];
