import {
  useSignAndExecuteTransaction,
  useCurrentAccount,
  useSuiClientQuery,
} from "@mysten/dapp-kit";
import {
  Flex,
  Heading,
  Text,
  Card,
  Button,
  TextField,
  Callout,
} from "@radix-ui/themes";
import {
  CONTRACT_PACKAGE_ID,
  CONTRACT_MODULE_NAME,
  MINT_NFT_METHOD,
  LIST_NFT_METHOD,
  BURN_NFT_METHOD,
} from "./constants/smart-contract";
import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";

const NFT_STRUCT_TYPE = `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::PopChainNFT`;

// Mint form component
function MintNFTForm({ onSuccess }: { onSuccess: () => void }) {
  const [fields, setFields] = useState({ name: "", description: "", url: "" });
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<
    "idle" | "pending" | "success" | "error"
  >("idle");
  const { mutate: signAndExecute } = useSignAndExecuteTransaction({
    onSuccess: () => {
      setStatus("success");
      setFields({ name: "", description: "", url: "" });
      onSuccess();
    },
    onError: (e) => {
      setError((e as Error).message ?? "Minting failed");
      setStatus("error");
    },
  });
  function validate() {
    if (!fields.name.trim()) return "Name required";
    if (!fields.description.trim()) return "Description required";
    if (!fields.url.trim()) return "Image URL required";
    return null;
  }
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFields((f) => ({ ...f, [e.target.name]: e.target.value }));
  }
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const err = validate();
    if (err) {
      setError(err);
      setStatus("error");
      return;
    }
    setStatus("pending");
    // Build the TransactionBlock
    const txb = new Transaction();
    txb.moveCall({
      target: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::${MINT_NFT_METHOD}`,
      arguments: [
        txb.pure.string(fields.name),
        txb.pure.string(fields.description),
        txb.pure.string(fields.url),
      ],
    });
    signAndExecute({ transaction: txb });
  }
  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
      <Heading size="4" mb="2">
        Mint New NFT
      </Heading>
      <Flex gap="2">
        <TextField.Root
          name="name"
          placeholder="Name"
          value={fields.name}
          onChange={handleChange}
          disabled={status === "pending"}
        />
        <TextField.Root
          name="description"
          placeholder="Description"
          value={fields.description}
          onChange={handleChange}
          disabled={status === "pending"}
        />
        <TextField.Root
          name="url"
          placeholder="Image URL"
          value={fields.url}
          onChange={handleChange}
          disabled={status === "pending"}
        />
        <Button type="submit" disabled={status === "pending"}>
          {status === "pending" ? "Minting..." : "Mint"}
        </Button>
      </Flex>
      {error && (
        <Callout.Root color="red" mt="2">
          {error}
        </Callout.Root>
      )}
      {status === "success" && (
        <Callout.Root color="green" mt="2">
          NFT minted successfully!
        </Callout.Root>
      )}
    </form>
  );
}

function ListForSaleForm({
  nftId,
  onListed,
}: {
  nftId: string;
  onListed: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState(0);
  const [status, setStatus] = useState<
    "idle" | "pending" | "success" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction({
    onSuccess: () => {
      setStatus("success");
      setPrice(0);
      setTimeout(() => {
        setOpen(false);
        setStatus("idle");
      }, 1500);
      onListed();
    },
    onError: (e) => {
      setError((e as Error).message ?? "Listing failed");
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    },
  });
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (isNaN(price) || price <= 0) {
      setError("Price must be > 0");
      setStatus("error");
      return;
    }
    setStatus("pending");
    const txb = new Transaction();
    txb.moveCall({
      target: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::${LIST_NFT_METHOD}`,
      arguments: [txb.object(nftId), txb.pure.u64(price * 1_000_000_000)],
    });
    signAndExecute({ transaction: txb });
  }
  if (!open)
    return (
      <Button size="1" onClick={() => setOpen(true)}>
        List for Sale
      </Button>
    );
  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 8 }}>
      <Flex gap="2" align="center">
        <TextField.Root
          type="number"
          min={0.000000001}
          step={0.000000001}
          placeholder="Price (SUI)"
          value={price === 0 ? "" : price}
          onChange={(e) => setPrice(Number(e.target.value))}
          disabled={status === "pending"}
          style={{ width: 120 }}
        />
        <Button type="submit" size="1" disabled={status === "pending"}>
          {status === "pending" ? "Listing..." : "List"}
        </Button>
        <Button
          color="gray"
          size="1"
          type="button"
          onClick={() => setOpen(false)}
          disabled={status === "pending"}
        >
          Cancel
        </Button>
      </Flex>
      {error && (
        <Callout.Root color="red" mt="1">
          {error}
        </Callout.Root>
      )}
      {status === "success" && (
        <Callout.Root color="green" mt="1">
          Listed!
        </Callout.Root>
      )}
    </form>
  );
}

