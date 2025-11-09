import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClientQuery,
} from "@mysten/dapp-kit";
import {
  Box,
  Heading,
  Text,
  Flex,
  TextField,
  Button,
  Callout,
} from "@radix-ui/themes";
import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import {
  CONTRACT_MARKETPLACE_ID,
  CONTRACT_PACKAGE_ID,
  CONTRACT_MODULE_NAME,
  WITHDRAW_MARKETPLACE_FEES_METHOD,
  ADMIN_ADDRESS,
} from "./constants/smart-contract";

export default function Admin() {
  const account = useCurrentAccount();
  const isAdmin =
    !!account && account.address?.toLowerCase() === ADMIN_ADDRESS.toLowerCase();
  const [amount, setAmount] = useState(0);
  const [pending, setPending] = useState(false);
  const [alert, setAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();

  // Fetch marketplace object to show current accumulated fees (balance)
  const {
    data: marketplaceObj,
    isPending: balanceLoading,
    refetch: refetchBalance,
  } = useSuiClientQuery(
    "getObject",
    {
      id: CONTRACT_MARKETPLACE_ID,
      options: { showContent: true },
    },
    { enabled: isAdmin, refetchInterval: 5000, staleTime: 30000 },
  );

  // Balance comes back as u64 (often string). Format reliably using bigint math.
  const rawMist = (marketplaceObj as any)?.data?.content?.fields?.balance;
  const mistStr: string | undefined =
    typeof rawMist === "string"
      ? rawMist
      : typeof rawMist === "number"
        ? String(rawMist)
        : undefined;

  function formatSuiFromMist(m: string | undefined): string | undefined {
    if (!m) return undefined;
    // place decimal 9 from the right
    const s = m.replace(/^0+/, "") || "0";
    if (s.length <= 9) {
      const padded = s.padStart(9, "0");
      const whole = "0";
      const frac = padded;
      return `${whole}.${frac}`.replace(/\.0+$/, "");
    }
    const whole = s.slice(0, s.length - 9);
    const frac = s.slice(s.length - 9);
    return `${whole}.${frac}`.replace(/\.0+$/, "");
  }

  const balanceSuiStr = formatSuiFromMist(mistStr);

  function withdraw() {
    setAlert(null);
    if (!isAdmin) {
      setAlert({ type: "error", message: "Not authorized." });
      return;
    }
    if (amount <= 0) {
      setAlert({ type: "error", message: "Amount must be > 0" });
      return;
    }
    setPending(true);
    const txb = new Transaction();
    txb.moveCall({
      target: `${CONTRACT_PACKAGE_ID}::${CONTRACT_MODULE_NAME}::${WITHDRAW_MARKETPLACE_FEES_METHOD}`,
      arguments: [
        txb.object(CONTRACT_MARKETPLACE_ID),
        txb.pure.u64(amount * 1_000_000_000),
        txb.pure.address(account!.address),
      ],
    });
    signAndExecute(
      { transaction: txb },
      {
        onSuccess: () => {
          setAlert({ type: "success", message: "Withdraw submitted" });
          setPending(false);
          refetchBalance();
        },
        onError: (e) => {
          setAlert({ type: "error", message: e.message ?? "Withdraw failed" });
          setPending(false);
        },
      },
    );
  }

  return (
    <Box p="4">
      <Heading size="5" mb="2">
        Admin
      </Heading>
      <Text size="2" mb="2">
        Marketplace fee: 2%
      </Text>
      <Text size="1" color="gray" mb="2">
        Marketplace object: {CONTRACT_MARKETPLACE_ID}
      </Text>
      {isAdmin && (
        <Flex align="center" gap="2" mb="3">
          <Text size="2">
            Current marketplace balance:{" "}
            {balanceSuiStr !== undefined
              ? Number(balanceSuiStr).toLocaleString(undefined, {
                  maximumFractionDigits: 6,
                })
              : balanceLoading
                ? "Loading..."
                : "0"}{" "}
            SUI
            {mistStr ? ` (${mistStr} mist)` : ""}
          </Text>
          <Button
            size="1"
            onClick={() => refetchBalance()}
            disabled={balanceLoading || pending}
          >
            Refresh
          </Button>
        </Flex>
      )}
      {!isAdmin && (
        <Callout.Root color="red" mb="3">
          Connect as admin to withdraw fees.
        </Callout.Root>
      )}
      {alert && (
        <Callout.Root color={alert.type === "success" ? "green" : "red"} mb="3">
          {alert.message}
        </Callout.Root>
      )}
      <Flex gap="2" align="center">
        <TextField.Root
          type="number"
          min={0.000000001}
          step={0.000000001}
          placeholder="Amount (SUI)"
          value={amount === 0 ? "" : amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          disabled={pending || !isAdmin}
        />
        <Button onClick={withdraw} disabled={pending || !isAdmin}>
          {pending ? "Withdrawing..." : "Withdraw Fees"}
        </Button>
      </Flex>
    </Box>
  );
}
