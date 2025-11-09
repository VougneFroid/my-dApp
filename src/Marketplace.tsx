import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import type { EventId } from "@mysten/sui/client";
import {
  LISTING_STRUCT_TYPE,
  CONTRACT_MARKETPLACE_ID,
  CONTRACT_PACKAGE_ID,
  CONTRACT_MODULE_NAME,
} from "./constants/smart-contract";
import {
  Flex,
  Box,
  Heading,
  Text,
  Card,
  Button,
  Spinner,
  Callout,
} from "@radix-ui/themes";
import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useQuery } from "@tanstack/react-query";

const PAGE_SIZE = 8;

export function Marketplace() {
  const [cursor, setCursor] = useState<EventId | null>(null);
  const [pollKey, setPollKey] = useState(0);
  const [pendingTx, setPendingTx] = useState<string | null>(null);
  const [alert, setAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const client = useSuiClient();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["listings", cursor, pollKey],
    queryFn: async () => {
      // 1) Fetch latest ListNFTEvent events (paginated)
      const events = await client.queryEvents({
        query: {
          MoveEventType: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::ListNFTEvent`,
        },
        cursor: cursor ?? undefined,
        limit: PAGE_SIZE,
        order: "descending",
      });
      const listingIds: string[] = (events.data || [])
        .map((e: any) => e.parsedJson?.listing_id)
        .filter(Boolean);
      if (listingIds.length === 0) {
        return { data: [], nextCursor: events.nextCursor ?? null };
      }
      // 2) Load listing objects for those IDs
      const objects = await client.multiGetObjects({
        ids: listingIds,
        options: { showContent: true },
      });
      // Only include objects that are still alive and match the Listing type
      const alive = objects.filter(
        (o: any) => o.data?.content?.type === LISTING_STRUCT_TYPE,
      );
      return { data: alive, nextCursor: events.nextCursor ?? null };
    },
    refetchInterval: 6000,
  });

  const account = useCurrentAccount();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();

  // BUY: sends enough payment, input the listingId (object), and marketplace obj
  async function handleBuy(listingObjId: string, price: number) {
    setPendingTx(listingObjId);
    setAlert(null);
    try {
      const txb = new Transaction();
      txb.moveCall({
        target: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::buy_nft`,
        arguments: [
          txb.object(listingObjId),
          txb.splitCoins(txb.gas, [txb.pure.u64(price)]),
          txb.object(CONTRACT_MARKETPLACE_ID),
        ],
      });
      signAndExecute(
        { transaction: txb },
        {
          onSuccess: () => {
            setAlert({ type: "success", message: "NFT purchased!" });
            refetch();
            setPendingTx(null);
          },
          onError: (e) => {
            setAlert({ type: "error", message: e.message ?? "Buy failed" });
            setPendingTx(null);
          },
        },
      );
    } catch (e: any) {
      setAlert({ type: "error", message: e?.message ?? "Buy failed" });
      setPendingTx(null);
    }
  }

  // CANCEL: only seller can cancel
  function handleCancel(listingObjId: string) {
    setPendingTx(listingObjId);
    setAlert(null);
    try {
      const txb = new Transaction();
      txb.moveCall({
        target: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::cancel_listing`,
        arguments: [txb.object(listingObjId)],
      });
      signAndExecute(
        { transaction: txb },
        {
          onSuccess: () => {
            setAlert({ type: "success", message: "Listing cancelled." });
            refetch();
            setPendingTx(null);
          },
          onError: (e) => {
            setAlert({ type: "error", message: e.message ?? "Cancel failed" });
            setPendingTx(null);
          },
        },
      );
    } catch (e: any) {
      setAlert({ type: "error", message: e?.message ?? "Cancel failed" });
      setPendingTx(null);
    }
  }

  return (
    <Box p="4">
      <Heading size="5" mb="4">
        Marketplace
      </Heading>
      {alert && (
        <Callout.Root color={alert.type === "success" ? "green" : "red"} mb="3">
          {alert.message}
        </Callout.Root>
      )}
      {isPending ? (
        <Spinner />
      ) : error ? (
        <Text color="red">{(error as any)?.message ?? String(error)}</Text>
      ) : data && data.data.length === 0 ? (
        <Text>No NFTs are listed for sale right now.</Text>
      ) : (
        <Flex gap="4" wrap="wrap">
          {data?.data?.map((object: any) => {
            const listing = object.data?.content?.fields;
            if (!listing) return null;
            const canBuy = !!account && account.address !== listing.seller;
            const canCancel = !!account && account.address === listing.seller;
            return (
              <Card key={object.data.objectId} style={{ width: 300 }}>
                <Heading size="4" mb="2">
                  {listing.nft?.fields?.name || `NFT ${object.data.objectId}`}
                </Heading>
                {listing.nft?.fields?.url && (
                  <img
                    src={listing.nft.fields.url}
                    alt="NFT"
                    style={{ maxWidth: "100%", marginBottom: 12 }}
                  />
                )}
                <Text size="2" mb="1">
                  {listing.nft?.fields?.description}
                </Text>
                <Text size="1" color="gray">
                  Price: {Number(listing.price) / 1_000_000_000} SUI
                </Text>
                <Text size="1" color="gray">
                  Seller: {listing.seller}
                </Text>
                <Flex mt="2" gap="2">
                  <Button
                    onClick={() =>
                      handleBuy(object.data.objectId, Number(listing.price))
                    }
                    disabled={!canBuy || !!pendingTx}
                  >
                    {pendingTx === object.data.objectId ? "Buying..." : "Buy"}
                  </Button>
                  {canCancel && (
                    <Button
                      color="gray"
                      onClick={() => handleCancel(object.data.objectId)}
                      disabled={!!pendingTx}
                    >
                      {pendingTx === object.data.objectId
                        ? "Cancelling..."
                        : "Cancel"}
                    </Button>
                  )}
                </Flex>
              </Card>
            );
          })}
        </Flex>
      )}
      <Flex gap="2" mt="4">
        <Button
          disabled={!data?.nextCursor}
          onClick={() => setCursor(data?.nextCursor ?? null)}
        >
          Next
        </Button>
        <Button ml="auto" onClick={() => setPollKey((k) => k + 1)}>
          Refresh
        </Button>
      </Flex>
    </Box>
  );
}

export default Marketplace;
