# Excelsior Sportswear

A 360° storefront built with Next.js, React, TypeScript and Three.js. Hover or slide across the clothes to preview them. Tap once to preview a piece on touchscreens and tap the preview to open it. Swipe outside the rack to turn the room. Select a garment to rotate it in place, compare colors, choose a size and add it to your bag.

![A red ES hoodie in the 3D showroom with color, size and quantity controls](docs/showroom.png)

Hoodies are $90 and open-hem sweatpants are $50. Each piece is sold separately in sizes S through 2XL.

**Checkout is disabled.** The shopping bag runs in the browser. The store does not collect payments or save orders.

## Run locally

Use Node.js 24 LTS and pnpm 12.3.4. No payment credentials are required.

```sh
git clone https://github.com/AlphaDiallo1/virtual-hoodie-store-build.git
cd virtual-hoodie-store-build
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000) in a browser with WebGL enabled.

## Check and build

```sh
pnpm exec tsc --noEmit
pnpm exec next build --webpack
pnpm start
```

## Customize the store

- [Product catalog](lib/products.ts) defines merchandise and variants.
- [Store components](components/store) handle the showroom, product viewer and shopping bag.
- [Global styles](app/globals.css) control layout and appearance.

## Before taking orders

Configure shipping, taxes, inventory and returns. Connect a hosted payment provider such as Stripe Checkout. Validate products, prices, quantities and stock on the server. Verify webhook signatures and record each paid order only once before fulfillment. Keep credentials in server-side environment variables. Test purchases, cancellations and refunds before enabling live payments.

[Gallery photography credits and licenses](public/gallery/credits.html)
