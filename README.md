# Sui dApp Starter Template

This dApp was created using `@mysten/create-dapp` that sets up a basic React
Client dApp using the following tools:

- [React](https://react.dev/) as the UI framework
- [TypeScript](https://www.typescriptlang.org/) for type checking
- [Vite](https://vitejs.dev/) for build tooling
- [Radix UI](https://www.radix-ui.com/) for pre-built UI components
- [ESLint](https://eslint.org/)
- [`@mysten/dapp-kit`](https://sdk.mystenlabs.com/dapp-kit) for connecting to
  wallets and loading data
- [pnpm](https://pnpm.io/) for package management

## Starting your dApp

To install dependencies you can run

```bash
pnpm install
```

To start your dApp in development mode run

```bash
pnpm dev
```

## Building

To build your app for deployment you can run

```bash
pnpm build
```

## NFT Marketplace additions

- Wallet connect/disconnect with Sui DApp Kit; address and SUI balance display.
- Mint NFTs (name, description, image URL) using Transaction and on-chain entry
  `mint_to_sender`.
- View owned NFTs and list for sale with validated price.
- Marketplace page to browse listings (pagination, polling), buy and cancel.
- Admin page to withdraw accumulated fees (UI-guarded with admin address), fee
  percent: 2%.

### Environment

Copy `ENV.EXAMPLE` to `.env` and set values:

```
VITE_CONTRACT_PACKAGE_ID=0x...
VITE_CONTRACT_MODULE_NAME=sui_nft_marketplace
VITE_CONTRACT_MARKETPLACE_ID=0x...
VITE_ADMIN_ADDRESS=0x...
```

### Contract mapping

- Package: `VITE_CONTRACT_PACKAGE_ID`
- Module: `VITE_CONTRACT_MODULE_NAME`
- Entry functions used:
  - `mint_to_sender(name: vector<u8>, description: vector<u8>, url: vector<u8>)`
  - `list_nft_for_sale(nft: PopChainNFT, price: u64)`
  - `buy_nft(listing: Listing, payment: Coin<SUI>, marketplace: &mut Marketplace)`
  - `cancel_listing(listing: Listing)`
  - `withdraw_marketplace_fees(marketplace: &mut Marketplace, amount: u64, recipient: address)`

### Notes

- Listing price is in SUI (converted to MIST on-chain).
- Buttons are disabled during transactions; inline alerts show errors/success.
- Admin guard is UI-only; ensure your deployed contract enforces proper access
  if required.
