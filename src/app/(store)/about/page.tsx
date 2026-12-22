import { SystemPage, systemPageMetadata } from "@/components/store/system-page";

export const generateMetadata = () => systemPageMetadata("about", "من نحن");

export default function AboutPage() {
  return <SystemPage kind="about" />;
}
