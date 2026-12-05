import { pageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";

import { WishlistGrid } from "@/components/shop/WishlistGrid";

export const Route = createFileRoute("/_site/account/wishlist")({ head: pageHead("Account Wishlist", "Your saved Being You – Always favourites.", true),
  component: () => (
    <div>
      <h2 className="mb-6 text-3xl">Wishlist</h2>
      <WishlistGrid />
    </div>
  ),
});
