import { useCurrentAccount, useSuiClientQuery } from "@mysten/dapp-kit";
import { Container, Flex, Heading, Text } from "@radix-ui/themes";
import { OwnedObjects } from "./OwnedObjects";

export function WalletStatus() {
  const account = useCurrentAccount();
  const { data: balance, isPending } = useSuiClientQuery(
    "getBalance",
    { owner: account?.address || "" },
    { enabled: !!account },
  );

  function formatSui(mist: string | number | undefined) {
    if (!mist) return "0";
    return (Number(mist) / 1_000_000_000).toLocaleString(undefined, {
      maximumFractionDigits: 6,
    });
  }

  return (
    <Container my="2">
      <Heading mb="2">Wallet Status</Heading>
      {account ? (
        <Flex direction="column">
          <Text>Wallet connected</Text>
          <Text>Address: {account.address}</Text>
          <Text>
            SUI Balance:{" "}
            {isPending ? "Loading..." : formatSui(balance?.totalBalance)} SUI
          </Text>
        </Flex>
      ) : (
        <Text>Wallet not connected</Text>
      )}
      <OwnedObjects />
    </Container>
  );
}
