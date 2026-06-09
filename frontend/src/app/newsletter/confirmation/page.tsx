import { Footer, Navbar } from "@/components/layout";
import { NewsletterConfirmationPage } from "@/components/newsletter";

export default function NewsletterConfirmationRoute() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-950">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16">
        <NewsletterConfirmationPage />
      </main>
      <Footer />
    </div>
  );
}
