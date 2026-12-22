import { SystemPage, systemPageMetadata } from "@/components/store/system-page";

export const generateMetadata = () => systemPageMetadata("contact", "تواصل معنا");

export default function ContactPage() {
  return <SystemPage kind="contact" />;
}
