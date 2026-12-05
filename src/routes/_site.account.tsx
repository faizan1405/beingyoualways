import { Link, Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";

import { DemoNotice } from "@/components/shop/DemoNotice";
import { DEMO_MODE, isBackendConfigured, isUnconnectedProduction } from "@/services/api";
import { customerAuthService } from "@/services/customerAuthService";

export const Route = createFileRoute("/_site/account")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "My Account | Being You – Always" },
      { name: "description", content: "Manage your profile, addresses, orders and wishlist." },
      { property: "og:title", content: "My Account | Being You – Always" },
      { property: "og:description", content: "Your Being You – Always account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountLayout,
});

const tabs = [
  { to: "/account", label: "Dashboard", exact: true },
  { to: "/account/profile", label: "Profile" },
  { to: "/account/addresses", label: "Addresses" },
  { to: "/account/orders", label: "Orders" },
  { to: "/account/wishlist", label: "Wishlist" },
] as const;

function AccountLayout() {
  const navigate = useNavigate();
  // A production build without the store server shows no sample account — only an honest notice.
  if (isUnconnectedProduction()) {
    return (
      <div className="container-lux py-12">
        <h1 className="text-5xl">My Account</h1>
        <DemoNotice className="mt-5">Accounts aren't open yet — the store server isn't connected. You can still browse the shop.</DemoNotice>
        <Link to="/shop" className="mt-6 inline-block text-sm underline">Go to the shop</Link>
      </div>
    );
  }
  return (
    <div className="container-lux py-12">
      <h1 className="text-5xl">My Account</h1>
      {DEMO_MODE && <DemoNotice className="mt-5">Demo account with sample data (preview only).</DemoNotice>}
      <div className="mt-10 grid gap-10 md:grid-cols-[200px_1fr]">
        <nav aria-label="Account" className="-mx-1 flex gap-1 overflow-x-auto px-1 md:flex-col">
          {tabs.map((t) => (
            <Link key={t.to} to={t.to} activeOptions={{ exact: "exact" in t }} className="shrink-0 rounded-full px-4 py-2 text-sm text-muted-foreground hover:text-foreground md:rounded-md" activeProps={{ className: "!bg-secondary !text-foreground font-semibold" }}>{t.label}</Link>
          ))}
          {isBackendConfigured() ? (
            <button type="button" onClick={async () => { await customerAuthService.logout(); navigate({ to: "/login" }); }} className="shrink-0 px-4 py-2 text-left text-sm text-muted-foreground hover:text-foreground">Sign out</button>
          ) : (
            <Link to="/login" className="shrink-0 px-4 py-2 text-sm text-muted-foreground">Sign out</Link>
          )}
        </nav>
        <div><Outlet /></div>
      </div>
    </div>
  );
}