function BurnNFTButton({
  nftId,
  onBurned,
}: {
  nftId: string;
  onBurned: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction({
    onSuccess: () => {
      setPending(false);
      onBurned();
    },
    onError: (e) => {
      setError((e as Error).message ?? "Burn failed");
      setPending(false);
    },
  });
  function burn() {
    setError(null);
    setPending(true);
    const txb = new Transaction();
    txb.moveCall({
      target: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::${BURN_NFT_METHOD}`,
      arguments: [txb.object(nftId)],
    });
    signAndExecute({ transaction: txb });
  }
  return (
    <Flex direction="column" gap="1" mt="2">
      <Button color="red" size="1" onClick={burn} disabled={pending}>
        {pending ? "Burning..." : "Burn"}
      </Button>
      {error && <Callout.Root color="red">{error}</Callout.Root>}
    </Flex>
  );
}

export function OwnedObjects() {
  const account = useCurrentAccount();
  const { data, isPending, error, refetch } = useSuiClientQuery(
    "getOwnedObjects",
    {
      owner: account?.address as string,
      filter: { StructType: NFT_STRUCT_TYPE },
      options: { showContent: true },
    },
    {
      enabled: !!account,
    },
  );

  if (!account) return null;
  if (error) return <Flex>Error: {error.message}</Flex>;
  if (isPending || !data) return <Flex>Loading...</Flex>;

  return (
    <Flex direction="column" my="2">
      <MintNFTForm onSuccess={() => refetch()} />
      {data.data.length === 0 ? (
        <Text>No NFTs owned by the connected wallet</Text>
      ) : (
        <Heading size="4">Your PopChain NFTs</Heading>
      )}
      <Flex gap="3" wrap="wrap">
        {data.data.map((object) => {
          const objectId = object.data?.objectId;
          // Defensive: parse field for MoveObject content type
          const fields =
            (object.data?.content &&
              object.data?.content.dataType === "moveObject" &&
              (object.data.content as any).fields) ||
            undefined;
          return (
            <Card key={objectId} style={{ minWidth: 220, margin: 8 }}>
              {fields?.url && (
                <img
                  src={fields.url}
                  alt={fields?.name || "NFT Image"}
                  style={{
                    width: "100%",
                    height: 160,
                    objectFit: "cover",
                    borderRadius: 6,
                    marginBottom: 8,
                  }}
                />
              )}
              <Heading size="3" mb="1">
                {fields?.name || `NFT ${objectId}`}
              </Heading>
              <Text mb="2" color="gray">
                {fields?.description || "No description"}
              </Text>
              <Text size="1" color="gray" mb="2">
                ID: {objectId}
              </Text>
              {objectId && (
                <Flex gap="2" justify="center" align="center">
                  <ListForSaleForm
                    nftId={objectId}
                    onListed={() => refetch()}
                  />
                  <BurnNFTButton nftId={objectId} onBurned={() => refetch()} />
                </Flex>
              )}
            </Card>
          );
        })}
      </Flex>
    </Flex>
  );
}
